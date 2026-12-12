/** Pure text helpers behind citations: which sources an answer cites, and which sentence supports it. */

const STOP = new Set(['that', 'this', 'with', 'from', 'have', 'they', 'their', 'were', 'which', 'will', 'your', 'what', 'when', 'than', 'then', 'into', 'also', 'about', 'there', 'these', 'those', 'been', 'only', 'each']);
// "$18.4M" and "$18.4 million" should match: values drop their unit suffix.
const normalize = (w: string) => w.replace(/[.,]+$/, '').replace(/^([$€£]?\d[\d.,]*%?)[a-z]+$/, '$1');
const words = (text: string) =>
  new Set((text.toLowerCase().match(/[a-z0-9$€£%.,]+/g) ?? []).map(normalize).filter((w) => (w.length > 3 || /\d[.,%]|[$€£%]/.test(w)) && !STOP.has(w)));
/** Figures (money, percentages, decimals) are strong evidence; labels like "Q3" or "2026" are not. */
const weight = (w: string) => (/[$€£%]|\d[.,]\d/.test(w) ? 3 : 1);

/** Splits a passage into sentences and finds the one that best supports the answer. */
export function findEvidence(passage: string, answer: string, minScore = 2): { sentences: string[]; best: number } {
  const sentences = passage.match(/(?:[^.!?\n]|[.!?](?=[^\s.!?]))+(?:[.!?]+\s*|\n+|$)|\n+/g)?.filter((x) => x.trim()) ?? [passage];
  const target = words(answer);
  let best = -1;
  let bestScore = minScore - 1;
  sentences.forEach((sentence, i) => {
    let score = 0;
    for (const w of words(sentence)) if (target.has(w)) score += weight(w);
    if (score > bestScore) [best, bestScore] = [i, score];
  });
  return { sentences, best };
}

/** Passages are stored as written; drop markdown syntax so they read as text. */
export const plainText = (text: string) =>
  text
    // A line break before a lowercase word is a wrapped line (common in PDFs), not a new sentence.
    .replace(/\n[ \t]*(?=[a-z(])/g, ' ')
    .replace(/\*\*|__|`/g, '')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^\s*[-*]\s+/gm, '• ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    // Markdown tables: drop the |---| rule, read each row as "a · b · c".
    .replace(/^\s*\|?\s*:?-{2,}.*$\n?/gm, '')
    .replace(/^\s*\|(.*)\|\s*$/gm, (_, row: string) => row.split('|').map((c) => c.trim()).join(' · '));

/** The sentence of a passage that best matches some text, for one-line previews. */
export function excerpt(passage: string, against: string): string {
  const { sentences, best } = findEvidence(plainText(passage), against, 1);
  return (best > 0 ? '… ' : '') + sentences.slice(Math.max(best, 0)).join('').trim();
}

/** Indices (0-based) of the sources an answer cites with [n] marks. */
export function citedIndices(content: string, count: number): Set<number> {
  const cited = new Set<number>();
  for (const m of content.matchAll(/\[(\d+)\]/g)) {
    const i = Number(m[1]) - 1;
    if (i >= 0 && i < count) cited.add(i);
  }
  return cited;
}

/** Turns [1] into a link Markdown can render, leaving real links like [text](url) alone. */
/** Turns [n] marks into in-page links. Also maps the model's narrow no-break spaces and
 * non-breaking hyphens (in answers saved before the API normalised them) to plain ones. */
export const linkCitations = (text: string) =>
  text.replace(/[\u00A0\u2007\u202F]/g, ' ').replace(/[\u2010\u2011]/g, '-').replace(/\[(\d{1,2})\](?!\()/g, '[$1](#cite-$1)');
