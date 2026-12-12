import { CornerDownRight, FilePlus2 } from 'lucide-react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import { PenUnderline } from '@/components/ui/marks';
import { useAuth } from '@/lib/auth';
import type { DocumentItem } from '@/lib/types';

export function EmptyChat({ documents, onAsk }: { documents: DocumentItem[]; onAsk: (q: string) => void }) {
  const { user } = useAuth();
  const ready = documents.filter((d) => d.status === 'Ready');
  const processing = documents.some((d) => d.status === 'Processing');
  const suggestions = ready.flatMap((d) => (d.suggestedQuestions ?? []).slice(0, 2)).slice(0, 4);
  const first = user?.name && user.name !== 'User' ? user.name.split(' ')[0] : null;

  if (!documents.length) {
    return (
      <div className="mx-auto grid max-w-xl gap-5 py-16 text-center">
        <h1 className="text-3xl font-semibold tracking-tight">
          Start with a <PenUnderline>document</PenUnderline>.
        </h1>
        <p className="text-ink-soft">Add a PDF, Word file, web page or note. DocQuery reads it once, then answers questions with the exact passages it used.</p>
        <Button asChild variant="primary" size="lg" className="justify-self-center">
          <Link to="/app/library"><FilePlus2 /> Add your first document</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto grid w-full max-w-2xl gap-8 py-14">
      <div className="grid gap-2">
        <h1 className="text-[2rem] leading-tight font-semibold tracking-tight">
          {first ? `What do you need to know, ${first}?` : 'What do you need to know?'}
        </h1>
        <p className="text-ink-soft">
          {ready.length} {ready.length === 1 ? 'document' : 'documents'} ready{processing ? ', more on the way' : ''}. Answers cite the passage and page they came from.
        </p>
      </div>
      {suggestions.length > 0 && (
        <ul className="grid gap-px overflow-hidden rounded-md border border-rule bg-rule sm:grid-cols-2" aria-label="Suggested questions">
          {suggestions.map((q) => (
            <li key={q} className="bg-paper-raised">
              <button type="button" onClick={() => onAsk(q)} className="group flex h-full w-full cursor-pointer items-start gap-2.5 p-4 text-left text-[0.92rem] transition-colors hover:bg-paper-sunk">
                <CornerDownRight className="mt-0.5 size-4 shrink-0 text-blue transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                {q}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
