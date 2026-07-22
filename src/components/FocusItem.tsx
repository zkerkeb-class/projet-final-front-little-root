import { useEffect, useState } from "react";
import { useTaskStore } from "../store/taskStore";
import Container from "./Container";

const formatTime = (seconds: number) => {
    const safeSeconds = Math.max(0, Math.round(seconds));
    const hours = Math.floor(safeSeconds / 3600);
    const minutes = Math.floor((safeSeconds % 3600) / 60);
    const secs = safeSeconds % 60;

    const pad = (value: number) => value.toString().padStart(2, '0');

    return hours > 0 ? `${pad(hours)}:${pad(minutes)}:${pad(secs)}` : `${pad(minutes)}:${pad(secs)}`;
};

const FocusItem = () => {
    const { active_task_id, tasks, startTask, stopTask, completeTask } = useTaskStore();
    const task = tasks.find(t => t._id === active_task_id);
    const [ elapsed_seconds, setElapsedSeconds ] = useState(0);

    useEffect(() => {
        if (!task) return;

        setElapsedSeconds(task.timeSpentMinutes ? task.timeSpentMinutes * 60 : 0);
        const interval = setInterval(() => {
            setElapsedSeconds(prev => prev + 1);
        }, 1000);

        return () => clearInterval(interval);
    }, [task]);

    if (!active_task_id || task?.rewardType !== 'timer') return <></>;
    const overdue = (task.estimatedMinutes ?? 0) * 60 - elapsed_seconds < 0;

    return (
        <Container corners={{ tl: 'root', br: 'root' }} style={{ margin: '20px', display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'relative' }}>
                <h3>Doing: {task.title}</h3>
                
                <div style={{ 
                    display: 'flex', 
                    gap: '8px', 
                    justifyContent: 'center',
                    alignItems: 'center',
                    marginBottom: '1em'
                }}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                        <h1 style={{'--text-color': overdue ? '#A03236' : '#1DBBFF', letterSpacing: '5%', minWidth: '400px'}}>
                            {overdue ? '+' : ''}{formatTime((overdue ? -1 : 1) * (task.estimatedMinutes! * 60 -  elapsed_seconds))}
                        </h1>
                        <span style={{ fontSize: '1.75rem', color: 'var(--text-muted-color)' }}>{ overdue ? 'Overdue' : 'Remaing' }</span>
                    </div>
                    <button className='icon-button' onClick={() => startTask(active_task_id)} style={{ '--button-color': '#75C5FF', '--button-background-color': '#10A9FF', marginTop: '1em' }}>
                        <span className="material-symbols-rounded"> play_arrow </span>
                        Play
                    </button>
                    <button className='icon-button' onClick={() => stopTask(active_task_id)} style={{ '--button-color': '#EBB47B', '--button-background-color': '#B58A5E', marginTop: '1em' }}>
                        <span className="material-symbols-rounded"> pause </span>
                        Pause
                    </button>
                    <button className='icon-button' onClick={() => completeTask(active_task_id)} style={{ '--button-color': '#FF464F', '--button-background-color': '#A03236', marginTop: '1em' }}>
                        <span className="material-symbols-rounded"> stop </span>
                        Finish
                    </button>
                </div>
        </Container>
    );
};

export default FocusItem;