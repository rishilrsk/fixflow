// Alert: a message box for form-level errors ("Invalid email or password").
// role="alert" makes screen readers announce it as soon as it appears.

const TONES = {
  error: 'bg-red-50 text-red-800 ring-red-200',
  info: 'bg-brand-50 text-brand-700 ring-brand-100',
};

export function Alert({ tone = 'error', children }) {
  if (!children) return null;
  return (
    <div role="alert" className={`rounded-lg px-4 py-3 text-sm ring-1 ring-inset ${TONES[tone]}`}>
      {children}
    </div>
  );
}
