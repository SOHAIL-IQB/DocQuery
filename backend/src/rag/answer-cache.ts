import { LRUCache } from 'lru-cache';
import { dot } from '../ai/embeddings.ts';
import type { Source } from '../models/message.ts';

interface Entry {
  question: string;
  vec: Float32Array;
  scope: string;
  version: number;
  answer: string;
  sources: Source[];
  followUps: string[];
}

const SIMILARITY = 0.97;
const PER_USER = 40;
const cache = new LRUCache<string, Entry[]>({ max: 1000, ttl: 6 * 60 * 60 * 1000 });
const normalize = (q: string) => q.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

/**
 * Semantic answer cache: a question that means the same thing as an earlier one, asked over
 * the same documents and the same library version, is answered instantly from memory.
 */
export function findCachedAnswer(userId: string, scope: string, version: number, question: string, vec: Float32Array) {
  const key = normalize(question);
  return cache.get(userId)?.find(
    (e) => e.scope === scope && e.version === version && (e.question === key || dot(e.vec, vec) >= SIMILARITY),
  );
}

export function cacheAnswer(userId: string, entry: Entry) {
  const list = (cache.get(userId) ?? []).filter((e) => e.version === entry.version);
  list.unshift({ ...entry, question: normalize(entry.question) });
  cache.set(userId, list.slice(0, PER_USER));
}
