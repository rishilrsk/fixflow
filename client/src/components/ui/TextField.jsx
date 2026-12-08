// TextField: label + input + hint/error, wired up for accessibility.
//
// - <label htmlFor> is linked to the input's id, so clicking the label focuses
//   the input and screen readers announce the label.
// - aria-invalid + aria-describedby make screen readers read the error message.
// - Password fields get a Show/Hide button (fewer typos, fewer failed logins).
// - Every field should get a `placeholder` with a real EXAMPLE ("e.g. Priya
//   Sharma"), so a first-time user sees what kind of answer goes there.
//
// - type="textarea" renders a multi-line box instead of a one-line input.
//
// It's a CONTROLLED input: React state holds the value (`value` + `onChange`),
// so the form always knows exactly what's typed.
//
// The look (tinted box, thick bottom bar) is the `field` class in index.css,
// shared with the app's dropdowns and other inputs.

import { useId, useState } from 'react';

export function TextField({ label, name, type = 'text', error, hint, className = '', ...inputProps }) {
  const id = useId(); // unique id per field, even if two forms use the same name
  const messageId = `${id}-message`;
  const [revealed, setRevealed] = useState(false);

  const isPassword = type === 'password';
  const Control = type === 'textarea' ? 'textarea' : 'input'; // a variable holding a tag name works as a JSX tag
  const inputType = isPassword && revealed ? 'text' : type;
  const message = error || hint;

  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-ink-900">
        {label}
      </label>

      <div className="relative">
        <Control
          id={id}
          name={name}
          type={Control === 'input' ? inputType : undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={message ? messageId : undefined}
          className={`field ${isPassword ? 'pr-20' : ''}`}
          {...inputProps}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setRevealed((r) => !r)}
            className="absolute inset-y-1 right-1 rounded px-3 text-sm font-semibold text-brand-700 hover:bg-brand-50"
            aria-label={revealed ? 'Hide password' : 'Show password'}
          >
            {revealed ? 'Hide' : 'Show'}
          </button>
        )}
      </div>

      <FieldMessage id={messageId} error={error} hint={hint} />
    </div>
  );
}

// The line under a field: a red message with a ✕ mark when something's wrong,
// otherwise a quiet hint. Exported for inputs that don't use TextField.
export function FieldMessage({ id, error, hint }) {
  if (error) {
    return (
      <p id={id} className="mt-1.5 flex items-start gap-1.5 text-sm font-semibold text-red-700">
        <ErrorMark className="mt-0.5 size-4 shrink-0" />
        {error}
      </p>
    );
  }
  if (hint) {
    return (
      <p id={id} className="mt-1.5 text-xs text-ink-500">
        {hint}
      </p>
    );
  }
  return null;
}

export function ErrorMark({ className = '' }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className={className}>
      <circle cx="8" cy="8" r="8" fill="currentColor" />
      <path d="M5.5 5.5l5 5m0-5l-5 5" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}
