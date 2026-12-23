import apiClient from './client';

export const productsApi = {
  list: (params?: Record<string, any>) => apiClient.get('/products', { params }),
  get: (id: string) => apiClient.get(`/products/${id}`),
  create: (data: any) => apiClient.post('/products', data),
  update: (id: string, data: any) => apiClient.put(`/products/${id}`, data),
  delete: (id: string) => apiClient.delete(`/products/${id}`),
  getVariants: (id: string) => apiClient.get(`/products/${id}/variants`),
  addVariant: (id: string, data: any) => apiClient.post(`/products/${id}/variants`, data),
  updateVariant: (productId: string, variantId: string, data: any) =>
    apiClient.put(`/products/${productId}/variants/${variantId}`, data),
  deleteVariant: (productId: string, variantId: string) =>
    apiClient.delete(`/products/${productId}/variants/${variantId}`),
  // Categories
  getCategories: () => apiClient.get('/products/categories'),
  createCategory: (data: { name: string; slug?: string; parent_id?: string }) =>
    apiClient.post('/products/categories', data),
  updateCategory: (id: string, data: { name?: string; slug?: string; parent_id?: string }) =>
    apiClient.put(`/products/categories/${id}`, data),
  deleteCategory: (id: string) => apiClient.delete(`/products/categories/${id}`),
};
