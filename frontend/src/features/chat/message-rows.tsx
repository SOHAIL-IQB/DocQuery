import { Check, Copy, CornerDownRight, ThumbsDown, ThumbsUp } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { QueryFlag } from '@/components/ui/marks';
import { Tooltip } from '@/components/ui/tooltip';
import { api } from '@/lib/api';
import type { Message, Source } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Answer } from './answer';
import { SourceList } from './source-slip';
import { MetricsSlug } from './stage-line';

/** Three-column galley row: gutter for proof flags, the typeset column, and the margin for sources. */
export function GalleyRow({ flag, children, margin, className }: { flag?: ReactNode; children: ReactNode; margin?: ReactNode; className?: string }) {
  return (
    <div className={cn('grid grid-cols-[2.25rem_minmax(0,1fr)] gap-x-3 sm:grid-cols-[3rem_minmax(0,1fr)] xl:grid-cols-[3rem_minmax(0,1fr)_19rem] xl:gap-x-8', className)}>
      <div className="pt-1">{flag}</div>
      <div className="min-w-0">{children}</div>
      {margin && <div className="col-span-2 col-start-1 mt-4 sm:col-start-2 sm:col-span-1 xl:col-start-3 xl:mt-0">{margin}</div>}
    </div>
  );
}

export function QuestionRow({ content }: { content: string }) {
  return (
    <GalleyRow flag={<QueryFlag />}>
      <p className="text-[1.125rem] leading-snug font-semibold tracking-tight whitespace-pre-wrap">{content}</p>
    </GalleyRow>
  );
}

function Feedback({ message }: { message: Message }) {
  const [value, setValue] = useState(message.feedback ?? 0);
  const send = async (next: -1 | 0 | 1) => {
    const prev = value;
    setValue(next);
    try {
      await api.patch(`/messages/${message._id}`, { feedback: next });
    } catch {
      setValue(prev);
      toast.error('Couldn’t save feedback.');
    }
  };
  return (
    <>
      <Tooltip label="Helpful">
        <Button size="icon-sm" variant="ghost" aria-label="Helpful" aria-pressed={value === 1} onClick={() => send(value === 1 ? 0 : 1)} className={cn(value === 1 && 'text-ok')}>
          <ThumbsUp />
        </Button>
      </Tooltip>
      <Tooltip label="Not helpful">
        <Button size="icon-sm" variant="ghost" aria-label="Not helpful" aria-pressed={value === -1} onClick={() => send(value === -1 ? 0 : -1)} className={cn(value === -1 && 'text-red')}>
          <ThumbsDown />
        </Button>
      </Tooltip>
    </>
  );
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <Tooltip label={copied ? 'Copied' : 'Copy answer'}>
      <Button
        size="icon-sm"
        variant="ghost"
        aria-label="Copy answer"
        onClick={async () => {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        }}
      >
        {copied ? <Check /> : <Copy />}
      </Button>
    </Tooltip>
  );
}

export function FollowUps({ items, onAsk, disabled }: { items: string[]; onAsk: (q: string) => void; disabled?: boolean }) {
  if (!items.length) return null;
  return (
    <ul className="mt-5 grid gap-1 border-t border-dashed border-rule pt-3" aria-label="Suggested follow-up questions">
      {items.map((q) => (
        <li key={q}>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onAsk(q)}
            className="group flex cursor-pointer items-start gap-2 rounded-xs py-1 text-left text-[0.9rem] text-ink-soft transition-colors hover:text-ink disabled:cursor-default disabled:opacity-50"
          >
            <CornerDownRight className="mt-0.5 size-4 shrink-0 text-blue transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            {q}
          </button>
        </li>
      ))}
    </ul>
  );
}

interface AnswerRowProps {
  message: Message;
  onAsk: (q: string) => void;
  isLast: boolean;
  busy: boolean;
  readOnly?: boolean;
}

export function AnswerRow({ message, onAsk, isLast, busy, readOnly }: AnswerRowProps) {
  const [active, setActive] = useState<number | null>(null);
  const sources: Source[] = message.sources ?? [];
  return (
    <GalleyRow margin={<SourceList sources={sources} content={message.content} active={active} onSelect={setActive} className="xl:sticky xl:top-4" />}>
      <Answer content={message.content} sources={sources} activeCitation={active} onCite={setActive} />
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1">
        <div className="-ml-1.5 flex items-center">
          <CopyButton text={message.content} />
          {!readOnly && <Feedback message={message} />}
        </div>
        <MetricsSlug metrics={message.metrics} />
      </div>
      {isLast && !readOnly && <FollowUps items={message.followUps ?? []} onAsk={onAsk} disabled={busy} />}
    </GalleyRow>
  );
}
