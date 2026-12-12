'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus, Search, Filter, Calendar, Wallet, Trash2, Edit,
  ChevronDown, X, Download, PieChart, DollarSign,
  AlertCircle, TrendingUp, Minus
} from 'lucide-react';
import { format, parseISO, startOfMonth, endOfMonth, subMonths, addMonths, isWithinInterval } from 'date-fns';
import { useAppStore } from '../store/useAppStore';
import { CHARACTERS } from '../data/characters';
import { Expense, ExpenseCategory, Budget } from '../types';
import { useToast } from '../components/ui/Toast';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart as RechartsPieChart, Pie, Cell, Legend
} from 'recharts';

const EXPENSE_CATEGORY_ICONS: Record<string, string> = {
  food: '🍽️',
  transport: '🚗',
  shopping: '🛍️',
  entertainment: '🎮',
  health: '🏥',
  utilities: '⚡',
  other: '📦',
};

export const FinancePage: React.FC = () => {
  const {
    expenses,
    expenseCategories,
    budgets,
    addExpense,
    updateExpense,
    deleteExpense,
    addExpenseCategory,
    updateExpenseCategory,
    deleteExpenseCategory,
    setBudget,
  } = useAppStore();
  const { addToast } = useToast();

  const [selectedMonth, setSelectedMonth] = useState(format(new Date(), 'yyyy-MM'));
  const [filter, setFilter] = useState<'all' | 'category' | 'date'>('all');
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [showBudgetForm, setShowBudgetForm] = useState(false);
  const [showCategoryManager, setShowCategoryManager] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);

  const [formData, setFormData] = useState({
    title: '',
    amount: '',
    category: expenseCategories[0]?.id || 'food',
    date: format(new Date(), 'yyyy-MM-dd'),
    notes: '',
  });

  const [budgetData, setBudgetData] = useState({
    totalBudget: budgets.find(b => b.month === selectedMonth)?.totalBudget?.toString() || '2000',
    categories: expenseCategories.reduce((acc, cat) => ({
      ...acc,
      [cat.id]: cat.budget?.toString() || '0',
    }), {} as Record<string, string>),
  });

  // Current month data
  const monthStart = startOfMonth(parseISO(selectedMonth + '-01'));
  const monthEnd = endOfMonth(parseISO(selectedMonth + '-01'));

  const monthExpenses = expenses.filter(e =>
    isWithinInterval(parseISO(e.date), { start: monthStart, end: monthEnd })
  );

  const currentBudget = budgets.find(b => b.month === selectedMonth);
  const totalBudget = currentBudget?.totalBudget || parseFloat(budgetData.totalBudget) || 2000;
  const totalSpent = monthExpenses.reduce((sum, e) => sum + e.amount, 0);
  const remaining = totalBudget - totalSpent;
  const percentageUsed = totalBudget > 0 ? (totalSpent / totalBudget) * 100 : 0;

  // Category spending
  const categorySpending = expenseCategories.map(cat => {
    const spent = monthExpenses
      .filter(e => e.category === cat.id)
      .reduce((sum, e) => sum + e.amount, 0);
    const budget = cat.budget || parseFloat(budgetData.categories[cat.id] || '0') || 0;
    return {
      ...cat,
      spent,
      budget,
      percentage: budget > 0 ? (spent / budget) * 100 : 0,
    };
  });

  // Daily spending for chart
  const dailySpending = Array.from({ length: new Date(selectedMonth + '-01').getDate() }, (_, i) => {
    const day = format(new Date(selectedMonth + '-' + String(i + 1).padStart(2, '0')), 'yyyy-MM-dd');
    const dayExpenses = monthExpenses.filter(e => e.date === day);
    return {
      day: i + 1,
      total: dayExpenses.reduce((sum, e) => sum + e.amount, 0),
    };
  });

  const filteredExpenses = monthExpenses.filter(expense => {
    if (search && !expense.title.toLowerCase().includes(search.toLowerCase()) &&
        !expense.notes?.toLowerCase().includes(search.toLowerCase())) {
      return false;
    }
    return true;
  }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim() || !formData.amount) return;

    if (editingExpense) {
      updateExpense(editingExpense.id, {
        ...formData,
        amount: parseFloat(formData.amount),
      });
      addToast('success', 'Expense updated');
    } else {
      addExpense({
        ...formData,
        amount: parseFloat(formData.amount),
      });
      addToast('success', `Expense logged! ${CHARACTERS.penny.catchphrases[Math.floor(Math.random() * CHARACTERS.penny.catchphrases.length)]}`);
    }
    resetForm();
  };

  const resetForm = () => {
    setFormData({
      title: '',
      amount: '',
      category: expenseCategories[0]?.id || 'food',
      date: format(new Date(), 'yyyy-MM-dd'),
      notes: '',
    });
    setEditingExpense(null);
    setShowForm(false);
  };

  const handleEdit = (expense: Expense) => {
    setEditingExpense(expense);
    setFormData({
      title: expense.title,
      amount: expense.amount.toString(),
      category: expense.category,
      date: expense.date,
      notes: expense.notes || '',
    });
    setShowForm(true);
  };

  const handleDelete = (id: string) => {
    if (confirm('Delete this expense?')) {
      deleteExpense(id);
      addToast('success', 'Expense deleted');
    }
  };

  const handleBudgetSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setBudget({
      month: selectedMonth,
      totalBudget: parseFloat(budgetData.totalBudget),
      categories: Object.fromEntries(
        Object.entries(budgetData.categories).map(([k, v]) => [k, parseFloat(v) || 0])
      ),
    });
    addToast('success', 'Budget updated');
    setShowBudgetForm(false);
  };

  const prevMonth = () => setSelectedMonth(format(subMonths(parseISO(selectedMonth + '-01'), 1), 'yyyy-MM'));
  const nextMonth = () => setSelectedMonth(format(addMonths(parseISO(selectedMonth + '-01'), 1), 'yyyy-MM'));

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
            <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)' }}>
              <span className="text-2xl" role="img">{CHARACTERS.penny.avatar}</span>
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Finance Department</h1>
              <p className="text-gray-600">Managed by {CHARACTERS.penny.name} — {CHARACTERS.penny.role}</p>
            </div>
          </div>
          <p className="text-gray-500 italic">"{CHARACTERS.penny.catchphrases[0]}"</p>
        </div>
        <div className="flex gap-3">
          <button onClick={() => setShowBudgetForm(true)} className="btn-secondary">
            <DollarSign size={18} />
            <span>Set Budget</span>
          </button>
          <button onClick={() => setShowForm(true)} className="btn-primary">
            <Plus size={18} />
            <span>Add Expense</span>
          </button>
        </div>
      </motion.div>

      {/* Month Selector & Budget Overview */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="card p-6"
      >
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          {/* Month Navigation */}
          <div className="flex items-center gap-4">
            <button onClick={prevMonth} className="p-2 rounded-lg hover:bg-gray-100 transition-colors">
              <ChevronDown size={20} className="text-gray-600" />
            </button>
            <span className="text-lg font-bold text-gray-900 min-w-[150px] text-center">
              {format(parseISO(selectedMonth + '-01'), 'MMMM yyyy')}
            </span>
            <button onClick={nextMonth} className="p-2 rounded-lg hover:bg-gray-100 transition-colors">
              <ChevronDown size={20} className="text-gray-600 rotate-180" />
            </button>
          </div>

          {/* Budget Summary */}
          <div className="flex flex-wrap items-center gap-6">
            <BudgetCard label="Budget" value={totalBudget} color="#64748b" />
            <BudgetCard label="Spent" value={totalSpent} color="#ef4444" />
            <BudgetCard
              label="Remaining"
              value={remaining}
              color={remaining >= 0 ? '#22c55e' : '#ef4444'}
              highlight
            />
          </div>

          {/* Progress Bar */}
          <div className="flex-1 max-w-md">
            <div className="flex items-center justify-between text-sm mb-2">
              <span className="text-gray-500">Monthly Progress</span>
              <span className="font-bold" style={{ color: percentageUsed > 80 ? '#ef4444' : '#22c55e' }}>
                {Math.round(percentageUsed)}%
              </span>
            </div>
            <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${Math.min(100, percentageUsed)}%` }}
                transition={{ duration: 0.8 }}
                className="h-full rounded-full"
                style={{
                  backgroundColor: percentageUsed > 100 ? '#ef4444' : percentageUsed > 80 ? '#f97316' : '#22c55e',
                }}
              />
            </div>
          </div>
        </div>
      </motion.div>

      {/* Charts Row */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="grid lg:grid-cols-2 gap-6"
      >
        {/* Daily Spending Chart */}
        <div className="card p-6">
          <h3 className="font-bold text-gray-900 mb-4">Daily Spending</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailySpending.filter(d => d.total > 0)}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="day" tick={{ fill: '#64748b', fontSize: 10 }} />
                <YAxis tick={{ fill: '#64748b', fontSize: 10 }} />
                <Tooltip
                  formatter={(value: number) => [`$${value.toFixed(2)}`, 'Spent']}
                  contentStyle={{ backgroundColor: 'white', border: '1px solid #e2e8f0', borderRadius: '8px' }}
                />
                <Bar
                  dataKey="total"
                  radius={[4, 4, 0, 0]}
                  fill="#8b5cf6"
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Category Pie Chart */}
        <div className="card p-6">
          <h3 className="font-bold text-gray-900 mb-4">Spending by Category</h3>
          <div className="h-64 flex flex-col">
            <ResponsiveContainer width="100%" height="100%">
              <RechartsPieChart>
                <Pie
                  data={categorySpending.filter(c => c.spent > 0)}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  dataKey="spent"
                  nameKey="name"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  labelLine={false}
                >
                  {categorySpending.filter(c => c.spent > 0).map((cat, i) => (
                    <Cell key={cat.id} fill={cat.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: number) => [`$${value.toFixed(2)}`, 'Spent']}
                  contentStyle={{ backgroundColor: 'white', border: '1px solid #e2e8f0', borderRadius: '8px' }}
                />
              </RechartsPieChart>
            </ResponsiveContainer>
            <Legend
              className="mt-4 flex flex-wrap justify-center gap-4"
              formatter={(name) => {
                const cat = categorySpending.find(c => c.name === name);
                return cat ? `${cat.name} ($${cat.spent.toFixed(2)})` : name;
              }}
            />
          </div>
        </div>
      </motion.div>

      {/* Category Budget Bars */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="card p-6"
      >
        <h3 className="font-bold text-gray-900 mb-4">Category Budgets</h3>
        <div className="space-y-4">
          {categorySpending.map(cat => (
            <CategoryBudgetBar key={cat.id} category={cat} />
          ))}
        </div>
      </motion.div>

      {/* Expense List */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
      >
        <div className="card p-4 flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-gray-900">Expenses</h2>
            <span className="px-2 py-0.5 rounded text-sm bg-gray-100 text-gray-600">{filteredExpenses.length}</span>
          </div>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input
                type="text"
                placeholder="Search expenses..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="input pl-10"
              />
            </div>
            <button onClick={() => setShowCategoryManager(true)} className="btn-secondary text-sm">
              <Filter size={18} />
              <span className="hidden sm:inline">Categories</span>
            </button>
          </div>
        </div>

        {filteredExpenses.length === 0 ? (
          <EmptyState
            icon={Wallet}
            title="No expenses this month"
            description="Start tracking your spending to see insights"
            actionLabel="Add Expense"
            onAction={() => setShowForm(true)}
          />
        ) : (
          <div className="space-y-2">
            {filteredExpenses.map((expense, index) => (
              <ExpenseCard
                key={expense.id}
                expense={expense}
                category={expenseCategories.find(c => c.id === expense.category)}
                index={index}
                onEdit={() => handleEdit(expense)}
                onDelete={() => handleDelete(expense.id)}
              />
            ))}
          </div>
        )}
      </motion.div>

      {/* Modals */}
      <AnimatePresence>
        {showForm && (
          <ExpenseFormModal
            isOpen={showForm}
            onClose={resetForm}
            onSubmit={handleSubmit}
            formData={formData}
            setFormData={setFormData}
            categories={expenseCategories}
            editing={!!editingExpense}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showBudgetForm && (
          <BudgetFormModal
            isOpen={showBudgetForm}
            onClose={() => setShowBudgetForm(false)}
            onSubmit={handleBudgetSubmit}
            budgetData={budgetData}
            setBudgetData={setBudgetData}
            categories={expenseCategories}
            currentBudget={currentBudget}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showCategoryManager && (
          <CategoryManagerModal
            isOpen={showCategoryManager}
            onClose={() => setShowCategoryManager(false)}
            categories={expenseCategories}
            onAdd={addExpenseCategory}
            onUpdate={updateExpenseCategory}
            onDelete={deleteExpenseCategory}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

// Components
interface BudgetCardProps {
  label: string;
  value: number;
  color: string;
  highlight?: boolean;
}

const BudgetCard: React.FC<BudgetCardProps> = ({ label, value, color, highlight }) => (
  <div className={`flex flex-col items-center p-4 rounded-xl ${highlight ? 'bg-gray-900 text-white' : 'bg-gray-50'}`}>
    <span className="text-sm font-medium" style={{ color: highlight ? 'rgba(255,255,255,0.7)' : '#64748b' }}>{label}</span>
    <span className="text-2xl font-bold mt-1" style={{ color }}>${Math.abs(value).toLocaleString()}</span>
  </div>
);

interface CategoryBudgetBarProps {
  category: any;
}

const CategoryBudgetBar: React.FC<CategoryBudgetBarProps> = ({ category }) => {
  const { name, color, spent, budget, percentage } = category;
  const isOver = percentage > 100;
  const isWarning = percentage > 80;

  return (
    <div className="p-4 rounded-xl bg-gray-50">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center text-lg" style={{ backgroundColor: `${color}20` }}>
            {EXPENSE_CATEGORY_ICONS[category.id] || '📦'}
          </div>
          <div>
            <p className="font-medium text-gray-900">{name}</p>
            <p className="text-sm text-gray-500">${spent.toFixed(2)} of ${budget.toFixed(2)}</p>
          </div>
        </div>
        <span className={`text-sm font-bold ${isOver ? 'text-red-600' : isWarning ? 'text-orange-600' : 'text-green-600'}`}>
          {Math.round(percentage)}%
        </span>
      </div>
      <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${Math.min(100, percentage)}%` }}
          transition={{ duration: 0.5 }}
          className="h-full rounded-full"
          style={{
            backgroundColor: isOver ? '#ef4444' : isWarning ? '#f97316' : '#22c55e',
          }}
        />
      </div>
    </div>
  );
};

