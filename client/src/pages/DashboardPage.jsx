// DashboardPage: the home screen after logging in.
// For now it greets the user and shows the shop. Job stats and the repair
// board are added as those features are built.

import { useAuth } from '../hooks/useAuth.js';

function greeting(date = new Date()) {
  const hour = date.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

const NEXT_UP = [
  { title: 'Log your first repair', text: 'Customer, device, problem and photos, with a printable job slip.' },
  { title: 'Move it through the workflow', text: 'Diagnosing, awaiting approval, in repair, ready for pickup.' },
  { title: 'Share the tracking link', text: 'Your customer follows the status without calling.' },
];

export default function DashboardPage() {
  const { user, shop } = useAuth();
  const firstName = user?.name.split(' ')[0];

  return (
    <div className="space-y-8">
      <div>
        <p className="text-sm font-medium text-ink-500">{shop?.name}</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
          {greeting()}, {firstName}
        </h1>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Empty state: honest about what exists today */}
        <section className="rounded-xl bg-white p-6 ring-1 ring-ink-200 lg:col-span-2 sm:p-8">
          <h2 className="font-semibold">Your workshop is ready</h2>
          <p className="mt-1 text-sm text-ink-500">
            No repairs yet. Job tracking is the next feature being built. Here's what it will do:
          </p>
          <ol className="mt-6 space-y-5">
            {NEXT_UP.map((step, index) => (
              <li key={step.title} className="flex gap-4">
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-ink-100 text-xs font-semibold text-ink-600">
                  {index + 1}
                </span>
                <div>
                  <p className="text-sm font-medium">{step.title}</p>
                  <p className="mt-0.5 text-sm text-ink-500">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* Shop card */}
        <section className="rounded-xl bg-ink-900 p-6 text-white sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-widest text-brand-400">Shop</p>
          <h2 className="mt-2 text-lg font-semibold">{shop?.name}</h2>
          <dl className="mt-6 space-y-4 text-sm">
            <div>
              <dt className="text-ink-300">Phone</dt>
              <dd className="mt-0.5">{shop?.phone || 'Not added yet'}</dd>
            </div>
            <div>
              <dt className="text-ink-300">Owner</dt>
              <dd className="mt-0.5">{user?.name}</dd>
            </div>
            <div>
              <dt className="text-ink-300">Login email</dt>
              <dd className="mt-0.5 break-all">{user?.email}</dd>
            </div>
          </dl>
        </section>
      </div>
    </div>
  );
}
