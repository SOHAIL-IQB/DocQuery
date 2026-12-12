import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { streamEvents } from '@/lib/sse';
import type { DocumentItem } from '@/lib/types';
import { keys } from './queries';

type LiveEvent = { type: 'ready' } | { type: 'document'; document: DocumentItem } | { type: 'document.deleted'; id: string };

/** Keeps the library cache in sync with server-side processing over one SSE connection. */
export function useLiveDocuments(enabled: boolean) {
  const queryClient = useQueryClient();
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    let retry = 1000;

    const apply = (event: LiveEvent) => {
      if (event.type === 'ready') {
        retry = 1000;
        void queryClient.invalidateQueries({ queryKey: keys.documents });
        return;
      }
      queryClient.setQueryData<DocumentItem[]>(keys.documents, (old = []) => {
        if (event.type === 'document.deleted') return old.filter((d) => d._id !== event.id);
        const exists = old.some((d) => d._id === event.document._id);
        return exists ? old.map((d) => (d._id === event.document._id ? event.document : d)) : [event.document, ...old];
      });
      if (event.type === 'document' && event.document.status !== 'Processing') {
        void queryClient.invalidateQueries({ queryKey: keys.insights });
      }
    };

    const connect = async () => {
      while (!controller.signal.aborted) {
        try {
          await streamEvents<LiveEvent>('/events', { signal: controller.signal }, apply);
        } catch {
          /* reconnect below */
        }
        if (controller.signal.aborted) return;
        await new Promise((r) => setTimeout(r, retry));
        retry = Math.min(retry * 2, 30_000);
      }
    };
    void connect();
    return () => controller.abort();
  }, [enabled, queryClient]);
}
