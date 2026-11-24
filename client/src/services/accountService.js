import { api } from './apiClient.js';

export const accountService = {
  overview: () => api.get('/account').then((response) => response.data.data.account),
};
