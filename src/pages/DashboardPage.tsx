'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  CheckSquare, Wallet, Heart, Utensils, Users, MessageCircle,
  Plus, Clock, AlertCircle, TrendingUp, Target, Coffee, Dumbbell
} from 'lucide-react';
import { format, isToday, isTomorrow, isPast, parseISO } from 'date-fns';
import { useAppStore } from '../store/useAppStore';
import { CHARACTERS, CharacterId } from '../data/characters';
import { generateDepartmentMeeting, getCharacterGreeting } from '../services/aiService';
import { Task, Expense, Habit, Ingredient, MealPlan } from '../types';
import { DepartmentCard } from '../components/ui/DepartmentCard';
import { DEPARTMENT_CONFIG } from '../data/characters';
import { useToast } from '../components/ui/Toast';

export const DashboardPage: React.FC = () => {
  const [showMeeting, setShowMeeting] = useState(false);
  const [meetingData, setMeetingData] = useState<any>(null);
  const [meetingLoading, setMeetingLoading] = useState(false);
  const { addToast } = useToast();

  const {
    tasks,
    expenses,
    habits,
    habitLogs,
    habitStreaks,
    ingredients,
    meals,
    mealPlans,
    waterIntake,
    exerciseLogs,
    getDashboardData,
    addNotification,
    toggleTaskComplete,
    logHabit,
    updateWaterIntake,
  } = useAppStore();

  const dashboard = getDashboardData();
  const today = format(new Date(), 'yyyy-MM-dd');

  // Compute additional data
  const overdueTasks = tasks.filter(t => !t.completed && t.dueDate && isPast(parseISO(t.dueDate)));
  const todayTasks = tasks.filter(t => !t.completed && t.dueDate && isToday(parseISO(t.dueDate)));
  const upcomingTasks = tasks.filter(t => !t.completed && t.dueDate && isTomorrow(parseISO(t.dueDate))).slice(0, 3);

  const todayExpenses = expenses.filter(e => e.date === today);
  const totalTodaySpent = todayExpenses.reduce((sum, e) => sum + e.amount, 0);

  const todayWater = waterIntake.find(w => w.date === today);
  const waterGlasses = todayWater?.glasses || 0;
  const waterTarget = todayWater?.target || 8;

  const todayExercise = exerciseLogs.find(e => e.date === today);

  const expiringIngredients = ingredients.filter(i => {
    if (!i.expiryDate || i.used) return false;
    const daysUntil = Math.ceil((new Date(i.expiryDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
    return daysUntil <= 3 && daysUntil >= 0;
  });

  const todayMealPlan = mealPlans.find(m => m.date === today);

  // Habit progress for today
  const todayHabitProgress = habits.filter(h => !h.archived).map(habit => {
    const log = habitLogs.find(l => l.habitId === habit.id && l.date === today);
    const streak = habitStreaks.find(s => s.habitId === habit.id);
    return {
      habit,
      completed: log?.completed || false,
      count: log?.count || 0,
      target: habit.targetCount,
      streak: streak?.currentStreak || 0,
    };
  });

  const handleStartMeeting = async () => {
    setMeetingLoading(true);
    try {
      const result = await generateDepartmentMeeting({
        userData: dashboard,
        triggerReason: 'User initiated from dashboard',
      });
      setMeetingData(result);
      setShowMeeting(true);

      addToast('success', 'Department meeting complete! Check the action plan.');
    } catch (error) {
      addToast('error', 'Failed to start meeting');
    } finally {
      setMeetingLoading(false);
    }
  };

  const handleTaskToggle = (taskId: string) => {
    toggleTaskComplete(taskId);
    const task = tasks.find(t => t.id === taskId);
    if (task && !task.completed) {
      addToast('success', `Task completed! ${CHARACTERS.sloth.catchphrases[Math.floor(Math.random() * CHARACTERS.sloth.catchphrases.length)]}`);
    }
  };

  const handleHabitToggle = (habitId: string) => {
    const progress = todayHabitProgress.find(p => p.habit.id === habitId);
    const newCount = progress?.completed ? 0 : (progress?.habit.targetCount || 1);
    logHabit(habitId, today, newCount);
    if (!progress?.completed) {
      addToast('success', `Habit logged! ${CHARACTERS.brocc.catchphrases[Math.floor(Math.random() * CHARACTERS.brocc.catchphrases.length)]}`);
    }
  };

  const handleWaterIncrement = () => {
    const newCount = waterGlasses + 1;
    updateWaterIntake(today, newCount);
    if (newCount >= waterTarget) {
      addToast('success', `Hydration goal reached! ${CHARACTERS.brocc.catchphrases[Math.floor(Math.random() * CHARACTERS.brocc.catchphrases.length)]}`);
    } else {
      addToast('success', `Water logged: ${newCount}/${waterTarget} glasses`);
    }
  };

  return (
    <div className="space-y-8">
      {/* Welcome Header */}
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative"
      >
        <div className="card p-6 lg:p-8 relative overflow-hidden" style={{ background: 'linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)' }}>
          <div className="absolute inset-0 bg-gradient-to-br from-primary-500/5 to-purple-500/5" />
          <div className="absolute top-0 right-0 w-72 h-72 rounded-full blur-3xl opacity-20" style={{ backgroundColor: '#8b5cf6' }} />
          <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ backgroundColor: '#8b5cf6' }}>
                  <span className="text-2xl" role="img">{CHARACTERS['boss-bot'].avatar}</span>
                </div>
                <div>
                  <h1 className="text-2xl lg:text-3xl font-bold text-gray-900">Good morning, Department Head</h1>
                  <p className="text-gray-600">{format(new Date(), 'EEEE, MMMM d, yyyy')}</p>
                </div>
              </div>
              <p className="text-gray-600 italic max-w-2xl">
                "{getCharacterGreeting('boss-bot', { summary: dashboard.tasks.pending + ' pending tasks, $' + dashboard.finance.todaySpent + ' spent today' })}"
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button onClick={handleStartMeeting} disabled={meetingLoading} className="btn-primary px-6 py-3">
                <Users size={20} />
                <span>{meetingLoading ? 'Starting...' : 'Department Meeting'}</span>
              </button>
              <Link to="/dashboard" className="btn-secondary px-6 py-3">
                <TrendingUp size={20} />
                <span>Full Report</span>
              </Link>
            </div>
          </div>
        </div>
      </motion.section>

      {/* Key Metrics Row */}
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard
            title="Tasks"
            value={dashboard.tasks.pending}
            subtitle={`${dashboard.tasks.completed} done • ${dashboard.tasks.overdue} overdue`}
            icon={CheckSquare}
            color="#f97316"
            trend={dashboard.tasks.overdue > 0 ? 'Has overdue tasks' : 'On track'}
            trendColor={dashboard.tasks.overdue > 0 ? '#ef4444' : '#22c55e'}
            link="/productivity"
          />
          <MetricCard
            title="Finance"
            value={`$${dashboard.finance.monthSpent.toFixed(0)}`}
            subtitle={`$${dashboard.finance.budgetRemaining.toFixed(0)} left • ${Math.round(dashboard.finance.budgetPercentage)}% used`}
            icon={Wallet}
            color="#22c55e"
            trend={dashboard.finance.budgetPercentage > 80 ? 'Near budget limit' : 'Within budget'}
            trendColor={dashboard.finance.budgetPercentage > 80 ? '#ef4444' : '#22c55e'}
            link="/finance"
          />
          <MetricCard
            title="Health"
            value={`${dashboard.health.habitsCompleted}/${dashboard.health.habitsTotal}`}
            subtitle={`${waterGlasses}/${waterTarget} water • ${dashboard.health.exerciseToday ? 'Exercised' : 'No exercise'}`}
            icon={Heart}
            color="#14b8a6"
            trend={dashboard.health.habitsCompleted === dashboard.health.habitsTotal ? 'Perfect day!' : 'Keep going'}
            trendColor="#22c55e"
            link="/health"
          />
          <MetricCard
            title="Food"
            value={expiringIngredients.length}
            subtitle={`${meals.length} recipes • ${todayMealPlan ? 'Meal planned' : 'No plan'}`}
            icon={Utensils}
            color="#ec4899"
            trend={expiringIngredients.length > 0 ? `${expiringIngredients.length} expiring soon` : 'All fresh'}
            trendColor={expiringIngredients.length > 0 ? '#f97316' : '#22c55e'}
            link="/food"
          />
        </div>
      </motion.section>

      {/* Main Content Grid */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Left Column - Tasks & Habits */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="lg:col-span-2 space-y-6"
        >
          {/* Today's Tasks */}
          <section className="card p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ backgroundColor: 'rgba(249, 115, 22, 0.1)' }}>
                  <CheckSquare size={18} className="text-orange-500" />
                </div>
                <h2 className="text-lg font-bold text-gray-900">Today's Tasks</h2>
              </div>
              <Link to="/productivity" className="text-sm text-primary-600 hover:underline flex items-center gap-1">
                View all <span>→</span>
              </Link>
            </div>

            {overdueTasks.length > 0 && (
              <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-100">
                <div className="flex items-center gap-2 text-red-700 mb-2">
                  <AlertCircle size={18} />
                  <span className="font-medium">{overdueTasks.length} Overdue Task{overdueTasks.length > 1 ? 's' : ''}</span>
                  <span className="text-sm text-red-500">({CHARACTERS.sloth.catchphrases[2]})</span>
                </div>
                <div className="space-y-2">
                  {overdueTasks.slice(0, 3).map(task => (
                    <TaskRow key={task.id} task={task} onToggle={handleTaskToggle} variant="overdue" />
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-2">
              {todayTasks.length > 0 ? (
                todayTasks.slice(0, 5).map(task => (
                  <TaskRow key={task.id} task={task} onToggle={handleTaskToggle} variant="today" />
                ))
              ) : upcomingTasks.length > 0 ? (
                <>
                  <p className="text-sm text-gray-500 text-center py-4">No tasks due today. Upcoming:</p>
                  {upcomingTasks.map(task => (
                    <TaskRow key={task.id} task={task} onToggle={handleTaskToggle} variant="upcoming" />
                  ))}
                </>
              ) : (
                <div className="text-center py-8">
                  <CheckSquare size={48} className="mx-auto text-gray-300 mb-3" />
                  <p className="text-gray-500 mb-1">No tasks for today!</p>
                  <p className="text-sm text-gray-400">{CHARACTERS.sloth.catchphrases[3]}</p>
                  <Link to="/productivity" className="mt-3 inline-flex items-center gap-1 text-sm text-primary-600 hover:underline">
                    <Plus size={14} /> Add a task
                  </Link>
                </div>
              )}
            </div>
          </section>

          {/* Habits */}
          <section className="card p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ backgroundColor: 'rgba(20, 184, 166, 0.1)' }}>
                  <Heart size={18} className="text-teal-500" />
                </div>
                <h2 className="text-lg font-bold text-gray-900">Daily Habits</h2>
              </div>
              <Link to="/health" className="text-sm text-primary-600 hover:underline flex items-center gap-1">
                View all <span>→</span>
              </Link>
            </div>

            {/* Water Tracker */}
            <div className="mb-6 p-4 rounded-xl bg-teal-50 border border-teal-100">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-teal-100">
                    <Coffee size={18} className="text-teal-600" />
                  </div>
                  <span className="font-medium text-gray-900">Water Intake</span>
                </div>
                <span className="text-lg font-bold text-teal-600">{waterGlasses}/{waterTarget}</span>
              </div>
              <div className="h-3 bg-teal-100 rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min(100, (waterGlasses / waterTarget) * 100)}%` }}
                  transition={{ duration: 0.5 }}
                  className="h-full bg-teal-500 rounded-full"
                />
              </div>
              <div className="flex gap-2 mt-3">
                {[1, 2, 3, 4, 5, 6, 7, 8].map((glass) => (
                  <button
                    key={glass}
                    onClick={() => updateWaterIntake(today, glass)}
                    disabled={waterGlasses >= glass}
                    className="flex-1 h-8 rounded-lg border-2 transition-all flex items-center justify-center"
                    style={{
                      borderColor: waterGlasses >= glass ? '#22c55e' : '#bbf7d0',
                      backgroundColor: waterGlasses >= glass ? '#22c55e' : 'white',
                    }}
                  >
                    <span className="text-xs" style={{ color: waterGlasses >= glass ? 'white' : '#22c55e' }}>
                      {glass}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Exercise */}
            <div className="mb-6 p-4 rounded-xl" style={{ backgroundColor: todayExercise ? 'rgba(34, 197, 94, 0.1)' : 'rgba(249, 115, 22, 0.1)', borderColor: todayExercise ? '#22c55e' : '#f97316' }}>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: todayExercise ? 'rgba(34, 197, 94, 0.2)' : 'rgba(249, 115, 22, 0.2)' }}>
                  <Dumbbell size={20} style={{ color: todayExercise ? '#22c55e' : '#f97316' }} />
                </div>
                <div>
                  <p className="font-medium text-gray-900">Today's Exercise</p>
                  <p className="text-sm" style={{ color: todayExercise ? '#22c55e' : '#f97316' }}>
                    {todayExercise ? `${todayExercise.type} • ${todayExercise.duration} min` : 'Not logged yet'}
                  </p>
                </div>
              </div>
              {todayExercise && (
                <p className="mt-2 text-sm text-gray-500">{CHARACTERS.brocc.catchphrases[3]}</p>
              )}
            </div>

            {/* Habit Grid */}
            <div className="grid grid-cols-2 gap-3">
              {todayHabitProgress.slice(0, 6).map(({ habit, completed, count, target, streak }) => (
                <button
                  key={habit.id}
                  onClick={() => handleHabitToggle(habit.id)}
                  className={`p-4 rounded-xl border-2 text-left transition-all ${
                    completed
                      ? 'border-green-200 bg-green-50'
                      : 'border-gray-100 bg-white hover:border-primary-200'
                  }`}
                  style={{ borderLeftColor: habit.color }}
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: `${habit.color}20` }}>
                      <span className="text-lg" role="img">{habit.icon === 'droplets' ? '💧' : habit.icon === 'activity' ? '🏃' : habit.icon === 'book-open' ? '📖' : '🧘'}</span>
                    </div>
                    {streak > 0 && (
                      <span className="text-xs font-bold px-2 py-0.5 rounded" style={{ backgroundColor: '#fef3c7', color: '#f59e0b' }}>
                        🔥 {streak}
                      </span>
                    )}
                  </div>
                  <p className="font-medium text-gray-900 mb-1">{habit.name}</p>
                  <div className="flex items-center gap-2 text-sm">
                    <span style={{ color: completed ? '#22c55e' : '#9ca3af' }}>
                      {completed ? '✓ Done' : `${count}/${target} ${habit.unit}`}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </section>
        </motion.div>

        {/* Right Column - Finance, Food, Quick Actions */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="space-y-6"
        >
          {/* Finance Summary */}
          <section className="card p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)' }}>
                  <Wallet size={18} className="text-green-500" />
                </div>
                <h2 className="text-lg font-bold text-gray-900">Today's Spending</h2>
              </div>
              <Link to="/finance" className="text-sm text-primary-600 hover:underline">View all</Link>
            </div>

            <div className="space-y-3 mb-4">
              {todayExpenses.length > 0 ? (
                todayExpenses.slice(0, 5).map(expense => (
                  <ExpenseRow key={expense.id} expense={expense} />
                ))
              ) : (
                <p className="text-gray-500 text-center py-4 text-sm">No expenses logged today</p>
              )}
            </div>

            <div className="pt-4 border-t border-gray-100">
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div className="p-3 rounded-xl bg-green-50">
                  <p className="text-xs text-gray-500">Today</p>
                  <p className="font-bold text-gray-900">$${totalTodaySpent.toFixed(2)}</p>
                </div>
                <div className="p-3 rounded-xl" style={{ backgroundColor: dashboard.finance.budgetPercentage > 80 ? 'rgba(239, 68, 68, 0.1)' : 'rgba(34, 197, 94, 0.1)' }}>
                  <p className="text-xs text-gray-500">Month</p>
                  <p className="font-bold" style={{ color: dashboard.finance.budgetPercentage > 80 ? '#ef4444' : '#22c55e' }}>
                    ${dashboard.finance.monthSpent.toFixed(2)}
                  </p>
                </div>
              </div>
              <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min(100, dashboard.finance.budgetPercentage)}%` }}
                  transition={{ duration: 0.5 }}
                  className="h-full rounded-full"
                  style={{ backgroundColor: dashboard.finance.budgetPercentage > 80 ? '#ef4444' : '#22c55e' }}
                />
              </div>
              <p className="text-xs text-gray-500 text-right mt-1">
                {Math.round(dashboard.finance.budgetPercentage)}% of ${dashboard.finance.budgetRemaining + dashboard.finance.monthSpent} budget
              </p>
            </div>
          </section>

          {/* Food - Expiring & Meal Plan */}
          <section className="card p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ backgroundColor: 'rgba(236, 72, 153, 0.1)' }}>
                  <Utensils size={18} className="text-pink-500" />
                </div>
                <h2 className="text-lg font-bold text-gray-900">Kitchen Status</h2>
              </div>
              <Link to="/food" className="text-sm text-primary-600 hover:underline">View all</Link>
            </div>

            {expiringIngredients.length > 0 && (
              <div className="mb-6 p-3 rounded-xl bg-pink-50 border border-pink-100">
                <div className="flex items-center gap-2 text-pink-700 mb-2">
                  <AlertCircle size={18} />
                  <span className="font-medium">{expiringIngredients.length} ingredient{expiringIngredients.length > 1 ? 's' : ''} expiring soon</span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {expiringIngredients.slice(0, 5).map(ing => (
                    <span key={ing.id} className="px-2 py-1 text-xs rounded-full" style={{ backgroundColor: '#fce7f3', color: '#ec4899' }}>
                      {ing.name} ({Math.ceil((new Date(ing.expiryDate!).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))}d)
                    </span>
                  ))}
                </div>
              </div>
            )}

            {todayMealPlan ? (
              <div className="p-4 rounded-xl bg-pink-50 border border-pink-100 mb-4">
                <p className="font-medium text-pink-700 mb-2">Today's Meal Plan</p>
                <div className="space-y-1">
                  {(['breakfast', 'lunch', 'dinner', 'snack'] as const).map(mealType => {
                    const mealId = todayMealPlan.meals[mealType];
                    if (!mealId) return null;
                    const meal = meals.find(m => m.id === mealId);
                    return meal ? (
                      <div key={mealType} className="flex items-center gap-2 text-sm">
                        <span className="text-xs font-medium text-gray-500 w-20 capitalize">{mealType}</span>
                        <span className="text-gray-900">{meal.name}</span>
                      </div>
                    ) : null;
                  })}
                </div>
              </div>
            ) : (
              <div className="text-center py-6">
                <Utensils size={48} className="mx-auto text-gray-300 mb-3" />
                <p className="text-gray-500 mb-1">No meal plan for today</p>
                <p className="text-sm text-gray-400 mb-3">{CHARACTERS['chef-chaos'].catchphrases[4]}</p>
                <Link to="/food" className="inline-flex items-center gap-1 text-sm text-primary-600 hover:underline">
                  <Plus size={14} /> Plan meals
                </Link>
              </div>
            )}

            {/* Quick meal suggestions */}
            {dashboard.food.suggestedMeals.length > 0 && (
              <div>
                <p className="font-medium text-gray-900 mb-3">Can make with current ingredients:</p>
                <div className="space-y-2">
                  {dashboard.food.suggestedMeals.slice(0, 3).map(meal => (
                    <Link
                      key={meal.id}
                      to="/food"
                      className="flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 transition-colors"
                    >
                      <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ backgroundColor: 'rgba(236, 72, 153, 0.1)' }}>
                        <Utensils size={18} className="text-pink-500" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-gray-900 truncate">{meal.name}</p>
                        <p className="text-xs text-gray-500">{meal.prepTime + meal.cookTime} min • {meal.servings} servings</p>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Character Quick Chat */}
          <section className="card p-6">
            <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
              <MessageCircle size={20} className="text-primary-600" />
              Quick Chat
            </h2>
            <div className="grid grid-cols-2 gap-3">
              {(Object.keys(CHARACTERS) as CharacterId[]).map(charId => {
                const char = CHARACTERS[charId];
                return (
                  <Link
                    key={charId}
                    to={`/chat/${charId}`}
                    className="p-3 rounded-xl border border-gray-100 hover:border-primary-200 hover:bg-primary-50 transition-all group"
                    style={{ borderLeftColor: char.color }}
                  >
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-lg flex items-center justify-center text-lg flex-shrink-0" style={{ backgroundColor: `${char.color}20` }}>
                        <span role="img">{char.avatar}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-gray-900 truncate">{char.name}</p>
                        <p className="text-xs text-gray-500 truncate">{char.role}</p>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>

          {/* Department Quick Links */}
          <section className="card p-6">
            <h2 className="text-lg font-bold text-gray-900 mb-4">Departments</h2>
            <div className="grid grid-cols-2 gap-3">
              {Object.entries(DEPARTMENT_CONFIG).map(([key, config]) => {
                const char = CHARACTERS[config.characterId];
                return (
                  <Link
                    key={key}
                    to={`/${key}`}
                    className="p-4 rounded-xl border border-gray-100 hover:border-primary-200 hover:bg-primary-50 transition-all text-center group"
                  >
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center mx-auto mb-2 group-hover:scale-110 transition-transform" style={{ backgroundColor: `${char.color}15` }}>
                      <span className="text-xl" role="img">{char.avatar}</span>
                    </div>
                    <p className="font-medium text-gray-900 text-sm">{config.name}</p>
                    <p className="text-xs text-gray-500">{config.description}</p>
                  </Link>
                );
              })}
            </div>
          </section>
        </motion.div>
      </div>

      {/* Meeting Modal */}
      <AnimatePresence>
        {showMeeting && meetingData && (
          <MeetingModal
            data={meetingData}
            onClose={() => setShowMeeting(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

// Helper Components
interface MetricCardProps {
  title: string;
  value: string | number;
  subtitle: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  color: string;
  trend: string;
  trendColor: string;
  link: string;
}

const MetricCard: React.FC<MetricCardProps> = ({ title, value, subtitle, icon: Icon, color, trend, trendColor, link }) => (
  <Link to={link} className="card p-5 hover:shadow-xl transition-shadow group">
    <div className="flex items-start justify-between">
      <div>
        <p className="text-sm font-medium text-gray-500 mb-1">{title}</p>
        <p className="text-2xl font-bold text-gray-900 mb-1">{value}</p>
        <p className="text-sm text-gray-500">{subtitle}</p>
      </div>
      <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ backgroundColor: `${color}15` }}>
        <Icon size={24} style={{ color }} />
      </div>
    </div>
    <div className="mt-4 pt-4 border-t border-gray-100 flex items-center justify-between">
      <span className="text-xs font-medium" style={{ color: trendColor }}>{trend}</span>
      <span className="text-xs text-gray-400 group-hover:text-primary-600 transition-colors">View details →</span>
    </div>
  </Link>
);

interface TaskRowProps {
  task: Task;
  onToggle: (id: string) => void;
  variant: 'overdue' | 'today' | 'upcoming';
}

const TaskRow: React.FC<TaskRowProps> = ({ task, onToggle, variant }) => {
  const colors = {
    overdue: { bg: 'bg-red-50', border: 'border-red-100', text: 'text-red-700', dot: 'bg-red-500' },
    today: { bg: 'bg-orange-50', border: 'border-orange-100', text: 'text-orange-700', dot: 'bg-orange-500' },
    upcoming: { bg: 'bg-blue-50', border: 'border-blue-100', text: 'text-blue-700', dot: 'bg-blue-500' },
  };
  const c = colors[variant];

  return (
    <button
      onClick={() => onToggle(task.id)}
      className={`w-full p-3 rounded-xl border ${c.border} ${c.bg} hover:shadow-md transition-all flex items-center gap-3 text-left`}
    >
      <div className={`w-2 h-2 rounded-full ${c.dot} flex-shrink-0`} />
      <div className="flex-1 min-w-0">
        <p className="font-medium text-gray-900 truncate">{task.title}</p>
        <div className="flex items-center gap-2 text-xs text-gray-500 mt-0.5">
          {task.dueDate && <span className={c.text}>{format(parseISO(task.dueDate), 'MMM d')}</span>}
          <span className="px-2 py-0.5 rounded text-xs" style={{ backgroundColor: `${task.priority === 'high' ? '#ef4444' : task.priority === 'medium' ? '#f97316' : '#3b82f6'}20`, color: task.priority === 'high' ? '#ef4444' : task.priority === 'medium' ? '#f97316' : '#3b82f6' }}>
            {task.priority}
          </span>
        </div>
      </div>
      <div className="w-5 h-5 rounded border-2 flex items-center justify-center flex-shrink-0" style={{ borderColor: task.completed ? '#22c55e' : '#d1d5db' }}>
        {task.completed && <span className="text-green-500 text-xs">✓</span>}
      </div>
    </button>
  );
};

interface ExpenseRowProps {
  expense: Expense;
}

const ExpenseRow: React.FC<ExpenseRowProps> = ({ expense }) => {
  return (
    <div className="flex items-center justify-between p-3 rounded-xl bg-gray-50">
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: `${expense.category === 'food' ? '#f97316' : expense.category === 'transport' ? '#3b82f6' : expense.category === 'shopping' ? '#ec4899' : '#64748b'}20` }}>
          <span className="text-sm">{expense.category === 'food' ? '🍽️' : expense.category === 'transport' ? '🚗' : expense.category === 'shopping' ? '🛍️' : '📦'}</span>
        </div>
        <div>
          <p className="font-medium text-gray-900 text-sm">{expense.title}</p>
          <p className="text-xs text-gray-500 capitalize">{expense.category}</p>
        </div>
      </div>
      <span className="font-bold text-gray-900">${expense.amount.toFixed(2)}</span>
    </div>
  );
};

// Meeting Modal
const MeetingModal: React.FC<{ data: any; onClose: () => void }> = ({ data, onClose }) => {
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
        className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[85vh] overflow-hidden flex flex-col"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-6 border-b border-gray-100 flex items-start justify-between" style={{ background: 'linear-gradient(135deg, #8b5cf6 0%, #ec4899 100%)' }}>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-white/20">
              <Users size={24} className="text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">Department Meeting</h2>
              <p className="text-white/80 text-sm">Your team has reviewed your life data</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-white/20 transition-colors text-white">
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Participants */}
          <div>
            <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
              <MessageCircle size={20} className="text-primary-600" />
              Discussion
            </h3>
            <div className="space-y-3">
              {data.participants.map((p: any, i: number) => {
                const char = CHARACTERS[p.characterId as CharacterId];
                return (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.1 }}
                    className="flex gap-4 p-4 rounded-xl" style={{ backgroundColor: `${char.color}10`, borderColor: `${char.color}30` }}
                  >
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl flex-shrink-0" style={{ backgroundColor: `${char.color}20` }}>
                      <span role="img">{char.avatar}</span>
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-medium text-gray-900">{char.name}</span>
                        <span className="text-xs px-2 py-0.5 rounded" style={{ backgroundColor: `${char.color}20`, color: char.color }}>
                          {char.role}
                        </span>
                        <ReactionBadge reaction={p.reaction} />
                      </div>
                      <p className="text-gray-700 leading-relaxed">{p.message}</p>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>

          {/* Action Plan */}
          <div>
            <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
              <Target size={20} className="text-primary-600" />
              Action Plan
            </h3>
            <div className="space-y-3">
              {data.actionPlan.map((item: any, i: number) => {
                const char = CHARACTERS[item.assignedTo as CharacterId];
                const priorityColors = {
                  urgent: { bg: 'bg-red-50', border: 'border-red-100', text: 'text-red-700', icon: AlertCircle },
                  high: { bg: 'bg-orange-50', border: 'border-orange-100', text: 'text-orange-700', icon: TrendingUp },
                  medium: { bg: 'bg-blue-50', border: 'border-blue-100', text: 'text-blue-700', icon: Target },
                  low: { bg: 'bg-green-50', border: 'border-green-100', text: 'text-green-700', icon: CheckCircle },
                };
                const pc = priorityColors[item.priority as keyof typeof priorityColors] || priorityColors.medium;
                const Icon = pc.icon;

                return (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.08 }}
                    className={`p-4 rounded-xl border ${pc.border} ${pc.bg} flex gap-3`}
                  >
                    <div className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0" style={{ backgroundColor: `${char.color}20` }}>
                      <span role="img" className="text-sm">{char.avatar}</span>
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-medium text-gray-900">{item.title}</span>
                        <span className="text-xs px-2 py-0.5 rounded" style={{ backgroundColor: `${char.color}20`, color: char.color }}>
                          {char.name}
                        </span>
                        <span className={`text-xs px-2 py-0.5 rounded ${pc.text}`} style={{ backgroundColor: `${pc.text.replace('text-', 'bg-').replace('700', '100')}` }}>
                          {item.priority.toUpperCase()}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600">{item.description}</p>
                    </div>
                    <Icon size={18} className={pc.text} />
                  </motion.div>
                );
              })}
            </div>
          </div>

          {/* Summary */}
          <div className="p-4 rounded-xl" style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0' }}>
            <p className="text-gray-700">{data.summary}</p>
          </div>
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-gray-100 flex justify-end gap-3">
          <button onClick={onClose} className="btn-primary px-6">
            <CheckCircle size={18} />
            <span>Got it, executing plan</span>
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};

interface ReactionBadgeProps {
  reaction?: string;
}

const ReactionBadge: React.FC<ReactionBadgeProps> = ({ reaction }) => {
  if (!reaction) return null;
  const icons = {
    agree: <CheckCircle size={14} className="text-green-600" />,
    disagree: <X size={14} className="text-red-600" />,
    concerned: <AlertCircle size={14} className="text-orange-600" />,
    amused: <MessageSquare size={14} className="text-purple-600" />,
    sarcastic: <MessageSquare size={14} className="text-gray-600" />,
  };
  return (
    <span className="px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-600 flex items-center gap-1">
      {icons[reaction as keyof typeof icons] || null}
      {reaction}
    </span>
  );
};