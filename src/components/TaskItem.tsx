import React, { useEffect, useState } from 'react';
import { type Task, useTaskStore } from '../store/taskStore';

interface TaskItemProps {
  task: Task;
  onComplete: (task: Task) => void;
}

export function TaskItem({ task, onComplete }: TaskItemProps) {
  const { deleteTask, activeTaskId, startTask, stopTask } = useTaskStore();
  const [timeLeft, setTimeLeft] = useState<number>(0);
  const [localTimeSpent, setLocalTimeSpent] = useState<number>(task.timeSpentMinutes || 0);
  
  const isActive = activeTaskId === task._id;

  // Sync localTimeSpent if it changes from the server
  useEffect(() => {
    setLocalTimeSpent(task.timeSpentMinutes || 0);
  }, [task.timeSpentMinutes]);

  // Live timer for active tasks
  useEffect(() => {
    if (!isActive) return;

    const startTime = Date.now();
    const initialTimeSpent = task.timeSpentMinutes || 0;

    const interval = setInterval(() => {
      const elapsedMinutes = (Date.now() - startTime) / 60000;
      setLocalTimeSpent(initialTimeSpent + elapsedMinutes);
    }, 1000);

    return () => clearInterval(interval);
  }, [isActive, task.timeSpentMinutes]);

  // Cooldown timer
  useEffect(() => {
    if (task.type !== 'habit' || !task.lastCompletedAt || !task.cooldownMinutes) {
      setTimeLeft(0);
      return;
    }

    const calculateTimeLeft = () => {
      const now = Date.now();
      const lastCompleted = new Date(task.lastCompletedAt!).getTime();
      const availableAt = lastCompleted + (task.cooldownMinutes! * 60 * 1000);
      const diff = availableAt - now;
      setTimeLeft(diff > 0 ? diff : 0);
    };

    calculateTimeLeft(); // initial calc
    const interval = setInterval(calculateTimeLeft, 1000);

    return () => clearInterval(interval);
  }, [task.lastCompletedAt, task.cooldownMinutes, task.type]);

  const isOnCooldown = timeLeft > 0;
  
  const formatTimeLeft = (ms: number) => {
    const totalSeconds = Math.floor(ms / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    if (minutes > 0) {
      return `${minutes}m ${seconds}s`;
    }
    return `${seconds}s`;
  };

  const getExpectedReward = () => {
    if (task.expectedReward !== undefined) return task.expectedReward;
    if (task.rewardType === 'fixed') return task.fixedRewardAmount || 5;
    // Base 5 + 1.5 per minute for timers
    return Math.floor(5 + (localTimeSpent * 1.5));
  };

  return (
    <li className={`task-item pixel-box ${isOnCooldown ? 'task-cooldown-active' : ''} ${isActive ? 'task-active-pulse' : ''}`}>
      <div className="task-tags">
        <span className={`task-type badge-${task.type}`}>
          {task.type === 'habit' ? 'Repeating' : 'Single'}
        </span>
        <span className={`task-type badge-${task.rewardType}`}>
          {task.rewardType === 'timer' ? 'Focus' : 'Quick'}
        </span>
        <span className="task-type badge-reward">
          {getExpectedReward()} 🍄
        </span>
        {task.type === 'habit' && (
          <span className="task-type badge-count">
            Done: {task.completionCount || 0}
          </span>
        )}
      </div>
      
      <div className="task-content">
        <div className="task-info">
          <h4 className={task.completed && !isOnCooldown ? 'task-completed' : ''}>{task.title}</h4>
          
          <div className="task-details">
            {task.rewardType === 'timer' && (
              <span className="task-time">Est: {task.estimatedMinutes}m | Spent: {Math.floor(localTimeSpent)}m</span>
            )}
            {task.rewardType === 'fixed' && (
              <span className="task-time">Fixed Reward Task</span>
            )}
          </div>
        </div>

        <div className="task-actions">
          {task.rewardType === 'timer' && !task.completed && !isOnCooldown && (
            isActive ? (
              <button className="btn-stop" onClick={() => stopTask(task._id)}>⏹</button>
            ) : (
              <button className="btn-start" onClick={() => startTask(task._id)}>▶</button>
            )
          )}
          
          {((task.rewardType === 'timer' && activeTaskId === task._id) || (task.rewardType === 'fixed' && !task.completed && !isOnCooldown)) && (
            <button 
              className="btn-complete" 
              onClick={() => onComplete(task)}
              disabled={task.completed || isOnCooldown}
            >
              ✓
            </button>
          )}
          
          <button 
            className="btn-delete" 
            onClick={() => deleteTask(task._id)}
          >
            ×
          </button>
        </div>
      </div>

      {isActive && task.rewardType === 'timer' && task.estimatedMinutes && (
        <div className="task-active-progress-container pixel-box">
          <div 
            className="task-active-progress-bar" 
            style={{ 
              width: `${Math.max(0, Math.min(100, (localTimeSpent / task.estimatedMinutes) * 100))}%` 
            }}
          ></div>
          <span className="task-timer-text">
            Focus: {Math.floor(localTimeSpent)}m / {task.estimatedMinutes}m
          </span>
        </div>
      )}

      {isOnCooldown && (
        <div className="task-cooldown-progress-container pixel-box">
          <div 
            className="task-cooldown-progress-bar" 
            style={{ 
              width: `${Math.max(0, Math.min(100, (timeLeft / (task.cooldownMinutes! * 60 * 1000)) * 100))}%` 
            }}
          ></div>
          <span className="task-timer-text">
            Wait: {formatTimeLeft(timeLeft)}
          </span>
        </div>
      )}
    </li>
  );
}
