// App.jsx: the map of the app: which URL shows which page.
//
// Routes are NESTED. A parent route without a path (like <GuestRoute />) wraps
// its children: it runs first and renders them through <Outlet />.
//
//   /login, /register  → GuestRoute → AuthLayout → page
//   /, /jobs, /jobs/new, /jobs/:id, /customers/:id, /staff, /parts
//                      → ProtectedRoute → AppLayout → page
//   /change-password   → ProtectedRoute → AuthLayout → page
//   /jobs/:id/slip     → ProtectedRoute → page (no layout: it's for printing)
//   anything else      → NotFoundPage

import { Route, Routes } from 'react-router';

import { GuestRoute } from './components/routing/GuestRoute.jsx';
import { ProtectedRoute } from './components/routing/ProtectedRoute.jsx';
import { AuthLayout } from './components/layouts/AuthLayout.jsx';
import { AppLayout } from './components/layouts/AppLayout.jsx';

import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import JobsPage from './pages/JobsPage.jsx';
import NewJobPage from './pages/NewJobPage.jsx';
import JobDetailPage from './pages/JobDetailPage.jsx';
import CustomerPage from './pages/CustomerPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import TrackingPage from './pages/TrackingPage.jsx';
import StaffPage from './pages/StaffPage.jsx';
import PartsPage from './pages/PartsPage.jsx';
import ChangePasswordPage from './pages/ChangePasswordPage.jsx';
import JobSlipPage from './pages/JobSlipPage.jsx';

export default function App() {
  return (
    <Routes>
      {/* Only for people who are NOT logged in */}
      <Route element={<GuestRoute />}>
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>
      </Route>

      {/* Only for logged-in staff */}
      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="/jobs" element={<JobsPage />} />
          {/* "/jobs/new" is matched before "/jobs/:id": React Router ranks a fixed
              word above a :param, so "new" is never treated as an id. */}
          <Route path="/jobs/new" element={<NewJobPage />} />
          <Route path="/jobs/:id" element={<JobDetailPage />} />
          <Route path="/customers/:id" element={<CustomerPage />} />
          <Route path="/staff" element={<StaffPage />} />
          <Route path="/parts" element={<PartsPage />} />
        </Route>
        {/* The simple centred layout: a technician on a temporary password can't
            use the app's menu yet (every other request is refused until they change it). */}
        <Route element={<AuthLayout />}>
          <Route path="/change-password" element={<ChangePasswordPage />} />
        </Route>
        {/* No layout at all: the printout should be the slip and nothing else. */}
        <Route path="/jobs/:id/slip" element={<JobSlipPage />} />
      </Route>

      {/* Public: customers open this from the link the shop sent them. No guard. */}
      <Route path="/track/:token" element={<TrackingPage />} />

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
