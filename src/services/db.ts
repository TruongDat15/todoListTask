import { Task, FocusSession, DailyStats, User, UserPreferences, NotificationItem } from '../types';

// Helper to get formatted date
export const getTodayDateString = (): string => {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// Seed default tasks for demo
const SEED_TASKS = (userId: string): Task[] => [
  {
    id: 'seed-task-1',
    userId,
    title: 'Thiết kế giao diện dashboard năng suất',
    description: 'Tối ưu hóa UI/UX cho màn hình chính, sử dụng phong cách Notion & Linear với tông màu mượt mà.',
    priority: 'high',
    dueDate: getTodayDateString(),
    category: 'Thiết kế',
    completed: false,
    estimatedTime: 45,
    actualTime: 0,
    recurring: 'none',
    order: 0,
    notes: 'Xem thêm styleguide từ Linear, định nghĩa bảng màu thấu đáo.',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'seed-task-2',
    userId,
    title: 'Luyện tập thể dục 30 phút buổi sáng',
    description: 'Chạy bộ nhẹ nhàng xung quanh công viên và thực hiện các động tác giãn cơ.',
    priority: 'medium',
    dueDate: getTodayDateString(),
    category: 'Sức khỏe',
    completed: true,
    completedAt: new Date().toISOString(),
    estimatedTime: 30,
    actualTime: 30,
    recurring: 'daily',
    order: 1,
    notes: 'Uống nước đầy đủ trước khi chạy.',
    createdAt: new Date(Date.now() - 3600000).toISOString(),
  },
  {
    id: 'seed-task-3',
    userId,
    title: 'Họp khởi động dự án mới và phân chia công việc',
    description: 'Thảo luận với nhóm phát triển về sơ đồ dữ liệu, phân công task trên Jira.',
    priority: 'high',
    dueDate: getTodayDateString(),
    category: 'Công việc',
    completed: false,
    estimatedTime: 60,
    actualTime: 0,
    recurring: 'none',
    order: 2,
    notes: 'Chuẩn bị trước slide trình bày cấu trúc db mới.',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'seed-task-4',
    userId,
    title: 'Đọc 10 trang sách về phát triển bản thân',
    description: 'Cuốn sách hiện tại: Atomic Habits - Thay đổi tí hon, hiệu quả bất ngờ.',
    priority: 'low',
    dueDate: getTodayDateString(),
    category: 'Học tập',
    completed: false,
    estimatedTime: 20,
    actualTime: 0,
    recurring: 'daily',
    order: 3,
    notes: 'Ghi lại các ý hay vào sổ tay ghi chú.',
    createdAt: new Date().toISOString(),
  }
];

const SEED_HISTORICAL_STATS = (userId: string): DailyStats[] => {
  const stats: DailyStats[] = [];
  const today = new Date();
  
  for (let i = 7; i >= 1; i--) {
    const d = new Date();
    d.setDate(today.getDate() - i);
    const dateStr = d.toISOString().split('T')[0];
    
    const completedCount = Math.floor(Math.random() * 4) + 2;
    const pendingCount = Math.floor(Math.random() * 2);
    const focusTime = (completedCount * 25) + Math.floor(Math.random() * 30);
    const score = (completedCount * 15) + Math.floor(focusTime / 5);
    
    stats.push({
      date: dateStr,
      userId,
      productivityScore: score,
      completedCount,
      pendingCount,
      focusTime,
    });
  }
  return stats;
};

// Local storage keys
const KEYS = {
  CURRENT_USER: 'optima_current_user',
  USERS: 'optima_users',
  TASKS: 'optima_tasks',
  FOCUS_SESSIONS: 'optima_focus_sessions',
  DAILY_STATS: 'optima_daily_stats',
  PREFERENCES: 'optima_preferences',
  NOTIFICATIONS: 'optima_notifications',
};

// Database class
export class LocalDB {
  
  // ----------------------------------------------------
  // MongoDB Atlas Synchronization APIs
  // ----------------------------------------------------
  
  // Synchronizes all collections on launch
  static async syncWithMongoDB(userId: string): Promise<void> {
    try {
      const res = await fetch(`/api/sync/${userId}`);
      if (res.ok) {
        const data = await res.json();
        if (data && !data.fallback) {
          // Sync profile details
          if (data.user) {
            localStorage.setItem(KEYS.CURRENT_USER, JSON.stringify(data.user));
          }
          // Sync tasks (preserve other users' offline state if any)
          if (data.tasks) {
            const otherTasks = this.getAllTasks().filter(t => t.userId !== userId);
            localStorage.setItem(KEYS.TASKS, JSON.stringify([...otherTasks, ...data.tasks]));
          }
          // Sync preferences
          if (data.preferences) {
            localStorage.setItem(`${KEYS.PREFERENCES}_${userId}`, JSON.stringify(data.preferences));
          }
          // Sync focus sessions
          if (data.sessions) {
            const otherSessions = this.getAllFocusSessions().filter(s => s.userId !== userId);
            localStorage.setItem(KEYS.FOCUS_SESSIONS, JSON.stringify([...otherSessions, ...data.sessions]));
          }
          // Sync daily stats
          if (data.stats) {
            const otherStats = this.getAllStats().filter(s => s.userId !== userId);
            localStorage.setItem(KEYS.DAILY_STATS, JSON.stringify([...otherStats, ...data.stats]));
          }
          // Sync notifications
          if (data.notifications) {
            localStorage.setItem(`${KEYS.NOTIFICATIONS}_${userId}`, JSON.stringify(data.notifications));
          }
          console.log("🔄 Cached collections successfully synced with remote MongoDB Atlas!");
        }
      }
    } catch (e) {
      console.warn("⚠️ Sync with MongoDB server failed. Running in cached offline-first mode:", e);
    }
  }

  // Bulk-imports local state to MongoDB Atlas on initial connection
  static async pushLocalDataToMongoDB(userId: string): Promise<void> {
    try {
      const payload = {
        user: this.getCurrentUser(),
        tasks: this.getTasks(userId),
        preferences: this.getPreferences(userId),
        focusSessions: this.getFocusSessions(userId),
        stats: this.getStats(userId),
        notifications: this.getNotifications(userId),
      };
      
      const res = await fetch(`/api/sync/import/${userId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await res.json();
      if (result.success) {
        console.log("📤 Imported legacy local browser records to MongoDB Atlas.");
      }
    } catch (e) {
      console.error("❌ Failed to push local data to MongoDB Atlas:", e);
    }
  }

  static getPreferences(userId: string): UserPreferences {
    const key = `${KEYS.PREFERENCES}_${userId}`;
    const stored = localStorage.getItem(key);
    if (stored) {
      try {
        return JSON.parse(stored);
      } catch (e) {
        // ignore
      }
    }
    
    const defaults: UserPreferences = {
      theme: 'light',
      pomodoroWorkTime: 25,
      pomodoroShortBreak: 5,
      pomodoroLongBreak: 15,
      morningReminderTime: '08:00',
      eveningReminderTime: '21:00',
      enableSound: true,
      enableNotifications: true,
    };
    this.savePreferences(userId, defaults);
    return defaults;
  }

  static savePreferences(userId: string, prefs: UserPreferences): void {
    const key = `${KEYS.PREFERENCES}_${userId}`;
    localStorage.setItem(key, JSON.stringify(prefs));

    // Async write-through to MongoDB
    fetch("/api/preferences", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, prefs }),
    }).catch(err => console.warn("Failed to offline-sync preferences:", err));
  }

  static getCurrentUser(): User | null {
    const stored = localStorage.getItem(KEYS.CURRENT_USER);
    if (!stored) return null;
    try {
      return JSON.parse(stored);
    } catch {
      return null;
    }
  }

  static async login(email: string, username: string): Promise<User> {
    // 1. Try backend server authorization
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, username }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.user && !data.fallback) {
          const user = data.user;
          // Retrieve legacy tasks and see if they should be migrated
          const hasLocalData = this.getTasks(user.id).length > 2;
          
          localStorage.setItem(KEYS.CURRENT_USER, JSON.stringify(user));
          
          if (hasLocalData) {
            await this.pushLocalDataToMongoDB(user.id);
          }
          
          await this.syncWithMongoDB(user.id);
          return user;
        }
      }
    } catch (err) {
      console.warn("⚠️ Server authentication failed. Falling back to offline client-side logins.", err);
    }

    // 2. Fallback to offline LocalStorage logins
    const usersJson = localStorage.getItem(KEYS.USERS) || '[]';
    let users: User[] = [];
    try {
      users = JSON.parse(usersJson);
    } catch {
      users = [];
    }

    let user = users.find(u => u.email.toLowerCase() === email.toLowerCase());
    const todayStr = getTodayDateString();

    if (!user) {
      user = {
        id: 'u_' + Math.random().toString(36).substr(2, 9),
        username: username || email.split('@')[0],
        email: email,
        avatarUrl: `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(email)}`,
        streak: 1,
        lastActiveDate: todayStr,
        createdAt: new Date().toISOString(),
      };
      users.push(user);
      localStorage.setItem(KEYS.USERS, JSON.stringify(users));
      
      const initialTasks = SEED_TASKS(user.id);
      const allTasks = this.getAllTasks();
      localStorage.setItem(KEYS.TASKS, JSON.stringify([...allTasks, ...initialTasks]));
      
      const seedStats = SEED_HISTORICAL_STATS(user.id);
      const allStats = this.getAllStats();
      localStorage.setItem(KEYS.DAILY_STATS, JSON.stringify([...allStats, ...seedStats]));
    } else {
      const lastActive = user.lastActiveDate;
      const today = new Date();
      if (lastActive && lastActive !== todayStr) {
        const lastActiveDateObj = new Date(lastActive);
        const dayDifference = Math.floor((today.getTime() - lastActiveDateObj.getTime()) / (1000 * 60 * 60 * 24));
        
        if (dayDifference === 1) {
          user.streak += 1;
        } else if (dayDifference > 1) {
          user.streak = 1;
        }
        user.lastActiveDate = todayStr;
        
        const updatedUsers = users.map(u => u.id === user!.id ? user! : u);
        localStorage.setItem(KEYS.USERS, JSON.stringify(updatedUsers));
        this.rollOverRecurringTasks(user.id, todayStr);
      }
    }

    localStorage.setItem(KEYS.CURRENT_USER, JSON.stringify(user));
    return user;
  }

  static logout(): void {
    localStorage.removeItem(KEYS.CURRENT_USER);
  }

  static updateUserStreak(userId: string, increment: boolean): void {
    const usersJson = localStorage.getItem(KEYS.USERS) || '[]';
    try {
      const users: User[] = JSON.parse(usersJson);
      const userIndex = users.findIndex(u => u.id === userId);
      if (userIndex !== -1) {
        if (increment) {
          users[userIndex].streak += 1;
        } else {
          users[userIndex].streak = Math.max(1, users[userIndex].streak - 1);
        }
        localStorage.setItem(KEYS.USERS, JSON.stringify(users));
        
        const currentUser = this.getCurrentUser();
        if (currentUser && currentUser.id === userId) {
          currentUser.streak = users[userIndex].streak;
          localStorage.setItem(KEYS.CURRENT_USER, JSON.stringify(currentUser));
        }
      }
    } catch (e) {
      // Ignore
    }
  }

  private static rollOverRecurringTasks(userId: string, todayStr: string): void {
    const tasks = this.getAllTasks();
    const updatedTasks = tasks.map(t => {
      if (t.userId === userId && t.recurring !== 'none') {
        const daysDiff = Math.floor((new Date(todayStr).getTime() - new Date(t.dueDate).getTime()) / (1000 * 60 * 60 * 24));
        if (daysDiff >= 1) {
          let shouldReset = false;
          if (t.recurring === 'daily') {
            shouldReset = true;
          } else if (t.recurring === 'weekdays') {
            const dayOfWeek = new Date(todayStr).getDay();
            shouldReset = dayOfWeek > 0 && dayOfWeek < 6;
          } else if (t.recurring === 'weekly') {
            shouldReset = daysDiff % 7 === 0;
          } else if (t.recurring === 'custom' && t.recurringCustomDays) {
            shouldReset = daysDiff % t.recurringCustomDays === 0;
          }

          if (shouldReset) {
            const updatedTask = {
              ...t,
              completed: false,
              completedAt: undefined,
              dueDate: todayStr,
              actualTime: 0,
            };
            this.saveTask(updatedTask);
            return updatedTask;
          }
        }
      }
      return t;
    });

    localStorage.setItem(KEYS.TASKS, JSON.stringify(updatedTasks));
  }

  static getAllTasks(): Task[] {
    const stored = localStorage.getItem(KEYS.TASKS);
    if (!stored) return [];
    try {
      return JSON.parse(stored);
    } catch {
      return [];
    }
  }

  static getTasks(userId: string): Task[] {
    return this.getAllTasks().filter(t => t.userId === userId);
  }

  static saveTask(task: Task): Task {
    const tasks = this.getAllTasks();
    const existingIndex = tasks.findIndex(t => t.id === task.id);
    if (existingIndex !== -1) {
      tasks[existingIndex] = task;
    } else {
      tasks.push(task);
    }
    localStorage.setItem(KEYS.TASKS, JSON.stringify(tasks));
    this.recalculateDailyStats(task.userId, task.dueDate);

    // Async write-through to MongoDB
    fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(task),
    }).catch(err => console.warn("Failed to write task to MongoDB Atlas:", err));

    return task;
  }

  static deleteTask(userId: string, taskId: string): void {
    const tasks = this.getAllTasks();
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;
    
    const filtered = tasks.filter(t => t.id !== taskId);
    localStorage.setItem(KEYS.TASKS, JSON.stringify(filtered));
    this.recalculateDailyStats(userId, task.dueDate);

    // Async write-through to MongoDB
    fetch(`/api/tasks/${userId}/${taskId}`, {
      method: "DELETE",
    }).catch(err => console.warn("Failed to delete task from MongoDB Atlas:", err));
  }

  static getAllFocusSessions(): FocusSession[] {
    const stored = localStorage.getItem(KEYS.FOCUS_SESSIONS);
    if (!stored) return [];
    try {
      return JSON.parse(stored);
    } catch {
      return [];
    }
  }

  static getFocusSessions(userId: string): FocusSession[] {
    return this.getAllFocusSessions().filter(s => s.userId === userId);
  }

  static saveFocusSession(session: FocusSession): FocusSession {
    const sessions = this.getAllFocusSessions();
    sessions.push(session);
    localStorage.setItem(KEYS.FOCUS_SESSIONS, JSON.stringify(sessions));
    
    const dateStr = session.startTime.split('T')[0];
    this.recalculateDailyStats(session.userId, dateStr);

    if (session.taskId && session.completed) {
      const tasks = this.getAllTasks();
      const taskIndex = tasks.findIndex(t => t.id === session.taskId);
      if (taskIndex !== -1) {
        tasks[taskIndex].actualTime = (tasks[taskIndex].actualTime || 0) + session.duration;
        localStorage.setItem(KEYS.TASKS, JSON.stringify(tasks));
        this.saveTask(tasks[taskIndex]);
      }
    }

    // Async write-through to MongoDB
    fetch("/api/focus-sessions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(session),
    }).catch(err => console.warn("Failed to write focus session to MongoDB Atlas:", err));

    return session;
  }

  static getAllStats(): DailyStats[] {
    const stored = localStorage.getItem(KEYS.DAILY_STATS);
    if (!stored) return [];
    try {
      return JSON.parse(stored);
    } catch {
      return [];
    }
  }

  static getStats(userId: string): DailyStats[] {
    return this.getAllStats().filter(s => s.userId === userId);
  }

  static recalculateDailyStats(userId: string, date: string): void {
    const tasks = this.getTasks(userId).filter(t => t.dueDate === date);
    const completed = tasks.filter(t => t.completed);
    
    const sessions = this.getFocusSessions(userId).filter(s => s.startTime.split('T')[0] === date && s.completed);
    const totalFocusTime = sessions.reduce((acc, curr) => acc + curr.duration, 0);

    let productivityScore = 0;
    completed.forEach(t => {
      let weight = 15;
      if (t.priority === 'high') weight = 25;
      if (t.priority === 'low') weight = 10;
      productivityScore += weight;
    });
    
    productivityScore += sessions.length * 10;

    // Constrain to maximum 100%
    productivityScore = Math.min(productivityScore, 100);

    const stats = this.getAllStats();
    const existingIndex = stats.findIndex(s => s.userId === userId && s.date === date);

    const statRecord: DailyStats = {
      date,
      userId,
      productivityScore,
      completedCount: completed.length,
      pendingCount: tasks.length - completed.length,
      focusTime: totalFocusTime,
    };

    if (existingIndex !== -1) {
      stats[existingIndex] = statRecord;
    } else {
      stats.push(statRecord);
    }

    localStorage.setItem(KEYS.DAILY_STATS, JSON.stringify(stats));

    // Async write-through to MongoDB
    fetch("/api/stats/record", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(statRecord),
    }).catch(err => console.warn("Failed to write status record to MongoDB Atlas:", err));
  }

  static saveStatsRecord(record: DailyStats): void {
    const stats = this.getAllStats();
    const index = stats.findIndex(s => s.userId === record.userId && s.date === record.date);
    if (index !== -1) {
      stats[index] = record;
    } else {
      stats.push(record);
    }
    localStorage.setItem(KEYS.DAILY_STATS, JSON.stringify(stats));

    // Async write-through to MongoDB
    fetch("/api/stats/record", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(record),
    }).catch(err => console.warn("Failed to save statistics record:", err));
  }

  static getNotifications(userId: string): NotificationItem[] {
    const stored = localStorage.getItem(`${KEYS.NOTIFICATIONS}_${userId}`);
    if (!stored) {
      const defaults: NotificationItem[] = [
        {
          id: 'n_welcome',
          title: 'Chào mừng bạn đến với Optima! 🎉',
          message: 'Lập kế hoạch cho ngày của bạn để bắt đầu đạt điểm hiệu suất cao hôm nay nhé!',
          type: 'success',
          timestamp: new Date().toISOString(),
          read: false,
        }
      ];
      localStorage.setItem(`${KEYS.NOTIFICATIONS}_${userId}`, JSON.stringify(defaults));
      return defaults;
    }
    try {
      return JSON.parse(stored);
    } catch {
      return [];
    }
  }

  static addNotification(userId: string, notify: Omit<NotificationItem, 'id' | 'timestamp' | 'read'>): NotificationItem {
    const list = this.getNotifications(userId);
    const newItem: NotificationItem = {
      ...notify,
      id: 'notif_' + Math.random().toString(36).substr(2, 9),
      timestamp: new Date().toISOString(),
      read: false,
    };
    list.unshift(newItem);
    localStorage.setItem(`${KEYS.NOTIFICATIONS}_${userId}`, JSON.stringify(list));

    // Async write-through to MongoDB
    fetch("/api/notifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newItem),
    }).catch(err => console.warn("Failed to sync notification:", err));

    return newItem;
  }

  static markNotificationsAsRead(userId: string): void {
    const list = this.getNotifications(userId).map(n => ({ ...n, read: true }));
    localStorage.setItem(`${KEYS.NOTIFICATIONS}_${userId}`, JSON.stringify(list));

    // Async write-through to MongoDB
    fetch(`/api/notifications/read/${userId}`, {
      method: "PUT",
    }).catch(err => console.warn("Failed to mark notifications read:", err));
  }

  static clearNotifications(userId: string): void {
    localStorage.setItem(`${KEYS.NOTIFICATIONS}_${userId}`, JSON.stringify([]));

    // Async write-through to MongoDB
    fetch(`/api/notifications/${userId}`, {
      method: "DELETE",
    }).catch(err => console.warn("Failed to clear notifications:", err));
  }
}
