import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type {
  AppData,
  User,
  Task,
  TaskCategory,
  Expense,
  ExpenseCategory,
  Budget,
  Habit,
  HabitLog,
  HabitStreak,
  WaterIntake,
  ExerciseLog,
  Ingredient,
  Meal,
  MealPlan,
  Conversation,
  ChatMessage,
  DepartmentMeeting,
  Notification,
  CharacterMessage,
  AppSettings,
  DashboardData,
  CharacterId,
  Department,
  Priority,
} from '../types';
import { v4 as uuidv4 } from 'uuid';
import { format, startOfMonth, endOfMonth, subDays, addDays, isSameDay, parseISO } from 'date-fns';

// Default data
const defaultTaskCategories: TaskCategory[] = [
  { id: 'work', name: 'Work', color: '#3b82f6', icon: 'briefcase' },
  { id: 'personal', name: 'Personal', color: '#8b5cf6', icon: 'user' },
  { id: 'health', name: 'Health', color: '#22c55e', icon: 'heart' },
  { id: 'learning', name: 'Learning', color: '#f97316', icon: 'book-open' },
  { id: 'home', name: 'Home', color: '#ec4899', icon: 'home' },
];

const defaultExpenseCategories: ExpenseCategory[] = [
  { id: 'food', name: 'Food & Dining', icon: 'utensils', color: '#f97316', budget: 500 },
  { id: 'transport', name: 'Transportation', icon: 'car', color: '#3b82f6', budget: 200 },
  { id: 'shopping', name: 'Shopping', icon: 'shopping-bag', color: '#ec4899', budget: 300 },
  { id: 'entertainment', name: 'Entertainment', icon: 'film', color: '#8b5cf6', budget: 150 },
  { id: 'health', name: 'Health & Fitness', icon: 'heart-pulse', color: '#22c55e', budget: 100 },
  { id: 'utilities', name: 'Utilities', icon: 'zap', color: '#64748b', budget: 300 },
  { id: 'other', name: 'Other', icon: 'more-horizontal', color: '#9ca3af', budget: 100 },
];

const defaultHabits: Habit[] = [
  {
    id: 'water',
    name: 'Drink Water',
    description: 'Stay hydrated throughout the day',
    frequency: 'daily',
    targetCount: 8,
    unit: 'glasses',
    color: '#3b82f6',
    icon: 'droplets',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'exercise',
    name: 'Exercise',
    description: 'Move your body for at least 30 minutes',
    frequency: 'daily',
    targetCount: 1,
    unit: 'sessions',
    color: '#22c55e',
    icon: 'activity',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'reading',
    name: 'Read',
    description: 'Read for 20 minutes',
    frequency: 'daily',
    targetCount: 1,
    unit: 'sessions',
    color: '#8b5cf6',
    icon: 'book-open',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'meditation',
    name: 'Meditate',
    description: 'Mindfulness meditation for 10 minutes',
    frequency: 'daily',
    targetCount: 1,
    unit: 'sessions',
    color: '#ec4899',
    icon: 'brain',
    createdAt: new Date().toISOString(),
  },
];

