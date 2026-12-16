import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { authService } from '../services/authService';
import { clearStoredToken, getStoredToken, setStoredToken } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sessionError, setSessionError] = useState(false);
  const requestId = useRef(0);

  const loadCurrentUser = useCallback(async () => {
    const id = ++requestId.current;
    setSessionError(false);
    setLoading(true);
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }

    try {
      const res = await authService.getMe();
      if (requestId.current === id && getStoredToken() === token) setUser(res.user);
    } catch (error) {
      if (requestId.current === id && getStoredToken() === token) {
        if ([401,403].includes(error.response?.status)) { clearStoredToken(); setUser(null); }
        else setSessionError(true);
      }
    } finally {
      if (requestId.current === id) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCurrentUser();

    const handleUnauthorized = () => {
      requestId.current++; setLoading(false); setSessionError(false); setUser(null);
    };

    const sync = e => { if (e.key === 'skillswap_token' || e.key === null) { setUser(null); setLoading(true); loadCurrentUser(); } };
    window.addEventListener('storage', sync);
    window.addEventListener('skillswap:unauthorized', handleUnauthorized);
    return () => { window.removeEventListener('storage', sync); window.removeEventListener('skillswap:unauthorized', handleUnauthorized); };
  }, [loadCurrentUser]);

  const login = useCallback(async ({ email, password, rememberMe = false }) => {
    const res = await authService.login({ email, password, rememberMe });
    requestId.current++; setSessionError(false); setLoading(false);
    setStoredToken(res.token, rememberMe);
    setUser(res.user);
    return res.user;
  }, []);

  const register = useCallback(async (payload) => {
    const res = await authService.register(payload);
    requestId.current++; setSessionError(false); setLoading(false);
    setStoredToken(res.token, false);
    setUser(res.user);
    return res.user;
  }, []);

  const logout = useCallback(() => {
    const token = getStoredToken();
    requestId.current++; setSessionError(false); setLoading(false);
    if (token) authService.logout(token).catch(() => {});
    clearStoredToken();
    setUser(null);
  }, []);

  const updateUser = useCallback((nextUser) => {
    setUser(nextUser);
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      sessionError,
      isAuthenticated: Boolean(user),
      isAdmin: user?.role === 'Admin',
      isStudent: user?.role === 'Student',
      login,
      register,
      logout,
      refreshUser: loadCurrentUser,
      updateUser
    }),
    [user, loading, sessionError, login, register, logout, loadCurrentUser, updateUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
