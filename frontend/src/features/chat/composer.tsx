import { ArrowUp, Files, Square } from 'lucide-react';
import { Popover } from 'radix-ui';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Kbd } from '@/components/ui/marks';
import type { DocumentItem } from '@/lib/types';
import { cn } from '@/lib/utils';

interface ComposerProps {
  onSend: (question: string) => void;
  onStop: () => void;
  streaming: boolean;
  documents: DocumentItem[];
  scope: string[];
  onScopeChange: (ids: string[]) => void;
  autoFocus?: boolean;
}

const MAX = 4000;

function ScopePicker({ documents, scope, onScopeChange }: Pick<ComposerProps, 'documents' | 'scope' | 'onScopeChange'>) {
  const ready = documents.filter((d) => d.status === 'Ready');
  const label = scope.length === 0 ? 'All documents' : scope.length === 1 ? ready.find((d) => d._id === scope[0])?.fileName ?? '1 document' : `${scope.length} documents`;
  const toggle = (id: string) => onScopeChange(scope.includes(id) ? scope.filter((x) => x !== id) : [...scope, id]);
  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <Button size="sm" variant="ghost" className="max-w-[14rem] text-ink-soft" aria-label={`Search in: ${label}`}>
          <Files />
          <span className="truncate">{label}</span>
        </Button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content align="start" sideOffset={8} className="z-50 w-80 rounded-md border border-rule bg-paper-raised p-2 shadow-sheet data-[state=open]:animate-[pop-in_140ms_var(--ease-out-expo)]">
          <p className="px-2 pt-1 pb-2 text-xs text-ink-faint">Answer from</p>
          <button type="button" onClick={() => onScopeChange([])} className={cn('flex w-full cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm hover:bg-paper-sunk', scope.length === 0 && 'font-medium')}>
            <input type="checkbox" readOnly checked={scope.length === 0} tabIndex={-1} className="accent-[var(--red)]" />
            All documents
          </button>
          <div className="my-1 h-px bg-rule" />
          <ul className="max-h-64 overflow-y-auto">
            {ready.length === 0 && <li className="px-2 py-2 text-sm text-ink-faint">No ready documents yet.</li>}
            {ready.map((d) => (
              <li key={d._id}>
                <label className="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm hover:bg-paper-sunk">
                  <input type="checkbox" checked={scope.includes(d._id)} onChange={() => toggle(d._id)} className="accent-[var(--red)]" />
                  <span className="truncate">{d.fileName}</span>
                </label>
              </li>
            ))}
          </ul>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

export function Composer({ onSend, onStop, streaming, documents, scope, onScopeChange, autoFocus }: ComposerProps) {
  const [value, setValue] = useState('');
  const ref = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 220)}px`;
  }, [value]);

  useEffect(() => {
    if (autoFocus) ref.current?.focus();
  }, [autoFocus]);

  const send = () => {
    const q = value.trim();
    if (!q || streaming || q.length > MAX) return;
    onSend(q);
    setValue('');
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      send();
    }
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        send();
      }}
      className="rounded-md border border-rule-strong bg-paper-raised shadow-sheet transition-colors focus-within:border-blue"
    >
      <label htmlFor="composer" className="sr-only">Ask a question about your documents</label>
      <textarea
        id="composer"
        ref={ref}
        rows={1}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={onKeyDown}
        placeholder="Ask about your documents…"
        className="block max-h-[220px] w-full resize-none bg-transparent px-4 pt-3.5 pb-1 text-[0.98rem] leading-relaxed outline-none"
      />
      <div className="flex items-center gap-2 px-2 pb-2">
        <ScopePicker documents={documents} scope={scope} onScopeChange={onScopeChange} />
        <span className="ml-auto hidden items-center gap-1 text-xs text-ink-faint sm:flex">
          {value.length > MAX * 0.8 ? (
            <span className={cn('font-mono tabular', value.length > MAX && 'text-red')}>{value.length}/{MAX}</span>
          ) : (
            <>
              <Kbd>↵</Kbd> to send · <Kbd>⇧</Kbd><Kbd>↵</Kbd> new line
            </>
          )}
        </span>
        {streaming ? (
          <Button size="icon" variant="secondary" onClick={onStop} aria-label="Stop answering" className="ml-auto sm:ml-0">
            <Square className="fill-current !size-3.5" />
          </Button>
        ) : (
          <Button type="submit" size="icon" variant="primary" disabled={!value.trim() || value.length > MAX} aria-label="Send question" className="ml-auto sm:ml-0">
            <ArrowUp />
          </Button>
        )}
      </div>
    </form>
  );
}
