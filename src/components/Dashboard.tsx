import React from 'react';
import { Task, DailyStats, User } from '../types';
import { getTodayDateString, LocalDB } from '../services/db';
import { Flame, CheckCircle, Clock, AlertTriangle, ArrowRight, Play, Star, ListTodo } from 'lucide-react';

interface DashboardProps {
  user: User;
  tasks: Task[];
  stats: DailyStats[];
  onNavigate: (tab: string) => void;
  onToggleComplete: (task: Task) => void;
  onSetFocusTask: (task: Task) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  user,
  tasks,
  stats,
  onNavigate,
  onToggleComplete,
  onSetFocusTask,
}) => {
  const todayStr = getTodayDateString();
  const todayTasks = tasks.filter((t) => t.dueDate === todayStr);
  const completedToday = todayTasks.filter((t) => t.completed);
  const pendingToday = todayTasks.filter((t) => !t.completed);

  // Completion percentage
  const totalTodayCount = todayTasks.length;
  const completionRate = totalTodayCount > 0 ? Math.round((completedToday.length / totalTodayCount) * 100) : 0;

  // Total Focus duration today
  const todayStatsRecord = stats.find((s) => s.date === todayStr);
  const focusMinutesToday = todayStatsRecord ? todayStatsRecord.focusTime : 0;
  const productivityScore = todayStatsRecord ? todayStatsRecord.productivityScore : 0;

  // Priority recommendations
  const recommendations = pendingToday
    .sort((a, b) => {
      const priorityOrder = { high: 3, medium: 2, low: 1 };
      return priorityOrder[b.priority] - priorityOrder[a.priority];
    })
    .slice(0, 3);

  // Incompleted recurring tasks
  const recurringPending = pendingToday.filter((t) => t.recurring !== 'none');

  // Greeting based on time
  const getGreeting = () => {
    const hours = new Date().getHours();
    if (hours < 12) return 'Chào buổi sáng';
    if (hours < 18) return 'Chào buổi chiều';
    return 'Chào buổi tối';
  };

  return (
    <div className="space-y-6">
      {/* Header section with Greeting and Streak */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 bg-gradient-to-tr from-slate-900 via-indigo-950 to-slate-950 text-white rounded-3xl shadow-lg relative overflow-hidden">
        {/* Decorative backdrop blobs */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute bottom-0 left-12 w-48 h-48 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none"></div>

        <div className="z-10">
          <h2 className="text-2xl font-bold tracking-tight">
            {getGreeting()}, {user.username}! ✨
          </h2>
          <p className="text-sm text-slate-300 mt-1 max-w-md">
            {completionRate === 100 && totalTodayCount > 0
              ? 'Tuyệt vời! Bạn đã hoàn thành xuất sắc tất cả công việc hôm nay!'
              : totalTodayCount > 0
              ? `Hôm nay bạn có ${totalTodayCount} công việc. Đã hoàn thành ${completedToday.length} mục (${completionRate}%).`
              : 'Hôm nay chưa có công việc nào được tạo. Hãy lên kế hoạch nhé!'}
          </p>
        </div>

        <div className="flex items-center gap-3 bg-white/10 backdrop-blur-md px-4 py-2.5 rounded-2xl z-10 shrink-0 self-start sm:self-auto border border-white/10">
          <Flame className="w-6 h-6 text-orange-500 animate-pulse fill-orange-500" />
          <div>
            <div className="text-xs text-slate-300 font-medium">Chuỗi streak</div>
            <div className="text-lg font-extrabold">{user.streak} ngày liên tiếp</div>
          </div>
        </div>
      </div>

      {/* Main Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Streak Card */}
        <div className="p-5 bg-white dark:bg-slate-900 border border-slate-205 dark:border-slate-800 rounded-2xl shadow-sm relative flex flex-col justify-between">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 bg-orange-100 dark:bg-orange-950/40 rounded-xl flex items-center justify-center text-orange-600 dark:text-orange-400 font-bold text-lg">🔥</div>
            <div>
              <p className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 tracking-wider mb-0.5">Chuỗi Streak</p>
              <p className="text-xl font-bold text-slate-900 dark:text-white leading-none">{user.streak} ngày</p>
            </div>
          </div>
          <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden mt-1">
            <div className="h-full bg-orange-500 rounded-full" style={{ width: `${Math.min(user.streak * 10, 100)}%` }}></div>
          </div>
        </div>

        {/* Productivity Score */}
        <div className="p-5 bg-white dark:bg-slate-900 border border-slate-205 dark:border-slate-800 rounded-2xl shadow-sm relative flex flex-col justify-between">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 bg-indigo-50 dark:bg-indigo-950/40 rounded-xl flex items-center justify-center text-indigo-600 dark:text-indigo-400 font-bold text-lg">⚡</div>
            <div>
              <p className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 tracking-wider mb-0.5">Điểm năng suất</p>
              <p className="text-xl font-bold text-slate-900 dark:text-white leading-none">{productivityScore}%</p>
            </div>
          </div>
          <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden mt-1">
            <div className="h-full bg-indigo-500 rounded-full" style={{ width: `${Math.min(productivityScore, 100)}%` }}></div>
          </div>
        </div>

        {/* Completion Card */}
        <div className="p-5 bg-white dark:bg-slate-900 border border-slate-205 dark:border-slate-800 rounded-2xl shadow-sm relative flex flex-col justify-between">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 bg-emerald-100 dark:bg-emerald-950/40 rounded-xl flex items-center justify-center text-emerald-600 dark:text-emerald-400 font-bold text-lg">✅</div>
            <div>
              <p className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 tracking-wider mb-0.5">Tiến độ hôm nay</p>
              <p className="text-xl font-bold text-slate-900 dark:text-white leading-none">{completionRate}%</p>
            </div>
          </div>
          <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden mt-1">
            <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${completionRate}%` }}></div>
          </div>
        </div>

        {/* Total Focus Duration */}
        <div className="p-5 bg-white dark:bg-slate-900 border border-slate-205 dark:border-slate-800 rounded-2xl shadow-sm relative flex flex-col justify-between">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 bg-sky-100 dark:bg-sky-950/40 rounded-xl flex items-center justify-center text-sky-600 dark:text-sky-400 font-bold text-lg">⏱️</div>
            <div>
              <p className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 tracking-wider mb-0.5">Tập trung hôm nay</p>
              <p className="text-xl font-bold text-slate-900 dark:text-white leading-none">{focusMinutesToday} phút</p>
            </div>
          </div>
          <div className="text-[11px] text-slate-400 dark:text-slate-500 mt-1 truncate">
            {completedToday.length} / {totalTodayCount} việc đã xong
          </div>
        </div>
      </div>

      {/* Two Columns Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column: Priority Recommendations & Habit reminders */}
        <div className="lg:col-span-7 space-y-6">
          {/* Priority task recommendations */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Star className="w-5 h-5 text-indigo-500 fill-indigo-500" />
                <h3 className="font-bold text-[15px] text-slate-900 dark:text-white">
                  Gợi ý ưu tiên hàng đầu hôm nay
                </h3>
              </div>
              <button
                onClick={() => onNavigate('tasks')}
                className="flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-500 dark:text-sky-400 dark:hover:text-sky-300 cursor-pointer"
              >
                <span>Xem checklist</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {recommendations.length === 0 ? (
              <div className="text-center py-8 bg-slate-50/50 dark:bg-slate-950/20 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Nhìn chung mọi việc dường như đã ổn thỏa! Thêm dự án mới hoặc nghỉ ngơi nhé. 👍
              </div>
            ) : (
              <div className="space-y-3">
                {recommendations.map((task) => (
                  <div
                    key={task.id}
                    className="p-3.5 bg-slate-50/50 dark:bg-slate-950/20 border border-slate-100 dark:border-slate-800/80 rounded-xl hover:shadow-sm transition-all flex items-start gap-3 group"
                  >
                    <input
                      type="checkbox"
                      checked={task.completed}
                      onChange={() => onToggleComplete(task)}
                      className="mt-1 w-4 h-4 text-indigo-600 border-slate-300 rounded focus:ring-indigo-500 cursor-pointer"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-slate-400">
                          {task.category || 'Chung'}
                        </span>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-red-600 dark:text-red-400 bg-red-50 dark:bg-rose-950/20 px-1.5 py-0.5 rounded-md">
                          Ưu tiên {task.priority === 'high' ? 'Cao' : task.priority === 'medium' ? 'Thường' : 'Thấp'}
                        </span>
                      </div>
                      <div className="font-semibold text-sm text-slate-900 dark:text-white mt-1 group-hover:text-indigo-600 dark:group-hover:text-sky-400 transition-colors">
                        {task.title}
                      </div>
                      {task.description && (
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 line-clamp-1 leading-normal">
                          {task.description}
                        </p>
                      )}
                      
                      <div className="flex gap-2.5 mt-2.5">
                        <button
                          onClick={() => onSetFocusTask(task)}
                          className="flex items-center gap-1 text-[10.5px] bg-indigo-600 hover:bg-indigo-500 text-white font-semibold px-2 py-1 rounded-lg transition-colors cursor-pointer"
                        >
                          <Play className="w-3 h-3 fill-current" />
                          <span>Bật Pomodoro</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Habits/Recurring indicators */}
          {recurringPending.length > 0 && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
              <div className="flex items-center gap-2 mb-3">
                <ListTodo className="w-5 h-5 text-indigo-500" />
                <h3 className="font-bold text-[15px] text-slate-900 dark:text-white">
                  Thói quen & Công việc lặp lại hôm nay
                </h3>
              </div>
              <div className="space-y-2">
                {recurringPending.map((task) => (
                  <div key={task.id} className="flex items-center justify-between p-2.5 bg-slate-50/50 dark:bg-slate-950/20 border border-slate-100 dark:border-slate-800/40 rounded-xl">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <input
                        type="checkbox"
                        checked={task.completed}
                        onChange={() => onToggleComplete(task)}
                        className="w-4 h-4 text-indigo-600 border-slate-300 rounded focus:ring-indigo-500 cursor-pointer"
                      />
                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {task.title}
                      </span>
                    </div>
                    <span className="text-[10px] bg-indigo-50 text-indigo-700 dark:bg-indigo-950/30 dark:text-indigo-300 border border-indigo-100 dark:border-indigo-900 px-2 py-0.5 rounded-full capitalize shrink-0 font-medium font-mono">
                      {task.recurring === 'daily' ? 'Mỗi ngày' : task.recurring === 'weekdays' ? 'Ngày trong tuần' : 'Hằng tuần'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Mini Ring Visualization & Daily Tips */}
        <div className="lg:col-span-5 space-y-6">
          {/* Ring Visualization of Completions */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm flex flex-col items-center justify-center text-center">
            <h3 className="font-bold text-sm text-slate-700 dark:text-slate-300 self-start mb-6">
              Biểu đồ phân phối ngày hôm nay
            </h3>
            
            {/* SVG Progress Ring */}
            <div className="relative w-36 h-36 flex items-center justify-center mb-4">
              <svg className="w-full h-full transform -rotate-90">
                {/* Track circle */}
                <circle
                  cx="72"
                  cy="72"
                  r="60"
                  className="stroke-slate-100 dark:stroke-slate-800"
                  strokeWidth="10"
                  fill="transparent"
                />
                {/* Indicator circle */}
                <circle
                  cx="72"
                  cy="72"
                  r="60"
                  className="stroke-indigo-600 dark:stroke-indigo-400"
                  strokeWidth="11"
                  fill="transparent"
                  strokeDasharray={`${2 * Math.PI * 60}`}
                  strokeDashoffset={`${2 * Math.PI * 60 * (1 - completionRate / 100)}`}
                  strokeLinecap="round"
                />
              </svg>
              <div className="absolute flex flex-col items-center">
                <span className="text-2xl font-extrabold text-slate-950 dark:text-white">
                  {completionRate}%
                </span>
                <span className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">
                  Hoàn thành
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 w-full pt-4 border-t border-slate-100 dark:border-slate-800 text-xs">
              <div>
                <div className="text-slate-400 font-medium">Đã hoàn thành</div>
                <div className="text-sm font-bold text-indigo-600 dark:text-indigo-400 mt-0.5">
                  {completedToday.length} công việc
                </div>
              </div>
              <div className="border-l border-slate-100 dark:border-slate-800">
                <div className="text-slate-400 font-medium">Đang chờ giải quyết</div>
                <div className="text-sm font-bold text-slate-800 dark:text-slate-200 mt-0.5">
                  {pendingToday.length} công việc
                </div>
              </div>
            </div>
          </div>

          {/* Productivity Quote block */}
          <div className="bg-gradient-to-br from-emerald-500/5 via-teal-500/5 to-teal-500/10 dark:from-emerald-950/20 dark:to-slate-950/20 border border-emerald-100 dark:border-emerald-950 rounded-2xl p-5 shadow-sm">
            <div className="flex items-start gap-3">
              <div className="p-2 bg-emerald-500 text-white rounded-xl">
                <AlertTriangle className="w-4 h-4 fill-current rotate-180" />
              </div>
              <div>
                <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                  Mẹo năng suất hằng ngày
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed mt-1.5">
                  "Hãy tiến hành áp dụng quy tắc 5 phút: Nếu bạn không thể bắt đầu một công việc nặng nhọc, hãy tự cam kết tập trung làm việc đó trong đúng 5 phút. Hầu hết các rào cản trì hoãn đều bị phá vỡ ngay sau khi bạn bắt đầu!"
                </p>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};
