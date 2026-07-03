import { NextRequest } from "next/server";
import type OpenAI from "openai";
import type { ChatCompletionMessageParam } from "openai/resources/chat/completions";
import { getCallMissedClient, MODELS } from "@/lib/callmissed";
import { mapError } from "@/lib/errors";
import { checkRateLimit } from "@/lib/rateLimit";
import type { UIMessage, ChatStreamEvent } from "@/lib/types";

export const runtime = "nodejs";

const MAX_TOOL_HOPS = 3;

const tools: OpenAI.Chat.Completions.ChatCompletionTool[] = [
  {
    type: "function",
    function: {
      name: "generate_image",
      description:
        "Generate an image from a text prompt using the flux-2-klein-9b model. Call this only when the user explicitly asks to create, draw, generate, paint, or make an image/picture/illustration.",
      parameters: {
        type: "object",
        properties: {
          prompt: {
            type: "string",
            description:
              "A detailed, vivid description of the image to generate, written in English.",
          },
        },
        required: ["prompt"],
      },
    },
  },
];

function toOpenAIMessages(messages: UIMessage[]): ChatCompletionMessageParam[] {
  return messages.map((m): ChatCompletionMessageParam => {
    if (m.role === "user") {
      if (m.imageInput) {
        return {
          role: "user",
          content: [
            { type: "text", text: m.text || "What's in this image?" },
            { type: "image_url", image_url: { url: m.imageInput } },
          ],
        };
      }
      return { role: "user", content: m.text };
    }

    // assistant
    const note = m.imageOutput
      ? `\n\n[You generated an image for: "${m.imageOutputPrompt}"]`
      : "";
    return { role: "assistant", content: (m.text || "") + note };
  });
}

export async function POST(req: NextRequest) {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const limit = checkRateLimit(ip);
  if (!limit.ok) {
    return new Response(
      JSON.stringify({
        error: `Too many requests. Try again in ${limit.retryAfterSec}s.`,
      }),
      { status: 429, headers: { "Content-Type": "application/json" } }
    );
  }

  let payload: { messages: UIMessage[] };
  try {
    payload = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: "Invalid JSON body." }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  if (!Array.isArray(payload.messages) || payload.messages.length === 0) {
    return new Response(JSON.stringify({ error: "messages[] is required." }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  let client: OpenAI;
  try {
    client = getCallMissedClient();
  } catch (err) {
    return new Response(JSON.stringify({ error: mapError(err) }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }

  const initialMessages = toOpenAIMessages(payload.messages);

  const encoder = new TextEncoder();
  const readable = new ReadableStream({
    async start(controller) {
      const send = (event: ChatStreamEvent) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
      };

      try {
        await streamChat(client, initialMessages, send, 0);
        send({ type: "done" });
      } catch (err) {
        send({ type: "error", message: mapError(err) });
      } finally {
        controller.close();
      }
    },
    cancel() {
      // client disconnected — nothing to clean up, fetch to CallMissed
      // will simply finish and be discarded.
    },
  });

  return new Response(readable, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}

/**
 * Streams one assistant turn. If the model asks to call `generate_image`,
 * we run it against flux-2-klein-9b, feed the tool result back, and
 * recurse so the model can stream a natural-language follow-up
 * ("Here's the neon city you asked for...").
 */
async function streamChat(
  client: OpenAI,
  messages: ChatCompletionMessageParam[],
  send: (event: ChatStreamEvent) => void,
  depth: number
): Promise<void> {
  if (depth >= MAX_TOOL_HOPS) return;

  const stream = await client.chat.completions.create({
    model: MODELS.chat,
    messages,
    tools,
    tool_choice: "auto",
    stream: true,
  });

  type ToolAcc = { id: string; name: string; args: string };
  const toolCalls = new Map<number, ToolAcc>();
  let finishReason: string | null = null;

  for await (const chunk of stream) {
    const choice = chunk.choices[0];
    const delta = choice?.delta;

    if (delta?.content) {
      send({ type: "token", text: delta.content });
    }

    if (delta?.tool_calls) {
      for (const tc of delta.tool_calls) {
        const idx = tc.index ?? 0;
        const acc = toolCalls.get(idx) ?? { id: "", name: "", args: "" };
        if (tc.id) acc.id = tc.id;
        if (tc.function?.name) acc.name += tc.function.name;
        if (tc.function?.arguments) acc.args += tc.function.arguments;
        toolCalls.set(idx, acc);
      }
    }

    if (choice?.finish_reason) finishReason = choice.finish_reason;
  }

  if (finishReason !== "tool_calls" || toolCalls.size === 0) {
    return;
  }

  const calls = [...toolCalls.values()];

  const assistantToolMessage: ChatCompletionMessageParam = {
    role: "assistant",
    content: null,
    tool_calls: calls.map((c) => ({
      id: c.id,
      type: "function" as const,
      function: { name: c.name, arguments: c.args },
    })),
  };

  const followUp: ChatCompletionMessageParam[] = [
    ...messages,
    assistantToolMessage,
  ];

  for (const call of calls) {
    if (call.name !== "generate_image") {
      followUp.push({
        role: "tool",
        tool_call_id: call.id,
        content: `Unknown tool "${call.name}".`,
      });
      continue;
    }

    let prompt = "";
    try {
      prompt = JSON.parse(call.args || "{}").prompt ?? "";
    } catch {
      // malformed args — fall through with empty prompt
    }

    if (!prompt) {
      followUp.push({
        role: "tool",
        tool_call_id: call.id,
        content: "No prompt was provided; image generation skipped.",
      });
      continue;
    }

    send({ type: "status", text: `Generating image: "${prompt}"` });

    try {
      const image = await client.images.generate({
        model: MODELS.image,
        prompt,
      });
      const b64 = image.data?.[0]?.b64_json;
      if (!b64) {
        throw new Error("Image generation returned no data.");
      }
      send({ type: "image", url: `data:image/png;base64,${b64}`, prompt });
      followUp.push({
        role: "tool",
        tool_call_id: call.id,
        content: "Image generated successfully and is now shown to the user.",
      });
    } catch (err) {
      const message = mapError(err);
      send({ type: "error", message });
      followUp.push({
        role: "tool",
        tool_call_id: call.id,
        content: `Image generation failed: ${message}`,
      });
    }
  }

  // Let the model narrate the result in a streamed follow-up turn.
  await streamChat(client, followUp, send, depth + 1);
}
