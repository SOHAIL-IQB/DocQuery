import type { CSSProperties, ReactNode } from 'react';
import { cn } from '@/lib/utils';

/** The registration mark: DocQuery's logo, borrowed from the press sheet. */
export function RegistrationMark({ className, accent = true }: { className?: string; accent?: boolean }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={cn('size-6', className)}>
      <circle cx="16" cy="16" r="9" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="M16 2.5v27M2.5 16h27" stroke="currentColor" strokeWidth="1.8" />
      {accent && <circle cx="16" cy="16" r="3.4" className="fill-red" />}
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2 text-[1.05rem] font-semibold tracking-tight', className)}>
      <RegistrationMark />
      DocQuery
    </span>
  );
}

/**
 * A hand-drawn proof-reader's ring around a citation number. Stroke weight follows the
 * passage's relevance, so stronger evidence gets a heavier mark.
 */
export function CitationRing({ n, weight = 0.5, active, animate = true, delay = 0 }: { n: number; weight?: number; active?: boolean; animate?: boolean; delay?: number }) {
  const stroke = 1.1 + Math.min(Math.max(weight, 0), 1) * 1.1;
  return (
    <span className="relative inline-grid size-[1.45em] place-items-center align-[0.05em] font-sans text-[0.72em] font-semibold text-red tabular">
      <svg viewBox="0 0 24 24" aria-hidden="true" className="absolute inset-0 size-full overflow-visible">
        <path
          d="M12.6 2.4c5.3.1 9.2 4 9 9.6-.2 5.5-4.6 9.8-10 9.6C6.3 21.4 2.3 17.3 2.5 12 2.7 6.6 6.6 2.6 12 2.5c1.6 0 3 .3 4.2.9"
          fill={active ? 'var(--red-wash)' : 'none'}
          stroke="var(--red)"
          strokeWidth={stroke}
          strokeLinecap="round"
          className={animate ? 'pen-stroke' : undefined}
          style={{ '--len': 70, '--pen-delay': `${delay}ms` } as CSSProperties}
        />
      </svg>
      <span className="relative">{n}</span>
    </span>
  );
}

/** A loose pen underline beneath a phrase. */
export function PenUnderline({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  return (
    <span className={cn('relative inline-block', className)}>
      {children}
      <svg viewBox="0 0 200 10" preserveAspectRatio="none" aria-hidden="true" className="pointer-events-none absolute -bottom-[0.18em] left-0 h-[0.32em] w-full overflow-visible">
        <path
          d="M2 6.5C40 3.6 92 3.2 130 4.4c24 .8 46 2 66 1.2"
          fill="none"
          stroke="var(--red)"
          strokeWidth="2.4"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          className="pen-stroke"
          style={{ '--len': 200, '--pen-delay': `${delay}ms`, '--pen-ms': '780ms' } as CSSProperties}
        />
      </svg>
    </span>
  );
}

/** Proof-room keyboard key. */
export const Kbd = ({ children }: { children: ReactNode }) => (
  <kbd className="inline-grid h-5 min-w-5 place-items-center rounded-xs border border-rule-strong bg-paper px-1 font-mono text-[0.68rem] text-ink-faint">{children}</kbd>
);

export function Spinner({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={cn('size-4 animate-spin text-current', className)}>
      <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeOpacity="0.2" strokeWidth="2.5" />
      <path d="M21 12a9 9 0 0 0-9-9" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

export const Skeleton = ({ className }: { className?: string }) => <div className={cn('animate-pulse rounded-xs bg-paper-sunk', className)} />;

/** The proofreader's "author's query" flag that marks every question. */
export const QueryFlag = () => (
  <span className="inline-grid h-6 place-items-center rounded-xs border border-blue/40 px-1 font-mono text-[0.625rem] font-semibold text-blue" title="Author’s query">
    AQ
  </span>
);
