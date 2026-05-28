import React, { useMemo } from 'react';
import { Task, DailyStats, FocusSession } from '../types';
import { BarChart3, TrendingUp, Award, Flame, CalendarRange, PieChart } from 'lucide-react';

interface StatisticsProps {
  userId: string;
  tasks: Task[];
  stats: DailyStats[];
  sessions: FocusSession[];
}

export const Statistics: React.FC<StatisticsProps> = ({
  userId,
  tasks,
  stats,
  sessions,
}) => {
  // Sort stats chronological
  const last7DaysStats = useMemo(() => {
    return [...stats]
      .filter((s) => s.userId === userId)
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-7);
  }, [stats, userId]);

  // General metrics
  const totalCompleted = tasks.filter((t) => t.completed).length;
  const totalPending = tasks.filter((t) => !t.completed).length;
  const totalFocusMinutes = sessions.filter((s) => s.completed).reduce((sum, s) => sum + s.duration, 0);

  // Focus intervals completed count
  const focusCount = sessions.filter((s) => s.completed && s.type === 'pomodoro').length;

  // Distribution by priority
  const priorityDistribution = useMemo(() => {
    const dist = { high: 0, medium: 0, low: 0 };
    tasks.forEach((t) => {
      dist[t.priority] = (dist[t.priority] || 0) + 1;
    });
    return dist;
  }, [tasks]);

  // Category distribution
  const categoryDistribution = useMemo(() => {
    const dist: Record<string, number> = {};
    tasks.forEach((t) => {
      if (t.category) {
        dist[t.category] = (dist[t.category] || 0) + 1;
      }
    });
    return dist;
  }, [tasks]);

  // Productivity level score max value for SVG auto scale
  const maxScore = useMemo(() => {
    if (last7DaysStats.length === 0) return 100;
    const maxVal = Math.max(...last7DaysStats.map((s) => s.productivityScore));
    return maxVal > 0 ? Math.ceil(maxVal / 10) * 10 : 100;
  }, [last7DaysStats]);

  return (
    <div className="space-y-6">
      
      {/* Title */}
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-indigo-500" />
          <span>Dashboard phân tích & Xu hướng hiệu suất</span>
        </h2>
        <p className="text-xs text-slate-400 mt-1">Đo lường chi tiết chỉ số hoàn thành thói quen, điểm số tích lũy hằng ngày và phân phối thời gian.</p>
      </div>

      {/* Stats Summary Bento Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm text-center">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mx-auto mb-2">
            <Award className="w-5 h-5" />
          </div>
          <div className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Tổng việc đã xong</div>
          <div className="text-2xl font-black text-slate-900 dark:text-white mt-1">{totalCompleted}</div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm text-center">
          <div className="w-10 h-10 rounded-xl bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 flex items-center justify-center mx-auto mb-2">
            <Flame className="w-5 h-5" />
          </div>
          <div className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Phiên Pomodoro</div>
          <div className="text-2xl font-black text-slate-900 dark:text-white mt-1">{focusCount} chu kỳ</div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm text-center">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto mb-2">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Mức độ tập trung</div>
          <div className="text-2xl font-black text-slate-900 dark:text-white mt-1">{totalFocusMinutes} phút</div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm text-center">
          <div className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-950/40 text-sky-600 dark:text-sky-450 flex items-center justify-center mx-auto mb-2">
            <CalendarRange className="w-5 h-5" />
          </div>
          <div className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Đang chờ xử lý</div>
          <div className="text-2xl font-black text-slate-900 dark:text-white mt-1">{totalPending}</div>
        </div>

      </div>

      {/* Productivity Trends Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* SVG Productivity scores bar chart (last 7 days stats) */}
        <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
              <span>Biểu đồ biến thiên điểm số (7 ngày qua)</span>
            </h3>
            <span className="text-[10px] bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300 font-bold px-2 py-0.5 rounded-md">
              Score Trend
            </span>
          </div>

          {last7DaysStats.length === 0 ? (
            <div className="py-24 text-center text-xs text-slate-400">
              Chưa đủ dữ liệu biến thiên lịch sử. Hãy tích lũy điểm trong ngày để vẽ biểu đồ nhé!
            </div>
          ) : (
            <div className="h-64 relative">
              <svg className="w-full h-full" viewBox="0 0 500 240">
                {/* Grid lines */}
                {[0, 0.25, 0.5, 0.75, 1].map((ratio, index) => {
                  const y = 20 + 180 * (1 - ratio);
                  const label = Math.round(maxScore * ratio);
                  return (
                    <g key={index}>
                      <line
                        x1="45"
                        y1={y}
                        x2="480"
                        y2={y}
                        className="stroke-slate-100 dark:stroke-slate-800/60"
                        strokeDasharray="4 4"
                      />
                      <text
                        x="10"
                        y={y + 4}
                        className="fill-slate-400 font-mono text-[9px] font-semibold"
                      >
                        {label}
                      </text>
                    </g>
                  );
                })}

                {/* Bars drawing */}
                {last7DaysStats.map((stat, idx) => {
                  const x = 55 + idx * 60;
                  const scoreRatio = stat.productivityScore / maxScore;
                  const barHeight = 180 * scoreRatio;
                  const barY = 200 - barHeight;

                  // Format day label
                  const dObj = new Date(stat.date);
                  const dayLabel = `${dObj.getDate()}/${dObj.getMonth() + 1}`;

                  return (
                    <g key={idx} className="group cursor-pointer">
                      {/* Interactive block hover */}
                      <rect
                        x={x - 20}
                        y="10"
                        width="50"
                        height="200"
                        fill="transparent"
                        className="hover:fill-slate-50/20 dark:hover:fill-slate-800/10 transition-colors"
                      />
                      {/* Bar indicator with subtle gradient or rounded cap */}
                      <rect
                        x={x - 8}
                        y={barY}
                        width="16"
                        height={Math.max(barHeight, 4)}
                        rx="4"
                        className="fill-indigo-600 dark:fill-indigo-400 transition-all duration-500 hover:fill-sky-500"
                      />
                      {/* Hover stats label */}
                      <text
                        x={x}
                        y={Math.max(barY - 8, 15)}
                        textAnchor="middle"
                        className="fill-indigo-700 dark:fill-sky-300 font-bold text-[10px] opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        {stat.productivityScore}
                      </text>
                      {/* Date details */}
                      <text
                        x={x}
                        y="222"
                        textAnchor="middle"
                        className="fill-slate-500 font-bold text-[10px]"
                      >
                        {dayLabel}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          )}
        </div>

        {/* Right column: Task Priorities breakdown & Categories metrics */}
        <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-5">
          <div>
            <h3 className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-1.5 mb-1">
              <PieChart className="w-4 h-4 text-indigo-500" />
              <span>Phân chia theo độ ưu tiên</span>
            </h3>
            <p className="text-[11px] text-slate-400">Tỷ trọng công việc của bạn theo phân vùng ưu tiên</p>
          </div>

          <div className="space-y-3 pt-1">
            {/* High bar */}
            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                <span>Ưu tiên cao</span>
                <span className="font-bold">{priorityDistribution.high}</span>
              </div>
              <div className="w-full h-2.5 bg-slate-105 dark:bg-slate-800 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-red-500 rounded-full" 
                  style={{ width: `${tasks.length > 0 ? (priorityDistribution.high / tasks.length) * 100 : 0}%` }}
                ></div>
              </div>
            </div>

            {/* Medium bar */}
            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                <span>Ưu tiên trung bình</span>
                <span className="font-bold">{priorityDistribution.medium}</span>
              </div>
              <div className="w-full h-2.5 bg-slate-105 dark:bg-slate-800 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-amber-500 rounded-full" 
                  style={{ width: `${tasks.length > 0 ? (priorityDistribution.medium / tasks.length) * 100 : 0}%` }}
                ></div>
              </div>
            </div>

            {/* Low bar */}
            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                <span>Ưu tiên thấp</span>
                <span className="font-bold">{priorityDistribution.low}</span>
              </div>
              <div className="w-full h-2.5 bg-slate-105 dark:bg-slate-800 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-emerald-500 rounded-full" 
                  style={{ width: `${tasks.length > 0 ? (priorityDistribution.low / tasks.length) * 100 : 0}%` }}
                ></div>
              </div>
            </div>
          </div>

          {/* Categories details listing */}
          <div className="border-t border-slate-50 dark:border-slate-800/40 pt-4">
            <h4 className="font-bold text-xs text-slate-450 dark:text-slate-500 uppercase tracking-widest mb-3">Phân chia theo danh mục</h4>
            {Object.keys(categoryDistribution).length === 0 ? (
              <div className="text-center text-xs text-slate-400 italic py-2">
                Không tìm thấy danh mục được phân bổ
              </div>
            ) : (
              <div className="space-y-2 max-h-[140px] overflow-y-auto pr-1">
                {Object.entries(categoryDistribution).map(([cat, val]) => (
                  <div key={cat} className="flex justify-between items-center text-xs text-slate-600 dark:text-slate-350 py-0.5">
                    <span className="font-medium">• {cat}</span>
                    <span className="font-bold bg-slate-100 dark:bg-slate-850 px-2 py-0.5 rounded-md font-mono">{val} nhiệm vụ</span>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>

      </div>

    </div>
  );
};
