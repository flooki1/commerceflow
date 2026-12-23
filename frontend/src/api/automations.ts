import apiClient from './client';

export const automationsApi = {
  list: () => apiClient.get('/automations'),
  get: (id: string) => apiClient.get(`/automations/${id}`),
  meta: () => apiClient.get('/automations/meta'),
  create: (data: any) => apiClient.post('/automations', data),
  update: (id: string, data: any) => apiClient.put(`/automations/${id}`, data),
  toggle: (id: string) => apiClient.post(`/automations/${id}/toggle`),
  delete: (id: string) => apiClient.delete(`/automations/${id}`),
};
