import { ArrowRight } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/field';
import { Logo, Spinner } from '@/components/ui/marks';
import { ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth';

type Errors = Partial<Record<'name' | 'email' | 'password' | 'form', string>>;

export default function AuthPage({ mode }: { mode: 'signin' | 'signup' }) {
  const { signIn, signUp, startDemo } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/app';
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState<'form' | 'demo' | null>(null);
  const isSignup = mode === 'signup';
  const formRef = useRef<HTMLFormElement>(null);

  // After a failed submit, take the user to the first field that needs fixing.
  useEffect(() => {
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [errors]);

  useEffect(() => {
    document.title = `${isSignup ? 'Create account' : 'Sign in'} · DocQuery`;
  }, [isSignup]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    // Catch the obvious mistakes without a round trip (the server checks again).
    const missing: Errors = {};
    if (!form.email.trim()) missing.email = 'Email is required.';
    if (!form.password) missing.password = 'Password is required.';
    else if (isSignup && form.password.length < 8) missing.password = 'Use at least 8 characters.';
    if (Object.keys(missing).length) return setErrors(missing);
    setBusy('form');
    setErrors({});
    try {
      if (isSignup) await signUp({ name: form.name.trim() || undefined, email: form.email.trim(), password: form.password });
      else await signIn(form.email.trim(), form.password);
      navigate(from, { replace: true });
    } catch (err) {
      if (err instanceof ApiError && err.details) {
        setErrors(Object.fromEntries(Object.entries(err.details).map(([k, v]) => [k, v[0]])) as Errors);
      } else setErrors({ form: err instanceof Error ? err.message : 'Something went wrong.' });
      setBusy(null);
    }
  };

  const demo = async () => {
    setBusy('demo');
    try {
      await startDemo();
      navigate('/app', { replace: true });
    } catch (err) {
      setErrors({ form: err instanceof Error ? err.message : 'Couldn’t open the demo.' });
      setBusy(null);
    }
  };

  return (
    <main className="grid min-h-dvh place-items-center bg-paper-sunk px-4 py-10">
      <div className="w-full max-w-[26rem]">
        <Link to="/" className="mb-8 flex justify-center" aria-label="DocQuery home"><Logo /></Link>
        <div className="crop-marks relative rounded-xs bg-paper-raised p-7 shadow-sheet sm:p-9">
          <h1 className="text-[1.6rem] leading-tight font-semibold tracking-tight">{isSignup ? 'Create your workspace' : 'Welcome back'}</h1>
          <p className="mt-1.5 text-[0.92rem] text-ink-soft">{isSignup ? 'Free. Your documents stay private to your account.' : 'Sign in to your documents and chats.'}</p>

          <form ref={formRef} onSubmit={submit} noValidate className="mt-7 grid gap-4">
            {isSignup && (
              <Field label="Name (optional)" error={errors.name}>
                {(p) => <Input {...p} autoComplete="name" maxLength={50} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />}
              </Field>
            )}
            <Field label="Email" error={errors.email}>
              {(p) => <Input {...p} type="email" autoComplete="email" required autoFocus value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />}
            </Field>
            <Field label="Password" error={errors.password} hint={isSignup ? 'At least 8 characters.' : undefined}>
              {(p) => <Input {...p} type="password" autoComplete={isSignup ? 'new-password' : 'current-password'} required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />}
            </Field>
            {errors.form && <p role="alert" className="rounded-sm bg-red-wash px-3 py-2 text-[0.8125rem] text-red">{errors.form}</p>}
            <Button type="submit" variant="primary" size="lg" disabled={busy !== null} className="mt-1 w-full justify-center">
              {busy === 'form' && <Spinner />} {isSignup ? 'Create account' : 'Sign in'}
            </Button>
          </form>

          <div className="my-6 flex items-center gap-3 text-xs text-ink-faint" aria-hidden="true">
            <span className="h-px flex-1 bg-rule" />or<span className="h-px flex-1 bg-rule" />
          </div>
          <Button size="lg" onClick={demo} disabled={busy !== null} className="w-full justify-center">
            {busy === 'demo' ? <Spinner /> : null} Try the demo, no account needed {busy !== 'demo' && <ArrowRight />}
          </Button>
        </div>
        <p className="mt-6 text-center text-sm text-ink-soft">
          {isSignup ? 'Already have an account? ' : 'New to DocQuery? '}
          <Link to={isSignup ? '/signin' : '/signup'} state={location.state} className="font-medium text-blue underline-offset-4 hover:underline">
            {isSignup ? 'Sign in' : 'Create an account'}
          </Link>
        </p>
      </div>
    </main>
  );
}
