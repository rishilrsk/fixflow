// NewJobPage: job intake at the counter.
//
// Flow: type the customer's phone → when you leave the field we ask the server
// "do we know this number?" → if yes, their saved name is shown and reused;
// if not, you type a name and a new customer is created with the job.

import { useState } from 'react';
import { Link, useNavigate } from 'react-router';

import { createJobRequest, lookupCustomerRequest } from '../api/jobs.js';
import { toApiError } from '../api/client.js';
import { hasErrors, isValidPhone, normalizePhone, splitAccessories, validateNewJob } from '../utils/validators.js';
import { TextField } from '../components/ui/TextField.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Alert } from '../components/ui/Alert.jsx';

const DEVICE_TYPES = [
  { value: 'phone', label: 'Phone' },
  { value: 'laptop', label: 'Laptop' },
  { value: 'tablet', label: 'Tablet' },
  { value: 'other', label: 'Other' },
];

const EMPTY_FORM = { phone: '', name: '', type: 'phone', brand: '', model: '', serial: '', problem: '', accessories: '' };

// The server names fields by their path ("customer.phone", "accessories.2");
// the form uses flat names ("phone", "accessories").
function toFormField(path) {
  if (path.startsWith('accessories')) return 'accessories';
  return path.split('.').pop();
}

