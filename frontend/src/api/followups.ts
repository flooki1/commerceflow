import apiClient from './client';

export const followupsApi = {
  list: (params?: Record<string, any>) => apiClient.get('/followups', { params }),
  create: (data: any) => apiClient.post('/followups', data),
  update: (id: string, data: any) => apiClient.put(`/followups/${id}`, data),
  complete: (id: string) => apiClient.post(`/followups/${id}/complete`),
  snooze: (id: string, snoozedUntil: string) =>
    apiClient.post(`/followups/${id}/snooze`, { snoozed_until: snoozedUntil }),
};
