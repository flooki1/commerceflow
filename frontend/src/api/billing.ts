import { apiClient } from './client';

export interface PlanFeature {
  id: string;
  name: string;
  badge: string;
  description: string;
  price_monthly: number;
  price_yearly: number;
  discount_percent?: number;
  max_orders: number;
  max_team_members: number;
  max_instagram_accounts: number;
  direct_quota: string;
  features: string[];
  is_popular: boolean;
}

export interface BillingStatus {
  current_plan: string;
  plan_title: string;
  plan_badge: string;
  is_active: boolean;
  days_remaining: number;
  expires_at: string | null;
  orders_used: number;
  orders_limit: number;
  orders_percent: number;
  automations_used: number;
  automations_limit: string;
  team_members_count: number;
  team_members_limit: number;
  billing_cycle: string;
  gateway: string;
}

export interface InvoiceItem {
  id: string;
  invoice_number: string;
  plan: string;
  plan_name: string;
  cycle: string;
  amount: number;
  created_at: string;
  status: string;
  status_title: string;
  gateway: string;
  tracking_code: string;
}

export const billingApi = {
  getPlans: () => apiClient.get<{ plans: PlanFeature[] }>('/billing/plans'),
  getStatus: () => apiClient.get<BillingStatus>('/billing/status'),
  getInvoices: () => apiClient.get<{ invoices: InvoiceItem[] }>('/billing/invoices'),
  upgrade: (payload: { plan: string; cycle: string; gateway?: string }) =>
    apiClient.post('/billing/upgrade', payload),
};
