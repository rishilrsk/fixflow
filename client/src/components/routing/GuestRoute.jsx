// GuestRoute: the opposite gate, for /login and /register.
// A logged-in user has no reason to see them, so send them on, either to
// the page they originally asked for (saved by ProtectedRoute) or to the dashboard.
//
// This also handles the redirect AFTER a successful login: the moment status
// becomes 'authenticated', this component re-renders and navigates away.

import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from '../../hooks/useAuth.js';
import { FullPageSpinner } from '../ui/Spinner.jsx';

export function GuestRoute() {
  const { status } = useAuth();
  const location = useLocation();

  if (status === 'loading') return <FullPageSpinner />;

  if (status === 'authenticated') {
    // Only an in-app path we saved ourselves, never a full URL from outside,
    // so this can't be abused to redirect users to another website.
    const destination = location.state?.from?.pathname || '/';
    return <Navigate to={destination} replace />;
  }

  return <Outlet />;
}