const defaultMeals: Meal[] = [
  {
    id: 'scrambled-eggs',
    name: 'Scrambled Eggs with Toast',
    description: 'Classic fluffy scrambled eggs with buttered toast',
    ingredients: [
      { ingredientId: 'eggs', name: 'Eggs', quantity: 3, unit: 'pieces' },
      { ingredientId: 'bread', name: 'Bread', quantity: 2, unit: 'slices' },
      { ingredientId: 'butter', name: 'Butter', quantity: 1, unit: 'tbsp' },
    ],
    instructions: [
      'Beat eggs with salt and pepper',
      'Melt butter in pan over medium heat',
      'Pour eggs and stir gently until set',
      'Toast bread and butter it',
      'Serve immediately',
    ],
    prepTime: 5,
    cookTime: 5,
    servings: 1,
    category: 'breakfast',
    tags: ['quick', 'protein', 'classic'],
    createdAt: new Date().toISOString(),
  },
  {
    id: 'pasta-tomato',
    name: 'Pasta with Tomato Sauce',
    description: 'Simple pasta with fresh tomato basil sauce',
    ingredients: [
      { ingredientId: 'pasta', name: 'Pasta', quantity: 100, unit: 'g' },
      { ingredientId: 'tomatoes', name: 'Tomatoes', quantity: 3, unit: 'pieces' },
      { ingredientId: 'onion', name: 'Onion', quantity: 1, unit: 'piece' },
      { ingredientId: 'garlic', name: 'Garlic', quantity: 2, unit: 'cloves' },
      { ingredientId: 'olive-oil', name: 'Olive Oil', quantity: 2, unit: 'tbsp' },
      { ingredientId: 'basil', name: 'Fresh Basil', quantity: 5, unit: 'leaves' },
    ],
    instructions: [
      'Dice onion and garlic, sauté in olive oil',
      'Add diced tomatoes and simmer for 15 minutes',
      'Blend or crush tomatoes, add basil',
      'Cook pasta according to package',
      'Combine pasta with sauce',
    ],
    prepTime: 10,
    cookTime: 20,
    servings: 2,
    category: 'dinner',
    tags: ['vegetarian', 'italian', 'comfort'],
    createdAt: new Date().toISOString(),
  },
  {
    id: 'veggie-stirfry',
    name: 'Vegetable Stir Fry',
    description: 'Quick stir fry with whatever vegetables you have',
    ingredients: [
      { ingredientId: 'mixed-veggies', name: 'Mixed Vegetables', quantity: 300, unit: 'g' },
      { ingredientId: 'soy-sauce', name: 'Soy Sauce', quantity: 2, unit: 'tbsp' },
      { ingredientId: 'garlic', name: 'Garlic', quantity: 2, unit: 'cloves' },
      { ingredientId: 'ginger', name: 'Ginger', quantity: 1, unit: 'tsp' },
      { ingredientId: 'sesame-oil', name: 'Sesame Oil', quantity: 1, unit: 'tbsp' },
    ],
    instructions: [
      'Heat oil in wok or large pan',
      'Add garlic and ginger, stir for 30 seconds',
      'Add vegetables, stir fry 5-7 minutes',
      'Add soy sauce and sesame oil',
      'Serve hot with rice if available',
    ],
    prepTime: 10,
    cookTime: 10,
    servings: 2,
    category: 'dinner',
    tags: ['quick', 'healthy', 'flexible'],
    createdAt: new Date().toISOString(),
  },
];

