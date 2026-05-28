export type Priority = 'low' | 'medium' | 'high';

export type RecurringType = 'none' | 'daily' | 'weekdays' | 'weekly' | 'custom';

export interface Task {
  id: string;
  userId: string;
  title: string;
  description: string;
  priority: Priority;
  dueDate: string; // YYYY-MM-DD
  category: string; // e.g., Work, Personal, Habits, Health, etc.
  completed: boolean;
  completedAt?: string; // ISO string
  estimatedTime: number; // in minutes
  actualTime: number; // in minutes
  recurring: RecurringType;
  recurringCustomDays?: number; // e.g., every N days
  order: number;
  notes?: string;
  createdAt: string; // ISO string
}

export interface FocusSession {
  id: string;
  userId: string;
  taskId?: string;
  startTime: string; // ISO string
  duration: number; // in minutes
  completed: boolean;
  type: 'pomodoro' | 'short_break' | 'long_break';
}

export interface DailyStats {
  date: string; // YYYY-MM-DD
  userId: string;
  productivityScore: number;
  completedCount: number;
  pendingCount: number;
  focusTime: number; // in minutes
}

export interface User {
  id: string;
  username: string;
  email: string;
  avatarUrl?: string;
  streak: number;
  lastActiveDate?: string; // YYYY-MM-DD
  createdAt: string;
}

export interface UserPreferences {
  theme: 'light' | 'dark';
  pomodoroWorkTime: number; // in minutes
  pomodoroShortBreak: number; // in minutes
  pomodoroLongBreak: number; // in minutes
  morningReminderTime: string; // HH:MM
  eveningReminderTime: string; // HH:MM
  enableSound: boolean;
  enableNotifications: boolean;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'reminder' | 'success' | 'warning';
  timestamp: string; // ISO string
  read: boolean;
}
