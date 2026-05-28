import React, { useState } from 'react';
import { UserPreferences, User, DailyStats } from '../types';
import { LocalDB, getTodayDateString } from '../services/db';
import { Settings as SettingsIcon, Bell, Volume2, Clock, ShieldAlert, Sparkles, LogOut, Check } from 'lucide-react';

interface SettingsProps {
  userId: string;
  user: User;
  onLogout: () => void;
  onPreferencesUpdate: (prefs: UserPreferences) => void;
  onStatsBackfill: (stats: DailyStats[]) => void;
}

export const Settings: React.FC<SettingsProps> = ({
  userId,
  user,
  onLogout,
  onPreferencesUpdate,
  onStatsBackfill,
}) => {
  const currentPrefs = LocalDB.getPreferences(userId);

  // Form states
  const [pomodoroWorkTime, setPomodoroWorkTime] = useState(currentPrefs.pomodoroWorkTime);
  const [pomodoroShortBreak, setPomodoroShortBreak] = useState(currentPrefs.pomodoroShortBreak);
  const [pomodoroLongBreak, setPomodoroLongBreak] = useState(currentPrefs.pomodoroLongBreak);
  const [morningReminderTime, setMorningReminderTime] = useState(currentPrefs.morningReminderTime);
  const [eveningReminderTime, setEveningReminderTime] = useState(currentPrefs.eveningReminderTime);
  const [enableSound, setEnableSound] = useState(currentPrefs.enableSound);
  const [enableNotifications, setEnableNotifications] = useState(currentPrefs.enableNotifications);

  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSuccess(false);

    const updatedPrefs: UserPreferences = {
      theme: currentPrefs.theme,
      pomodoroWorkTime,
      pomodoroShortBreak,
      pomodoroLongBreak,
      morningReminderTime,
      eveningReminderTime,
      enableSound,
      enableNotifications,
    };

    LocalDB.savePreferences(userId, updatedPrefs);
    onPreferencesUpdate(updatedPrefs);

    setTimeout(() => {
      setSaving(false);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 2500);
    }, 400);
  };

  // Backfill historical statistics for visual demonstration
  const handleTriggerBackfill = () => {
    const backfilledStats: DailyStats[] = [];
    const todayStr = getTodayDateString();

    // Create unique stats values spanning 7 past days
    for (let i = 7; i >= 1; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];

      const completedCount = Math.floor(Math.random() * 4) + 2; // 2 to 5 tasks
      const pendingCount = Math.floor(Math.random() * 2);
      const focusTime = completedCount * 25 + Math.floor(Math.random() * 30);
      const productivityScore = completedCount * 15 + Math.floor(focusTime / 5);

      const record: DailyStats = {
        date: dateStr,
        userId,
        productivityScore,
        completedCount,
        pendingCount,
        focusTime,
      };

      LocalDB.saveStatsRecord(record);
      backfilledStats.push(record);
    }

    onStatsBackfill(backfilledStats);
    alert('Chúc mừng! Dữ liệu 7 ngày qua đã được tạo và lưu trữ thành công để bạn xem biểu đồ trực quan!');
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      
      {/* Title */}
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <SettingsIcon className="w-5 h-5 text-indigo-505" />
          <span>Thiết lập preferences & Cấu hình ứng dụng</span>
        </h2>
        <p className="text-xs text-slate-400 mt-1">Cấu hình thời gian tập trung Pomodoro hằng ngày, thời điểm nhắc nhở và quản trị cơ sở dữ liệu.</p>
      </div>

      <form onSubmit={handleSave} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm space-y-6">
        
        {/* User context card info */}
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            {user.avatarUrl && (
              <img src={user.avatarUrl} alt="Avatar" className="w-12 h-12 rounded-full border border-slate-200" referrerPolicy="no-referrer" />
            )}
            <div>
              <div className="font-extrabold text-sm text-slate-950 dark:text-white">{user.username}</div>
              <div className="text-xs text-slate-400">{user.email}</div>
            </div>
          </div>
          
          <button
            type="button"
            onClick={onLogout}
            className="flex items-center gap-1 bg-red-50 hover:bg-red-100 dark:bg-rose-950/20 text-red-600 dark:text-rose-450 text-xs py-2 px-3 rounded-xl border border-red-200/50 cursor-pointer font-bold transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Đăng xuất</span>
          </button>
        </div>

        {/* Section 1: Pomodoro settings */}
        <div className="space-y-4">
          <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
            <Clock className="w-4 h-4 text-indigo-500" />
            <span>Định mức thời gian Pomodoro (phút)</span>
          </h3>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-500 mb-1">Chu kỳ tập trung</label>
              <input
                type="number"
                min="5"
                max="60"
                value={pomodoroWorkTime}
                onChange={(e) => setPomodoroWorkTime(Number(e.target.value))}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-xl text-xs dark:text-slate-300 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-500 mb-1">Nghỉ ngơi ngắn</label>
              <input
                type="number"
                min="1"
                max="30"
                value={pomodoroShortBreak}
                onChange={(e) => setPomodoroShortBreak(Number(e.target.value))}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-xl text-xs dark:text-slate-300 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-500 mb-1">Nghỉ ngơi dài</label>
              <input
                type="number"
                min="1"
                max="60"
                value={pomodoroLongBreak}
                onChange={(e) => setPomodoroLongBreak(Number(e.target.value))}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-xl text-xs dark:text-slate-300 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Section 2: Habits notification alarm prompts */}
        <div className="space-y-4 border-t border-slate-100 dark:border-slate-800 pt-5">
          <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
            <Bell className="w-4 h-4 text-indigo-500" />
            <span>Giờ giấc nhắc lập kế hoạch & Tổng kết</span>
          </h3>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-bold text-slate-500 mb-1">Nhắc lập kế hoạch buổi sáng</label>
              <input
                type="time"
                value={morningReminderTime}
                onChange={(e) => setMorningReminderTime(e.target.value)}
                className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-xl text-xs dark:text-slate-300 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-500 mb-1">Nhắc nhở tổng kết buổi tối</label>
              <input
                type="time"
                value={eveningReminderTime}
                onChange={(e) => setEveningReminderTime(e.target.value)}
                className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-xl text-xs dark:text-slate-300 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Section 3: Audio or Browser notification switches */}
        <div className="space-y-3 border-t border-slate-100 dark:border-slate-800 pt-5">
          <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2 mb-2">
            <Volume2 className="w-4 h-4 text-indigo-500" />
            <span>Âm thanh & Thông báo trình duyệt</span>
          </h3>

          <div className="flex items-center justify-between p-3.5 bg-slate-50/50 dark:bg-slate-950/20 border border-slate-100 dark:border-slate-800/45 rounded-xl">
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-white">Bật âm thanh chuông báo</div>
              <div className="text-[10.5px] text-slate-450 mt-0.5">Phát nhạc chuông zen khi bắt đầu / hoàn thành Pomodoro.</div>
            </div>
            <input
              type="checkbox"
              checked={enableSound}
              onChange={(e) => setEnableSound(e.target.checked)}
              className="w-4.5 h-4.5 text-indigo-600 border-slate-300 rounded focus:ring-indigo-500 cursor-pointer"
            />
          </div>

          <div className="flex items-center justify-between p-3.5 bg-slate-50/50 dark:bg-slate-950/20 border border-slate-100 dark:border-slate-800/45 rounded-xl">
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-white">Bật nhắc nhở hệ thống</div>
              <div className="text-[10.5px] text-slate-450 mt-0.5">Hiển thị trong hộp nhận tin phản hồi thông báo in-app.</div>
            </div>
            <input
              type="checkbox"
              checked={enableNotifications}
              onChange={(e) => setEnableNotifications(e.target.checked)}
              className="w-4.5 h-4.5 text-indigo-600 border-slate-300 rounded focus:ring-indigo-500 cursor-pointer"
            />
          </div>
        </div>

        {/* Submit */}
        <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800 pt-5">
          <div className="flex items-center gap-1">
            {success && (
              <span className="flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400 font-bold bg-emerald-50 dark:bg-emerald-950/20 py-1.5 px-3 rounded-lg">
                <Check className="w-4 h-4" />
                <span>Đã cập nhật tùy chọn thành công!</span>
              </span>
            )}
          </div>
          <button
            type="submit"
            disabled={saving}
            className="py-2.5 px-5 bg-indigo-650 hover:bg-indigo-600 text-white font-bold text-xs rounded-xl shadow-md cursor-pointer disabled:opacity-40"
          >
            {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
          </button>
        </div>
      </form>

      {/* Advanced DB seeding */}
      <div className="bg-amber-500/5 border border-amber-500/20 dark:border-amber-950 rounded-2xl p-6 shadow-xs space-y-4">
        <h3 className="font-bold text-sm text-slate-950 dark:text-slate-100 flex items-center gap-1.5">
          <ShieldAlert className="w-4 h-4 text-amber-600" />
          <span>Khu vực nhà phát triển / Bản demo thử nghiệm</span>
        </h3>
        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
          Nếu bạn vừa tạo tài khoản mới và chưa có điểm năng suất lịch sử, hãy nhấn nút dưới đây để <strong>tự động mô phỏng & điền sẵn dữ liệu năng suất của 7 ngày trước</strong>. Biểu đồ trong tab Thống kê sẽ hiển thị các cột điểm đẹp mắt ngay lập tức!
        </p>
        <button
          onClick={handleTriggerBackfill}
          className="flex items-center gap-1 bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold py-2.5 px-4 rounded-xl cursor-pointer transition-all"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Điền sẵn 7 ngày điểm năng suất</span>
        </button>
      </div>

    </div>
  );
};
