import "server-only";
import OpenAI from "openai";

/**
 * Server-only CallMissed client.
 * CALLMISSED_API_KEY must never be exposed to the browser — this file
 * imports "server-only" so any accidental client import fails at build time.
 */
let cachedClient: OpenAI | null = null;

export function getCallMissedClient(): OpenAI {
  const apiKey = process.env.CALLMISSED_API_KEY;
  if (!apiKey) {
    throw new Error(
      "Missing CALLMISSED_API_KEY. Add it to your .env.local (see .env.example)."
    );
  }
  if (!cachedClient) {
    cachedClient = new OpenAI({
      apiKey,
      baseURL: "https://api.callmissed.com/v1",
    });
  }
  return cachedClient;
}

export const MODELS = {
  chat: "kimi-k2.7-code",
  image: "flux-2-klein-9b",
} as const;
