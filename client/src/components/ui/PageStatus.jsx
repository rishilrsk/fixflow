// PageStatus: what a page shows while its data loads, or when loading failed.

import { Link } from 'react-router';
import { Spinner } from './Spinner.jsx';

export function PageLoading() {
  return (
    <div className="flex items-center justify-center gap-3 py-24 text-ink-500" role="status">
      <Spinner />
      <span className="text-sm">Loading…</span>
    </div>
  );
}

// 404 and 400 (a mistyped id) both mean "this link points at nothing".
export function PageError({ error, notFoundText = 'This page' }) {
  const missing = error.status === 404 || error.status === 400;
  return (
    <div className="py-24 text-center">
      <h1 className="text-lg font-semibold">{missing ? `${notFoundText} doesn't exist` : 'Something went wrong'}</h1>
      <p className="mt-1 text-sm text-ink-500">
        {missing ? 'It may have been typed wrong, or it belongs to another shop.' : error.message}
      </p>
      <Link to="/jobs" className="mt-6 inline-block text-sm font-semibold underline-offset-4 hover:underline">
        Back to jobs
      </Link>
    </div>
  );
}