interface EmptyStateProps {
  icon: React.ComponentType<{ size?: number; className?: string }>;
  title: string;
  description: string;
  actionLabel: string;
  onAction: () => void;
}

const EmptyState: React.FC<EmptyStateProps> = ({ icon: Icon, title, description, actionLabel, onAction }) => (
  <div className="card p-12 text-center">
    <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4" style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)' }}>
      <Icon size={32} className="text-green-600" />
    </div>
    <h3 className="text-lg font-bold text-gray-900 mb-1">{title}</h3>
    <p className="text-gray-500 mb-6">{description}</p>
    <button onClick={onAction} className="btn-primary">
      <Plus size={18} />
      <span>{actionLabel}</span>
    </button>
  </div>
);

interface ExpenseCardProps {
  expense: Expense;
  category: any;
  index: number;
  onEdit: () => void;
  onDelete: () => void;
}

const ExpenseCard: React.FC<ExpenseCardProps> = ({ expense, category, index, onEdit, onDelete }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.03 }}
      className="card p-4 hover:bg-gray-50 transition-colors"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center text-lg" style={{ backgroundColor: `${category?.color || '#64748b'}20` }}>
            {EXPENSE_CATEGORY_ICONS[expense.category] || '📦'}
          </div>
          <div className="min-w-0">
            <p className="font-medium text-gray-900 truncate">{expense.title}</p>
            <div className="flex items-center gap-2 text-sm text-gray-500 mt-0.5">
              <span className="px-2 py-0.5 rounded text-xs" style={{ backgroundColor: `${category?.color || '#64748b'}20`, color: category?.color || '#64748b' }}>
                {category?.name || expense.category}
              </span>
              <span>{format(parseISO(expense.date), 'MMM d, yyyy')}</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="font-bold text-gray-900">${expense.amount.toFixed(2)}</span>
          <div className="flex items-center gap-1">
            <button onClick={onEdit} className="p-2 rounded-lg hover:bg-gray-100 transition-colors text-gray-500">
              <Edit size={16} />
            </button>
            <button onClick={onDelete} className="p-2 rounded-lg hover:bg-red-50 transition-colors text-gray-500 hover:text-red-600">
              <Trash2 size={16} />
            </button>
          </div>
        </div>
      </div>
      {expense.notes && (
        <p className="text-sm text-gray-500 mt-3 pl-13">{expense.notes}</p>
      )}
    </motion.div>
  );
};

