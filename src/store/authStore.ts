import { create } from 'zustand';
import { api } from '../api';

interface User {
  id?: string;
  username: string;
  sporeBalance?: number;
}

interface AuthState {
  user: User | null;
  isLoading: boolean;
  error: string | null;
  checkAuth: () => Promise<void>;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
  setUser: (user: User | null) => void;
  setSporeBalance: (balance: number) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isLoading: true,
  error: null,
  setUser: (user) => set({ user }),
  checkAuth: async () => {
    try {
      set({ isLoading: true, error: null });
      const response = await api.get('/auth/me');
      set({ user: response.data.user, isLoading: false });
    } catch (error) {
      set({ user: null, isLoading: false });
    }
  },
  refreshUser: async () => {
    try {
      const response = await api.get('/auth/me');
      set({ user: response.data.user });
    } catch (error) {
      console.error('Failed to refresh user data', error);
    }
  },
  setSporeBalance: (balance) => set((state) => ({ 
    user: state.user ? { ...state.user, sporeBalance: balance } : null 
  })),
  logout: async () => {
    try {
      await api.post('/auth/logout');
      set({ user: null });
    } catch (error) {
      console.error('Logout failed', error);
    }
  }
}));
