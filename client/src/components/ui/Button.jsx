// Button: one consistent button for the whole app.
//
// `loading` disables the button and shows a spinner, which stops double-submits
// (clicking "Create account" twice would otherwise send two requests).
// `...rest` passes any other prop (type, onClick, aria-*) straight to <button>.

import { Spinner } from './Spinner.jsx';

const VARIANTS = {
  primary: 'bg-ink-900 text-white hover:bg-ink-700 focus-visible:outline-brand-500',
  accent: 'bg-brand-500 text-ink-900 hover:bg-brand-400 focus-visible:outline-ink-900',
  ghost: 'text-ink-600 hover:bg-ink-100 hover:text-ink-900 focus-visible:outline-brand-500',
  outline: 'bg-white text-ink-900 ring-1 ring-inset ring-ink-300 hover:bg-ink-50 focus-visible:outline-brand-500',
  danger: 'bg-white text-red-700 ring-1 ring-inset ring-red-200 hover:bg-red-50 focus-visible:outline-red-500',
};

export function Button({
  variant = 'primary',
  loading = false,
  disabled = false,
  className = '',
  children,
  ...rest
}) {
  return (
    <button
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold
        transition-colors focus-visible:outline-2 focus-visible:outline-offset-2
        disabled:cursor-not-allowed disabled:opacity-60 ${VARIANTS[variant]} ${className}`}
      {...rest}
    >
      {loading && <Spinner className="size-4" />}
      {children}
    </button>
  );
}
