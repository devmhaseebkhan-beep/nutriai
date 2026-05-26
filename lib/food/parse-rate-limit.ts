/**
 * In-memory sliding-window rate limiter for Gemini free tier (~15 RPM).
 * Applies globally per server instance (shared API key).
 */

const WINDOW_MS = 60_000;
const MAX_REQUESTS = 14; // leave 1 RPM buffer under the 15 RPM free tier

const timestamps: number[] = [];

function pruneWindow(now: number): void {
  while (timestamps.length > 0 && timestamps[0] <= now - WINDOW_MS) {
    timestamps.shift();
  }
}

export function checkGeminiRateLimit(): {
  allowed: boolean;
  retryAfterSeconds: number;
  remaining: number;
} {
  const now = Date.now();
  pruneWindow(now);

  if (timestamps.length >= MAX_REQUESTS) {
    const retryAfterMs = timestamps[0] + WINDOW_MS - now;
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil(retryAfterMs / 1000)),
      remaining: 0,
    };
  }

  return {
    allowed: true,
    retryAfterSeconds: 0,
    remaining: MAX_REQUESTS - timestamps.length - 1,
  };
}

export function recordGeminiRequest(): void {
  timestamps.push(Date.now());
  pruneWindow(Date.now());
}
