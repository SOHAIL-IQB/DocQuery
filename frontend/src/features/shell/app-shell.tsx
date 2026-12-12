import { Menu as MenuIcon, X } from 'lucide-react';
import { Dialog as D } from 'radix-ui';
import { Suspense, useEffect, useState } from 'react';
import { Link, Outlet } from 'react-router';
import { PageLoader } from '@/components/ui/page-loader';
import { Button } from '@/components/ui/button';
import { useLiveDocuments } from '@/hooks/use-live-documents';
import { useAuth } from '@/lib/auth';
import { AskProvider } from './ask-context';
import { CommandPalette } from './command-palette';
import { Sidebar } from './sidebar';

function DemoNotice() {
  const { user, signOut } = useAuth();
  if (!user?.isDemo) return null;
  return (
    <div className="flex shrink-0 flex-wrap items-center justify-center gap-x-2 border-b border-rule bg-blue-wash px-4 py-1.5 text-center text-meta text-ink-soft">
      <span>Demo workspace with two sample documents (fictional data). It’s deleted after 24 hours.</span>
      <Link to="/signup" onClick={signOut} className="font-medium text-blue underline-offset-4 hover:underline">Create your own account</Link>
    </div>
  );
}

export default function AppShell() {
  const [drawer, setDrawer] = useState(false);
  const [palette, setPalette] = useState(false);
  useLiveDocuments(true);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPalette((o) => !o);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <AskProvider>
      <a href="#main" className="sr-only z-[60] rounded-sm bg-ink px-3 py-2 text-sm text-paper focus:not-sr-only focus:fixed focus:top-2 focus:left-2">
        Skip to content
      </a>
      <div className="flex h-dvh flex-col overflow-hidden">
        <DemoNotice />
        <div className="relative flex min-h-0 flex-1">
          <aside className="hidden w-64 shrink-0 md:block">
            <Sidebar onSearch={() => setPalette(true)} />
          </aside>

          <D.Root open={drawer} onOpenChange={setDrawer}>
            <D.Trigger asChild>
              <Button variant="ghost" size="icon" aria-label="Open menu" className="absolute top-2.5 left-2.5 z-20 md:hidden">
                <MenuIcon />
              </Button>
            </D.Trigger>
            <D.Portal>
              <D.Overlay className="fixed inset-0 z-40 bg-ink/30 md:hidden data-[state=open]:animate-[fade-in_160ms_ease-out]" />
              <D.Content className="fixed inset-y-0 left-0 z-50 w-[min(18rem,85vw)] shadow-sheet md:hidden data-[state=open]:animate-[drawer-in_240ms_var(--ease-out-expo)]">
                <D.Title className="sr-only">Navigation</D.Title>
                <D.Description className="sr-only">Chats, library and settings</D.Description>
                <Sidebar onNavigate={() => setDrawer(false)} onSearch={() => { setDrawer(false); setPalette(true); }} />
                <D.Close asChild>
                  <Button variant="ghost" size="icon" aria-label="Close menu" className="absolute top-3 right-2"><X /></Button>
                </D.Close>
              </D.Content>
            </D.Portal>
          </D.Root>

          <main id="main" tabIndex={-1} className="min-w-0 flex-1 bg-paper outline-none">
            <Suspense fallback={<PageLoader />}>
              <Outlet />
            </Suspense>
          </main>
        </div>
      </div>
      <CommandPalette open={palette} onOpenChange={setPalette} />
    </AskProvider>
  );
}
