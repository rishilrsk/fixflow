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
  const { data, error } = useApi('/jobs', { liveRefresh: (event) => event.type === 'job' });

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold">
            {greeting()}, {firstName}
          </h1>
          <p className="mt-1 text-ink-600">Here are the latest repairs at {shop?.name}.</p>
        </div>
        <NewJobLink />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* min-w-0: a grid column won't shrink below its content by default, and the
            one-line (truncated) job rows would push it wider than a phone screen. */}
        <section className="min-w-0 lg:col-span-2">
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="section-title">Recent jobs</h2>
            {data?.total > 0 && (
              <Link
                to="/jobs"
                className="text-sm font-bold text-brand-700 underline decoration-2 underline-offset-4 hover:text-brand-600"
              >
                See all {data.total} jobs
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
            <div className="panel overflow-hidden">
              <JobList jobs={data.jobs.slice(0, RECENT_COUNT)} />
            </div>
          )}
        </section>

        {/* Shop card */}
        <section className="h-fit">
          <h2 className="section-title mb-3">Your shop</h2>
          <div className="panel overflow-hidden">
            <div className="pegboard px-5 py-4 text-white">
              <p className="font-display text-2xl font-bold leading-tight">{shop?.name}</p>
              <p className="mt-0.5 text-sm text-ink-200">{shop?.phone || 'No phone number added'}</p>
            </div>
            <dl className="space-y-4 p-5 text-sm">
              <div>
                <dt className="text-ink-500">You are the</dt>
                <dd className="font-bold">{user?.role === 'owner' ? 'Owner' : 'Technician'}</dd>
              </div>
              <div>
                <dt className="text-ink-500">You log in with</dt>
                <dd className="break-all font-bold">{user?.email}</dd>
              </div>
            </dl>
            <div className="border-t border-ink-100 px-5 py-4">
              <Link
                to="/change-password"
                className="text-sm font-bold text-brand-700 underline decoration-2 underline-offset-4 hover:text-brand-600"
              >
                Password and devices
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
