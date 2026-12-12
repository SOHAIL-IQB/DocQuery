import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

// Teach tailwind-merge the custom type scale (styles/index.css); otherwise it reads `text-meta`
// as a colour and drops the real colour class it appears with.
const twMerge = extendTailwindMerge({ extend: { theme: { text: ['label', 'meta', 'small', 'body-sm'] } } });

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));

export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(bytes < 10 * 1024 ? 1 : 0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function formatMs(ms?: number | null) {
  if (ms == null) return '—';
  return ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(ms < 10_000 ? 1 : 0)} s`;
}

const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
export function timeAgo(iso: string) {
  const seconds = (new Date(iso).getTime() - Date.now()) / 1000;
  const steps: Array<[number, Intl.RelativeTimeFormatUnit]> = [[60, 'second'], [3600, 'minute'], [86400, 'hour'], [604800, 'day'], [2629800, 'week'], [31557600, 'month']];
  for (let i = 0; i < steps.length; i++) {
    const [limit, unit] = steps[i];
    if (Math.abs(seconds) < limit) {
      const divisor = i === 0 ? 1 : steps[i - 1][0];
      return Math.abs(seconds) < 45 && i === 0 ? 'just now' : rtf.format(Math.round(seconds / divisor), unit);
    }
  }
  return rtf.format(Math.round(seconds / 31557600), 'year');
}

/** Short type label shown on library rows, e.g. "PDF", "Web", "Note". */
export function docKind(doc: { mimeType: string; sourceType?: string }) {
  if (doc.sourceType === 'url') return 'Web';
  if (doc.sourceType === 'note') return 'Note';
  if (doc.mimeType.includes('pdf')) return 'PDF';
  if (doc.mimeType.includes('word')) return 'DOCX';
  if (doc.mimeType.includes('markdown')) return 'MD';
  return 'TXT';
}

export const errorMessage = (err: unknown) => (err instanceof Error ? err.message : 'Something went wrong.');

/** "1 passage", "7 passages". */
export function plural(n: number, word: string): string {
  return `${n.toLocaleString()} ${word}${n === 1 ? '' : 's'}`;
}
