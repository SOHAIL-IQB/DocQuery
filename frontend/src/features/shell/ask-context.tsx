import { createContext, useContext, type ReactNode } from 'react';
import { useAsk } from '@/hooks/use-ask';

type AskApi = ReturnType<typeof useAsk>;
const AskContext = createContext<AskApi | null>(null);

/** Lives in the app shell so an answer keeps streaming while the user moves between pages. */
export function AskProvider({ children }: { children: ReactNode }) {
  return <AskContext.Provider value={useAsk()}>{children}</AskContext.Provider>;
}

export function useAskContext() {
  const ctx = useContext(AskContext);
  if (!ctx) throw new Error('useAskContext must be used inside AskProvider');
  return ctx;
}
