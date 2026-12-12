import { ArrowRight, CornerDownRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/marks';
import { useAuth } from '@/lib/auth';
import { cn, errorMessage } from '@/lib/utils';
import { SAMPLE_QUESTIONS } from './demo-scripts';

/** The landing page's working action: ask the sample documents, which opens a demo workspace. */
export function AskDemo({ id, compact }: { id: string; compact?: boolean }) {
  const { user, startDemo } = useAuth();
  const navigate = useNavigate();
  const [question, setQuestion] = useState('');
  const [busy, setBusy] = useState(false);
  const [slow, setSlow] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!busy) return;
    const t = setTimeout(() => setSlow(true), 4000);
    return () => clearTimeout(t);
  }, [busy]);

  const ask = async (q: string) => {
    const text = q.trim() || 'How many days can I work from another country?';
    setBusy(true);
    setSlow(false);
    setError('');
    try {
      if (!user) await startDemo();
      navigate('/app', { state: { ask: text } });
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <div className="@container grid min-w-0 gap-3">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void ask(question);
        }}
        className="flex min-w-0 flex-col gap-1 rounded-sm border border-ink/80 bg-paper-raised p-1 shadow-sheet transition-colors focus-within:border-blue focus-within:ring-2 focus-within:ring-blue/20 @[24rem]:flex-row @[24rem]:gap-0"
      >
        <label htmlFor={id} className="sr-only">Ask the sample documents a question</label>
        <input
          id={id}
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          maxLength={300}
          size={1}
          placeholder="How many days can I work from abroad?"
          className="min-h-11 min-w-0 flex-1 bg-transparent px-3 text-[1rem] outline-none"
          disabled={busy}
        />
        <Button type="submit" variant="primary" size={compact ? 'md' : 'lg'} disabled={busy} className="justify-center">
          {busy ? <Spinner /> : null}
          {busy ? 'Opening…' : 'Ask'}
          {!busy && <ArrowRight />}
        </Button>
      </form>
      {error ? (
        <p role="alert" className="text-meta text-red">{error}</p>
      ) : (
        <p className={cn('text-meta text-ink-faint', slow && 'text-ink-soft')} aria-live="polite">
          {slow
            ? 'The server is waking up (free hosting sleeps when idle). This can take up to a minute the first time.'
            : user
              ? 'Asks your own workspace.'
              : 'Opens a private demo workspace with two sample documents. No sign-up; it’s deleted after 24 hours.'}
        </p>
      )}
      {!compact && (
        <ul className="grid gap-0.5 pt-1" aria-label="Sample questions">
          {SAMPLE_QUESTIONS.map((q) => (
            <li key={q}>
              <button type="button" disabled={busy} onClick={() => ask(q)} className="group inline-flex cursor-pointer items-center gap-2 py-1 text-left text-body-sm text-ink-soft transition-colors hover:text-ink disabled:opacity-50">
                <CornerDownRight className="size-4 text-blue transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                {q}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
