import { create } from 'zustand';

export interface HiddenItem {
    id: string;
    type: string;
    expiresAt: number;
}

interface ItemState {
    items: HiddenItem[];
    add: (item: HiddenItem) => void;
    remove: (id: string) => void;
    find: (id?: string) => HiddenItem | undefined;

    onUpdate: (event: MessageEvent<string>) => void;
}

export const useItemStore = create<ItemState>((set, get) => ({
    items: [],
    add: (item) => set({ items: [...get().items, item] }),
    remove: (id) => set({ items: get().items.filter(e => e.id !== id) }),
    find: (id) => get().items.find(e => e.id === id),

    onUpdate: (event) => get().add(JSON.parse(event.data) as HiddenItem)
}));
