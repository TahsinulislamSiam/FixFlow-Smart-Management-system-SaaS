import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { api, tokenStore } from '../lib/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState('loading'); // loading | ready
  const [error, setError] = useState(null);
  const [sessionEnded, setSessionEnded] = useState(false);

  /**
   * Bumped by every login/register/logout. An in-flight `/auth/me` check that
   * started in an older generation must never touch the state afterwards —
   * otherwise a slow bootstrap could clear the token a fresh sign-in just
   * stored, and the user would be thrown back to the login screen.
   */
  const generation = useRef(0);

  const bootstrap = useCallback(async () => {
    const mine = ++generation.current;
    if (!tokenStore.get()) {
      setUser(null);
      setStatus('ready');
      return;
    }
    try {
      const { user: me } = await api.me();
      if (mine !== generation.current) return;
      setUser(me);
      setSessionEnded(false);
    } catch (caught) {
      if (mine !== generation.current) return;
      // Only a rejected token means the session is really over. A network blip
      // or a restarting API used to delete a perfectly good token here, which
      // looked like "I signed in but got thrown out again".
      if (caught?.status === 401 || caught?.status === 403) {
        tokenStore.clear();
        setUser(null);
        setSessionEnded(true);
      } else {
        setUser(null);
      }
    } finally {
      if (mine === generation.current) setStatus('ready');
    }
  }, []);

  useEffect(() => {
    bootstrap();
  }, [bootstrap]);

  const login = useCallback(async (email, password, portal) => {
    setError(null);
    const result = await api.login(email, password, portal);
    // Invalidate any bootstrap still in flight before storing the new session.
    generation.current += 1;
    tokenStore.set(result.token);
    setUser(result.user);
    setSessionEnded(false);
    setStatus('ready');
    return result.user;
  }, []);

  const register = useCallback(async (input) => {
    setError(null);
    const result = await api.register(input);
    generation.current += 1;
    tokenStore.set(result.token);
    setUser(result.user);
    setSessionEnded(false);
    setStatus('ready');
    return result.user;
  }, []);

  const logout = useCallback(() => {
    generation.current += 1;
    tokenStore.clear();
    setUser(null);
    setSessionEnded(false);
    setStatus('ready');
  }, []);

  const updateProfile = useCallback(async (input) => {
    const { user: updated } = await api.updateMe(input);
    setUser(updated);
    return updated;
  }, []);

  const value = useMemo(
    () => ({
      user,
      status,
      error,
      setError,
      /** True when the stored session was rejected (expired token, wiped DB). */
      sessionEnded,
      isAuthenticated: Boolean(user),
      isManager: user?.role === 'ADMIN' || user?.role === 'MANAGER',
      isAdmin: user?.role === 'ADMIN',
      isTechnician: user?.role === 'TECHNICIAN',
      isRequester: user?.role === 'REQUESTER',
      login,
      register,
      logout,
      updateProfile,
      refresh: bootstrap,
    }),
    [user, status, error, sessionEnded, login, register, logout, updateProfile, bootstrap],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>');
  return context;
}

/** Route guard: redirects to /login (or / if the role is wrong). */
export function RequireAuth({ children, roles }) {
  const { isAuthenticated, status, user } = useAuth();
  const location = useLocation();

  if (status === 'loading') {
    return (
      <div className="flex h-full min-h-screen items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-brand-500/30 border-t-brand-400" />
          <p className="text-sm text-ink-300">Loading your workspace…</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: `${location.pathname}${location.search ?? ''}` }}
      />
    );
  }
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}
