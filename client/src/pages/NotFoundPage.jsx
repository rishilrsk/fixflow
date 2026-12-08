// NotFoundPage: shown for any URL that doesn't match a route (path="*").

import { Link } from 'react-router';
import { Logo } from '../components/Logo.jsx';

export default function NotFoundPage() {
  return (
    <main className="grid min-h-dvh place-items-center px-6">
      <div className="text-center">
        <Logo />
        <p className="mt-10 text-sm font-semibold text-brand-600">404</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">This page doesn't exist</h1>
        <p className="mt-2 text-sm text-ink-500">The link may be broken, or the page may have moved.</p>
        <Link
          to="/"
          className="mt-8 inline-block rounded-lg bg-ink-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-ink-700"
        >
          Back to FixFlow
        </Link>
      </div>
    </main>
  );
}
