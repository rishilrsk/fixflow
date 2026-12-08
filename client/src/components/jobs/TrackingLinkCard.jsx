// TrackingLinkCard: on the staff job page, the customer's tracking link with
// "Copy" and "Send on WhatsApp" buttons.

import { useState } from 'react';

// wa.me needs the number in international form, digits only.
//   "+919876543210" → "919876543210"
//   "9876543210"    → "919876543210"  (10 digits: assumed Indian, like the app's en-IN dates, D-118)
//   anything else   → null: WhatsApp opens and staff pick the contact themselves
export function whatsAppNumber(phone) {
  if (phone.startsWith('+')) return phone.slice(1);
  if (/^\d{10}$/.test(phone)) return `91${phone}`;
  return null;
}

export function TrackingLinkCard({ job }) {
  const [copied, setCopied] = useState(false);

  if (!job.trackingToken) {
    return (
      <section className="panel p-5 sm:p-6">
        <h2 className="section-title">Customer link</h2>
        <p className="mt-1 text-sm text-ink-500">This job was created before tracking links existed.</p>
      </section>
    );
  }

  // The link points at THIS site, so it works the same locally and when deployed.
  const url = `${window.location.origin}/track/${job.trackingToken}`;
  const message = `Hi ${job.customer.name}, you can follow your ${job.device.brand} ${job.device.model} repair (${job.jobNumber}) here: ${url}`;
  const number = whatsAppNumber(job.customer.phone);
  const whatsAppUrl = `https://wa.me/${number ?? ''}?text=${encodeURIComponent(message)}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard can be blocked (e.g. a non-HTTPS page); the link is still selectable below.
      setCopied(false);
    }
  }

  return (
    <section className="space-y-3 panel p-5 sm:p-6">
      <h2 className="section-title">Customer link</h2>
      <p className="text-sm text-ink-600">Send this to the customer. They can follow the repair on their phone, no app or account needed.</p>
      <input
        readOnly
        value={url}
        aria-label="Tracking link"
        onFocus={(event) => event.target.select()}
        className="block w-full truncate rounded-md bg-ink-50 px-3 py-2 text-xs text-ink-700 ring-1 ring-inset ring-ink-200"
      />
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={copy}
          className="inline-flex min-h-11 items-center rounded-md bg-white px-4 text-sm font-bold text-ink-900 ring-1 ring-inset ring-ink-300 hover:ring-ink-500"
        >
          {copied ? 'Copied!' : 'Copy link'}
        </button>
        {/* rel="noopener noreferrer": the new tab can't control this page, and
            WhatsApp isn't told which FixFlow page the click came from. */}
        <a
          href={whatsAppUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center rounded-md bg-[#25D366] px-4 text-sm font-bold text-ink-900 hover:brightness-95"
        >
          Send on WhatsApp
        </a>
      </div>
      <span className="sr-only" aria-live="polite">
        {copied ? 'Link copied' : ''}
      </span>
    </section>
  );
}
