import React, { useState, useEffect } from 'react';
import './Pet.css';

interface PetProps {
  petNeed?: string | null;
}

export function Pet({ petNeed }: PetProps) {
  const [action, setAction] = useState<'walk' | 'idle_user' | 'idle_right'>('idle_user');
  const [direction, setDirection] = useState<1 | -1>(1);
  const [x, setX] = useState(50); // Position percentage

  useEffect(() => {
    const changeAction = () => {
      const actions: ('walk' | 'idle_user' | 'idle_right')[] = ['walk', 'walk', 'idle_user', 'idle_right'];
      const nextAction = actions[Math.floor(Math.random() * actions.length)];
      setAction(nextAction);
      
      if (nextAction === 'walk') {
        setDirection(Math.random() > 0.5 ? 1 : -1);
      }
      
      // Schedule next change
      const nextTime = 2000 + Math.random() * 3000;
      timeoutId = setTimeout(changeAction, nextTime);
    };

    let timeoutId = setTimeout(changeAction, 2000);
    return () => clearTimeout(timeoutId);
  }, []);

  useEffect(() => {
    if (action !== 'walk') return;
    
    const moveInterval = setInterval(() => {
      setX(prev => {
        let newX = prev + (direction * 0.5); // Move by 0.5% each tick
        if (newX <= 5) {
          newX = 5;
          setDirection(1); // Hit left wall, turn right
        } else if (newX >= 85) {
          newX = 85;
          setDirection(-1); // Hit right wall, turn left
        }
        return newX;
      });
    }, 50);

    return () => clearInterval(moveInterval);
  }, [action, direction]);

  return (
    <div 
      className="pet-container" 
      style={{ left: `${x}%` }}
    >
      {petNeed && (
        <div className="pet-bubble pixel-box">
          I'M {petNeed.toUpperCase()}!
        </div>
      )}
      <div className={`pet-sprite pet-${action} ${direction === -1 ? 'pet-flip' : ''}`} />
    </div>
  );
}