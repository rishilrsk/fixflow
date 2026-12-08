// TrackingPage: what the CUSTOMER sees when they open their link. /track/:token
//
// Public: no login, no AppLayout, no AuthProvider calls. It shows only what the
// API's allow-list returns (job number, device, statuses + dates, the estimate,
// the balance due, shop contact). The one action: approve or decline the estimate.

import { useState } from 'react';
import { useParams } from 'react-router';

import { useApi } from '../hooks/useApi.js';
import { Logo } from '../components/Logo.jsx';
import { PageLoading } from '../components/ui/PageStatus.jsx';
import { StatusBadge } from '../components/jobs/StatusBadge.jsx';
import { CUSTOMER_TEXT, PROGRESS_INDEX, PROGRESS_STEPS, statusLabel } from '../utils/jobStatus.js';
import { formatDateTime, formatRupees } from '../utils/format.js';
import { decideEstimateRequest } from '../api/jobs.js';
import { toApiError } from '../api/client.js';
import { Button } from '../components/ui/Button.jsx';
import { Alert } from '../components/ui/Alert.jsx';

export default function TrackingPage() {
  const { token } = useParams();
  const { data, error, setData } = useApi(`/track/${token}`);

  return (
    <div className="min-h-dvh bg-ink-50">
      <main className="mx-auto max-w-lg px-4 py-8 sm:py-12">
        {error ? (
          <Problem error={error} />
        ) : !data ? (
          <PageLoading />
        ) : (
          <TrackedJob job={data} token={token} onChanged={setData} />
        )}
        <p className="mt-10 flex items-center justify-center gap-2 text-xs text-ink-500">
          Repair tracking by <Logo />
        </p>
      </main>
    </div>
  );
}

function TrackedJob({ job, token, onChanged }) {
  const step = PROGRESS_INDEX[job.status]; // undefined when cancelled

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-semibold text-brand-700">{job.shop.name}</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">
          {job.device.brand} {job.device.model}
        </h1>
        <p className="mt-1 font-mono text-sm text-ink-500">Job {job.jobNumber}</p>
      </header>

      <section className="rounded-xl bg-white p-6 ring-1 ring-ink-200" aria-live="polite">
        <StatusBadge status={job.status} />
        <p className="mt-3 text-lg font-medium">
          {/* Jobs from before online estimates (Phase 6b) have no quote to show. */}
          {job.status === 'AWAITING_APPROVAL' && !job.estimate
            ? 'The shop will call you with the repair details and cost.'
            : CUSTOMER_TEXT[job.status]}
        </p>

        {step !== undefined && (
          <ol className="mt-6 grid grid-cols-5 gap-1.5" aria-label="Repair progress">
            {PROGRESS_STEPS.map((label, index) => (
              <li key={label} aria-current={index === step ? 'step' : undefined}>
                <span className={`block h-1.5 rounded-full ${index <= step ? 'bg-brand-500' : 'bg-ink-200'}`} />
                <span className={`mt-1.5 block text-[11px] ${index <= step ? 'font-semibold text-ink-900' : 'text-ink-500'}`}>
                  {label}
                </span>
              </li>
            ))}
          </ol>
        )}
      </section>

      {job.estimate && <EstimateCard job={job} token={token} onChanged={onChanged} />}

      <section className="rounded-xl bg-white p-6 ring-1 ring-ink-200">
        <h2 className="font-semibold">History</h2>
        <ol className="mt-3 space-y-2.5">
          {job.timeline.toReversed().map((entry, index) => (
            <li key={job.timeline.length - index} className="flex justify-between gap-4 text-sm">
              <span className={index === 0 ? 'font-medium' : 'text-ink-600'}>{statusLabel(entry.status)}</span>
              <span className="shrink-0 text-ink-500">{formatDateTime(entry.at)}</span>
            </li>
          ))}
        </ol>
      </section>

      {job.shop.phone && (
        <a
          href={`tel:${job.shop.phone.replace(/[^\d+]/g, '')}`}
          className="block rounded-xl bg-ink-900 px-6 py-4 text-center text-sm font-semibold text-white hover:bg-ink-700"
        >
          Call {job.shop.name} · {job.shop.phone}
        </a>
      )}
    </div>
  );
}

function EstimateCard({ job, token, onChanged }) {
  const [pending, setPending] = useState(null);
  const [error, setError] = useState('');
  const waiting = job.status === 'AWAITING_APPROVAL';

  async function answer(decision) {
    const question =
      decision === 'approve'
        ? `Approve the repair for ${formatRupees(job.estimate.amount)}?`
        : 'Decline the repair? The shop will return your device unrepaired.';
    if (!window.confirm(question)) return;
    setPending(decision);
    setError('');
    try {
      onChanged(await decideEstimateRequest(token, decision)); // the page shows the new status
    } catch (err) {
      const apiError = toApiError(err);
      // 409: already answered (another tap, another phone, or the shop on the phone).
      setError(apiError.status === 409 ? 'This estimate was already answered. Refresh the page to see the latest status.' : apiError.message);
    } finally {
      setPending(null);
    }
  }

  return (
    <section className={`rounded-xl bg-white p-6 ring-1 ${waiting ? 'ring-2 ring-brand-500' : 'ring-ink-200'}`}>
      <h2 className="font-semibold">Repair estimate</h2>
      <p className="mt-2 text-3xl font-semibold">{formatRupees(job.estimate.amount)}</p>
      {job.estimate.details && <p className="mt-1 text-sm text-ink-600">{job.estimate.details}</p>}

      {waiting && (
        <>
          {error && (
            <div className="mt-4">
              <Alert>{error}</Alert>
            </div>
          )}
          <div className="mt-5 grid grid-cols-2 gap-2">
            <Button variant="accent" loading={pending === 'approve'} disabled={pending !== null} onClick={() => answer('approve')}>
              Approve
            </Button>
            <Button variant="outline" loading={pending === 'decline'} disabled={pending !== null} onClick={() => answer('decline')}>
              Decline
            </Button>
          </div>
        </>
      )}

      {job.balanceDue > 0 && (
        <p className="mt-4 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900">
          To pay at pickup: <strong>{formatRupees(job.balanceDue)}</strong>
        </p>
      )}
      {job.balanceDue === 0 && <p className="mt-4 text-sm font-medium text-emerald-700">Fully paid. Thank you!</p>}
    </section>
  );
}

function Problem({ error }) {
  const notFound = error.status === 404;
  return (
    <div className="rounded-xl bg-white px-6 py-12 text-center ring-1 ring-ink-200">
      <h1 className="text-lg font-semibold">{notFound ? "This tracking link isn't valid" : "Couldn't load your repair"}</h1>
      <p className="mt-2 text-sm text-ink-500">
        {notFound ? 'Check that the whole link was copied, or contact the repair shop.' : error.message}
      </p>
    </div>
  );
}
