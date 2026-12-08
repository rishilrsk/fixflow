// StatusBadge: a job's status as a coloured pill.
// Phase 3 has only RECEIVED; Phase 4 adds the rest of the workflow here.

const STATUS = {
  RECEIVED: { label: 'Received', className: 'bg-sky-50 text-sky-700 ring-sky-200' },
};

export function StatusBadge({ status }) {
  const { label, className } = STATUS[status] ?? { label: status, className: 'bg-ink-100 text-ink-700 ring-ink-200' };
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${className}`}>
      {label}
    </span>
  );
}
