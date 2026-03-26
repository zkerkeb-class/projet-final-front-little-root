import { create } from 'zustand';

export type WeatherType = 'sunny' | 'rain' | 'night' | 'cloudy' | 'storm' | 'dawn' | 'dusk';

export interface TerrariumEvent {
    id: string;
    type: 'hidden_object' | 'reminder' | 'encounter';
    itemType?: string;
    message?: string;
    expiresAt?: number;
}

export interface AtmosphereOpacities {
    dusk: number;
    night: number;
    dawn: number;
}

interface EventState {
    isConnected: boolean;
    weather: WeatherType;
    currentState: 'day' | 'dusk' | 'dawn' | 'night';
    atmosphereOpacities: AtmosphereOpacities;
    activeEvents: TerrariumEvent[];
    petNeed: string | null;
    gameCycleRatio: number;
    
    // Actions
    connect: () => void;
    disconnect: () => void;
    find(id?: string): TerrariumEvent | undefined;
    setWeather: (weather: WeatherType) => void;
    setAtmosphereOpacities: (opacities: AtmosphereOpacities) => void;
    add: (event: TerrariumEvent) => void;
    remove: (id: string) => void;
    updateGameCycle: (ratio: number) => void;
}

let eventSource: EventSource | null = null;

export const useEventStore = create<EventState>((set, get) => ({
    isConnected: false,
    weather: 'sunny',
    currentState: 'day',
    atmosphereOpacities: { dusk: 0, night: 0, dawn: 0 },
    activeEvents: [],
    petNeed: null,
    gameCycleRatio: 0.5,

    setWeather: (weather) => set({ weather }),
    setAtmosphereOpacities: (atmosphereOpacities) => set({ atmosphereOpacities }),
    add: (event) => set({ activeEvents: [...get().activeEvents, event] }),
    remove: (id) => set({ activeEvents: get().activeEvents.filter(e => e.id !== id) }),
    updateGameCycle: (ratio) => {
        set({ gameCycleRatio: ratio });
        // Map ratio to CSS variables globally for the 90-minute cycle
        document.documentElement.style.setProperty('--game-cycle-ratio', ratio.toString());
    },
    find: (id) => get().activeEvents.find(e => e.id === id),

    connect: () => {
        if (eventSource) return;

        eventSource = new EventSource('http://localhost:3000/api/events', {
            withCredentials: true
        });
        console.log('SSE: Connecting to backend');

        eventSource.onopen = () => set({ isConnected: true });
        
        eventSource.onerror = (err) => {
            console.error('SSE Connection failed:', err);
            set({ isConnected: false });
            eventSource?.close();
            eventSource = null;
            // Retry logic could go here
        };

        eventSource.addEventListener('connected', () => {
            console.log('SSE: Connected to backend');
        });

        eventSource.addEventListener('weather_change', (e) => {
            const data = JSON.parse(e.data);
            set({ weather: data.weather });
            console.log('SSE: Weather changed to', data.weather);
        });

        eventSource.addEventListener('pet_need_update', (e) => {
            const data = JSON.parse(e.data);
            set({ petNeed: data.need }); // e.g., 'hungry', 'sleepy'
            console.log('SSE: Pet needs', data.need);
        });

        eventSource.addEventListener('hidden_object_spawned', (e) => {
            const data = JSON.parse(e.data);
            get().add({
                id: data.id,
                type: 'hidden_object',
                itemType: data.item,
                expiresAt: Date.now() + data.expiresIn
            });
            console.log('SSE: Hidden object spawned', data.item);
        });

        eventSource.addEventListener('reminder', (e) => {
            const data = JSON.parse(e.data);
            // Temporary reminder event
            const id = Math.random().toString(36).substr(2, 9);
            get().add({
                id,
                type: 'reminder',
                message: data.type === 'take_pause' ? 'Time for a break!' : 'Switching tasks?'
            });
            
            // Auto-remove reminder after 10 seconds
            setTimeout(() => get().remove(id), 10000);
        });
    },

    disconnect: () => {
        if (eventSource) {
            eventSource.close();
            eventSource = null;
            set({ isConnected: false });
        }
    }
}));
