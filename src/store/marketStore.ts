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
    onUpdate: (event: MessageEvent<{ owned: MarketItem[], toBuy: MarketItem[] }>) => void,
    owns: (id: string) => boolean;
}

export const useMarket = create<MarketState>((set, get) => ({
    owned: [
        {
            type: 'pet',
            id: 'gouda',
            name: 'Gouda',
            description: 'Noone knows what it is but its a curious little thing',
            sprite: '/entities/gouda',
        },
        {
            type: 'element',
            id: 'riverside_env',
            name: 'Riverside',
            description: 'A Riverside Environment',
            layers: [
                { layer: -2, url: '/riverside/hiding_mask.png'},
                { layer: -1, url: '/riverside/mask.png' },
                { layer: 0, url: '/riverside/base.png' },
                { layer: -1, url: '/riverside_tree/mask.png', requires: 'bridge_front' },
                { layer: 1, url: '/riverside_tree/base.png' }
            ]
        },
        {
            type: 'element',
            id: 'main_tree_1',
            name: 'Dead Tree',
            description: 'Isn\'t it sad to see a dead tree?',
            layers: [
                { layer: -2, url: '/main_tree/1/hiding_mask.png' },
                { layer: -1, url: '/main_tree/1/mask.png' },
                { layer: 0, url: '/main_tree/1/roots.png' },
                { layer: 1, url: '/main_tree/1/trunc.png' }
            ]
        },
        {
            type: 'element',
            id: 'tree_back_1',
            name: 'Another dead tree',
            description: 'You know what they say a phoenix always reborn from its cinders',
            layers: [
                { layer: -1, url: '/tree_back/1/mask.png', requires: 'bridge_back' },
                { layer: 1, url: '/tree_back/1/trunc.png' }
            ]
        }
    ],
    toBuy: [
        {
            type: 'element',
            id: 'main_tree_2',
            name: 'Dead Tree',
            description: 'A delicious red fruit',
            price: 1000,
            layers: [
                { layer: -1, url: '/main_tree/2_mask.png' },
                { layer: 1, url: '/main_tree/2.png' }
            ]
        }
    ],
    onUpdate: (event) => set(event.data),
    owns: (id) => get().owned.some(item => item.id === id)
}));