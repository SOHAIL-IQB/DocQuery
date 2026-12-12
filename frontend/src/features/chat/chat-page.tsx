import { AlertTriangle, ArrowDown, Pin } from 'lucide-react';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/marks';
import { useChat, useDocuments } from '@/hooks/queries';
import { useAskContext } from '@/features/shell/ask-context';
import { Answer } from './answer';
import { ChatActions } from './chat-actions';
import { Composer } from './composer';
import { EmptyChat } from './empty-chat';
import { AnswerRow, FollowUps, GalleyRow, QuestionRow } from './message-rows';
import { SourceList } from './source-slip';
import { StageLine } from './stage-line';

function useStickToBottom(dep: unknown) {
  const ref = useRef<HTMLDivElement>(null);
  const [atBottom, setAtBottom] = useState(true);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onScroll = () => setAtBottom(el.scrollHeight - el.scrollTop - el.clientHeight < 80);
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, []);
  useLayoutEffect(() => {
    if (atBottom) ref.current?.scrollTo({ top: ref.current.scrollHeight });
  }, [dep, atBottom]);
  const scrollDown = () => ref.current?.scrollTo({ top: ref.current.scrollHeight, behavior: 'smooth' });
  return { ref, atBottom, scrollDown };
}

export default function ChatPage() {
  const { chatId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const handledKey = useRef<string | null>(null);
  const { data: documents = [] } = useDocuments();
  const { data, isLoading, error } = useChat(chatId);
  const { pending, ask, stop, isStreaming } = useAskContext();
  const handoff = location.state as { ask?: string; documentIds?: string[] } | null;
  const [scope, setScope] = useState<string[]>(() => handoff?.documentIds ?? []);
  const [scopeKey, setScopeKey] = useState(location.key);
  if (scopeKey !== location.key) {
    setScopeKey(location.key);
    if (handoff?.documentIds) setScope(handoff.documentIds);
  }
  const [picked, setPicked] = useState<{ question: string; index: number } | null>(null);

  const showPending = pending && (pending.chatId ? pending.chatId === chatId : !chatId);
  const messages = (data?.messages ?? []).filter((m) => !(showPending && m._id === pending?.questionId));
  const { ref, atBottom, scrollDown } = useStickToBottom(`${messages.length}:${showPending ? pending?.text.length : 0}:${pending?.sources.length}`);

  const activeSource = picked && picked.question === pending?.question ? picked.index : null;
  const setActiveSource = (index: number) => pending && setPicked({ question: pending.question, index });
  useEffect(() => {
    document.title = data?.chat.title && chatId ? `${data.chat.title} · DocQuery` : 'DocQuery';
  }, [data?.chat.title, chatId]);

  const send = useCallback(
    (question: string) => {
      void ask(question, {
        chatId,
        documentIds: scope,
        onChat: (chat) => {
          if (!chatId) navigate(`/app/chat/${chat._id}`, { replace: true });
        },
      });
    },
    [ask, chatId, scope, navigate],
  );

  // A question handed over from another page (library "Ask this document", landing page demo).
  useEffect(() => {
    if (!handoff?.ask || chatId || handledKey.current === location.key) return;
    const question = handoff.ask;
    const documentIds = handoff.documentIds ?? [];
    // Deferred so a mount that is immediately torn down (StrictMode, fast navigation) cancels the timer, not the request.
    const timer = setTimeout(() => {
      handledKey.current = location.key;
      void ask(question, { documentIds, onChat: (chat) => navigate(`/app/chat/${chat._id}`, { replace: true }) });
    });
    return () => clearTimeout(timer);
  }, [handoff, location.key, chatId, ask, navigate]);

  const notFound = error && chatId;
  const empty = !chatId && !showPending;

  return (
    <div className="flex h-full min-h-0 flex-col">
      {chatId && data && (
        <header className="flex h-14 shrink-0 items-center gap-2 border-b border-rule px-4 pl-14 md:pl-6">
          {data.chat.isPinned && <Pin className="size-3.5 shrink-0 text-blue" aria-label="Pinned" />}
          <h1 className="min-w-0 flex-1 truncate text-[0.95rem] font-semibold">{data.chat.title}</h1>
          <ChatActions chat={data.chat} />
        </header>
      )}

      <div ref={ref} className="relative min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-[78rem] px-4 pt-8 pb-10 sm:px-6 xl:px-10">
          {notFound ? (
            <div className="mx-auto grid max-w-md gap-3 py-20 text-center">
              <h1 className="text-xl font-semibold">This chat isn’t available</h1>
              <p className="text-ink-soft">It may have been deleted.</p>
              <Button variant="primary" className="justify-self-center" onClick={() => navigate('/app')}>Start a new chat</Button>
            </div>
          ) : empty ? (
            <EmptyChat documents={documents} onAsk={send} />
          ) : isLoading && !showPending ? (
            <div className="grid gap-4" aria-busy="true" aria-label="Loading chat">
              <Skeleton className="ml-15 h-6 w-2/3" />
              <Skeleton className="ml-15 h-24 w-full max-w-2xl" />
            </div>
          ) : (
            <div className="grid gap-10">
              {messages.map((m, i) =>
                m.role === 'user' ? (
                  <QuestionRow key={m._id} content={m.content} />
                ) : (
                  <AnswerRow key={m._id} message={m} onAsk={send} isLast={i === messages.length - 1 && !showPending} busy={isStreaming} />
                ),
              )}
              {showPending && pending && (
                <>
                  <QuestionRow content={pending.question} />
                  <GalleyRow margin={<SourceList sources={pending.sources} content={pending.text} active={activeSource} onSelect={setActiveSource} className="xl:sticky xl:top-4" />}>
                    {pending.error ? (
                      <div role="alert" className="flex items-start gap-2.5 rounded-sm border border-red/30 bg-red-wash p-3 text-sm">
                        <AlertTriangle className="mt-0.5 size-4 shrink-0 text-red" aria-hidden="true" />
                        <div className="grid gap-2">
                          <p>{pending.error}</p>
                          <Button size="sm" className="justify-self-start" onClick={() => send(pending.question)}>Try again</Button>
                        </div>
                      </div>
                    ) : (
                      <div className="grid gap-4">
                        {!pending.text && <StageLine stage={pending.stage} sourceCount={pending.sources.length} />}
                        {pending.text && <Answer content={pending.text} sources={pending.sources} activeCitation={activeSource} onCite={setActiveSource} streaming />}
                        <FollowUps items={pending.followUps} onAsk={send} disabled />
                      </div>
                    )}
                  </GalleyRow>
                </>
              )}
            </div>
          )}
        </div>
        {!atBottom && !empty && (
          <Button size="icon" onClick={scrollDown} aria-label="Scroll to latest" className="sticky bottom-4 left-1/2 -translate-x-1/2 rounded-full shadow-sheet">
            <ArrowDown />
          </Button>
        )}
      </div>

      {!notFound && (
        <div className="shrink-0 px-4 pb-4 sm:px-6">
          <div className="mx-auto w-full max-w-3xl">
            <Composer onSend={send} onStop={stop} streaming={isStreaming} documents={documents} scope={scope} onScopeChange={setScope} autoFocus={!chatId} />
            <p className="mt-2 text-center text-[0.72rem] text-ink-faint">Answers come only from your documents. Check the cited passages for anything important.</p>
          </div>
        </div>
      )}
    </div>
  );
}
