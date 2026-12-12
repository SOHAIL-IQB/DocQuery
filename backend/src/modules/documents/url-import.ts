import { Readability } from '@mozilla/readability';
import { parseHTML } from 'linkedom';
import { badRequest } from '../../lib/errors.ts';
import { safeFetch } from '../../lib/safe-fetch.ts';
import { extractPages, MIME, type Page } from '../../rag/extract.ts';

export interface ImportedPage {
  title: string;
  url: string;
  bytes: number;
  mimeType: string;
  pages: Page[];
}

/** Downloads a public page (or PDF) and extracts its readable article text. */
export async function importUrl(input: string): Promise<ImportedPage> {
  const { url, contentType, body } = await safeFetch(input);
  const fallbackTitle = new URL(url).hostname + new URL(url).pathname.replace(/\/$/, '');

  if (contentType.includes('pdf')) {
    return { title: fallbackTitle.split('/').pop() || fallbackTitle, url, bytes: body.length, mimeType: MIME.pdf, pages: await extractPages(body, MIME.pdf) };
  }
  if (contentType.includes('text/plain') || contentType.includes('markdown')) {
    return { title: fallbackTitle, url, bytes: body.length, mimeType: MIME.txt, pages: await extractPages(body, MIME.txt) };
  }
  if (!contentType.includes('html')) throw badRequest('That link is not a web page, PDF or text file.');

  const { document } = parseHTML(body.toString('utf8'));
  const article = new Readability(document as never).parse();
  const text = (article?.textContent ?? document.body?.textContent ?? '').replace(/\n\s*\n\s*\n+/g, '\n\n').trim();
  if (text.length < 200) throw badRequest('Could not find readable text on that page.');
  const title = (article?.title || document.title || fallbackTitle).trim().slice(0, 180);
  return { title, url, bytes: Buffer.byteLength(text), mimeType: 'text/html', pages: [{ text }] };
}
