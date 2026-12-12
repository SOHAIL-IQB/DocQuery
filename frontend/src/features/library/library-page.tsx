import { AlertCircle, FilePlus2, MoreHorizontal, Pencil, Trash2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/field';
import { Skeleton } from '@/components/ui/marks';
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from '@/components/ui/menu';
import { keys, useDeleteDocument, useDocuments } from '@/hooks/queries';
import { useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { DocumentItem } from '@/lib/types';
import { cn, docKind, errorMessage, formatBytes, timeAgo, plural } from '@/lib/utils';
import { AddDocument } from './add-document';
import { DocumentDetail } from './document-detail';

const DOC_LIMIT = 20;

function Status({ doc }: { doc: DocumentItem }) {
  if (doc.status === 'Ready') return <span className="text-meta text-ink-faint">{plural(doc.chunkCount ?? 0, 'passage')}</span>;
  if (doc.status === 'Failed')
    return (
      <span className="inline-flex items-center gap-1 text-meta text-red" title={doc.error}>
        <AlertCircle className="size-3.5" aria-hidden="true" /> Couldn’t read
      </span>
    );
  const pct = doc.progress ?? 0;
  return (
    <span className="grid w-28 gap-1" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`Reading ${doc.fileName}`}>
      <span className="font-mono text-label text-blue tabular">reading · {pct}%</span>
      <span className="h-1 overflow-hidden rounded-full bg-paper-sunk">
        <span className="block h-full bg-blue transition-[width] duration-500 ease-out" style={{ width: `${Math.max(pct, 4)}%` }} />
      </span>
    </span>
  );
}

function RowMenu({ doc, onRename }: { doc: DocumentItem; onRename: () => void }) {
  const remove = useDeleteDocument();
  const [confirm, setConfirm] = useState(false);
  return (
    <>
      <Menu>
        <MenuTrigger asChild>
          <Button size="icon-sm" variant="ghost" aria-label={`Options for ${doc.fileName}`}><MoreHorizontal /></Button>
        </MenuTrigger>
        <MenuContent>
          <MenuItem icon={<Pencil />} onSelect={onRename}>Rename</MenuItem>
          <MenuSeparator />
          <MenuItem icon={<Trash2 />} danger onSelect={() => setConfirm(true)}>Delete</MenuItem>
        </MenuContent>
      </Menu>
      <Dialog open={confirm} onOpenChange={setConfirm} title={`Delete “${doc.fileName}”?`} description="Its passages are removed from search. Past answers keep their quoted text.">
        <div className="flex justify-end gap-2">
          <Button onClick={() => setConfirm(false)}>Cancel</Button>
          <Button variant="primary" onClick={() => { remove.mutate(doc._id, { onError: (e) => toast.error(errorMessage(e)) }); setConfirm(false); }}>Delete</Button>
        </div>
      </Dialog>
    </>
  );
}

function RenameDialog({ doc, onClose }: { doc: DocumentItem | null; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [name, setName] = useState(doc?.fileName ?? '');
  return (
    <Dialog open={Boolean(doc)} onOpenChange={(o) => !o && onClose()} title="Rename document">
      <form
        className="grid gap-4"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!doc || !name.trim()) return;
          try {
            const updated = await api.patch<DocumentItem>(`/documents/${doc._id}`, { fileName: name.trim() });
            queryClient.setQueryData<DocumentItem[]>(keys.documents, (old) => old?.map((d) => (d._id === updated._id ? updated : d)));
            onClose();
          } catch (err) {
            toast.error(errorMessage(err));
          }
        }}
      >
        <Input autoFocus value={name} maxLength={200} onChange={(e) => setName(e.target.value)} aria-label="Document name" />
        <div className="flex justify-end gap-2">
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary">Save</Button>
        </div>
      </form>
    </Dialog>
  );
}

