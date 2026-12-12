'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus, Search, Filter, Calendar, Heart, Droplets, Activity, BookOpen, Brain,
  Trash2, Edit, ChevronDown, X, Check, RotateCcw, Flame, Target,
  Coffee, Dumbbell, Moon, Sun, Zap, Leaf
} from 'lucide-react';
import { format, parseISO, startOfMonth, endOfMonth, subDays, isSameDay, addDays } from 'date-fns';
import { useAppStore } from '../store/useAppStore';
import { CHARACTERS } from '../data/characters';
import { Habit, HabitLog, HabitStreak, WaterIntake, ExerciseLog } from '../types';
import { useToast } from '../components/ui/Toast';
import { v4 as uuidv4 } from 'uuid';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, AreaChart, Area
} from 'recharts';

const HABIT_ICONS: Record<string, string> = {
  droplets: '💧',
  activity: '🏃',
  'book-open': '📖',
  brain: '🧘',
  coffee: '☕',
  dumbbell: '💪',
  moon: '😴',
  sun: '☀️',
  zap: '⚡',
  leaf: '🌿',
};

const DEFAULT_HABITS = [
  { name: 'Drink Water', icon: 'droplets', color: '#3b82f6', targetCount: 8, unit: 'glasses', frequency: 'daily' as const },
  { name: 'Exercise', icon: 'activity', color: '#22c55e', targetCount: 1, unit: 'sessions', frequency: 'daily' as const },
  { name: 'Read', icon: 'book-open', color: '#8b5cf6', targetCount: 1, unit: 'sessions', frequency: 'daily' as const },
  { name: 'Meditate', icon: 'brain', color: '#ec4899', targetCount: 1, unit: 'sessions', frequency: 'daily' as const },
  { name: 'Morning Coffee', icon: 'coffee', color: '#92400e', targetCount: 1, unit: 'cups', frequency: 'daily' as const },
  { name: 'Strength Training', icon: 'dumbbell', color: '#ef4444', targetCount: 3, unit: 'sessions/week', frequency: 'weekly' as const },
  { name: 'Sleep 8 Hours', icon: 'moon', color: '#1e293b', targetCount: 1, unit: 'nights', frequency: 'daily' as const },
  { name: 'Morning Walk', icon: 'sun', color: '#f59e0b', targetCount: 1, unit: 'walks', frequency: 'daily' as const },
  { name: 'Cold Shower', icon: 'zap', color: '#06b6d4', targetCount: 1, unit: 'showers', frequency: 'daily' as const },
  { name: 'Eat Vegetables', icon: 'leaf', color: '#22c55e', targetCount: 5, unit: 'servings', frequency: 'daily' as const },
];

