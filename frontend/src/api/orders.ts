import apiClient from './client';

export const ordersApi = {
  list: (params?: Record<string, any>) => apiClient.get('/orders', { params }),
  get: (id: string) => apiClient.get(`/orders/${id}`),
  create: (data: any) => apiClient.post('/orders', data),
  updateStatus: (id: string, data: { status: string; notes?: string; tracking_code?: string; shipping_carrier?: string }) =>
    apiClient.put(`/orders/${id}/status`, data),
  addPayment: (id: string, data: { amount: string; method?: string; reference_number?: string }) =>
    apiClient.post(`/orders/${id}/payment`, data),
  confirmPayment: (id: string, paymentId: string) =>
    apiClient.post(`/orders/${id}/confirm-payment`, null, { params: { payment_id: paymentId } }),
  verifyReceipt: (id: string, paymentId: string) =>
    apiClient.post(`/orders/${id}/verify-receipt/${paymentId}`),
  rejectReceipt: (id: string, paymentId: string, reason?: string) =>
    apiClient.post(`/orders/${id}/reject-receipt/${paymentId}`, { reason }),
  timeline: (id: string) => apiClient.get(`/orders/${id}/timeline`),
  bulkStatus: (orderIds: string[], status: string, carrier = 'شرکت ملی پست', notes?: string) =>
    apiClient.post('/orders/bulk-status', {
      order_ids: orderIds,
      status,
      shipping_carrier: carrier,
      notes,
    }),
  dispatchTracking: (orderId: string, data: { tracking_code: string; shipping_carrier?: string; notify_telegram?: boolean; notify_sms?: boolean }) =>
    apiClient.post(`/orders/${orderId}/dispatch-tracking`, data),
  bulkTrackingUpload: (data: { items: { order_number?: string; order_id?: string; tracking_code: string; shipping_carrier?: string }[]; notify_telegram?: boolean; notify_sms?: boolean }) =>
    apiClient.post('/orders/bulk-tracking-upload', data),
  getAbandonedCarts: () => apiClient.get('/orders/abandoned-carts'),
  recoverAbandonedCarts: (data: { target_ids: string[]; discount_code?: string; discount_percent?: number; notify_telegram?: boolean; notify_sms?: boolean; custom_message?: string }) =>
    apiClient.post('/orders/abandoned-carts/recover', data),
};

