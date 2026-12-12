import { LRUCache } from 'lru-cache';
import { Types } from 'mongoose';
import { Chunk, unpackVector } from '../models/chunk.ts';
import { DocumentModel } from '../models/document.ts';
import { buildBm25, type Bm25Index } from './bm25.ts';

export interface CorpusChunk {
  documentId: string;
  text: string;
  chunkIndex: number;
  page?: number;
  vec: Float32Array;
}

export interface Corpus {
  version: number;
  fileNames: Map<string, string>;
  chunks: CorpusChunk[];
  bm25: Bm25Index;
}

/**
 * Each user's searchable passages, held in memory as Float32 vectors plus a BM25 index.
 * A user's library is bounded (20 docs x 400 passages), so exact search here takes a few
 * milliseconds and skips a database round-trip on every question.
 */
const cache = new LRUCache<string, Corpus>({
  maxSize: 80_000,
  sizeCalculation: (c) => c.chunks.length + 1,
  ttl: 30 * 60 * 1000,
});
const versions = new Map<string, number>();
const inflight = new Map<string, Promise<Corpus>>();

export const corpusVersion = (userId: string) => versions.get(userId) ?? 0;

export function invalidateCorpus(userId: string) {
  versions.set(userId, corpusVersion(userId) + 1);
  cache.delete(userId);
}

async function build(userId: string, version: number): Promise<Corpus> {
  const owner = new Types.ObjectId(userId);
  const docs = await DocumentModel.find({ userId: owner, status: 'Ready' }, { fileName: 1 }).lean();
  const fileNames = new Map(docs.map((d) => [String(d._id), d.fileName]));
  const rows = await Chunk.find(
    { userId: owner, documentId: { $in: docs.map((d) => d._id) } },
    { documentId: 1, text: 1, chunkIndex: 1, page: 1, vec: 1, embedding: 1 },
  ).lean();
  const chunks = rows.map((r) => ({
    documentId: String(r.documentId),
    text: r.text,
    chunkIndex: r.chunkIndex,
    page: r.page ?? undefined,
    vec: r.vec ? unpackVector(Buffer.from(r.vec.buffer)) : Float32Array.from(r.embedding ?? []),
  }));
  return { version, fileNames, chunks, bm25: buildBm25(chunks.map((c) => c.text)) };
}

export async function loadCorpus(userId: string): Promise<Corpus> {
  const version = corpusVersion(userId);
  const hit = cache.get(userId);
  if (hit?.version === version) return hit;
  const key = `${userId}:${version}`;
  let pending = inflight.get(key);
  if (!pending) {
    pending = build(userId, version).finally(() => inflight.delete(key));
    inflight.set(key, pending);
  }
  const corpus = await pending;
  if (corpusVersion(userId) === version) cache.set(userId, corpus);
  return corpus;
}
