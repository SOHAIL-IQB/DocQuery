import { dot } from '../ai/embeddings.ts';
import type { Source } from '../models/message.ts';
import { scoreBm25 } from './bm25.ts';
import type { Corpus } from './corpus.ts';

interface SearchOptions {
  documentIds?: string[];
  limit?: number;
  perDocument?: number;
}

const RRF_K = 60;
const CANDIDATES = 40;
const MIN_SIMILARITY = 0.15;

/**
 * Hybrid retrieval: ranks passages by vector similarity and by BM25 keyword score, fuses the
 * two rankings with Reciprocal Rank Fusion, then caps passages per document for diversity.
 */
export function hybridSearch(corpus: Corpus, queryVec: Float32Array, query: string, opts: SearchOptions = {}): Source[] {
  const { documentIds = [], limit = 6, perDocument = 4 } = opts;
  const allowed = documentIds.length ? new Set(documentIds) : null;
  const pool = corpus.chunks.flatMap((c, i) => (!allowed || allowed.has(c.documentId) ? [i] : []));
  if (!pool.length) return [];

  const similarity = new Map(pool.map((i) => [i, dot(corpus.chunks[i]!.vec, queryVec)]));
  const byVector = pool.filter((i) => similarity.get(i)! >= MIN_SIMILARITY)
    .sort((a, b) => similarity.get(b)! - similarity.get(a)!)
    .slice(0, CANDIDATES);

  const keyword = scoreBm25(corpus.bm25, query);
  const byKeyword = pool.filter((i) => keyword.has(i))
    .sort((a, b) => keyword.get(b)! - keyword.get(a)!)
    .slice(0, CANDIDATES);

  const fused = new Map<number, number>();
  for (const ranking of [byVector, byKeyword]) {
    ranking.forEach((i, rank) => fused.set(i, (fused.get(i) ?? 0) + 1 / (RRF_K + rank + 1)));
  }

  const perDoc = new Map<string, number>();
  const results: Source[] = [];
  for (const [i] of [...fused].sort((a, b) => b[1] - a[1])) {
    const chunk = corpus.chunks[i]!;
    const count = perDoc.get(chunk.documentId) ?? 0;
    if (count >= perDocument) continue;
    perDoc.set(chunk.documentId, count + 1);
    results.push({
      documentId: chunk.documentId,
      fileName: corpus.fileNames.get(chunk.documentId) ?? 'Document',
      chunkText: chunk.text,
      chunkIndex: chunk.chunkIndex,
      ...(chunk.page ? { page: chunk.page } : {}),
      score: Math.round(similarity.get(i)! * 1000) / 1000,
    });
    if (results.length >= limit) break;
  }
  return results;
}