const defaultIngredients: Ingredient[] = [
  { id: 'eggs', name: 'Eggs', quantity: 12, unit: 'pieces', category: 'proteins', expiryDate: format(addDays(new Date(), 14), 'yyyy-MM-dd'), addedAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
  { id: 'bread', name: 'Bread', quantity: 1, unit: 'loaf', category: 'grains', expiryDate: format(addDays(new Date(), 5), 'yyyy-MM-dd'), addedAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
  { id: 'butter', name: 'Butter', quantity: 250, unit: 'g', category: 'dairy', expiryDate: format(addDays(new Date(), 30), 'yyyy-MM-dd'), addedAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
  { id: 'pasta', name: 'Pasta', quantity: 500, unit: 'g', category: 'grains', expiryDate: format(addDays(new Date(), 365), 'yyyy-MM-dd'), addedAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
  { id: 'tomatoes', name: 'Tomatoes', quantity: 6, unit: 'pieces', category: 'vegetables', expiryDate: format(addDays(new Date(), 7), 'yyyy-MM-dd'), addedAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
  { id: 'onion', name: 'Onion', quantity: 3, unit: 'pieces', category: 'vegetables', expiryDate: format(addDays(new Date(), 30), 'yyyy-MM-dd'), addedAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
  { id: 'garlic', name: 'Garlic', quantity: 1, unit: 'head', category: 'vegetables', expiryDate: format(addDays(new Date(), 60), 'yyyy-MM-dd'), addedAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
  { id: 'olive-oil', name: 'Olive Oil', quantity: 500, unit: 'ml', category: 'other', expiryDate: format(addDays(new Date(), 365), 'yyyy-MM-dd'), addedAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
  { id: 'basil', name: 'Fresh Basil', quantity: 1, unit: 'bunch', category: 'vegetables', expiryDate: format(addDays(new Date(), 5), 'yyyy-MM-dd'), addedAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
  { id: 'mixed-veggies', name: 'Mixed Vegetables', quantity: 500, unit: 'g', category: 'vegetables', expiryDate: format(addDays(new Date(), 10), 'yyyy-MM-dd'), addedAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
  { id: 'soy-sauce', name: 'Soy Sauce', quantity: 150, unit: 'ml', category: 'spices', expiryDate: format(addDays(new Date(), 365), 'yyyy-MM-dd'), addedAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
  { id: 'ginger', name: 'Ginger', quantity: 100, unit: 'g', category: 'vegetables', expiryDate: format(addDays(new Date(), 21), 'yyyy-MM-dd'), addedAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
  { id: 'sesame-oil', name: 'Sesame Oil', quantity: 100, unit: 'ml', category: 'other', expiryDate: format(addDays(new Date(), 365), 'yyyy-MM-dd'), addedAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
];

const defaultUser: User = {
  id: uuidv4(),
  name: 'Department Head',
  createdAt: new Date().toISOString(),
  preferences: {
    theme: 'system',
    notifications: true,
    characterVoice: false,
    autoSave: true,
    demoMode: false,
  },
};

const defaultSettings: AppSettings = {
  aiProvider: 'demo',
  model: 'gpt-4o-mini',
  language: 'en',
  timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  weekStart: 0,
};

const initialData: AppData = {
  user: defaultUser,
  tasks: [],
  taskCategories: defaultTaskCategories,
  expenses: [],
  expenseCategories: defaultExpenseCategories,
  budgets: [],
  habits: defaultHabits,
  habitLogs: [],
  habitStreaks: defaultHabits.map(h => ({ habitId: h.id, currentStreak: 0, longestStreak: 0 })),
  waterIntake: [],
  exerciseLogs: [],
  ingredients: defaultIngredients,
  meals: defaultMeals,
  mealPlans: [],
  conversations: [],
  meetings: [],
  notifications: [],
  settings: defaultSettings,
};

// Helper functions
function generateId() {
  return uuidv4();
}

function todayISO() {
  return format(new Date(), 'yyyy-MM-dd');
}

function nowISO() {
  return new Date().toISOString();
}

// Compute dashboard data from current state
function computeDashboardData(state: AppData): DashboardData {
  const today = todayISO();
  const now = new Date();
  const monthStart = format(startOfMonth(now), 'yyyy-MM-dd');
  const monthEnd = format(endOfMonth(now), 'yyyy-MM-dd');

  // Tasks
  const pendingTasks = state.tasks.filter(t => !t.completed);
  const completedTasks = state.tasks.filter(t => t.completed);
  const overdueTasks = pendingTasks.filter(t => t.dueDate && new Date(t.dueDate) < new Date(t.dueDate.split('T')[0] + 'T23:59:59') && !t.completed);
  const todayDueTasks = pendingTasks.filter(t => t.dueDate && isSameDay(parseISO(t.dueDate), new Date()));

  // Finance
  const todayExpenses = state.expenses.filter(e => e.date === today);
  const monthExpenses = state.expenses.filter(e => e.date >= monthStart && e.date <= monthEnd);
  const todaySpent = todayExpenses.reduce((sum, e) => sum + e.amount, 0);
  const monthSpent = monthExpenses.reduce((sum, e) => sum + e.amount, 0);

  const currentBudget = state.budgets.find(b => b.month === format(now, 'yyyy-MM'));
  const totalBudget = currentBudget?.totalBudget || 2000;
  const budgetRemaining = totalBudget - monthSpent;
  const budgetPercentage = totalBudget > 0 ? (monthSpent / totalBudget) * 100 : 0;

  // Health
  const todayHabitLogs = state.habitLogs.filter(l => l.date === today);
  const habitsCompleted = todayHabitLogs.filter(l => l.completed).length;
  const habitsTotal = state.habits.filter(h => !h.archived).length;

  const todayWater = state.waterIntake.find(w => w.date === today);
  const waterIntake = todayWater?.glasses || 0;
  const waterTarget = todayWater?.target || 8;

  const todayExercise = state.exerciseLogs.find(e => e.date === today);
  const exerciseToday = !!todayExercise;

  // Food
  const expiringSoon = state.ingredients.filter(i => {
    if (!i.expiryDate || i.used) return false;
    const daysUntilExpiry = Math.ceil((new Date(i.expiryDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
    return daysUntilExpiry <= 3 && daysUntilExpiry >= 0;
  }).length;

  const mealPlanToday = state.mealPlans.find(m => m.date === today) || null;

  // Simple meal suggestions based on available ingredients
  const availableIngredients = state.ingredients.filter(i => !i.used && i.quantity > 0);
  const suggestedMeals = state.meals.filter(meal => {
    return meal.ingredients.every(mi => {
      const ing = availableIngredients.find(ai => ai.id === mi.ingredientId || ai.name.toLowerCase() === mi.name.toLowerCase());
      return ing && ing.quantity >= mi.quantity;
    });
  }).slice(0, 3);

  // Notifications (unread)
  const notifications = state.notifications.filter(n => !n.read).slice(0, 5);

  // Character messages (recent)
  const characterMessages: CharacterMessage[] = [
    { id: '1', characterId: 'boss-bot', message: 'Welcome back. Your life management team has reviewed your activities.', type: 'greeting', timestamp: nowISO() },
  ];

  return {
    date: today,
    tasks: {
      pending: pendingTasks.length,
      completed: completedTasks.length,
      overdue: overdueTasks.length,
      todayDue: todayDueTasks,
    },
    finance: {
      todaySpent,
      monthSpent,
      budgetRemaining,
      budgetPercentage,
    },
    health: {
      habitsCompleted,
      habitsTotal,
      waterIntake,
      waterTarget,
      exerciseToday,
    },
    food: {
      ingredientsExpiring: expiringSoon,
      mealPlanToday,
      suggestedMeals,
    },
    notifications,
    characterMessages,
  };
}

interface AppStore extends AppData {
  // Actions
  setUser: (user: Partial<User>) => void;

  // Tasks
  addTask: (task: Omit<Task, 'id' | 'createdAt' | 'updatedAt'>) => void;
  updateTask: (id: string, updates: Partial<Task>) => void;
  deleteTask: (id: string) => void;
  toggleTaskComplete: (id: string) => void;
  addTaskCategory: (category: Omit<TaskCategory, 'id'>) => void;
  updateTaskCategory: (id: string, updates: Partial<TaskCategory>) => void;
  deleteTaskCategory: (id: string) => void;

  // Expenses
  addExpense: (expense: Omit<Expense, 'id' | 'createdAt' | 'updatedAt'>) => void;
  updateExpense: (id: string, updates: Partial<Expense>) => void;
  deleteExpense: (id: string) => void;
  addExpenseCategory: (category: Omit<ExpenseCategory, 'id'>) => void;
  updateExpenseCategory: (id: string, updates: Partial<ExpenseCategory>) => void;
  deleteExpenseCategory: (id: string) => void;
  setBudget: (budget: Omit<Budget, 'id' | 'createdAt' | 'updatedAt'>) => void;

  // Habits
  addHabit: (habit: Omit<Habit, 'id' | 'createdAt'>) => void;
  updateHabit: (id: string, updates: Partial<Habit>) => void;
  deleteHabit: (id: string) => void;
  logHabit: (habitId: string, date: string, count: number, notes?: string) => void;
  updateWaterIntake: (date: string, glasses: number) => void;
  addExerciseLog: (log: Omit<ExerciseLog, 'id'>) => void;

  // Food
  addIngredient: (ingredient: Omit<Ingredient, 'id' | 'addedAt' | 'updatedAt'>) => void;
  updateIngredient: (id: string, updates: Partial<Ingredient>) => void;
  deleteIngredient: (id: string) => void;
  useIngredient: (id: string, quantity: number) => void;
  addMeal: (meal: Omit<Meal, 'id' | 'createdAt'>) => void;
  updateMeal: (id: string, updates: Partial<Meal>) => void;
  deleteMeal: (id: string) => void;
  setMealPlan: (date: string, meals: Record<string, string | null>) => void;

  // AI & Conversations
  addConversation: (characterId: CharacterId) => string;
  addMessage: (conversationId: string, message: Omit<ChatMessage, 'id' | 'timestamp'>) => void;
  getConversation: (characterId: CharacterId) => Conversation | undefined;

  // Meetings
  addMeeting: (meeting: Omit<DepartmentMeeting, 'id' | 'createdAt'>) => void;

  // Notifications
  addNotification: (notification: Omit<Notification, 'id' | 'createdAt' | 'read'>) => void;
  markNotificationRead: (id: string) => void;
  clearNotifications: () => void;

  // Settings
  updateSettings: (settings: Partial<AppSettings>) => void;

  // Dashboard
  getDashboardData: () => DashboardData;

  // Demo data
  loadDemoData: () => void;
  clearAllData: () => void;
}

export const useAppStore = create<AppStore>()(
  persist(
    (set, get) => ({
      ...initialData,

      // User
      setUser: (userData) => set((state) => ({
        user: state.user ? { ...state.user, ...userData } : null,
      })),

      // Tasks
      addTask: (taskData) => set((state) => ({
        tasks: [...state.tasks, { ...taskData, id: generateId(), createdAt: nowISO(), updatedAt: nowISO() }],
      })),

      updateTask: (id, updates) => set((state) => ({
        tasks: state.tasks.map(t => t.id === id ? { ...t, ...updates, updatedAt: nowISO() } : t),
      })),

      deleteTask: (id) => set((state) => ({
        tasks: state.tasks.filter(t => t.id !== id),
      })),

      toggleTaskComplete: (id) => set((state) => ({
        tasks: state.tasks.map(t => {
          if (t.id === id) {
            const completed = !t.completed;
            return {
              ...t,
              completed,
              completedAt: completed ? nowISO() : undefined,
              updatedAt: nowISO(),
            };
          }
          return t;
        }),
      })),

      addTaskCategory: (cat) => set((state) => ({
        taskCategories: [...state.taskCategories, { ...cat, id: generateId() }],
      })),

      updateTaskCategory: (id, updates) => set((state) => ({
        taskCategories: state.taskCategories.map(c => c.id === id ? { ...c, ...updates } : c),
      })),

      deleteTaskCategory: (id) => set((state) => ({
        taskCategories: state.taskCategories.filter(c => c.id !== id),
      })),

      // Expenses
      addExpense: (expenseData) => set((state) => ({
        expenses: [...state.expenses, { ...expenseData, id: generateId(), createdAt: nowISO(), updatedAt: nowISO() }],
      })),

      updateExpense: (id, updates) => set((state) => ({
        expenses: state.expenses.map(e => e.id === id ? { ...e, ...updates, updatedAt: nowISO() } : e),
      })),

      deleteExpense: (id) => set((state) => ({
        expenses: state.expenses.filter(e => e.id !== id),
      })),

      addExpenseCategory: (cat) => set((state) => ({
        expenseCategories: [...state.expenseCategories, { ...cat, id: generateId() }],
      })),

      updateExpenseCategory: (id, updates) => set((state) => ({
        expenseCategories: state.expenseCategories.map(c => c.id === id ? { ...c, ...updates } : c),
      })),

      deleteExpenseCategory: (id) => set((state) => ({
        expenseCategories: state.expenseCategories.filter(c => c.id !== id),
      })),

      setBudget: (budgetData) => set((state) => {
        const month = budgetData.month;
        const existingIndex = state.budgets.findIndex(b => b.month === month);
        const budget = { ...budgetData, id: existingIndex >= 0 ? state.budgets[existingIndex].id : generateId(), createdAt: existingIndex >= 0 ? state.budgets[existingIndex].createdAt : nowISO(), updatedAt: nowISO() };
        if (existingIndex >= 0) {
          return { budgets: state.budgets.map((b, i) => i === existingIndex ? budget : b) };
        }
        return { budgets: [...state.budgets, budget] };
      }),

      // Habits
      addHabit: (habitData) => set((state) => ({
        habits: [...state.habits, { ...habitData, id: generateId(), createdAt: nowISO() }],
        habitStreaks: [...state.habitStreaks, { habitId: generateId(), currentStreak: 0, longestStreak: 0 }],
      })),

      updateHabit: (id, updates) => set((state) => ({
        habits: state.habits.map(h => h.id === id ? { ...h, ...updates } : h),
      })),

      deleteHabit: (id) => set((state) => ({
        habits: state.habits.filter(h => h.id !== id),
        habitStreaks: state.habitStreaks.filter(s => s.habitId !== id),
        habitLogs: state.habitLogs.filter(l => l.habitId !== id),
      })),

      logHabit: (habitId, date, count, notes) => set((state) => {
        const habit = state.habits.find(h => h.id === habitId);
        const completed = count >= (habit?.targetCount || 1);
        const existingLogIndex = state.habitLogs.findIndex(l => l.habitId === habitId && l.date === date);
        const log = { id: generateId(), habitId, date, count, completed, notes, createdAt: nowISO() };
        let newLogs = [...state.habitLogs];
        if (existingLogIndex >= 0) {
          newLogs[existingLogIndex] = log;
        } else {
          newLogs.push(log);
        }

        // Update streak
        const streakIndex = state.habitStreaks.findIndex(s => s.habitId === habitId);
        let newStreaks = [...state.habitStreaks];
        if (streakIndex >= 0) {
          const streak = newStreaks[streakIndex];
          if (completed) {
            const lastDate = streak.lastCompletedDate ? parseISO(streak.lastCompletedDate) : null;
            const yesterday = subDays(new Date(), 1);
            if (lastDate && isSameDay(lastDate, yesterday)) {
              newStreaks[streakIndex] = { ...streak, currentStreak: streak.currentStreak + 1, lastCompletedDate: date, longestStreak: Math.max(streak.longestStreak, streak.currentStreak + 1) };
            } else if (!lastDate || isSameDay(lastDate, new Date(date))) {
              // Same day or first time
              newStreaks[streakIndex] = { ...streak, currentStreak: streak.currentStreak || 1, lastCompletedDate: date, longestStreak: Math.max(streak.longestStreak, streak.currentStreak || 1) };
            } else {
              // Broken streak
              newStreaks[streakIndex] = { ...streak, currentStreak: 1, lastCompletedDate: date };
            }
          }
        }

        return { habitLogs: newLogs, habitStreaks: newStreaks };
      }),

      updateWaterIntake: (date, glasses) => set((state) => {
        const existingIndex = state.waterIntake.findIndex(w => w.date === date);
        const intake = { id: generateId(), date, glasses, target: 8 };
        if (existingIndex >= 0) {
          return { waterIntake: state.waterIntake.map((w, i) => i === existingIndex ? { ...w, glasses } : w) };
        }
        return { waterIntake: [...state.waterIntake, intake] };
      }),

      addExerciseLog: (logData) => set((state) => ({
        exerciseLogs: [...state.exerciseLogs, { ...logData, id: generateId() }],
      })),

      // Food
      addIngredient: (ingData) => set((state) => ({
        ingredients: [...state.ingredients, { ...ingData, id: generateId(), addedAt: nowISO(), updatedAt: nowISO() }],
      })),

      updateIngredient: (id, updates) => set((state) => ({
        ingredients: state.ingredients.map(i => i.id === id ? { ...i, ...updates, updatedAt: nowISO() } : i),
      })),

      deleteIngredient: (id) => set((state) => ({
        ingredients: state.ingredients.filter(i => i.id !== id),
      })),

      useIngredient: (id, quantity) => set((state) => ({
        ingredients: state.ingredients.map(i => {
          if (i.id === id) {
            const newQty = Math.max(0, i.quantity - quantity);
            return { ...i, quantity: newQty, used: newQty === 0, updatedAt: nowISO() };
          }
          return i;
        }),
      })),

      addMeal: (mealData) => set((state) => ({
        meals: [...state.meals, { ...mealData, id: generateId(), createdAt: nowISO() }],
      })),

      updateMeal: (id, updates) => set((state) => ({
        meals: state.meals.map(m => m.id === id ? { ...m, ...updates } : m),
      })),

      deleteMeal: (id) => set((state) => ({
        meals: state.meals.filter(m => m.id !== id),
      })),

      setMealPlan: (date, meals) => set((state) => {
        const existingIndex = state.mealPlans.findIndex(m => m.date === date);
        const plan = { id: generateId(), date, meals, createdAt: nowISO(), updatedAt: nowISO() };
        if (existingIndex >= 0) {
          return { mealPlans: state.mealPlans.map((m, i) => i === existingIndex ? { ...m, ...plan, createdAt: m.createdAt } : m) };
        }
        return { mealPlans: [...state.mealPlans, plan] };
      }),

      // Conversations
      addConversation: (characterId) => {
        const conversationId = generateId();
        const conversation: Conversation = {
          id: conversationId,
          characterId,
          messages: [],
          createdAt: nowISO(),
          updatedAt: nowISO(),
        };
        set((state) => ({ conversations: [...state.conversations, conversation] }));
        return conversationId;
      },

      addMessage: (conversationId, messageData) => set((state) => ({
        conversations: state.conversations.map(c => {
          if (c.id === conversationId) {
            return {
              ...c,
              messages: [...c.messages, { ...messageData, id: generateId(), timestamp: nowISO() }],
              updatedAt: nowISO(),
            };
          }
          return c;
        }),
      })),

      getConversation: (characterId) => {
        return get().conversations.find(c => c.characterId === characterId);
      },

      // Meetings
      addMeeting: (meetingData) => set((state) => ({
        meetings: [...state.meetings, { ...meetingData, id: generateId(), createdAt: nowISO() }],
      })),

      // Notifications
      addNotification: (notifData) => set((state) => ({
        notifications: [{ ...notifData, id: generateId(), read: false, createdAt: nowISO() }, ...state.notifications].slice(0, 50),
      })),

      markNotificationRead: (id) => set((state) => ({
        notifications: state.notifications.map(n => n.id === id ? { ...n, read: true } : n),
      })),

      clearNotifications: () => set({ notifications: [] }),

      // Settings
      updateSettings: (settings) => set((state) => ({
        settings: { ...state.settings, ...settings },
        user: state.user ? { ...state.user, preferences: { ...state.user.preferences, ...settings } } : null,
      })),

      // Dashboard
      getDashboardData: () => computeDashboardData(get()),

      // Demo data
      loadDemoData: () => set((state) => {
        const demoTasks: Task[] = [
          { id: generateId(), title: 'Finish project proposal', description: 'Complete the Q4 project proposal for the client', completed: false, priority: 'high', category: 'work', dueDate: format(addDays(new Date(), 1), 'yyyy-MM-dd'), createdAt: nowISO(), updatedAt: nowISO() },
          { id: generateId(), title: 'Call dentist', description: 'Schedule annual checkup', completed: false, priority: 'medium', category: 'personal', dueDate: format(addDays(new Date(), 2), 'yyyy-MM-dd'), createdAt: nowISO(), updatedAt: nowISO() },
          { id: generateId(), title: 'Buy groceries', description: 'Weekly grocery shopping', completed: true, priority: 'low', category: 'home', dueDate: format(subDays(new Date(), 1), 'yyyy-MM-dd'), createdAt: nowISO(), updatedAt: nowISO(), completedAt: nowISO() },
          { id: generateId(), title: 'Learn React Three Fiber', description: 'Complete the tutorial series', completed: false, priority: 'medium', category: 'learning', dueDate: format(addDays(new Date(), 7), 'yyyy-MM-dd'), createdAt: nowISO(), updatedAt: nowISO() },
          { id: generateId(), title: 'Morning workout', description: '30 min cardio session', completed: true, priority: 'high', category: 'health', dueDate: todayISO(), createdAt: nowISO(), updatedAt: nowISO(), completedAt: nowISO() },
        ];

        const demoExpenses: Expense[] = [
          { id: generateId(), title: 'Lunch', amount: 25.50, category: 'food', date: todayISO(), createdAt: nowISO(), updatedAt: nowISO() },
          { id: generateId(), title: 'Uber to work', amount: 18.00, category: 'transport', date: todayISO(), createdAt: nowISO(), updatedAt: nowISO() },
          { id: generateId(), title: 'Groceries', amount: 85.30, category: 'food', date: format(subDays(new Date(), 1), 'yyyy-MM-dd'), createdAt: nowISO(), updatedAt: nowISO() },
          { id: generateId(), title: 'Netflix', amount: 15.99, category: 'entertainment', date: format(subDays(new Date(), 5), 'yyyy-MM-dd'), createdAt: nowISO(), updatedAt: nowISO() },
          { id: generateId(), title: 'Gym membership', amount: 50.00, category: 'health', date: format(subDays(new Date(), 10), 'yyyy-MM-dd'), createdAt: nowISO(), updatedAt: nowISO() },
        ];

        const demoBudget: Budget = {
          id: generateId(),
          month: format(new Date(), 'yyyy-MM'),
          totalBudget: 2000,
          categories: { food: 500, transport: 200, shopping: 300, entertainment: 150, health: 100, utilities: 300, other: 100 },
          createdAt: nowISO(),
          updatedAt: nowISO(),
        };

        const demoHabitLogs: HabitLog[] = [
          { id: generateId(), habitId: 'water', date: format(subDays(new Date(), 2), 'yyyy-MM-dd'), count: 8, completed: true },
          { id: generateId(), habitId: 'exercise', date: format(subDays(new Date(), 2), 'yyyy-MM-dd'), count: 1, completed: true },
          { id: generateId(), habitId: 'reading', date: format(subDays(new Date(), 2), 'yyyy-MM-dd'), count: 1, completed: true },
          { id: generateId(), habitId: 'water', date: format(subDays(new Date(), 1), 'yyyy-MM-dd'), count: 6, completed: false },
          { id: generateId(), habitId: 'exercise', date: format(subDays(new Date(), 1), 'yyyy-MM-dd'), count: 1, completed: true },
          { id: generateId(), habitId: 'meditation', date: format(subDays(new Date(), 1), 'yyyy-MM-dd'), count: 1, completed: true },
          { id: generateId(), habitId: 'water', date: todayISO(), count: 4, completed: false },
          { id: generateId(), habitId: 'exercise', date: todayISO(), count: 1, completed: true },
        ];

        const demoStreaks: HabitStreak[] = [
          { habitId: 'water', currentStreak: 1, longestStreak: 5, lastCompletedDate: format(subDays(new Date(), 2), 'yyyy-MM-dd') },
          { habitId: 'exercise', currentStreak: 3, longestStreak: 10, lastCompletedDate: todayISO() },
          { habitId: 'reading', currentStreak: 1, longestStreak: 7, lastCompletedDate: format(subDays(new Date(), 2), 'yyyy-MM-dd') },
          { habitId: 'meditation', currentStreak: 2, longestStreak: 14, lastCompletedDate: format(subDays(new Date(), 1), 'yyyy-MM-dd') },
        ];

        const demoWater: WaterIntake[] = [
          { id: generateId(), date: format(subDays(new Date(), 2), 'yyyy-MM-dd'), glasses: 8, target: 8 },
          { id: generateId(), date: format(subDays(new Date(), 1), 'yyyy-MM-dd'), glasses: 6, target: 8 },
          { id: generateId(), date: todayISO(), glasses: 4, target: 8 },
        ];

        const demoExercise: ExerciseLog[] = [
          { id: generateId(), date: format(subDays(new Date(), 2), 'yyyy-MM-dd'), type: 'Running', duration: 30, calories: 300 },
          { id: generateId(), date: format(subDays(new Date(), 1), 'yyyy-MM-dd'), type: 'Cycling', duration: 45, calories: 400 },
          { id: generateId(), date: todayISO(), type: 'Strength Training', duration: 40, calories: 350 },
        ];

        return {
          ...state,
          tasks: demoTasks,
          expenses: demoExpenses,
          budgets: [demoBudget],
          habitLogs: demoHabitLogs,
          habitStreaks: demoStreaks,
          waterIntake: demoWater,
          exerciseLogs: demoExercise,
        };
      }),

      clearAllData: () => set(initialData),
    }),
    {
      name: 'life-department-data',
      storage: createJSONStorage(() => localStorage),
      version: 1,
      partialize: (state) => ({
        user: state.user,
        tasks: state.tasks,
        taskCategories: state.taskCategories,
        expenses: state.expenses,
        expenseCategories: state.expenseCategories,
        budgets: state.budgets,
        habits: state.habits,
        habitLogs: state.habitLogs,
        habitStreaks: state.habitStreaks,
        waterIntake: state.waterIntake,
        exerciseLogs: state.exerciseLogs,
        ingredients: state.ingredients,
        meals: state.meals,
        mealPlans: state.mealPlans,
        conversations: state.conversations,
        meetings: state.meetings,
        notifications: state.notifications,
        settings: state.settings,
      }),
    }
  )
);

// Selectors for common computed data
export const useTasks = () => useAppStore((state) => state.tasks);
export const useExpenses = () => useAppStore((state) => state.expenses);
export const useHabits = () => useAppStore((state) => state.habits);
export const useIngredients = () => useAppStore((state) => state.ingredients);
export const useDashboardData = () => useAppStore((state) => state.getDashboardData());
export const useCharacters = () => useAppStore((state) => state.user); // placeholder for character data