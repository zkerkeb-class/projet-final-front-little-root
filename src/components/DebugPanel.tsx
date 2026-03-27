import React from 'react';
import { useWorldStore } from '../store/worldStore';
import './DebugPanel.css';
import { useItemStore } from '../store/itemStore';

export const DebugPanel: React.FC = () => {
  const worldStore = useWorldStore();
  const { add: addItem, items } = useItemStore();
  
  const handleSimulateSpore = () => {
    // We can simulate the server sending the event by adding it to the event store
    const mockItemId = `mock_${Date.now()}`;
    addItem({
      id: mockItemId,
      type: 'mushroom',
      expiresAt: Date.now() + 60000
    });
    worldStore.addLog(`[Server Event] Mocking SPORE_FOUND (${mockItemId})`);
  };

  return (
    <div className="debug-panel pixel-box">
      <h3>🛠 Sandbox God Mode</h3>

      {/* <div className="debug-section">
        <h4>Atmosphere Override</h4>
        <div className="debug-slider">
          <label>Dusk ({Math.round(eventStore.atmosphereOpacities.dusk * 100)}%)</label>
          <input 
            type="range" min="0" max="1" step="0.01" 
            value={eventStore.atmosphereOpacities.dusk} 
            onChange={(e) => eventStore.setAtmosphereOpacities({ ...eventStore.atmosphereOpacities, dusk: parseFloat(e.target.value) })}
          />
        </div>
        <div className="debug-slider">
          <label>Night ({Math.round(eventStore.atmosphereOpacities.night * 100)}%)</label>
          <input 
            type="range" min="0" max="1" step="0.01" 
            value={eventStore.atmosphereOpacities.night} 
            onChange={(e) => eventStore.setAtmosphereOpacities({ ...eventStore.atmosphereOpacities, night: parseFloat(e.target.value) })}
          />
        </div>
        <div className="debug-slider">
          <label>Dawn ({Math.round(eventStore.atmosphereOpacities.dawn * 100)}%)</label>
          <input 
            type="range" min="0" max="1" step="0.01" 
            value={eventStore.atmosphereOpacities.dawn} 
            onChange={(e) => eventStore.setAtmosphereOpacities({ ...eventStore.atmosphereOpacities, dawn: parseFloat(e.target.value) })}
          />
        </div>
      </div> */}

      <div className="debug-section">
        <h4>Entity Controls</h4>
        <div className="debug-slider">
          <label>Trust Level ({worldStore.trustLevel})</label>
          <input 
            type="range" min="0" max="100" step="1" 
            value={worldStore.trustLevel} 
            onChange={(e) => worldStore.setTrustLevel(parseInt(e.target.value))}
          />
        </div>
      </div>

      <div className="debug-section debug-toggles">
        <h4>Overlays & Masks</h4>
        <button 
          className={worldStore.debug.showNavMask ? 'active' : ''} 
          onClick={() => worldStore.setDebugFlag('showNavMask', !worldStore.debug.showNavMask)}
        >
          Nav Mask
        </button>
        <button 
          className={worldStore.debug.showHidingMask ? 'active' : ''} 
          onClick={() => worldStore.setDebugFlag('showHidingMask', !worldStore.debug.showHidingMask)}
        >
          Hiding Map
        </button>
        <button 
          className={worldStore.debug.showPaths ? 'active' : ''} 
          onClick={() => worldStore.setDebugFlag('showPaths', !worldStore.debug.showPaths)}
        >
          Path Lines
        </button>
      </div>

      <div className="debug-section">
        <button className="btn-mock-event" onClick={handleSimulateSpore}>
          🍄 Simulate Spore Discovery
        </button>
      </div>

      <div className="debug-section debug-console">
        <h4>Behavior Logs</h4>
        <div className="console-output">
          {worldStore.logs.map((log, i) => (
            <div key={i} className="log-line">{log}</div>
          ))}
        </div>
      </div>

      {/* Event Notifications (Reminders/Spawns) */}
      <div className="event-notifications">
          {items.map(item => (
              <div key={item.id} className="event-toast pixel-box">
                🌟 Found: {item.type}!
              </div>
          ))}
      </div>
    </div>
  );
};
