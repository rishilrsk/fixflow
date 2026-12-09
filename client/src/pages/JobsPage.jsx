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
import { Button } from '../components/ui/Button.jsx';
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
  const { data, error, loading } = useApi(`/jobs?${query}`, { liveRefresh: (event) => event.type === 'job' });

  // Changing page keeps the tab (or search); changing tab (a link below) starts at page 1.
  const goTo = (nextPage) => {
    const base = q ? { q } : { view };
    setSearchParams(nextPage === 1 ? base : { ...base, page: String(nextPage) });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold">Jobs</h1>
          <p className="mt-1 text-ink-600">Every device your shop has taken in.</p>
        </div>
        <NewJobLink />
      </div>

      {/* key: when the URL's search changes (Back button, a tab link), the box shows it */}
      <SearchBox key={q} initial={q} onSearch={(text) => setSearchParams(text ? { q: text } : { view })} />

      {q ? (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-ink-200 pb-3">
          <p className="text-ink-700">
            {data && !loading ? `${data.total} ${data.total === 1 ? 'job matches' : 'jobs match'} ` : 'Searching all jobs for '}
            <strong className="text-ink-900">“{q}”</strong>
          </p>
          <Link
            to={`/jobs?view=${view}`}
            className="text-sm font-bold text-brand-700 underline decoration-2 underline-offset-4 hover:text-brand-600"
          >
            Clear search
          </Link>
        </div>
      ) : (
      <nav className="flex gap-1 border-b border-ink-200" aria-label="Job status">
        {TABS.map((tab) => (
          <Link
            key={tab.view}
            to={`/jobs?view=${tab.view}`}
            aria-current={tab.view === view ? 'page' : undefined}
            className={`-mb-px flex items-center gap-1.5 border-b-4 px-3 py-2.5 font-bold transition-colors sm:px-4 ${
              tab.view === view ? 'border-tag-400 text-ink-900' : 'border-transparent text-ink-500 hover:border-ink-200 hover:text-ink-900'
            }`}
          >
            {tab.label}
            {tab.view === view && data && !loading && (
              <span className="rounded bg-ink-900 px-1.5 text-xs leading-5 text-white">{data.total}</span>
            )}
          </Link>
        ))}
      </nav>
      )}

      {error ? (
        <PageError error={error} />
      ) : !data ? (
        <PageLoading />
      ) : data.total === 0 ? (
        <div className="panel px-6 py-14 text-center">
          <p className="font-bold">{q ? 'No jobs match that search' : EMPTY_TAB_TEXT[view]}</p>
          {q && (
            <p className="mt-1 text-sm text-ink-600">
              Try fewer letters: part of a name, a few digits of the phone, a job number like 1042, or a brand.
            </p>
          )}
        </div>
      ) : (
        <>
          <div className={`panel overflow-hidden transition-opacity ${loading ? 'opacity-60' : ''}`}>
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
            <span className="text-sm text-ink-600">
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
        Search jobs by job number, customer name or phone, or device
      </label>
      <input
        id="job-search"
        type="search"
        value={text}
        maxLength={50}
        onChange={(event) => setText(event.target.value)}
        placeholder="e.g. Priya, 1042 or iPhone"
        className="field"
      />
      <Button type="submit" className="shrink-0 px-5">
        Search
      </Button>
    </form>
  );
}

export function NewJobLink() {
  return (
    <Link
      to="/jobs/new"
      className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-md bg-tag-400 px-4 text-sm font-bold text-ink-900 shadow-[inset_0_-2px_0_var(--color-tag-600)] transition-colors hover:bg-tag-300 active:translate-y-px"
    >
      <span aria-hidden="true" className="text-lg leading-none">+</span> New job
    </Link>
  );
}

export function EmptyJobs() {
  return (
    <div className="panel px-6 py-14 text-center">
      <p className="font-display text-2xl font-semibold">No jobs yet</p>
      <p className="mx-auto mt-1 max-w-sm text-sm text-ink-600">
        When a customer hands over a device, log it here. You'll get a job number and a link to send them.
      </p>
      <div className="mt-5">
        <NewJobLink />
      </div>
    </div>
  );
}

function PageButton(props) {
  return (
    <button
      type="button"
      className="min-h-11 rounded-md bg-white px-4 text-sm font-bold text-ink-900 ring-1 ring-inset ring-ink-300 hover:ring-ink-500 disabled:cursor-not-allowed disabled:opacity-40"
      {...props}
    />
  );
}
