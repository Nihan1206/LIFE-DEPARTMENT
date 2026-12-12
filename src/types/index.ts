// Core Types for LIFE DEPARTMENT

export type Department = 'productivity' | 'finance' | 'health' | 'food';
export type Priority = 'low' | 'medium' | 'high' | 'urgent';
export type TaskStatus = 'pending' | 'completed' | 'overdue';
export type CharacterId = 'boss-bot' | 'sloth' | 'penny' | 'brocc' | 'chef-chaos';

export interface User {
  id: string;
  name: string;
  email?: string;
  createdAt: string;
  preferences: UserPreferences;
}

export interface UserPreferences {
  theme: 'light' | 'dark' | 'system';
  notifications: boolean;
  characterVoice: boolean;
  autoSave: boolean;
  demoMode: boolean;
}

// Task Types
export interface Task {
  id: string;
  title: string;
  description?: string;
  completed: boolean;
  priority: Priority;
  category: string;
  dueDate?: string;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
  estimatedMinutes?: number;
  actualMinutes?: number;
}

export interface TaskCategory {
  id: string;
  name: string;
  color: string;
  icon: string;
}

// Finance Types
export interface Expense {
  id: string;
  title: string;
  amount: number;
  category: ExpenseCategory;
  date: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ExpenseCategory {
  id: string;
  name: string;
  icon: string;
  color: string;
  budget?: number;
}

export interface Budget {
  id: string;
  month: string; // YYYY-MM
  totalBudget: number;
  categories: Record<string, number>;
  createdAt: string;
  updatedAt: string;
}

export interface SpendingSummary {
  total: number;
  byCategory: Record<string, number>;
  remainingBudget: number;
  percentageUsed: number;
}

// Health Types
export interface Habit {
  id: string;
  name: string;
  description?: string;
  frequency: 'daily' | 'weekly' | 'custom';
  customDays?: number[];
  targetCount: number;
  unit: string; // e.g., 'glasses', 'minutes', 'times'
  color: string;
  icon: string;
  createdAt: string;
  archived?: boolean;
}

export interface HabitLog {
  id: string;
  habitId: string;
  date: string; // YYYY-MM-DD
  count: number;
  completed: boolean;
  notes?: string;
}

export interface HabitStreak {
  habitId: string;
  currentStreak: number;
  longestStreak: number;
  lastCompletedDate?: string;
}

export interface WaterIntake {
  id: string;
  date: string;
  glasses: number;
  target: number;
}

export interface ExerciseLog {
  id: string;
  date: string;
  type: string;
  duration: number; // minutes
  calories?: number;
  notes?: string;
}

// Food Types
export interface Ingredient {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  category: IngredientCategory;
  expiryDate?: string;
  addedAt: string;
  updatedAt: string;
  used?: boolean;
}

export type IngredientCategory = 'vegetables' | 'fruits' | 'proteins' | 'dairy' | 'grains' | 'spices' | 'other';

export interface Meal {
  id: string;
  name: string;
  description?: string;
  ingredients: MealIngredient[];
  instructions?: string[];
  prepTime: number; // minutes
  cookTime: number; // minutes
  servings: number;
  category: MealCategory;
  tags: string[];
  createdAt: string;
}

export interface MealIngredient {
  ingredientId: string;
  name: string;
  quantity: number;
  unit: string;
}

export type MealCategory = 'breakfast' | 'lunch' | 'dinner' | 'snack' | 'dessert';

export interface MealPlan {
  id: string;
  date: string; // YYYY-MM-DD
  meals: Record<MealCategory, string | null>; // meal IDs
  createdAt: string;
  updatedAt: string;
}

// AI & Character Types
export interface Character {
  id: CharacterId;
  name: string;
  role: string;
  department: Department | 'coordinator';
  personality: string;
  systemPrompt: string;
  avatar: string;
  color: string;
  catchphrases: string[];
}

export interface ChatMessage {
  id: string;
  characterId: CharacterId;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  context?: MessageContext;
}

export interface MessageContext {
  tasks?: Task[];
  expenses?: Expense[];
  habits?: Habit[];
  ingredients?: Ingredient[];
  summary?: string;
}

export interface Conversation {
  id: string;
  characterId: CharacterId;
  messages: ChatMessage[];
  createdAt: string;
  updatedAt: string;
}

// Department Meeting Types
export interface MeetingParticipant {
  characterId: CharacterId;
  message: string;
  reaction?: 'agree' | 'disagree' | 'concerned' | 'amused' | 'sarcastic';
}

export interface MeetingActionItem {
  id: string;
  type: 'task' | 'finance' | 'health' | 'food';
  priority: Priority;
  title: string;
  description: string;
  assignedTo: CharacterId;
  dueDate?: string;
}

export interface DepartmentMeeting {
  id: string;
  triggeredBy: 'user' | 'scheduled' | 'boss-bot';
  participants: MeetingParticipant[];
  actionPlan: MeetingActionItem[];
  summary: string;
  createdAt: string;
}

// Dashboard Types
export interface DashboardData {
  date: string;
  tasks: {
    pending: number;
    completed: number;
    overdue: number;
    todayDue: Task[];
  };
  finance: {
    todaySpent: number;
    monthSpent: number;
    budgetRemaining: number;
    budgetPercentage: number;
  };
  health: {
    habitsCompleted: number;
    habitsTotal: number;
    waterIntake: number;
    waterTarget: number;
    exerciseToday: boolean;
  };
  food: {
    ingredientsExpiring: number;
    mealPlanToday: MealPlan | null;
    suggestedMeals: Meal[];
  };
  notifications: Notification[];
  characterMessages: CharacterMessage[];
}

export interface Notification {
  id: string;
  type: 'info' | 'warning' | 'success' | 'meeting';
  title: string;
  message: string;
  characterId?: CharacterId;
  read: boolean;
  createdAt: string;
  actionUrl?: string;
}

export interface CharacterMessage {
  id: string;
  characterId: CharacterId;
  message: string;
  type: 'greeting' | 'reminder' | 'celebration' | 'warning' | 'suggestion';
  timestamp: string;
}

// Storage Types
export interface AppData {
  user: User | null;
  tasks: Task[];
  taskCategories: TaskCategory[];
  expenses: Expense[];
  expenseCategories: ExpenseCategory[];
  budgets: Budget[];
  habits: Habit[];
  habitLogs: HabitLog[];
  habitStreaks: HabitStreak[];
  waterIntake: WaterIntake[];
  exerciseLogs: ExerciseLog[];
  ingredients: Ingredient[];
  meals: Meal[];
  mealPlans: MealPlan[];
  conversations: Conversation[];
  meetings: DepartmentMeeting[];
  notifications: Notification[];
  settings: AppSettings;
}

export interface AppSettings {
  apiKey?: string;
  aiProvider: 'openai' | 'anthropic' | 'demo';
  model: string;
  language: string;
  timezone: string;
  weekStart: 0 | 1; // 0 = Sunday, 1 = Monday
}

// API Types
export interface AIRequest {
  characterId: CharacterId;
  userMessage: string;
  context: MessageContext;
  conversationHistory: ChatMessage[];
}

export interface AIResponse {
  content: string;
  characterId: CharacterId;
  suggestions?: string[];
  actionItems?: MeetingActionItem[];
}

export interface MeetingRequest {
  userData: DashboardData;
  triggerReason: string;
}