import { LRUCache } from 'lru-cache';

/** Small typed wrapper so every in-process cache is bounded and has a TTL. */
export function createCache<V extends {}>(max: number, ttlMs: number) {
  return new LRUCache<string, V>({ max, ttl: ttlMs, updateAgeOnGet: true });
}
