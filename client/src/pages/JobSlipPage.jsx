// JobSlipPage: a printable slip for one job. /jobs/:id/slip
//
// Printed at intake and handed to the customer: shop details, job number, device,
// problem, accessories, and a QR code that opens their tracking page. The bottom
// strip is a tear-off tag the shop tapes to the device.
//
// It sits OUTSIDE AppLayout (no menu bar) so the printout is only the slip. The
// paper size (A5 = half an A4 sheet) is set by `@page slip` in index.css.

import { Link, useParams } from 'react-router';
import { QRCodeSVG } from 'qrcode.react';

import { useApi } from '../hooks/useApi.js';
import { useAuth } from '../hooks/useAuth.js';
import { PageError, PageLoading } from '../components/ui/PageStatus.jsx';
import { deviceName, formatDate } from '../utils/format.js';

export default function JobSlipPage() {
  const { id } = useParams();
  const { shop } = useAuth();
  const { data, error } = useApi(`/jobs/${id}`);

  if (error) return <PageError error={error} notFoundText="This job" />;
  if (!data) return <PageLoading />;
  const { job } = data;
  // Same link as the "Customer tracking link" card. Jobs from before Phase 5 have no token.
  const trackingUrl = job.trackingToken ? `${window.location.origin}/track/${job.trackingToken}` : null;

  return (
    <div className="mx-auto max-w-xl p-4 print:max-w-none print:p-0">
      {/* Screen-only controls: print: hidden removes them from the paper. */}
      <div className="mb-4 flex items-center justify-between print:hidden">
        <Link to={`/jobs/${job._id}`} className="text-sm font-medium text-ink-500 hover:text-ink-900">
          ← Back to job
        </Link>
        <button
          type="button"
          onClick={() => window.print()}
          className="rounded-lg bg-ink-900 px-4 py-2 text-sm font-semibold text-white hover:bg-ink-700"
        >
          Print slip
        </button>
      </div>

      <article className="job-slip space-y-4 bg-white p-6 text-sm text-black ring-1 ring-ink-200 print:p-0 print:ring-0">
        <header className="flex items-start justify-between gap-4 border-b border-black pb-3">
          <div>
            <p className="text-lg font-bold">{shop?.name}</p>
            {shop?.phone && <p>Phone: {shop.phone}</p>}
          </div>
          <div className="text-right">
            <p className="font-display text-3xl font-bold">{job.jobNumber}</p>
            <p>Received {formatDate(job.createdAt)}</p>
          </div>
        </header>

        {/* Side by side on paper and wide screens; QR below the details on a phone. */}
        <div className="flex flex-col gap-4 sm:flex-row print:flex-row">
          <dl className="grid flex-1 grid-cols-[auto_1fr] gap-x-3 gap-y-1">
            <dt className="font-semibold">Customer</dt>
            <dd>
              {job.customer.name} · {job.customer.phone}
            </dd>
            <dt className="font-semibold">Device</dt>
            <dd>
              {deviceName(job.device)} <span className="capitalize">({job.device.type})</span>
            </dd>
            {job.device.serial && (
              <>
                <dt className="font-semibold">Serial</dt>
                <dd className="tracking-wide">{job.device.serial}</dd>
              </>
            )}
            <dt className="font-semibold">Accessories</dt>
            <dd>{job.accessories.length > 0 ? job.accessories.join(', ') : 'None'}</dd>
            <dt className="font-semibold">Problem</dt>
            <dd className="whitespace-pre-line">{job.problem}</dd>
          </dl>

          {trackingUrl && (
            <div className="shrink-0 text-center">
              {/* An SVG drawn by React: no image request, no third-party QR service. */}
              <QRCodeSVG value={trackingUrl} size={112} level="M" title="Track your repair" />
              <p className="mt-1 w-28 text-xs leading-tight">Scan to track your repair</p>
            </div>
          )}
        </div>

        <p className="border-t border-black pt-3 text-xs">
          Please bring this slip when you collect your device. Check the accessories listed above before you leave
          the counter.
        </p>

        {/* Tear-off tag: cut along the dashed line and keep it with the device. */}
        <div className="border-t-2 border-dashed border-black pt-3">
          <p className="text-xs">✂ Device tag: keep with the device</p>
          <div className="mt-1 flex items-baseline justify-between gap-4">
            <p className="font-display text-4xl font-bold">{job.jobNumber}</p>
            <p className="truncate">
              {deviceName(job.device)} · {job.customer.name}
            </p>
          </div>
        </div>
      </article>
    </div>
  );
}
