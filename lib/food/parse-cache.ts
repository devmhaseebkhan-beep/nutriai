import type { ParseFoodResponse } from "@/types";
import { normalizeCacheKey } from "@/lib/food/parse-validation";

const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

interface CacheEntry {
  data: ParseFoodResponse;
  expiresAt: number;
}

const cache = new Map<string, CacheEntry>();

function pruneExpired(now = Date.now()): void {
  for (const key of Array.from(cache.keys())) {
    const entry = cache.get(key);
    if (entry && entry.expiresAt <= now) {
      cache.delete(key);
    }
  }
}

export function getCachedParseResult(text: string): ParseFoodResponse | null {
  pruneExpired();
  const key = normalizeCacheKey(text);
  const entry = cache.get(key);

  if (!entry || entry.expiresAt <= Date.now()) {
    cache.delete(key);
    return null;
  }

  return entry.data;
}

export function setCachedParseResult(text: string, data: ParseFoodResponse): void {
  pruneExpired();
  const key = normalizeCacheKey(text);

  cache.set(key, {
    data,
    expiresAt: Date.now() + CACHE_TTL_MS,
  });

  // Prevent unbounded growth in long-running dev servers
  if (cache.size > 500) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey) cache.delete(oldestKey);
  }
}
