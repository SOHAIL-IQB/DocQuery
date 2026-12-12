import { FileText } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { CitationRing } from '@/components/ui/marks';
import type { Source } from '@/lib/types';
import { cn } from '@/lib/utils';
import { citedIndices, findEvidence, plainText } from './evidence';

interface SourceSlipProps {
  source: Source;
  answer: string;
  index: number;
  active: boolean;
  onSelect: (index: number) => void;
}

/** A source passage pinned in the margin, like a slip clipped to a proof. */
export function SourceSlip({ source, answer, index, active, onSelect }: SourceSlipProps) {
  const [expanded, setExpanded] = useState(false);
  const ref = useRef<HTMLLIElement>(null);

  const open = expanded || active;
  useEffect(() => {
    if (active) ref.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [active]);

  return (
    <li
      ref={ref}
      className={cn(
        'group relative rounded-sm border bg-paper-raised transition-[border-color,box-shadow] duration-200',
        active ? 'border-red/50 shadow-[0_0_0_3px_var(--red-wash)]' : 'border-rule hover:border-rule-strong',
      )}
    >
      <button type="button" onClick={() => { onSelect(index); setExpanded(!open); }} className="flex w-full cursor-pointer items-start gap-2.5 p-2.5 text-left" aria-expanded={open}>
        <span className="pt-px text-[1.05rem]">
          <CitationRing n={index + 1} weight={source.score} active={active} animate={false} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5 text-[0.8125rem] font-medium">
            <FileText className="size-3.5 shrink-0 text-ink-faint" aria-hidden="true" />
            <span className="truncate">{source.fileName}</span>
          </span>
          <span className="mt-0.5 block font-mono text-[0.6875rem] text-ink-faint tabular">
            {source.page ? `p. ${source.page} · ` : ''}passage {source.chunkIndex + 1} · match {Math.round(source.score * 100)}%
          </span>
        </span>
      </button>
      <Passage text={source.chunkText} answer={answer} open={open} />
    </li>
  );
}

interface SourceListProps {
  sources: Source[];
  /** The answer text: cited passages are shown, the rest fold away. */
  content: string;
  active: number | null;
  onSelect: (i: number) => void;
  className?: string;
}

/** The passage text. Collapsed, it opens at the supporting sentence; that sentence is always marked. */
function Passage({ text, answer, open }: { text: string; answer: string; open: boolean }) {
  const { sentences, best } = useMemo(() => findEvidence(plainText(text), answer), [text, answer]);
  const from = open || best < 1 ? 0 : best;
  return (
    <p className={cn('px-2.5 pb-2.5 font-serif text-[0.84rem] leading-relaxed text-ink-soft whitespace-pre-line', !open && 'line-clamp-3')}>
      {from > 0 && '… '}
      {sentences.slice(from).map((sentence, i) =>
        i + from === best ? (
          <mark key={i} className="bg-transparent text-ink underline decoration-red/60 decoration-[1.5px] underline-offset-[3px]">{sentence}</mark>
        ) : (
          <span key={i}>{sentence}</span>
        ),
      )}
    </p>
  );
}

export function SourceList({ sources, content, active, onSelect, className }: SourceListProps) {
  const [showAll, setShowAll] = useState(false);
  if (!sources.length) return null;
  const cited = citedIndices(content, sources.length);
  // Before any mark is set, keep the three best matches in view.
  const primary = cited.size ? cited : new Set(sources.slice(0, 3).map((_, i) => i));
  const visible = sources.map((_, i) => i).filter((i) => showAll || primary.has(i) || i === active);
  const hidden = sources.length - visible.length;

  return (
    <div className={className}>
      <h3 className="mb-2 font-mono text-[0.6875rem] tracking-wide text-blue uppercase">
        {cited.size ? `Cited · ${cited.size} of ${sources.length}` : `Sources · ${sources.length}`}
      </h3>
      <ol className="grid gap-2">
        {visible.map((i) => (
          <SourceSlip key={`${sources[i]!.documentId}-${sources[i]!.chunkIndex}`} source={sources[i]!} answer={content} index={i} active={active === i} onSelect={onSelect} />
        ))}
      </ol>
      {(hidden > 0 || showAll) && sources.length > primary.size && (
        <button type="button" onClick={() => setShowAll(!showAll)} className="mt-2 cursor-pointer rounded-xs px-1 py-0.5 font-mono text-[0.6875rem] text-ink-faint hover:text-ink" aria-expanded={showAll}>
          {showAll ? 'Show cited only' : `+ ${hidden} more searched`}
        </button>
      )}
    </div>
  );
}
