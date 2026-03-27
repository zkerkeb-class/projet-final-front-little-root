import { create } from 'zustand';
import { api } from '../api';

interface User {
  id: string;
  username: string;
  spores: number;
}

interface AuthState {
  user: User | null;
  isLoading: boolean;
  error: string | null;
  register: (username: string, password: string) => Promise<void>;
  login: (username: string, password: string) => Promise<void>;
  checkAuth: (refresh?: boolean) => Promise<void>;
  logout: () => Promise<void>;
  setBalance: (balance: number) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isLoading: true,
  error: null,
  register: async (username, password) => {
    try {
      set({ isLoading: true, error: null });
      const response = await api.post('/auth/register', { username, password });
      set({ user: response.data, isLoading: false });
    } catch {
      set({ error: 'Registration failed', isLoading: false });
    }
  },
  login: async (username, password) => {
    try {
      set({ isLoading: true, error: null });
      const response = await api.post('/auth/login', { username, password });
      set({ user: response.data, isLoading: false });
    } catch {
      set({ error: 'Login failed', isLoading: false });
    }
  },
  checkAuth: async (refresh = false) => {
    try {
      if (refresh) set({ isLoading: true, error: null });
      const response = await api.get('/auth/me');
      set({ user: response.data, isLoading: false });
    } catch {
      if (refresh) set({ user: null, error: 'Failed to check authentication', isLoading: false });
    }
  },
  setBalance: (balance) => set((state) => {
    if (state.user) Object.assign(state.user, { spores: balance });
    return { user: state.user };
  }),
  logout: async () => {
    try {
      await api.post('/auth/logout');
      set({ user: null });
    } catch (error) {
      console.error('Logout failed', error);
    }
  }
}));
