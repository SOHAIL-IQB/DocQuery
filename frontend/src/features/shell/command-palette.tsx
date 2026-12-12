import { Command } from 'cmdk';
import { BarChart3, FilePlus2, FileStack, FileText, MessageSquare, MessageSquarePlus, Moon, Settings, Sun, TextSearch } from 'lucide-react';
import { Dialog as D } from 'radix-ui';
import { useDeferredValue, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { Spinner } from '@/components/ui/marks';
import { useChats, useDocuments, usePassageSearch } from '@/hooks/queries';
import { useTheme } from '@/lib/theme';
import { formatMs } from '@/lib/utils';
import { excerpt } from '@/features/chat/evidence';

const itemClass =
  'flex cursor-pointer items-center gap-2.5 rounded-sm px-3 py-2 text-sm text-ink-soft data-[selected=true]:bg-paper-sunk data-[selected=true]:text-ink [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-ink-faint';
const groupClass = '[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:font-mono [&_[cmdk-group-heading]]:text-[0.66rem] [&_[cmdk-group-heading]]:tracking-wide [&_[cmdk-group-heading]]:text-blue [&_[cmdk-group-heading]]:uppercase';

const matches = (text: string, q: string) => text.toLowerCase().includes(q.toLowerCase());

/** ⌘K: jump anywhere, and search passages across the whole library instantly (no AI involved). */
export function CommandPalette({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const navigate = useNavigate();
  const { theme, setTheme } = useTheme();
  const [query, setQuery] = useState('');
  const deferred = useDeferredValue(query.trim());
  const { data: chats = [] } = useChats();
  const { data: documents = [] } = useDocuments();
  const passages = usePassageSearch(open ? deferred : '');

  const setOpen = (next: boolean) => {
    if (!next) setQuery('');
    onOpenChange(next);
  };

  const go = (to: string) => {
    setOpen(false);
    navigate(to);
  };

  const actions: Array<{ label: string; icon: ReactNode; run: () => void }> = [
    { label: 'New chat', icon: <MessageSquarePlus />, run: () => go('/app') },
    { label: 'Add a document', icon: <FilePlus2 />, run: () => go('/app/library?add=1') },
    { label: 'Library', icon: <FileStack />, run: () => go('/app/library') },
    { label: 'Insights', icon: <BarChart3 />, run: () => go('/app/insights') },
    { label: 'Settings', icon: <Settings />, run: () => go('/app/settings') },
    { label: theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme', icon: theme === 'dark' ? <Sun /> : <Moon />, run: () => { setTheme(theme === 'dark' ? 'light' : 'dark'); setOpen(false); } },
  ];
  const q = query.trim();
  const shownActions = q ? actions.filter((a) => matches(a.label, q)) : actions;
  const shownChats = (q ? chats.filter((c) => matches(c.title, q)) : chats).slice(0, q ? 8 : 5);
  const shownDocs = q ? documents.filter((d) => matches(d.fileName, q)).slice(0, 6) : [];
  const results = deferred.length >= 2 ? passages.data?.data ?? [] : [];

  return (
    <D.Root open={open} onOpenChange={setOpen}>
      <D.Portal>
        <D.Overlay className="fixed inset-0 z-50 bg-ink/25 backdrop-blur-[2px] data-[state=open]:animate-[fade-in_140ms_ease-out]" />
        <D.Content className="fixed top-[12vh] left-1/2 z-50 w-[calc(100vw-2rem)] max-w-xl -translate-x-1/2 overflow-hidden rounded-md border border-rule bg-paper-raised shadow-sheet data-[state=open]:animate-[pop-in_160ms_var(--ease-out-expo)]">
          <D.Title className="sr-only">Search DocQuery</D.Title>
          <D.Description className="sr-only">Jump to a page or chat, or search passages in your documents.</D.Description>
          <Command shouldFilter={false} loop label="Search DocQuery">
            <div className="flex items-center gap-2 border-b border-rule px-4">
              <TextSearch className="size-4 text-ink-faint" aria-hidden="true" />
              <Command.Input value={query} onValueChange={setQuery} placeholder="Search chats, documents and passages…" className="h-13 flex-1 bg-transparent text-[0.95rem] outline-none" />
              {passages.isFetching && <Spinner className="text-ink-faint" />}
            </div>
            <Command.List className="max-h-[min(60vh,28rem)] overflow-y-auto p-1.5">
              <Command.Empty className="px-3 py-8 text-center text-sm text-ink-faint">
                {deferred.length >= 2 && passages.isFetching ? 'Searching…' : 'Nothing found.'}
              </Command.Empty>
              {shownActions.length > 0 && (
                <Command.Group heading="Go to" className={groupClass}>
                  {shownActions.map((a) => (
                    <Command.Item key={a.label} value={`action-${a.label}`} onSelect={a.run} className={itemClass}>{a.icon}{a.label}</Command.Item>
                  ))}
                </Command.Group>
              )}
              {results.length > 0 && (
                <Command.Group heading={`Passages · ${formatMs(passages.data?.tookMs)}`} className={groupClass}>
                  {results.map((s) => (
                    <Command.Item key={`${s.documentId}-${s.chunkIndex}`} value={`passage-${s.documentId}-${s.chunkIndex}`} onSelect={() => go(`/app/library?doc=${s.documentId}`)} className={`${itemClass} items-start`}>
                      <FileText className="mt-0.5" />
                      <span className="min-w-0">
                        <span className="block truncate text-[0.8125rem] font-medium text-ink">
                          {s.fileName}
                          {s.page ? <span className="font-mono text-[0.7rem] font-normal text-ink-faint"> · p. {s.page}</span> : null}
                        </span>
                        <span className="line-clamp-2 font-serif text-[0.8125rem]">{excerpt(s.chunkText, deferred)}</span>
                      </span>
                    </Command.Item>
                  ))}
                </Command.Group>
              )}
              {shownChats.length > 0 && (
                <Command.Group heading={q ? 'Chats' : 'Recent chats'} className={groupClass}>
                  {shownChats.map((c) => (
                    <Command.Item key={c._id} value={`chat-${c._id}`} onSelect={() => go(`/app/chat/${c._id}`)} className={itemClass}>
                      <MessageSquare /><span className="truncate">{c.title}</span>
                    </Command.Item>
                  ))}
                </Command.Group>
              )}
              {shownDocs.length > 0 && (
                <Command.Group heading="Documents" className={groupClass}>
                  {shownDocs.map((d) => (
                    <Command.Item key={d._id} value={`doc-${d._id}`} onSelect={() => go(`/app/library?doc=${d._id}`)} className={itemClass}>
                      <FileText /><span className="truncate">{d.fileName}</span>
                    </Command.Item>
                  ))}
                </Command.Group>
              )}
            </Command.List>
          </Command>
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}
