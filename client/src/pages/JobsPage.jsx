// JobsPage: the shop's jobs in tabs (Active / Ready / Closed / Mine), newest
// first, 20 per page, plus a search box.
//
// The tab, page and search live in the URL (/jobs?view=ready&page=2, /jobs?q=priya),
// not in state, so Back/Forward, refresh and shared links all land on the same view.

import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';

import { useApi } from '../hooks/useApi.js';
import { JobList } from '../components/jobs/JobList.jsx';
import { PageError, PageLoading } from '../components/ui/PageStatus.jsx';
import { TABS } from '../utils/jobStatus.js';

const EMPTY_TAB_TEXT = {
  active: 'Nothing on the bench right now.',
  ready: 'No devices waiting for pickup.',
  closed: 'No delivered or cancelled jobs yet.',
  mine: 'No open jobs assigned to you.',
};

export default function JobsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedView = searchParams.get('view');
  const view = TABS.some((tab) => tab.view === requestedView) ? requestedView : 'active';
  const page = Math.max(1, Number.parseInt(searchParams.get('page'), 10) || 1);
  const q = (searchParams.get('q') ?? '').trim();
  // URLSearchParams encodes the search text safely ("&", spaces, "#"...).
  const query = new URLSearchParams(q ? { q, page: String(page) } : { view, page: String(page) });
  const { data, error, loading } = useApi(`/jobs?${query}`);

  // Changing page keeps the tab (or search); changing tab (a link below) starts at page 1.
  const goTo = (nextPage) => {
    const base = q ? { q } : { view };
    setSearchParams(nextPage === 1 ? base : { ...base, page: String(nextPage) });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Jobs</h1>
        </div>
        <NewJobLink />
      </div>

      {/* key: when the URL's search changes (Back button, a tab link), the box shows it */}
      <SearchBox key={q} initial={q} onSearch={(text) => setSearchParams(text ? { q: text } : { view })} />

      {q ? (
        <p className="text-sm text-ink-600">
          {data && !loading ? `${data.total} ${data.total === 1 ? 'job' : 'jobs'} matching ` : 'Searching for '}
          <strong>“{q}”</strong> in all jobs ·{' '}
          <Link to={`/jobs?view=${view}`} className="font-semibold text-brand-700 hover:underline">
            Clear
          </Link>
        </p>
      ) : (
      <nav className="flex gap-1 border-b border-ink-200" aria-label="Job status">
        {TABS.map((tab) => (
          <Link
            key={tab.view}
            to={`/jobs?view=${tab.view}`}
            aria-current={tab.view === view ? 'page' : undefined}
            className={`-mb-px border-b-2 px-4 py-2.5 text-sm font-semibold ${
              tab.view === view ? 'border-brand-500 text-ink-900' : 'border-transparent text-ink-500 hover:text-ink-900'
            }`}
          >
            {tab.label}
            {tab.view === view && data && !loading && <span className="ml-1.5 font-normal text-ink-500">{data.total}</span>}
          </Link>
        ))}
      </nav>
      )}

      {error ? (
        <PageError error={error} />
      ) : !data ? (
        <PageLoading />
      ) : data.total === 0 ? (
        <p className="rounded-xl bg-white px-6 py-14 text-center text-sm text-ink-500 ring-1 ring-ink-200">
          {q ? 'No jobs match. Try part of a name, a phone number, a job number or a brand.' : EMPTY_TAB_TEXT[view]}
        </p>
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

// The search box. It keeps what's typed in its own state and only changes the
// URL (and so loads results) when the form is submitted: no request per keystroke.
function SearchBox({ initial, onSearch }) {
  const [text, setText] = useState(initial);
  return (
    <form
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        onSearch(text.trim());
      }}
      className="flex gap-2"
    >
      <label htmlFor="job-search" className="sr-only">
        Search jobs
      </label>
      <input
        id="job-search"
        type="search"
        value={text}
        maxLength={50}
        onChange={(event) => setText(event.target.value)}
        placeholder="Job number, customer name or phone, device…"
        className="block w-full rounded-lg bg-white px-3.5 py-2.5 text-sm ring-1 ring-inset ring-ink-300 placeholder:text-ink-500 focus:outline-none focus:ring-2 focus:ring-brand-500"
      />
      <button
        type="submit"
        className="shrink-0 rounded-lg bg-ink-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-ink-700"
      >
        Search
      </button>
    </form>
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
