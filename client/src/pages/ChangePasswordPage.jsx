// ChangePasswordPage: /change-password
//
// Two ways to arrive here:
//   - FORCED: a technician logging in with the temporary password the owner set
//     (ProtectedRoute sends them here and nowhere else until they're done).
//   - CHOSEN: anyone, from the "Change password" link on the dashboard.
//
// Phase 7: also home to "Log out of all devices" (D-176).

import { useState } from 'react';
import { Link, useNavigate } from 'react-router';

import { useAuth } from '../hooks/useAuth.js';
import { changePasswordRequest } from '../api/auth.js';
import { toApiError } from '../api/client.js';
import { hasErrors, validateChangePassword } from '../utils/validators.js';
import { TextField } from '../components/ui/TextField.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Alert } from '../components/ui/Alert.jsx';

export default function ChangePasswordPage() {
  const { user, updateUser, logout, logoutEverywhere } = useAuth();
  const navigate = useNavigate();
  const forced = user.mustChangePassword;

  const [values, setValues] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: undefined }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const errors = validateChangePassword(values);
    if (hasErrors(errors)) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    setFormError('');
    try {
      // confirmPassword is only a typing check; the server doesn't need it.
      const updated = await changePasswordRequest({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      updateUser(updated); // mustChangePassword is now false → the app opens up
      navigate('/', { replace: true });
    } catch (error) {
      const apiError = toApiError(error);
      // "Current password is incorrect" belongs under that field.
      const wrongCurrent = apiError.status === 400 && !hasErrors(apiError.fieldErrors);
      setFieldErrors(wrongCurrent ? { currentPassword: apiError.message } : apiError.fieldErrors);
      setFormError(wrongCurrent ? '' : apiError.message);
      setSubmitting(false);
    }
  }

  return (
    <>
      {!forced && (
        <Link to="/" className="mb-6 text-sm font-semibold text-brand-700 hover:underline">
          ← Dashboard
        </Link>
      )}
      <h1 className="text-4xl font-bold">
        {forced ? `Welcome, ${user.name.split(' ')[0]}` : 'Change your password'}
      </h1>
      <p className="mt-2 text-ink-600">
        {forced
          ? 'Your account was set up with a temporary password. Choose your own to continue; only you will know it.'
          : "You'll stay logged in here. Any other device using your account will be logged out."}
      </p>

      <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-6">
        <Alert>{formError}</Alert>

        <TextField
          label={forced ? 'Temporary password' : 'Current password'}
          name="currentPassword"
          type="password"
          autoComplete="current-password"
          value={values.currentPassword}
          onChange={handleChange}
          error={fieldErrors.currentPassword}
          placeholder={forced ? 'The one your shop owner gave you' : 'Your password today'}
          autoFocus
        />
        <TextField
          label="New password"
          name="newPassword"
          type="password"
          autoComplete="new-password"
          hint="At least 8 characters"
          placeholder="e.g. a short phrase you'll remember"
          value={values.newPassword}
          onChange={handleChange}
          error={fieldErrors.newPassword}
        />
        <TextField
          label="Type the new password again"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          placeholder="The same new password"
          value={values.confirmPassword}
          onChange={handleChange}
          error={fieldErrors.confirmPassword}
        />

        <Button type="submit" loading={submitting} className="w-full text-base">
          {submitting ? 'Saving…' : 'Save new password'}
        </Button>
      </form>

      {forced && (
        <Button variant="ghost" onClick={logout} className="mt-6 self-center">
          Log out
        </Button>
      )}

      {!forced && <LogOutEverywhere onConfirm={logoutEverywhere} />}
    </>
  );
}

// For a lost phone, a shared computer someone forgot to log out of, or anything
// suspicious. Every device signed in as this user is logged out at once, this
// one too, and their live screens stop updating (D-176).
function LogOutEverywhere({ onConfirm }) {
  const [working, setWorking] = useState(false);
  const [error, setError] = useState('');

  async function handleClick() {
    if (!window.confirm('Log out of FixFlow on every phone and computer, including this one?')) return;
    setWorking(true);
    setError('');
    try {
      await onConfirm(); // on success the app switches to the login page
    } catch (err) {
      setError(`${toApiError(err).message} Your other devices are still logged in.`);
      setWorking(false);
    }
  }

  return (
    <section className="mt-12 border-t border-ink-200 pt-8">
      <h2 className="text-2xl font-bold">Lost a phone, or think someone else is using your account?</h2>
      <p className="mt-2 text-ink-600">
        Log out everywhere. Anyone using your account on another device is logged out straight away. You can log
        back in here with your password.
      </p>
      {error && (
        <div className="mt-4">
          <Alert>{error}</Alert>
        </div>
      )}
      <Button variant="danger" onClick={handleClick} loading={working} className="mt-5">
        Log out of all devices
      </Button>
    </section>
  );
}
