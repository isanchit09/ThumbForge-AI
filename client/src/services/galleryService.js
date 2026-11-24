import { api } from './apiClient.js';

export const galleryService = {
  list: ({ page = 1, limit = 24 } = {}) =>
    api.get('/thumbnails', { params: { page, limit } }).then((response) => response.data.data),
  remove: (id) => api.delete(`/thumbnails/${id}`),
};
