// RegisterPage: creates a shop and its owner account in one step.
// Same pattern as LoginPage: controlled inputs → browser check → API → redirect.

import { useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router';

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

  // From AuthLayout: writes the shop name onto the hanging tag as it's typed.
  const { setShopName } = useOutletContext();
  useEffect(() => {
    setShopName(values.shopName);
  }, [values.shopName, setShopName]);
  useEffect(() => () => setShopName(''), [setShopName]); // leaving the page: blank tag again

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
      <h1 className="text-4xl font-bold">Set up your shop</h1>
      <p className="mt-2 text-ink-600">
        Takes a minute. You'll be the shop owner: you can add your technicians afterwards.
      </p>

      <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-8">
        <Alert>{formError}</Alert>

        <fieldset className="space-y-5">
          <legend className="mb-4 font-display text-xl font-semibold">Your shop</legend>
          <TextField
            label="Shop name"
            name="shopName"
            autoComplete="organization"
            placeholder="e.g. Ravi Mobile Care"
            hint="Printed on job slips and shown to your customers."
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
            placeholder="e.g. 98400 12345"
            value={values.shopPhone}
            onChange={handleChange}
            error={fieldErrors.shopPhone}
          />
        </fieldset>

        <hr className="border-ink-200" />

        <fieldset className="space-y-5">
          <legend className="mb-4 font-display text-xl font-semibold">Your login</legend>
          <TextField
            label="Your name"
            name="ownerName"
            autoComplete="name"
            placeholder="e.g. Ravi Kumar"
            value={values.ownerName}
            onChange={handleChange}
            error={fieldErrors.ownerName}
          />
          <TextField
            label="Email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="e.g. ravi@ravimobilecare.in"
            value={values.email}
            onChange={handleChange}
            error={fieldErrors.email}
            hint="You'll log in with this."
          />
          <TextField
            label="Password"
            name="password"
            type="password"
            autoComplete="new-password"
            placeholder="e.g. a short phrase you'll remember"
            value={values.password}
            onChange={handleChange}
            error={fieldErrors.password}
            hint="At least 8 characters. A short phrase is easier to remember."
          />
        </fieldset>

        <Button type="submit" loading={submitting} className="w-full text-base">
          {submitting ? 'Creating your shop…' : 'Create shop'}
        </Button>
      </form>

      <p className="mt-8 border-t border-ink-200 pt-6 text-sm text-ink-600">
        Already set up?{' '}
        <Link to="/login" className="font-bold text-brand-700 underline decoration-2 underline-offset-4 hover:text-brand-600">
          Log in
        </Link>
      </p>
    </>
  );
}
