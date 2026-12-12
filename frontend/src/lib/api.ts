const PROD_API = 'https://docquerry.onrender.com/api';
export const API_URL: string = import.meta.env.VITE_API_BASE_URL || (import.meta.env.DEV ? '/api' : PROD_API);

const TOKEN_KEY = 'dq-token';
export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

export class ApiError extends Error {
  status: number;
  code: string;
  details?: Record<string, string[]>;
  constructor(status: number, code: string, message: string, details?: Record<string, string[]>) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

/** Called when any request comes back 401, so the app can sign out once. */
let onUnauthorized: (() => void) | null = null;
export const setUnauthorizedHandler = (fn: () => void) => (onUnauthorized = fn);

export const authHeaders = (): Record<string, string> => {
  const token = tokenStore.get();
  return token ? { Authorization: `Bearer ${token}` } : {};
};

async function toError(res: Response): Promise<ApiError> {
  const body = await res.json().catch(() => null);
  const err = body?.error;
  if (res.status === 401 && tokenStore.get()) onUnauthorized?.();
  return new ApiError(
    res.status,
    err?.code ?? 'HTTP_ERROR',
    err?.message ?? (res.status >= 500 ? 'The server had a problem. Please try again.' : 'Request failed.'),
    err?.details,
  );
}

type Body = Record<string, unknown> | FormData;

export async function request<T>(method: string, path: string, body?: Body, signal?: AbortSignal): Promise<T> {
  let res: Response;
  try {
    res = await fetch(API_URL + path, {
      method,
      signal,
      headers: { ...authHeaders(), ...(body && !(body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}) },
      body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined,
    });
  } catch (err) {
    if ((err as Error).name === 'AbortError') throw err;
    throw new ApiError(0, 'NETWORK', 'Can’t reach the server. Check your connection; the API may be waking up.');
  }
  if (!res.ok) throw await toError(res);
  const json = await res.json();
  return (json.data ?? json) as T;
}

/** Full JSON envelope, for endpoints that return extra fields next to `data`. */
export async function requestRaw<T>(path: string): Promise<T> {
  const res = await fetch(API_URL + path, { headers: authHeaders() });
  if (!res.ok) throw await toError(res);
  return res.json() as Promise<T>;
}

export const api = {
  get: <T>(path: string, signal?: AbortSignal) => request<T>('GET', path, undefined, signal),
  post: <T>(path: string, body?: Body) => request<T>('POST', path, body),
  patch: <T>(path: string, body: Body) => request<T>('PATCH', path, body),
  delete: <T>(path: string) => request<T>('DELETE', path),
};

export async function download(path: string, fallbackName: string) {
  const res = await fetch(API_URL + path, { headers: authHeaders() });
  if (!res.ok) throw await toError(res);
  const name = /filename="([^"]+)"/.exec(res.headers.get('content-disposition') ?? '')?.[1] ?? fallbackName;
  const url = URL.createObjectURL(await res.blob());
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
