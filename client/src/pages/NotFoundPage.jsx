// NotFoundPage: shown for any URL that doesn't match a route (path="*").

import { Link } from 'react-router';
import { Logo } from '../components/Logo.jsx';
import { JobTag } from '../components/jobs/JobTag.jsx';

export default function NotFoundPage() {
  return (
    <main className="grid min-h-dvh place-items-center px-6">
      <div className="text-center">
        <Logo />
        {/* A repair tag with no device attached: the page equivalent of a lost tag. */}
        <JobTag number="404" size="lg" className="mt-12" />
        <h1 className="mt-5 text-4xl font-bold">This page doesn't exist</h1>
        <p className="mt-2 text-ink-600">The link may be typed wrong, or the page may have moved.</p>
        <Link
          to="/"
          className="mt-8 inline-flex min-h-11 items-center rounded-md bg-brand-600 px-5 text-sm font-bold text-white hover:bg-brand-700"
        >
          Go to your dashboard
        </Link>
      </div>
    </main>
  );
}
