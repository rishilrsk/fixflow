// Spinner: a small rotating circle. FullPageSpinner: centred on the whole screen,
// shown while the app asks the server "is someone logged in?".

export function Spinner({ className = 'size-5' }) {
  return (
    <svg className={`animate-spin ${className}`} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-25" />
      <path d="M22 12a10 10 0 0 0-10-10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function FullPageSpinner({ label = 'Loading…' }) {
  return (
    <div className="grid min-h-dvh place-items-center" role="status">
      <div className="flex items-center gap-3 text-ink-500">
        <Spinner />
        <span className="text-sm">{label}</span>
      </div>
    </div>
  );
}
