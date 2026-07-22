import { useEffect } from 'react';
import { useAuthStore } from '../store/authStore';
import { useWorldStore } from '../store/worldStore';
import { TerrariumCanvas } from './TerrariumCanvas';
import './Terrarium.css';
import { DebugPanel } from './DebugPanel';
import { Pet, useEntityStore } from '../store/entityStore';
import { getRandomWalkablePoint } from '../utils/Pathfinder';
import { useMarket, type MarketEntity } from '../store/marketStore';
import { useEvent } from '../hooks/useEvent';

export function Terrarium() {
    const { isConnected } = useEvent();
    const { user, logout } = useAuthStore();
    const owned = useMarket(state => state.owned);
    const navigation = useWorldStore(state => state.navigation);

    useEffect(() => { // spawn all pets
        if (!owned || !navigation) return;
        const store = useEntityStore.getState();
        (owned.filter(e => e.type === 'pet') as MarketEntity[]).forEach(e => {
            if (store.find(e.id)) return;
            store.add(new Pet(
                e.id,
                e.sprite,
                getRandomWalkablePoint(navigation) || { x: 100, y: 500 },
                0
            ));
        });
    }, [owned, navigation]);

    return (
        <div className={`terrarium-container`}>
            <div className="terrarium-overlay">
                <div className="hud-left">
                    <div className="connection-status">
                        <span className={`status-dot ${isConnected ? 'online' : 'offline'}`}></span>
                        {isConnected ? 'LIVE' : 'RECONNECTING...'}
                    </div>
                </div>

                <div className="hud-right">
                    <span className="spore-balance pixel-box">{user!.spores} 🍄</span>
                    <button className="logout-button" onClick={() => logout()}>Logout</button>
                </div>
            </div>

            <div className="terrarium-view">
                <TerrariumCanvas 
                    duskOverlayUrl="/overlay_dusk.png"
                    nightOverlayUrl="/overlay_night.png"
                    dawnOverlayUrl="/overlay_dawn.png"
                />
            </div>
            
            {/* Debug panel */}
            <DebugPanel />
        </div>
    );
}
