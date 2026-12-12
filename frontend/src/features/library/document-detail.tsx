import { CornerDownRight, ExternalLink } from 'lucide-react';
import { Dialog as D } from 'radix-ui';
import { useNavigate } from 'react-router';
import type { DocumentItem } from '@/lib/types';
import { docKind, formatBytes, timeAgo, plural } from '@/lib/utils';

/** Side sheet with the document's summary, topics and starter questions. */
export function DocumentDetail({ doc, onClose }: { doc: DocumentItem | null; onClose: () => void }) {
  const navigate = useNavigate();
  const askAbout = (question: string) => {
    if (!doc) return;
    onClose();
    navigate('/app', { state: { ask: question, documentIds: [doc._id] } });
  };
  return (
    <D.Root open={Boolean(doc)} onOpenChange={(o) => !o && onClose()}>
      <D.Portal>
        <D.Overlay className="fixed inset-0 z-40 bg-ink/20 data-[state=open]:animate-[fade-in_160ms_ease-out]" />
        <D.Content className="fixed inset-y-0 right-0 z-50 flex w-[min(30rem,100vw)] flex-col overflow-y-auto border-l border-rule bg-paper-raised shadow-sheet data-[state=open]:animate-[sheet-right_260ms_var(--ease-out-expo)]">
          {doc && (
            <div className="grid gap-6 p-6">
              <div className="grid gap-1.5 pr-8">
                <p className="font-mono text-[0.7rem] text-ink-faint tabular">
                  {docKind(doc)} · {formatBytes(doc.fileSize)}{doc.pageCount ? ` · ${plural(doc.pageCount, 'page')}` : ''}{doc.chunkCount ? ` · ${plural(doc.chunkCount, 'passage')}` : ''} · added {timeAgo(doc.createdAt)}
                </p>
                <D.Title className="text-xl leading-snug font-semibold tracking-tight break-words">{doc.fileName}</D.Title>
                {doc.sourceUrl && (
                  <a href={doc.sourceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm text-blue hover:underline">
                    <span className="truncate">{doc.sourceUrl}</span><ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
                  </a>
                )}
              </div>
              <section className="grid gap-2">
                <h3 className="font-mono text-[0.66rem] tracking-wide text-blue uppercase">Summary</h3>
                <D.Description asChild>
                  <p className="font-serif leading-relaxed text-ink-soft">
                    {doc.summary ?? (doc.status === 'Ready' ? 'No summary was generated for this document.' : doc.status === 'Failed' ? doc.error : 'Still reading…')}
                  </p>
                </D.Description>
              </section>
              {!!doc.topics?.length && (
                <section className="grid gap-2">
                  <h3 className="font-mono text-[0.66rem] tracking-wide text-blue uppercase">Topics</h3>
                  <ul className="flex flex-wrap gap-1.5">
                    {doc.topics.map((t) => <li key={t} className="rounded-xs border border-rule px-2 py-0.5 text-[0.8125rem] text-ink-soft">{t}</li>)}
                  </ul>
                </section>
              )}
              {!!doc.suggestedQuestions?.length && doc.status === 'Ready' && (
                <section className="grid gap-2">
                  <h3 className="font-mono text-[0.66rem] tracking-wide text-blue uppercase">Ask this document</h3>
                  <ul className="grid gap-1">
                    {doc.suggestedQuestions.map((q) => (
                      <li key={q}>
                        <button type="button" onClick={() => askAbout(q)} className="group flex w-full cursor-pointer items-start gap-2 rounded-sm px-2 py-1.5 text-left text-[0.92rem] hover:bg-paper-sunk">
                          <CornerDownRight className="mt-0.5 size-4 shrink-0 text-blue transition-transform group-hover:translate-x-0.5" aria-hidden="true" />{q}
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
          )}
          <D.Close className="absolute top-5 right-5 cursor-pointer rounded-sm px-2 py-1 text-sm text-ink-faint hover:bg-paper-sunk hover:text-ink">Close</D.Close>
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}
