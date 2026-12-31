import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import {
  ACCESS_TOKEN_STORAGE_KEY,
  clearAccessToken,
  getAccessToken,
  refreshSession,
  registerUnauthorizedHandler,
  setAccessToken,
} from '../api/axios';
import { getMeApi, loginApi, logoutApi, registerApi } from '../api/auth.api';

const AuthContext = createContext(null);

const REFRESH_BUFFER_MS = 60 * 1000; // Auto-refresh 1 minute before access token expires

function getTokenExpiryMs(token) {
  if (!token || typeof token !== 'string') return null;
  try {
    const payloadPart = token.split('.')[1];
    if (!payloadPart) return null;
    const base64 = payloadPart.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const json = atob(padded);
    const payload = JSON.parse(json);
    return typeof payload.exp === 'number' ? payload.exp * 1000 : null;
  } catch {
    return null;
  }
}

// Deduplicates the initial session bootstrap across React StrictMode double-effect mounts.
// Only checks session when an access token is present in localStorage, so logged-out
// page refreshes never trigger a 401 /api/auth/refresh call.
let bootstrapSessionPromise = null;

function runInitialBootstrap() {
  const existingToken = getAccessToken();
  if (!existingToken) {
    return Promise.resolve(null);
  }

  if (!bootstrapSessionPromise) {
    bootstrapSessionPromise = (async () => {
      try {
        const meRes = await getMeApi();
        if (meRes?.data?.user) {
          return { user: meRes.data.user, accessToken: getAccessToken() };
        }
      } catch {
        return null;
      }
      return null;
    })();
  }

  return bootstrapSessionPromise;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tokenVersion, setTokenVersion] = useState(0);

  const handleForcedLogout = useCallback((reason) => {
    clearAccessToken();
    bootstrapSessionPromise = null;
    setUser((prevUser) => {
      if (prevUser) {
        if (reason === 'ACCOUNT_DEACTIVATED') {
          toast.error('Your account has been deactivated. Please contact admin.');
        } else {
          toast.error('Your session expired. Please log in again.');
        }
      }
      return null;
    });
  }, []);

  useEffect(() => {
    registerUnauthorizedHandler(handleForcedLogout);
    return () => registerUnauthorizedHandler(null);
  }, [handleForcedLogout]);

  useEffect(() => {
    function handleStorageChange(event) {
      if (event.key === ACCESS_TOKEN_STORAGE_KEY && !event.newValue) {
        clearAccessToken();
        bootstrapSessionPromise = null;
        setUser(null);
      }
    }

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  useEffect(() => {
    let active = true;

    async function bootstrapSession() {
      const result = await runInitialBootstrap();
      if (!active) return;

      if (result?.accessToken && result?.user) {
        setAccessToken(result.accessToken);
        setUser(result.user);
        setTokenVersion((v) => v + 1);
      } else {
        clearAccessToken();
        setUser(null);
      }
      setLoading(false);
    }

    bootstrapSession();

    return () => {
      active = false;
    };
  }, []);

  // Proactive auto-refresh ONLY while the user is logged in
  useEffect(() => {
    if (!user) return undefined;

    const token = getAccessToken();
    const expMs = getTokenExpiryMs(token);
    if (!expMs) return undefined;

    const delayMs = Math.max(5000, expMs - Date.now() - REFRESH_BUFFER_MS);
    let cancelled = false;

    const timerId = window.setTimeout(async () => {
      if (cancelled) return;
      try {
        const refreshed = await refreshSession();
        if (cancelled) return;
        if (refreshed?.data?.user) {
          setUser(refreshed.data.user);
        }
        setTokenVersion((v) => v + 1);
      } catch (err) {
        if (cancelled) return;
        const reason =
          err?.response?.data?.code === 'ACCOUNT_DEACTIVATED'
            ? 'ACCOUNT_DEACTIVATED'
            : 'SESSION_EXPIRED';
        handleForcedLogout(reason);
      }
    }, delayMs);

    return () => {
      cancelled = true;
      window.clearTimeout(timerId);
    };
  }, [user, tokenVersion, handleForcedLogout]);

  const login = useCallback(async (credentials) => {
    const response = await loginApi(credentials);
    const { user: loggedInUser, accessToken } = response.data;
    bootstrapSessionPromise = null;
    setAccessToken(accessToken);
    setUser(loggedInUser);
    setTokenVersion((v) => v + 1);
    return loggedInUser;
  }, []);

  const register = useCallback(async (payload) => {
    const response = await registerApi(payload);
    const { user: registeredUser, accessToken } = response.data;
    bootstrapSessionPromise = null;
    setAccessToken(accessToken);
    setUser(registeredUser);
    setTokenVersion((v) => v + 1);
    return registeredUser;
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutApi();
    } catch {
      // Clear local session state even if network or cookie already expired
    } finally {
      clearAccessToken();
      bootstrapSessionPromise = null;
      setUser(null);
    }
  }, []);

  const refreshUser = useCallback(async () => {
    const response = await getMeApi();
    const freshUser = response.data?.user;
    if (freshUser) {
      setUser(freshUser);
    }
    return freshUser;
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      isAuthenticated: Boolean(user),
      login,
      register,
      logout,
      setUser,
      refreshUser,
    }),
    [user, loading, login, register, logout, refreshUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
