import { Check } from 'lucide-react';
import { Spinner } from '@/components/ui/marks';
import type { Metrics, Stage } from '@/lib/types';
import { cn, formatMs } from '@/lib/utils';

const STAGES: Array<{ id: Stage; label: string }> = [
  { id: 'rewriting', label: 'Reading the question' },
  { id: 'searching', label: 'Searching passages' },
  { id: 'generating', label: 'Setting the answer' },
];

/** The live pipeline, shown as a slug line under the question while the answer is being set. */
export function StageLine({ stage, sourceCount }: { stage: Stage | null; sourceCount: number }) {
  const current = stage ? STAGES.findIndex((s) => s.id === stage) : 0;
  return (
    <div role="status" aria-live="polite" className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[0.75rem] text-ink-faint">
      {STAGES.map((s, i) => {
        const done = i < current;
        const now = i === current;
        return (
          <span key={s.id} className={cn('inline-flex items-center gap-1.5', now && 'text-ink', done && 'text-ok')}>
            {done ? <Check className="size-3.5" aria-hidden="true" /> : now ? <Spinner className="size-3.5 text-red" /> : <span className="size-1.5 rounded-full bg-rule-strong" aria-hidden="true" />}
            {s.label}
            {s.id === 'searching' && done && sourceCount > 0 && <span className="text-ink-faint">· {sourceCount} found</span>}
          </span>
        );
      })}
    </div>
  );
}

/** Measured timings printed under a finished answer, like the slug at the foot of a galley. */
export function MetricsSlug({ metrics }: { metrics?: Metrics }) {
  if (!metrics) return null;
  const parts = metrics.isCached
    ? [`answered from cache in ${formatMs(metrics.totalMs)}`]
    : [
        metrics.retrievalMs != null && `search ${formatMs(metrics.retrievalMs)}`,
        metrics.firstTokenMs != null && `first word ${formatMs(metrics.firstTokenMs)}`,
        `total ${formatMs(metrics.totalMs)}`,
      ].filter(Boolean);
  return (
    <p className="font-mono text-[0.6875rem] text-ink-faint tabular">
      {metrics.isCached && <span className="mr-1.5 rounded-xs bg-blue-wash px-1 py-px text-blue">cached</span>}
      {parts.join(' · ')}
      {metrics.query && <span title={metrics.query}> · searched as “{metrics.query.length > 60 ? `${metrics.query.slice(0, 60)}…` : metrics.query}”</span>}
    </p>
  );
}
