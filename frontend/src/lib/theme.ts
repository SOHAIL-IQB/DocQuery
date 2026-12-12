import { useCallback, useSyncExternalStore } from 'react';

export type Theme = 'light' | 'dark' | 'system';
const KEY = 'dq-theme';
const listeners = new Set<() => void>();
const media = window.matchMedia('(prefers-color-scheme: dark)');

const read = (): Theme => (localStorage.getItem(KEY) as Theme | null) ?? 'light';

function apply(theme: Theme) {
  const dark = theme === 'dark' || (theme === 'system' && media.matches);
  document.documentElement.classList.toggle('dark', dark);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#14171c' : '#f7f9fa');
}

media.addEventListener('change', () => apply(read()));

export function useTheme() {
  const theme = useSyncExternalStore(
    (cb) => (listeners.add(cb), () => listeners.delete(cb)),
    read,
  );
  const setTheme = useCallback((next: Theme) => {
    localStorage.setItem(KEY, next);
    apply(next);
    listeners.forEach((l) => l());
  }, []);
  return { theme, setTheme };
}
