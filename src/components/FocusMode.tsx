import React, { useState, useEffect, useRef } from 'react';
import { Task, FocusSession } from '../types';
import { getTodayDateString, LocalDB } from '../services/db';
import { audioSynth } from '../utils/audio';
import { formatTime } from '../utils/helpers';
import { 
  Play, Pause, RotateCcw, AlertCircle, Coffee, Compass, Moon, Trees, CloudRain, Waves, CircleSlash
} from 'lucide-react';

interface FocusModeProps {
  userId: string;
  tasks: Task[];
  activeTask: Task | null;
  onSetFocusTask: (task: Task | null) => void;
  onSessionComplete: (session: FocusSession) => void;
}

type AmbientTheme = 'space' | 'forest' | 'rain' | 'ocean' | 'none';

export const FocusMode: React.FC<FocusModeProps> = ({
  userId,
  tasks,
  activeTask,
  onSetFocusTask,
  onSessionComplete,
}) => {
  // Config
  const prefs = LocalDB.getPreferences(userId);
  const workMinutes = prefs.pomodoroWorkTime;
  const shortBreakMinutes = prefs.pomodoroShortBreak;
  const longBreakMinutes = prefs.pomodoroLongBreak;

  // Mode state: 'work' | 'short_break' | 'long_break'
  const [sessionType, setSessionType] = useState<'work' | 'short_break' | 'long_break'>('work');
  const [ambientTheme, setAmbientTheme] = useState<AmbientTheme>('none');

  // Timer values (in seconds)
  const getInitialSeconds = (type: typeof sessionType) => {
    if (type === 'work') return workMinutes * 60;
    if (type === 'short_break') return shortBreakMinutes * 60;
    return longBreakMinutes * 60;
  };

  const [timeLeft, setTimeLeft] = useState(getInitialSeconds('work'));
  const [isActive, setIsActive] = useState(false);

  // Trackers
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const startTimeRef = useRef<string | null>(null);

  // Effect to reset countdown when default parameters change in settings
  useEffect(() => {
    if (!isActive) {
      setTimeLeft(getInitialSeconds(sessionType));
    }
  }, [workMinutes, shortBreakMinutes, longBreakMinutes, sessionType]);

  // Main Timer Logic
  useEffect(() => {
    if (isActive) {
      if (!startTimeRef.current) {
        startTimeRef.current = new Date().toISOString();
      }

      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            handleComplete();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isActive]);

  const handleTogglePlay = () => {
    if (!isActive) {
      audioSynth.playFocusStart();
    }
    setIsActive(!isActive);
  };

  const handleReset = () => {
    setIsActive(false);
    setTimeLeft(getInitialSeconds(sessionType));
    startTimeRef.current = null;
  };

  const handleComplete = () => {
    setIsActive(false);
    audioSynth.playFocusEnd();

    const duration = Math.round((getInitialSeconds(sessionType) - timeLeft) / 60) || 1;

    // Trigger complete session save
    const newSession: FocusSession = {
      id: 'sess_' + Math.random().toString(36).substr(2, 9),
      userId,
      taskId: sessionType === 'work' && activeTask ? activeTask.id : undefined,
      startTime: startTimeRef.current || new Date().toISOString(),
      duration: sessionType === 'work' ? workMinutes : sessionType === 'short_break' ? shortBreakMinutes : longBreakMinutes,
      completed: true,
      type: sessionType,
    };

    onSessionComplete(newSession);

    // Prompt user on screen
    alert(
      sessionType === 'work'
        ? `Tuyệt vời! Bạn đã hoàn thành xu sắc 1 chu kỳ tập trung ${workMinutes} phút!`
        : `Thời gian nghỉ ngơi đã hết, hãy sẵn sàng quay lại guồng quay công việc nhé!`
    );

    // Auto toggle mode
    if (sessionType === 'work') {
      setSessionType('short_break');
      setTimeLeft(getInitialSeconds('short_break'));
    } else {
      setSessionType('work');
      setTimeLeft(getInitialSeconds('work'));
    }
    startTimeRef.current = null;
  };

  const handleModeChange = (type: typeof sessionType) => {
    setIsActive(false);
    setSessionType(type);
    setTimeLeft(getInitialSeconds(type));
    startTimeRef.current = null;
  };

  // SVG Progress Ring calculations
  const totalSeconds = getInitialSeconds(sessionType);
  const strokeOffsetRatio = totalSeconds > 0 ? (totalSeconds - timeLeft) / totalSeconds : 0;
  const radius = 90;
  const circumference = 2 * Math.PI * radius;

  // Background and Theme Gradient definitions depending on ambient and mode
  const getThemeClasses = () => {
    if (ambientTheme === 'space') {
      return {
        cardBg: 'bg-indigo-950/80 border-indigo-900/60 text-slate-100',
        gradient: 'from-slate-950 via-indigo-950 to-slate-900',
        accentText: 'text-indigo-400',
        ringStroke: 'stroke-indigo-500',
      };
    }
    if (ambientTheme === 'forest') {
      return {
        cardBg: 'bg-emerald-950/80 border-emerald-900/60 text-emerald-100',
        gradient: 'from-emerald-950 via-slate-900 to-emerald-900/80',
        accentText: 'text-emerald-400',
        ringStroke: 'stroke-emerald-500',
      };
    }
    if (ambientTheme === 'rain') {
      return {
        cardBg: 'bg-sky-950/80 border-sky-900/60 text-sky-100',
        gradient: 'from-indigo-950 via-sky-950 to-slate-950',
        accentText: 'text-sky-400',
        ringStroke: 'stroke-sky-500',
      };
    }
    if (ambientTheme === 'ocean') {
      return {
        cardBg: 'bg-cyan-950/80 border-cyan-900/60 text-cyan-100',
        gradient: 'from-cyan-950 via-slate-950 to-cyan-900/80',
        accentText: 'text-cyan-400',
        ringStroke: 'stroke-cyan-500',
      };
    }

    // Default Linear minimal style
    return {
      cardBg: 'bg-white dark:bg-slate-905 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-150',
      gradient: 'from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900',
      accentText: 'text-indigo-600 dark:text-indigo-400',
      ringStroke: 'stroke-indigo-600 dark:stroke-indigo-450',
    };
  };

  const theme = getThemeClasses();

  return (
    <div className={`min-h-[80vh] flex flex-col justify-between p-6 sm:p-8 rounded-3xl bg-gradient-to-tr ${theme.gradient} transition-all duration-700 relative overflow-hidden`}>
      {/* Absolute Backdrop ambient layers */}
      {ambientTheme === 'space' && <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-indigo-900/10 via-slate-950/10 to-transparent pointer-events-none animate-pulse"></div>}
      {ambientTheme === 'forest' && <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-emerald-900/10 via-slate-950/10 to-transparent pointer-events-none animate-pulse"></div>}
      
      {/* Top row: Mode selector */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 z-10 w-full mb-6">
        <div className="flex bg-slate-200/50 dark:bg-slate-900/80 p-1.5 rounded-2xl border border-slate-200/50 dark:border-slate-800/80 backdrop-blur-md">
          <button
            onClick={() => handleModeChange('work')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              sessionType === 'work'
                ? 'bg-white dark:bg-slate-850 shadow-sm text-slate-900 dark:text-white'
                : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-350'
            }`}
          >
            Tập trung ({workMinutes}m)
          </button>
          <button
            onClick={() => handleModeChange('short_break')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              sessionType === 'short_break'
                ? 'bg-white dark:bg-slate-850 shadow-sm text-slate-900 dark:text-white'
                : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-350'
            }`}
          >
            Nghỉ ngắn ({shortBreakMinutes}m)
          </button>
          <button
            onClick={() => handleModeChange('long_break')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              sessionType === 'long_break'
                ? 'bg-white dark:bg-slate-850 shadow-sm text-slate-900 dark:text-white'
                : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-350'
            }`}
          >
            Nghỉ dài ({longBreakMinutes}m)
          </button>
        </div>

        {/* Ambient audio selection */}
        <div className="flex items-center gap-1 bg-white/10 dark:bg-slate-900/40 p-1 rounded-xl backdrop-blur-sm border border-slate-200/20 dark:border-slate-800/40">
          <button
            onClick={() => setAmbientTheme('none')}
            className={`p-2 rounded-lg cursor-pointer transition-colors ${ambientTheme === 'none' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'}`}
            title="Tắt âm thanh môi trường"
          >
            <CircleSlash className="w-4 h-4" />
          </button>
          <button
            onClick={() => setAmbientTheme('space')}
            className={`p-2 rounded-lg cursor-pointer transition-colors ${ambientTheme === 'space' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'}`}
            title="Theme vũ trụ tĩnh lặng"
          >
            <Compass className="w-4 h-4" />
          </button>
          <button
            onClick={() => setAmbientTheme('forest')}
            className={`p-2 rounded-lg cursor-pointer transition-colors ${ambientTheme === 'forest' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'}`}
            title="Thung lũng rừng xanh"
          >
            <Trees className="w-4 h-4" />
          </button>
          <button
            onClick={() => setAmbientTheme('rain')}
            className={`p-2 rounded-lg cursor-pointer transition-colors ${ambientTheme === 'rain' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'}`}
            title="Mưa rơi phố cổ"
          >
            <CloudRain className="w-4 h-4" />
          </button>
          <button
            onClick={() => setAmbientTheme('ocean')}
            className={`p-2 rounded-lg cursor-pointer transition-colors ${ambientTheme === 'ocean' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'}`}
            title="Sóng biển rì rào"
          >
            <Waves className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Middle row: Large Timer Display & Wave animation */}
      <div className="flex-1 flex flex-col items-center justify-center z-10 py-10">
        
        {/* Progress Ring container */}
        <div className="relative w-64 h-64 sm:w-72 sm:h-72 flex items-center justify-center">
          <svg className="w-full h-full transform -rotate-90">
            {/* Background ring track with high contrast */}
            <circle
              cx="128"
              cy="128"
              r={radius}
              className="stroke-slate-200/30 dark:stroke-slate-800/60"
              strokeWidth="6"
              fill="transparent"
            />
            {/* Animated Ring Indicator */}
            <circle
              cx="128"
              cy="128"
              r={radius}
              className={theme.ringStroke}
              strokeWidth="7"
              fill="transparent"
              strokeDasharray={`${circumference}`}
              strokeDashoffset={`${circumference * (1 - strokeOffsetRatio)}`}
              strokeLinecap="round"
              style={{ transition: 'stroke-dashoffset 0.5s linear' }}
            />
          </svg>

          {/* Time digits */}
          <div className="absolute flex flex-col items-center">
            <span className="text-4xl sm:text-5xl font-black font-mono tracking-tight text-slate-900 dark:text-white">
              {formatTime(timeLeft)}
            </span>
            <span className="text-[10px] sm:text-xs text-slate-450 dark:text-slate-400 uppercase tracking-widest font-black mt-2">
              {sessionType === 'work' ? 'Đang Tập Trung' : 'Thời Gian Nghỉ'}
            </span>
          </div>
        </div>

        {/* Action Controls cluster */}
        <div className="flex items-center gap-4 mt-8">
          <button
            onClick={handleReset}
            className="p-3.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-2xl cursor-pointer text-slate-500 transition-colors"
            title="Đồng hồ lại từ đầu"
          >
            <RotateCcw className="w-5 h-5" />
          </button>

          <button
            onClick={handleTogglePlay}
            className="w-14 h-14 rounded-2xl bg-indigo-600 hover:bg-indigo-500 hover:scale-105 active:scale-95 text-white flex items-center justify-center cursor-pointer shadow-md shadow-indigo-200 dark:shadow-none transition-all"
            title={isActive ? 'Tạm dừng tập trung' : 'Khởi chạy tập trung'}
          >
            {isActive ? <Pause className="w-6 h-6 fill-current" /> : <Play className="w-6 h-6 fill-current ml-1" />}
          </button>
        </div>
      </div>

      {/* Bottom Row: Active Task attachment widget */}
      <div className="z-10 bg-white/50 dark:bg-slate-900/60 backdrop-blur-md border border-slate-250/20 dark:border-slate-800/30 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4 mt-6">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-indigo-50 dark:bg-slate-800 rounded-xl text-indigo-600 dark:text-sky-400 shrink-0">
            {sessionType === 'work' ? <Compass className="w-5 h-5" /> : <Coffee className="w-5 h-5" />}
          </div>
          <div className="text-center sm:text-left">
            <div className="text-xs text-slate-400 font-semibold uppercase">Đang liên kết nhiệm vụ</div>
            <div className="text-sm font-bold mt-0.5 text-slate-900 dark:text-white">
              {activeTask ? activeTask.title : 'Chưa có nhiệm vụ nào được chọn'}
            </div>
          </div>
        </div>

        <div className="flex gap-2">
          {activeTask ? (
            <button
              onClick={() => onSetFocusTask(null)}
              className="py-2 px-3 bg-red-50 dark:bg-rose-950/20 text-red-600 dark:text-rose-400 border border-red-150 rounded-xl text-xs font-semibold cursor-pointer"
            >
              Hủy liên kết
            </button>
          ) : (
            <select
              onChange={(e) => {
                const found = tasks.find(t => t.id === e.target.value);
                if (found) onSetFocusTask(found);
              }}
              className="py-2 px-3 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-xl text-xs dark:text-slate-300 focus:outline-none cursor-pointer"
            >
              <option value="">-- Chọn một công việc để tập trung --</option>
              {tasks.filter(t => !t.completed).map(t => (
                <option key={t.id} value={t.id}>{t.title}</option>
              ))}
            </select>
          )}
        </div>
      </div>

    </div>
  );
};
