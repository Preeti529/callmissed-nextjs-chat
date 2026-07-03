/** Turn a CallMissed/OpenAI-SDK error into a short, user-facing message. */
export function mapError(err: unknown): string {
  const e = err as {
    status?: number;
    code?: string;
    error?: { code?: string; message?: string };
    message?: string;
  };

  const status = e?.status;
  const code = e?.code ?? e?.error?.code;

  if (status === 402 || code === "insufficient_quota") {
    return "This CallMissed key has hit its free-tier limit. Try again later, or use a different key.";
  }
  if (status === 403) {
    return "This API key doesn't have permission for that action — check its llm/image scopes in app.callmissed.com.";
  }
  if (status === 429) {
    return "Rate limited by CallMissed — you're sending requests too fast. Wait a few seconds and try again.";
  }
  if (code === "unsupported_image_input" || status === 415) {
    return "That image format isn't supported. Try a PNG or JPEG under a few MB.";
  }
  if (status === 401) {
    return "CallMissed rejected the API key. Double-check CALLMISSED_API_KEY in your environment.";
  }
  if (e?.error?.message) return e.error.message;
  if (e?.message) return e.message;
  return "Something went wrong talking to the CallMissed API.";
}
