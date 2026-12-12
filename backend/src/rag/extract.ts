import mammoth from 'mammoth';
import { PDFParse } from 'pdf-parse';
import { AppError } from '../lib/errors.ts';

export const MIME = {
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  txt: 'text/plain',
  md: 'text/markdown',
} as const;

export interface Page {
  text: string;
  page?: number;
}

export function resolveMimeType(mimetype = '', fileName = ''): string | null {
  if ((Object.values(MIME) as string[]).includes(mimetype)) return mimetype;
  const ext = fileName.split('.').pop()?.toLowerCase() ?? '';
  return MIME[ext as keyof typeof MIME] ?? null;
}

const clean = (text: string) => text.replace(/\u0000/g, '').trim();

/** Extracts text, keeping page numbers for PDFs so answers can cite "page 4". */
export async function extractPages(buffer: Buffer, mimeType: string): Promise<Page[]> {
  let pages: Page[];
  if (mimeType === MIME.pdf) {
    const parser = new PDFParse({ data: new Uint8Array(buffer) });
    try {
      const result = await parser.getText();
      pages = result.pages.map((p) => ({ text: clean(p.text), page: p.num }));
    } finally {
      await parser.destroy();
    }
  } else if (mimeType === MIME.docx) {
    pages = [{ text: clean((await mammoth.extractRawText({ buffer })).value) }];
  } else if (mimeType === MIME.txt || mimeType === MIME.md) {
    pages = [{ text: clean(buffer.toString('utf8')) }];
  } else {
    throw new AppError(415, 'UNSUPPORTED_TYPE', 'Unsupported file type.');
  }
  pages = pages.filter((p) => p.text);
  if (!pages.length) {
    throw new AppError(422, 'NO_TEXT', 'No readable text found in this file. Scanned or image-only PDFs are not supported yet.');
  }
  return pages;
}
