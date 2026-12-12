import type { Source } from '@/lib/types';

/** Real answers DocQuery produced over the bundled sample documents (fictional companies), with measured timings. */
export interface DemoScript {
  question: string;
  rewrite?: string;
  answer: string;
  sources: Source[];
  metrics: { retrievalMs: number; firstTokenMs: number; totalMs: number };
}

const POLICY = 'Northwind Remote Work Policy.md';
const REPORT = 'Aurora Q3 2026 Product Report.md';

export const DEMO_SCRIPTS: DemoScript[] = [
  {
    question: 'How many days can I work from another country?',
    answer: 'You may work from another country for **up to 30 calendar days per year** (split across no more than two trips) [1].',
    sources: [
      {
        documentId: 'policy',
        fileName: POLICY,
        chunkIndex: 4,
        score: 0.71,
        chunkText: 'Employees may work from another country for up to 30 calendar days per year, split across no more than two trips. Requests must be submitted at least 21 days in advance so Legal can check tax and immigration rules.',
      },
    ],
    metrics: { retrievalMs: 7, firstTokenMs: 1382, totalMs: 2155 },
  },
  {
    question: 'What is the home office stipend?',
    answer: 'The home office stipend is a **one-time payment of $1,200** provided to new remote-first and hybrid employees to purchase a desk, chair, monitor and accessories [1].',
    sources: [
      {
        documentId: 'policy',
        fileName: POLICY,
        chunkIndex: 3,
        score: 0.64,
        chunkText: 'New remote-first and hybrid employees receive a one-time home office stipend of $1,200 to buy a desk, chair, monitor and accessories. After that, an annual equipment allowance of $300 is available for replacements.',
      },
    ],
    metrics: { retrievalMs: 30, firstTokenMs: 950, totalMs: 1504 },
  },
  {
    question: 'And what about churn?',
    rewrite: 'What was the churn rate at the end of Q3 2026?',
    answer: '**Monthly gross churn at the end of Q3 2026 was 1.6% per month** [1][2]. This is the lowest churn rate since Aurora’s launch.',
    sources: [
      { documentId: 'report', fileName: REPORT, chunkIndex: 0, score: 0.58, chunkText: 'Net revenue retention was 118%, driven by upgrades to the Pro plan. Gross churn fell to 1.6% per month, the lowest since launch.' },
      { documentId: 'report', fileName: REPORT, chunkIndex: 1, score: 0.47, chunkText: 'Monthly gross churn | 2.1% | 1.6% | −0.5 pts' },
    ],
    metrics: { retrievalMs: 9, firstTokenMs: 1589, totalMs: 2235 },
  },
];

export const SAMPLE_QUESTIONS = ['What is the home office stipend?', 'What was ARR at the end of Q3?', 'What are the Q4 priorities?'];
