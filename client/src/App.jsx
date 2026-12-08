// App.jsx: the map of the app: which URL shows which page.
//
// Routes are NESTED. A parent route without a path (like <GuestRoute />) wraps
// its children: it runs first and renders them through <Outlet />.
//
//   /login, /register  → GuestRoute → AuthLayout → page
//   /                  → ProtectedRoute → AppLayout → DashboardPage
//   anything else      → NotFoundPage

import { Route, Routes } from 'react-router';

import { GuestRoute } from './components/routing/GuestRoute.jsx';
import { ProtectedRoute } from './components/routing/ProtectedRoute.jsx';
import { AuthLayout } from './components/layouts/AuthLayout.jsx';
import { AppLayout } from './components/layouts/AppLayout.jsx';

import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';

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
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
