// StatusBadge: a job's status as a coloured pill.

import { STATUS } from '../../utils/jobStatus.js';

export function StatusBadge({ status }) {
  const { label, className } = STATUS[status] ?? { label: status, className: 'bg-ink-100 text-ink-700 ring-ink-200' };
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${className}`}
    >
      {label}
    </span>
  );
}
