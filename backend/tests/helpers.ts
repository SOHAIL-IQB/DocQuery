import type { AddressInfo } from 'node:net';
import { after, before } from 'node:test';
import { app } from '../src/app.ts';
import { connectDb, disconnectDb } from '../src/lib/db.ts';

let base = '';

/** Starts the database and an HTTP server for the current test file. */
export function useServer() {
  let server: ReturnType<typeof app.listen>;
  before(async () => {
    await connectDb();
    server = app.listen(0);
    await new Promise((r) => server.once('listening', r));
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;
  });
  after(async () => {
    server.closeAllConnections();
    server.close();
    await disconnectDb();
  });
}

export interface ApiResponse<T = any> {
  status: number;
  body: T;
  headers: Headers;
}

export async function api<T = any>(method: string, path: string, opts: { token?: string; json?: unknown; form?: FormData } = {}): Promise<ApiResponse<T>> {
  const res = await fetch(base + path, {
    method,
    headers: {
      ...(opts.token ? { Authorization: `Bearer ${opts.token}` } : {}),
      ...(opts.json !== undefined ? { 'Content-Type': 'application/json' } : {}),
    },
    body: opts.form ?? (opts.json !== undefined ? JSON.stringify(opts.json) : undefined),
  });
  const text = await res.text();
  let body: any = text;
  try { body = JSON.parse(text); } catch { /* not JSON */ }
  return { status: res.status, body, headers: res.headers };
}

let counter = 0;
export async function signUp(name = 'Tester') {
  const email = `user${Date.now()}${counter++}@test.dev`;
  const res = await api('POST', '/auth/register', { json: { email, password: 'secret123', name } });
  return { token: res.body.data.token as string, user: res.body.data.user, email };
}

/** Posts a question and collects every Server-Sent Event of the answer stream. */
export async function ask(token: string, body: Record<string, unknown>) {
  const res = await fetch(`${base}/messages`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.headers.get('content-type')?.includes('event-stream')) return { status: res.status, events: [], body: await res.json() };
  const text = await res.text();
  const events = text.split('\n\n').filter((b) => b.startsWith('data: ')).map((b) => JSON.parse(b.slice(6)));
  return { status: res.status, events, body: null };
}

export async function addNote(token: string, title: string, content: string) {
  const res = await api('POST', '/documents/note', { token, json: { title, content } });
  return waitForDocument(token, res.body.data._id);
}

export async function waitForDocument(token: string, id: string, timeoutMs = 60_000) {
  const until = Date.now() + timeoutMs;
  while (Date.now() < until) {
    const res = await api('GET', `/documents/${id}`, { token });
    if (res.body.data?.status !== 'Processing') return res.body.data;
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error('Document did not finish processing');
}
