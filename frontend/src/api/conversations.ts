import apiClient from './client';

export const conversationsApi = {
  list: (params?: Record<string, any>) => apiClient.get('/conversations', { params }),
  get: (id: string) => apiClient.get(`/conversations/${id}`),
  getMessages: (id: string) => apiClient.get(`/conversations/${id}/messages`),
  sendMessage: (id: string, content: string, message_type: string = 'text') =>
    apiClient.post(`/conversations/${id}/messages`, { content, message_type }),
  updateStatus: (id: string, status: string) =>
    apiClient.put(`/conversations/${id}/status`, { status }),
  updateTags: (id: string, tags: string[]) =>
    apiClient.put(`/conversations/${id}/tags`, { tags }),
  updateInternalNotes: (id: string, notes: string) =>
    apiClient.put(`/conversations/${id}/internal-notes`, { notes }),
  suggestReply: (id: string) =>
    apiClient.post(`/conversations/${id}/suggest-reply`),
  createQuickOrder: (id: string, data: {
    product_name: string;
    variant_info?: string;
    unit_price: number;
    quantity?: number;
    shipping_fee?: number;
    discount_amount?: number;
    notes?: string;
  }) => apiClient.post(`/conversations/${id}/quick-order`, data),
};
