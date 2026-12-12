const STOPWORDS = new Set(
  'a an and are as at be but by for from has have how i if in into is it its me my of on or our so than that the their them then there these they this to was we were what when where which who why will with you your about can do does did not no'.split(' '),
);

export const tokenize = (text: string) =>
  (text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).filter((t) => !STOPWORDS.has(t) && (t.length > 1 || /\d/.test(t)));

export interface Bm25Index {
  postings: Map<string, Array<[doc: number, tf: number]>>;
  lengths: Uint32Array;
  avgLength: number;
}

export function buildBm25(texts: string[]): Bm25Index {
  const postings = new Map<string, Array<[number, number]>>();
  const lengths = new Uint32Array(texts.length);
  texts.forEach((text, doc) => {
    const tokens = tokenize(text);
    lengths[doc] = tokens.length;
    const tf = new Map<string, number>();
    for (const t of tokens) tf.set(t, (tf.get(t) ?? 0) + 1);
    for (const [term, count] of tf) {
      let list = postings.get(term);
      if (!list) postings.set(term, (list = []));
      list.push([doc, count]);
    }
  });
  const total = lengths.reduce((a, b) => a + b, 0);
  return { postings, lengths, avgLength: total / Math.max(texts.length, 1) };
}

/** Okapi BM25 scores for every passage that contains at least one query term. */
export function scoreBm25(index: Bm25Index, query: string, k1 = 1.2, b = 0.75): Map<number, number> {
  const scores = new Map<number, number>();
  const n = index.lengths.length;
  for (const term of new Set(tokenize(query))) {
    const list = index.postings.get(term);
    if (!list) continue;
    const idf = Math.log(1 + (n - list.length + 0.5) / (list.length + 0.5));
    for (const [doc, tf] of list) {
      const norm = tf + k1 * (1 - b + (b * index.lengths[doc]!) / index.avgLength);
      scores.set(doc, (scores.get(doc) ?? 0) + (idf * tf * (k1 + 1)) / norm);
    }
  }
  return scores;
}