// Expense Form Modal
interface ExpenseFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  formData: any;
  setFormData: (data: any) => void;
  categories: any[];
  editing: boolean;
}

const ExpenseFormModal: React.FC<ExpenseFormModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  formData,
  setFormData,
  categories,
  editing,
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
            <h2 className="text-xl font-bold text-gray-900">{editing ? 'Edit Expense' : 'Add Expense'}</h2>
            <button type="button" onClick={onClose} className="p-2 rounded-lg hover:bg-gray-100 transition-colors">
              <X size={20} className="text-gray-500" />
            </button>
          </div>

          <div className="p-6 space-y-5">
            <div>
              <label className="label">Title *</label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="input"
                placeholder="What did you buy?"
                required
                autoFocus
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Amount *</label>
                <input
                  type="number"
                  step="0.01"
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                  className="input"
                  placeholder="25.00"
                  required
                  min="0"
                />
              </div>
              <div>
                <label className="label">Category *</label>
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

            <div>
              <label className="label">Date</label>
              <input
                type="date"
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                className="input"
                max={format(new Date(), 'yyyy-MM-dd')}
              />
            </div>

            <div>
              <label className="label">Notes</label>
              <textarea
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                className="input min-h-[80px] resize-y"
                placeholder="Optional notes..."
                rows={3}
              />
            </div>
          </div>

          <div className="p-6 border-t border-gray-100 flex justify-end gap-3 bg-gray-50 rounded-b-2xl">
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              {editing ? 'Save Changes' : 'Add Expense'}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
};

