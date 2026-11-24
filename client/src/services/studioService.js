import { api } from './apiClient.js';

export const studioService = {
  health: () => api.get('/health').then((response) => response.data.data),
  generate: (payload) => api.post('/thumbnails/generate', payload).then((response) => response.data.data),
  remove: (id) => api.delete(`/thumbnails/${id}`),
};
