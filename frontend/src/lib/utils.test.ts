import { describe, expect, it } from 'vitest';
import { cn, docKind, formatBytes, formatMs, plural } from './utils';

describe('utils', () => {
  it('keeps a colour class alongside a custom text size', () => {
    expect(cn('text-on-red', 'text-meta')).toBe('text-on-red text-meta');
    expect(cn('text-meta', 'text-label')).toBe('text-label');
  });
  it('formats sizes', () => {
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(4200)).toBe('4.1 KB');
    expect(formatBytes(3 * 1024 * 1024)).toBe('3.0 MB');
  });
  it('formats durations', () => {
    expect(formatMs(7)).toBe('7 ms');
    expect(formatMs(1382)).toBe('1.4 s');
    expect(formatMs(null)).toBe('—');
  });
  it('pluralises', () => {
    expect(plural(1, 'passage')).toBe('1 passage');
    expect(plural(7, 'passage')).toBe('7 passages');
  });
  it('labels document kinds', () => {
    expect(docKind({ mimeType: 'application/pdf' })).toBe('PDF');
    expect(docKind({ mimeType: 'text/html', sourceType: 'url' })).toBe('Web');
    expect(docKind({ mimeType: 'text/markdown' })).toBe('MD');
  });
});
