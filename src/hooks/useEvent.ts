import { useMarket } from '../store/marketStore';
import { useItemStore } from '../store/itemStore';
import { useEffect, useRef, useState } from 'react';

export const useEvent = () => {
    const [ isConnected, setIsConnected ] = useState(false);
    const eventSourceRef = useRef<EventSource | null>(null);

    useEffect(() => {
        if (eventSourceRef.current) return;

        console.log('SSE: Connecting to backend');
        const source = new EventSource('http://localhost:3000/api/events', { withCredentials: true });

        source.onerror = (err) => {
            console.error('SSE Connection failed:', err);
            setIsConnected(false);
            source.close();
            eventSourceRef.current = null;
        };
        source.addEventListener('connected', () => {
            console.log('SSE: Connected to backend');
            setIsConnected(true);
        });

        source.addEventListener('market_update', useMarket.getState().onUpdate);
        source.addEventListener('object_found', useItemStore.getState().onUpdate);

        eventSourceRef.current = source;

        return () => {
            source.close();
            eventSourceRef.current = null;
            setIsConnected(false);
        };
    }, []);

    return { isConnected };
}