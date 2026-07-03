/**
 * Minimal in-memory sliding-window rate limiter.
 *
 * NOTE: this resets whenever the serverless function cold-starts and isn't
 * shared across instances, so it's a soft abuse guard for a take-home demo,
 * not production infra (a real deployment would use Upstash/Redis, etc.).
 */
const WINDOW_MS = 60_000;
const MAX_REQUESTS = 20;

const hits = new Map<string, number[]>();

export function checkRateLimit(key: string): { ok: boolean; retryAfterSec?: number } {
  const now = Date.now();
  const timestamps = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);

  if (timestamps.length >= MAX_REQUESTS) {
    const oldest = timestamps[0];
    const retryAfterSec = Math.ceil((WINDOW_MS - (now - oldest)) / 1000);
    return { ok: false, retryAfterSec };
  }

  timestamps.push(now);
  hits.set(key, timestamps);
  return { ok: true };
}
