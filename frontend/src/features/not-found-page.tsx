import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import { Logo } from '@/components/ui/marks';

export default function NotFoundPage() {
  return (
    <main className="grid min-h-dvh place-items-center px-6">
      <div className="grid max-w-md gap-6 text-center">
        <Link to="/" className="mx-auto">
          <Logo />
        </Link>
        <div className="grid gap-2">
          <p className="font-mono text-sm text-red tabular">404 · page not set</p>
          <h1 className="text-3xl font-semibold tracking-tight">This page didn’t make it to print.</h1>
          <p className="text-ink-soft">The link may be old or mistyped.</p>
        </div>
        <div className="flex justify-center gap-3">
          <Button asChild variant="primary">
            <Link to="/app">Open DocQuery</Link>
          </Button>
          <Button asChild>
            <Link to="/">Home</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
