'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus, Search, Filter, Calendar, Flag, MoreVertical,
  Check, Edit, Trash2, ChevronDown, X, Loader2,
  Archive, RotateCcw, Bell, Download, AlertCircle
} from 'lucide-react';
import { format, isToday, isTomorrow, isPast, parseISO, addDays, startOfWeek, endOfWeek } from 'date-fns';
import { useAppStore } from '../store/useAppStore';
import { CHARACTERS, CharacterId } from '../data/characters';
import { Task, TaskCategory, Priority } from '../types';
import { useToast } from '../components/ui/Toast';
import { v4 as uuidv4 } from 'uuid';

const PRIORITY_OPTIONS: { value: Priority; label: string; color: string }[] = [
  { value: 'low', label: 'Low', color: '#3b82f6' },
  { value: 'medium', label: 'Medium', color: '#f97316' },
  { value: 'high', label: 'High', color: '#ef4444' },
  { value: 'urgent', label: 'Urgent', color: '#dc2626' },
];

const FILTER_OPTIONS = [
  { value: 'all', label: 'All Tasks' },
  { value: 'pending', label: 'Pending' },
  { value: 'completed', label: 'Completed' },
  { value: 'overdue', label: 'Overdue' },
  { value: 'today', label: 'Due Today' },
  { value: 'week', label: 'This Week' },
];

