import apiClient from './client';

export const templatesApi = {
  list: (category?: string) => apiClient.get('/templates', { params: { category } }),
  create: (data: { name: string; category?: string; content: string }) =>
    apiClient.post('/templates', data),
  delete: (id: string) => apiClient.delete(`/templates/${id}`),
};
