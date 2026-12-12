import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { normalizeModelText } from '../src/ai/llm.ts';
import { isPrivateAddress } from '../src/lib/safe-fetch.ts';
import { toMarkdown } from '../src/modules/chats/chats.service.ts';
import { cacheAnswer, findCachedAnswer } from '../src/rag/answer-cache.ts';
import { buildBm25, scoreBm25, tokenize } from '../src/rag/bm25.ts';
import { chunkPages, chunkText } from '../src/rag/chunker.ts';
import type { Corpus } from '../src/rag/corpus.ts';
import { looksLikeFollowUp } from '../src/rag/enrich.ts';
import { resolveMimeType } from '../src/rag/extract.ts';
import { buildContext, isGreeting, normalizeCitations } from '../src/rag/prompt.ts';
import { hybridSearch } from '../src/rag/retrieve.ts';

const unit = (values: number[]) => {
  const v = Float32Array.from(values);
  const n = Math.hypot(...v);
  return v.map((x) => x / n);
};

describe('chunker', () => {
  it('returns one chunk for short text and none for empty text', () => {
    assert.deepEqual(chunkText('Hello world.'), ['Hello world.']);
    assert.deepEqual(chunkText('   '), []);
  });

  it('splits long text into overlapping chunks within the size limit', () => {
    const text = Array.from({ length: 80 }, (_, i) => `Sentence number ${i} talks about topic ${i % 7}.`).join(' ');
    const chunks = chunkText(text, 300, 60);
    assert.ok(chunks.length > 5);
    for (const c of chunks) assert.ok(c.length <= 300);
    const words = text.split(' ').length;
    const covered = new Set(chunks.join(' ').split(' '));
    assert.ok(covered.size > 0 && words > 0);
    assert.ok(chunks.slice(1).every((c, i) => chunks[i]!.includes(c.split(' ')[0]!)), 'consecutive chunks overlap');
  });

  it('keeps the page number of every passage', () => {
    const passages = chunkPages([{ text: 'First page text.', page: 1 }, { text: 'Second page text.', page: 2 }]);
    assert.deepEqual(passages.map((p) => p.page), [1, 2]);
  });
});

describe('bm25', () => {
  it('drops stopwords and keeps numbers', () => {
    assert.deepEqual(tokenize('What is the ARR in Q3 2026?'), ['arr', 'q3', '2026']);
  });

  it('ranks the passage with the rare query term first', () => {
    const index = buildBm25(['the cat sat on the mat', 'invoice total is 4,200 dollars', 'the dog sat on the log']);
    const scores = scoreBm25(index, 'invoice total');
    assert.deepEqual([...scores.keys()], [1]);
  });
});

describe('hybrid search', () => {
  const corpus: Corpus = {
    version: 1,
    fileNames: new Map([['a', 'A.pdf'], ['b', 'B.pdf']]),
    chunks: [
      { documentId: 'a', text: 'Revenue grew to 18.4 million in Q3', chunkIndex: 0, page: 2, vec: unit([1, 0, 0]) },
      { documentId: 'a', text: 'Churn fell to 1.6 percent', chunkIndex: 1, vec: unit([0.9, 0.1, 0]) },
      { documentId: 'b', text: 'Employees get a 1200 dollar stipend', chunkIndex: 0, vec: unit([0, 1, 0]) },
      { documentId: 'b', text: 'Invoice number INV-2041 is due', chunkIndex: 1, vec: unit([0, 0, 1]) },
    ],
    bm25: buildBm25([]),
  };
  corpus.bm25 = buildBm25(corpus.chunks.map((c) => c.text));

  it('fuses vector and keyword rankings and keeps page numbers', () => {
    const results = hybridSearch(corpus, unit([1, 0.05, 0]), 'revenue Q3');
    assert.equal(results[0]!.chunkText, corpus.chunks[0]!.text);
    assert.equal(results[0]!.page, 2);
    assert.equal(results[0]!.fileName, 'A.pdf');
  });

  it('finds exact identifiers by keyword even when vectors disagree', () => {
    const results = hybridSearch(corpus, unit([1, 0, 0]), 'INV-2041');
    assert.ok(results.some((r) => r.chunkText.includes('INV-2041')));
  });

  it('respects the document filter and the per-document cap', () => {
    assert.ok(hybridSearch(corpus, unit([1, 0, 0]), 'revenue', { documentIds: ['b'] }).every((r) => r.documentId === 'b'));
    assert.equal(hybridSearch(corpus, unit([1, 0, 0]), 'revenue churn', { perDocument: 1 }).filter((r) => r.documentId === 'a').length, 1);
  });
});

