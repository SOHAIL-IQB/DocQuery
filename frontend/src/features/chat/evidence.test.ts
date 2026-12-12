import { describe, expect, it } from 'vitest';
import { citedIndices, excerpt, findEvidence, linkCitations, plainText } from './evidence';

const POLICY =
  'of arrangement once every six months through the People portal.\n\n## 4. Equipment\nNew remote-first and hybrid employees receive a one-time home office stipend of $1,200 to buy a desk, chair, monitor and accessories. After that, an annual equipment allowance of $300 is available.';

describe('citedIndices', () => {
  it('collects each cited source once, ignoring marks with no matching source', () => {
    expect([...citedIndices('Fact [1]. Another [2][1]. Bogus [9] and [0].', 3)]).toEqual([0, 1]);
  });
  it('is empty when nothing is cited', () => {
    expect(citedIndices('No marks here.', 4).size).toBe(0);
  });
});

describe('findEvidence', () => {
  it('picks the sentence that shares the most terms with the answer, weighting numbers', () => {
    const answer = 'The stipend is a one-time payment of $1,200 for a desk, chair, monitor and accessories [1].';
    const { sentences, best } = findEvidence(plainText(POLICY), answer);
    expect(sentences[best]).toContain('$1,200');
  });
  it('returns -1 when no sentence is a convincing match', () => {
    expect(findEvidence(POLICY, 'Completely unrelated words here').best).toBe(-1);
  });
  it('keeps the whitespace between sentences so text can be rejoined', () => {
    const { sentences } = findEvidence('First line.\n\nSecond line. Third.', 'x');
    expect(sentences.join('')).toBe('First line.\n\nSecond line. Third.');
  });
});

describe('plainText', () => {
  it('strips markdown emphasis, headings, bullets and links', () => {
    expect(plainText('## Title\n**Bold** and `code`\n- item\n[docs](https://x.y)')).toBe('Title\nBold and code\n• item\ndocs');
  });
});

describe('excerpt', () => {
  it('starts at the sentence matching the query and marks the cut', () => {
    expect(excerpt(POLICY, 'allowance')).toMatch(/^… After that, an annual equipment allowance/);
  });
  it('falls back to the start of the passage when nothing matches', () => {
    expect(excerpt('Alpha beta. Gamma.', 'zzzz')).toBe('Alpha beta. Gamma.');
  });
});

describe('linkCitations', () => {
  it('turns [n] into citation links but leaves markdown links alone', () => {
    expect(linkCitations('See [1] and [docs](https://x.y) [12].')).toBe('See [1](#cite-1) and [docs](https://x.y) [12](#cite-12).');
  });
});
