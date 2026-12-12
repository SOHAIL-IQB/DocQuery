import { BarChart3, Check, FileStack, LogOut, MessageSquarePlus, Monitor, Moon, MoreHorizontal, Pin, Search, Settings, Sun } from 'lucide-react';
import { Link, NavLink, useNavigate, useParams } from 'react-router';
import { Button } from '@/components/ui/button';
import { Kbd, Logo, Skeleton } from '@/components/ui/marks';
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from '@/components/ui/menu';
import { useChats, useDocuments } from '@/hooks/queries';
import { useAuth } from '@/lib/auth';
import { useTheme } from '@/lib/theme';
import { cn } from '@/lib/utils';
import { Avatar } from './avatar';

const NAV = [
  { to: '/app/library', label: 'Library', icon: FileStack },
  { to: '/app/insights', label: 'Insights', icon: BarChart3 },
  { to: '/app/settings', label: 'Settings', icon: Settings },
];

function ChatList({ onNavigate }: { onNavigate?: () => void }) {
  const { chatId } = useParams();
  const { data: chats, isLoading, hasNextPage, fetchNextPage, isFetchingNextPage } = useChats();
  if (isLoading) return <div className="grid gap-2 px-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-7" />)}</div>;
  if (!chats?.length) return <p className="px-3 text-[0.8125rem] text-ink-faint">Your chats will appear here.</p>;
  return (
    <ul className="grid grid-cols-1 gap-px">
      {chats.map((c) => (
        <li key={c._id}>
          <Link
            to={`/app/chat/${c._id}`}
            onClick={onNavigate}
            aria-current={c._id === chatId ? 'page' : undefined}
            className={cn(
              'flex items-center gap-2 rounded-sm px-3 py-1.5 text-[0.8125rem] text-ink-soft transition-colors hover:bg-paper-sunk hover:text-ink',
              c._id === chatId && 'bg-paper-sunk font-medium text-ink',
            )}
          >
            {c.isPinned && <Pin className="size-3 shrink-0 text-blue" aria-label="Pinned" />}
            <span className="truncate">{c.title}</span>
          </Link>
        </li>
      ))}
      {hasNextPage && (
        <li>
          <Button variant="link" size="sm" className="px-3 text-xs" onClick={() => fetchNextPage()} disabled={isFetchingNextPage}>
            {isFetchingNextPage ? 'Loading…' : 'Show older chats'}
          </Button>
        </li>
      )}
    </ul>
  );
}

function AccountMenu() {
  const { user, signOut } = useAuth();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();
  if (!user) return null;
  return (
    <Menu>
      <MenuTrigger asChild>
        <button type="button" aria-label={`${user.name}, account menu`} className="flex w-full cursor-pointer items-center gap-2.5 rounded-sm p-2 text-left transition-colors hover:bg-paper-sunk">
          <Avatar name={user.name} avatar={user.avatar} />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[0.8125rem] font-medium">{user.name}</span>
            <span className="block truncate text-xs text-ink-faint">{user.isDemo ? 'Demo workspace' : user.email}</span>
          </span>
          <MoreHorizontal className="size-4 text-ink-faint" aria-hidden="true" />
        </button>
      </MenuTrigger>
      <MenuContent align="start">
        <MenuItem icon={<Sun />} onSelect={() => setTheme('light')}>Light{theme === 'light' && <Check className="ml-auto !text-ink" />}</MenuItem>
        <MenuItem icon={<Moon />} onSelect={() => setTheme('dark')}>Dark{theme === 'dark' && <Check className="ml-auto !text-ink" />}</MenuItem>
        <MenuItem icon={<Monitor />} onSelect={() => setTheme('system')}>System{theme === 'system' && <Check className="ml-auto !text-ink" />}</MenuItem>
        <MenuSeparator />
        <MenuItem icon={<LogOut />} onSelect={() => { signOut(); navigate('/'); }}>Sign out</MenuItem>
      </MenuContent>
    </Menu>
  );
}

export function Sidebar({ onNavigate, onSearch }: { onNavigate?: () => void; onSearch: () => void }) {
  const { data: documents } = useDocuments();
  const processing = documents?.filter((d) => d.status === 'Processing').length ?? 0;
  return (
    <div className="flex h-full flex-col gap-4 border-r border-rule bg-paper py-3">
      <div className="flex items-center justify-between px-4 pt-1">
        <Link to="/app" onClick={onNavigate} aria-label="DocQuery home"><Logo /></Link>
      </div>
      <div className="grid gap-1 px-2">
        <Button asChild variant="primary" className="justify-start">
          <Link to="/app" onClick={onNavigate}><MessageSquarePlus /> New chat</Link>
        </Button>
        <button type="button" onClick={onSearch} className="flex h-9 cursor-pointer items-center gap-2 rounded-sm px-3 text-sm text-ink-soft transition-colors hover:bg-paper-sunk hover:text-ink">
          <Search className="size-4" aria-hidden="true" /> Search
          <span className="ml-auto flex gap-0.5 pointer-coarse:hidden"><Kbd>⌘</Kbd><Kbd>K</Kbd></span>
        </button>
      </div>
      <nav aria-label="Workspace" className="grid gap-px px-2">
        {NAV.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={onNavigate}
            className={({ isActive }) => cn('flex h-9 items-center gap-2 rounded-sm px-3 text-sm text-ink-soft transition-colors hover:bg-paper-sunk hover:text-ink', isActive && 'bg-paper-sunk font-medium text-ink')}
          >
            <Icon className="size-4" aria-hidden="true" />
            {label}
            {to === '/app/library' && processing > 0 && (
              <span className="ml-auto font-mono text-[0.68rem] text-red tabular" aria-label={`${processing} processing`}>{processing}<span className="ml-1 inline-block size-1.5 animate-pulse rounded-full bg-red align-middle" /></span>
            )}
          </NavLink>
        ))}
      </nav>
      <div className="min-h-0 flex-1 overflow-y-auto px-2">
        <h2 className="px-3 pb-1.5 font-mono text-[0.66rem] tracking-wide text-blue uppercase">Chats</h2>
        <ChatList onNavigate={onNavigate} />
      </div>
      <div className="border-t border-rule px-2 pt-2">
        <AccountMenu />
      </div>
    </div>
  );
}