export const HealthPage: React.FC = () => {
  const {
    habits,
    habitLogs,
    habitStreaks,
    waterIntake,
    exerciseLogs,
    addHabit,
    updateHabit,
    deleteHabit,
    logHabit,
    updateWaterIntake,
    addExerciseLog,
  } = useAppStore();
  const { addToast } = useToast();

  const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [showHabitForm, setShowHabitForm] = useState(false);
  const [showExerciseForm, setShowExerciseForm] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [showQuickLog, setShowQuickLog] = useState(false);

  const [habitFormData, setHabitFormData] = useState({
    name: '',
    description: '',
    frequency: 'daily' as const,
    targetCount: 1,
    unit: 'times',
    color: '#8b5cf6',
    icon: 'droplets',
  });

  const [exerciseFormData, setExerciseFormData] = useState({
    type: 'Walking',
    duration: '30',
    calories: '',
    notes: '',
  });

  // Today's data
  const today = format(new Date(), 'yyyy-MM-dd');
  const todayHabits = habits.filter(h => !h.archived).map(habit => {
    const log = habitLogs.find(l => l.habitId === habit.id && l.date === selectedDate);
    const streak = habitStreaks.find(s => s.habitId === habit.id);
    return {
      habit,
      completed: log?.completed || false,
      count: log?.count || 0,
      streak: streak?.currentStreak || 0,
      longestStreak: streak?.longestStreak || 0,
    };
  });

  const todayWater = waterIntake.find(w => w.date === selectedDate);
  const waterGlasses = todayWater?.glasses || 0;
  const waterTarget = todayWater?.target || 8;

  const todayExercise = exerciseLogs.find(e => e.date === selectedDate);

  // Weekly stats
  const weekDates = Array.from({ length: 7 }, (_, i) =>
    format(subDays(new Date(), 6 - i), 'yyyy-MM-dd')
  );

  const weeklyCompletion = weekDates.map(date => {
    const dayHabits = habits.filter(h => !h.archived);
    const completed = dayHabits.filter(h =>
      habitLogs.some(l => l.habitId === h.id && l.date === date && l.completed)
    ).length;
    return {
      date: format(parseISO(date), 'EEE'),
      dateFull: date,
      completed,
      total: dayHabits.length,
      percentage: dayHabits.length > 0 ? (completed / dayHabits.length) * 100 : 0,
    };
  });

  const monthlyWater = weekDates.map(date => {
    const water = waterIntake.find(w => w.date === date);
    return {
      date: format(parseISO(date), 'EEE'),
      glasses: water?.glasses || 0,
      target: water?.target || 8,
    };
  });

  const monthlyExercise = weekDates.map(date => {
    const exercise = exerciseLogs.find(e => e.date === date);
    return {
      date: format(parseISO(date), 'EEE'),
      minutes: exercise?.duration || 0,
      type: exercise?.type || '',
    };
  });

  const completedCount = todayHabits.filter(h => h.completed).length;
  const totalHabits = todayHabits.length;

  const handleHabitSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!habitFormData.name.trim()) return;

    if (editingHabit) {
      updateHabit(editingHabit.id, habitFormData);
      addToast('success', 'Habit updated');
    } else {
      addHabit(habitFormData);
      addToast('success', `Habit added! ${CHARACTERS.brocc.catchphrases[Math.floor(Math.random() * CHARACTERS.brocc.catchphrases.length)]}`);
    }
    resetHabitForm();
  };

  const handleExerciseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!exerciseFormData.duration) return;

    addExerciseLog({
      date: selectedDate,
      type: exerciseFormData.type,
      duration: parseInt(exerciseFormData.duration),
      calories: exerciseFormData.calories ? parseInt(exerciseFormData.calories) : undefined,
      notes: exerciseFormData.notes,
    });
    addToast('success', `Exercise logged! ${CHARACTERS.brocc.catchphrases[Math.floor(Math.random() * CHARACTERS.brocc.catchphrases.length)]}`);
    resetExerciseForm();
  };

  const resetHabitForm = () => {
    setHabitFormData({
      name: '',
      description: '',
      frequency: 'daily',
      targetCount: 1,
      unit: 'times',
      color: '#8b5cf6',
      icon: 'droplets',
    });
    setEditingHabit(null);
    setShowHabitForm(false);
  };

  const resetExerciseForm = () => {
    setExerciseFormData({
      type: 'Walking',
      duration: '30',
      calories: '',
      notes: '',
    });
    setShowExerciseForm(false);
  };

  const handleHabitToggle = (habitId: string) => {
    const progress = todayHabits.find(p => p.habit.id === habitId);
    const newCount = progress?.completed ? 0 : (progress?.habit.targetCount || 1);
    logHabit(habitId, selectedDate, newCount);
  };

  const handleWaterChange = (glasses: number) => {
    updateWaterIntake(selectedDate, glasses);
  };

  const handleQuickAdd = (habitData: typeof habitFormData) => {
    addHabit(habitData);
    addToast('success', 'Quick habit added!');
    setShowQuickLog(false);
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
            <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ backgroundColor: 'rgba(20, 184, 166, 0.1)' }}>
              <span className="text-2xl" role="img">{CHARACTERS.brocc.avatar}</span>
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Health Department</h1>
              <p className="text-gray-600">Managed by {CHARACTERS.brocc.name} — {CHARACTERS.brocc.role}</p>
            </div>
          </div>
          <p className="text-gray-500 italic">"{CHARACTERS.brocc.catchphrases[0]}"</p>
        </div>
        <div className="flex gap-3">
          <button onClick={() => setShowExerciseForm(true)} className="btn-secondary">
            <Dumbbell size={18} />
            <span>Log Exercise</span>
          </button>
          <button onClick={() => setShowHabitForm(true)} className="btn-primary">
            <Plus size={18} />
            <span>Add Habit</span>
          </button>
        </div>
      </motion.div>

      {/* Date Selector & Key Metrics */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="card p-4"
      >
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-6">
          <div className="flex items-center gap-4">
            <button onClick={() => setSelectedDate(format(subDays(parseISO(selectedDate), 1), 'yyyy-MM-dd'))} className="p-2 rounded-lg hover:bg-gray-100 transition-colors">
              <ChevronDown size={20} className="text-gray-600" />
            </button>
            <span className="text-lg font-bold text-gray-900 min-w-[150px] text-center">
              {format(parseISO(selectedDate), 'EEEE, MMMM d, yyyy')}
            </span>
            <button onClick={() => setSelectedDate(format(addDays(parseISO(selectedDate), 1), 'yyyy-MM-dd'))} className="p-2 rounded-lg hover:bg-gray-100 transition-colors">
              <ChevronDown size={20} className="text-gray-600 rotate-180" />
            </button>
            {selectedDate !== today && (
              <button onClick={() => setSelectedDate(today)} className="btn-secondary text-sm ml-2">
                <Sun size={16} /> Today
              </button>
            )}
          </div>

          {/* Quick Stats */}
          <div className="flex flex-wrap items-center gap-6">
            <MetricBadge label="Habits" value={`${completedCount}/${totalHabits}`} color="#14b8a6" />
            <MetricBadge label="Water" value={`${waterGlasses}/${waterTarget}`} color="#3b82f6" icon={<Droplets size={16} />} />
            <MetricBadge
              label="Exercise"
              value={todayExercise ? `${todayExercise.duration} min` : 'Not logged'}
              color={todayExercise ? '#22c55e' : '#f97316'}
              icon={todayExercise ? <Check size={16} /> : <Activity size={16} />}
            />
          </div>
        </div>

        {/* Water Tracker */}
        <div className="p-4 rounded-xl" style={{ backgroundColor: 'rgba(59, 130, 246, 0.05)', borderColor: 'rgba(59, 130, 246, 0.2)' }}>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-blue-100">
                <Droplets size={18} className="text-blue-600" />
              </div>
              <span className="font-medium text-gray-900">Water Intake</span>
            </div>
            <span className="text-lg font-bold text-blue-600">{waterGlasses}/{waterTarget}</span>
          </div>
          <div className="h-3 bg-blue-100 rounded-full overflow-hidden mb-3">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${Math.min(100, (waterGlasses / waterTarget) * 100)}%` }}
              transition={{ duration: 0.5 }}
              className="h-full bg-blue-500 rounded-full"
            />
          </div>
          <div className="flex gap-1">
            {Array.from({ length: waterTarget }, (_, i) => i + 1).map(glass => (
              <button
                key={glass}
                onClick={() => handleWaterChange(glass)}
                disabled={waterGlasses >= glass}
                className="flex-1 h-10 rounded-lg border-2 transition-all flex items-center justify-center"
                style={{
                  borderColor: waterGlasses >= glass ? '#3b82f6' : '#bfdbfe',
                  backgroundColor: waterGlasses >= glass ? '#3b82f6' : 'white',
                }}
              >
                <span className="text-sm" style={{ color: waterGlasses >= glass ? 'white' : '#3b82f6' }}>
                  {glass}
                </span>
              </button>
            ))}
          </div>
        </div>
      </motion.div>

      {/* Today's Habits */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-gray-900">Today's Habits</h2>
          <button onClick={() => setShowQuickLog(true)} className="btn-secondary text-sm">
            <Plus size={16} /> Quick Add
          </button>
        </div>

        {todayHabits.length === 0 ? (
          <EmptyState
            icon={Target}
            title="No habits yet"
            description="Add your first habit to start building streaks"
            actionLabel="Add Habit"
            onAction={() => setShowHabitForm(true)}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {todayHabits.map(({ habit, completed, count, streak, longestStreak }, index) => (
              <HabitCard
                key={habit.id}
                index={index}
                habit={habit}
                completed={completed}
                count={count}
                streak={streak}
                longestStreak={longestStreak}
                onToggle={() => handleHabitToggle(habit.id)}
                onEdit={() => {
                  setEditingHabit(habit);
                  setHabitFormData({
                    name: habit.name,
                    description: habit.description || '',
                    frequency: habit.frequency,
                    targetCount: habit.targetCount,
                    unit: habit.unit,
                    color: habit.color,
                    icon: habit.icon,
                  });
                  setShowHabitForm(true);
                }}
                onDelete={() => {
                  if (confirm(`Delete "${habit.name}"?`)) deleteHabit(habit.id);
                }}
              />
            ))}
          </div>
        )}
      </motion.div>

      {/* Charts */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="grid lg:grid-cols-2 gap-6"
      >
        {/* Weekly Habit Completion */}
        <div className="card p-6">
          <h3 className="font-bold text-gray-900 mb-4">Weekly Completion</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyCompletion}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fill: '#64748b', fontSize: 11 }} />
                <YAxis tick={{ fill: '#64748b', fontSize: 11 }} domain={[0, 'auto']} />
                <Tooltip
                  formatter={(value: number) => [`${value} habits`, 'Completed']}
                  contentStyle={{ backgroundColor: 'white', border: '1px solid #e2e8f0', borderRadius: '8px' }}
                />
                <Bar
                  dataKey="completed"
                  radius={[4, 4, 0, 0]}
                  fill="#14b8a6"
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Weekly Water */}
        <div className="card p-6">
          <h3 className="font-bold text-gray-900 mb-4">Weekly Water Intake</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyWater}>
                <defs>
                  <linearGradient id="waterGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fill: '#64748b', fontSize: 11 }} />
                <YAxis tick={{ fill: '#64748b', fontSize: 11 }} domain={[0, 'auto']} />
                <Tooltip
                  formatter={(value: number) => [`${value} glasses`, 'Water']}
                  contentStyle={{ backgroundColor: 'white', border: '1px solid #e2e8f0', borderRadius: '8px' }}
                />
                <Area
                  type="monotone"
                  dataKey="glasses"
                  stroke="#3b82f6"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#waterGradient)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </motion.div>

      {/* Exercise Log */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="card p-6"
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-gray-900">Recent Exercise</h2>
          <button onClick={() => setShowExerciseForm(true)} className="btn-secondary text-sm">
            <Plus size={16} /> Log Exercise
          </button>
        </div>

        {exerciseLogs.length === 0 ? (
          <div className="text-center py-8">
            <Dumbbell size={48} className="mx-auto text-gray-300 mb-3" />
            <p className="text-gray-500 mb-1">No exercise logged yet</p>
            <p className="text-sm text-gray-400">{CHARACTERS.brocc.catchphrases[4]}</p>
          </div>
        ) : (
          <div className="space-y-2">
            {exerciseLogs.slice(0, 10).map((exercise, index) => (
              <motion.div
                key={exercise.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.03 }}
                className="flex items-center justify-between p-3 rounded-xl bg-gray-50"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)' }}>
                    <Dumbbell size={20} className="text-green-600" />
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">{exercise.type}</p>
                    <p className="text-sm text-gray-500">
                      {format(parseISO(exercise.date), 'MMM d')} • {exercise.duration} min
                      {exercise.calories && ` • ~${exercise.calories} cal`}
                    </p>
                  </div>
                </div>
                {exercise.notes && <p className="text-sm text-gray-500">{exercise.notes}</p>}
              </motion.div>
            ))}
          </div>
        )}
      </motion.div>

      {/* Streak Leaders */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="card p-6"
      >
        <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
          <Flame size={20} className="text-orange-500" />
          Streak Leaders
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {habitStreaks
            .filter(s => s.currentStreak > 0)
            .sort((a, b) => b.currentStreak - a.currentStreak)
            .slice(0, 4)
            .map(streak => {
              const habit = habits.find(h => h.id === streak.habitId);
              if (!habit) return null;
              return (
                <div key={habit.id} className="p-4 rounded-xl" style={{ backgroundColor: `${habit.color}10`, borderColor: `${habit.color}30` }}>
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl" style={{ backgroundColor: `${habit.color}20` }}>
                      {HABIT_ICONS[habit.icon] || '✨'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-900 truncate">{habit.name}</p>
                      <p className="text-xs text-gray-500">{habit.targetCount} {habit.unit}/{habit.frequency}</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-2xl font-bold" style={{ color: habit.color }}>
                      🔥 {streak.currentStreak}
                    </span>
                    <span className="text-xs text-gray-500">Best: {streak.longestStreak}</span>
                  </div>
                </div>
              );
            })}
          {habitStreaks.filter(s => s.currentStreak > 0).length === 0 && (
            <div className="col-span-full text-center py-8">
              <Flame size={48} className="mx-auto text-gray-300 mb-3" />
              <p className="text-gray-500">No active streaks yet</p>
              <p className="text-sm text-gray-400">Start a habit to begin your streak!</p>
            </div>
          )}
        </div>
      </motion.div>

      {/* Modals */}
      <AnimatePresence>
        {showHabitForm && (
          <HabitFormModal
            isOpen={showHabitForm}
            onClose={resetHabitForm}
            onSubmit={handleHabitSubmit}
            formData={habitFormData}
            setFormData={setHabitFormData}
            editing={!!editingHabit}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showExerciseForm && (
          <ExerciseFormModal
            isOpen={showExerciseForm}
            onClose={resetExerciseForm}
            onSubmit={handleExerciseSubmit}
            formData={exerciseFormData}
            setFormData={setExerciseFormData}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showQuickLog && (
          <QuickHabitModal
            isOpen={showQuickLog}
            onClose={() => setShowQuickLog(false)}
            onAdd={handleQuickAdd}
            defaultHabits={DEFAULT_HABITS}
            existingHabits={habits.map(h => h.name.toLowerCase())}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

// Components
interface MetricBadgeProps {
  label: string;
  value: string;
  color: string;
  icon?: React.ReactNode;
}

const MetricBadge: React.FC<MetricBadgeProps> = ({ label, value, color, icon }) => (
  <div className="flex items-center gap-2 px-3 py-2 rounded-xl" style={{ backgroundColor: `${color}10` }}>
    {icon}
    <div>
      <p className="text-xs text-gray-500">{label}</p>
      <p className="font-bold text-sm" style={{ color }}>{value}</p>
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
    <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4" style={{ backgroundColor: 'rgba(20, 184, 166, 0.1)' }}>
      <Icon size={32} className="text-teal-600" />
    </div>
    <h3 className="text-lg font-bold text-gray-900 mb-1">{title}</h3>
    <p className="text-gray-500 mb-6">{description}</p>
    <button onClick={onAction} className="btn-primary">
      <Plus size={18} />
      <span>{actionLabel}</span>
    </button>
  </div>
);

interface HabitCardProps {
  habit: Habit;
  completed: boolean;
  count: number;
  streak: number;
  longestStreak: number;
  index: number;
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

const HabitCard: React.FC<HabitCardProps> = ({
  habit,
  completed,
  count,
  streak,
  longestStreak,
  index,
  onToggle,
  onEdit,
  onDelete,
}) => {
  const progress = habit.targetCount > 0 ? Math.min(100, (count / habit.targetCount) * 100) : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      className={`card p-4 transition-all ${completed ? 'bg-green-50 border-green-100' : ''}`}
      style={{ borderLeft: `4px solid ${habit.color}` }}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          <button
            onClick={onToggle}
            className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 transition-all ${
              completed
                ? 'bg-green-500 text-white'
                : 'bg-white border-2 border-gray-200 hover:border-primary-400'
            }`}
            aria-label={completed ? 'Mark incomplete' : 'Mark complete'}
          >
            {completed ? <Check size={20} /> : <span className="text-xl">{HABIT_ICONS[habit.icon] || '✨'}</span>}
          </button>
          <div className="flex-1 min-w-0">
            <h3 className={`font-medium text-gray-900 ${completed ? 'line-through text-gray-400' : ''}`}>
              {habit.name}
            </h3>
            <p className="text-xs text-gray-500">{habit.targetCount} {habit.unit}/{habit.frequency}</p>
          </div>
        </div>
        {streak > 0 && (
          <span className="px-2 py-1 rounded-full text-xs font-bold" style={{ backgroundColor: '#fef3c7', color: '#f59e0b' }}>
            🔥 {streak}
          </span>
        )}
      </div>

      {/* Progress bar */}
      <div className="h-2 bg-gray-100 rounded-full overflow-hidden mb-3">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.5 }}
          className="h-full rounded-full"
          style={{ backgroundColor: habit.color }}
        />
      </div>

      {/* Count */}
      <div className="flex items-center justify-between text-sm">
        <span style={{ color: completed ? '#22c55e' : '#64748b' }}>
          {completed ? '✓ Completed' : `${count}/${habit.targetCount} ${habit.unit}`}
        </span>
        {longestStreak > streak && (
          <span className="text-xs text-gray-400">Best: {longestStreak}</span>
        )}
      </div>

      {/* Actions */}
      <div className="flex items-center justify-end gap-1 mt-3 pt-3 border-t border-gray-100">
        <button onClick={onEdit} className="p-2 rounded-lg hover:bg-gray-100 transition-colors text-gray-500" aria-label="Edit">
          <Edit size={16} />
        </button>
        <button onClick={onDelete} className="p-2 rounded-lg hover:bg-red-50 transition-colors text-gray-500 hover:text-red-600" aria-label="Delete">
          <Trash2 size={16} />
        </button>
      </div>
    </motion.div>
  );
};

