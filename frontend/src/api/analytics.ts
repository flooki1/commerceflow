import apiClient from './client';

export const analyticsApi = {
  dashboard: () => apiClient.get('/analytics/dashboard'),
  salesChart: (period: 'daily' | 'weekly' | 'monthly' = 'daily') =>
    apiClient.get('/analytics/sales', { params: { period } }),
  funnel: () => apiClient.get('/analytics/funnel'),
  updateGoal: (target_revenue: number) =>
    apiClient.post('/analytics/goal', { target_revenue }),
  updateNotes: (text: string) =>
    apiClient.post('/analytics/notes', { text }),
  askCopilot: (query: string) =>
    apiClient.post('/analytics/ask-ai', { query }),
};
