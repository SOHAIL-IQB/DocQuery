import { Download, Link2, MoreHorizontal, Pencil, Pin, PinOff, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/field';
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from '@/components/ui/menu';
import { useDeleteChat, useUpdateChat } from '@/hooks/queries';
import { api, download } from '@/lib/api';
import type { Chat } from '@/lib/types';
import { errorMessage } from '@/lib/utils';

function ShareDialog({ chat, open, onOpenChange }: { chat: Chat; open: boolean; onOpenChange: (o: boolean) => void }) {
  const [shareId, setShareId] = useState(chat.shareId ?? null);
  const [busy, setBusy] = useState(false);
  const url = shareId ? `${location.origin}/shared/${shareId}` : '';

  const create = async () => {
    setBusy(true);
    try {
      setShareId((await api.post<{ shareId: string }>(`/chats/${chat._id}/share`)).shareId);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  const revoke = async () => {
    setBusy(true);
    try {
      await api.delete(`/chats/${chat._id}/share`);
      setShareId(null);
      toast.success('Link turned off.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Share this chat" description="Anyone with the link can read the questions, answers and cited passages. They can’t see your documents or ask anything.">
      {shareId ? (
        <div className="grid gap-3">
          <div className="flex gap-2">
            <Input readOnly value={url} aria-label="Share link" onFocus={(e) => e.currentTarget.select()} className="font-mono text-sm" />
            <Button variant="primary" onClick={() => navigator.clipboard.writeText(url).then(() => toast.success('Link copied'))}>Copy</Button>
          </div>
          <Button variant="link" className="justify-self-start text-red" onClick={revoke} disabled={busy}>Turn off link</Button>
        </div>
      ) : (
        <Button variant="primary" onClick={create} disabled={busy} className="justify-self-start">
          <Link2 /> Create link
        </Button>
      )}
    </Dialog>
  );
}

export function ChatActions({ chat }: { chat: Chat }) {
  const navigate = useNavigate();
  const update = useUpdateChat();
  const remove = useDeleteChat();
  const [dialog, setDialog] = useState<'share' | 'rename' | 'delete' | null>(null);
  const [title, setTitle] = useState(chat.title);

  const rename = () => {
    const next = title.trim();
    if (next && next !== chat.title) update.mutate({ id: chat._id, title: next }, { onError: (e) => toast.error(errorMessage(e)) });
    setDialog(null);
  };

  return (
    <>
      <Button variant="ghost" size="sm" onClick={() => setDialog('share')} className="hidden sm:inline-flex">
        <Link2 /> Share
      </Button>
      <Menu>
        <MenuTrigger asChild>
          <Button variant="ghost" size="icon" aria-label="Chat options">
            <MoreHorizontal />
          </Button>
        </MenuTrigger>
        <MenuContent>
          <MenuItem icon={<Pencil />} onSelect={() => { setTitle(chat.title); setDialog('rename'); }}>Rename</MenuItem>
          <MenuItem icon={chat.isPinned ? <PinOff /> : <Pin />} onSelect={() => update.mutate({ id: chat._id, isPinned: !chat.isPinned })}>
            {chat.isPinned ? 'Unpin' : 'Pin to top'}
          </MenuItem>
          <MenuItem icon={<Link2 />} onSelect={() => setDialog('share')}>Share link</MenuItem>
          <MenuItem icon={<Download />} onSelect={() => download(`/chats/${chat._id}/export`, 'chat.md').catch((e) => toast.error(errorMessage(e)))}>
            Export as Markdown
          </MenuItem>
          <MenuSeparator />
          <MenuItem icon={<Trash2 />} danger onSelect={() => setDialog('delete')}>Delete</MenuItem>
        </MenuContent>
      </Menu>

      <ShareDialog chat={chat} open={dialog === 'share'} onOpenChange={(o) => setDialog(o ? 'share' : null)} />
      <Dialog open={dialog === 'rename'} onOpenChange={(o) => setDialog(o ? 'rename' : null)} title="Rename chat">
        <form onSubmit={(e) => { e.preventDefault(); rename(); }} className="grid gap-4">
          <Input autoFocus value={title} maxLength={100} onChange={(e) => setTitle(e.target.value)} aria-label="Chat title" />
          <div className="flex justify-end gap-2">
            <Button onClick={() => setDialog(null)}>Cancel</Button>
            <Button type="submit" variant="primary">Save</Button>
          </div>
        </form>
      </Dialog>
      <Dialog open={dialog === 'delete'} onOpenChange={(o) => setDialog(o ? 'delete' : null)} title="Delete this chat?" description="The questions and answers will be removed for good. Your documents stay.">
        <div className="flex justify-end gap-2">
          <Button onClick={() => setDialog(null)}>Cancel</Button>
          <Button
            variant="primary"
            onClick={() => {
              remove.mutate(chat._id);
              setDialog(null);
              navigate('/app', { replace: true });
            }}
          >
            Delete chat
          </Button>
        </div>
      </Dialog>
    </>
  );
}
