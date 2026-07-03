# CallMissed Chat

A serverless AI chatbot built on the [CallMissed API](https://docs.callmissed.com) for the Next.js Engineer take-home assignment.

- **Chat** — streamed responses from `kimi-k2.7-code`.
- **Image generation** — ask in plain English ("draw a neon city at night") and the model calls `flux-2-klein-9b` via tool-calling; the image streams in inline with a download button.
- **Vision** — attach/paste an image and ask about it; sent straight to `kimi-k2.7-code`.
- **In-app guide** — the ⓘ button in the header explains the models used and links to `app.callmissed.com` / `docs.callmissed.com`.

## Running it locally

```bash
npm install
cp .env.example .env.local   # then paste your key
npm run dev
```

Get a free key at [app.callmissed.com](https://app.callmissed.com) → Profile → API Keys, with the `llm` and `image` permissions. It looks like `cm_...`.

```
# .env.local
CALLMISSED_API_KEY=cm_your_key_here
```

The key is only ever read in server-side route handlers (`app/api/chat/route.ts`), which import `lib/callmissed.ts` — that file starts with `import "server-only"`, so an accidental client-side import fails at build time rather than leaking the key to the browser.

## Architecture

```
app/
  page.tsx              client chat UI: state, SSE stream consumption
  api/chat/route.ts      the only server route; does chat + vision + image gen
components/
  ChatMessage.tsx         message bubble (markdown, attached/generated images)
  Composer.tsx             input, image attach + preview, keyboard shortcuts
  InfoPanel.tsx            "how to get a key" panel (required in-app guide)
  EmptyState.tsx           example prompts before the first message
lib/
  callmissed.ts            server-only OpenAI-SDK client pointed at CallMissed
  types.ts                 shared message/event types
  errors.ts                maps 401/402/403/429/unsupported_image_input → copy
  rateLimit.ts              tiny in-memory per-IP request cap
```

**One route, one model decision.** Rather than a separate "generate image" button that bypasses the model, `/api/chat` gives `kimi-k2.7-code` a `generate_image` tool (JSON-schema function) and streams with `tool_choice: "auto"`. If the model decides the user wants an image, the route:

1. accumulates the streamed `tool_calls` deltas into a full function call,
2. calls `client.images.generate({ model: "flux-2-klein-9b", prompt })`,
3. sends the decoded `b64_json` to the client as an `image` SSE event immediately (no waiting on the model),
4. feeds a `tool` result back and **recurses** into the same streaming function so the model can narrate a normal, streamed reply ("Here's the neon city you asked for...").

This means a single code path handles plain chat, "draw me a ___", and mixed messages, and text always streams token-by-token — including the model's response *after* an image was generated.

Custom SSE payloads (`{"type":"token"|"status"|"image"|"error"|"done"}`) are used instead of the OpenAI wire format because the client needs to render three different things (tokens, a generating-image status, and a finished image) from one stream, not just text.

**Vision** doesn't need a tool — when the user attaches an image, the client sends it as a `data:` URL and the server embeds it directly as an `image_url` content part in the user message, per the OpenAI vision message format.

## Trade-offs / what I'd do with more time

- **No conversation history / persistence** — everything lives in React state and resets on refresh. Next step would be `localStorage` or a real DB if multi-session history mattered.
- **Rate limiting is in-memory** (`lib/rateLimit.ts`) — fine for a demo, but resets on cold start and isn't shared across serverless instances. A real deployment would use Upstash Redis or similar.
- **Tool-call heuristic is the model's, not mine** — I trust `kimi-k2.7-code` to decide "draw a cat" needs `generate_image` rather than keyword-matching myself. In testing this held up well, but a production version might want a confidence check or an explicit "regenerate" affordance if the model guesses wrong.
- **`<img>` instead of `next/image`** — the images here are `data:` URLs (base64 chat images and generated PNGs), which `next/image` doesn't optimize meaningfully, so I used plain `<img>` (flagged by eslint's `no-img-element`, intentionally left as-is).
- **No image model selector** — the assignment intentionally scopes this to `kimi-k2.7-code` + `flux-2-klein-9b`, so I didn't build one; the nice-to-have list mentions this as optional.
- With more time: markdown copy-code buttons, multi-chat sidebar, and a proper toast/error queue instead of a single dismissible error banner.

## Where I used AI

Built with Claude (Sonnet) end-to-end — architecture (the tool-calling approach for image gen), the SSE event protocol, all route/component code, and this README were drafted with Claude and then reviewed/adjusted by me against the assignment spec and CallMissed's docs.
