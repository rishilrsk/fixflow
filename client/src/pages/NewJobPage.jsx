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
      <Link to="/jobs" className="text-sm font-medium text-ink-500 hover:text-ink-900">
        ← Jobs
      </Link>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight">New job</h1>
      <p className="mt-1 text-sm text-ink-500">Log a device the customer is handing over.</p>

      <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-8">
        <Alert>{formError}</Alert>

        <Section title="Customer">
          <TextField
            label="Phone"
            name="phone"
            type="tel"
            inputMode="tel"
            placeholder="98765 43210"
            value={values.phone}
            onChange={handleChange}
            onBlur={handlePhoneBlur}
            error={fieldErrors.phone}
            hint={lookup.loading ? 'Checking for an existing customer…' : undefined}
            autoFocus
          />
          {returningCustomer ? (
            <div className="rounded-lg bg-emerald-50 px-4 py-3 text-sm ring-1 ring-inset ring-emerald-200" role="status">
              <p className="font-semibold text-emerald-900">Returning customer: {returningCustomer.name}</p>
              <p className="mt-0.5 text-emerald-800">This job will be added to their history.</p>
            </div>
          ) : (
            <TextField
              label="Name"
              name="name"
              autoComplete="off"
              value={values.name}
              onChange={handleChange}
              error={fieldErrors.name}
            />
          )}
        </Section>

        <Section title="Device">
          <fieldset>
            <legend className="mb-1.5 block text-sm font-medium text-ink-700">Type</legend>
            {/* Radio buttons styled as a segmented control: still real radios, so
                keyboard arrows and screen readers work. */}
            <div className="grid grid-cols-4 gap-2">
              {DEVICE_TYPES.map((option) => (
                <label
                  key={option.value}
                  className="cursor-pointer rounded-lg px-3 py-2 text-center text-sm font-medium ring-1 ring-inset ring-ink-300
                    has-checked:bg-ink-900 has-checked:text-white has-checked:ring-ink-900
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
            <TextField label="Brand" name="brand" placeholder="Samsung" value={values.brand} onChange={handleChange} error={fieldErrors.brand} />
            <TextField label="Model" name="model" placeholder="Galaxy S21" value={values.model} onChange={handleChange} error={fieldErrors.model} />
          </div>
          <TextField
            label="Serial / IMEI (optional)"
            name="serial"
            value={values.serial}
            onChange={handleChange}
            error={fieldErrors.serial}
          />
        </Section>

        <Section title="Repair">
          <TextField
            label="Problem"
            name="problem"
            type="textarea"
            rows={4}
            placeholder="Screen cracked after a fall; touch works on the left half only."
            value={values.problem}
            onChange={handleChange}
            error={fieldErrors.problem}
          />
          <TextField
            label="Accessories handed over (optional)"
            name="accessories"
            placeholder="Charger, back cover"
            value={values.accessories}
            onChange={handleChange}
            error={fieldErrors.accessories}
            hint={fieldErrors.accessories ? undefined : 'Separate with commas.'}
          />
        </Section>

        <div className="flex justify-end gap-3">
          <Link to="/jobs" className="rounded-lg px-4 py-2.5 text-sm font-semibold text-ink-600 hover:bg-ink-100">
            Cancel
          </Link>
          <Button type="submit" variant="accent" loading={submitting}>
            {submitting ? 'Saving…' : 'Create job'}
          </Button>
        </div>
      </form>
    </div>
  );
}

function Section({ title, children }) {
  return (
    <section className="space-y-5 rounded-xl bg-white p-6 ring-1 ring-ink-200">
      <h2 className="font-semibold">{title}</h2>
      {children}
    </section>
  );
}
