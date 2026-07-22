import React, { useState } from 'react';
import { useTaskStore } from '../store/taskStore';
import './TaskForm.css';

interface TaskFormProps {
  onClose?: () => void;
}

export function TaskForm({ onClose }: TaskFormProps) {
  const addTask = useTaskStore(state => state.addTask);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<'one-off' | 'habit'>('one-off');
  const [rewardType, setRewardType] = useState<'timer' | 'fixed'>('timer');
  const [estimatedMinutes, setEstimatedMinutes] = useState(25);
  const [fixedRewardAmount, setFixedRewardAmount] = useState(5);
  const [cooldownMinutes, setCooldownMinutes] = useState(1440); // Default to 24 hours

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    await addTask({
      title,
      description,
      type,
      rewardType,
      estimatedMinutes: rewardType === 'timer' ? estimatedMinutes : undefined,
      fixedRewardAmount: rewardType === 'fixed' ? fixedRewardAmount : undefined,
      cooldownMinutes: type === 'habit' ? cooldownMinutes : undefined
    });

    setTitle('');
    setDescription('');
    if (onClose) onClose();
  };

  return (
    <form className="task-form pixel-box" onSubmit={handleSubmit}>
      <h3 className="form-title">New Quest</h3>
      
      <div className="form-group">
        <label>Title</label>
        <input 
          type="text" 
          value={title} 
          onChange={e => setTitle(e.target.value)} 
          placeholder="e.g. Defeat the laundry"
          required
        />
      </div>

      <div className="form-group">
        <label>Quest Type</label>
        <select value={type} onChange={e => setType(e.target.value as 'one-off' | 'habit')}>
          <option value="one-off">One-Off Task</option>
          <option value="habit">Daily Habit</option>
        </select>
      </div>

      <div className="form-group">
        <label>Reward Type</label>
        <select value={rewardType} onChange={e => setRewardType(e.target.value as 'timer' | 'fixed')}>
          <option value="timer">Timer (Focus)</option>
          <option value="fixed">Fixed (Quick Check)</option>
        </select>
      </div>

      {rewardType === 'timer' && (
        <div className="form-group">
          <label>Est. Minutes (Pomodoro)</label>
          <input 
            type="number" 
            value={estimatedMinutes} 
            onChange={e => setEstimatedMinutes(Number(e.target.value))} 
            min="1"
          />
        </div>
      )}

      {rewardType === 'fixed' && (
        <div className="form-group">
          <label>Spore Reward</label>
          <input 
            type="number" 
            value={fixedRewardAmount} 
            onChange={e => setFixedRewardAmount(Number(e.target.value))} 
            min="1"
          />
        </div>
      )}

      {type === 'habit' && (
        <div className="form-group">
          <label>Cooldown (Minutes)</label>
          <input 
            type="number" 
            value={cooldownMinutes} 
            onChange={e => setCooldownMinutes(Number(e.target.value))} 
            min="1"
          />
        </div>
      )}

      <div className="form-actions">
        {onClose && (
          <button type="button" className="btn-cancel" onClick={onClose}>
            Cancel
          </button>
        )}
        <button type="submit" className="btn-submit">
          Add
        </button>
      </div>
    </form>
  );
}
