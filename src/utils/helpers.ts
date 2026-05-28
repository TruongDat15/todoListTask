export const formatTime = (seconds: number): string => {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

export const getPriorityLabel = (priority: 'low' | 'medium' | 'high'): string => {
  switch (priority) {
    case 'high': return 'Cao';
    case 'medium': return 'Trung bình';
    case 'low': return 'Thấp';
    default: return 'Khác';
  }
};

export const getPriorityColor = (priority: 'low' | 'medium' | 'high'): string => {
  switch (priority) {
    case 'high': return 'text-red-600 bg-red-50 dark:text-red-400 dark:bg-rose-950/40 border-red-200 dark:border-rose-900';
    case 'medium': return 'text-amber-600 bg-amber-50 dark:text-amber-400 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900';
    case 'low': return 'text-emerald-600 bg-emerald-50 dark:text-emerald-400 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900';
    default: return 'text-slate-600 bg-slate-50 dark:text-slate-400 border-slate-200';
  }
};

// Generates csv text for user data export
import { Task, FocusSession, DailyStats } from '../types';

export const exportUserData = (tasks: Task[], sessions: FocusSession[], stats: DailyStats[]): string => {
  const data = {
    exportDate: new Date().toISOString(),
    tasks,
    sessions,
    statistics: stats,
  };
  return JSON.stringify(data, null, 2);
};
