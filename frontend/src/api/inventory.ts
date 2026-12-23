import apiClient from './client';

export const inventoryApi = {
  list: (params?: Record<string, any>) => apiClient.get('/inventory', { params }),
  get: (variantId: string) => apiClient.get(`/inventory/${variantId}`),
  restock: (variantId: string, quantity: number, note?: string) =>
    apiClient.post('/inventory/restock', { variant_id: variantId, quantity, note }),
  adjust: (variantId: string, quantity: number, note?: string) =>
    apiClient.post('/inventory/adjust', { variant_id: variantId, quantity, note }),
  transactions: (params?: Record<string, any>) =>
    apiClient.get('/inventory/transactions', { params }),
};
