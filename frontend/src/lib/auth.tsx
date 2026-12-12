import { useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, ApiError, setUnauthorizedHandler, tokenStore } from './api';
import type { User } from './types';

interface Session {
  user: User;
  token: string;
}

interface AuthState {
  user: User | null;
  isLoading: boolean;
  /** True while the session check is retrying because the server is unreachable. */
  isReconnecting: boolean;
  signIn: (email: string, password: string) => Promise<User>;
  signUp: (input: { name?: string; email: string; password: string }) => Promise<User>;
  startDemo: () => Promise<User>;
  signOut: () => void;
  setUser: (user: User) => void;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setLoading] = useState(() => Boolean(tokenStore.get()));
  const [isReconnecting, setReconnecting] = useState(false);

  const signOut = useCallback(() => {
    tokenStore.clear();
    setUser(null);
    queryClient.clear();
    void api.post('/auth/logout').catch(() => {});
  }, [queryClient]);

  // Restore the session. A 401 signs out (via the handler); any other failure, such as the
  // server waking from sleep or a dropped connection, keeps the token and retries with backoff.
  useEffect(() => {
    setUnauthorizedHandler(signOut);
    if (!tokenStore.get()) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    const attempt = (n: number) => {
      api
        .get<User>('/account')
        .then((u) => {
          if (cancelled) return;
          setUser(u);
          setReconnecting(false);
          setLoading(false);
        })
        .catch((err) => {
          if (cancelled) return;
          if (err instanceof ApiError && err.status === 401) return setLoading(false);
          setReconnecting(true);
          timer = setTimeout(() => attempt(n + 1), Math.min(1000 * 2 ** n, 10_000));
        });
    };
    attempt(0);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [signOut]);

  const start = useCallback(
    (session: Session) => {
      queryClient.clear();
      tokenStore.set(session.token);
      setUser(session.user);
      return session.user;
    },
    [queryClient],
  );

  const value = useMemo<AuthState>(
    () => ({
      user,
      isLoading,
      isReconnecting,
      signIn: async (email, password) => start(await api.post<Session>('/auth/login', { email, password })),
      signUp: async (input) => start(await api.post<Session>('/auth/register', input)),
      startDemo: async () => start(await api.post<Session>('/auth/demo')),
      signOut,
      setUser,
    }),
    [user, isLoading, isReconnecting, start, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
