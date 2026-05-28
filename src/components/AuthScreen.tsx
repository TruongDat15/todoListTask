import React, { useState } from 'react';
import { LocalDB } from '../services/db';
import { User } from '../types';
import { LogIn, Sparkles, CheckSquare, Target, Activity } from 'lucide-react';

interface AuthScreenProps {
  onLoginSuccess: (user: User) => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({ onLoginSuccess }) => {
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [isRegister, setIsRegister] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!email || !email.includes('@')) {
      setError('Vui lòng nhập địa chỉ email hợp lệ.');
      return;
    }

    if (isRegister && !username.trim()) {
      setError('Vui lòng nhập tên người dùng của bạn.');
      return;
    }

    try {
      const user = await LocalDB.login(email.trim(), username.trim());
      onLoginSuccess(user);
    } catch (err) {
      setError('Đã xảy ra lỗi khi đăng nhập. Vui lòng thử lại.');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-4 transition-colors duration-300">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 shadow-xl relative overflow-hidden transition-all duration-300">
        
        {/* Decorative ambient background */}
        <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-indigo-500 via-sky-500 to-emerald-500"></div>
        <div className="absolute -top-24 -right-24 w-48 h-48 bg-sky-100 dark:bg-sky-950/20 rounded-full blur-3xl -z-10 pointer-events-none"></div>
        <div className="absolute -bottom-24 -left-24 w-48 h-48 bg-emerald-100 dark:bg-emerald-950/20 rounded-full blur-3xl -z-10 pointer-events-none"></div>

        <div className="flex flex-col items-center text-center mb-8">
          <div className="p-3 bg-gradient-to-tr from-indigo-500 to-sky-500 text-white rounded-2xl shadow-lg mb-4">
            <Sparkles className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Chào mừng bạn đến với Optima
          </h1>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400 max-w-xs">
            Trình quản lý công việc thông minh, tối ưu thói quen & đo lường hiệu suất mỗi ngày.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-3 text-xs text-red-600 bg-red-50 dark:text-rose-400 dark:bg-rose-950/30 border border-red-100 dark:border-rose-900/50 rounded-xl leading-relaxed">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
              Địa chỉ Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="example@gmail.com"
              className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:border-indigo-500 dark:focus:border-indigo-500 text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 rounded-2xl text-sm transition-all focus:outline-none focus:ring-1 focus:ring-indigo-500"
              required
            />
          </div>

          {isRegister && (
            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                Tên của bạn
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Nhập tên hiển thị..."
                className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:border-indigo-500 dark:focus:border-indigo-500 text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 rounded-2xl text-sm transition-all focus:outline-none focus:ring-1 focus:ring-indigo-500"
                required={isRegister}
              />
            </div>
          )}

          <button
            type="submit"
            className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-gradient-to-r from-indigo-600 to-sky-600 hover:from-indigo-500 hover:to-sky-500 text-white font-medium rounded-2xl text-sm shadow-md shadow-indigo-200 dark:shadow-none hover:shadow-lg transition-all focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            {isRegister ? 'Tạo Tài Khoản & Bắt Đầu' : 'Tiếp Tục Với Email / Đăng Nhập'}
          </button>
        </form>

        <div className="mt-6 pt-6 border-t border-slate-100 dark:border-slate-800 text-center">
          <button
            type="button"
            onClick={() => {
              setIsRegister(!isRegister);
              setError('');
            }}
            className="text-xs font-medium text-indigo-600 hover:text-indigo-500 dark:text-sky-400 dark:hover:text-sky-300 transition-colors cursor-pointer"
          >
            {isRegister ? 'Đã có tài khoản? Đăng nhập ngay' : 'Bạn là người dùng mới? Đăng ký tại đây'}
          </button>
        </div>

        {/* Feature list preview inside Auth */}
        <div className="mt-8 grid grid-cols-3 gap-2 text-center text-[11px] text-slate-400 dark:text-slate-500 border-t border-slate-100 dark:border-slate-800 pt-6">
          <div className="flex flex-col items-center">
            <CheckSquare className="w-5 h-5 mb-1 text-slate-400 dark:text-slate-500" />
            <span>Checklist Daily</span>
          </div>
          <div className="flex flex-col items-center">
            <Target className="w-5 h-5 mb-1 text-slate-400 dark:text-slate-500" />
            <span>Thống Kê Năng Suất</span>
          </div>
          <div className="flex flex-col items-center">
            <Activity className="w-5 h-5 mb-1 text-slate-400 dark:text-slate-500" />
            <span>Pomodoro Focus</span>
          </div>
        </div>

      </div>
    </div>
  );
};
