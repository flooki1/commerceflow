import apiClient from './client';

export const publicApi = {
  // Existing Order & Invoice endpoints
  getOrder: (orderId: string) => apiClient.get(`/public/orders/${orderId}`),
  submitAddress: (orderId: string, data: {
    full_name: string;
    phone: string;
    city: string;
    address: string;
    postal_code?: string;
    notes?: string;
  }) => apiClient.post(`/public/orders/${orderId}/submit-address`, data),
  scanReceipt: (orderId: string, data: {
    text?: string;
    image_data?: string;
    preset_type?: string;
  }) => apiClient.post(`/public/orders/${orderId}/scan-receipt`, data),
  submitReceipt: (orderId: string, data: {
    reference_number: string;
    method?: string;
    card_last_digits?: string;
    proof_image?: string;
    ocr_data?: any;
  }) => apiClient.post(`/public/orders/${orderId}/submit-receipt`, data),

  // Public Online Storefront endpoints
  getStoreProfile: (workspaceSlug?: string) =>
    apiClient.get('/public/store', { params: { workspace_slug: workspaceSlug } }),
  getStoreCategories: (workspaceSlug?: string) =>
    apiClient.get('/public/store/categories', { params: { workspace_slug: workspaceSlug } }),
  getStoreProducts: (params?: {
    workspace_slug?: string;
    category_id?: string;
    search?: string;
    min_price?: number;
    max_price?: number;
    in_stock_only?: boolean;
    has_discount?: boolean;
    brand?: string;
    sort?: string;
  }) => apiClient.get('/public/store/products', { params }),
  getStoreProduct: (productId: string) => apiClient.get(`/public/store/products/${productId}`),
  getRelatedProducts: (productId: string, limit: number = 4) =>
    apiClient.get(`/public/store/products/${productId}/related`, { params: { limit } }),
  trackOrder: (query: string) => apiClient.get('/public/store/track-order', { params: { query } }),
  getStoreFaqs: (workspaceSlug?: string) =>
    apiClient.get('/public/store/faqs', { params: { workspace_slug: workspaceSlug } }),
  quickOrder: (data: {
    variant_id: string;
    quantity: number;
    full_name: string;
    phone: string;
    city: string;
    address: string;
    postal_code?: string;
    notes?: string;
    workspace_slug?: string;
  }) => apiClient.post('/public/store/quick-order', data),
  validateCoupon: (data: { code: string; subtotal: number }) =>
    apiClient.post('/public/coupons/validate', data),
  cartCheckout: (data: {
    items: { variant_id: string; quantity: number }[];
    full_name: string;
    phone: string;
    city: string;
    address: string;
    postal_code?: string;
    notes?: string;
    coupon_code?: string;
  }) => apiClient.post('/public/store/cart-checkout', data),
  submitReview: (data: {
    author: string;
    city?: string;
    rating: number;
    comment: string;
    product_name?: string;
    workspace_slug?: string;
  }) => apiClient.post('/public/store/reviews', data),
};

