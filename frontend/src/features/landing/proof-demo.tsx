import { Pause, Play, SkipForward } from 'lucide-react';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { CitationRing, QueryFlag } from '@/components/ui/marks';
import { StageLine } from '@/features/chat/stage-line';
import { cn, formatMs } from '@/lib/utils';
import { DEMO_SCRIPTS } from './demo-scripts';

type Phase = 'ask' | 'search' | 'type' | 'marked';
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Draws pen leader lines from each citation ring to its source slip in the margin. */
function useLeaders(container: React.RefObject<HTMLDivElement | null>, active: boolean, key: string) {
  const [paths, setPaths] = useState<string[]>([]);
  useLayoutEffect(() => {
    if (!active) return;
    // The parent's ref is attached after this child's layout effect on first mount,
    // so resolve the root inside measure, and measure again on the next frame.
    const measure = () => {
      const root = container.current;
      if (!root) return;
      if (!window.matchMedia('(min-width: 1024px)').matches) return setPaths([]);
      const box = root.getBoundingClientRect();
      const rings = [...root.querySelectorAll<HTMLElement>('[data-answer] [aria-label^="Source "]')];
      const seen = new Set<string>();
      const next: string[] = [];
      for (const ring of rings) {
        const n = ring.getAttribute('aria-label')!.match(/Source (\d+)/)![1]!;
        if (seen.has(n)) continue;
        seen.add(n);
        const slip = root.querySelector<HTMLElement>(`[data-slip="${n}"]`);
        if (!slip) continue;
        const a = ring.getBoundingClientRect();
        const b = slip.getBoundingClientRect();
        const answer = root.querySelector<HTMLElement>('[data-answer]')!.getBoundingClientRect();
        // Drop from the ring into the leading below its line, run right to the margin, then curve to the slip.
        const x1 = a.left + a.width / 2 - box.left;
        const y1 = a.bottom - box.top - 1;
        const yGap = y1 + 5;
        const xEdge = answer.right - box.left + 14;
        const x2 = b.left - box.left - 6;
        const y2 = b.top - box.top + 20;
        const bend = (x2 - xEdge) / 2;
        next.push(`M${x1},${y1} Q${x1},${yGap} ${x1 + 6},${yGap} H${xEdge} C${xEdge + bend},${yGap} ${x2 - bend},${y2} ${x2},${y2}`);
      }
      setPaths(next);
    };
    measure();
    const ro = new ResizeObserver(measure);
    const frame = requestAnimationFrame(() => {
      measure();
      if (container.current) ro.observe(container.current);
    });
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
    };
  }, [container, active, key]);
  return active ? paths : [];
}

/** The demo answers only use **bold** and [n] marks, so they skip the markdown parser the app uses. */
function DemoText({ text, streaming }: { text: string; streaming: boolean }) {
  const parts = text.split(/(\*\*[^*]+\*\*|\[\d\])/g);
  return (
    <div className={cn('galley', streaming && 'is-streaming')}>
      <p>
      {parts.map((part, i) => {
        if (part.startsWith('**') && part.endsWith('**') && part.length > 4) return <strong key={i}>{part.slice(2, -2)}</strong>;
        const cite = part.match(/^\[(\d)\]$/);
        if (cite) {
          return (
            <span key={i} role="img" aria-label={`Source ${cite[1]}`} className="mx-px inline-block align-baseline">
              <CitationRing n={Number(cite[1])} weight={0.7} />
            </span>
          );
        }
        // Mid-stream a bold run may be open ("**up to 30"): show the open part as bold already.
        const open = part.indexOf('**');
        if (open >= 0) return <span key={i}>{part.slice(0, open)}<strong>{part.slice(open + 2).replace(/\*+$/, '')}</strong></span>;
        return part.replace(/\*+$/, '');
      })}
      </p>
    </div>
  );
}

interface ScriptViewProps {
  index: number;
  root: React.RefObject<HTMLDivElement | null>;
  onMarked: () => void;
  /** Open already marked: the first proof a visitor sees is a finished one. */
  instant: boolean;
}

