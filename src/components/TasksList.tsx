import React, { useState } from 'react';
import { Task, Priority, RecurringType } from '../types';
import { getTodayDateString } from '../services/db';
import { getPriorityColor, getPriorityLabel } from '../utils/helpers';
import { 
  Plus, Search, ListFilter, ClipboardList, Clock, RefreshCw, Calendar, 
  Trash2, ChevronDown, ChevronUp, FileText, CheckCircle, Circle, Archive
} from 'lucide-react';
import { audioSynth } from '../utils/audio';

interface TasksListProps {
  userId: string;
  tasks: Task[];
  onAddTask: (task: Omit<Task, 'id' | 'userId' | 'createdAt'>) => void;
  onUpdateTask: (task: Task) => void;
  onDeleteTask: (taskId: string) => void;
  onSetFocusTask: (task: Task) => void;
}

export const TasksList: React.FC<TasksListProps> = ({
  userId,
  tasks,
  onAddTask,
  onUpdateTask,
  onDeleteTask,
  onSetFocusTask,
}) => {
  // Task form local state
  const [showAddForm, setShowAddForm] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<Priority>('medium');
  const [dueDate, setDueDate] = useState(getTodayDateString());
  const [category, setCategory] = useState('Công việc');
  const [estimatedTime, setEstimatedTime] = useState(30);
  const [recurring, setRecurring] = useState<RecurringType>('none');
  const [recurringCustomDays, setRecurringCustomDays] = useState(1);
  const [notes, setNotes] = useState('');

  // Search & Filters state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState('All');
  const [selectedPriorityFilter, setSelectedPriorityFilter] = useState('All');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState('Pending'); // Pending, Completed, All

  // Extra toggle notes state list
  const [expandedTaskIds, setExpandedTaskIds] = useState<Record<string, boolean>>({});

  // Categories list
  const categories = ['All', 'Công việc', 'Cá nhân', 'Thiết kế', 'Sức khỏe', 'Học tập', 'Tài chính'];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    onAddTask({
      title: title.trim(),
      description: description.trim(),
      priority,
      dueDate,
      category,
      completed: false,
      estimatedTime,
      actualTime: 0,
      recurring,
      recurringCustomDays: recurring === 'custom' ? recurringCustomDays : undefined,
      order: tasks.length,
      notes: notes.trim() ? notes.trim() : undefined,
    });

    // Reset Form
    setTitle('');
    setDescription('');
    setPriority('medium');
    setDueDate(getTodayDateString());
    setCategory('Công việc');
    setEstimatedTime(30);
    setRecurring('none');
    setRecurringCustomDays(1);
    setNotes('');
    setShowAddForm(false);
  };

  const handleToggleComplete = (task: Task) => {
    const nextCompleted = !task.completed;
    if (nextCompleted) {
      audioSynth.playSuccess(); // Play synthesis success sound
    }

    onUpdateTask({
      ...task,
      completed: nextCompleted,
      completedAt: nextCompleted ? new Date().toISOString() : undefined,
    });
  };

  // Reordering helpers
  const handleMoveUp = (index: number) => {
    if (index === 0) return;
    const items = [...filteredAndSortedTasks];
    const temp = items[index];
    items[index] = items[index - 1];
    items[index - 1] = temp;
    reorderTasksInDB(items);
  };

  const handleMoveDown = (index: number) => {
    if (index === filteredAndSortedTasks.length - 1) return;
    const items = [...filteredAndSortedTasks];
    const temp = items[index];
    items[index] = items[index + 1];
    items[index + 1] = temp;
    reorderTasksInDB(items);
  };

  const reorderTasksInDB = (reorderedList: Task[]) => {
    reorderedList.forEach((task, i) => {
      onUpdateTask({ ...task, order: i });
    });
  };

  const toggleExpand = (id: string) => {
    setExpandedTaskIds(prev => ({ ...prev, [id]: !prev[id] }));
  };

  // Filter tasks based on settings
  const filteredAndSortedTasks = tasks
    .filter((task) => {
      const matchSearch = task.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          task.description.toLowerCase().includes(searchQuery.toLowerCase());
      const matchCategory = selectedCategoryFilter === 'All' || task.category === selectedCategoryFilter;
      const matchPriority = selectedPriorityFilter === 'All' || task.priority === selectedPriorityFilter;
      
      let matchStatus = true;
      if (selectedStatusFilter === 'Pending') matchStatus = !task.completed;
      if (selectedStatusFilter === 'Completed') matchStatus = task.completed;
      
      return matchSearch && matchCategory && matchPriority && matchStatus;
    })
    .sort((a, b) => a.order - b.order);

  // Grouped Planning counts helper
  const todayStr = getTodayDateString();
  const todayTasks = tasks.filter(t => t.dueDate === todayStr);
  const upcomingTasks = tasks.filter(t => t.dueDate > todayStr);
  const overdueTasks = tasks.filter(t => t.dueDate < todayStr && !t.completed);

  return (
    <div className="space-y-6">
      
      {/* Title + Toggle Add Form Button */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <ClipboardList className="w-5 h-5 text-indigo-500" />
            <span>Kế hoạch hằng ngày & Playlist công việc</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">Lập danh sách việc cần làm hằng ngày, thói quen lặp lại và bật Pomodoro tập trung.</p>
        </div>
        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="flex items-center gap-1 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs py-2.5 px-4 rounded-xl shadow-md shadow-indigo-100 dark:shadow-none hover:shadow-lg transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Thêm công việc</span>
        </button>
      </div>

      {/* Smart grouping indicators block */}
      <div className="grid grid-cols-3 gap-3">
        <div className="p-3.5 bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-100 dark:border-indigo-900/50 rounded-xl">
          <div className="text-xs text-slate-400 font-semibold uppercase">Hôm nay</div>
          <div className="text-xl font-bold text-indigo-700 dark:text-indigo-400 mt-0.5">{todayTasks.length} nhiệm vụ</div>
        </div>
        <div className="p-3.5 bg-sky-50/50 dark:bg-sky-950/20 border border-sky-100 dark:border-sky-900/50 rounded-xl">
          <div className="text-xs text-slate-400 font-semibold uppercase">Sắp tới</div>
          <div className="text-xl font-bold text-sky-700 dark:text-sky-400 mt-0.5">{upcomingTasks.length} nhiệm vụ</div>
        </div>
        <div className="p-3.5 bg-rose-50/50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900/50 rounded-xl">
          <div className="text-xs text-slate-400 font-semibold uppercase">Tồn đọng quá hạn</div>
          <div className="text-xl font-bold text-red-600 dark:text-red-400 mt-0.5">{overdueTasks.length} trễ hẹn</div>
        </div>
      </div>

      {/* Slide-out Add Task Form */}
      {showAddForm && (
        <form onSubmit={handleSubmit} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-md space-y-4 transition-all">
          <div className="text-sm font-bold text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-2 mb-2">
            Nhiệm vụ mới
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">Tiêu đề nhiệm vụ *</label>
              <input
                type="text"
                placeholder="Ví dụ: Thiết kế giao diện landing page..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:border-indigo-500 rounded-xl text-xs text-slate-800 dark:text-slate-100 focus:outline-none"
                required
              />
            </div>
            
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">Mô tả tóm tắt</label>
              <input
                type="text"
                placeholder="Mô tả công việc này..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:border-indigo-500 rounded-xl text-xs text-slate-800 dark:text-slate-100 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">Độ ưu tiên</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as Priority)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs dark:text-slate-300 focus:outline-none"
              >
                <option value="high">Cao (25 pts)</option>
                <option value="medium">Trung bình (15 pts)</option>
                <option value="low">Thấp (10 pts)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">Hạn hoàn thành</label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs dark:text-slate-300 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">Thời gian dự kiến (phút)</label>
              <input
                type="number"
                min="5"
                step="5"
                value={estimatedTime}
                onChange={(e) => setEstimatedTime(Number(e.target.value))}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs dark:text-slate-300 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">Danh mục</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs dark:text-slate-300 focus:outline-none"
              >
                {categories.filter(c => c !== 'All').map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">Lịch lặp</label>
              <select
                value={recurring}
                onChange={(e) => setRecurring(e.target.value as RecurringType)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs dark:text-slate-300 focus:outline-none"
              >
                <option value="none">Không lặp</option>
                <option value="daily">Mỗi ngày</option>
                <option value="weekdays">Các ngày trong tuần (T2-T6)</option>
                <option value="weekly">Hằng tuần</option>
                <option value="custom">Khoảng thời gian tùy chỉnh</option>
              </select>
            </div>

            {recurring === 'custom' && (
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">Số ngày lặp lại</label>
                <input
                  type="number"
                  min="1"
                  value={recurringCustomDays}
                  onChange={(e) => setRecurringCustomDays(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs dark:text-slate-300 focus:outline-none"
                />
              </div>
            )}

            <div className={recurring === 'custom' ? 'md:col-span-1' : 'md:col-span-2'}>
              <label className="block text-xs font-semibold text-slate-500 mb-1">Chi tiết ghi chú</label>
              <input
                type="text"
                placeholder="Bổ sung checklist hành động, link tham khảo, hướng giải quyết..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-800 dark:text-slate-100 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-3">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-500 hover:text-slate-700 bg-slate-100 rounded-xl cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl cursor-pointer shadow-sm"
            >
              Thêm công việc
            </button>
          </div>
        </form>
      )}

      {/* Filters, search and classifications workspace */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm space-y-3">
        {/* Row 1: Search */}
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Tìm kiếm công việc của bạn..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-150 dark:border-slate-800 focus:border-indigo-500 rounded-xl text-xs text-slate-800 dark:text-slate-100 focus:outline-none"
            />
          </div>
        </div>

        {/* Row 2: Select Filters */}
        <div className="flex flex-wrap gap-2.5 items-center justify-between text-xs pt-1 border-t border-slate-50 dark:border-slate-800/45">
          <div className="flex flex-wrap gap-2">
            {/* Category selection */}
            <div className="flex items-center gap-1 bg-slate-50 dark:bg-slate-950 px-2.5 py-1 rounded-xl border border-slate-200 dark:border-slate-800">
              <span className="text-slate-400">Danh mục:</span>
              <select
                value={selectedCategoryFilter}
                onChange={(e) => setSelectedCategoryFilter(e.target.value)}
                className="bg-transparent text-slate-700 dark:text-slate-300 font-medium focus:outline-none cursor-pointer"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c === 'All' ? 'Tất cả' : c}
                  </option>
                ))}
              </select>
            </div>

            {/* Priority selection */}
            <div className="flex items-center gap-1 bg-slate-50 dark:bg-slate-950 px-2.5 py-1 rounded-xl border border-slate-200 dark:border-slate-800">
              <span className="text-slate-400">Ưu tiên:</span>
              <select
                value={selectedPriorityFilter}
                onChange={(e) => setSelectedPriorityFilter(e.target.value)}
                className="bg-transparent text-slate-700 dark:text-slate-300 font-medium focus:outline-none cursor-pointer"
              >
                <option value="All">Tất cả</option>
                <option value="high">Cao</option>
                <option value="medium">Trung bình</option>
                <option value="low">Thấp</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-1 bg-slate-50 dark:bg-slate-950 px-2 rounded-xl border border-slate-200 dark:border-slate-800 py-1 font-semibold text-slate-600 dark:text-slate-400">
            <button
              onClick={() => setSelectedStatusFilter('Pending')}
              className={`px-2 py-0.5 rounded-lg transition-colors cursor-pointer ${
                selectedStatusFilter === 'Pending' ? 'bg-white dark:bg-slate-800 shadow-xs text-indigo-600 dark:text-sky-400' : ''
              }`}
            >
              Chưa xong
            </button>
            <button
              onClick={() => setSelectedStatusFilter('Completed')}
              className={`px-2 py-0.5 rounded-lg transition-colors cursor-pointer ${
                selectedStatusFilter === 'Completed' ? 'bg-white dark:bg-slate-800 shadow-xs text-indigo-600 dark:text-sky-400' : ''
              }`}
            >
              Hoàn thành
            </button>
            <button
              onClick={() => setSelectedStatusFilter('All')}
              className={`px-2 py-0.5 rounded-lg transition-colors cursor-pointer ${
                selectedStatusFilter === 'All' ? 'bg-white dark:bg-slate-800 shadow-xs text-indigo-600 dark:text-sky-400' : ''
              }`}
            >
              Tất cả
            </button>
          </div>
        </div>
      </div>

      {/* Main Checklist View */}
      <div className="space-y-2">
        {filteredAndSortedTasks.length === 0 ? (
          <div className="py-16 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl">
            <ClipboardList className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <div className="text-sm font-bold text-slate-600 dark:text-slate-400">
              Không tìm thấy công việc tương ứng
            </div>
            <p className="text-xs text-slate-400 mt-1 max-w-xs mx-auto">
              Nhấp vào nút Thêm công việc phía trên để ghi nhận checklist hoàn thiện mới nhé.
            </p>
          </div>
        ) : (
          filteredAndSortedTasks.map((task, index) => {
            const isExpanded = !!expandedTaskIds[task.id];
            const isOverdue = task.dueDate < getTodayDateString() && !task.completed;

            return (
              <div
                key={task.id}
                className={`group bg-white dark:bg-slate-900 border rounded-2xl shadow-xs transition-all ${
                  task.completed 
                    ? 'border-slate-100 dark:border-slate-800/50 bg-slate-50/20 dark:bg-slate-950/20' 
                    : isOverdue
                    ? 'border-red-200 dark:border-red-950/50'
                    : 'border-slate-150 dark:border-slate-800/80 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="p-4 flex items-start gap-3">
                  {/* Status Checkbox */}
                  <button
                    onClick={() => handleToggleComplete(task)}
                    className="mt-0.5 text-slate-400 hover:text-indigo-600 dark:hover:text-sky-400 transition-colors shrink-0 cursor-pointer"
                  >
                    {task.completed ? (
                      <CheckCircle className="w-5 h-5 text-indigo-600 dark:text-emerald-400 fill-indigo-100 dark:fill-emerald-950/20" />
                    ) : (
                      <Circle className="w-5 h-5" />
                    )}
                  </button>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center flex-wrap gap-2">
                      <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase">
                        {task.category}
                      </span>
                      {task.recurring !== 'none' && (
                        <span className="flex items-center gap-0.5 text-[9px] bg-slate-100 dark:bg-slate-800 text-slate-500 px-1.5 py-0.5 rounded-md font-mono">
                          <RefreshCw className="w-2.5 h-2.5" />
                          <span>Lặp</span>
                        </span>
                      )}
                      {isOverdue && (
                        <span className="text-[9px] font-extrabold text-red-600 bg-red-50 dark:bg-rose-950/40 px-1.5 py-0.5 rounded-md">
                          Quá hạn
                        </span>
                      )}
                    </div>

                    <div className={`mt-1 font-semibold text-sm ${
                      task.completed 
                        ? 'text-slate-400 line-through' 
                        : 'text-slate-950 dark:text-slate-100'
                    }`}>
                      {task.title}
                    </div>

                    {task.description && (
                      <p className={`text-xs mt-1 leading-normal ${
                        task.completed ? 'text-slate-400' : 'text-slate-500 dark:text-slate-400'
                      }`}>
                        {task.description}
                      </p>
                    )}

                    {/* Metadata line */}
                    <div className="flex flex-wrap items-center gap-4 mt-3 text-[10.5px] font-medium text-slate-400 dark:text-slate-500 border-t border-slate-50 dark:border-slate-800/40 pt-2.5">
                      <span className={`inline-block px-2 py-0.5 rounded-md border font-bold text-[10px] uppercase ${getPriorityColor(task.priority)}`}>
                        {getPriorityLabel(task.priority)}
                      </span>
                      <span className="flex items-center gap-1 font-mono">
                        <Calendar className="w-3.5 h-3.5" />
                        <span>Hạn: {task.dueDate}</span>
                      </span>
                      <span className="flex items-center gap-0.5 font-mono">
                        <Clock className="w-3.5 h-3.5" />
                        <span>Ước lượng: {task.estimatedTime}m</span>
                      </span>
                      {task.actualTime > 0 && (
                        <span className="flex items-center gap-0.5 font-mono text-indigo-600 dark:text-sky-450 font-bold">
                          <Clock className="w-3.5 h-3.5" />
                          <span>Thực tế: {task.actualTime}m</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Actions column */}
                  <div className="flex items-center gap-1.5 shrink-0 self-center">
                    {/* Reordering indicators inside current view list */}
                    <div className="flex flex-col gap-0.5">
                      <button
                        onClick={() => handleMoveUp(index)}
                        disabled={index === 0}
                        className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 disabled:opacity-30 rounded-md cursor-pointer"
                        title="Di chuyển lên"
                      >
                        <ChevronUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleMoveDown(index)}
                        disabled={index === filteredAndSortedTasks.length - 1}
                        className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 disabled:opacity-30 rounded-md cursor-pointer"
                        title="Di chuyển xuống"
                      >
                        <ChevronDown className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Pomodoro Action */}
                    {!task.completed && (
                      <button
                        onClick={() => onSetFocusTask(task)}
                        className="p-2 text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/30 rounded-xl cursor-pointer"
                        title="Đặt giờ Pomodoro"
                      >
                        <Clock className="w-4 h-4 fill-indigo-50" />
                      </button>
                    )}

                    {/* Notes expansion toggle */}
                    {(task.notes || !task.completed) && (
                      <button
                        onClick={() => toggleExpand(task.id)}
                        className={`p-2 rounded-xl transition-all cursor-pointer ${
                          isExpanded ? 'bg-slate-100 dark:bg-slate-800 text-slate-700' : 'text-slate-400 hover:bg-slate-50'
                        }`}
                        title="Nhật ký ghi chú & To-Do phụ"
                      >
                        <FileText className="w-4 h-4" />
                      </button>
                    )}

                    {/* Delete action */}
                    <button
                      onClick={() => onDeleteTask(task.id)}
                      className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-rose-950/20 rounded-xl cursor-pointer"
                      title="Xóa công việc"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Expanded Details / Sub Checklist action */}
                {isExpanded && (
                  <div className="px-4 pb-4 pt-1 border-t border-slate-50 dark:border-slate-800/40 bg-slate-50/50 dark:bg-slate-950/10 rounded-b-2xl">
                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-1.5">
                      Ghi chú công việc & Tài liệu bổ sung
                    </label>
                    {task.completed ? (
                      <div className="p-3 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-xl text-xs text-slate-500 italic">
                        {task.notes || 'Không có ghi chú bổ sung nào cho công việc này.'}
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <textarea
                          placeholder="Bổ sung thông tin chi tiết cho nhiệm vụ tại đây... (Nhấn Lưu ghi chú)"
                          value={task.notes || ''}
                          onChange={(e) => onUpdateTask({ ...task, notes: e.target.value })}
                          className="w-full p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus:border-indigo-500 text-xs text-slate-800 dark:text-slate-200 rounded-xl focus:outline-none min-h-[80px]"
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

    </div>
  );
};
