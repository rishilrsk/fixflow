// AppLayout: the frame around every page for logged-in staff:
// a top bar (logo, shop, user, log out) and the page content below it.

import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router';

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
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-3 sm:gap-4 sm:px-6">
          <Link to="/" aria-label="FixFlow home">
            <Logo compact />
          </Link>

          <span className="hidden h-6 w-px bg-ink-200 sm:block" aria-hidden="true" />
          <span className="hidden truncate text-sm font-medium text-ink-600 sm:block">{shop?.name}</span>

          <nav className="flex items-center gap-0.5 sm:gap-1" aria-label="Main">
            <HeaderLink to="/" end>
              Dashboard
            </HeaderLink>
            <HeaderLink to="/jobs">Jobs</HeaderLink>
            <HeaderLink to="/parts">Parts</HeaderLink>
            {user?.role === 'owner' && <HeaderLink to="/staff">Staff</HeaderLink>}
          </nav>

          <div className="ml-auto flex items-center gap-1 sm:gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-medium leading-tight">{user?.name}</p>
              <p className="text-xs capitalize text-ink-500">{user?.role}</p>
            </div>
            <Avatar name={user?.name} />
            <Button variant="ghost" onClick={handleLogout} loading={loggingOut} className="whitespace-nowrap">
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

// NavLink knows whether its page is open, and adds aria-current="page" for screen readers.
// `end` on "/" stops it matching every URL (every path starts with "/").
function HeaderLink(props) {
  return (
    <NavLink
      className={({ isActive }) =>
        `rounded-lg px-2 py-2 text-sm font-medium sm:px-3 ${isActive ? 'bg-ink-100 text-ink-900' : 'text-ink-500 hover:text-ink-900'}`
      }
      {...props}
    />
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
      className="hidden size-9 place-items-center rounded-full sm:grid bg-brand-100 text-sm font-semibold text-brand-700"
    >
      {initials || '?'}
    </span>
  );
}
