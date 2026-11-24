import { api } from './apiClient.js';

export const authService = {
  me: () => api.get('/auth/me').then((response) => response.data.data.user),
  login: (payload) => api.post('/auth/login', payload).then((response) => response.data.data.user),
  signup: (payload) => api.post('/auth/signup', payload).then((response) => response.data.data.user),
  logout: () => api.post('/auth/logout'),
};
