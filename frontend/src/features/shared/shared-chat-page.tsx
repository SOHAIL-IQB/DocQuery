import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { Link, useParams } from 'react-router';
import { Button } from '@/components/ui/button';
import { Logo, Skeleton } from '@/components/ui/marks';
import { AnswerRow, QuestionRow } from '@/features/chat/message-rows';
import { api } from '@/lib/api';
import type { Message } from '@/lib/types';

export default function SharedChatPage() {
  const { shareId } = useParams();
  const { data, isLoading, error } = useQuery({
    queryKey: ['shared', shareId],
    queryFn: () => api.get<{ chat: { title: string; updatedAt: string }; messages: Message[] }>(`/shared/${shareId}`),
  });
  useEffect(() => {
    if (data) document.title = `${data.chat.title} · Shared on DocQuery`;
  }, [data]);

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-10 border-b border-rule bg-paper/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-[78rem] items-center gap-4 px-4 sm:px-6 xl:px-10">
          <Link to="/" aria-label="DocQuery home"><Logo /></Link>
          <span className="hidden font-mono text-[0.7rem] text-ink-faint sm:inline">shared chat · read only</span>
          <Button asChild variant="primary" size="sm" className="ml-auto"><Link to="/signup">Ask your own documents</Link></Button>
        </div>
      </header>
      <main className="mx-auto w-full max-w-[78rem] px-4 py-10 sm:px-6 xl:px-10">
        {error ? (
          <div className="mx-auto grid max-w-md gap-3 py-20 text-center">
            <h1 className="text-xl font-semibold">This link no longer works</h1>
            <p className="text-ink-soft">The owner may have turned sharing off or deleted the chat.</p>
          </div>
        ) : isLoading || !data ? (
          <div className="grid gap-4"><Skeleton className="h-8 w-1/2" /><Skeleton className="h-32 max-w-2xl" /></div>
        ) : (
          <>
            {/* The title defaults to the first question; only show it when the chat was renamed. */}
            <h1 className={data.chat.title.trim() === data.messages[0]?.content.trim() ? 'sr-only' : 'mb-10 max-w-3xl text-[1.75rem] leading-tight font-semibold tracking-tight sm:pl-[3.75rem]'}>
              {data.chat.title}
            </h1>
            <div className="grid gap-10">
              {data.messages.map((m) =>
                m.role === 'user' ? <QuestionRow key={m._id} content={m.content} /> : <AnswerRow key={m._id} message={m} onAsk={() => {}} isLast={false} busy={false} readOnly />,
              )}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
