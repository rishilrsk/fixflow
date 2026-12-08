// TextField: label + input + hint/error, wired up for accessibility.
//
// - <label htmlFor> is linked to the input's id, so clicking the label focuses
//   the input and screen readers announce the label.
// - aria-invalid + aria-describedby make screen readers read the error message.
// - Password fields get a Show/Hide button (fewer typos, fewer failed logins).
//
// - type="textarea" renders a multi-line box instead of a one-line input.
//
// It's a CONTROLLED input: React state holds the value (`value` + `onChange`),
// so the form always knows exactly what's typed.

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
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-ink-700">
        {label}
      </label>

      <div className="relative">
        <Control
          id={id}
          name={name}
          type={Control === 'input' ? inputType : undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={message ? messageId : undefined}
          className={`block w-full rounded-lg bg-white px-3.5 py-2.5 text-sm text-ink-900 shadow-xs
            ring-1 ring-inset placeholder:text-ink-500 focus:outline-none focus:ring-2
            ${isPassword ? 'pr-16' : ''}
            ${error ? 'ring-red-400 focus:ring-red-500' : 'ring-ink-300 focus:ring-brand-500'}`}
          {...inputProps}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setRevealed((r) => !r)}
            className="absolute inset-y-0 right-0 px-3 text-xs font-semibold text-ink-500 hover:text-ink-900"
            aria-label={revealed ? 'Hide password' : 'Show password'}
          >
            {revealed ? 'Hide' : 'Show'}
          </button>
        )}
      </div>

      {message && (
        <p id={messageId} className={`mt-1.5 text-xs ${error ? 'text-red-600' : 'text-ink-500'}`}>
          {message}
        </p>
      )}
    </div>
  );
}
