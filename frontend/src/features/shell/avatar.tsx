import { cn } from '@/lib/utils';

/** Eight ink-and-paper avatar plates; ids match the API's avatar1…avatar8. */
export const AVATARS = ['avatar1', 'avatar2', 'avatar3', 'avatar4', 'avatar5', 'avatar6', 'avatar7', 'avatar8'] as const;
const FILLS = ['var(--red)', 'var(--blue)', 'var(--ink)', 'oklch(0.62 0.12 160)', 'oklch(0.66 0.14 70)', 'oklch(0.55 0.15 300)', 'oklch(0.6 0.1 200)', 'oklch(0.5 0.08 30)'];

export function Avatar({ name, avatar, className }: { name: string; avatar: string; className?: string }) {
  const i = Math.max(0, AVATARS.indexOf(avatar as (typeof AVATARS)[number]));
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('') || 'U';
  return (
    <span
      aria-hidden="true"
      className={cn('inline-grid size-8 shrink-0 place-items-center rounded-sm text-[0.72rem] font-semibold text-white', className)}
      style={{ background: FILLS[i] }}
    >
      {initials}
    </span>
  );
}
