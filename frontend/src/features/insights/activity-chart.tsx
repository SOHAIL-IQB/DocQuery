import { useState } from 'react';
import type { Insights } from '@/lib/types';

const H = 160;
const fmtDay = (iso: string, opts: Intl.DateTimeFormatOptions) => new Date(`${iso}T00:00:00`).toLocaleDateString('en', opts);

/** Questions per day over two weeks: one series, one ink, a tooltip on every bar. */
export function ActivityChart({ data }: { data: Insights['activity'] }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(4, ...data.map((d) => d.questions));
  const ticks = [0, Math.round(max / 2), max];
  const total = data.reduce((s, d) => s + d.questions, 0);

  return (
    <figure className="grid gap-3">
      <figcaption className="flex items-baseline justify-between gap-3">
        <span className="font-semibold">Questions asked</span>
        <span className="font-mono text-[0.75rem] text-ink-faint tabular">{total} in 14 days</span>
      </figcaption>
      <div className="relative grid grid-cols-[2rem_1fr] gap-2">
        <div className="relative font-mono text-[0.66rem] text-ink-faint tabular" style={{ height: H }} aria-hidden="true">
          {ticks.map((t) => (
            <span key={t} className="absolute right-0 -translate-y-1/2" style={{ top: H - (t / max) * H }}>{t}</span>
          ))}
        </div>
        <div className="relative" style={{ height: H }} onMouseLeave={() => setHover(null)}>
          {ticks.map((t) => (
            <div key={t} className="absolute inset-x-0 border-t border-rule" style={{ top: H - (t / max) * H }} aria-hidden="true" />
          ))}
          <ol className="absolute inset-0 flex items-end gap-[2px]">
            {data.map((d, i) => {
              const h = d.questions ? Math.max(3, (d.questions / max) * H) : 0;
              const label = `${fmtDay(d.date, { weekday: 'short', month: 'short', day: 'numeric' })}: ${d.questions} ${d.questions === 1 ? 'question' : 'questions'}`;
              return (
                <li key={d.date} className="relative flex h-full flex-1 items-end">
                  <button
                    type="button"
                    aria-label={label}
                    onMouseEnter={() => setHover(i)}
                    onFocus={() => setHover(i)}
                    onBlur={() => setHover(null)}
                    className="flex h-full w-full cursor-default items-end justify-center focus-visible:outline-offset-0"
                  >
                    <span
                      className="block w-full max-w-7 rounded-t-[4px] bg-blue transition-[height,opacity] duration-500 ease-out"
                      style={{ height: h, opacity: hover === null || hover === i ? 1 : 0.45 }}
                    />
                  </button>
                  {hover === i && (
                    <span role="tooltip" className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 -translate-x-1/2 rounded-sm bg-ink px-2 py-1 text-xs whitespace-nowrap text-paper" style={{ bottom: h + 6, marginBottom: 0 }}>
                      {label}
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        </div>
      </div>
      <div className="ml-10 flex justify-between font-mono text-[0.66rem] text-ink-faint" aria-hidden="true">
        <span>{fmtDay(data[0]!.date, { month: 'short', day: 'numeric' })}</span>
        <span>Today</span>
      </div>
      <details className="text-[0.8125rem] text-ink-soft">
        <summary className="cursor-pointer text-ink-faint hover:text-ink">Show as table</summary>
        <table className="mt-2 w-full text-left tabular">
          <thead><tr className="text-ink-faint"><th className="py-1 font-medium">Day</th><th className="py-1 font-medium">Questions</th></tr></thead>
          <tbody>{data.map((d) => <tr key={d.date} className="border-t border-rule"><td className="py-1">{fmtDay(d.date, { weekday: 'short', month: 'short', day: 'numeric' })}</td><td className="py-1">{d.questions}</td></tr>)}</tbody>
        </table>
      </details>
    </figure>
  );
}
