import { ThumbsDown, ThumbsUp } from 'lucide-react';
import { useEffect } from 'react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/marks';
import { useInsights } from '@/hooks/queries';
import { formatBytes, formatMs } from '@/lib/utils';
import { ActivityChart } from './activity-chart';

function Ledger({ rows }: { rows: Array<{ label: string; value: string; note?: string }> }) {
  return (
    <dl className="grid">
      {rows.map((r) => (
        <div key={r.label} className="grid grid-cols-[1fr_auto] items-baseline gap-x-4 border-b border-rule py-2.5 last:border-0">
          <dt className="text-[0.9rem] text-ink-soft">{r.label}</dt>
          <dd className="font-mono text-[0.95rem] font-medium tabular">{r.value}</dd>
          {r.note && <dd className="col-span-2 text-[0.75rem] text-ink-faint">{r.note}</dd>}
        </div>
      ))}
    </dl>
  );
}

const Panel = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="grid content-start gap-3 rounded-md border border-rule bg-paper-raised p-5">
    <h2 className="font-mono text-[0.66rem] tracking-wide text-blue uppercase">{title}</h2>
    {children}
  </section>
);

export default function InsightsPage() {
  const { data, isLoading, error, refetch } = useInsights();
  useEffect(() => {
    document.title = 'Insights · DocQuery';
  }, []);

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto grid w-full max-w-5xl gap-6 px-4 py-8 pt-16 sm:px-6 md:pt-10">
        <header className="grid gap-1">
          <h1 className="text-2xl font-semibold tracking-tight">Insights</h1>
          <p className="text-ink-soft">How your library is used and how fast answers come back.</p>
        </header>

        {error ? (
          <div className="grid justify-items-start gap-2 rounded-md border border-red/30 bg-red-wash p-4 text-sm">
            <p>Couldn’t load insights.</p>
            <Button size="sm" onClick={() => refetch()}>Try again</Button>
          </div>
        ) : isLoading || !data ? (
          <div className="grid gap-4 md:grid-cols-3">
            <Skeleton className="h-64 md:col-span-2" />
            <Skeleton className="h-64" />
          </div>
        ) : (
          <>
            <div className="grid gap-4 md:grid-cols-3">
              <section className="rounded-md border border-rule bg-paper-raised p-5 md:col-span-2">
                <ActivityChart data={data.activity} />
              </section>
              <Panel title="Speed">
                <Ledger
                  rows={[
                    { label: 'First word appears', value: formatMs(data.performance.avgFirstTokenMs), note: 'Average time until the answer starts streaming' },
                    { label: 'Full answer', value: formatMs(data.performance.avgTotalMs) },
                    {
                      label: 'Answered from cache',
                      value: data.performance.cacheHitRate == null ? '—' : `${Math.round(data.performance.cacheHitRate * 100)}%`,
                      note: 'Repeat or reworded questions return instantly',
                    },
                  ]}
                />
              </Panel>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              <Panel title="Library">
                <Ledger
                  rows={[
                    { label: 'Documents', value: `${data.totals.readyDocuments}/${data.totals.documents}`, note: data.totals.documents > data.totals.readyDocuments ? 'Some documents are still reading or failed' : undefined },
                    { label: 'Indexed passages', value: data.totals.chunks.toLocaleString() },
                    { label: 'Storage', value: `${formatBytes(data.storage.usedBytes)} / ${formatBytes(data.storage.limitBytes)}` },
                  ]}
                />
              </Panel>
              <Panel title="Conversations">
                <Ledger rows={[{ label: 'Chats', value: String(data.totals.chats) }, { label: 'Questions', value: String(data.totals.questions) }]} />
                <div className="flex items-center gap-4 pt-1 text-sm text-ink-soft">
                  <span className="inline-flex items-center gap-1.5"><ThumbsUp className="size-4 text-ok" aria-hidden="true" /> {data.feedback.up} helpful</span>
                  <span className="inline-flex items-center gap-1.5"><ThumbsDown className="size-4 text-red" aria-hidden="true" /> {data.feedback.down} not helpful</span>
                </div>
              </Panel>
              <Panel title="Most cited">
                {data.topDocuments.length ? (
                  <ol className="grid gap-3">
                    {data.topDocuments.map((d) => {
                      const max = data.topDocuments[0]!.citations;
                      return (
                        <li key={d.documentId} className="grid gap-1">
                          <span className="flex items-baseline justify-between gap-3 text-[0.875rem]">
                            <Link to={`/app/library?doc=${d.documentId}`} className="truncate hover:text-blue">{d.fileName}</Link>
                            <span className="font-mono text-[0.75rem] text-ink-faint tabular">{d.citations}</span>
                          </span>
                          <span className="h-1.5 rounded-r-[4px] bg-blue" style={{ width: `${Math.max(4, (d.citations / max) * 100)}%` }} aria-hidden="true" />
                        </li>
                      );
                    })}
                  </ol>
                ) : (
                  <p className="text-sm text-ink-faint">Ask a few questions to see which documents answer most.</p>
                )}
              </Panel>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
