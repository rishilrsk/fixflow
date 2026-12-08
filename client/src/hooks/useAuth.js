// useAuth: a CUSTOM HOOK. Any component can write `const { user, logout } = useAuth();`
// A custom hook is just a function whose name starts with "use" and that calls other hooks.

import { use } from 'react';
import { AuthContext } from '../context/auth-context.js';

export function useAuth() {
  // `use(Context)` is React 19's way to read a context (same as useContext).
  const value = use(AuthContext);
  if (!value) {
    // A clear error beats a confusing "cannot read properties of null" later.
    throw new Error('useAuth must be used inside <AuthProvider>');
  }
  return value;
}
