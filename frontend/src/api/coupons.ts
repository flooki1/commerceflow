import apiClient from './client';

export interface CouponItem {
  id: string;
  workspace_id: string;
  code: string;
  description?: string;
  discount_type: 'percent' | 'fixed';
  discount_value: number;
  min_subtotal: number;
  max_discount?: number;
  usage_limit?: number;
  used_count: number;
  starts_at?: string;
  expires_at?: string;
  is_active: boolean;
  created_at: string;
}

export interface CouponCreateInput {
  code: string;
  description?: string;
  discount_type: 'percent' | 'fixed';
  discount_value: number;
  min_subtotal?: number;
  max_discount?: number;
  usage_limit?: number;
  starts_at?: string;
  expires_at?: string;
  is_active?: boolean;
}

export const couponsApi = {
  getCoupons: () => apiClient.get<CouponItem[]>('/coupons'),
  createCoupon: (data: CouponCreateInput) => apiClient.post<CouponItem>('/coupons', data),
  updateCoupon: (id: string, data: Partial<CouponCreateInput>) =>
    apiClient.put<CouponItem>(`/coupons/${id}`, data),
  deleteCoupon: (id: string) => apiClient.delete(`/coupons/${id}`),
};
