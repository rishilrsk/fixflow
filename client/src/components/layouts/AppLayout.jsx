// AppLayout: the frame around every page for logged-in staff:
// a top bar (logo, shop, user, log out) and the page content below it.

import { useState } from 'react';
import { Link, Outlet } from 'react-router';

import { useAuth } from '../../hooks/useAuth.js';
import { Logo } from '../Logo.jsx';
import { Button } from '../ui/Button.jsx';

export function AppLayout() {
  const { user, shop, logout } = useAuth();
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    await logout(); // AuthProvider sets status to 'guest' → ProtectedRoute sends us to /login
  }

  return (
    <div className="min-h-dvh">
      <header className="border-b border-ink-200 bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:px-6">
          <Link to="/" aria-label="FixFlow home">
            <Logo />
          </Link>

          <span className="hidden h-6 w-px bg-ink-200 sm:block" aria-hidden="true" />
          <span className="hidden truncate text-sm font-medium text-ink-600 sm:block">{shop?.name}</span>

          <div className="ml-auto flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-medium leading-tight">{user?.name}</p>
              <p className="text-xs capitalize text-ink-500">{user?.role}</p>
            </div>
            <Avatar name={user?.name} />
            <Button variant="ghost" onClick={handleLogout} loading={loggingOut}>
              Log out
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <Outlet />
      </main>
    </div>
  );
}

// Initials in a circle: "Ravi Kumar" → "RK"
function Avatar({ name = '' }) {
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join('');
  return (
    <span
      aria-hidden="true"
      className="grid size-9 place-items-center rounded-full bg-brand-100 text-sm font-semibold text-brand-700"
    >
      {initials || '?'}
    </span>
  );
}
