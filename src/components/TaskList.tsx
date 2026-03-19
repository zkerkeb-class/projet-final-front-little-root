import React, { useEffect, useState } from 'react';
import { useTaskStore, type Task } from '../store/taskStore';
import { TaskForm } from './TaskForm';
import { TaskItem } from './TaskItem';
import './TaskList.css';

export function TaskList() {
  const { tasks, isLoading, fetchTasks, completeTask } = useTaskStore();
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const handleComplete = async (task: Task) => {
    // For now, we assume completion takes the estimated minutes. 
    // In a full implementation, this might link to a Pomodoro timer.
    const spores = await completeTask(task._id, task.estimatedMinutes || 25);
    if (spores > 0) {
      // Optional: Add a fun little local state notification for spores earned
      console.log(`Earned ${spores} spores!`);
    }
  };

  return (
    <div className="task-container">
      <div className="task-header">
        <h2>Quests</h2>
        <button 
          className="btn-add-task"
          onClick={() => setShowForm(!showForm)}
        >
          {showForm ? 'Close' : '+ New Quest'}
        </button>
      </div>

      {showForm && <TaskForm onClose={() => setShowForm(false)} />}

      {isLoading && <p>Loading quests...</p>}

      <ul className="task-list">
        {tasks.map(task => (
          <TaskItem key={task._id} task={task} onComplete={handleComplete} />
        ))}
        {tasks.length === 0 && !isLoading && (
          <p className="empty-state">No active quests. Time to relax, or create a new one!</p>
        )}
      </ul>
    </div>
  );
}
