import { create } from 'zustand';

export type ToastType = 'success' | 'error' | 'info';

export interface Toast {
    id: string;
    title?: string;
    message: string;
    type: ToastType;
    duration?: number;
}

interface ToastStore {
    active_toast: Toast | null;
    queue: Toast[];
    is_leaving: boolean;
    addToast: (toast: Omit<Toast, 'id'>) => void;
    dismissToast: () => void;
    popNextToast: () => void;
}

export const useToastStore = create<ToastStore>((set) => ({
    active_toast: null,
    queue: [],
    is_leaving: false,
    addToast: (toastConfig) => {
        const id = Math.random().toString(36).substring(2, 9);
        const newToast = { ...toastConfig, id };

        set((state) => {
            if (!state.active_toast) return { active_toast: newToast, is_leaving: false };
            return { queue: [...state.queue, newToast] };
        });
    },
    dismissToast: () => set({ is_leaving: true }),
    popNextToast: () => {
        set((state) => {
            if (state.queue.length == 0) return { active_toast: null, is_leaving: false };
            const [next, ...rest] = state.queue;
            return { active_toast: next, queue: rest, is_leaving: false };
        
        });
    },
}));

export const toast = {
    success: (message: string, title?: string, duration = 3000) => { useToastStore.getState().addToast({ message, title, type: 'success', duration }); },
    error: (message: string, title?: string, duration = 4000) => { useToastStore.getState().addToast({ message, title, type: 'error', duration }); },
    info: (message: string, title?: string, duration = 3000) => { useToastStore.getState().addToast({ message, title, type: 'info', duration }); },
    dismiss: () => { useToastStore.getState().dismissToast(); }
};