// Button: one consistent button for the whole app.
//
// `loading` disables the button and shows a spinner, which stops double-submits
// (clicking "Create account" twice would otherwise send two requests).
// `...rest` passes any other prop (type, onClick, aria-*) straight to <button>.
//
// Variants, each with one meaning:
//   primary → the main action on a screen (teal)
//   accent  → starting a new job (the yellow of a repair tag)
//   outline → a second, quieter action
//   ghost   → small actions in toolbars ("Log out")
//   danger  → things that can't be undone (cancel, delete)

import { Spinner } from './Spinner.jsx';

const VARIANTS = {
  primary: 'bg-brand-600 text-white shadow-[inset_0_-2px_0_rgb(0_0_0/0.2)] hover:bg-brand-700',
  accent: 'bg-tag-400 text-ink-900 shadow-[inset_0_-2px_0_var(--color-tag-600)] hover:bg-tag-300',
  ghost: 'text-ink-600 hover:bg-ink-100 hover:text-ink-900',
  outline: 'bg-white text-ink-900 ring-1 ring-inset ring-ink-300 hover:bg-ink-50 hover:ring-ink-500',
  danger: 'bg-white text-red-700 ring-1 ring-inset ring-red-300 hover:bg-red-50 hover:ring-red-500',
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
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-4 py-2 text-sm font-bold
        transition-[background-color,box-shadow,transform] duration-150 active:translate-y-px
        disabled:cursor-not-allowed disabled:opacity-60 disabled:active:translate-y-0 ${VARIANTS[variant]} ${className}`}
      {...rest}
    >
      {loading && <Spinner className="size-4" />}
      {children}
    </button>
  );
}
