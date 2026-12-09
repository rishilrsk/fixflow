// AuthProvider.jsx: owns the app's login state and shares it via AuthContext.
//
// status is one of:
//   'loading'        → we're still asking the server "is someone logged in?"
//   'authenticated'  → user and shop are known
//   'guest'          → nobody is logged in
//
// Why a 'loading' state? On page refresh React starts with no user. Without it,
// the app would flash the login page for a split second before /me answers.

import { useCallback, useEffect, useMemo, useState } from 'react';

import { AuthContext } from './auth-context.js';
import { setUnauthorizedHandler } from '../api/client.js';
import { loginRequest, logoutAllRequest, logoutRequest, meRequest, registerRequest } from '../api/auth.js';

export function AuthProvider({ children }) {
  const [status, setStatus] = useState('loading');
  const [user, setUser] = useState(null);
  const [shop, setShop] = useState(null);

  // Small helpers so state always changes together.
  const signIn = useCallback((nextUser, nextShop) => {
    setUser(nextUser);
    setShop(nextShop);
    setStatus('authenticated');
  }, []);

  const signOutLocally = useCallback(() => {
    setUser(null);
    setShop(null);
    setStatus('guest');
  }, []);

  // ── On first load: ask the server who we are ───────────────────────
  // The login cookie is httpOnly, so JavaScript can't look at it directly.
  // The only way to know if we're logged in is to ask: GET /api/auth/me.
  useEffect(() => {
    let ignore = false; // set to true if this effect is cleaned up before /me answers

    meRequest()
      .then(({ user, shop }) => {
        if (!ignore) signIn(user, shop);
      })
      .catch(() => {
        if (!ignore) signOutLocally();
      });

    // CLEANUP: runs if the component unmounts (and, in StrictMode, between the
    // two development runs). It stops a late answer from updating stale state.
    return () => {
      ignore = true;
    };
  }, [signIn, signOutLocally]);

  // ── If any later request says 401, the session has ended ──────────
  useEffect(() => {
    setUnauthorizedHandler(signOutLocally);
    return () => setUnauthorizedHandler(null);
  }, [signOutLocally]);

  // ── Actions the pages call ─────────────────────────────────────────
  const login = useCallback(
    async (credentials) => {
      const { user, shop } = await loginRequest(credentials);
      signIn(user, shop);
    },
    [signIn]
  );

  const register = useCallback(
    async (form) => {
      const { user, shop } = await registerRequest(form);
      signIn(user, shop);
    },
    [signIn]
  );

  const logout = useCallback(async () => {
    try {
      await logoutRequest();
    } finally {
      // Even if the request fails (e.g. offline), forget the user locally.
      signOutLocally();
    }
  }, [signOutLocally]);

  // "Log out of all devices". Unlike logout(), a failure is reported to the
  // page: if the request didn't reach the server, the other devices are NOT
  // logged out, and the user must know that.
  const logoutEverywhere = useCallback(async () => {
    await logoutAllRequest();
    signOutLocally();
  }, [signOutLocally]);

  // After a password change the server sends the updated user
  // (mustChangePassword: false). The shop doesn't change.
  const updateUser = useCallback((nextUser) => setUser(nextUser), []);

  // useMemo: only build a new object when something actually changed, so
  // components using the context don't re-render for no reason.
  const value = useMemo(
    () => ({ status, user, shop, login, register, logout, logoutEverywhere, updateUser }),
    [status, user, shop, login, register, logout, logoutEverywhere, updateUser]
  );

  // React 19: a context object can be rendered directly as its provider.
  return <AuthContext value={value}>{children}</AuthContext>;
}
