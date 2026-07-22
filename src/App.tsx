import React, { useEffect, useState } from 'react';
import { SpriteAnimator } from 'react-sprite-animator';
import { useAuthStore } from './store/authStore';
import { AuthPage } from './pages/AuthPage';
import { TaskList } from './components/TaskList';
import { Terrarium } from './components/Terrarium';
import { LedgerModal } from './components/LedgerModal';
import './App.css';

function App() {
  const { user, isLoading, checkAuth, logout } = useAuthStore();
  const [showLedger, setShowLedger] = useState(false);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  if (isLoading) {
    return (
      <div className="loading">
        <div className="loading-sprite">
          <SpriteAnimator
            sprite="/gouda/walking_sprites.png"
            width={67}
            height={105}
            fps={8}
            frameCount={4}
            wrapAfter={4}
          />
        </div>
        <p>Loading...</p>
      </div>
    );
  }

  if (!user) {
    return <AuthPage />;
  }

  return (
    <div className="app-container">
      <header className="app-header">
        <h1>Little Root</h1>
        <div className="user-info">
          <span>Welcome, {user.username} {user.sporeBalance || 0} 🍄</span>
          <button onClick={() => setShowLedger(true)} className="btn-ledger">Ledger</button>
          <button onClick={logout} className="logout-button">Logout</button>
        </div>
      </header>
      <main className="app-main">
        <aside className="app-sidebar pixel-box">
          <TaskList />
        </aside>
        <section className="app-content">
          <Terrarium />
        </section>
      </main>

      {showLedger && <LedgerModal onClose={() => setShowLedger(false)} />}
    </div>
  );
}

export default App;
