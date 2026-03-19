import { create } from 'zustand';

export type WeatherType = 'sunny' | 'rain' | 'night' | 'cloudy' | 'storm' | 'dawn' | 'dusk';

export interface TerrariumEvent {
    id: string;
    type: 'hidden_object' | 'reminder' | 'encounter';
    itemType?: string;
    message?: string;
    expiresAt?: number;
}

interface EventState {
    isConnected: boolean;
    weather: WeatherType;
    activeEvents: TerrariumEvent[];
    petNeed: string | null;
    gameCycleRatio: number;
    
    // Actions
    connect: () => void;
    disconnect: () => void;
    setWeather: (weather: WeatherType) => void;
    addEvent: (event: TerrariumEvent) => void;
    removeEvent: (id: string) => void;
    updateGameCycle: (ratio: number) => void;
}

let eventSource: EventSource | null = null;

export const useEventStore = create<EventState>((set, get) => ({
    isConnected: false,
    weather: 'sunny',
    activeEvents: [],
    petNeed: null,
    gameCycleRatio: 0.5,

    setWeather: (weather) => set({ weather }),
    addEvent: (event) => set({ activeEvents: [...get().activeEvents, event] }),
    removeEvent: (id) => set({ activeEvents: get().activeEvents.filter(e => e.id !== id) }),
    updateGameCycle: (ratio) => {
        set({ gameCycleRatio: ratio });
        // Map ratio to CSS variables globally for the 90-minute cycle
        document.documentElement.style.setProperty('--game-cycle-ratio', ratio.toString());
    },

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

        eventSource.addEventListener('connected', (e: any) => {
            console.log('SSE: Connected to backend');
        });

        eventSource.addEventListener('weather_change', (e: any) => {
            const data = JSON.parse(e.data);
            set({ weather: data.weather });
            console.log('SSE: Weather changed to', data.weather);
        });

        eventSource.addEventListener('pet_need_update', (e: any) => {
            const data = JSON.parse(e.data);
            set({ petNeed: data.need }); // e.g., 'hungry', 'sleepy'
            console.log('SSE: Pet needs', data.need);
        });

        eventSource.addEventListener('hidden_object_spawned', (e: any) => {
            const data = JSON.parse(e.data);
            get().addEvent({
                id: data.id,
                type: 'hidden_object',
                itemType: data.item,
                expiresAt: Date.now() + data.expiresIn
            });
            console.log('SSE: Hidden object spawned', data.item);
        });

        eventSource.addEventListener('reminder', (e: any) => {
            const data = JSON.parse(e.data);
            // Temporary reminder event
            const id = Math.random().toString(36).substr(2, 9);
            get().addEvent({
                id,
                type: 'reminder',
                message: data.type === 'take_pause' ? 'Time for a break!' : 'Switching tasks?'
            });
            
            // Auto-remove reminder after 10 seconds
            setTimeout(() => get().removeEvent(id), 10000);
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
