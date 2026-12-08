// StatusTimeline: every status change of a job, newest first, with who did it
// and their note. Read from job.statusHistory (embedded in the job, D-014).

import { StatusBadge } from './StatusBadge.jsx';
import { formatDateTime } from '../../utils/format.js';

export function StatusTimeline({ history }) {
  // .toReversed() returns a NEW array: never reverse React data in place.
  const entries = history.toReversed();

  return (
    <section className="rounded-xl bg-white p-6 ring-1 ring-ink-200">
      <h2 className="font-semibold">Timeline</h2>
      {entries.length === 0 ? (
        <p className="mt-2 text-sm text-ink-500">No history recorded for this job.</p>
      ) : (
        <ol className="mt-4 space-y-5 border-l border-ink-200 pl-5">
          {entries.map((entry, index) => (
            // History is append-only and never reordered, so position is a stable key.
            <li key={entries.length - index} className="relative">
              <span
                aria-hidden="true"
                className={`absolute -left-[25px] top-1 size-2.5 rounded-full ring-4 ring-white ${index === 0 ? 'bg-brand-500' : 'bg-ink-300'}`}
              />
              <StatusBadge status={entry.status} />
              {entry.note && <p className="mt-1.5 whitespace-pre-line text-sm">{entry.note}</p>}
              <p className="mt-1 text-xs text-ink-500">
                {/* No staff member when the customer answered the estimate online (D-142). */}
                {entry.byCustomer ? 'The customer (online)' : (entry.changedBy?.name ?? 'Unknown')} ·{' '}
                {formatDateTime(entry.at)}
              </p>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
