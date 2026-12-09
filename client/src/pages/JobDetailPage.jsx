// JobDetailPage: everything about one job. /jobs/:id
// useParams() reads the ":id" part of the URL.

import { Link, useParams } from 'react-router';

import { useApi } from '../hooks/useApi.js';
import { StatusBadge } from '../components/jobs/StatusBadge.jsx';
import { JobTag } from '../components/jobs/JobTag.jsx';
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
  const { data, error, setData } = useApi(`/jobs/${id}`, {
    liveRefresh: (event) => event.type === 'job' && event.jobId === id, // someone else changed THIS job
  });

  if (error) return <PageError error={error} notFoundText="This job" />;
  if (!data) return <PageLoading />;
  const { job, nextStatuses, canChangeStatus, billing } = data;

  return (
    <div className="space-y-6">
      <div>
        <Link to="/jobs" className="text-sm font-semibold text-brand-700 hover:underline">
          ← Jobs
        </Link>
        {/* The job number is the tag; the heading is the device, the thing on the bench. */}
        <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <JobTag number={job.jobNumber} size="lg" />
            <div>
              <h1 className="text-3xl font-bold leading-tight">{deviceName(job.device)}</h1>
              <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-600">
                <StatusBadge status={job.status} />
                <span>Received {formatDateTime(job.createdAt)}</span>
              </p>
            </div>
          </div>
          <Link
            to={`/jobs/${job._id}/slip`}
            className="inline-flex min-h-11 items-center rounded-md bg-white px-4 text-sm font-bold text-ink-900 ring-1 ring-inset ring-ink-300 hover:ring-ink-500"
          >
            Print slip
          </Link>
        </div>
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

          <section className="panel p-5 sm:p-6">
            <h2 className="section-title">What the customer brought in</h2>
            <dl className="mt-4 grid gap-x-6 gap-y-4 sm:grid-cols-[10rem_1fr]">
              <dt className="text-sm text-ink-500">Device</dt>
              <dd className="font-bold">
                {deviceName(job.device)} <span className="font-normal capitalize text-ink-600">({job.device.type})</span>
              </dd>
              {job.device.serial && (
                <>
                  <dt className="text-sm text-ink-500">Serial / IMEI</dt>
                  <dd className="tracking-wide">{job.device.serial}</dd>
                </>
              )}
              <dt className="text-sm text-ink-500">Problem</dt>
              {/* whitespace-pre-line keeps the line breaks the technician typed */}
              <dd className="whitespace-pre-line">{job.problem}</dd>
              <dt className="text-sm text-ink-500">Accessories</dt>
              <dd>
                {job.accessories.length > 0 ? (
                  <ul className="flex flex-wrap gap-2">
                    {job.accessories.map((item) => (
                      <li key={item} className="rounded bg-ink-100 px-2 py-0.5 text-sm font-semibold text-ink-700">
                        {item}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <span className="text-ink-500">None</span>
                )}
              </dd>
            </dl>
          </section>

          <PartsUsedCard job={job} canWork={canChangeStatus} onChanged={setData} />
        </div>

        <div className="min-w-0 space-y-6">
          <AssigneeCard job={job} onChanged={setData} />
          <BillingCard job={job} billing={billing} canWork={canChangeStatus} onChanged={setData} />

          <section className="panel p-5 sm:p-6">
            <h2 className="section-title">Customer</h2>
            <p className="mt-1 font-bold">{job.customer.name}</p>
            <a href={`tel:${job.customer.phone}`} className="text-ink-700 underline-offset-4 hover:underline">
              {job.customer.phone}
            </a>
            <Link
              to={`/customers/${job.customer._id}`}
              className="mt-4 block text-sm font-bold text-brand-700 underline decoration-2 underline-offset-4 hover:text-brand-600"
            >
              See all their repairs
            </Link>
          </section>

          <TrackingLinkCard job={job} />
          <StatusTimeline history={job.statusHistory} />
        </div>
      </div>
    </div>
  );
}
