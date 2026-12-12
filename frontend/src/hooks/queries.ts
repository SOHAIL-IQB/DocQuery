import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, requestRaw } from '@/lib/api';
import type { Chat, DocumentItem, Insights, Message, Source } from '@/lib/types';

export const keys = {
  documents: ['documents'] as const,
  chats: ['chats'] as const,
  chat: (id: string) => ['chat', id] as const,
  insights: ['insights'] as const,
  search: (q: string) => ['search', q] as const,
};

export const useDocuments = () =>
  useQuery({ queryKey: keys.documents, queryFn: ({ signal }) => api.get<DocumentItem[]>('/documents', signal) });

interface ChatPage {
  data: Chat[];
  nextCursor: string | null;
}

export const useChats = () =>
  useInfiniteQuery({
    queryKey: keys.chats,
    queryFn: ({ pageParam }) => requestRaw<ChatPage>(`/chats?limit=30${pageParam ? `&cursor=${encodeURIComponent(pageParam)}` : ''}`),
    initialPageParam: '',
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    select: (data) => data.pages.flatMap((p) => p.data),
  });

export const useChat = (id: string | undefined) =>
  useQuery({
    queryKey: keys.chat(id ?? ''),
    queryFn: ({ signal }) => api.get<{ chat: Chat; messages: Message[] }>(`/chats/${id}`, signal),
    enabled: Boolean(id),
  });

export const useInsights = () =>
  useQuery({ queryKey: keys.insights, queryFn: ({ signal }) => api.get<Insights>('/insights', signal) });

export const usePassageSearch = (q: string) =>
  useQuery({
    queryKey: keys.search(q),
    queryFn: () => requestRaw<{ data: Source[]; tookMs: number }>(`/search?q=${encodeURIComponent(q)}`),
    enabled: q.trim().length >= 2,
    staleTime: 30_000,
    placeholderData: (prev) => prev,
  });

/** Patches the cached chat lists in place so renames and pins feel instant. */
function patchChatLists(queryClient: ReturnType<typeof useQueryClient>, id: string, patch: Partial<Chat> | null) {
  queryClient.setQueryData<{ pages: ChatPage[]; pageParams: unknown[] }>(keys.chats, (old) =>
    old && {
      ...old,
      pages: old.pages.map((p) => ({
        ...p,
        data: patch ? p.data.map((c) => (c._id === id ? { ...c, ...patch } : c)) : p.data.filter((c) => c._id !== id),
      })),
    },
  );
}

export function useUpdateChat() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...patch }: { id: string; title?: string; isPinned?: boolean }) => api.patch<Chat>(`/chats/${id}`, patch),
    onMutate: ({ id, ...patch }) => patchChatLists(queryClient, id, patch),
    onSettled: (_d, _e, { isPinned }) => {
      if (isPinned !== undefined) void queryClient.invalidateQueries({ queryKey: keys.chats });
    },
  });
}

export function useDeleteChat() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/chats/${id}`),
    onMutate: (id) => patchChatLists(queryClient, id, null),
    onSettled: (_d, _e, id) => queryClient.removeQueries({ queryKey: keys.chat(id) }),
  });
}

export function useDeleteDocument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/documents/${id}`),
    onMutate: (id) => queryClient.setQueryData<DocumentItem[]>(keys.documents, (old) => old?.filter((d) => d._id !== id)),
    onError: () => queryClient.invalidateQueries({ queryKey: keys.documents }),
  });
}

/** Adds a just-created document to the top of the cached library. */
export function useAddDocumentToCache() {
  const queryClient = useQueryClient();
  return (doc: DocumentItem) =>
    queryClient.setQueryData<DocumentItem[]>(keys.documents, (old) => [doc, ...(old ?? []).filter((d) => d._id !== doc._id)]);
}
