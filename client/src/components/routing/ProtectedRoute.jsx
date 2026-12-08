// ProtectedRoute: a "gate" around pages that need a logged-in user.
//
//   loading  → show a spinner (we don't know yet, so don't guess)
//   guest    → send them to /login, remembering where they wanted to go
//   "/" for a visitor → the landing page instead (see below)
//   temporary password → only /change-password (D-128)
//   logged in → render the child route through <Outlet />
//
// ⚠️ This is about USER EXPERIENCE, not security. Anyone can edit the JavaScript
// in their browser. The real protection is `requireAuth` on the server: without
// a valid cookie the API returns no data, whatever React shows (D-024).

import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from '../../hooks/useAuth.js';
import { FullPageSpinner } from '../ui/Spinner.jsx';
import LandingPage from '../../pages/LandingPage.jsx';

export function ProtectedRoute() {
  const { status, user } = useAuth();
  const location = useLocation();

  // The home address "/" is the first page anyone sees. A visitor who isn't
  // logged in gets the landing page there (what FixFlow is), not a login form.
  // While the session check is still running we show it too, instead of a
  // spinner: a logged-in user just sees it for a moment before the dashboard.
  if (location.pathname === '/' && status !== 'authenticated') return <LandingPage />;

  if (status === 'loading') return <FullPageSpinner label="Checking your session…" />;

  if (status === 'guest') {
    // `replace`: don't leave the protected URL in history, so the Back button
    // doesn't bounce the user straight back to the login page.
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  // A technician still on the owner-given password must choose their own first.
  // (The server refuses every other request with 403 anyway; this just takes
  // them straight to the one page that works.)
  if (user.mustChangePassword && location.pathname !== '/change-password') {
    return <Navigate to="/change-password" replace />;
  }

  return <Outlet />; // the matching child route renders here
}
