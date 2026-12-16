import axios from 'axios';

const TOKEN_KEY = 'skillswap_token';

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token, rememberMe = false) {
  clearStoredToken();
  if (rememberMe) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    sessionStorage.setItem(TOKEN_KEY, token);
  }
}

export function clearStoredToken() {
  localStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(TOKEN_KEY);
}

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json'
  }
});

api.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const requestUrl = error.config?.url || '';
      const sent = error.config?.headers?.Authorization;
      const current = getStoredToken();
      if (current && sent === `Bearer ${current}` && !requestUrl.includes('/auth/login') && !requestUrl.includes('/auth/register')) {
        clearStoredToken();
        window.dispatchEvent(new CustomEvent('skillswap:unauthorized'));
      }
    }
    return Promise.reject(error);
  }
);

export default api;
