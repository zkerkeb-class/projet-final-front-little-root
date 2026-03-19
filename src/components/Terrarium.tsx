import React, { useEffect } from 'react';
import { useEventStore, type WeatherType } from '../store/eventStore';
import { useAuthStore } from '../store/authStore';
import { api } from '../api';
import { Pet } from './Pet';
import './Terrarium.css';

export function Terrarium() {
    const { weather, activeEvents, petNeed, isConnected, connect, disconnect, updateGameCycle } = useEventStore();
    const { refreshUser } = useAuthStore();

    useEffect(() => {
        // Initialize SSE connection
        connect();
        
        // Fetch initial state including game cycle
        const syncState = async () => {
            try {
                const res = await api.get('/terrarium/state');
                if (res.data.gameCycleRatio !== undefined) {
                    updateGameCycle(res.data.gameCycleRatio);
                }
                // Initial weather sync
                if (res.data.weather) {
                    useEventStore.getState().setWeather(res.data.weather as WeatherType);
                }
                
                // Fetch latest user state to get any passively generated spores calculated by the backend
                refreshUser();
            } catch (err) {
                console.error("Failed to sync terrarium state", err);
            }
        };

        syncState();

        // Optional: Poll every 2 minutes for passive spore generation (1 spore / 2 min)
        const passivePoll = setInterval(() => {
            syncState();
        }, 120000);

        return () => {
            clearInterval(passivePoll);
            disconnect();
        };
    }, [connect, disconnect, updateGameCycle, refreshUser]);

    return (
        <div className={`terrarium-container weather-${weather} pixel-box`} onClick={!isConnected ? connect : disconnect}>
            <div className="terrarium-overlay">
                <div className="connection-status">
                    <span className={`status-dot ${isConnected ? 'online' : 'offline'}`}></span>
                    {isConnected ? 'LIVE' : 'RECONNECTING...'}
                </div>

                <div className="weather-label">
                    CURRENT: {weather.toUpperCase()}
                </div>
            </div>

            <div className="terrarium-view">
                <Pet petNeed={petNeed} />

                {/* Event Notifications (Reminders/Spawns) */}
                <div className="event-notifications">
                    {activeEvents.map(event => (
                        <div key={event.id} className="event-toast pixel-box">
                            {event.type === 'hidden_object' && `🌟 Found: ${event.itemType}!`}
                            {event.type === 'reminder' && `💡 ${event.message}`}
                        </div>
                    ))}
                </div>
            </div>

            {/* Weather FX (Raindrops/Clouds) could be added here */}
            {weather === 'rain' && <div className="rain-fx"></div>}
        </div>
    );
}
