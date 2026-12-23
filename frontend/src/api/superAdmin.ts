import apiClient from './client';

export interface MasterVerifyPayload {
  username_or_email: string;
  password: string;
  security_pin: string;
}

export interface TicketFilterParams {
  status_filter?: string;
  category?: string;
  priority?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface TicketReplyPayload {
  content: string;
  new_status?: string;
  is_internal_note?: boolean;
}

export interface TicketUpdatePayload {
  status?: string;
  priority?: string;
  assigned_admin_id?: string;
  admin_notes?: string;
}

export interface TicketCreatePayload {
  workspace_id: string;
  subject: string;
  category?: string;
  priority?: string;
  initial_message: string;
}

export const superAdminApi = {
  // Master Security Gate
  verifyMasterVault: (data: MasterVerifyPayload) =>
    apiClient.post('/admin/auth/verify-master', data),

  getOverview: () => apiClient.get('/admin/overview'),

  listWorkspaces: (params?: { search?: string; plan?: string; page?: number; limit?: number }) =>
    apiClient.get('/admin/workspaces', { params }),

  toggleWorkspaceActive: (workspaceId: string) =>
    apiClient.post(`/admin/workspaces/${workspaceId}/toggle-active`),

  updateSubscription: (
    workspaceId: string,
    data: {
      plan: string;
      days_to_add?: number;
      plan_expires_at?: string;
      is_active?: boolean;
      notes?: string;
    }
  ) => apiClient.put(`/admin/workspaces/${workspaceId}/subscription`, data),

  impersonate: (workspaceId: string) =>
    apiClient.post(`/admin/workspaces/${workspaceId}/impersonate`),

  resetInstagram: (workspaceId: string) =>
    apiClient.post(`/admin/workspaces/${workspaceId}/reset-instagram`),

  // Operator Live Takeover
  listOperatorConversations: (params?: {
    workspace_id?: string;
    filter_type?: string;
    page?: number;
    limit?: number;
  }) => apiClient.get('/admin/operator/conversations', { params }),

  getConversationMessages: (conversationId: string) =>
    apiClient.get(`/admin/operator/conversations/${conversationId}/messages`),

  takeoverConversation: (conversationId: string, botActive: boolean) =>
    apiClient.post(`/admin/operator/conversations/${conversationId}/takeover`, {
      bot_active: botActive,
    }),

  sendOperatorMessage: (conversationId: string, content: string) =>
    apiClient.post(`/admin/operator/conversations/${conversationId}/send`, { content }),

  // Support Ticketing System & Helpdesk
  listTickets: (params?: TicketFilterParams) =>
    apiClient.get('/admin/tickets', { params }),

  getTicketDetail: (ticketId: string) =>
    apiClient.get(`/admin/tickets/${ticketId}`),

  replyTicket: (ticketId: string, data: TicketReplyPayload) =>
    apiClient.post(`/admin/tickets/${ticketId}/reply`, data),

  updateTicketStatus: (ticketId: string, data: TicketUpdatePayload) =>
    apiClient.put(`/admin/tickets/${ticketId}/status`, data),

  createTicket: (data: TicketCreatePayload) =>
    apiClient.post('/admin/tickets/create', data),

  // Customer Diagnostics Toolbox
  testSmsDiagnostic: (data: { workspace_id: string; phone: string; message?: string }) =>
    apiClient.post('/admin/diagnostics/test-sms', data),

  testTelegramBotDiagnostic: (data: { workspace_id: string }) =>
    apiClient.post('/admin/diagnostics/test-telegram-bot', data),

  getSystemTelemetry: () =>
    apiClient.get('/admin/diagnostics/system-telemetry'),
};
