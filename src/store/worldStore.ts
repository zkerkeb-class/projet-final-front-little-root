import { create } from 'zustand';
import { type NavigationMap, parseNavigationMask } from '../utils/maskParser';
import { type Point } from '../utils/Pathfinder';

export const DAY_DURATION = 60000; // 5m for testing, should be 1h in production

export interface WorldState {
  navigation: NavigationMap | null;
  hiding: NavigationMap | null;
  createdAt: number;
  trustLevel: number;
  isUserWatching: boolean;
  mousePosition: Point | null;
  
  // Debug & Sandbox
  debug: { showNavMask: boolean; showHidingMask: boolean; showPaths: boolean };
  logs: string[];
  setDebugFlag: (flag: keyof WorldState['debug'], value: boolean) => void;
  addLog: (msg: string) => void;
  
  // Actions
  loadMask: (imageData: ImageDataArray, key: 'navigation' | 'hiding') => Promise<void>;
  timeOfDay: () => number;
  periodOfDay: () => 'day' | 'dusk' | 'night' | 'dawn';
  setTrustLevel: (level: number) => void;
  setIsUserWatching: (isWatching: boolean) => void;
  setMousePosition: (pos: Point | null) => void;
}

export const useWorldStore = create<WorldState>((set, get) => ({
  navigation: null,
  hiding: null,
  createdAt: 0,
  trustLevel: 50, // default
  isUserWatching: false,
  mousePosition: null,
  
  debug: { showNavMask: false, showHidingMask: false, showPaths: true },
  logs: [],

  // Debug
  setDebugFlag: (flag, value) => set((state) => ({ debug: { ...state.debug, [flag]: value } })),
  addLog: (msg) => set((state) => {
    const newLogs = [`[${new Date().toLocaleTimeString()}] ${msg}`, ...state.logs].slice(0, 50);
    return { logs: newLogs };
  }),

  loadMask: async (imageData: ImageDataArray, key: 'navigation' | 'hiding') => {
    try {
      const map = await parseNavigationMask(imageData);
      set({ [key]: map });
      get().addLog(`Mask loaded: ${map.uniqueColors.length} depth layers found.`);
    } catch (error) {
      console.error('Failed to load mask:', error);
    }
  },
  timeOfDay: () => (Date.now() - get().createdAt) % DAY_DURATION,
  periodOfDay: () => {
    const time = get().timeOfDay();
    if (time < DAY_DURATION/4) return 'day';
    else if (time < DAY_DURATION/2) return 'dusk';
    else if (time < 3 * DAY_DURATION/4) return 'night';
    else return 'dawn';
  },
  setTrustLevel: (level) => set({ trustLevel: level }),
  setIsUserWatching: (isWatching) => set({ isUserWatching: isWatching }),
  setMousePosition: (pos) => set({ mousePosition: pos }),
}));
