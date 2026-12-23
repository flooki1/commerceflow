import { create } from 'zustand';
import { User, Workspace } from '../types';
import apiClient from '../api/client';

interface AuthState {
  user: User | null;
  accessToken: string | null;
  workspace: Workspace | null;
  isLoading: boolean;
  setAuth: (accessToken: string, refreshToken: string, user?: User, workspace?: Workspace) => void;
  checkAuth: () => Promise<boolean>;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  accessToken: localStorage.getItem('access_token'),
  workspace: null,
  isLoading: true,

  setAuth: (accessToken, refreshToken, user, workspace) => {
    localStorage.setItem('access_token', accessToken);
    localStorage.setItem('refresh_token', refreshToken);
    set({ accessToken, ...(user ? { user } : {}), ...(workspace ? { workspace } : {}) });
  },

  checkAuth: async () => {
    const token = localStorage.getItem('access_token');
    if (!token) {
      set({ isLoading: false, user: null, workspace: null });
      return false;
    }
    try {
      const res = await apiClient.get('/auth/me');
      const { user, workspace } = res.data;
      set({ user, workspace, isLoading: false });
      return true;
    } catch {
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
      set({ accessToken: null, user: null, workspace: null, isLoading: false });
      return false;
    }
  },

  logout: () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    set({ user: null, accessToken: null, workspace: null, isLoading: false });
  },
}));
