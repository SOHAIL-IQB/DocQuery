import { RegistrationMark } from './marks';

export function PageLoader({ message }: { message?: string }) {
  return (
    <div className="grid h-full min-h-[50dvh] place-content-center justify-items-center gap-4 text-center" role="status" aria-label={message ?? 'Loading'}>
      <RegistrationMark className="size-8 animate-spin text-ink-faint [animation-duration:1.6s]" accent={false} />
      {message && <p className="max-w-xs text-sm text-ink-soft animate-[fade-in_300ms_ease-out]">{message}</p>}
    </div>
  );
}
