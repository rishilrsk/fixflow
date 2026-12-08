// ProtectedRoute: a "gate" around pages that need a logged-in user.
//
//   loading  → show a spinner (we don't know yet, so don't guess)
//   guest    → send them to /login, remembering where they wanted to go
//   logged in → render the child route through <Outlet />
//
// ⚠️ This is about USER EXPERIENCE, not security. Anyone can edit the JavaScript
// in their browser. The real protection is `requireAuth` on the server: without
// a valid cookie the API returns no data, whatever React shows (D-024).

import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from '../../hooks/useAuth.js';
import { FullPageSpinner } from '../ui/Spinner.jsx';

export function ProtectedRoute() {
  const { status } = useAuth();
  const location = useLocation();

  if (status === 'loading') return <FullPageSpinner label="Checking your session…" />;

  if (status === 'guest') {
    // `replace`: don't leave the protected URL in history, so the Back button
    // doesn't bounce the user straight back to the login page.
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <Outlet />; // the matching child route renders here
}
