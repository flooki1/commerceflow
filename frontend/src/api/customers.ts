import apiClient from './client';

export const customersApi = {
  list: (params?: Record<string, any>) =>
    apiClient.get('/customers', { params }),

  get: (id: string) => apiClient.get(`/customers/${id}`),

  create: (data: any) => apiClient.post('/customers', data),

  update: (id: string, data: any) => apiClient.put(`/customers/${id}`, data),

  delete: (id: string) => apiClient.delete(`/customers/${id}`),

  timeline: (id: string) => apiClient.get(`/customers/${id}/timeline`),

  addTag: (id: string, tagId: string) =>
    apiClient.post(`/customers/${id}/tags`, null, { params: { tag_id: tagId } }),

  removeTag: (id: string, tagId: string) =>
    apiClient.delete(`/customers/${id}/tags/${tagId}`),
};
