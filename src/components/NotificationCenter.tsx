import React, { useEffect, useState } from 'react';
import { LocalDB } from '../services/db';
import { NotificationItem } from '../types';
import { Bell, Check, Trash2, Calendar, Coffee, AlertCircle } from 'lucide-react';
import { audioSynth } from '../utils/audio';

interface NotificationCenterProps {
  userId: string;
  onClose: () => void;
}

export const NotificationCenter: React.FC<NotificationCenterProps> = ({ userId, onClose }) => {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  useEffect(() => {
    loadNotifications();
  }, [userId]);

  const loadNotifications = () => {
    setNotifications(LocalDB.getNotifications(userId));
  };

  const handleMarkAllRead = () => {
    LocalDB.markNotificationsAsRead(userId);
    loadNotifications();
  };

  const handleClearAll = () => {
    LocalDB.clearNotifications(userId);
    setNotifications([]);
  };

  const handleTriggerMockReminder = (type: 'morning' | 'evening' | 'pomodoro') => {
    let title = '';
    let message = '';
    let notifyType: 'info' | 'reminder' | 'success' | 'warning' = 'reminder';

    if (type === 'morning') {
      title = '💡 Lập kế hoạch ngày mới!';
      message = 'Hãy dành 5 phút để lên danh sách các công việc quan trọng cần ưu tiên cho hôm nay.';
      notifyType = 'info';
    } else if (type === 'evening') {
      title = '📝 Tổng kết cuối ngày';
      message = 'Đã đến lúc nhìn lại tiến độ hôm nay của bạn và đánh dấu hoàn thành các thói quen lặp lại.';
      notifyType = 'success';
    } else {
      title = '⏰ Đã đến lúc nghỉ ngơi';
      message = 'Tuyệt vời! Bạn vừa hoàn thành một chu kỳ tập trung Pomodoro tích cực.';
      notifyType = 'warning';
    }

    LocalDB.addNotification(userId, {
      title,
      message,
      type: notifyType,
    });
    
    // Play synth sound!
    audioSynth.playFocusEnd();
    loadNotifications();
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'success': return <Check className="w-4 h-4 text-emerald-500" />;
      case 'info': return <Calendar className="w-4 h-4 text-indigo-500" />;
      case 'warning': return <Coffee className="w-4 h-4 text-amber-500" />;
      default: return <AlertCircle className="w-4 h-4 text-slate-500" />;
    }
  };

  return (
    <div className="absolute right-0 top-14 w-80 sm:w-96 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl z-50 p-4 max-h-[500px] overflow-y-auto">
      <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3 mb-3">
        <div className="flex items-center gap-1.5 font-semibold text-slate-900 dark:text-white text-sm">
          <Bell className="w-4 h-4 text-indigo-500" />
          <span>Thông báo & Nhắc nhở</span>
          {notifications.filter(n => !n.read).length > 0 && (
            <span className="w-2 h-2 rounded-full bg-red-500"></span>
          )}
        </div>
        <div className="flex gap-2">
          {notifications.length > 0 && (
            <>
              <button
                onClick={handleMarkAllRead}
                className="text-xs text-indigo-600 hover:text-indigo-500 dark:text-sky-400 dark:hover:text-sky-300 font-medium cursor-pointer"
                title="Đã đọc tất cả"
              >
                Đọc hết
              </button>
              <button
                onClick={handleClearAll}
                className="text-xs text-red-500 hover:text-red-400 font-medium cursor-pointer"
                title="Xóa tất cả"
              >
                Xóa
              </button>
            </>
          )}
        </div>
      </div>

      <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
        {notifications.length === 0 ? (
          <div className="text-center py-8 text-xs text-slate-400 dark:text-slate-500">
            Không có thông báo mới nào
          </div>
        ) : (
          notifications.map((n) => (
            <div
              key={n.id}
              className={`p-3 rounded-xl border leading-relaxed transition-all ${
                n.read
                  ? 'bg-slate-50/50 dark:bg-slate-950/20 border-slate-100 dark:border-slate-800/40 text-slate-500 dark:text-slate-400'
                  : 'bg-white dark:bg-slate-900 border-indigo-150 dark:border-indigo-950/30 font-medium text-slate-800 dark:text-slate-200 shadow-sm'
              }`}
            >
              <div className="flex gap-2.5 items-start">
                <div className="mt-0.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg shrink-0">
                  {getIcon(n.type)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    {n.title}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                    {n.message}
                  </div>
                  <div className="text-[9px] text-slate-400 mt-1">
                    {new Date(n.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
        <div className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2">
          Mô phỏng chuông nhắc nhở nhanh
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          <button
            onClick={() => handleTriggerMockReminder('morning')}
            className="py-1 px-1.5 text-[10px] bg-indigo-50 dark:bg-indigo-950/30 hover:bg-indigo-100 text-indigo-700 dark:text-indigo-300 rounded-lg border border-indigo-100 dark:border-indigo-900/40 cursor-pointer text-center"
          >
            Sáng sớm
          </button>
          <button
            onClick={() => handleTriggerMockReminder('evening')}
            className="py-1 px-1.5 text-[10px] bg-emerald-50 dark:bg-emerald-950/30 hover:bg-emerald-100 text-emerald-700 dark:text-emerald-300 rounded-lg border border-emerald-100 dark:border-emerald-900/40 cursor-pointer text-center"
          >
            Cuối ngày
          </button>
          <button
            onClick={() => handleTriggerMockReminder('pomodoro')}
            className="py-1 px-1.5 text-[10px] bg-amber-50 dark:bg-amber-950/30 hover:bg-amber-100 text-amber-700 dark:text-amber-300 rounded-lg border border-amber-100 dark:border-amber-900/40 cursor-pointer text-center"
          >
            Nghỉ ngơi
          </button>
        </div>
      </div>
    </div>
  );
};
