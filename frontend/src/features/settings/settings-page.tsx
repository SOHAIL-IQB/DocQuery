import { Monitor, Moon, Sun } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Field, Input } from '@/components/ui/field';
import { Spinner } from '@/components/ui/marks';
import { AVATARS, Avatar } from '@/features/shell/avatar';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useTheme, type Theme } from '@/lib/theme';
import type { User } from '@/lib/types';
import { cn, errorMessage } from '@/lib/utils';

function Section({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <section className="grid gap-5 border-t border-rule py-8 md:grid-cols-[14rem_1fr] md:gap-10">
      <div className="grid content-start gap-1">
        <h2 className="font-semibold">{title}</h2>
        {description && <p className="text-[0.8125rem] text-ink-faint">{description}</p>}
      </div>
      <div className="grid max-w-md gap-4">{children}</div>
    </section>
  );
}

function Profile({ user }: { user: User }) {
  const { setUser } = useAuth();
  const [name, setName] = useState(user.name);
  const [avatar, setAvatar] = useState(user.avatar);
  const [busy, setBusy] = useState(false);
  const dirty = name.trim() !== user.name || avatar !== user.avatar;
  return (
    <form
      className="grid gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        try {
          setUser(await api.patch<User>('/account', { name: name.trim(), avatar }));
          toast.success('Profile saved');
        } catch (err) {
          toast.error(errorMessage(err));
        } finally {
          setBusy(false);
        }
      }}
    >
      <Field label="Name">{(p) => <Input {...p} value={name} maxLength={50} required onChange={(e) => setName(e.target.value)} />}</Field>
      <fieldset className="grid gap-2">
        <legend className="mb-1.5 text-[0.8125rem] font-medium text-ink-soft">Avatar colour</legend>
        <div className="flex flex-wrap gap-2">
          {AVATARS.map((a) => (
            <label key={a} className="cursor-pointer">
              <input type="radio" name="avatar" value={a} checked={avatar === a} onChange={() => setAvatar(a)} className="peer sr-only" />
              <Avatar name={name || 'U'} avatar={a} className="size-9 ring-offset-2 ring-offset-paper transition-shadow peer-checked:ring-2 peer-checked:ring-ink peer-focus-visible:ring-2 peer-focus-visible:ring-blue" />
              <span className="sr-only">{a}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <Button type="submit" variant="primary" disabled={!dirty || busy || !name.trim()} className="justify-self-start">{busy && <Spinner />} Save profile</Button>
    </form>
  );
}

function Password() {
  const [form, setForm] = useState({ currentPassword: '', newPassword: '' });
  const [error, setError] = useState<string>('');
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="grid gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError('');
        try {
          await api.post('/account/password', form);
          setForm({ currentPassword: '', newPassword: '' });
          toast.success('Password changed');
        } catch (err) {
          setError(errorMessage(err));
        } finally {
          setBusy(false);
        }
      }}
    >
      <Field label="Current password">{(p) => <Input {...p} type="password" autoComplete="current-password" required value={form.currentPassword} onChange={(e) => setForm({ ...form, currentPassword: e.target.value })} />}</Field>
      <Field label="New password" error={error} hint="At least 6 characters.">
        {(p) => <Input {...p} type="password" autoComplete="new-password" minLength={6} required value={form.newPassword} onChange={(e) => setForm({ ...form, newPassword: e.target.value })} />}
      </Field>
      <Button type="submit" disabled={busy} className="justify-self-start">{busy && <Spinner />} Change password</Button>
    </form>
  );
}

const THEMES: Array<{ id: Theme; label: string; icon: typeof Sun }> = [
  { id: 'light', label: 'Light', icon: Sun },
  { id: 'dark', label: 'Dark', icon: Moon },
  { id: 'system', label: 'System', icon: Monitor },
];

export default function SettingsPage() {
  const { user, signOut } = useAuth();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();
  const [confirm, setConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);
  useEffect(() => {
    document.title = 'Settings · DocQuery';
  }, []);
  if (!user) return null;

  const deleteAccount = async () => {
    setDeleting(true);
    try {
      await api.delete('/account');
      signOut();
      navigate('/', { replace: true });
      toast.success('Your account and documents were deleted.');
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Couldn’t delete the account.');
      setDeleting(false);
    }
  };

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto w-full max-w-4xl px-4 py-8 pt-16 sm:px-6 md:pt-10">
        <header className="grid gap-1 pb-8">
          <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
          <p className="text-ink-soft">{user.isDemo ? 'Demo workspace' : user.email}</p>
        </header>
        <Section title="Profile"><Profile user={user} /></Section>
        <Section title="Appearance" description="Proof paper by day, carbon at night.">
          <div role="radiogroup" aria-label="Theme" className="flex gap-2">
            {THEMES.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={theme === id}
                onClick={() => setTheme(id)}
                className={cn('flex h-10 cursor-pointer items-center gap-2 rounded-sm border px-4 text-sm transition-colors', theme === id ? 'border-ink bg-paper-raised font-medium' : 'border-rule text-ink-soft hover:border-rule-strong')}
              >
                <Icon className="size-4" aria-hidden="true" /> {label}
              </button>
            ))}
          </div>
        </Section>
        {!user.isDemo && <Section title="Password"><Password /></Section>}
        <Section title="Delete account" description="Removes your documents, passages, chats and shared links. This can’t be undone.">
          <Button variant="danger" className="justify-self-start" onClick={() => setConfirm(true)}>Delete account…</Button>
        </Section>
      </div>
      <Dialog open={confirm} onOpenChange={setConfirm} title="Delete your account?" description="Everything in this workspace is deleted for good: documents, chats and shared links.">
        <div className="flex justify-end gap-2">
          <Button onClick={() => setConfirm(false)}>Cancel</Button>
          <Button variant="primary" onClick={deleteAccount} disabled={deleting}>{deleting && <Spinner />} Delete everything</Button>
        </div>
      </Dialog>
    </div>
  );
}
