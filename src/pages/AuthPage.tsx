import React, { useEffect, useState } from 'react';
import { useAuthStore } from '../store/authStore';
import Container from '../components/Container';
import { toast } from '../store/toastStore';

export function AuthPage() {
    const [ isLogin, setIsLogin ] = useState(true);
    const [ username, setUsername ] = useState('');
    const [ password, setPassword ] = useState('');
    const { error, isLoading, login, register } = useAuthStore()

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        await (isLogin ? login : register)(username, password)
    };

    useEffect(() => {
        if (!error) return;
        toast.error(error, 'Auth failed');
    }, [error]);

    return (
        <Container 
            style={{ 
                display: 'flex', 
                flexDirection: 'column', 
                alignItems: 'center', 
                justifyContent: 'center',
                margin: 'auto',
                width: '480px',
                padding: '2.5rem',
                '--text-color': '#CFC2AE',
                '--text-accent-color': '#C8A030',
                '--text-muted-color': '#585547'
            }}
            corners={{'tl': 'moss', 'br': 'moss'}}
        >
            <h2 style={{ '--text-color': '#C5A779' }}>Little Roots</h2>
            <span>{isLogin ? 'Welcome back to your terrarium.' : 'Start your journey.'}</span>
        
            {/* {error && <div className="auth-error">{error}</div>} */}
            
            <form 
                id='login' 
                onSubmit={handleSubmit} 
                style={{ 
                    margin: '2rem 0', 
                    width: '100%',
                    '--input-background-color': '#171410',
                    '--input-border-color': '#61513A',
                }}
              >
                <div>
                    <label>Username</label>
                    <input 
                        type="text" 
                        value={username} 
                        placeholder="username"
                        onChange={(e) => setUsername(e.target.value)} 
                        required 
                    />
                </div>
                <div>
                    <label>Password</label>
                    <input 
                        type="password" 
                        value={password} 
                        placeholder="password"
                        onChange={(e) => setPassword(e.target.value)} 
                        required 
                    />
                </div>
            </form>

            <button type="submit" disabled={isLoading} form='login' className="glow" style={{ '--button-color': '#B88D3E', width: '100%' }}>
                {isLogin ? 'Sign In' : 'Register'}
            </button>
            
            <a onClick={() => setIsLogin(!isLogin)} type="button" style={{ marginTop: '1rem', cursor: 'pointer', color: 'var(--text-accent-color)' }}>
                {isLogin ? 'Need an account? Register' : 'Already have an account? Log in'}
            </a>
        </Container>
    );
}
