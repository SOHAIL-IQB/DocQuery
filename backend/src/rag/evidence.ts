/**
 * Finds the sentence in a passage that best supports an answer, for quoting in exports.
 * Mirrors the frontend's `features/chat/evidence.ts`, which underlines the same sentence in the UI.
 */

const STOP = new Set(['that', 'this', 'with', 'from', 'have', 'they', 'their', 'were', 'which', 'will', 'your', 'what', 'when', 'than', 'then', 'into', 'also', 'about', 'there', 'these', 'those', 'been', 'only', 'each']);

const normalize = (w: string) => w.replace(/[.,]+$/, '').replace(/^([$€£]?\d[\d.,]*%?)[a-z]+$/, '$1');
const words = (text: string) =>
  new Set((text.toLowerCase().match(/[a-z0-9$€£%.,]+/g) ?? []).map(normalize).filter((w) => (w.length > 3 || /\d[.,%]|[$€£%]/.test(w)) && !STOP.has(w)));
const weight = (w: string) => (/[$€£%]|\d[.,]\d/.test(w) ? 3 : 1);

/** Markdown passage as plain text: no emphasis, headings or links; table rows read as "a · b · c". */
export const plainText = (text: string) =>
  text
    // A line break before a lowercase word is a wrapped line (common in PDFs), not a new sentence.
    .replace(/\n[ \t]*(?=[a-z(])/g, ' ')
    .replace(/\*\*|__|`/g, '')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/^\s*\|?\s*:?-{2,}.*$\n?/gm, '')
    .replace(/^\s*\|(.*)\|\s*$/gm, (_, row: string) => row.split('|').map((c) => c.trim()).join(' · '));

/** The best-supporting sentence of a passage, or its opening when nothing matches clearly. */
export function supportingSentence(passage: string, answer: string, max = 320): string {
  const text = plainText(passage);
  const sentences = text.match(/(?:[^.!?\n]|[.!?](?=[^\s.!?]))+(?:[.!?]+|\n|$)/g)?.map((s) => s.trim()).filter(Boolean) ?? [text];
  const target = words(answer);
  let best = -1;
  let bestScore = 1;
  sentences.forEach((sentence, i) => {
    let score = 0;
    for (const w of words(sentence)) if (target.has(w)) score += weight(w);
    if (score > bestScore) [best, bestScore] = [i, score];
  });
  const picked = best >= 0 ? sentences[best]! : text.replace(/\s+/g, ' ').trim();
  return picked.length > max ? `${picked.slice(0, max).trim()}…` : picked;
}
