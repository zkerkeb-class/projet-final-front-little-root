import React, { useEffect, useState } from 'react';
import { type Task, useTaskStore } from '../store/taskStore';

interface TaskItemProps {
  task: Task;
  onComplete: (task: Task) => void;
}

type Status = 'active' | 'paused' | 'completed' | 'cooldown';

export function TaskItem({ task, onComplete }: TaskItemProps) {
    const { deleteTask, active_task_id, startTask, stopTask } = useTaskStore();
    const [cooldown_time, setCooldownTime] = useState<number>(0);
    const [local_time_spent, setLocalTimeSpent] = useState<number>(task.timeSpentMinutes || 0);
    
    const status: Status = // 'cooldown';
        task.completed ? 'completed' : 
        active_task_id === task._id ? 'active' : 
        cooldown_time > 0 ? 'cooldown' :
        'paused';
    const overdue = ((task.estimatedMinutes ?? 0) - local_time_spent) < 0

    // Sync localTimeSpent if it changes from the server
    useEffect(() => {
        setLocalTimeSpent(task.timeSpentMinutes || 0);
    }, [task.timeSpentMinutes]);

    // Live timer for active tasks
    useEffect(() => {
        if (status !== 'active') return;

        const startTime = Date.now();
        const initialTimeSpent = task.timeSpentMinutes || 0;

        const interval = setInterval(() => {
            const elapsedMinutes = (Date.now() - startTime) / 60000;
            setLocalTimeSpent(initialTimeSpent + elapsedMinutes);
        }, 1000);

        return () => clearInterval(interval);
    }, [status, task.timeSpentMinutes]);

    // Cooldown timer
    useEffect(() => {
        if (task.type !== 'habit' || !task.lastCompletedAt || !task.cooldownMinutes) {
            setCooldownTime(0);
            return;
        }

        const calculateTimeLeft = () => {
            const now = Date.now();
            const last = new Date(task.lastCompletedAt!).getTime();
            const unlocks = last + (task.cooldownMinutes! * 60 * 1000);
            const diff = unlocks - now;
            setCooldownTime(diff > 0 ? diff : 0);
        };

        calculateTimeLeft();
        const interval = setInterval(calculateTimeLeft, 1000);

        return () => clearInterval(interval);
    }, [task.lastCompletedAt, task.cooldownMinutes, task.type]);
  
    const formatTime = (ms: number) => {
        const total = Math.floor(ms / 1000);
        const hours = Math.floor(total / 3600);
        const minutes = Math.floor((total % 3600) / 60);
        const seconds = total % 60;

        if (hours > 0) return `${hours}h ${minutes}m`;
        if (minutes > 0) return `${minutes}m ${seconds}s`;
        return `${seconds}s`;
    };

    const getExpectedReward = () => {
        if (task.expectedReward !== undefined) return task.expectedReward;
        if (task.rewardType === 'fixed') return task.fixedRewardAmount || 5;
        // Base 5 + 1.5 per minute for timers
        return Math.floor(5 + (local_time_spent * 1.5));
    };

    return (
        <li style={{
            '--primary-color': status === 'active' ? '#00BB68' :
                               status === 'completed' || status === 'cooldown' ? '#2F5B3E' :
                               '#5A8A60',
            '--background-color': status === 'active' ? '#0E2016' :
                                  status === 'completed' || status === 'cooldown' ? '#111D14' :
                                  '#1D1914',

            padding: '0.75rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.625rem',
            alignItems: 'center',
            position: 'relative',

            backgroundColor: 'var(--background-color)',
            border: '2px solid var(--primary-color)',
            borderRadius: '8px',
            boxShadow: status === 'active' ? '0 0 12px 2px rgba(0, 208, 50, 0.30)' : 'none',
            zIndex: status === 'active' ? 2 : 1,
        }}>
            {/* Header (title, gains, estimation, status, type) */}
            <div style={{
                display: 'grid',
                gridTemplateColumns: 'auto 1fr auto',
                rowGap: '0.25rem',
                alignItems: 'center',
                width: '100%',
            }}>
                {status === 'active' || status === 'completed' || status === 'cooldown' ? <div style={{
                    border: '2px solid var(--primary-color)',
                    position: 'relative',
                    borderRadius: '3px', 
                    gridColumn: '1',
                    gridRow: '1 / span 2',
                    aspectRatio: "1/1", 
                    height: '16px',
                    marginRight: '0.5rem',
                }}>
                    <span className='material-symbols-rounded' style={{
                        position: 'absolute',
                        color: 'var(--primary-color)',
                        top: '50%', left: '50%',
                        translate: '-50% -50%',
                        scale: status === 'cooldown' ? '50%' : '100%'
                    }}>{status === 'active' ? 'stop' : status === 'completed' ? 'check_small' : 'timer'}</span>
                </div> : <></>}
                <h3 style={{ gridColumn: '2', gridRow: '1', textAlign: 'start', textDecorationLine: status === 'completed' || status === 'cooldown' ? 'line-through' : 'none' }}>{task.title}</h3>
                <span style={{ '--text-color': '#D4AA40', gridColumn: '3', gridRow: '1', textAlign: 'end' }}>{getExpectedReward()}</span>
                <span style={{ '--text-color': 'var(--primary-color)', gridColumn: '2', gridRow: '2', textAlign: 'start'}}>
                    {task.type.slice(0, 1).toUpperCase()}{task.type.slice(1)}
                    {status === 'active' ? ' · Active' : ''}
                    {status === 'cooldown' ? ' · Refreshing...' : ''}
                    {status === 'completed' ? ' · Done' : ''}
                </span>
                <span style={{ '--text-color': 'var(--primary-color)', gridColumn: '3', gridRow: '2', textAlign: 'end' }}>{task.rewardType === 'fixed' ? 'instant' : formatTime(task.estimatedMinutes! * 60 * 1000)}</span>
            </div>

            {/* Infos (completions, progress, cooldown) */}
            {task.type === 'habit' ? <div style={{ 
                display: 'flex', 
                flexWrap: 'wrap',
                alignItems: 'center', 
                gap: '0.25rem',
                width: '100%',
                '--text-color': '#52B06F',
            }}>
                {status === 'active' && task.rewardType === 'timer' ? <>
                    <span>Progress</span>
                    <span style={{ marginLeft: 'auto' }}> {Math.round((local_time_spent / task.estimatedMinutes!) * 100)}% </span>
                    <div style={{ flexBasis: '100%', backgroundColor: '#12311E', height: '.625rem', borderRadius: '8px', overflow: 'hidden'}}>
                        <div style={{ width: `${Math.max(0, Math.min(100, (local_time_spent / task.estimatedMinutes!) * 100))}%`, backgroundColor: 'var(--primary-color)', height: '100%' }}></div>
                    </div>
                </> : <></>}
                {task.completionCount ? <span>Completed: {task.completionCount} times</span> : <></>}
                {status === 'active' && task.rewardType === 'timer' ? <>
                    <span className='material-symbols-rounded' style={{ '--text-color': overdue ? '#A03236' : undefined, fontSize: '16px', color: 'var(--text-color)', marginLeft: 'auto' }}>timer</span>
                    <span style={{ '--text-color': overdue ? '#A03236' : undefined}}>
                        {overdue ? '+' : ''}
                        {formatTime((overdue ? -1 : 1) * (task.estimatedMinutes! - local_time_spent) * 60 * 1000)} {overdue ? 'overdue' : 'left'}
                    </span>
                </> : <></>}
                {status === 'cooldown' ? <>
                    <div style={{ flexBasis: '100%' }}></div>
                    <span>Restarts in:</span>
                    <span className='material-symbols-rounded' style={{ fontSize: '16px', color: 'var(--text-color)', marginLeft: 'auto' }}>timer</span>
                    <span>{formatTime(cooldown_time)}</span>
                </> : <></>}
            </div>: <></>}

            {/* Actions */}
            {status === 'paused' ? <div style={{ display: 'grid', columnGap: '0.5rem', gridTemplateColumns: '1fr auto', width: '100%' }}>
                <button onClick={task.rewardType === 'timer' ? () => startTask(task._id) : () => onComplete(task)}>
                    {task.timeSpentMinutes || 0 > 0 ? 'Resume Task' : task.rewardType === 'timer' ? 'Start Task' : 'Complete Task'}
                </button>
                <button style={{padding: 0, '--button-color': '#C83038'}} onClick={() => deleteTask(task._id)}>
                    <span className='material-symbols-rounded' style={{ fontSize: '24px', color: 'var(--button-color', width: '2.25rem', height: '2.25rem', padding: '5px'}}>delete</span>
                </button>
            </div> : <></>}
            {status === 'active' ? 
                <button style={{ width: '100%' }} onClick={() => onComplete(task)}>Finish Task</button> 
            : <></>}
            {status === 'cooldown' ? 
                <button style={{ '--button-color': '#C83038', width: '100%' }} onClick={() => deleteTask(task._id)}>Delete</button> 
            : <></>}
    </li>
    );
}
