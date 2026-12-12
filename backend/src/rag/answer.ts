import { embedQuery } from '../ai/embeddings.ts';
import { currentModel, llmEnabled, streamCompletion } from '../ai/llm.ts';
import type { Source } from '../models/message.ts';
import { cacheAnswer, findCachedAnswer } from './answer-cache.ts';
import { loadCorpus } from './corpus.ts';
import { rewriteQuery, suggestFollowUps } from './enrich.ts';
import {
  buildMessages, type ChatTurn, extractiveAnswer, greetingAnswer, isGreeting,
  NO_CONTEXT_ANSWER, normalizeCitations, normalizeDelta,
} from './prompt.ts';
import { hybridSearch } from './retrieve.ts';

export type AnswerEvent =
  | { type: 'status'; stage: 'rewriting' | 'searching' | 'generating' }
  | { type: 'sources'; sources: Source[] }
  | { type: 'token'; value: string }
  | { type: 'followups'; items: string[] };

export interface AnswerInput {
  userId: string;
  userName?: string;
  question: string;
  documentIds: string[];
  history: ChatTurn[];
  signal: AbortSignal;
  emit: (event: AnswerEvent) => void;
}

export interface AnswerMetrics {
  query?: string;
  model?: string;
  isCached: boolean;
  retrievalMs?: number;
  firstTokenMs?: number;
  totalMs: number;
}

export interface AnswerResult {
  answer: string;
  sources: Source[];
  followUps: string[];
  metrics: AnswerMetrics;
}

/** The full RAG pipeline: rewrite → embed → (cache) → hybrid search → stream → follow-ups. */
export async function answerQuestion(input: AnswerInput): Promise<AnswerResult> {
  const { userId, question, documentIds, history, signal, emit } = input;
  const started = performance.now();
  const elapsed = () => Math.round(performance.now() - started);

  const reply = (answer: string, sources: Source[] = [], extra: Partial<AnswerMetrics> = {}): AnswerResult => {
    emit({ type: 'sources', sources });
    emit({ type: 'token', value: answer });
    return { answer, sources, followUps: [], metrics: { isCached: false, firstTokenMs: elapsed(), totalMs: elapsed(), ...extra } };
  };

  if (isGreeting(question)) return reply(greetingAnswer(input.userName));

  let query = question;
  if (history.length && llmEnabled) {
    emit({ type: 'status', stage: 'rewriting' });
    query = await rewriteQuery(question, history);
  }

  emit({ type: 'status', stage: 'searching' });
  const searchStarted = performance.now();
  const [corpus, queryVec] = await Promise.all([loadCorpus(userId), embedQuery(query)]);
  const scope = documentIds.length ? [...documentIds].sort().join(',') : 'all';
  const isStandalone = !history.length || query !== question;

  const cached = isStandalone ? findCachedAnswer(userId, scope, corpus.version, query, queryVec) : undefined;
  if (cached) {
    emit({ type: 'sources', sources: cached.sources });
    emit({ type: 'token', value: cached.answer });
    emit({ type: 'followups', items: cached.followUps });
    return {
      answer: cached.answer,
      sources: cached.sources,
      followUps: cached.followUps,
      metrics: { query, isCached: true, retrievalMs: elapsed(), firstTokenMs: elapsed(), totalMs: elapsed() },
    };
  }

  const sources = hybridSearch(corpus, queryVec, query, { documentIds });
  const retrievalMs = Math.round(performance.now() - searchStarted);
  if (!sources.length) return reply(NO_CONTEXT_ANSWER, [], { query, retrievalMs });
  if (!llmEnabled) {
    const answer = extractiveAnswer(sources);
    if (isStandalone) cacheAnswer(userId, { question: query, vec: queryVec, scope, version: corpus.version, answer, sources, followUps: [] });
    return reply(answer, sources, { query, retrievalMs });
  }

  emit({ type: 'sources', sources });
  emit({ type: 'status', stage: 'generating' });

  let answer = '';
  let firstTokenMs: number | undefined;
  try {
    for await (const raw of streamCompletion({ messages: buildMessages(question, sources, history), signal })) {
      firstTokenMs ??= elapsed();
      const delta = normalizeDelta(raw);
      answer += delta;
      emit({ type: 'token', value: delta });
    }
  } catch (err) {
    if (!signal.aborted) throw err;
  }
  answer = normalizeCitations(answer);

  let followUps: string[] = [];
  if (!signal.aborted && answer) {
    followUps = await suggestFollowUps(question, answer);
    emit({ type: 'followups', items: followUps });
    if (isStandalone) cacheAnswer(userId, { question: query, vec: queryVec, scope, version: corpus.version, answer, sources, followUps });
  }

  return {
    answer,
    sources,
    followUps,
    metrics: { query: query !== question ? query : undefined, model: currentModel() ?? undefined, isCached: false, retrievalMs, firstTokenMs, totalMs: elapsed() },
  };
}
