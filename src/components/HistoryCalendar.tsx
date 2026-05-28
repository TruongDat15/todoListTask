import React, { useState } from 'react';
import { Task, DailyStats, FocusSession } from '../types';
import { getTodayDateString, LocalDB } from '../services/db';
import { ChevronLeft, ChevronRight, Calendar, Award, CheckCircle2, Clock, XCircle, Download } from 'lucide-react';
import { exportUserData } from '../utils/helpers';

interface HistoryCalendarProps {
  userId: string;
  tasks: Task[];
  stats: DailyStats[];
  sessions: FocusSession[];
}

export const HistoryCalendar: React.FC<HistoryCalendarProps> = ({
  userId,
  tasks,
  stats,
  sessions,
}) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDateStr, setSelectedDateStr] = useState<string>(getTodayDateString());

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  // Navigation handlers
  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  // Generate calendar days
  const getDaysInMonth = (y: number, m: number) => {
    return new Date(y, m + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (y: number, m: number) => {
    return new Date(y, m, 1).getDay(); // 0 is Sunday, 1 is Monday ...
  };

  const daysInMonth = getDaysInMonth(year, month);
  const firstDayIndex = getFirstDayOfMonth(year, month); // leading empty days

  const calendarDays: { dateStr: string; dayNum: number; isCurrentMonth: boolean }[] = [];

  // Previous month trailing days
  const prevMonthDays = getDaysInMonth(year, month - 1);
  for (let i = firstDayIndex - 1; i >= 0; i--) {
    const dayNum = prevMonthDays - i;
    const dStr = new Date(year, month - 1, dayNum).toISOString().split('T')[0];
    calendarDays.push({ dateStr: dStr, dayNum, isCurrentMonth: false });
  }

  // Current month days
  for (let d = 1; d <= daysInMonth; d++) {
    const dStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    calendarDays.push({ dateStr: dStr, dayNum: d, isCurrentMonth: true });
  }

  // Next month leading days to complete full grid rows (6 rows * 7 columns = 42 cells)
  const remainingCells = 42 - calendarDays.length;
  for (let n = 1; n <= remainingCells; n++) {
    const dStr = new Date(year, month + 1, n).toISOString().split('T')[0];
    calendarDays.push({ dateStr: dStr, dayNum: n, isCurrentMonth: false });
  }

  // Find stats for a date
  const getStatsForDate = (dateStr: string) => {
    return stats.find((s) => s.date === dateStr);
  };

  // Click handler on date
  const handleDateClick = (dateStr: string) => {
    setSelectedDateStr(dateStr);
  };

  // Selected date details
  const selectedStats = stats.find((s) => s.date === selectedDateStr);
  const selectedTasks = tasks.filter((t) => t.dueDate === selectedDateStr);
  const selectedCompleted = selectedTasks.filter((t) => t.completed);
  const selectedPending = selectedTasks.filter((t) => !t.completed);

  const selectedSessions = sessions.filter(
    (s) => s.startTime.split('T')[0] === selectedDateStr && s.completed
  );

  // Month labels in Vietnamese
  const vtMonthNames = [
    'Tháng 1', 'Tháng 2', 'Tháng 3', 'Tháng 4', 'Tháng 5', 'Tháng 6',
    'Tháng 7', 'Tháng 8', 'Tháng 9', 'Tháng 10', 'Tháng 11', 'Tháng 12'
  ];

  // Document export handler
  const handleExportDataClick = () => {
    try {
      const exportJson = exportUserData(tasks, sessions, stats);
      const blob = new Blob([exportJson], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `optima_report_productivity_${getTodayDateString()}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch {
      // Ignore
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Title + Export PDF/JSON Report */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Calendar className="w-5 h-5 text-indigo-500" />
            <span>Lịch sử năng suất hằng ngày</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">Duyệt lại nhật ký công việc, tổng số phút tập trung và điểm năng suất hằng ngày.</p>
        </div>
        <button
          onClick={handleExportDataClick}
          className="flex items-center gap-1.5 self-start sm:self-auto bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-800 dark:hover:bg-slate-750 dark:text-slate-200 border border-slate-250 dark:border-slate-700 text-xs py-2 px-3.5 rounded-xl cursor-pointer shadow-sm transition-all font-semibold"
        >
          <Download className="w-4 h-4" />
          <span>Xuất báo cáo dữ liệu</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column: Calendar selector */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-bold text-sm text-slate-700 dark:text-slate-300">
              {vtMonthNames[month]}, {year}
            </h3>
            <div className="flex gap-1 bg-slate-50 dark:bg-slate-950 p-1 rounded-xl border border-slate-200/50 dark:border-slate-800">
              <button
                onClick={handlePrevMonth}
                className="p-1.5 hover:bg-white dark:hover:bg-slate-950 rounded-lg cursor-pointer text-slate-500 hover:text-indigo-600 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={handleNextMonth}
                className="p-1.5 hover:bg-white dark:hover:bg-slate-950 rounded-lg cursor-pointer text-slate-500 hover:text-indigo-600 transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Weekdays names */}
          <div className="grid grid-cols-7 gap-1 text-center font-bold text-[10.5px] uppercase text-slate-400 tracking-wider mb-2">
            <span>CN</span>
            <span>T2</span>
            <span>T3</span>
            <span>T4</span>
            <span>T5</span>
            <span>T6</span>
            <span>T7</span>
          </div>

          {/* Day Cells Grid */}
          <div className="grid grid-cols-7 gap-1.5">
            {calendarDays.map((cell, idx) => {
              const activeStats = getStatsForDate(cell.dateStr);
              const isSelected = selectedDateStr === cell.dateStr;
              const isToday = cell.dateStr === getTodayDateString();

              // Determine heat intensity level based on productivity score
              let heatColor = 'hover:bg-slate-50 dark:hover:bg-slate-950';
              if (activeStats && activeStats.productivityScore > 0) {
                const score = activeStats.productivityScore;
                if (score >= 60) {
                  heatColor = isSelected ? 'bg-indigo-600 text-white' : 'bg-indigo-100 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border-indigo-200';
                } else if (score >= 30) {
                  heatColor = isSelected ? 'bg-indigo-600 text-white' : 'bg-emerald-100 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 border-emerald-200';
                } else {
                  heatColor = isSelected ? 'bg-indigo-600 text-white' : 'bg-indigo-50 dark:bg-indigo-950/15 text-indigo-500 dark:text-indigo-400';
                }
              }

              return (
                <button
                  key={idx}
                  onClick={() => handleDateClick(cell.dateStr)}
                  className={`aspect-square p-1 rounded-xl text-xs font-semibold flex flex-col items-center justify-between border ring-inset transition-all relative cursor-pointer ${
                    isSelected 
                      ? 'bg-indigo-600 border-indigo-600 text-white shadow-sm font-bold z-10' 
                      : !cell.isCurrentMonth
                      ? 'text-slate-300 dark:text-slate-700 border-transparent hover:bg-slate-50 dark:hover:bg-slate-950/20'
                      : isToday
                      ? 'border-indigo-500 text-indigo-600 dark:text-sky-400'
                      : 'border-slate-100 dark:border-slate-800'
                  } ${!isSelected ? heatColor : ''}`}
                >
                  <span className="self-end text-[11px] leading-none">{cell.dayNum}</span>
                  {activeStats && activeStats.productivityScore > 0 && !isSelected && (
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 dark:bg-indigo-400 mb-0.5 animate-pulse"></span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="mt-5 flex gap-4 text-[10.5px] font-semibold text-slate-500 justify-center">
            <div className="flex items-center gap-1">
              <span className="w-3 h-3 bg-indigo-50 border border-slate-100 dark:border-slate-800 rounded-lg"></span>
              <span>Chưa có dữ liệu</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="w-3 h-3 bg-indigo-100 dark:bg-indigo-950/40 rounded-lg"></span>
              <span>Năng suất vừa phải</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="w-3 h-3 bg-emerald-100 dark:bg-emerald-950/30 rounded-lg"></span>
              <span>Năng suất Tích cực</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="w-3 h-3 bg-indigo-200 dark:bg-indigo-950/70 rounded-lg"></span>
              <span>Năng suất Đột phá</span>
            </div>
          </div>
        </div>

        {/* Right Column: Day Inspection Details */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
          <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
            <div className="text-xs text-slate-450 dark:text-slate-500 font-bold uppercase tracking-wider">Thông tin ngày chọn</div>
            <h3 className="font-extrabold text-slate-900 dark:text-white text-[15px] mt-0.5 flex items-center gap-1.5">
              <span>{new Date(selectedDateStr).toLocaleDateString('vi-VN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
            </h3>
          </div>

          {/* Quick Metrics display */}
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 bg-slate-50/50 dark:bg-slate-950/20 border border-slate-100 dark:border-slate-800/40 rounded-xl text-center">
              <Award className="w-5 h-5 text-indigo-500 mx-auto" />
              <div className="text-[10px] text-slate-400 mt-1 font-semibold uppercase">Điểm năng suất</div>
              <div className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">{selectedStats ? selectedStats.productivityScore : 0} pts</div>
            </div>

            <div className="p-3 bg-slate-50/50 dark:bg-slate-950/20 border border-slate-100 dark:border-slate-800/40 rounded-xl text-center">
              <Clock className="w-5 h-5 text-indigo-500 mx-auto" />
              <div className="text-[10px] text-slate-400 mt-1 font-semibold uppercase">Tập trung</div>
              <div className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">{selectedStats ? selectedStats.focusTime : 0} phút</div>
            </div>
          </div>

          <div className="space-y-3 pt-2">
            <h4 className="font-bold text-xs text-slate-400 uppercase tracking-wider">
              Danh sách checklist ngày này ({selectedCompleted.length} / {selectedTasks.length})
            </h4>

            {selectedTasks.length === 0 ? (
              <div className="text-center py-6 text-xs text-slate-450 dark:text-slate-500 italic bg-slate-50/50 dark:bg-slate-950/10 rounded-xl border border-dashed border-slate-200">
                Không tìm thấy dữ liệu công việc được gán cho ngày này.
              </div>
            ) : (
              <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                {selectedTasks.map((t) => (
                  <div key={t.id} className="p-2.5 bg-slate-50/50 dark:bg-slate-950/20 border border-slate-100 dark:border-slate-800/30 rounded-xl flex items-start gap-2">
                    {t.completed ? (
                      <CheckCircle2 className="w-4 h-4 text-indigo-600 mt-0.5 shrink-0" />
                    ) : (
                      <XCircle className="w-4 h-4 text-slate-350 dark:text-slate-650 mt-0.5 shrink-0" />
                    )}
                    <span className={`text-xs ${t.completed ? 'text-slate-400 line-through' : 'text-slate-800 dark:text-slate-200 font-medium'}`}>
                      {t.title}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {selectedSessions.length > 0 && (
            <div className="space-y-2 border-t border-slate-50 dark:border-slate-800/40 pt-3">
              <h4 className="font-bold text-xs text-slate-400 uppercase tracking-wider flex items-center gap-1">
                <span>Nhật ký chu kỳ Focus ({selectedSessions.length})</span>
              </h4>
              <div className="space-y-1 px-1">
                {selectedSessions.map((s, index) => (
                  <div key={index} className="flex justify-between text-[11px] font-medium text-slate-500 py-1">
                    <span>• Pomodoro ({s.duration} phút)</span>
                    <span className="font-mono text-slate-400">
                      {new Date(s.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>

      </div>

    </div>
  );
};
