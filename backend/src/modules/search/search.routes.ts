import { Router } from 'express';
import { z } from 'zod';
import { embedQuery } from '../../ai/embeddings.ts';
import { isObjectId, parse } from '../../lib/validate.ts';
import { currentUser, requireAuth } from '../../middleware/auth.ts';
import { searchLimiter } from '../../middleware/rate-limit.ts';
import { loadCorpus } from '../../rag/corpus.ts';
import { hybridSearch } from '../../rag/retrieve.ts';

const searchSchema = z.object({
  q: z.string().trim().min(2, 'Type at least 2 characters.').max(300),
  documentIds: z.string().optional().transform((v) => (v ? v.split(',').filter(isObjectId) : [])),
});

/** Instant passage search across the library: hybrid retrieval without the LLM. */
export const searchRoutes = Router();

searchRoutes.get('/', requireAuth, searchLimiter, async (req, res) => {
  const { q, documentIds } = parse(searchSchema, req.query);
  const started = performance.now();
  const [corpus, vec] = await Promise.all([loadCorpus(currentUser(req).id), embedQuery(q)]);
  const results = hybridSearch(corpus, vec, q, { documentIds, limit: 8, perDocument: 3 });
  res.json({ data: results, tookMs: Math.round(performance.now() - started) });
});
