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
import { HangingTag } from '../components/HangingTag.jsx';
import { CUSTOMER_STEP, CUSTOMER_TEXT, PROGRESS_INDEX, PROGRESS_STEPS } from '../utils/jobStatus.js';
import { formatDateTime, formatRupees } from '../utils/format.js';
import { decideEstimateRequest } from '../api/jobs.js';
import { toApiError } from '../api/client.js';
import { Button } from '../components/ui/Button.jsx';
import { Alert } from '../components/ui/Alert.jsx';
import { LiveProvider } from '../context/LiveProvider.jsx';

// Phase 7: the page updates by itself when the shop changes this repair. The
// tracking link earns a live ticket for this one job only (D-177).
export default function TrackingPage() {
  const { token } = useParams();
  return (
    <LiveProvider ticketPath={`/track/${token}/live-ticket`}>
      <TrackingView token={token} />
    </LiveProvider>
  );
}

function TrackingView({ token }) {
  // Only this job's events reach this page, so any event means "reload".
  const { data, error, setData } = useApi(`/track/${token}`, { liveRefresh: () => true });

  return (
    <div className="min-h-dvh bg-ink-50">
      {data && <TagHeader job={data} />}
      <main className="mx-auto max-w-lg px-4 py-8 sm:py-10">
        {error ? (
          <Problem error={error} />
        ) : !data ? (
          <PageLoading />
        ) : (
          <TrackedJob job={data} token={token} onChanged={setData} />
        )}
        <p className="mt-12 flex items-center justify-center gap-2 text-xs text-ink-500">
          Repair tracking by <Logo className="scale-90" />
        </p>
      </main>
    </div>
  );
}

// The top of the page: the shop's pegboard with the customer's own repair tag
// hanging on it: the same job number as on the paper slip they were handed.
function TagHeader({ job }) {
  const device = `${job.device.brand} ${job.device.model}`;
  return (
    <header className="pegboard overflow-hidden text-white">
      <div className="mx-auto flex max-w-lg items-start gap-5 px-4 pt-5 pb-7 sm:gap-8">
        <HangingTag
          number={job.jobNumber}
          title={device}
          badge={CUSTOMER_STEP[job.status]}
          className="mt-1"
        />
        <div className="min-w-0 pt-3">
          <p className="truncate text-sm font-bold text-tag-300">{job.shop.name}</p>
          <h1 className="mt-1 text-3xl font-bold leading-tight sm:text-4xl">Your {device}</h1>
          <p className="mt-2 text-sm text-ink-200">
            Job <strong className="text-white">{job.jobNumber}</strong>, the number on your slip. This page updates as
            the repair moves along.
          </p>
        </div>
      </div>
    </header>
  );
}

// How the "right now" box looks at each stage. Ready is the moment the customer
// is waiting for, so it's green; a question for them is tag-yellow.
const MOOD = {
  READY_FOR_PICKUP: { box: 'border-emerald-300 bg-emerald-50', heading: 'Ready to collect', headingClass: 'text-emerald-800' },
  RETURN_UNREPAIRED: { box: 'border-emerald-300 bg-emerald-50', heading: 'Ready to collect', headingClass: 'text-emerald-800' },
  AWAITING_APPROVAL: { box: 'border-tag-400 bg-tag-100', heading: 'Waiting for your answer', headingClass: 'text-ink-900' },
  CANCELLED: { box: 'border-ink-300 bg-ink-100', heading: 'Cancelled', headingClass: 'text-ink-600' },
};
const NORMAL_MOOD = { box: 'border-ink-200 bg-white', heading: 'Right now', headingClass: 'text-ink-500' };

