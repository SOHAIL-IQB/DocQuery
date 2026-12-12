import { cn } from '@/lib/utils';

/** Eight ink-and-paper avatar plates; ids match the API's avatar1…avatar8. */
export const AVATARS = ['avatar1', 'avatar2', 'avatar3', 'avatar4', 'avatar5', 'avatar6', 'avatar7', 'avatar8'] as const;
// Shades of the three inks only (red, blue, black). Fixed values, not theme tokens: --ink turns
// near-white in the dark theme and would swallow the white initials.
const FILLS = ['oklch(0.56 0.205 28)', 'oklch(0.5 0.13 245)', 'oklch(0.25 0.012 255)', 'oklch(0.42 0.16 27)', 'oklch(0.38 0.09 250)', 'oklch(0.45 0.015 255)', 'oklch(0.46 0.08 230)', 'oklch(0.5 0.17 35)'];

export function Avatar({ name, avatar, className }: { name: string; avatar: string; className?: string }) {
  const i = Math.max(0, AVATARS.indexOf(avatar as (typeof AVATARS)[number]));
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('') || 'U';
  return (
    <span
      aria-hidden="true"
      className={cn('inline-grid size-8 shrink-0 place-items-center rounded-sm text-label font-semibold text-white', className)}
      style={{ background: FILLS[i] }}
    >
      {initials}
    </span>
  );
}