describe('prompt helpers', () => {
  it('normalizes citation styles and strips a trailing sources list', () => {
    assert.equal(normalizeCitations('Fact 【1】 and [2†L4-L9].\n\n**Sources:**\n- A.pdf'), 'Fact [1] and [2].');
  });

  it('detects greetings but not real questions', () => {
    assert.ok(isGreeting('Hello!'));
    assert.ok(isGreeting('what can you do?'));
    assert.ok(!isGreeting('hello, what is the refund policy?'));
  });

  it('labels excerpts with file names and pages', () => {
    const ctx = buildContext([{ documentId: 'a', fileName: 'A.pdf', chunkText: 'Text', chunkIndex: 0, page: 3, score: 1 }]);
    assert.equal(ctx, '[1] ("A.pdf", page 3)\nText');
  });

  it('flags short or referential questions as follow-ups', () => {
    assert.ok(looksLikeFollowUp('and the second one?'));
    assert.ok(looksLikeFollowUp('Why did that happen there?'));
    assert.ok(!looksLikeFollowUp('Summarize the security requirements for remote employees in the policy document'));
  });
});

describe('answer cache', () => {
  const vec = unit([1, 2, 3]);
  const entry = { question: 'What was ARR in Q3?', vec, scope: 'all', version: 1, answer: 'A', sources: [], followUps: [] };

  it('matches rephrasings with the same key terms, within the same scope and version', () => {
    cacheAnswer('u1', entry);
    assert.equal(findCachedAnswer('u1', 'all', 1, 'what was the ARR in Q3', unit([3, 2, 1]))?.answer, 'A');
    assert.equal(findCachedAnswer('u1', 'all', 2, 'What was ARR in Q3?', vec), undefined);
    assert.equal(findCachedAnswer('u1', 'doc1', 1, 'What was ARR in Q3?', vec), undefined);
    assert.equal(findCachedAnswer('u2', 'all', 1, 'What was ARR in Q3?', vec), undefined);
  });

  it('never matches a question about different numbers', () => {
    assert.equal(findCachedAnswer('u1', 'all', 1, 'What was ARR in Q2?', vec), undefined);
  });
});

describe('security helpers', () => {
  it('blocks private, loopback and metadata addresses', () => {
    for (const ip of ['127.0.0.1', '10.1.2.3', '192.168.0.10', '172.20.0.1', '169.254.169.254', '0.0.0.0', '::1', 'fd00::1', '::ffff:127.0.0.1']) {
      assert.ok(isPrivateAddress(ip), ip);
    }
    for (const ip of ['8.8.8.8', '104.16.0.1', '2606:4700::1111']) assert.ok(!isPrivateAddress(ip), ip);
  });

  it('resolves MIME types from the type or the extension', () => {
    assert.equal(resolveMimeType('application/pdf', 'x'), 'application/pdf');
    assert.equal(resolveMimeType('application/octet-stream', 'notes.MD'), 'text/markdown');
    assert.equal(resolveMimeType('image/png', 'photo.png'), null);
  });
});

describe('chat export', () => {
  it('lists only cited sources, with location and the quoted passage', () => {
    const md = toMarkdown('Stipend', [
      { role: 'user', content: 'What is the stipend?' },
      {
        role: 'assistant',
        content: 'A one-time payment of $1,200 [2].',
        sources: [
          { fileName: 'Policy.md', chunkIndex: 0, chunkText: 'Unrelated passage.' },
          { fileName: 'Policy.pdf', page: 4, chunkIndex: 3, chunkText: 'New employees receive a one-time\n stipend of $1,200.' },
        ],
      },
    ]);
    assert.match(md, /\[2\] Policy\.pdf \(page 4, passage 4\)/);
    assert.match(md, /> New employees receive a one-time stipend of \$1,200\./);
    assert.doesNotMatch(md, /> Unrelated/);
    assert.doesNotMatch(md, /Unrelated passage/);
    assert.doesNotMatch(md, /\[1\] Policy\.md/);
  });

  it('quotes the sentence that supports the answer, not the start of the passage', () => {
    const md = toMarkdown('ARR', [
      {
        role: 'assistant',
        content: 'ARR reached $18.4 million [1].',
        sources: [{ fileName: 'Report.md', chunkIndex: 0, chunkText: '# Aurora report\nPrepared for leadership. **Annual recurring revenue reached $18.4 million**, up 14%.' }],
      },
    ]);
    assert.match(md, /> Annual recurring revenue reached \$18\.4 million, up 14%\./);
  });

  it('omits the sources block when an answer cites nothing', () => {
    const md = toMarkdown('Hi', [{ role: 'assistant', content: 'I could not find that in your documents.', sources: [{ fileName: 'a.md', chunkText: 'x' }] }]);
    assert.doesNotMatch(md, /Sources/);
  });
});


describe('normalizeModelText', () => {
  it('maps typographic spaces and hyphens to plain ones', () => {
    assert.equal(normalizeModelText('one\u2011time stipend of\u202F$1,200 within 60\u00A0days'), 'one-time stipend of $1,200 within 60 days');
  });
});
