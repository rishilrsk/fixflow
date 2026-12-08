// auth-context.js: creates the "auth" context object.
//
// A CONTEXT is a way to share a value with every component below a provider,
// without passing it down as props through each level ("prop drilling").
// The value itself is supplied by <AuthProvider> (AuthProvider.jsx).

import { createContext } from 'react';

export const AuthContext = createContext(null);