// Budget Form Modal
interface BudgetFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  budgetData: any;
  setBudgetData: (data: any) => void;
  categories: any[];
  currentBudget: any;
}

const BudgetFormModal: React.FC<BudgetFormModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  budgetData,
  setBudgetData,
  categories,
  currentBudget,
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
            <h2 className="text-xl font-bold text-gray-900">Set Monthly Budget</h2>
            <button type="button" onClick={onClose} className="p-2 rounded-lg hover:bg-gray-100 transition-colors">
              <X size={20} className="text-gray-500" />
            </button>
          </div>

          <div className="p-6 space-y-5">
            <div>
              <label className="label">Total Monthly Budget</label>
              <input
                type="number"
                step="1"
                value={budgetData.totalBudget}
                onChange={(e) => setBudgetData({ ...budgetData, totalBudget: e.target.value })}
                className="input"
                placeholder="2000"
                min="0"
              />
            </div>

            <div>
              <h3 className="font-medium text-gray-900 mb-3">Category Budgets</h3>
              <div className="space-y-3 max-h-60 overflow-y-auto">
                {categories.map(cat => (
                  <div key={cat.id} className="flex items-center gap-3 p-3 rounded-xl bg-gray-50">
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center text-lg flex-shrink-0" style={{ backgroundColor: `${cat.color}20` }}>
                      {EXPENSE_CATEGORY_ICONS[cat.id] || '📦'}
                    </div>
                    <span className="font-medium text-gray-900 flex-1">{cat.name}</span>
                    <input
                      type="number"
                      step="1"
                      value={budgetData.categories[cat.id] || ''}
                      onChange={(e) => setBudgetData({ ...budgetData, categories: { ...budgetData.categories, [cat.id]: e.target.value } })}
                      className="input w-24 text-center"
                      placeholder="0"
                      min="0"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="p-6 border-t border-gray-100 flex justify-end gap-3 bg-gray-50 rounded-b-2xl">
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Save Budget
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
};

// Category Manager Modal (reuse from ProductivityPage)
const CategoryManagerModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  categories: any[];
  onAdd: (cat: any) => void;
  onUpdate: (id: string, updates: any) => void;
  onDelete: (id: string) => void;
}> = ({ isOpen, onClose, categories, onAdd, onUpdate, onDelete }) => {
  if (!isOpen) return null;

  const [newCategory, setNewCategory] = useState({ name: '', color: '#22c55e', icon: 'utensils' });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editData, setEditData] = useState({ name: '', color: '', icon: '' });

  const handleAdd = () => {
    if (!newCategory.name.trim()) return;
    onAdd({ ...newCategory, budget: 0 });
    setNewCategory({ name: '', color: '#22c55e', icon: 'utensils' });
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
          <h2 className="text-xl font-bold text-gray-900">Expense Categories</h2>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-gray-100 transition-colors">
            <X size={20} className="text-gray-500" />
          </button>
        </div>

        <div className="p-6 space-y-6">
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
              <div className="grid grid-cols-2 gap-3">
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
                  <option value="utensils">🍽️ Food</option>
                  <option value="car">🚗 Transport</option>
                  <option value="shopping-bag">🛍️ Shopping</option>
                  <option value="film">🎮 Entertainment</option>
                  <option value="heart-pulse">🏥 Health</option>
                  <option value="zap">⚡ Utilities</option>
                </select>
              </div>
              <button onClick={handleAdd} className="btn-primary w-full" disabled={!newCategory.name.trim()}>
                <Plus size={18} /> Add Category
              </button>
            </div>
          </div>

          <div>
            <h3 className="font-medium text-gray-900 mb-3">Existing Categories</h3>
            <div className="space-y-2">
              {categories.map(cat => (
                <div key={cat.id} className="flex items-center justify-between p-3 rounded-xl border border-gray-100 hover:bg-gray-50 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: `${cat.color}20` }}>
                      {EXPENSE_CATEGORY_ICONS[cat.id] || '📦'}
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{cat.name}</p>
                      <p className="text-xs text-gray-500">Budget: ${cat.budget || 0}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="w-3 h-3 rounded" style={{ backgroundColor: cat.color }} />
                    <button onClick={() => { if (confirm(`Delete "${cat.name}"?`)) onDelete(cat.id); }} className="p-2 rounded-lg hover:bg-red-50 transition-colors text-gray-500 hover:text-red-600">
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};