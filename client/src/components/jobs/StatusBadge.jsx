// StatusBadge: a job's status as a small coloured label with a dot.
// Square-cornered on purpose: the round "pill" shape is used for nothing else,
// and every status keeps the same shape, so only the words and colour change.

import { STATUS } from '../../utils/jobStatus.js';

export function StatusBadge({ status }) {
  const { label, className } = STATUS[status] ?? { label: status, className: 'bg-ink-100 text-ink-700 ring-ink-200' };
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded px-2 py-0.5 text-xs font-bold ring-1 ring-inset ${className}`}
    >
      <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
      {label}
    </span>
  );
}
