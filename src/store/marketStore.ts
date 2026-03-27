import { create } from "zustand";

type Layer = { layer: number, url: string, requires?: string } // layer -1 is for masks (requires indicates the ID of the upgrade needed to be able to add that layer)

interface MarketItemBase {
    id: string;
    price?: number;
    name: string;
    description: string;
}

export interface MarketElement extends MarketItemBase {
    type: 'element';
    layers: Layer[]; // indicates what Images to put when owned
}

export interface MarketEntity extends MarketItemBase {
    type: 'entity' | 'pet';
    sprite: string;
}

export type MarketItem = MarketElement | MarketEntity;


interface MarketState {
    owned: MarketItem[];
    toBuy: MarketItem[];
    onUpdate: (event: MessageEvent<string>) => void,
    owns: (id: string) => boolean;
}

export const useMarket = create<MarketState>((set, get) => ({
    owned: [],
    toBuy: [],
    onUpdate: (event) => set(JSON.parse(event.data) as Pick<MarketState, 'owned' | 'toBuy'>),
    owns: (id) => get().owned.some(item => item.id === id)
}));