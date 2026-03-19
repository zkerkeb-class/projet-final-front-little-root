import { create } from 'zustand';
import { api } from '../api';
import { useAuthStore } from './authStore';

export interface Task {
  _id: string;
  title: string;
  description?: string;
  type: 'one-off' | 'habit';
  rewardType: 'timer' | 'fixed';
  fixedRewardAmount?: number;
  estimatedMinutes?: number;
  timeSpentMinutes?: number;
  cooldownMinutes?: number;
  lastCompletedAt?: string;
  completionCount?: number;
  completed?: boolean;
  expectedReward?: number;
}

interface TaskState {
  tasks: Task[];
  activeTaskId: string | null;
  isLoading: boolean;
  error: string | null;
  fetchTasks: () => Promise<void>;
  addTask: (task: Omit<Task, '_id' | 'completed' | 'timeSpentMinutes' | 'completionCount' | 'lastCompletedAt' | 'expectedReward'>) => Promise<void>;
  updateTask: (id: string, updates: Partial<Task>) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  startTask: (id: string) => Promise<void>;
  stopTask: (id: string) => Promise<void>;
  completeTask: (id: string) => Promise<number>; // returns spores earned
}

export const useTaskStore = create<TaskState>((set, get) => ({
  tasks: [],
  activeTaskId: null,
  isLoading: false,
  error: null,
  fetchTasks: async () => {
    try {
      set({ isLoading: true, error: null });
      const response = await api.get('/tasks');
      set({ tasks: response.data, isLoading: false });
    } catch (error: any) {
      set({ error: error.response?.data?.message || 'Failed to fetch tasks', isLoading: false });
    }
  },
  addTask: async (taskData) => {
    try {
      const response = await api.post('/tasks', taskData);
      set({ tasks: [...get().tasks, response.data] });
    } catch (error: any) {
      set({ error: error.response?.data?.message || 'Failed to add task' });
    }
  },
  updateTask: async (id, updates) => {
    try {
      const response = await api.put(`/tasks/${id}`, updates);
      set({
        tasks: get().tasks.map((t) => (t._id === id ? response.data : t)),
      });
    } catch (error: any) {
      set({ error: error.response?.data?.message || 'Failed to update task' });
    }
  },
  deleteTask: async (id) => {
    try {
      await api.delete(`/tasks/${id}`);
      set({
        tasks: get().tasks.filter((t) => t._id !== id),
        activeTaskId: get().activeTaskId === id ? null : get().activeTaskId
      });
    } catch (error: any) {
      set({ error: error.response?.data?.message || 'Failed to delete task' });
    }
  },
  startTask: async (id) => {
    try {
      await api.post(`/tasks/${id}/start`);
      set({ activeTaskId: id });
    } catch (error: any) {
      set({ error: error.response?.data?.message || 'Failed to start task' });
    }
  },
  stopTask: async (id) => {
    try {
      await api.post(`/tasks/${id}/stop`);
      if (get().activeTaskId === id) {
        set({ activeTaskId: null });
      }
      // Re-fetch to get updated timeSpentMinutes
      await get().fetchTasks();
    } catch (error: any) {
      set({ error: error.response?.data?.message || 'Failed to stop task' });
    }
  },
  completeTask: async (id) => {
    try {
      const response = await api.post(`/tasks/${id}/complete`);
      
      // Clear active task if it was the one completed
      if (get().activeTaskId === id) {
        set({ activeTaskId: null });
      }
      
      await get().fetchTasks();
      
      // Update balance directly from the authoritative response
      const newBalance = response.data.newBalance;
      if (newBalance !== undefined) {
        useAuthStore.getState().setSporeBalance(newBalance);
      }
      
      return response.data.sporesEarned || 0;
    } catch (error: any) {
      set({ error: error.response?.data?.message || 'Failed to complete task' });
      return 0;
    }
  }
}));