/** One example's timeline: question, search, typesetting, then marks. Keyed by index so state starts fresh. */
function ScriptView({ index, root, onMarked, instant }: ScriptViewProps) {
  const script = DEMO_SCRIPTS[index]!;
  const tokens = script.answer.split(/(?<=\s)/);
  const [phase, setPhase] = useState<Phase>(() => (instant || reducedMotion() ? 'marked' : 'ask'));
  const [words, setWords] = useState(0);

  useEffect(() => {
    if (instant || reducedMotion()) return onMarked();
    const timers = [setTimeout(() => setPhase('search'), 450), setTimeout(() => setPhase('type'), script.rewrite ? 1700 : 1150)];
    return () => timers.forEach(clearTimeout);
  }, [instant, script.rewrite, onMarked]);

  useEffect(() => {
    if (phase !== 'type') return;
    let w = 0;
    const id = setInterval(() => {
      w += 1;
      setWords(w);
      if (w >= tokens.length) {
        clearInterval(id);
        setTimeout(() => {
          setPhase('marked');
          onMarked();
        }, 250);
      }
    }, 55);
    return () => clearInterval(id);
  }, [phase, tokens.length, onMarked]);

  const paths = useLeaders(root, phase === 'marked', `${index}`);
  const showSources = phase === 'type' || phase === 'marked';
  const text = phase === 'marked' ? script.answer : tokens.slice(0, words).join('');

  return (
    <>
      <div className="row-span-2 flex flex-col items-start gap-3 pt-1 lg:items-end">
        <QueryFlag />
      </div>
      <div className="grid min-h-[13.5rem] content-start gap-4 sm:min-h-[12rem]">
        <p className="animate-[rise-in_400ms_var(--ease-out-expo)] text-[1.2rem] leading-snug font-semibold tracking-tight">{script.question}</p>
        {script.rewrite && phase !== 'ask' && (
          <p className="animate-[fade-in_300ms_ease-out] font-mono text-label text-blue">→ searched as “{script.rewrite}”</p>
        )}
        {(phase === 'ask' || phase === 'search') && <StageLine stage={phase === 'ask' ? 'rewriting' : 'searching'} sourceCount={0} />}
        {text && (
          <div data-answer>
            <DemoText text={text} streaming={phase === 'type'} />
          </div>
        )}
      </div>
      <ol className="col-start-2 mt-2 grid min-w-0 content-start gap-2 lg:col-start-3 lg:mt-0 xl:row-span-2" aria-label="Sources">
        {showSources &&
          script.sources.map((s, i) => (
            <li
              key={i}
              data-slip={i + 1}
              className="min-w-0 animate-[rise-in_420ms_var(--ease-out-expo)] rounded-sm border border-rule bg-paper-raised p-3 shadow-sheet"
              style={{ animationDelay: `${i * 90}ms`, animationFillMode: 'backwards' }}
            >
              <p className="flex items-baseline gap-2 text-meta font-medium">
                <span className="font-mono text-label text-red tabular">{i + 1}</span>
                <span className="truncate">{s.fileName}</span>
              </p>
              <p className="mt-0.5 font-mono text-label text-ink-faint tabular">passage {s.chunkIndex + 1} · match {Math.round(s.score * 100)}%</p>
              <p className="mt-2 font-serif text-small leading-relaxed text-ink-soft">{s.chunkText}</p>
            </li>
          ))}
      </ol>
      <svg className="pointer-events-none absolute inset-0 hidden size-full overflow-visible lg:block" aria-hidden="true">
        {paths.map((d, i) => (
          <path key={d} d={d} pathLength={1} fill="none" stroke="var(--red)" strokeWidth="1.4" strokeLinecap="round" className="pen-stroke" style={{ '--len': 1, '--pen-delay': `${120 + i * 140}ms`, '--pen-ms': '700ms' } as React.CSSProperties} />
        ))}
      </svg>
    </>
  );
}

export function ProofDemo() {
  const [index, setIndex] = useState(0);
  const [marked, setMarked] = useState(false);
  const [paused, setPaused] = useState(false);
  const [hovering, setHovering] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const onMarked = useCallback(() => setMarked(true), []);
  const { metrics } = DEMO_SCRIPTS[index]!;
  const [first, setFirst] = useState(true);
  const next = useCallback(() => {
    setFirst(false);
    setMarked(false);
    setIndex((i) => (i + 1) % DEMO_SCRIPTS.length);
  }, []);

  // Hold the finished proof, then move on.
  useEffect(() => {
    if (!marked || paused || hovering || reducedMotion()) return;
    // Long enough to read the finished proof before the next one is set.
    const t = setTimeout(next, 8000);
    return () => clearTimeout(t);
  }, [marked, paused, hovering, next]);

  return (
    <div
      ref={root}
      role="region"
      aria-label="Replay of real DocQuery answers over the sample documents"
      className="relative col-span-2 grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-3 sm:grid-cols-[3rem_minmax(0,1fr)] lg:col-span-3 lg:grid-cols-subgrid lg:gap-x-10 xl:crop-marks xl:col-span-1 xl:col-start-2 xl:row-span-2 xl:row-start-1 xl:self-start xl:grid-cols-[2.5rem_minmax(0,1fr)_14rem] xl:gap-x-6 xl:grid-rows-[auto_1fr_auto] xl:border xl:border-rule xl:bg-paper xl:px-7 xl:pt-7 xl:pb-4 xl:shadow-sheet"
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
    >
      <ScriptView key={index} index={index} root={root} onMarked={onMarked} instant={first} />
      {/* Slug line at the foot of the galley: controls, then the measured timings for this example. */}
      <div className="col-span-2 col-start-1 mt-5 flex flex-wrap items-center gap-x-1 gap-y-2 lg:col-span-1 lg:col-start-2 xl:col-span-3 xl:col-start-1 xl:border-t xl:border-dashed xl:border-guide xl:pt-3">
        <button type="button" onClick={() => setPaused((p) => !p)} className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-sm px-2 text-meta text-ink-faint hover:bg-paper-sunk hover:text-ink" aria-pressed={paused}>
          {paused ? <Play className="size-3.5" aria-hidden="true" /> : <Pause className="size-3.5" aria-hidden="true" />}
          {paused ? 'Resume replay' : 'Pause replay'}
        </button>
        <button type="button" onClick={next} className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-sm px-2 text-meta text-ink-faint hover:bg-paper-sunk hover:text-ink">
          <SkipForward className="size-3.5" aria-hidden="true" /> Next example
        </button>
        <span className="ml-auto font-mono text-label text-ink-faint tabular" title="Measured on a local run">
          galley {index + 1}/{DEMO_SCRIPTS.length} · search {formatMs(metrics.retrievalMs)} · first word {formatMs(metrics.firstTokenMs)} · total {formatMs(metrics.totalMs)}
        </span>
      </div>
    </div>
  );
}
