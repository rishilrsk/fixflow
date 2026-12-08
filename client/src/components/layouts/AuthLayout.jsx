// AuthLayout: the frame around the login and register pages.
// Desktop: a dark brand panel on the left, the form on the right.
// Mobile: just the form, with the logo on top.

import { Outlet } from 'react-router';
import { Logo } from '../Logo.jsx';

const POINTS = [
  { title: 'Every repair, one board', text: 'From intake to pickup, nothing lives on a paper slip again.' },
  { title: 'Customers track it themselves', text: 'A private link shows live status. No more "is it ready?" calls.' },
  { title: 'Approvals without phone tag', text: 'Customers approve the estimate from their phone.' },
];

export function AuthLayout() {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      {/* Brand panel: hidden on small screens */}
      <aside className="relative hidden overflow-hidden bg-ink-900 p-12 text-white lg:flex lg:flex-col">
        {/* Subtle "workshop grid" texture */}
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              'linear-gradient(to right, white 1px, transparent 1px), linear-gradient(to bottom, white 1px, transparent 1px)',
            backgroundSize: '32px 32px',
          }}
        />
        <Logo tone="light" className="relative" />

        <div className="relative mt-auto max-w-md">
          <p className="text-sm font-semibold uppercase tracking-widest text-brand-400">For repair shops</p>
          <h2 className="mt-3 text-3xl font-semibold leading-tight">
            Know where every device is, and let your customers know too.
          </h2>
          <ul className="mt-10 space-y-6">
            {POINTS.map((point) => (
              <li key={point.title} className="flex gap-4">
                <span className="mt-1.5 size-2 shrink-0 rounded-full bg-brand-500" aria-hidden="true" />
                <div>
                  <p className="font-medium">{point.title}</p>
                  <p className="mt-1 text-sm text-ink-300">{point.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </aside>

      {/* Form side */}
      <main className="flex flex-col px-6 py-10 sm:px-12">
        <Logo className="lg:hidden" />
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
