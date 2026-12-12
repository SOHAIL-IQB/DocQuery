import { complete, completeJson, llmEnabled } from '../ai/llm.ts';
import type { ChatTurn } from './prompt.ts';

const FOLLOW_UP_HINT = /\b(it|its|they|them|their|this|that|these|those|he|she|his|her|above|previous|earlier|more|also|else|same|second|first|last|other)\b|^(and|but|so|why|how about|what about)\b/i;

export const looksLikeFollowUp = (q: string) => q.split(/\s+/).length <= 6 || FOLLOW_UP_HINT.test(q);

/** Turns "what about the second one?" into a standalone search query using the conversation. */
export async function rewriteQuery(question: string, history: ChatTurn[]): Promise<string> {
  if (!llmEnabled || !history.length || !looksLikeFollowUp(question)) return question;
  const transcript = history.slice(-4).map((m) => `${m.role}: ${m.content.slice(0, 600)}`).join('\n');
  try {
    const query = await complete({
      fast: true,
      maxTokens: 300,
      temperature: 0,
      signal: AbortSignal.timeout(4000),
      messages: [
        { role: 'system', content: 'Rewrite the final user question as one standalone search query that includes the needed context from the conversation. Reply with the query only.' },
        { role: 'user', content: `${transcript}\nuser: ${question}` },
      ],
    });
    const clean = query.trim().replace(/^["']|["']$/g, '');
    return clean && clean.length < 400 ? clean : question;
  } catch {
    return question;
  }
}

const cleanList = (value: unknown, max: number, len: number) =>
  Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string' && v.trim().length > 0).slice(0, max).map((v) => v.trim().slice(0, len)) : [];

export async function suggestFollowUps(question: string, answer: string): Promise<string[]> {
  if (!llmEnabled) return [];
  const result = await completeJson<{ questions?: unknown }>(
    {
      fast: true,
      maxTokens: 400,
      temperature: 0.4,
      signal: AbortSignal.timeout(5000),
      messages: [
        { role: 'system', content: 'Suggest 3 short, specific follow-up questions (max 12 words each) the user could ask next about their documents. Reply with JSON: {"questions": string[]}' },
        { role: 'user', content: `Question: ${question}\n\nAnswer: ${answer.slice(0, 3000)}` },
      ],
    },
    {},
  );
  return cleanList(result.questions, 3, 140);
}

export interface DocumentInsights {
  summary?: string;
  topics?: string[];
  suggestedQuestions?: string[];
}

export async function documentInsights(fileName: string, text: string): Promise<DocumentInsights> {
  if (!llmEnabled) return {};
  const result = await completeJson<{ summary?: unknown; topics?: unknown; questions?: unknown }>(
    {
      fast: true,
      maxTokens: 900,
      temperature: 0.3,
      signal: AbortSignal.timeout(20_000),
      messages: [
        { role: 'system', content: 'You summarize documents. Reply with JSON only: {"summary": string (2-3 plain sentences), "topics": string[] (3-5 key topics, 1-3 words each), "questions": string[] (exactly 3 short, specific questions a reader could ask)}' },
        { role: 'user', content: `Document: "${fileName}"\n\n${text.slice(0, 8000)}` },
      ],
    },
    {},
  );
  return {
    summary: typeof result.summary === 'string' ? result.summary.trim().slice(0, 800) : undefined,
    topics: cleanList(result.topics, 5, 40),
    suggestedQuestions: cleanList(result.questions, 3, 160),
  };
}
