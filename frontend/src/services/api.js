import axios from 'axios';
import { formatErrorMessage } from '../utils/errorHelper';

const baseURL = import.meta.env.VITE_API_URL || '/api';

export const api = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Attach Authorization Bearer token to every request
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('brainsync_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response error handler
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Normalize error payload so error.response.data.error is always a user-readable string
    if (error.response && error.response.data) {
      const data = error.response.data;
      if (typeof data.error === 'object' && data.error !== null) {
        data.error = data.error.message || data.error.code || 'Server processing error';
      } else if (!data.error && typeof data.message === 'string') {
        data.error = data.message;
      }
    }

    if (error.response && error.response.status === 401) {
      const isAuthCheck = error.config?.url?.includes('/auth/me');
      if (!isAuthCheck) {
        localStorage.removeItem('brainsync_token');
        localStorage.removeItem('brainsync_user');
        if (
          window.location.pathname !== '/login' &&
          window.location.pathname !== '/register' &&
          window.location.pathname !== '/'
        ) {
          window.location.href = '/login';
        }
      }
    }
    return Promise.reject(error);
  }
);

export default api;
