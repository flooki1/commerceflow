import apiClient from './client';

export const campaignsApi = {
  list: () => apiClient.get('/campaigns'),
  create: (data: { name: string; target_segment: string; message_content: string }) =>
    apiClient.post('/campaigns', data),
};

export const reportsApi = {
  exportCustomers: () =>
    apiClient.get('/reports/export/customers', {
      responseType: 'blob',
    }),
  exportOrders: () =>
    apiClient.get('/reports/export/orders', {
      responseType: 'blob',
    }),
  exportTax: () =>
    apiClient.get('/reports/export/tax', {
      responseType: 'blob',
    }),
  exportInventory: () =>
    apiClient.get('/reports/export/inventory', {
      responseType: 'blob',
    }),
  getFinancialSummary: (period: string = 'monthly') =>
    apiClient.get('/reports/financial-summary', { params: { period } }),
  getRfmAnalysis: () =>
    apiClient.get('/reports/rfm-analysis'),
  getChannelRoi: () =>
    apiClient.get('/reports/channel-roi'),
  exportCustomersUrl: (token?: string) =>
    `${apiClient.defaults.baseURL}/reports/export/customers${token ? `?token=${encodeURIComponent(token)}` : ''}`,
  exportOrdersUrl: (token?: string) =>
    `${apiClient.defaults.baseURL}/reports/export/orders${token ? `?token=${encodeURIComponent(token)}` : ''}`,
};

export const settingsApi = {
  get: () => apiClient.get('/settings'),
  updateWorkspace: (data: { name: string; phone?: string; currency?: string }) =>
    apiClient.put('/settings/workspace', data),
  toggleInstagram: () => apiClient.post('/settings/instagram/toggle'),
  updateInstagram: (data: {
    username: string;
    auto_reply_comments?: boolean;
    auto_order_link?: boolean;
    delay_seconds?: number;
    access_token?: string;
    instagram_account_id?: string;
    facebook_page_id?: string;
    webhook_verify_token?: string;
  }) => apiClient.put('/settings/instagram', data),
  verifyInstagramToken: (data: { access_token: string; instagram_account_id?: string }) =>
    apiClient.post('/settings/instagram/verify-token', data),
  syncLiveComments: () => apiClient.post('/settings/instagram/sync-live-comments'),
  directLogin: (data: { username: string; password?: string; session_id?: string }) =>
    apiClient.post('/settings/instagram/direct-login', data),
  syncDirectComments: () => apiClient.post('/settings/instagram/direct-sync'),
  simulateInstagramEvent: (data: {
    username?: string;
    comment_text: string;
    post_title?: string;
  }) => apiClient.post('/integrations/instagram/simulate-event', data),
  getGateways: () => apiClient.get('/settings/gateways'),
  updateGateways: (data: any) => apiClient.put('/settings/gateways', data),
  testSms: (phone: string) => apiClient.post('/settings/gateways/test-sms', { phone }),
  testEmail: (email: string) => apiClient.post('/settings/gateways/test-email', { email }),
  testPayment: (amount?: number) => apiClient.post('/settings/gateways/test-payment', { amount: amount || 10000 }),
  purgeDemoData: (data: { new_store_name?: string; keep_products?: boolean }) =>
    apiClient.post('/settings/purge-demo-data', data),

  // Telegram Integration
  getTelegramConfig: () => apiClient.get('/integrations/telegram/config'),
  updateTelegramConfig: (data: any) => apiClient.post('/integrations/telegram/config', data),
  verifyTelegramBot: (data: {
    bot_token: string;
    server_location?: 'foreign' | 'iran_tunnel';
    api_base_url?: string;
    proxy_url?: string;
    bypass_filter?: boolean;
    bot_username?: string;
  }) => apiClient.post('/integrations/telegram/verify-bot', data),
  pingTelegramApi: (data?: {
    server_location?: 'foreign' | 'iran_tunnel';
    api_base_url?: string;
    proxy_url?: string;
  }) => apiClient.post('/integrations/telegram/ping', data || {}),
  setupTelegramWebhook: (data?: { webhook_url?: string }) =>
    apiClient.post('/integrations/telegram/setup-webhook', data || {}),
  simulateTelegramEvent: (data: {
    event_type: string;
    username?: string;
    first_name?: string;
    text?: string;
    callback_data?: string;
    chat_id?: number;
  }) => apiClient.post('/integrations/telegram/simulate-event', data),
  loginUserbot: (data: { phone: string; api_id?: number; api_hash?: string }) =>
    apiClient.post('/integrations/telegram/userbot/login', data),
  verifyUserbot: (data: {
    phone: string;
    code?: string;
    phone_code_hash?: string;
    password?: string;
    api_id?: number;
    api_hash?: string;
  }) => apiClient.post('/integrations/telegram/userbot/verify', data),
  connectUserbotSession: (data: { session_string: string; api_id?: number; api_hash?: string }) =>
    apiClient.post('/integrations/telegram/userbot/connect-session', data),
  getUserbotStatus: () => apiClient.get('/integrations/telegram/userbot/status'),
  disconnectUserbot: () => apiClient.post('/integrations/telegram/userbot/disconnect'),
  postTelegramChannel: (data: { product_id: string; channel_id?: string; custom_caption?: string }) =>
    apiClient.post('/integrations/telegram/post-channel', data),
  sendTelegramBroadcast: (data: {
    message_text: string;
    photo_url?: string;
    button_text?: string;
    button_url?: string;
    target_filter?: string;
  }) => apiClient.post('/integrations/telegram/broadcast', data),
  setTelegramCommands: () => apiClient.post('/integrations/telegram/set-commands'),
  testTelegramAdminAlert: (data?: { admin_chat_id?: string; message?: string }) =>
    apiClient.post('/integrations/telegram/test-admin-alert', data || {}),
  sendDirectTelegramMessage: (data: { chat_id: string; text: string; sender_type?: 'bot' | 'userbot' }) =>
    apiClient.post('/integrations/telegram/send-direct-message', data),

  // Storefront Builder & Customizer
  getStorefrontSettings: () => apiClient.get('/settings/store'),
  updateStorefrontSettings: (data: any) => apiClient.put('/settings/store', data),
};

