import { Tooltip as T } from 'radix-ui';
import type { ReactNode } from 'react';

export function Tooltip({ label, children, side = 'top' }: { label: ReactNode; children: ReactNode; side?: 'top' | 'bottom' | 'left' | 'right' }) {
  return (
    <T.Provider delayDuration={300}>
      <T.Root>
        <T.Trigger asChild>{children}</T.Trigger>
        <T.Portal>
          <T.Content side={side} sideOffset={6} className="z-50 rounded-sm bg-ink px-2 py-1 text-xs text-paper data-[state=delayed-open]:animate-[fade-in_120ms_ease-out]">
            {label}
          </T.Content>
        </T.Portal>
      </T.Root>
    </T.Provider>
  );
}
