import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  emitDataChange, getMe, login as apiLogin, logout as apiLogout, onUnauthorized,
} from '../api';

// Who is logged in, from the server's session cookie (GET /api/auth/me on start).
// status: 'loading' | 'in' | 'out' | 'error'. reason: why we are 'out' ('expired' after a 401).
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [state, setState] = useState({ status: 'loading', account: null, error: null, reason: null });

  // Asks the server who is logged in (the cookie decides).
  const check = useCallback(() => getMe().then(
    (account) => setState({ status: account ? 'in' : 'out', account, error: null, reason: null }),
    (error) => setState({ status: 'error', account: null, error, reason: null }),
  ), []);

  useEffect(() => { check(); }, [check]); // state starts as 'loading'

  // "Try again" after the API could not be reached.
  const retry = useCallback(() => {
    setState({ status: 'loading', account: null, error: null, reason: null });
    return check();
  }, [check]);

  // Any 401 from the API: the session expired or was ended elsewhere.
  useEffect(() => onUnauthorized(() => {
    setState((s) => (s.status === 'in' ? { status: 'out', account: null, error: null, reason: 'expired' } : s));
  }), []);

  const login = useCallback(async (identifier, password) => {
    const account = await apiLogin(identifier, password);
    emitDataChange({ reset: true }); // nothing from a previous session may stay on screen
    setState({ status: 'in', account, error: null, reason: null });
    return account;
  }, []);

  const logout = useCallback(async () => {
    try { await apiLogout(); } catch { /* the cookie is cleared server-side; go to login regardless */ }
    emitDataChange({ reset: true });
    setState({ status: 'out', account: null, error: null, reason: null });
  }, []);

  const value = useMemo(() => ({
    status: state.status,
    error: state.error,
    reason: state.reason,
    role: state.account?.role ?? null,
    user: state.account?.user ?? null,
    login, logout, retry,
  }), [state, login, logout, retry]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