// Habit Form Modal
interface HabitFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  formData: any;
  setFormData: (data: any) => void;
  editing: boolean;
}

const HabitFormModal: React.FC<HabitFormModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  formData,
  setFormData,
  editing,
}) => {
  if (!isOpen) return null;

  const icons = ['droplets', 'activity', 'book-open', 'brain', 'coffee', 'dumbbell', 'moon', 'sun', 'zap', 'leaf'];
  const colors = ['#3b82f6', '#22c55e', '#8b5cf6', '#ec4899', '#92400e', '#ef4444', '#1e293b', '#f59e0b', '#06b6d4', '#22c55e'];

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
            <h2 className="text-xl font-bold text-gray-900">{editing ? 'Edit Habit' : 'New Habit'}</h2>
            <button type="button" onClick={onClose} className="p-2 rounded-lg hover:bg-gray-100 transition-colors">
              <X size={20} className="text-gray-500" />
            </button>
          </div>

          <div className="p-6 space-y-5">
            <div>
              <label className="label">Habit Name *</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="input"
                placeholder="e.g., Drink 8 glasses of water"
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
                placeholder="Optional description..."
                rows={2}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Frequency</label>
                <select
                  value={formData.frequency}
                  onChange={(e) => setFormData({ ...formData, frequency: e.target.value })}
                  className="input"
                >
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="custom">Custom Days</option>
                </select>
              </div>
              <div>
                <label className="label">Target Count</label>
                <input
                  type="number"
                  value={formData.targetCount}
                  onChange={(e) => setFormData({ ...formData, targetCount: parseInt(e.target.value) || 1 })}
                  className="input"
                  min="1"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Unit</label>
                <input
                  type="text"
                  value={formData.unit}
                  onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                  className="input"
                  placeholder="glasses, minutes, times"
                />
              </div>
              <div>
                <label className="label">Color</label>
                <select
                  value={formData.color}
                  onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                  className="input"
                >
                  {colors.map((color, i) => (
                    <option key={color} value={color} style={{ backgroundColor: color, color: 'white' }}>
                      {['Blue', 'Green', 'Purple', 'Pink', 'Brown', 'Red', 'Dark', 'Amber', 'Cyan', 'Green'][i]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="label">Icon</label>
              <div className="grid grid-cols-5 gap-2">
                {icons.map(icon => (
                  <button
                    key={icon}
                    type="button"
                    onClick={() => setFormData({ ...formData, icon })}
                    className={`p-3 rounded-xl border-2 transition-all ${formData.icon === icon ? 'border-primary-500' : 'border-gray-200 hover:border-primary-300'}`}
                    style={{ backgroundColor: formData.icon === icon ? `${formData.color}20` : 'white' }}
                  >
                    <span className="text-xl">{HABIT_ICONS[icon]}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="p-6 border-t border-gray-100 flex justify-end gap-3 bg-gray-50 rounded-b-2xl">
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              {editing ? 'Save Changes' : 'Create Habit'}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
};

// Exercise Form Modal
interface ExerciseFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  formData: any;
  setFormData: (data: any) => void;
}

const ExerciseFormModal: React.FC<ExerciseFormModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  formData,
  setFormData,
}) => {
  if (!isOpen) return null;

  const exerciseTypes = ['Walking', 'Running', 'Cycling', 'Swimming', 'Strength Training', 'Yoga', 'HIIT', 'Stretching', 'Sports', 'Other'];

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
            <h2 className="text-xl font-bold text-gray-900">Log Exercise</h2>
            <button type="button" onClick={onClose} className="p-2 rounded-lg hover:bg-gray-100 transition-colors">
              <X size={20} className="text-gray-500" />
            </button>
          </div>

          <div className="p-6 space-y-5">
            <div>
              <label className="label">Exercise Type</label>
              <select
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                className="input"
              >
                {exerciseTypes.map(type => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Duration (minutes) *</label>
                <input
                  type="number"
                  value={formData.duration}
                  onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                  className="input"
                  placeholder="30"
                  required
                  min="1"
                />
              </div>
              <div>
                <label className="label">Calories Burned</label>
                <input
                  type="number"
                  value={formData.calories}
                  onChange={(e) => setFormData({ ...formData, calories: e.target.value })}
                  className="input"
                  placeholder="Optional"
                  min="0"
                />
              </div>
            </div>

            <div>
              <label className="label">Notes</label>
              <textarea
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                className="input min-h-[80px] resize-y"
                placeholder="How did it feel? Any details..."
                rows={3}
              />
            </div>
          </div>

          <div className="p-6 border-t border-gray-100 flex justify-end gap-3 bg-gray-50 rounded-b-2xl">
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Log Exercise
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}

// Quick Habit Modal
interface QuickHabitModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (habit: any) => void;
  defaultHabits: any[];
  existingHabits: string[];
}

const QuickHabitModal: React.FC<QuickHabitModalProps> = ({
  isOpen,
  onClose,
  onAdd,
  defaultHabits,
  existingHabits,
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
        className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[80vh] overflow-y-auto"
        onClick={e => e.stopPropagation()}
      >
        <div className="p-6 border-b border-gray-100 flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-900">Quick Add Habit</h2>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-gray-100 transition-colors">
            <X size={20} className="text-gray-500" />
          </button>
        </div>

        <div className="p-6">
          <p className="text-gray-500 mb-4">Choose from common habits or create your own</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-96 overflow-y-auto">
            {defaultHabits.map(habit => (
              <button
                key={habit.name}
                onClick={() => {
                  onAdd({
                    ...habit,
                    color: habit.color,
                    icon: habit.icon,
                  });
                  onClose();
                }}
                disabled={existingHabits.includes(habit.name.toLowerCase())}
                className={`p-4 rounded-xl border-2 text-left transition-all ${existingHabits.includes(habit.name.toLowerCase())
                  ? 'border-gray-200 bg-gray-50 text-gray-400 cursor-not-allowed'
                  : 'border-gray-100 hover:border-primary-300 hover:bg-primary-50'}`}
                style={{ borderLeftColor: habit.color }}
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl" style={{ backgroundColor: `${habit.color}20` }}>
                    {HABIT_ICONS[habit.icon]}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900">{habit.name}</p>
                    <p className="text-sm text-gray-500">{habit.targetCount} {habit.unit} • {habit.frequency}</p>
                  </div>
                  {existingHabits.includes(habit.name.toLowerCase()) && (
                    <span className="text-xs px-2 py-1 rounded bg-gray-100 text-gray-500">Added</span>
                  )}
                </div>
              </button>
            ))}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};