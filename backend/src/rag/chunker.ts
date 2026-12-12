import type { Page } from './extract.ts';

export interface Passage {
  text: string;
  page?: number;
}

const normalize = (text: string) =>
  text.replace(/\r\n?/g, '\n').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();

/** Splits text into overlapping passages, cutting at paragraph, sentence or word boundaries. */
export function chunkText(input: string, size = 900, overlap = 150): string[] {
  const text = normalize(input ?? '');
  if (text.length <= size) return text ? [text] : [];
  const chunks: string[] = [];
  let start = 0;
  while (start < text.length) {
    let end = Math.min(start + size, text.length);
    if (end < text.length) {
      const window = text.slice(start, end);
      const minCut = Math.floor(size * 0.5);
      const cuts = [
        window.lastIndexOf('\n\n'),
        Math.max(window.lastIndexOf('. '), window.lastIndexOf('? '), window.lastIndexOf('! '), window.lastIndexOf('.\n')),
        window.lastIndexOf('\n'),
        window.lastIndexOf(' '),
      ];
      const cut = cuts.find((i) => i >= minCut);
      if (cut !== undefined) end = start + cut + 1;
    }
    const chunk = text.slice(start, end).trim();
    if (chunk) chunks.push(chunk);
    if (end >= text.length) break;
    let next = Math.max(end - overlap, start + 1);
    const space = text.indexOf(' ', next);
    if (space !== -1 && space < end) next = space + 1;
    start = next;
  }
  return chunks;
}

/** Chunks page by page so every passage keeps the page it came from. */
export const chunkPages = (pages: Page[]): Passage[] =>
  pages.flatMap((p) => chunkText(p.text).map((text) => ({ text, page: p.page })));
