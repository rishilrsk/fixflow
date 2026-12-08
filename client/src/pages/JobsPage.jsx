// JobsPage: every job of the shop, newest first, 20 per page.
//
// The page number lives in the URL (/jobs?page=2), not in state, so Back/Forward,
// refresh and shared links all land on the same page.

import { Link, useSearchParams } from 'react-router';

import { useApi } from '../hooks/useApi.js';
import { JobList } from '../components/jobs/JobList.jsx';
import { PageError, PageLoading } from '../components/ui/PageStatus.jsx';

export default function JobsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const page = Math.max(1, Number.parseInt(searchParams.get('page'), 10) || 1);
  const { data, error, loading } = useApi(`/jobs?page=${page}`);

  const goTo = (nextPage) => setSearchParams(nextPage === 1 ? {} : { page: String(nextPage) });

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Jobs</h1>
          {data && <p className="mt-1 text-sm text-ink-500">{data.total} in total</p>}
        </div>
        <NewJobLink />
      </div>

      {error ? (
        <PageError error={error} />
      ) : !data ? (
        <PageLoading />
      ) : data.total === 0 ? (
        <EmptyJobs />
      ) : (
        <>
          <div className={`overflow-hidden rounded-xl bg-white ring-1 ring-ink-200 ${loading ? 'opacity-60' : ''}`}>
            {data.jobs.length > 0 ? (
              <JobList jobs={data.jobs} />
            ) : (
              <p className="px-6 py-10 text-center text-sm text-ink-500">No jobs on this page.</p>
            )}
          </div>

          <nav className="flex items-center justify-between" aria-label="Pagination">
            <PageButton onClick={() => goTo(page - 1)} disabled={page <= 1 || loading}>
              ← Previous
            </PageButton>
            <span className="text-sm text-ink-500">
              Page {page} of {data.totalPages}
            </span>
            <PageButton onClick={() => goTo(page + 1)} disabled={page >= data.totalPages || loading}>
              Next →
            </PageButton>
          </nav>
        </>
      )}
    </div>
  );
}

export function NewJobLink() {
  return (
    <Link
      to="/jobs/new"
      className="inline-flex items-center rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-semibold text-ink-900 hover:bg-brand-400"
    >
      + New job
    </Link>
  );
}

export function EmptyJobs() {
  return (
    <div className="rounded-xl bg-white px-6 py-14 text-center ring-1 ring-ink-200">
      <p className="font-semibold">No jobs yet</p>
      <p className="mt-1 text-sm text-ink-500">Log the first device a customer hands over.</p>
    </div>
  );
}

function PageButton(props) {
  return (
    <button
      type="button"
      className="rounded-lg px-3 py-2 text-sm font-semibold text-ink-700 ring-1 ring-inset ring-ink-300 hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
      {...props}
    />
  );
}
