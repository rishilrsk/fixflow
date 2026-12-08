// CustomerPage: one customer and every job they've brought in. /customers/:id

import { Link, useParams } from 'react-router';

import { useApi } from '../hooks/useApi.js';
import { JobList } from '../components/jobs/JobList.jsx';
import { PageError, PageLoading } from '../components/ui/PageStatus.jsx';
import { formatDate } from '../utils/format.js';

export default function CustomerPage() {
  const { id } = useParams();
  const { data, error } = useApi(`/customers/${id}`);

  if (error) return <PageError error={error} notFoundText="This customer" />;
  if (!data) return <PageLoading />;
  const { customer, jobs } = data;

  return (
    <div className="space-y-6">
      <div>
        <Link to="/jobs" className="text-sm font-medium text-ink-500 hover:text-ink-900">
          ← Jobs
        </Link>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">{customer.name}</h1>
        <p className="mt-1 text-sm text-ink-500">
          <a href={`tel:${customer.phone}`} className="hover:underline">
            {customer.phone}
          </a>{' '}
          · Customer since {formatDate(customer.createdAt)}
        </p>
      </div>

      <section className="overflow-hidden rounded-xl bg-white ring-1 ring-ink-200">
        <h2 className="border-b border-ink-100 px-4 py-3 text-sm font-semibold sm:px-6">
          {jobs.length} {jobs.length === 1 ? 'job' : 'jobs'}
        </h2>
        <JobList jobs={jobs} showCustomer={false} />
      </section>
    </div>
  );
}
