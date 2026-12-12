import { API_URL, authHeaders, ApiError } from './api';

/**
 * Reads a Server-Sent Events stream sent over fetch (so the bearer token can be attached)
 * and calls `onEvent` with each parsed JSON payload.
 */
export async function streamEvents<T>(
  path: string,
  init: { method?: string; body?: unknown; signal?: AbortSignal },
  onEvent: (event: T) => void,
): Promise<void> {
  const res = await fetch(API_URL + path, {
    method: init.method ?? 'GET',
    signal: init.signal,
    headers: { ...authHeaders(), Accept: 'text/event-stream', ...(init.body ? { 'Content-Type': 'application/json' } : {}) },
    body: init.body ? JSON.stringify(init.body) : undefined,
  });
  if (!res.ok || !res.body) {
    const body = await res.json().catch(() => null);
    throw new ApiError(res.status, body?.error?.code ?? 'HTTP_ERROR', body?.error?.message ?? 'Request failed.', body?.error?.details);
  }
  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += value;
    let boundary: number;
    while ((boundary = buffer.indexOf('\n\n')) !== -1) {
      const block = buffer.slice(0, boundary);
      buffer = buffer.slice(boundary + 2);
      const data = block.split('\n').filter((l) => l.startsWith('data: ')).map((l) => l.slice(6)).join('\n');
      if (data) onEvent(JSON.parse(data) as T);
    }
  }
}
