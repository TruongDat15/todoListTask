/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { getTodayDateString, LocalDB } from './services/db';
import { User, Task, FocusSession, DailyStats, NotificationItem } from './types';
import { AuthScreen } from './components/AuthScreen';
import { Dashboard } from './components/Dashboard';
import { TasksList } from './components/TasksList';
import { HistoryCalendar } from './components/HistoryCalendar';
import { Statistics } from './components/Statistics';
import { FocusMode } from './components/FocusMode';
import { Settings } from './components/Settings';
import { NotificationCenter } from './components/NotificationCenter';
import { 
  CheckSquare, Bell, Sun, Moon, Sparkles, Clock, BarChart3, Calendar, Settings as SettingsIcon, LogOut, CheckSquare as TaskIcon, Sparkles as LogoIcon, Menu, X
} from 'lucide-react';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [currentTab, setCurrentTab] = useState<string>('dashboard');
  const [activeTask, setActiveTask] = useState<Task | null>(null);

  // App metrics state
  const [tasks, setTasks] = useState<Task[]>([]);
  const [stats, setStats] = useState<DailyStats[]>([]);
  const [sessions, setSessions] = useState<FocusSession[]>([]);

  // Preferences & Layouts
  const [darkMode, setDarkMode] = useState<boolean>(false);
  const [showNotifications, setShowNotifications] = useState<boolean>(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);

  // Fetch initial data upon login
  useEffect(() => {
    const activeUser = LocalDB.getCurrentUser();
    if (activeUser) {
      setUser(activeUser);
      loadUserData(activeUser.id);
      
      const prefs = LocalDB.getPreferences(activeUser.id);
      setDarkMode(prefs.theme === 'dark');
    }
  }, []);

  // Sync dark class with document element
  useEffect(() => {
    const root = window.document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [darkMode]);

  const loadUserData = async (userId: string) => {
    // Load local/offline cached data first for instant UI response
    setTasks(LocalDB.getTasks(userId));
    setStats(LocalDB.getStats(userId));
    setSessions(LocalDB.getFocusSessions(userId));

    // Force recalculate today's stats record
    const todayStr = getTodayDateString();
    LocalDB.recalculateDailyStats(userId, todayStr);
    setStats(LocalDB.getStats(userId));

    // Fetch and merge fresh records from MongoDB Atlas in the background
    try {
      await LocalDB.syncWithMongoDB(userId);
      // Update UI with the final synchronised data
      setTasks(LocalDB.getTasks(userId));
      setStats(LocalDB.getStats(userId));
      setSessions(LocalDB.getFocusSessions(userId));
    } catch (e) {
      console.warn("Background sync with MongoDB Atlas failed:", e);
    }
  };

  const handleLoginSuccess = (loggedInUser: User) => {
    setUser(loggedInUser);
    loadUserData(loggedInUser.id);
    
    const prefs = LocalDB.getPreferences(loggedInUser.id);
    setDarkMode(prefs.theme === 'dark');
  };

  const handleLogout = () => {
    LocalDB.logout();
    setUser(null);
    setCurrentTab('dashboard');
    setActiveTask(null);
  };

  const handleThemeToggle = () => {
    if (!user) return;
    const nextDark = !darkMode;
    setDarkMode(nextDark);
    
    const prefs = LocalDB.getPreferences(user.id);
    LocalDB.savePreferences(user.id, {
      ...prefs,
      theme: nextDark ? 'dark' : 'light',
    });
  };

  // Add Task handler
  const handleAddTask = (newTaskData: Omit<Task, 'id' | 'userId' | 'createdAt'>) => {
    if (!user) return;
    const newTask: Task = {
      ...newTaskData,
      id: 'task_' + Math.random().toString(36).substr(2, 9),
      userId: user.id,
      createdAt: new Date().toISOString(),
    };
    LocalDB.saveTask(newTask);
    
    // Refresh
    loadUserData(user.id);
  };

  // Toggle checklist complete handler
  const handleToggleComplete = (task: Task) => {
    if (!user) return;
    const updated: Task = {
      ...task,
      completed: !task.completed,
      completedAt: !task.completed ? new Date().toISOString() : undefined,
    };
    LocalDB.saveTask(updated);
    loadUserData(user.id);
  };

  // Generic Task Update handler (for notes, estimates, etc)
  const handleUpdateTask = (updatedTask: Task) => {
    if (!user) return;
    LocalDB.saveTask(updatedTask);
    loadUserData(user.id);
  };

  // Delete task handler
  const handleDeleteTask = (taskId: string) => {
    if (!user) return;
    LocalDB.deleteTask(user.id, taskId);
    
    if (activeTask && activeTask.id === taskId) {
      setActiveTask(null);
    }
    loadUserData(user.id);
  };

  // Focus Task link handler
  const handleSetFocusTask = (task: Task | null) => {
    setActiveTask(task);
    setCurrentTab('focus');
  };

  // Completed Pomodoro handler
  const handleSessionComplete = (session: FocusSession) => {
    if (!user) return;
    LocalDB.saveFocusSession(session);
    loadUserData(user.id);
  };

  // Stats backfill handler from settings
  const handleStatsBackfill = (updatedStatsList: DailyStats[]) => {
    if (!user) return;
    setStats(updatedStatsList);
  };

  // Preferences Change (Short break, etc)
  const handlePreferencesUpdate = (prefs: any) => {
    if (!user) return;
    setDarkMode(prefs.theme === 'dark');
  };

  if (!user) {
    return <AuthScreen onLoginSuccess={handleLoginSuccess} />;
  }

  // Active Tab View selector
  const renderActiveView = () => {
    switch (currentTab) {
      case 'dashboard':
        return (
          <Dashboard
            user={user}
            tasks={tasks}
            stats={stats}
            onNavigate={(tab) => {
              setCurrentTab(tab);
              setIsMobileMenuOpen(false);
            }}
            onToggleComplete={handleToggleComplete}
            onSetFocusTask={handleSetFocusTask}
          />
        );
      case 'tasks':
        return (
          <TasksList
            userId={user.id}
            tasks={tasks}
            onAddTask={handleAddTask}
            onUpdateTask={handleUpdateTask}
            onDeleteTask={handleDeleteTask}
            onSetFocusTask={handleSetFocusTask}
          />
        );
      case 'calendar':
        return (
          <HistoryCalendar
            userId={user.id}
            tasks={tasks}
            stats={stats}
            sessions={sessions}
          />
        );
      case 'statistics':
        return (
          <Statistics
            userId={user.id}
            tasks={tasks}
            stats={stats}
            sessions={sessions}
          />
        );
      case 'focus':
        return (
          <FocusMode
            userId={user.id}
            tasks={tasks}
            activeTask={activeTask}
            onSetFocusTask={handleSetFocusTask}
            onSessionComplete={handleSessionComplete}
          />
        );
      case 'settings':
        return (
          <Settings
            userId={user.id}
            user={user}
            onLogout={handleLogout}
            onPreferencesUpdate={handlePreferencesUpdate}
            onStatsBackfill={handleStatsBackfill}
          />
        );
      default:
        return <div>Not Found</div>;
    }
  };

  // Find unread count
  const unreadNotifications = LocalDB.getNotifications(user.id).filter(n => !n.read).length;

  return (
    <div className="min-h-screen flex bg-[#F8F9FB] dark:bg-slate-950 text-slate-800 dark:text-slate-100 transition-colors duration-350">
      
      {/* Sidebar navigation panel - Hidden on small mobile */}
      <aside className="hidden md:flex flex-col w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 shrink-0 select-none">
        
        {/* Brand Banner */}
        <div className="p-6 pb-2 mb-4 flex items-center gap-3">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white font-bold select-none">O</div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white mb-0">Optima</h1>
        </div>

        {/* User context overlay info */}
        <div className="p-4 mx-3 mb-2 bg-slate-50 dark:bg-slate-900/20 rounded-xl flex items-center gap-2.5">
          {user.avatarUrl && (
            <img src={user.avatarUrl} alt="User Avatar" className="w-8 h-8 rounded-full bg-slate-100 border border-slate-200" referrerPolicy="no-referrer" />
          )}
          <div className="min-w-0">
            <div className="text-xs font-bold text-slate-900 dark:text-white truncate">{user.username}</div>
            <div className="text-[10px] text-slate-400 truncate">{user.email}</div>
          </div>
        </div>

        {/* Nav list block */}
        <nav className="flex-1 px-3 py-4 space-y-1">
          <button
            onClick={() => setCurrentTab('dashboard')}
            className={`w-full flex items-center gap-3 px-3 py-2 rounded-md font-medium text-sm transition-colors cursor-pointer ${
              currentTab === 'dashboard'
                ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-sky-400 font-semibold'
                : 'text-slate-600 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800/50'
            }`}
          >
            <Sparkles className="w-4 h-4 animate-pulse text-indigo-550 dark:text-sky-400" />
            <span>Dashboard chính</span>
          </button>

          <button
            onClick={() => setCurrentTab('tasks')}
            className={`w-full flex items-center gap-3 px-3 py-2 rounded-md font-medium text-sm transition-colors cursor-pointer ${
              currentTab === 'tasks'
                ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-sky-400 font-semibold'
                : 'text-slate-600 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800/50'
            }`}
          >
            <TaskIcon className="w-4 h-4" />
            <span>Checklist hằng ngày</span>
          </button>

          <button
            onClick={() => setCurrentTab('calendar')}
            className={`w-full flex items-center gap-3 px-3 py-2 rounded-md font-medium text-sm transition-colors cursor-pointer ${
              currentTab === 'calendar'
                ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-sky-400 font-semibold'
                : 'text-slate-600 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800/50'
            }`}
          >
            <Calendar className="w-4 h-4" />
            <span>Nhật ký & Lịch sử</span>
          </button>

          <button
            onClick={() => setCurrentTab('statistics')}
            className={`w-full flex items-center gap-3 px-3 py-2 rounded-md font-medium text-sm transition-colors cursor-pointer ${
              currentTab === 'statistics'
                ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-sky-400 font-semibold'
                : 'text-slate-600 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800/50'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            <span>Phân tích hiệu suất</span>
          </button>

          <button
            onClick={() => setCurrentTab('focus')}
            className={`w-full flex items-center gap-3 px-3 py-2 rounded-md font-medium text-sm transition-colors cursor-pointer ${
              currentTab === 'focus'
                ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-sky-400 font-semibold'
                : 'text-slate-600 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800/50'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>Pomodoro (Focus)</span>
          </button>

          <button
            onClick={() => setCurrentTab('settings')}
            className={`w-full flex items-center gap-3 px-3 py-2 rounded-md font-medium text-sm transition-colors cursor-pointer ${
              currentTab === 'settings'
                ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-sky-400 font-semibold'
                : 'text-slate-600 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800/50'
            }`}
          >
            <SettingsIcon className="w-4 h-4" />
            <span>Cài đặt hệ thống</span>
          </button>
        </nav>

        {/* Upgrade Banner matching Design HTML */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 mb-2 mx-3">
          <div className="p-4 bg-slate-50 dark:bg-slate-900/50 rounded-xl">
            <p className="text-[10px] text-slate-400 dark:text-slate-500 uppercase tracking-wider font-bold mb-0.5">Gói Pro Plan</p>
            <p className="text-xs font-semibold mb-3 text-slate-800 dark:text-slate-200">Mở khóa phân tích & AI</p>
            <button className="w-full py-1.5 bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white text-white dark:text-slate-900 rounded-lg text-[11px] font-medium transition-colors cursor-pointer font-semibold">Nâng cấp ngay</button>
          </div>
        </div>

        {/* Footer logout label */}
        <div className="p-4 border-t border-slate-105 dark:border-slate-800">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2 p-2 rounded-xl text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-rose-950/20 text-xs font-semibold select-none cursor-pointer text-left"
          >
            <LogOut className="w-4 h-4" />
            <span>Đăng xuất tài khoản</span>
          </button>
        </div>
      </aside>

      {/* Main workspace arena */}
      <div className="flex-1 flex flex-col min-w-0">
        
        {/* Sticky top Navigation bar */}
        <header className="sticky top-0 bg-white/85 dark:bg-slate-900/85 backdrop-blur-md border-b border-slate-200/65 dark:border-slate-800/80 p-4 z-40 flex items-center justify-between select-none">
          <div className="flex items-center gap-2">
            {/* Mobile burger toggle */}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="md:hidden p-1.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-xl cursor-pointer"
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            
            <div className="text-xs bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-405 font-bold font-mono px-3 py-1 rounded-xl">
              UTC: 2026-05-28
            </div>
          </div>

          <div className="flex items-center gap-2 relative">
            {/* Dark & Light toggle */}
            <button
              onClick={handleThemeToggle}
              className="p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl cursor-pointer transition-colors"
              title="Đổi chủ đề sáng/tối"
            >
              {darkMode ? <Sun className="w-4.5 h-4.5 text-amber-500" /> : <Moon className="w-4.5 h-4.5" />}
            </button>

            {/* Notification alert hub */}
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className="p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl relative cursor-pointer"
              title="Thông báo & nhắc nhở"
            >
              <Bell className="w-4.5 h-4.5" />
              {unreadNotifications > 0 && (
                <span className="absolute top-1.5 right-1.5 w-4 h-4 bg-red-500 text-white font-bold text-[8px] flex items-center justify-center rounded-full">
                  {unreadNotifications}
                </span>
              )}
            </button>

            {/* Slide-out notifications wrapper */}
            {showNotifications && (
              <NotificationCenter
                userId={user.id}
                onClose={() => setShowNotifications(false)}
              />
            )}
          </div>
        </header>

        {/* Mobile slide-out nav overlay */}
        {isMobileMenuOpen && (
          <div className="md:hidden fixed inset-0 z-50 flex">
            {/* Backdrop cover */}
            <div 
              onClick={() => setIsMobileMenuOpen(false)} 
              className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs"
            ></div>
            
            {/* Draw content */}
            <div className="relative w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 p-4 space-y-4 flex flex-col">
              <div className="flex justify-between items-center pb-2 border-b border-slate-100">
                <div className="flex items-center gap-1.5">
                  <LogoIcon className="w-4.5 h-4.5 text-indigo-505" />
                  <span className="font-black text-xs">Optima Menu</span>
                </div>
                <button 
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-2 py-2 border-b border-slate-100/60 dark:border-slate-850">
                {user.avatarUrl && <img src={user.avatarUrl} className="w-8 h-8 rounded-full" />}
                <span className="text-xs font-bold truncate">{user.username}</span>
              </div>

              <nav className="flex-1 space-y-1">
                {[
                  { tab: 'dashboard', label: 'Dashboard chính', icon: <Sparkles className="w-4.5 h-4.5" /> },
                  { tab: 'tasks', label: 'Checklist hằng ngày', icon: <TaskIcon className="w-4.5 h-4.5" /> },
                  { tab: 'calendar', label: 'Nhật ký & Lịch sử', icon: <Calendar className="w-4.5 h-4.5" /> },
                  { tab: 'statistics', label: 'Phân tích hiệu suất', icon: <BarChart3 className="w-4.5 h-4.5" /> },
                  { tab: 'focus', label: 'Pomodoro (Focus Mode)', icon: <Clock className="w-4.5 h-4.5" /> },
                  { tab: 'settings', label: 'Cài đặt hệ thống', icon: <SettingsIcon className="w-4.5 h-4.5" /> },
                ].map(item => (
                  <button
                    key={item.tab}
                    onClick={() => {
                      setCurrentTab(item.tab);
                      setIsMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl font-semibold text-xs transition-colors cursor-pointer ${
                      currentTab === item.tab
                        ? 'bg-indigo-50/70 dark:bg-indigo-950/40 text-indigo-600 dark:text-sky-400'
                        : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-350'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                ))}
              </nav>

              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-2 p-2 rounded-xl text-slate-400 hover:text-red-500 hover:bg-slate-50 dark:hover:bg-rose-950/20 text-xs font-semibold select-none cursor-pointer text-left border-t border-slate-105"
              >
                <LogOut className="w-4 h-4" />
                <span>Đăng xuất tài khoản</span>
              </button>
            </div>
          </div>
        )}

        {/* Content body wrapper */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto">
          <div className="max-w-6xl mx-auto">
            {renderActiveView()}
          </div>
        </main>

      </div>

    </div>
  );
}
