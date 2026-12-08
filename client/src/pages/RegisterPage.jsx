// RegisterPage: creates a shop and its owner account in one step.
// Same pattern as LoginPage: controlled inputs → browser check → API → redirect.

import { useState } from 'react';
import { Link } from 'react-router';

import { useAuth } from '../hooks/useAuth.js';
import { toApiError } from '../api/client.js';
import { hasErrors, validateRegister } from '../utils/validators.js';
import { TextField } from '../components/ui/TextField.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Alert } from '../components/ui/Alert.jsx';

const EMPTY_FORM = { shopName: '', shopPhone: '', ownerName: '', email: '', password: '' };

export default function RegisterPage() {
  const { register } = useAuth();

  const [values, setValues] = useState(EMPTY_FORM);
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

    const errors = validateRegister(values);
    if (hasErrors(errors)) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    setFormError('');
    try {
      // Don't send an empty phone: the field is optional on the server.
      const { shopPhone, ...rest } = values;
      await register(shopPhone.trim() ? values : rest);
    } catch (error) {
      const apiError = toApiError(error);
      setFieldErrors(apiError.fieldErrors);
      setFormError(apiError.message);
      setSubmitting(false);
    }
  }

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Set up your shop</h1>
      <p className="mt-2 text-sm text-ink-500">Takes a minute. You'll be the owner account.</p>

      <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-5">
        <Alert>{formError}</Alert>

        <fieldset className="space-y-5">
          <legend className="sr-only">Shop details</legend>
          <TextField
            label="Shop name"
            name="shopName"
            autoComplete="organization"
            placeholder="Ravi Mobile Care"
            value={values.shopName}
            onChange={handleChange}
            error={fieldErrors.shopName}
            autoFocus
          />
          <TextField
            label="Shop phone (optional)"
            name="shopPhone"
            type="tel"
            autoComplete="tel"
            value={values.shopPhone}
            onChange={handleChange}
            error={fieldErrors.shopPhone}
          />
        </fieldset>

        <div className="border-t border-ink-200" />

        <fieldset className="space-y-5">
          <legend className="sr-only">Your account</legend>
          <TextField
            label="Your name"
            name="ownerName"
            autoComplete="name"
            value={values.ownerName}
            onChange={handleChange}
            error={fieldErrors.ownerName}
          />
          <TextField
            label="Email"
            name="email"
            type="email"
            autoComplete="email"
            value={values.email}
            onChange={handleChange}
            error={fieldErrors.email}
          />
          <TextField
            label="Password"
            name="password"
            type="password"
            autoComplete="new-password"
            value={values.password}
            onChange={handleChange}
            error={fieldErrors.password}
            hint="At least 8 characters. A short phrase is easier to remember."
          />
        </fieldset>

        <Button type="submit" variant="accent" loading={submitting} className="w-full">
          {submitting ? 'Creating your shop…' : 'Create shop'}
        </Button>
      </form>

      <p className="mt-8 text-center text-sm text-ink-500">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-ink-900 underline-offset-4 hover:underline">
          Log in
        </Link>
      </p>
    </>
  );
}
