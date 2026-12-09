// AppLayout: the frame around every page for logged-in staff:
// a top bar (logo, shop, user, log out) and the page content below it.

import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router';

import { useAuth } from '../../hooks/useAuth.js';
import { Logo } from '../Logo.jsx';
import { Button } from '../ui/Button.jsx';
import { LiveProvider } from '../../context/LiveProvider.jsx';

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

          <span className="hidden h-6 w-px bg-ink-200 lg:block" aria-hidden="true" />
          <span className="hidden max-w-40 truncate text-sm font-semibold text-ink-600 lg:block">{shop?.name}</span>

          <nav className="flex h-full items-stretch gap-0.5 sm:ml-2 sm:gap-1" aria-label="Main">
            <HeaderLink to="/" end>
              Dashboard
            </HeaderLink>
            <HeaderLink to="/jobs">Jobs</HeaderLink>
            <HeaderLink to="/parts">Parts</HeaderLink>
            {user?.role === 'owner' && <HeaderLink to="/staff">Staff</HeaderLink>}
          </nav>

          <div className="ml-auto flex items-center gap-1 sm:gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-bold leading-tight">{user?.name}</p>
              <p className="text-xs capitalize text-ink-500">{user?.role}</p>
            </div>
            <Avatar name={user?.name} />
            <Button variant="ghost" onClick={handleLogout} loading={loggingOut} className="whitespace-nowrap !px-2 sm:!px-4">
              Log out
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
        {/* One live connection for every staff page (Phase 7). */}
        <LiveProvider ticketPath="/live/ticket">
          <Outlet />
        </LiveProvider>
      </main>
    </div>
  );
}

// NavLink knows whether its page is open, and adds aria-current="page" for screen readers.
// `end` on "/" stops it matching every URL (every path starts with "/").
// The open page gets a thick yellow bar along the bottom of the header.
function HeaderLink(props) {
  return (
    <NavLink
      className={({ isActive }) =>
        `flex items-center px-1.5 text-[0.875rem] font-bold transition-colors sm:px-3 sm:text-sm ${
          isActive
            ? 'text-ink-900 shadow-[inset_0_-4px_0_var(--color-tag-400)]'
            : 'text-ink-500 hover:text-ink-900 hover:shadow-[inset_0_-4px_0_var(--color-ink-200)]'
        }`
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
      className="hidden size-9 place-items-center rounded-full bg-brand-600 text-sm font-bold text-white sm:grid"
    >
      {initials || '?'}
    </span>
  );
}
