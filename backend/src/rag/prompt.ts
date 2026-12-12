import type { Source } from '../models/message.ts';

const MAX_CONTEXT_CHARS = 14_000;
const HISTORY_MESSAGES = 6;

export const SYSTEM_PROMPT = `You are DocQuery, a precise research assistant. Answer using ONLY the numbered document excerpts provided.
Rules:
- Ground every claim in the excerpts and cite them inline with ASCII square brackets right after the claim, like [1] or [2][3]. Never use other citation styles.
- If the excerpts don't contain the answer, say so plainly and suggest what to ask or upload instead. Never invent facts.
- Start directly with the answer, then supporting detail. Use Markdown (short paragraphs, lists, tables, **bold** key terms) when it helps.
- Do not add a "Sources" or "References" section; the app shows sources itself.
- Use the conversation only to understand follow-up questions; the excerpts are the source of truth.`;

const label = (s: Source) => `"${s.fileName}"${s.page ? `, page ${s.page}` : ''}`;

export function buildContext(sources: Source[]): string {
  let context = '';
  sources.forEach((s, i) => {
    const block = `[${i + 1}] (${label(s)})\n${s.chunkText}\n\n`;
    if (context.length + block.length <= MAX_CONTEXT_CHARS) context += block;
  });
  return context.trim();
}

export type ChatTurn = { role: 'user' | 'assistant'; content: string };

export const buildMessages = (question: string, sources: Source[], history: ChatTurn[]) => [
  { role: 'system' as const, content: SYSTEM_PROMPT },
  ...history.slice(-HISTORY_MESSAGES).map((m) => ({ role: m.role, content: m.content.slice(0, 2000) })),
  { role: 'user' as const, content: `DOCUMENT EXCERPTS:\n${buildContext(sources)}\n\nQUESTION: ${question}` },
];

/** Models sometimes emit 【1】 or [1†L3]; normalize to [1] and drop trailing "Sources" sections. */
export const normalizeDelta = (text: string) => text.replace(/【/g, '[').replace(/】/g, ']');
export const normalizeCitations = (text: string) =>
  normalizeDelta(text)
    .replace(/\[(\d{1,2})†[^\]]*\]/g, '[$1]')
    .replace(/\n+\**(?:Sources?|References?)\**:?\**[^\n]*(?:\n[-*] .*)*\s*$/i, '')
    .trim();

export const NO_CONTEXT_ANSWER =
  "I couldn't find anything about that in the selected documents. Try rephrasing, choosing different documents, or adding a file that covers this topic.";

export const extractiveAnswer = (sources: Source[]) =>
  `**AI writing is not configured** (set \`GROQ_API_KEY\`), so here are the most relevant passages:\n\n${sources
    .slice(0, 3)
    .map((s, i) => `> ${s.chunkText.slice(0, 420).replace(/\n+/g, ' ')}${s.chunkText.length > 420 ? '…' : ''} [${i + 1}]`)
    .join('\n\n')}`;

const GREETINGS = new Set(['hello', 'hi', 'hey', 'yo', 'hola', 'good morning', 'good afternoon', 'good evening', 'how are you', 'what can you do', 'who are you', 'help', 'thanks', 'thank you']);
export const isGreeting = (q: string) => GREETINGS.has(q.toLowerCase().replace(/[^a-z ]/g, '').trim());
export const greetingAnswer = (name?: string) =>
  `Hi${name && name !== 'User' ? ` ${name}` : ''}! I'm **DocQuery**. Add PDFs, Word files, web pages or notes, then ask anything about them. Every answer is written only from your documents and cites the exact passages, with page numbers for PDFs.`;