export const ProductivityPage: React.FC = () => {
  const {
    tasks,
    taskCategories,
    addTask,
    updateTask,
    deleteTask,
    toggleTaskComplete,
    addTaskCategory,
    updateTaskCategory,
    deleteTaskCategory,
  } = useAppStore();
  const { addToast } = useToast();

  const [filter, setFilter] = useState<'all' | 'pending' | 'completed' | 'overdue' | 'today' | 'week'>('all');
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [showCategoryManager, setShowCategoryManager] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    priority: 'medium' as Priority,
    category: taskCategories[0]?.id || 'work',
    dueDate: '',
    estimatedMinutes: '',
  });

  // Filtered tasks
  const filteredTasks = tasks.filter(task => {
    if (search && !task.title.toLowerCase().includes(search.toLowerCase()) &&
        !task.description?.toLowerCase().includes(search.toLowerCase())) {
      return false;
    }

    const now = new Date();
    const todayStr = format(now, 'yyyy-MM-dd');
    const weekStart = startOfWeek(now);
    const weekEnd = endOfWeek(now);

    switch (filter) {
      case 'pending':
        return !task.completed;
      case 'completed':
        return task.completed;
      case 'overdue':
        return !task.completed && task.dueDate && isPast(parseISO(task.dueDate));
      case 'today':
        return !task.completed && task.dueDate && isToday(parseISO(task.dueDate));
      case 'week':
        return !task.completed && task.dueDate &&
          parseISO(task.dueDate) >= weekStart && parseISO(task.dueDate) <= weekEnd;
      default:
        return true;
    }
  }).sort((a, b) => {
    // Sort: incomplete first, then by priority, then by due date
    if (a.completed !== b.completed) return a.completed ? 1 : -1;
    const priorityOrder = { urgent: 0, high: 1, medium: 2, low: 3 };
    const priorityDiff = priorityOrder[a.priority] - priorityOrder[b.priority];
    if (priorityDiff !== 0) return priorityDiff;
    if (a.dueDate && b.dueDate) return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
    if (a.dueDate) return -1;
    if (b.dueDate) return 1;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  // Stats
  const stats = {
    total: tasks.length,
    pending: tasks.filter(t => !t.completed).length,
    completed: tasks.filter(t => t.completed).length,
    overdue: tasks.filter(t => !t.completed && t.dueDate && isPast(parseISO(t.dueDate))).length,
    today: tasks.filter(t => !t.completed && t.dueDate && isToday(parseISO(t.dueDate))).length,
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim()) return;

    if (editingTask) {
      updateTask(editingTask.id, {
        ...formData,
        dueDate: formData.dueDate || undefined,
        estimatedMinutes: formData.estimatedMinutes ? parseInt(formData.estimatedMinutes) : undefined,
      });
      addToast('success', 'Task updated');
    } else {
      addTask({
        ...formData,
        completed: false,
        dueDate: formData.dueDate || undefined,
        estimatedMinutes: formData.estimatedMinutes ? parseInt(formData.estimatedMinutes) : undefined,
      });
      addToast('success', `Task added! ${CHARACTERS.sloth.catchphrases[Math.floor(Math.random() * CHARACTERS.sloth.catchphrases.length)]}`);
    }
    resetForm();
  };

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      priority: 'medium',
      category: taskCategories[0]?.id || 'work',
      dueDate: '',
      estimatedMinutes: '',
    });
    setEditingTask(null);
    setShowForm(false);
  };

  const handleEdit = (task: Task) => {
    setEditingTask(task);
    setFormData({
      title: task.title,
      description: task.description || '',
      priority: task.priority,
      category: task.category,
      dueDate: task.dueDate ? format(parseISO(task.dueDate), 'yyyy-MM-dd') : '',
      estimatedMinutes: task.estimatedMinutes?.toString() || '',
    });
    setShowForm(true);
  };

  const handleDelete = (id: string) => {
    if (confirm('Delete this task?')) {
      deleteTask(id);
      addToast('success', 'Task deleted');
    }
  };

  const getCategory = (categoryId: string) => taskCategories.find(c => c.id === categoryId);

  const getPriorityColor = (priority: Priority) => {
    const p = PRIORITY_OPTIONS.find(o => o.value === priority);
    return p?.color || '#64748b';
  };

  const getDueDateStatus = (task: Task) => {
    if (!task.dueDate || task.completed) return null;
    const due = parseISO(task.dueDate);
    if (isPast(due)) return 'overdue';
    if (isToday(due)) return 'today';
    if (isTomorrow(due)) return 'tomorrow';
    return 'future';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4"
      >
        <div>
          <div className="flex items-center gap-3 mb-2">
            <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ backgroundColor: 'rgba(249, 115, 22, 0.1)' }}>
              <span className="text-2xl" role="img">{CHARACTERS.sloth.avatar}</span>
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Productivity Department</h1>
              <p className="text-gray-600">Managed by {CHARACTERS.sloth.name} — {CHARACTERS.sloth.role}</p>
            </div>
          </div>
          <p className="text-gray-500 italic">"{CHARACTERS.sloth.catchphrases[0]}"</p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn-primary">
          <Plus size={20} />
          <span>Add Task</span>
        </button>
      </motion.div>

      {/* Stats Row */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="grid grid-cols-2 lg:grid-cols-5 gap-4"
      >
        <StatCard title="Total" value={stats.total} icon={Archive} color="#64748b" />
        <StatCard title="Pending" value={stats.pending} icon={RotateCcw} color="#f97316" />
        <StatCard title="Completed" value={stats.completed} icon={Check} color="#22c55e" />
        <StatCard title="Overdue" value={stats.overdue} icon={AlertCircle} color="#ef4444" />
        <StatCard title="Due Today" value={stats.today} icon={Calendar} color="#3b82f6" />
      </motion.div>

      {/* Toolbar */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="card p-4 flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between"
      >
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input
            type="text"
            placeholder="Search tasks..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input pl-10"
          />
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value as any)}
            className="input py-2 px-3 text-sm w-full sm:w-auto"
          >
            {FILTER_OPTIONS.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
          <button
            onClick={() => setShowCategoryManager(true)}
            className="btn-secondary text-sm"
          >
            <Filter size={18} />
            <span className="hidden sm:inline">Categories</span>
          </button>
        </div>
      </motion.div>

      {/* Task List */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
      >
        {filteredTasks.length === 0 ? (
          <EmptyState
            icon={filter === 'completed' ? Check : filter === 'overdue' ? AlertCircle : Archive}
            title={filter === 'completed' ? 'No completed tasks yet' : filter === 'overdue' ? 'No overdue tasks' : 'No tasks found'}
            description={filter === 'completed'
              ? 'Complete some tasks to see them here'
              : filter === 'overdue'
              ? "Great! You're all caught up"
              : 'Add your first task to get started'}
            actionLabel="Add Task"
            onAction={() => setShowForm(true)}
          />
        ) : (
          <div className="space-y-3">
            {filteredTasks.map((task, index) => (
              <TaskCard
                key={task.id}
                task={task}
                category={getCategory(task.category)}
                priorityColor={getPriorityColor(task.priority)}
                dueStatus={getDueDateStatus(task)}
                index={index}
                onToggle={() => toggleTaskComplete(task.id)}
                onEdit={() => handleEdit(task)}
                onDelete={() => handleDelete(task.id)}
              />
            ))}
          </div>
        )}
      </motion.div>

      {/* Add/Edit Task Modal */}
      <AnimatePresence>
        {showForm && (
          <TaskFormModal
            isOpen={showForm}
            onClose={resetForm}
            onSubmit={handleSubmit}
            formData={formData}
            setFormData={setFormData}
            categories={taskCategories}
            editing={!!editingTask}
            title={editingTask ? 'Edit Task' : 'New Task'}
          />
        )}
      </AnimatePresence>

      {/* Category Manager Modal */}
      <AnimatePresence>
        {showCategoryManager && (
          <CategoryManagerModal
            isOpen={showCategoryManager}
            onClose={() => setShowCategoryManager(false)}
            categories={taskCategories}
            onAdd={addTaskCategory}
            onUpdate={updateTaskCategory}
            onDelete={deleteTaskCategory}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

// Components
interface StatCardProps {
  title: string;
  value: number;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  color: string;
}

const StatCard: React.FC<StatCardProps> = ({ title, value, icon: Icon, color }) => (
  <div className="card p-4">
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm font-medium text-gray-500">{title}</p>
        <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
      </div>
      <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: `${color}15` }}>
        <Icon size={20} style={{ color }} />
      </div>
    </div>
  </div>
);

interface EmptyStateProps {
  icon: React.ComponentType<{ size?: number; className?: string }>;
  title: string;
  description: string;
  actionLabel: string;
  onAction: () => void;
}

const EmptyState: React.FC<EmptyStateProps> = ({ icon: Icon, title, description, actionLabel, onAction }) => (
  <div className="card p-12 text-center">
    <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4" style={{ backgroundColor: 'rgba(139, 92, 246, 0.1)' }}>
      <Icon size={32} className="text-primary-600" />
    </div>
    <h3 className="text-lg font-bold text-gray-900 mb-1">{title}</h3>
    <p className="text-gray-500 mb-6">{description}</p>
    <button onClick={onAction} className="btn-primary">
      <Plus size={18} />
      <span>{actionLabel}</span>
    </button>
  </div>
);

interface TaskCardProps {
  task: Task;
  category: TaskCategory | undefined;
  priorityColor: string;
  dueStatus: string | null;
  index: number;
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

const TaskCard: React.FC<TaskCardProps> = ({
  task,
  category,
  priorityColor,
  dueStatus,
  index,
  onToggle,
  onEdit,
  onDelete,
}) => {
  const [expanded, setExpanded] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      className={`card p-4 transition-all ${task.completed ? 'opacity-60 bg-green-50' : ''}`}
      style={{ borderLeft: `4px solid ${priorityColor}` }}
    >
      <div className="flex items-start gap-3">
        {/* Checkbox */}
        <button
          onClick={onToggle}
          className={`w-6 h-6 rounded border-2 flex items-center justify-center flex-shrink-0 mt-0.5 transition-all ${
            task.completed
              ? 'bg-green-500 border-green-500'
              : 'border-gray-300 hover:border-primary-400'
          }`}
          aria-label={task.completed ? 'Mark incomplete' : 'Mark complete'}
        >
          {task.completed && <Check size={14} className="text-white" />}
        </button>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1 min-w-0">
              <h3 className={`font-medium text-gray-900 ${task.completed ? 'line-through text-gray-400' : ''}`}>
                {task.title}
              </h3>
              {task.description && (
                <p className={`text-sm text-gray-500 mt-1 ${task.completed ? 'line-through' : ''}`}>
                  {task.description}
                </p>
              )}
            </div>

            {/* Priority & Category badges */}
            <div className="flex items-center gap-2 flex-shrink-0">
              {category && (
                <span
                  className="px-2 py-0.5 rounded text-xs font-medium"
                  style={{ backgroundColor: `${category.color}20`, color: category.color }}
                >
                  {category.name}
                </span>
              )}
              <span
                className="px-2 py-0.5 rounded text-xs font-medium"
                style={{ backgroundColor: `${priorityColor}20`, color: priorityColor }}
              >
                {task.priority}
              </span>
            </div>
          </div>

          {/* Meta info */}
          <div className="flex flex-wrap items-center gap-3 mt-3 text-sm text-gray-500">
            {task.dueDate && (
              <span className={`flex items-center gap-1 ${dueStatus === 'overdue' ? 'text-red-600 font-medium' : dueStatus === 'today' ? 'text-orange-600 font-medium' : ''}`}>
                <Calendar size={14} />
                {format(parseISO(task.dueDate), 'MMM d, yyyy')}
                {dueStatus === 'overdue' && <span className="text-xs bg-red-100 text-red-700 px-1.5 py-0.5 rounded">OVERDUE</span>}
                {dueStatus === 'today' && <span className="text-xs bg-orange-100 text-orange-700 px-1.5 py-0.5 rounded">TODAY</span>}
                {dueStatus === 'tomorrow' && <span className="text-xs bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded">TOMORROW</span>}
              </span>
            )}
            {task.estimatedMinutes && (
              <span className="flex items-center gap-1">
                <Clock size={14} />
                ~{task.estimatedMinutes} min
              </span>
            )}
            {task.completed && task.completedAt && (
              <span className="flex items-center gap-1 text-green-600">
                <Check size={14} />
                Completed {format(parseISO(task.completedAt), 'MMM d, HH:mm')}
              </span>
            )}
          </div>

          {/* Expandable details */}
          <AnimatePresence>
            {expanded && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="mt-3 pt-3 border-t border-gray-100"
              >
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-gray-500">Created</p>
                    <p className="font-medium">{format(parseISO(task.createdAt), 'MMM d, yyyy HH:mm')}</p>
                  </div>
                  <div>
                    <p className="text-gray-500">Updated</p>
                    <p className="font-medium">{format(parseISO(task.updatedAt), 'MMM d, yyyy HH:mm')}</p>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Actions */}
        <div className="flex flex-col items-end gap-1">
          <button
            onClick={() => setExpanded(!expanded)}
            className="p-2 rounded-lg hover:bg-gray-100 transition-colors text-gray-500 hover:text-gray-700"
            aria-label={expanded ? 'Collapse' : 'Expand'}
          >
            <ChevronDown size={18} className={expanded ? 'rotate-180' : ''} />
          </button>
          <div className="flex items-center gap-1">
            <button
              onClick={onEdit}
              className="p-2 rounded-lg hover:bg-gray-100 transition-colors text-gray-500 hover:text-gray-700"
              aria-label="Edit task"
            >
              <Edit size={16} />
            </button>
            <button
              onClick={onDelete}
              className="p-2 rounded-lg hover:bg-red-50 transition-colors text-gray-500 hover:text-red-600"
              aria-label="Delete task"
            >
              <Trash2 size={16} />
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

// Task Form Modal
interface TaskFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  formData: any;
  setFormData: (data: any) => void;
  categories: TaskCategory[];
  editing: boolean;
  title: string;
}

const TaskFormModal: React.FC<TaskFormModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  formData,
  setFormData,
  categories,
  editing,
  title,
}) => {
  if (!isOpen) return null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="bg-white rounded-2xl shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto"
        onClick={e => e.stopPropagation()}
      >
        <form onSubmit={onSubmit}>
          <div className="p-6 border-b border-gray-100 flex items-center justify-between">
            <h2 className="text-xl font-bold text-gray-900">{title}</h2>
            <button type="button" onClick={onClose} className="p-2 rounded-lg hover:bg-gray-100 transition-colors">
              <X size={20} className="text-gray-500" />
            </button>
          </div>

          <div className="p-6 space-y-5">
            <div>
              <label className="label">Task Title *</label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="input"
                placeholder="What needs to be done?"
                required
                autoFocus
              />
            </div>

            <div>
              <label className="label">Description</label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="input min-h-[80px] resize-y"
                placeholder="Add details..."
                rows={3}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Priority</label>
                <select
                  value={formData.priority}
                  onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                  className="input"
                >
                  {PRIORITY_OPTIONS.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="label">Category</label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="input"
                >
                  {categories.map(cat => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Due Date</label>
                <input
                  type="date"
                  value={formData.dueDate}
                  onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                  className="input"
                  min={format(new Date(), 'yyyy-MM-dd')}
                />
              </div>

              <div>
                <label className="label">Estimated Time (minutes)</label>
                <input
                  type="number"
                  value={formData.estimatedMinutes}
                  onChange={(e) => setFormData({ ...formData, estimatedMinutes: e.target.value })}
                  className="input"
                  placeholder="30"
                  min="0"
                />
              </div>
            </div>
          </div>

          <div className="p-6 border-t border-gray-100 flex justify-end gap-3 bg-gray-50 rounded-b-2xl">
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              {editing ? 'Save Changes' : 'Create Task'}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
};

// Category Manager Modal
interface CategoryManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories: TaskCategory[];
  onAdd: (cat: Omit<TaskCategory, 'id'>) => void;
  onUpdate: (id: string, updates: Partial<TaskCategory>) => void;
  onDelete: (id: string) => void;
}

const CategoryManagerModal: React.FC<CategoryManagerModalProps> = ({
  isOpen,
  onClose,
  categories,
  onAdd,
  onUpdate,
  onDelete,
}) => {
  if (!isOpen) return null;

  const [newCategory, setNewCategory] = useState({ name: '', color: '#8b5cf6', icon: 'briefcase' });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editData, setEditData] = useState({ name: '', color: '', icon: '' });

  const handleAdd = () => {
    if (!newCategory.name.trim()) return;
    onAdd(newCategory);
    setNewCategory({ name: '', color: '#8b5cf6', icon: 'briefcase' });
  };

  const handleEdit = (cat: TaskCategory) => {
    setEditingId(cat.id);
    setEditData({ name: cat.name, color: cat.color, icon: cat.icon });
  };

  const handleSave = (id: string) => {
    onUpdate(id, editData);
    setEditingId(null);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="bg-white rounded-2xl shadow-2xl max-w-md w-full max-h-[80vh] overflow-y-auto"
        onClick={e => e.stopPropagation()}
      >
        <div className="p-6 border-b border-gray-100 flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-900">Task Categories</h2>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-gray-100 transition-colors">
            <X size={20} className="text-gray-500" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Add new category */}
          <div className="p-4 rounded-xl bg-gray-50">
            <h3 className="font-medium text-gray-900 mb-3">Add Category</h3>
            <div className="space-y-3">
              <input
                type="text"
                value={newCategory.name}
                onChange={(e) => setNewCategory({ ...newCategory, name: e.target.value })}
                className="input"
                placeholder="Category name"
              />
              <div className="grid grid-cols-3 gap-3">
                <input
                  type="color"
                  value={newCategory.color}
                  onChange={(e) => setNewCategory({ ...newCategory, color: e.target.value })}
                  className="h-10 rounded-lg cursor-pointer border-0 p-1"
                />
                <select
                  value={newCategory.icon}
                  onChange={(e) => setNewCategory({ ...newCategory, icon: e.target.value })}
                  className="input"
                >
                  <option value="briefcase">💼 Briefcase</option>
                  <option value="user">👤 Personal</option>
                  <option value="heart">❤️ Health</option>
                  <option value="book-open">📖 Learning</option>
                  <option value="home">🏠 Home</option>
                </select>
              </div>
              <button onClick={handleAdd} className="btn-primary w-full" disabled={!newCategory.name.trim()}>
                <Plus size={18} /> Add Category
              </button>
            </div>
          </div>

          {/* Existing categories */}
          <div>
            <h3 className="font-medium text-gray-900 mb-3">Existing Categories</h3>
            <div className="space-y-2">
              {categories.map(cat => (
                <CategoryRow
                  key={cat.id}
                  category={cat}
                  isEditing={editingId === cat.id}
                  editData={editData}
                  setEditData={setEditData}
                  onEdit={handleEdit}
                  onSave={() => handleSave(cat.id)}
                  onCancel={() => setEditingId(null)}
                  onDelete={() => {
                    if (confirm(`Delete "${cat.name}"?`)) onDelete(cat.id);
                  }}
                />
              ))}
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};

const CategoryRow: React.FC<{
  category: TaskCategory;
  isEditing: boolean;
  editData: any;
  setEditData: (data: any) => void;
  onEdit: () => void;
  onSave: () => void;
  onCancel: () => void;
  onDelete: () => void;
}> = ({ category, isEditing, editData, setEditData, onEdit, onSave, onCancel, onDelete }) => {
  if (isEditing) {
    return (
      <div className="p-3 rounded-xl bg-gray-50 space-y-2">
        <input
          type="text"
          value={editData.name}
          onChange={(e) => setEditData({ ...editData, name: e.target.value })}
          className="input"
        />
        <div className="flex gap-2">
          <input
            type="color"
            value={editData.color}
            onChange={(e) => setEditData({ ...editData, color: e.target.value })}
            className="h-10 w-12 rounded-lg cursor-pointer border-0 p-1"
          />
          <select
            value={editData.icon}
            onChange={(e) => setEditData({ ...editData, icon: e.target.value })}
            className="input flex-1"
          >
            <option value="briefcase">💼</option>
            <option value="user">👤</option>
            <option value="heart">❤️</option>
            <option value="book-open">📖</option>
            <option value="home">🏠</option>
          </select>
        </div>
        <div className="flex gap-2">
          <button onClick={onSave} className="btn-primary flex-1 text-sm">Save</button>
          <button onClick={onCancel} className="btn-secondary flex-1 text-sm">Cancel</button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-between p-3 rounded-xl border border-gray-100 hover:bg-gray-50 transition-colors">
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: `${category.color}20` }}>
          <span className="text-lg">{category.icon === 'briefcase' ? '💼' : category.icon === 'user' ? '👤' : category.icon === 'heart' ? '❤️' : category.icon === 'book-open' ? '📖' : '🏠'}</span>
        </div>
        <div>
          <p className="font-medium text-gray-900">{category.name}</p>
          <p className="text-xs text-gray-500">{category.icon}</p>
        </div>
      </div>
      <div className="flex items-center gap-1">
        <span className="w-3 h-3 rounded" style={{ backgroundColor: category.color }} />
        <button onClick={onEdit} className="p-2 rounded-lg hover:bg-gray-100 transition-colors text-gray-500">
          <Edit size={16} />
        </button>
        <button onClick={onDelete} className="p-2 rounded-lg hover:bg-red-50 transition-colors text-gray-500 hover:text-red-600">
          <Trash2 size={16} />
        </button>
      </div>
    </div>
  );
};