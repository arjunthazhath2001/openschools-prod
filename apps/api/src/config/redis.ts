import { Redis } from "ioredis";

// Gracefully disabled when Redis is not available (no crash, just cache miss every time).
let client: Redis | null = null;

try {
  client = new Redis(process.env.REDIS_URL ?? "redis://127.0.0.1:6379", {
    lazyConnect:          true,
    enableOfflineQueue:   false,
    maxRetriesPerRequest: 0,
    connectTimeout:       2000,
  });
  client.connect().catch(() => { client = null; });
} catch {
  client = null;
}

/** Get a cached value. Returns null on miss or if Redis is unavailable. */
export async function cacheGet(key: string): Promise<string | null> {
  if (!client) return null;
  try { return await client.get(key); } catch { return null; }
}

/** Set a cached value. Pass ttlSeconds=0 (or omit) to cache permanently. */
export async function cacheSet(key: string, value: string, ttlSeconds = 0): Promise<void> {
  if (!client) return;
  try {
    if (ttlSeconds > 0) {
      await client.set(key, value, "EX", ttlSeconds);
    } else {
      await client.set(key, value); // no expiry
    }
  } catch { /* ignore */ }
}

/** Delete one or more cache keys. */
export async function cacheDel(...keys: string[]): Promise<void> {
  if (!client || keys.length === 0) return;
  try { await client.del(...keys); } catch { /* ignore */ }
}

/** Delete all cache keys matching a pattern (e.g. "q:*"). */
export async function cacheDelPattern(pattern: string): Promise<void> {
  if (!client) return;
  try {
    let cursor = "0";
    do {
      const [next, keys] = await client.scan(cursor, "MATCH", pattern, "COUNT", 100);
      cursor = next;
      if (keys.length > 0) await client.del(...keys);
    } while (cursor !== "0");
  } catch { /* ignore */ }
}
