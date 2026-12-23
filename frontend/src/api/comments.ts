import apiClient from './client';

export const commentsApi = {
  list: (status?: string) => apiClient.get('/comments', { params: { status } }),
  replyDM: (commentId: string, message: string) =>
    apiClient.post(`/comments/${commentId}/reply-dm`, { message }),
  ignore: (commentId: string) =>
    apiClient.post(`/comments/${commentId}/ignore`),
  clearSamples: () =>
    apiClient.post('/comments/clear-samples'),
  addCustom: (data: { username: string; content: string; post_title?: string }) =>
    apiClient.post('/comments/add-custom', data),
};
