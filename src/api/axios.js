import axios from 'axios';

export const ACCESS_TOKEN_STORAGE_KEY = 'accessToken';

function readStoredToken() {
  try {
    return window.localStorage.getItem(ACCESS_TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

function writeStoredToken(token) {
  try {
    window.localStorage.setItem(ACCESS_TOKEN_STORAGE_KEY, token);
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

function removeStoredToken() {
  try {
    window.localStorage.removeItem(ACCESS_TOKEN_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

let currentAccessToken = readStoredToken();
let refreshPromise = null;
let unauthorizedHandler = null;

export function setAccessToken(token) {
  currentAccessToken = token || null;
  if (currentAccessToken) {
    writeStoredToken(currentAccessToken);
  } else {
    removeStoredToken();
  }
}

export function getAccessToken() {
  if (!currentAccessToken) {
    currentAccessToken = readStoredToken();
  }
  return currentAccessToken;
}

export function clearAccessToken() {
  currentAccessToken = null;
  removeStoredToken();
}

export function registerUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

const rawApiUrl = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
export const API_BASE_URL = rawApiUrl
  ? rawApiUrl.endsWith('/api')
    ? rawApiUrl
    : `${rawApiUrl}/api`
  : '/api';
export const API_ORIGIN = rawApiUrl ? rawApiUrl.replace(/\/api$/, '') : '';

export const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

const AUTH_NO_REFRESH_PATHS = ['/auth/login', '/auth/register', '/auth/refresh', '/auth/logout'];

api.interceptors.request.use(
  (config) => {
    const token = getAccessToken();
    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

export function refreshSession() {
  if (!refreshPromise) {
    refreshPromise = api
      .post('/auth/refresh')
      .then((res) => {
        const newToken = res.data?.data?.accessToken;
        if (!newToken) {
          throw new Error('Refresh did not return an access token');
        }
        setAccessToken(newToken);
        return res.data;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const status = error.response?.status;
    const code = error.response?.data?.code;

    if (status === 403 && code === 'ACCOUNT_DEACTIVATED') {
      clearAccessToken();
      if (unauthorizedHandler) {
        unauthorizedHandler('ACCOUNT_DEACTIVATED');
      }
      return Promise.reject(error);
    }

    const requestUrl = originalRequest?.url || '';
    const isExcludedPath = AUTH_NO_REFRESH_PATHS.some((path) => requestUrl.includes(path));

    if (status === 401 && originalRequest && !originalRequest._retry && !isExcludedPath) {
      originalRequest._retry = true;

      try {
        const refreshed = await refreshSession();
        const freshToken = refreshed?.data?.accessToken;
        originalRequest.headers = originalRequest.headers || {};
        originalRequest.headers.Authorization = `Bearer ${freshToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        clearAccessToken();
        if (unauthorizedHandler) {
          const reason =
            refreshError.response?.data?.code === 'ACCOUNT_DEACTIVATED'
              ? 'ACCOUNT_DEACTIVATED'
              : 'SESSION_EXPIRED';
          unauthorizedHandler(reason);
        }
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);
