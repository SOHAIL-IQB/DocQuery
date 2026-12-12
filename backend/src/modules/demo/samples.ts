import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const read = (file: string) => readFileSync(join(import.meta.dirname, 'samples', file), 'utf8');

/** Sample documents for the instant demo workspace, with insights written ahead of time. */
export const DEMO_SAMPLES = [
  {
    fileName: 'Northwind Remote Work Policy.md',
    content: read('remote-work-policy.md'),
    summary: 'Northwind Labs’ policy for hybrid, remote-first and office-based work. It sets core hours, home office stipends and allowances, rules for working abroad, security requirements and wellbeing benefits.',
    topics: ['Work arrangements', 'Core hours', 'Equipment stipend', 'Working abroad', 'Security'],
    suggestedQuestions: [
      'How many days can I work from another country?',
      'What is the home office stipend?',
      'What are the core hours?',
    ],
  },
  {
    fileName: 'Aurora Q3 2026 Product Report.md',
    content: read('aurora-q3-report.md'),
    summary: 'Aurora’s Q3 2026 results: ARR grew to $18.4M with 118% net revenue retention and lower churn, while onboarding time rose to 19 days. It lists what shipped, customer feedback, challenges and Q4 priorities.',
    topics: ['ARR growth', 'Retention', 'Onboarding', 'Dashboard performance', 'Q4 priorities'],
    suggestedQuestions: [
      'What was ARR at the end of Q3?',
      'What are the Q4 priorities?',
      'Why did onboarding time increase?',
    ],
  },
];