function TrackedJob({ job, token, onChanged }) {
  const step = PROGRESS_INDEX[job.status]; // undefined when cancelled
  const mood = MOOD[job.status] ?? NORMAL_MOOD;

  return (
    <div className="space-y-6">
      {/* The answer to "where is my device?", in one plain sentence, big. */}
      <section className={`overflow-hidden rounded-lg border ${mood.box}`} aria-live="polite">
        <div className="p-5 sm:p-6">
          <p className={`flex items-center gap-2 text-sm font-bold ${mood.headingClass}`}>
            {mood.heading === 'Ready to collect' && <span className="size-2.5 rounded-full bg-emerald-600" aria-hidden="true" />}
            {mood.heading}
          </p>
          <p className="mt-1 font-display text-3xl font-semibold leading-tight">
            {/* Jobs from before online estimates (Phase 6b) have no quote to show. */}
            {job.status === 'AWAITING_APPROVAL' && !job.estimate
              ? 'The shop will call you with the repair details and cost.'
              : CUSTOMER_TEXT[job.status]}
          </p>
        </div>

        {step !== undefined && (
          <ol className="grid grid-cols-5 border-t border-ink-900/10 bg-white/60 px-3 py-4 sm:px-5" aria-label="Repair progress">
            {PROGRESS_STEPS.map((label, index) => (
              <li key={label} aria-current={index === step ? 'step' : undefined} className="relative flex flex-col items-center text-center">
                {/* the line joining this step to the previous one */}
                {index > 0 && (
                  <span
                    aria-hidden="true"
                    className={`absolute top-2.5 right-1/2 h-0.5 w-full ${index <= step ? 'bg-brand-600' : 'bg-ink-200'}`}
                  />
                )}
                <span
                  aria-hidden="true"
                  className={`relative grid size-5 place-items-center rounded-full ${
                    index === step
                      ? 'bg-tag-400 ring-4 ring-tag-100'
                      : index < step
                        ? 'bg-brand-600'
                        : 'bg-white ring-2 ring-inset ring-ink-200'
                  }`}
                />
                <span className={`mt-2 block text-xs ${index === step ? 'font-bold text-ink-900' : index < step ? 'text-ink-700' : 'text-ink-500'}`}>
                  {label}
                </span>
              </li>
            ))}
          </ol>
        )}
      </section>

      {job.estimate && <EstimateCard job={job} token={token} onChanged={onChanged} />}

      <section className="panel p-5 sm:p-6">
        <h2 className="section-title">What has happened so far</h2>
        <ol className="mt-3 divide-y divide-ink-100">
          {job.timeline.toReversed().map((entry, index) => (
            <li key={job.timeline.length - index} className="flex justify-between gap-4 py-2.5 text-sm">
              <span className={index === 0 ? 'font-bold' : 'text-ink-700'}>{CUSTOMER_STEP[entry.status] ?? entry.status}</span>
              <span className="shrink-0 text-ink-500">{formatDateTime(entry.at)}</span>
            </li>
          ))}
        </ol>
      </section>

      {job.shop.phone && (
        <a
          href={`tel:${job.shop.phone.replace(/[^\d+]/g, '')}`}
          className="flex min-h-14 flex-col items-center justify-center rounded-md bg-brand-600 px-6 py-3 text-center text-white shadow-[inset_0_-2px_0_rgb(0_0_0/0.2)] hover:bg-brand-700"
        >
          <span className="font-bold">Call {job.shop.name}</span>
          <span className="text-sm text-brand-100">{job.shop.phone}</span>
        </a>
      )}
    </div>
  );
}

function EstimateCard({ job, token, onChanged }) {
  const [pending, setPending] = useState(null);
  const [error, setError] = useState('');
  const waiting = job.status === 'AWAITING_APPROVAL';
  // No balance and not waiting: the price was never approved (declined, or the job was cancelled).
  const notApproved = !waiting && job.balanceDue === null;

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
    // While it waits for an answer, it's the most important thing on the page: a thick yellow edge.
    <section className={`panel p-5 sm:p-6 ${waiting ? 'border-2 border-tag-400 shadow-[0_0_0_4px_var(--color-tag-100)]' : ''}`}>
      <h2 className="section-title">
        {waiting ? 'Do you want this repair?' : notApproved ? 'The price you were quoted' : 'Repair price'}
      </h2>
      <p className="mt-2 font-display text-5xl font-bold">{formatRupees(job.estimate.amount)}</p>
      {job.estimate.details && <p className="mt-1 text-ink-700">{job.estimate.details}</p>}

      {waiting && (
        <>
          {error && (
            <div className="mt-4">
              <Alert>{error}</Alert>
            </div>
          )}
          <div className="mt-5 grid grid-cols-2 gap-2">
            <Button loading={pending === 'approve'} disabled={pending !== null} onClick={() => answer('approve')} className="text-base">
              Yes, repair it
            </Button>
            <Button variant="outline" loading={pending === 'decline'} disabled={pending !== null} onClick={() => answer('decline')} className="text-base">
              No, thanks
            </Button>
          </div>
          <p className="mt-2 text-xs text-ink-500">You'll be asked to confirm. The shop sees your answer straight away.</p>
        </>
      )}

      {notApproved && (
        <p className="mt-4 border-t border-ink-100 pt-4 text-ink-700">
          {job.status === 'CANCELLED'
            ? 'This repair was cancelled, so there is nothing to pay.'
            : 'You chose not to go ahead, so there is nothing to pay for the repair.'}
        </p>
      )}
      {job.balanceDue > 0 && (
        <div className="mt-4 flex items-baseline justify-between gap-3 border-t border-ink-100 pt-4">
          <span className="text-ink-700">To pay when you collect it</span>
          <strong className="font-display text-2xl">{formatRupees(job.balanceDue)}</strong>
        </div>
      )}
      {job.balanceDue === 0 && (
        <Alert tone="success" className="mt-4">
          Fully paid. Thank you!
        </Alert>
      )}
    </section>
  );
}

function Problem({ error }) {
  const notFound = error.status === 404;
  return (
    <div className="panel px-6 py-12 text-center">
      <h1 className="text-3xl font-bold">{notFound ? "This tracking link isn't valid" : "Couldn't load your repair"}</h1>
      <p className="mt-2 text-ink-600">
        {notFound ? 'Check that the whole link was copied, or contact the repair shop.' : error.message}
      </p>
    </div>
  );
}
