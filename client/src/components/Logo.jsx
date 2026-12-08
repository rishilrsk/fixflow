// Logo: a small yellow repair tag with a wrench on it, + the "FixFlow" wordmark.
// `tone` lets the same component sit on light or dark backgrounds.
// `compact` hides the wordmark on phone-sized screens (the app header needs the room).

export function Logo({ tone = 'dark', compact = false, className = '' }) {
  const text = tone === 'light' ? 'text-white' : 'text-ink-900';
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <span className="job-tag h-8 !pr-2 !pl-6 text-ink-900">
        <WrenchIcon className="size-5" />
      </span>
      <span className={`font-display text-2xl font-bold leading-none ${text} ${compact ? 'hidden sm:inline' : ''}`}>
        FixFlow
      </span>
    </span>
  );
}

export function WrenchIcon({ className = '' }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M15.6 3.2a5.5 5.5 0 0 0-6.9 7l-5.3 5.3a2 2 0 1 0 2.8 2.8l5.3-5.3a5.5 5.5 0 0 0 7-6.9l-3.2 3.2-2.6-.5-.5-2.6 3.4-3z" />
    </svg>
  );
}
