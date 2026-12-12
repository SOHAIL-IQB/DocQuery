import { Slot } from 'radix-ui';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

const variants = {
  primary: 'bg-red text-on-red hover:bg-red-strong active:translate-y-px shadow-[0_1px_0_oklch(0.3_0.1_28/0.35)]',
  secondary: 'border border-rule-strong bg-paper-raised text-ink hover:border-ink-faint hover:bg-paper-sunk active:translate-y-px',
  ghost: 'text-ink-soft hover:bg-paper-sunk hover:text-ink',
  danger: 'border border-red/40 text-red hover:bg-red-wash',
  link: 'text-blue underline-offset-4 hover:underline px-0 h-auto',
} as const;

const sizes = {
  sm: 'h-8 gap-1.5 px-2.5 text-[0.8125rem]',
  md: 'h-10 gap-2 px-4 text-sm',
  lg: 'h-12 gap-2.5 px-5 text-[0.95rem]',
  icon: 'size-9 justify-center',
  'icon-sm': 'size-7 justify-center',
} as const;

export interface ButtonProps extends ComponentProps<'button'> {
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
  asChild?: boolean;
}

export function Button({ variant = 'secondary', size = 'md', asChild, className, type = 'button', ...props }: ButtonProps) {
  const Comp = asChild ? Slot.Root : 'button';
  return (
    <Comp
      type={asChild ? undefined : type}
      className={cn(
        'inline-flex shrink-0 cursor-pointer select-none items-center rounded-sm font-medium whitespace-nowrap transition-[background-color,border-color,color,transform] duration-150 disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0',
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    />
  );
}
