import axios from 'axios';

export class ApiError extends Error {
  constructor(message, info = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = info.status ?? 0;
    this.code = info.code ?? 'UNKNOWN';
    this.details = info.details;
  }
}

const baseURL = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '');

export const api = axios.create({
  baseURL,
  withCredentials: true,
  timeout: 150_000,
  headers: { Accept: 'application/json' },
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status ?? 0;
    const payload = error.response?.data;
    const requestUrl = String(error.config?.url ?? '');

    if (status === 401 && !requestUrl.startsWith('/auth/')) {
      window.dispatchEvent(new Event('thumbforge:unauthorized'));
    }

    if (error.code === 'ECONNABORTED') {
      return Promise.reject(
        new ApiError('The request took too long. Please try again.', { code: 'TIMEOUT' }),
      );
    }

    const message =
      payload?.message ||
      (status
        ? `The request failed (${status}).`
        : 'Cannot reach the server. Check your connection and try again.');

    return Promise.reject(
      new ApiError(message, { status, code: payload?.code, details: payload?.errors }),
    );
  },
);
