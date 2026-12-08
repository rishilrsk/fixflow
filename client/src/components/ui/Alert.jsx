// Alert: a message box for form-level errors ("Invalid email or password").
// role="alert" makes screen readers announce it as soon as it appears.

export function Alert({ children }) {
  if (!children) return null;
  return (
    <div role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800 ring-1 ring-inset ring-red-200">
      {children}
    </div>
  );
}
