// CustomerPage: one customer and every job they've brought in. /customers/:id

import { Link, useParams } from 'react-router';

import { useApi } from '../hooks/useApi.js';
import { JobList } from '../components/jobs/JobList.jsx';
import { PageError, PageLoading } from '../components/ui/PageStatus.jsx';
import { formatDate } from '../utils/format.js';

export default function CustomerPage() {
  const { id } = useParams();
  const { data, error } = useApi(`/customers/${id}`, { liveRefresh: (event) => event.type === 'job' });

  if (error) return <PageError error={error} notFoundText="This customer" />;
  if (!data) return <PageLoading />;
  const { customer, jobs } = data;

  return (
    <div className="space-y-6">
      <div>
        <Link to="/jobs" className="text-sm font-semibold text-brand-700 hover:underline">
          ← Jobs
        </Link>
        <h1 className="mt-2 text-4xl font-bold">{customer.name}</h1>
        <p className="mt-1 flex flex-wrap gap-x-4 text-ink-600">
          <a href={`tel:${customer.phone}`} className="font-bold text-ink-900 underline-offset-4 hover:underline">
            {customer.phone}
          </a>
          <span>Customer since {formatDate(customer.createdAt)}</span>
        </p>
      </div>

      <section className="panel overflow-hidden">
        <h2 className="section-title border-b border-ink-100 px-4 py-3 sm:px-5">
          {jobs.length} {jobs.length === 1 ? 'repair' : 'repairs'} at your shop
        </h2>
        <JobList jobs={jobs} showCustomer={false} />
      </section>
    </div>
  );
}