export default function NewJobPage() {
  const navigate = useNavigate();
  const [values, setValues] = useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // The last lookup: which phone we asked about, and the answer (customer or null).
  const [lookup, setLookup] = useState({ phone: null, customer: null, loading: false });

  // DERIVED, not stored: the lookup only counts if it was for the phone that's
  // typed RIGHT NOW. Edit the phone and the old answer stops applying by itself.
  const returningCustomer = lookup.phone === normalizePhone(values.phone) ? lookup.customer : null;

  function handleChange(event) {
    const { name, value } = event.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: undefined }));
  }

  async function handlePhoneBlur() {
    const phone = normalizePhone(values.phone);
    if (!isValidPhone(phone) || phone === lookup.phone) return; // nothing new to ask
    setLookup({ phone, customer: null, loading: true });
    try {
      const customer = await lookupCustomerRequest(phone);
      setLookup({ phone, customer, loading: false });
    } catch {
      // The lookup is only a convenience: if it fails, the server still
      // reuses the customer when the job is saved.
      setLookup({ phone: null, customer: null, loading: false });
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const errors = validateNewJob(values, { returningCustomer });
    if (hasErrors(errors)) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    setFormError('');
    try {
      const job = await createJobRequest({
        customer: { phone: values.phone, name: returningCustomer ? returningCustomer.name : values.name },
        device: {
          type: values.type,
          brand: values.brand,
          model: values.model,
          ...(values.serial.trim() && { serial: values.serial }), // optional: only send if filled
        },
        problem: values.problem,
        accessories: splitAccessories(values.accessories),
      });
      navigate(`/jobs/${job._id}`); // go straight to the new job
    } catch (error) {
      const apiError = toApiError(error);
      const errorsByField = {};
      for (const [path, message] of Object.entries(apiError.fieldErrors)) {
        errorsByField[toFormField(path)] = message;
      }
      setFieldErrors(errorsByField);
      setFormError(apiError.message);
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <Link to="/jobs" className="text-sm font-semibold text-brand-700 hover:underline">
        ← Jobs
      </Link>
      <h1 className="mt-2 text-4xl font-bold">New job</h1>
      <p className="mt-1 text-ink-600">
        Fill this in while the customer is at the counter. You'll get a job number to write on the device.
      </p>

      <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-8">
        <Alert>{formError}</Alert>

        <Section step={1} title="Who is the customer?">
          <TextField
            label="Phone number"
            name="phone"
            type="tel"
            inputMode="tel"
            placeholder="e.g. 98765 43210"
            value={values.phone}
            onChange={handleChange}
            onBlur={handlePhoneBlur}
            error={fieldErrors.phone}
            hint={lookup.loading ? 'Checking for an existing customer…' : 'We check whether they have been here before.'}
            autoFocus
          />
          {returningCustomer ? (
            <Alert tone="success" title={`Returning customer: ${returningCustomer.name}`}>
              This job will be added to their history.
            </Alert>
          ) : (
            <TextField
              label="Name"
              name="name"
              autoComplete="off"
              placeholder="e.g. Priya Sharma"
              value={values.name}
              onChange={handleChange}
              error={fieldErrors.name}
            />
          )}
        </Section>

        <Section step={2} title="What device is it?">
          <fieldset>
            <legend className="mb-1.5 block text-sm font-semibold text-ink-900">Type</legend>
            {/* Radio buttons styled as a segmented control: still real radios, so
                keyboard arrows and screen readers work. */}
            <div className="grid grid-cols-4 gap-2">
              {DEVICE_TYPES.map((option) => (
                <label
                  key={option.value}
                  className="flex min-h-11 cursor-pointer items-center justify-center rounded-md bg-white px-2 text-center text-sm font-bold
                    text-ink-700 ring-1 ring-inset ring-ink-300 transition-colors hover:ring-ink-500
                    has-checked:bg-brand-600 has-checked:text-white has-checked:ring-brand-600
                    has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand-500"
                >
                  <input
                    type="radio"
                    name="type"
                    value={option.value}
                    checked={values.type === option.value}
                    onChange={handleChange}
                    className="sr-only"
                  />
                  {option.label}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField label="Brand" name="brand" placeholder="e.g. Samsung" value={values.brand} onChange={handleChange} error={fieldErrors.brand} />
            <TextField label="Model" name="model" placeholder="e.g. Galaxy S21" value={values.model} onChange={handleChange} error={fieldErrors.model} />
          </div>
          <TextField
            label="Serial number or IMEI (optional)"
            name="serial"
            placeholder="e.g. 356938035643809"
            hint={fieldErrors.serial ? undefined : 'On phones, dial *#06# to see the IMEI.'}
            value={values.serial}
            onChange={handleChange}
            error={fieldErrors.serial}
          />
        </Section>

        <Section step={3} title="What's wrong with it?">
          <TextField
            label="Problem, in the customer's words"
            name="problem"
            type="textarea"
            rows={4}
            placeholder="e.g. Screen cracked after a fall. Touch works on the left half only."
            value={values.problem}
            onChange={handleChange}
            error={fieldErrors.problem}
          />
          <TextField
            label="Accessories handed over (optional)"
            name="accessories"
            placeholder="e.g. Charger, back cover, SIM card"
            value={values.accessories}
            onChange={handleChange}
            error={fieldErrors.accessories}
            hint={fieldErrors.accessories ? undefined : 'Separate with commas. Printed on the slip, so nothing is disputed at pickup.'}
          />
        </Section>

        <div className="flex flex-wrap items-center justify-end gap-3">
          <Link
            to="/jobs"
            className="inline-flex min-h-11 items-center rounded-md px-4 text-sm font-bold text-ink-600 hover:bg-ink-100 hover:text-ink-900"
          >
            Cancel
          </Link>
          <Button type="submit" variant="accent" loading={submitting} className="px-6 text-base">
            {submitting ? 'Saving…' : 'Create job'}
          </Button>
        </div>
      </form>
    </div>
  );
}

// One numbered part of the form. The numbers are real: the form is filled in
// this order at the counter (customer, then device, then the fault).
function Section({ step, title, children }) {
  return (
    <section className="panel space-y-5 p-5 sm:p-6">
      <h2 className="flex items-center gap-3 font-display text-2xl font-semibold">
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-tag-400 text-lg font-bold" aria-hidden="true">
          {step}
        </span>
        {title}
      </h2>
      {children}
    </section>
  );
}
