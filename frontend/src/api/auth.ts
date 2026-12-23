import apiClient from './client';

export const authApi = {
  login: (email: string, password: string) =>
    apiClient.post('/auth/login', { email, password }),

  register: (data: { email: string; password: string; full_name: string; workspace_name: string }) =>
    apiClient.post('/auth/register', data),

  sendOtp: (phone: string) =>
    apiClient.post('/auth/otp/send', { phone }),

  verifyOtp: (data: { phone: string; code: string; full_name?: string; workspace_name?: string }) =>
    apiClient.post('/auth/otp/verify', data),

  googleAuth: (data: { credential?: string; email?: string; full_name?: string; workspace_name?: string; avatar_url?: string }) =>
    apiClient.post('/auth/google', data),

  refresh: (refreshToken: string) =>
    apiClient.post('/auth/refresh', { refresh_token: refreshToken }),

  me: () => apiClient.get('/auth/me'),
};
