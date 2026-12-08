// Alert: a message box. Each kind LOOKS different, not just a different colour,
// so it can't be mistaken even by someone who doesn't see colours well:
//
//   error   (default) → red, with a ✕ mark. Something failed; says how to fix it.
//   warning           → caution-tape stripes down the left. Read before you act.
//   success           → green, with a ✓ mark. It worked.
//   info              → a plain teal note.
//
// Errors use role="alert" so screen readers announce them at once; the others
// use role="status" (announced politely, without interrupting).

import { ErrorMark } from './TextField.jsx';

const TONES = {
  error: 'bg-red-50 text-red-900 ring-1 ring-inset ring-red-200',
  warning: 'bg-tag-100 text-ink-900',
  success: 'bg-emerald-50 text-emerald-900 ring-1 ring-inset ring-emerald-200',
  info: 'bg-brand-50 text-ink-900 ring-1 ring-inset ring-brand-100',
};

export function Alert({ tone = 'error', title, children, className = '' }) {
  if (!children && !title) return null;
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`flex overflow-hidden rounded-md text-sm ${TONES[tone]} ${className}`}
    >
      {tone === 'warning' && <span className="caution-tape w-2.5 shrink-0" aria-hidden="true" />}
      <div className="flex flex-1 gap-2.5 px-4 py-3">
        {tone === 'error' && <ErrorMark className="mt-0.5 size-4 shrink-0 text-red-600" />}
        {tone === 'success' && <CheckMark className="mt-0.5 size-4 shrink-0 text-emerald-600" />}
        <div className="min-w-0">
          {title && <p className="font-bold">{title}</p>}
          {children && <div className={title ? 'mt-0.5' : ''}>{children}</div>}
        </div>
      </div>
    </div>
  );
}

function CheckMark({ className = '' }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className={className}>
      <circle cx="8" cy="8" r="8" fill="currentColor" />
      <path d="M4.8 8.3l2.1 2.1 4.3-4.5" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
