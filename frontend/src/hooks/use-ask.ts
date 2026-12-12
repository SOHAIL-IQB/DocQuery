import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError } from '@/lib/api';
import { streamEvents } from '@/lib/sse';
import type { AnswerEvent, Chat, Message, Source, Stage } from '@/lib/types';
import { keys } from './queries';

export interface PendingAnswer {
  question: string;
  chatId: string | null;
  questionId: string | null;
  stage: Stage | null;
  sources: Source[];
  text: string;
  followUps: string[];
  error: string | null;
  startedAt: number;
}

interface AskOptions {
  chatId?: string;
  documentIds: string[];
  /** Called once the server has created (or confirmed) the chat. */
  onChat?: (chat: Chat) => void;
}

/**
 * Streams one answer. Tokens are buffered and flushed once per animation frame so a fast
 * stream never re-renders the page hundreds of times a second.
 */
export function useAsk() {
  const queryClient = useQueryClient();
  const [pending, setPending] = useState<PendingAnswer | null>(null);
  const controllerRef = useRef<AbortController | null>(null);
  const textRef = useRef('');
  const frameRef = useRef(0);

  const flush = useCallback(() => {
    frameRef.current = 0;
    setPending((p) => (p ? { ...p, text: textRef.current } : p));
  }, []);

  useEffect(() => () => controllerRef.current?.abort(), []);

  const stop = useCallback(() => controllerRef.current?.abort(), []);

  const ask = useCallback(
    async (question: string, { chatId, documentIds, onChat }: AskOptions) => {
      controllerRef.current?.abort();
      const controller = new AbortController();
      controllerRef.current = controller;
      textRef.current = '';
      setPending({ question, chatId: chatId ?? null, questionId: null, stage: null, sources: [], text: '', followUps: [], error: null, startedAt: performance.now() });

      let activeChatId = chatId;
      let questionId = '';
      const update = (patch: Partial<PendingAnswer>) => setPending((p) => (p ? { ...p, ...patch } : p));

      const onEvent = (event: AnswerEvent) => {
        switch (event.type) {
          case 'chat':
            activeChatId = event.chat._id;
            questionId = event.questionId;
            update({ questionId, chatId: event.chat._id });
            queryClient.setQueryData(keys.chat(event.chat._id), (old: unknown) => old ?? { chat: event.chat, messages: [] });
            onChat?.(event.chat);
            break;
          case 'status':
            update({ stage: event.stage });
            break;
          case 'sources':
            update({ sources: event.sources });
            break;
          case 'token':
            textRef.current += event.value;
            frameRef.current ||= requestAnimationFrame(flush);
            break;
          case 'followups':
            update({ followUps: event.items });
            break;
          case 'error':
            update({ error: event.message });
            break;
          case 'done': {
            const id = activeChatId!;
            const userMessage: Message = { _id: questionId, chatId: id, role: 'user', content: question, createdAt: new Date().toISOString() };
            queryClient.setQueryData<{ chat: Chat; messages: Message[] }>(keys.chat(id), (old) =>
              old ? { ...old, messages: [...old.messages.filter((m) => m._id !== questionId && m._id !== event.message._id), userMessage, event.message] } : old,
            );
            void queryClient.invalidateQueries({ queryKey: keys.chat(id) });
            void queryClient.invalidateQueries({ queryKey: keys.chats });
            void queryClient.invalidateQueries({ queryKey: keys.insights });
            setPending(null);
            break;
          }
        }
      };

      try {
        await streamEvents<AnswerEvent>('/messages', { method: 'POST', body: { chatId, question, documentIds }, signal: controller.signal }, onEvent);
      } catch (err) {
        if (controller.signal.aborted) {
          // The server saves what was written so far; reload it.
          const isCurrent = () => controllerRef.current === controller;
          if (activeChatId) {
            setTimeout(() => {
              void queryClient.invalidateQueries({ queryKey: keys.chat(activeChatId!) });
              if (isCurrent()) setPending(null);
            }, 400);
          } else if (isCurrent()) setPending(null);
          return;
        }
        if (controllerRef.current !== controller) return;
        update({ error: err instanceof ApiError ? err.message : 'Lost the connection while answering. Please try again.' });
      } finally {
        if (frameRef.current) cancelAnimationFrame(frameRef.current);
        frameRef.current = 0;
      }
    },
    [flush, queryClient],
  );

  return { pending, ask, stop, isStreaming: Boolean(pending && !pending.error), clear: () => setPending(null) };
}
