// DashboardPage: the home screen after logging in.
// Shows the latest jobs (first page of /api/jobs) and the shop card.

import { Link } from 'react-router';

import { useAuth } from '../hooks/useAuth.js';
import { useApi } from '../hooks/useApi.js';
import { JobList } from '../components/jobs/JobList.jsx';
import { PageLoading } from '../components/ui/PageStatus.jsx';
import { Alert } from '../components/ui/Alert.jsx';
import { EmptyJobs, NewJobLink } from './JobsPage.jsx';

const RECENT_COUNT = 5;

function greeting(date = new Date()) {
  const hour = date.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function DashboardPage() {
  const { user, shop } = useAuth();
  const firstName = user?.name.split(' ')[0];
  const { data, error } = useApi('/jobs');

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-ink-500">{shop?.name}</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
            {greeting()}, {firstName}
          </h1>
        </div>
        <NewJobLink />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* min-w-0: a grid column won't shrink below its content by default, and the
            one-line (truncated) job rows would push it wider than a phone screen. */}
        <section className="min-w-0 lg:col-span-2">
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="font-semibold">Recent jobs</h2>
            {data?.total > 0 && (
              <Link to="/jobs" className="text-sm font-semibold text-brand-700 underline-offset-4 hover:underline">
                All {data.total} jobs →
              </Link>
            )}
          </div>
          {error ? (
            <Alert>{error.message}</Alert>
          ) : !data ? (
            <PageLoading />
          ) : data.total === 0 ? (
            <EmptyJobs />
          ) : (
            <div className="overflow-hidden rounded-xl bg-white ring-1 ring-ink-200">
              <JobList jobs={data.jobs.slice(0, RECENT_COUNT)} />
            </div>
          )}
        </section>

        {/* Shop card */}
        <section className="h-fit rounded-xl bg-ink-900 p-6 text-white sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-widest text-brand-400">Shop</p>
          <h2 className="mt-2 text-lg font-semibold">{shop?.name}</h2>
          <dl className="mt-6 space-y-4 text-sm">
            <div>
              <dt className="text-ink-300">Phone</dt>
              <dd className="mt-0.5">{shop?.phone || 'Not added yet'}</dd>
            </div>
            <div>
              <dt className="text-ink-300">{user?.role === 'owner' ? 'Owner' : 'Technician'}</dt>
              <dd className="mt-0.5">{user?.name}</dd>
            </div>
            <div>
              <dt className="text-ink-300">Login email</dt>
              <dd className="mt-0.5 break-all">{user?.email}</dd>
            </div>
            <div>
              <Link to="/change-password" className="font-semibold text-brand-400 underline-offset-4 hover:underline">
                Change password
              </Link>
            </div>
          </dl>
        </section>
      </div>
    </div>
  );
}
