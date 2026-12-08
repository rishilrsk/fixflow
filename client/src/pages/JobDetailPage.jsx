// JobDetailPage: everything about one job. /jobs/:id
// useParams() reads the ":id" part of the URL.

import { Link, useParams } from 'react-router';

import { useApi } from '../hooks/useApi.js';
import { StatusBadge } from '../components/jobs/StatusBadge.jsx';
import { StatusActions } from '../components/jobs/StatusActions.jsx';
import { StatusTimeline } from '../components/jobs/StatusTimeline.jsx';
import { TrackingLinkCard } from '../components/jobs/TrackingLinkCard.jsx';
import { AssigneeCard } from '../components/jobs/AssigneeCard.jsx';
import { BillingCard } from '../components/jobs/BillingCard.jsx';
import { PartsUsedCard } from '../components/jobs/PartsUsedCard.jsx';
import { PageError, PageLoading } from '../components/ui/PageStatus.jsx';
import { deviceName, formatDateTime } from '../utils/format.js';

export default function JobDetailPage() {
  const { id } = useParams();
  const { data, error, setData } = useApi(`/jobs/${id}`);

  if (error) return <PageError error={error} notFoundText="This job" />;
  if (!data) return <PageLoading />;
  const { job, nextStatuses, canChangeStatus, billing } = data;

  return (
    <div className="space-y-6">
      <div>
        <Link to="/jobs" className="text-sm font-medium text-ink-500 hover:text-ink-900">
          ← Jobs
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="font-mono text-2xl font-semibold tracking-tight">{job.jobNumber}</h1>
          <StatusBadge status={job.status} />
        </div>
        <p className="mt-1 text-sm text-ink-500">
          Received {formatDateTime(job.createdAt)} ·{' '}
          <Link to={`/jobs/${job._id}/slip`} className="font-semibold text-brand-700 hover:underline">
            Print slip
          </Link>
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="min-w-0 space-y-6 lg:col-span-2">
          {/* After a change the server sends back { job, nextStatuses, canChangeStatus, billing }; setData shows
              it at once, with no second request. key={job.status} gives the card a
              fresh start (empty note, no old error) whenever the status changes. */}
          <StatusActions
            key={job.status}
            job={job}
            nextStatuses={nextStatuses}
            canChangeStatus={canChangeStatus}
            billing={billing}
            onChanged={setData}
          />

          <section className="space-y-6 rounded-xl bg-white p-6 ring-1 ring-ink-200">
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wide text-ink-500">Device</h2>
              <p className="mt-1 text-lg font-semibold">{deviceName(job.device)}</p>
              <p className="text-sm capitalize text-ink-500">{job.device.type}</p>
              {job.device.serial && <p className="mt-1 font-mono text-sm text-ink-600">Serial: {job.device.serial}</p>}
            </div>
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wide text-ink-500">Problem</h2>
              {/* whitespace-pre-line keeps the line breaks the technician typed */}
              <p className="mt-1 whitespace-pre-line text-sm">{job.problem}</p>
            </div>
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wide text-ink-500">Accessories handed over</h2>
              {job.accessories.length > 0 ? (
                <ul className="mt-2 flex flex-wrap gap-2">
                  {job.accessories.map((item) => (
                    <li key={item} className="rounded-md bg-ink-100 px-2 py-1 text-xs font-medium text-ink-700">
                      {item}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1 text-sm text-ink-500">None</p>
              )}
            </div>
          </section>

          <PartsUsedCard job={job} canWork={canChangeStatus} onChanged={setData} />
        </div>

        <div className="min-w-0 space-y-6">
          <AssigneeCard job={job} onChanged={setData} />
          <BillingCard job={job} billing={billing} canWork={canChangeStatus} onChanged={setData} />

          <section className="rounded-xl bg-white p-6 ring-1 ring-ink-200">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-ink-500">Customer</h2>
            <p className="mt-1 font-semibold">{job.customer.name}</p>
            <a href={`tel:${job.customer.phone}`} className="text-sm text-ink-600 hover:underline">
              {job.customer.phone}
            </a>
            <Link
              to={`/customers/${job.customer._id}`}
              className="mt-4 block text-sm font-semibold text-brand-700 underline-offset-4 hover:underline"
            >
              View customer history →
            </Link>
          </section>

          <TrackingLinkCard job={job} />
          <StatusTimeline history={job.statusHistory} />
        </div>
      </div>
    </div>
  );
}