export default function LibraryPage() {
  const { data: documents, isLoading } = useDocuments();
  const [params, setParams] = useSearchParams();
  const [adding, setAdding] = useState(params.get('add') === '1');
  const [renaming, setRenaming] = useState<DocumentItem | null>(null);
  const openId = params.get('doc');
  const open = documents?.find((d) => d._id === openId) ?? null;
  const used = documents?.reduce((sum, d) => sum + d.fileSize, 0) ?? 0;
  const count = documents?.length ?? 0;
  const full = count >= DOC_LIMIT;

  useEffect(() => {
    document.title = 'Library · DocQuery';
  }, []);

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto grid w-full max-w-5xl gap-8 px-4 py-8 pt-16 sm:px-6 md:pt-10">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div className="grid gap-1">
            <h1 className="text-2xl font-semibold tracking-tight">Library</h1>
            <p className="font-mono text-label text-ink-faint tabular">
              {count}/{DOC_LIMIT} documents · {formatBytes(used)} of 50 MB
            </p>
          </div>
          <Button variant={adding ? 'secondary' : 'primary'} onClick={() => setAdding((a) => !a)} disabled={full && !adding}>
            {adding ? <><X /> Close</> : <><FilePlus2 /> Add document</>}
          </Button>
        </header>

        {adding && (
          <section aria-label="Add a document" className="rounded-md border border-rule bg-paper-raised p-5 shadow-sheet animate-[rise-in_240ms_var(--ease-out-expo)] sm:p-6">
            {full ? <p className="text-sm text-ink-soft">You’ve reached 20 documents. Delete one to add another.</p> : <AddDocument onDone={() => setAdding(false)} />}
          </section>
        )}

        {isLoading ? (
          <div className="grid gap-2">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-14" />)}</div>
        ) : !count ? (
          !adding && (
            <div className="grid justify-items-center gap-3 rounded-md border border-dashed border-rule-strong px-6 py-16 text-center">
              <h2 className="text-lg font-semibold">No documents yet</h2>
              <p className="max-w-sm text-ink-soft">Upload a file, import a web page or paste a note. Each is split into passages and indexed for search in seconds.</p>
              <Button variant="primary" onClick={() => setAdding(true)}><FilePlus2 /> Add your first document</Button>
            </div>
          )
        ) : (
          <table className="w-full border-collapse text-left">
            <thead className="sr-only sm:not-sr-only">
              <tr className="border-b border-rule-strong font-mono text-label tracking-wide text-blue uppercase">
                <th className="w-full py-2 pr-3 font-medium">Document</th>
                <th className="hidden py-2 pr-3 font-medium md:table-cell whitespace-nowrap">Type</th>
                <th className="hidden py-2 pr-3 font-medium sm:table-cell whitespace-nowrap">Status</th>
                <th className="hidden py-2 pr-3 font-medium lg:table-cell whitespace-nowrap">Added</th>
                <th className="w-10 py-2"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {documents!.map((d) => (
                <tr key={d._id} className="group border-b border-rule transition-colors hover:bg-paper-sunk/60">
                  {/* w-full + max-w-0: the name column takes the free width, even when the header row is visually hidden. */}
                  <td className="w-full max-w-0 py-3 pr-3">
                    <button type="button" onClick={() => setParams({ doc: d._id })} className="block w-full cursor-pointer truncate text-left text-body-sm font-medium hover:text-blue">
                      {d.fileName}
                    </button>
                    {d.status === 'Ready' ? (
                      <span className="mt-0.5 block truncate text-meta text-ink-faint sm:hidden">{docKind(d)} · {plural(d.chunkCount ?? 0, 'passage')}</span>
                    ) : (
                      <span className="mt-1 block sm:hidden"><Status doc={d} /></span>
                    )}
                    {d.summary && <span className="mt-0.5 hidden truncate text-meta text-ink-faint sm:block">{d.summary}</span>}
                  </td>
                  <td className="hidden py-3 pr-6 font-mono text-label whitespace-nowrap text-ink-soft tabular md:table-cell">
                    {docKind(d)} · {formatBytes(d.fileSize)}{d.pageCount ? ` · ${d.pageCount}p` : ''}
                  </td>
                  <td className={cn('hidden py-3 pr-6 whitespace-nowrap sm:table-cell')}><Status doc={d} /></td>
                  <td className="hidden py-3 pr-6 text-meta whitespace-nowrap text-ink-faint lg:table-cell">{timeAgo(d.createdAt)}</td>
                  <td className="py-3 text-right"><RowMenu doc={d} onRename={() => setRenaming(d)} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <DocumentDetail doc={open} onClose={() => setParams({})} />
      <RenameDialog key={renaming?._id ?? 'none'} doc={renaming} onClose={() => setRenaming(null)} />
    </div>
  );
}
