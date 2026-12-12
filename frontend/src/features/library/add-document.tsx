import { FileUp, Globe, NotebookPen } from 'lucide-react';
import { Tabs } from 'radix-ui';
import { useRef, useState, type DragEvent } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Field, Input, Textarea } from '@/components/ui/field';
import { Spinner } from '@/components/ui/marks';
import { useAddDocumentToCache } from '@/hooks/queries';
import { api } from '@/lib/api';
import type { DocumentItem } from '@/lib/types';
import { cn, errorMessage, formatBytes } from '@/lib/utils';
import { ACCEPT, MAX_FILE_BYTES, uploadFile } from './upload';

const tabClass =
  'flex cursor-pointer items-center gap-2 border-b-2 border-transparent px-1 pb-2.5 text-sm text-ink-soft transition-colors hover:text-ink data-[state=active]:border-red data-[state=active]:font-medium data-[state=active]:text-ink [&_svg]:size-4';

function FileDrop({ onAdded }: { onAdded: (d: DocumentItem) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);
  const [uploads, setUploads] = useState<Array<{ name: string; progress: number }>>([]);

  const send = async (files: File[]) => {
    for (const file of files) {
      if (file.size > MAX_FILE_BYTES) {
        toast.error(`${file.name} is larger than 10 MB.`);
        continue;
      }
      setUploads((u) => [...u, { name: file.name, progress: 0 }]);
      try {
        onAdded(await uploadFile(file, (p) => setUploads((u) => u.map((x) => (x.name === file.name ? { ...x, progress: p } : x)))));
      } catch (err) {
        toast.error(`${file.name}: ${errorMessage(err)}`);
      } finally {
        setUploads((u) => u.filter((x) => x.name !== file.name));
      }
    }
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDrag(false);
    void send([...e.dataTransfer.files]);
  };

  return (
    <div className="grid gap-3">
      <button
        type="button"
        onClick={() => input.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={onDrop}
        className={cn(
          'grid cursor-pointer place-items-center gap-2 rounded-md border border-dashed px-6 py-10 text-center transition-colors',
          drag ? 'border-red bg-red-wash' : 'border-rule-strong bg-paper hover:border-ink-faint hover:bg-paper-sunk',
        )}
      >
        <FileUp className={cn('size-6', drag ? 'text-red' : 'text-ink-faint')} aria-hidden="true" />
        <span className="font-medium">Drop files here or <span className="text-blue underline underline-offset-4">browse</span></span>
        <span className="text-[0.8125rem] text-ink-faint">PDF, DOCX, TXT or Markdown · up to 10 MB each</span>
      </button>
      <input ref={input} type="file" accept={ACCEPT} multiple hidden onChange={(e) => { void send([...(e.target.files ?? [])]); e.target.value = ''; }} />
      {uploads.map((u) => (
        <div key={u.name} className="grid gap-1.5 text-[0.8125rem]">
          <span className="flex justify-between"><span className="truncate">{u.name}</span><span className="font-mono text-ink-faint tabular">{Math.round(u.progress * 100)}%</span></span>
          <span className="h-1 overflow-hidden rounded-full bg-paper-sunk"><span className="block h-full bg-blue transition-[width]" style={{ width: `${u.progress * 100}%` }} /></span>
        </div>
      ))}
    </div>
  );
}

function UrlForm({ onAdded }: { onAdded: (d: DocumentItem) => void }) {
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="grid gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError('');
        try {
          onAdded(await api.post<DocumentItem>('/documents/url', { url: url.trim() }));
          setUrl('');
        } catch (err) {
          setError(errorMessage(err));
        } finally {
          setBusy(false);
        }
      }}
    >
      <Field label="Web page or PDF link" error={error} hint="DocQuery saves the readable article text. Pages behind a login can’t be read.">
        {(p) => <Input {...p} type="url" required placeholder="https://example.com/article" value={url} onChange={(e) => setUrl(e.target.value)} />}
      </Field>
      <Button type="submit" variant="primary" disabled={busy || !url.trim()} className="justify-self-start">
        {busy ? <Spinner /> : <Globe />} {busy ? 'Fetching page…' : 'Import page'}
      </Button>
    </form>
  );
}

function NoteForm({ onAdded }: { onAdded: (d: DocumentItem) => void }) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="grid gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError('');
        try {
          onAdded(await api.post<DocumentItem>('/documents/note', { title: title.trim(), content }));
          setTitle('');
          setContent('');
        } catch (err) {
          setError(errorMessage(err));
        } finally {
          setBusy(false);
        }
      }}
    >
      <Field label="Title">{(p) => <Input {...p} required maxLength={120} placeholder="Meeting notes, 12 March" value={title} onChange={(e) => setTitle(e.target.value)} />}</Field>
      <Field label="Text" error={error} hint={content ? `${formatBytes(new Blob([content]).size)} · Markdown is fine` : 'Paste or type at least 20 characters. Markdown is fine.'}>
        {(p) => <Textarea {...p} required minLength={20} rows={7} value={content} onChange={(e) => setContent(e.target.value)} />}
      </Field>
      <Button type="submit" variant="primary" disabled={busy || content.trim().length < 20 || !title.trim()} className="justify-self-start">
        {busy ? <Spinner /> : <NotebookPen />} Save note
      </Button>
    </form>
  );
}

export function AddDocument({ onDone }: { onDone?: () => void }) {
  const addToCache = useAddDocumentToCache();
  const onFileAdded = (doc: DocumentItem) => {
    addToCache(doc);
    toast(`Added “${doc.fileName}”`, { description: 'Indexing it now. You can ask about it in a few seconds.' });
  };
  const onAdded = (doc: DocumentItem) => {
    onFileAdded(doc);
    onDone?.();
  };
  return (
    <Tabs.Root defaultValue="file" className="grid gap-5">
      <Tabs.List aria-label="Add a document from" className="flex gap-6 border-b border-rule">
        <Tabs.Trigger value="file" className={tabClass}><FileUp /> Upload</Tabs.Trigger>
        <Tabs.Trigger value="url" className={tabClass}><Globe /> Web page</Tabs.Trigger>
        <Tabs.Trigger value="note" className={tabClass}><NotebookPen /> Note</Tabs.Trigger>
      </Tabs.List>
      <Tabs.Content value="file"><FileDrop onAdded={onFileAdded} /></Tabs.Content>
      <Tabs.Content value="url"><UrlForm onAdded={onAdded} /></Tabs.Content>
      <Tabs.Content value="note"><NoteForm onAdded={onAdded} /></Tabs.Content>
    </Tabs.Root>
  );
}
