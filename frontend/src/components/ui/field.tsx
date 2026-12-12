import { useId, type ComponentProps, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

const control =
  'w-full rounded-sm border border-rule-strong bg-paper-raised px-3 text-[0.9375rem] text-ink transition-colors outline-none hover:border-ink-faint focus:border-blue focus:ring-2 focus:ring-blue/20 disabled:opacity-60 aria-invalid:border-red aria-invalid:ring-red/15';

export const Input = ({ className, ...props }: ComponentProps<'input'>) => <input className={cn(control, 'h-10', className)} {...props} />;

export const Textarea = ({ className, ...props }: ComponentProps<'textarea'>) => (
  <textarea className={cn(control, 'min-h-28 resize-y py-2.5 leading-relaxed', className)} {...props} />
);

interface FieldProps {
  label: string;
  error?: string;
  hint?: ReactNode;
  children: (props: { id: string; 'aria-invalid'?: boolean; 'aria-describedby'?: string }) => ReactNode;
}

/** Label + control + error, wired for screen readers. */
export function Field({ label, error, hint, children }: FieldProps) {
  const id = useId();
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-[0.8125rem] font-medium text-ink-soft">
        {label}
      </label>
      {children({ id, 'aria-invalid': error ? true : undefined, 'aria-describedby': describedBy })}
      {error ? (
        <p id={`${id}-error`} className="text-[0.8125rem] text-red">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-[0.8125rem] text-ink-faint">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
