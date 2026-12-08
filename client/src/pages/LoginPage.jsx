// LoginPage: email + password form.
//
// Flow: type → (browser check) → login() in AuthProvider → API sets the cookie
// → status becomes 'authenticated' → GuestRoute redirects to the dashboard
// (or to the page the user originally asked for).

import { useState } from 'react';
import { Link } from 'react-router';

import { useAuth } from '../hooks/useAuth.js';
import { toApiError } from '../api/client.js';
import { hasErrors, validateLogin } from '../utils/validators.js';
import { TextField } from '../components/ui/TextField.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Alert } from '../components/ui/Alert.jsx';

export default function LoginPage() {
  const { login } = useAuth();

  // One state object for all fields: { email, password }
  const [values, setValues] = useState({ email: '', password: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // One change handler for every input, using the input's `name`.
  function handleChange(event) {
    const { name, value } = event.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    // Clear that field's error as soon as the user starts fixing it.
    setFieldErrors((prev) => ({ ...prev, [name]: undefined }));
  }

  async function handleSubmit(event) {
    event.preventDefault(); // stop the browser's default full-page form submit

    const errors = validateLogin(values);
    if (hasErrors(errors)) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    setFormError('');
    try {
      await login(values);
      // Success: nothing else to do here. GuestRoute sees the new status and redirects.
    } catch (error) {
      const apiError = toApiError(error);
      setFieldErrors(apiError.fieldErrors);
      setFormError(apiError.message);
      setSubmitting(false);
    }
  }

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Welcome back</h1>
      <p className="mt-2 text-sm text-ink-500">Log in to see your shop's repair board.</p>

      {/* noValidate: we show our own consistent messages instead of the browser's pop-ups */}
      <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-5">
        <Alert>{formError}</Alert>

        <TextField
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          value={values.email}
          onChange={handleChange}
          error={fieldErrors.email}
          autoFocus
        />
        <TextField
          label="Password"
          name="password"
          type="password"
          autoComplete="current-password"
          value={values.password}
          onChange={handleChange}
          error={fieldErrors.password}
        />

        <Button type="submit" loading={submitting} className="w-full">
          {submitting ? 'Logging in…' : 'Log in'}
        </Button>
      </form>

      <p className="mt-8 text-center text-sm text-ink-500">
        New to FixFlow?{' '}
        <Link to="/register" className="font-semibold text-ink-900 underline-offset-4 hover:underline">
          Set up your shop
        </Link>
      </p>
    </>
  );
}
