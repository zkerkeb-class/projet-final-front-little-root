import React, { useState } from 'react';
import { useAuthStore } from '../store/authStore';
import './AuthPage.css';

export function AuthPage() {
  const [ isLogin, setIsLogin ] = useState(true);
  const [ username, setUsername ] = useState('');
  const [ password, setPassword ] = useState('');
  const { error, isLoading, login, register } = useAuthStore()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await (isLogin ? login : register)(username, password)
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h1>Little Root</h1>
        <p>{isLogin ? 'Welcome back to your terrarium.' : 'Start your journey.'}</p>
        
        {error && <div className="auth-error">{error}</div>}
        
        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-group">
            <label>Username</label>
            <input 
              type="text" 
              value={username} 
              onChange={(e) => setUsername(e.target.value)} 
              required 
            />
          </div>
          <div className="form-group">
            <label>Password</label>
            <input 
              type="password" 
              value={password} 
              onChange={(e) => setPassword(e.target.value)} 
              required 
            />
          </div>
          <button type="submit" className="auth-button" disabled={isLoading}>
            {isLogin ? 'Log In' : 'Register'}
          </button>
        </form>
        
        <div className="auth-switch">
          <button onClick={() => setIsLogin(!isLogin)} className="link-button" type="button">
            {isLogin ? 'Need an account? Register' : 'Already have an account? Log in'}
          </button>
        </div>
      </div>
    </div>
  );
}
