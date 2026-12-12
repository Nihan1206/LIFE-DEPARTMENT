'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus, Search, Filter, Calendar, Utensils, Trash2, Edit,
  ChevronDown, X, Check, RotateCcw, Flame, Target, ShoppingCart,
  AlertCircle, Clock, Users, Heart, Package, Minus
} from 'lucide-react';
import { format, parseISO, addDays, isPast, isSameDay, startOfMonth, endOfMonth, subDays } from 'date-fns';
import { useAppStore } from '../store/useAppStore';
import { CHARACTERS } from '../data/characters';
import { Ingredient, Meal, MealPlan, MealCategory, IngredientCategory } from '../types';
import { useToast } from '../components/ui/Toast';
import { v4 as uuidv4 } from 'uuid';

const INGREDIENT_CATEGORIES: { id: IngredientCategory; label: string; icon: string; color: string }[] = [
  { id: 'vegetables', label: 'Vegetables', icon: '🥦', color: '#22c55e' },
  { id: 'fruits', label: 'Fruits', icon: '🍎', color: '#ec4899' },
  { id: 'proteins', label: 'Proteins', icon: '🥩', color: '#ef4444' },
  { id: 'dairy', label: 'Dairy', icon: '🥛', color: '#3b82f6' },
  { id: 'grains', label: 'Grains', icon: '🍞', color: '#f59e0b' },
  { id: 'spices', label: 'Spices & Condiments', icon: '🧂', color: '#8b5cf6' },
  { id: 'other', label: 'Other', icon: '📦', color: '#64748b' },
];

const MEAL_CATEGORIES: { id: MealCategory; label: string; icon: string }[] = [
  { id: 'breakfast', label: 'Breakfast', icon: '🌅' },
  { id: 'lunch', label: 'Lunch', icon: '☀️' },
  { id: 'dinner', label: 'Dinner', icon: '🌙' },
  { id: 'snack', label: 'Snack', icon: '🍪' },
  { id: 'dessert', label: 'Dessert', icon: '🍰' },
];

const UNITS = ['pieces', 'g', 'kg', 'ml', 'l', 'tbsp', 'tsp', 'cups', 'oz', 'lb', 'bunch', 'head', 'cloves', 'slices'];

export const FoodPage: React.FC = () => {
  const {
    ingredients,
    meals,
    mealPlans,
    addIngredient,
    updateIngredient,
    deleteIngredient,
    useIngredient,
    addMeal,
    updateMeal,
    deleteMeal,
    setMealPlan,
  } = useAppStore();
  const { addToast } = useToast();

  const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [activeTab, setActiveTab] = useState<'ingredients' | 'meals' | 'plan'>('ingredients');
  const [showIngredientForm, setShowIngredientForm] = useState(false);
  const [showMealForm, setShowMealForm] = useState(false);
  const [editingIngredient, setEditingIngredient] = useState<Ingredient | null>(null);
  const [editingMeal, setEditingMeal] = useState<Meal | null>(null);
  const [search, setSearch] = useState('');

  const [ingredientFormData, setIngredientFormData] = useState({
    name: '',
    quantity: '',
    unit: 'pieces',
    category: 'vegetables' as IngredientCategory,
    expiryDate: '',
  });

  const [mealFormData, setMealFormData] = useState({
    name: '',
    description: '',
    ingredients: [] as { ingredientId: string; name: string; quantity: number; unit: string }[],
    instructions: [''],
    prepTime: 10,
    cookTime: 15,
    servings: 2,
    category: 'dinner' as MealCategory,
    tags: '',
  });

  // Today's data
  const today = format(new Date(), 'yyyy-MM-dd');

  // Expiring ingredients
  const expiringIngredients = ingredients.filter(i => {
    if (!i.expiryDate || i.used) return false;
    const daysUntil = Math.ceil((new Date(i.expiryDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
    return daysUntil <= 7 && daysUntil >= 0;
  }).sort((a, b) => new Date(a.expiryDate!).getTime() - new Date(b.expiryDate!).getTime());

  // Available ingredients for meal suggestions
  const availableIngredients = ingredients.filter(i => !i.used && i.quantity > 0);

  // Meal suggestions based on available ingredients
  const suggestedMeals = meals.filter(meal => {
    return meal.ingredients.every(mi => {
      const ing = availableIngredients.find(ai => ai.id === mi.ingredientId || ai.name.toLowerCase() === mi.name.toLowerCase());
      return ing && ing.quantity >= mi.quantity;
    });
  });

  // Today's meal plan
  const todayMealPlan = mealPlans.find(m => m.date === selectedDate);

  // Filtered ingredients
  const filteredIngredients = ingredients.filter(ing => {
    if (search && !ing.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  }).sort((a, b) => {
    // Sort: expiring first, then by category, then by name
    const aExp = a.expiryDate && !a.used ? Math.ceil((new Date(a.expiryDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)) : 999;
    const bExp = b.expiryDate && !b.used ? Math.ceil((new Date(b.expiryDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)) : 999;
    if (aExp !== bExp) return aExp - bExp;
    if (a.category !== b.category) return a.category.localeCompare(b.category);
    return a.name.localeCompare(b.name);
  });

  const handleIngredientSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ingredientFormData.name.trim() || !ingredientFormData.quantity) return;

    if (editingIngredient) {
      updateIngredient(editingIngredient.id, {
        ...ingredientFormData,
        quantity: parseFloat(ingredientFormData.quantity),
        expiryDate: ingredientFormData.expiryDate || undefined,
      });
      addToast('success', 'Ingredient updated');
    } else {
      addIngredient({
        ...ingredientFormData,
        quantity: parseFloat(ingredientFormData.quantity),
        expiryDate: ingredientFormData.expiryDate || undefined,
      });
      addToast('success', `Ingredient added! ${CHARACTERS['chef-chaos'].catchphrases[Math.floor(Math.random() * CHARACTERS['chef-chaos'].catchphrases.length)]}`);
    }
    resetIngredientForm();
  };

  const handleMealSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mealFormData.name.trim()) return;

    if (editingMeal) {
      updateMeal(editingMeal.id, mealFormData);
      addToast('success', 'Recipe updated');
    } else {
      addMeal(mealFormData);
      addToast('success', `Recipe added! ${CHARACTERS['chef-chaos'].catchphrases[Math.floor(Math.random() * CHARACTERS['chef-chaos'].catchphrases.length)]}`);
    }
    resetMealForm();
  };

  const resetIngredientForm = () => {
    setIngredientFormData({
      name: '',
      quantity: '',
      unit: 'pieces',
      category: 'vegetables',
      expiryDate: '',
    });
    setEditingIngredient(null);
    setShowIngredientForm(false);
  };

  const resetMealForm = () => {
    setMealFormData({
      name: '',
      description: '',
      ingredients: [],
      instructions: [''],
      prepTime: 10,
      cookTime: 15,
      servings: 2,
      category: 'dinner',
      tags: '',
    });
    setEditingMeal(null);
    setShowMealForm(false);
  };

  const handleEditIngredient = (ingredient: Ingredient) => {
    setEditingIngredient(ingredient);
    setIngredientFormData({
      name: ingredient.name,
      quantity: ingredient.quantity.toString(),
      unit: ingredient.unit,
      category: ingredient.category,
      expiryDate: ingredient.expiryDate || '',
    });
    setShowIngredientForm(true);
  };

  const handleEditMeal = (meal: Meal) => {
    setEditingMeal(meal);
    setMealFormData({
      name: meal.name,
      description: meal.description || '',
      ingredients: meal.ingredients,
      instructions: meal.instructions,
      prepTime: meal.prepTime,
      cookTime: meal.cookTime,
      servings: meal.servings,
      category: meal.category,
      tags: meal.tags.join(', '),
    });
    setShowMealForm(true);
  };

  const handleDeleteIngredient = (id: string) => {
    if (confirm('Delete this ingredient?')) {
      deleteIngredient(id);
      addToast('success', 'Ingredient deleted');
    }
  };

  const handleDeleteMeal = (id: string) => {
    if (confirm('Delete this recipe?')) {
      deleteMeal(id);
      addToast('success', 'Recipe deleted');
    }
  };

  const handleUseIngredient = (ingredient: Ingredient) => {
    const qty = prompt(`How much ${ingredient.name} did you use? (current: ${ingredient.quantity} ${ingredient.unit})`, '1');
    if (qty && !isNaN(parseFloat(qty))) {
      useIngredient(ingredient.id, parseFloat(qty));
      addToast('success', `Used ${qty} ${ingredient.unit} of ${ingredient.name}`);
    }
  };

  const handleMealPlanChange = (mealType: MealCategory, mealId: string | null) => {
    const newMeals = {
      ...(todayMealPlan?.meals || {
        breakfast: null,
        lunch: null,
        dinner: null,
        snack: null,
        dessert: null,
      }),
      [mealType]: mealId,
    };
    setMealPlan(selectedDate, newMeals);
    addToast('success', `Meal plan updated for ${MEAL_CATEGORIES.find(c => c.id === mealType)?.label}`);
  };

  const getCategoryInfo = (categoryId: IngredientCategory) => INGREDIENT_CATEGORIES.find(c => c.id === categoryId);
  const getMealCategoryInfo = (categoryId: MealCategory) => MEAL_CATEGORIES.find(c => c.id === categoryId);

  const getExpiryStatus = (ingredient: Ingredient) => {
    if (!ingredient.expiryDate || ingredient.used) return null;
    const daysUntil = Math.ceil((new Date(ingredient.expiryDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
    if (daysUntil < 0) return 'expired';
    if (daysUntil === 0) return 'today';
    if (daysUntil <= 2) return 'soon';
    if (daysUntil <= 7) return 'week';
    return 'fresh';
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
            <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ backgroundColor: 'rgba(236, 72, 153, 0.1)' }}>
              <span className="text-2xl" role="img">{CHARACTERS['chef-chaos'].avatar}</span>
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Food Department</h1>
              <p className="text-gray-600">Managed by {CHARACTERS['chef-chaos'].name} — {CHARACTERS['chef-chaos'].role}</p>
            </div>
          </div>
          <p className="text-gray-500 italic">"{CHARACTERS['chef-chaos'].catchphrases[0]}"</p>
        </div>
        <div className="flex gap-3">
          <button onClick={() => { setActiveTab('meals'); setShowMealForm(true); }} className="btn-secondary">
            <Utensils size={18} />
            <span>Add Recipe</span>
          </button>
          <button onClick={() => { setActiveTab('ingredients'); setShowIngredientForm(true); }} className="btn-primary">
            <Plus size={18} />
            <span>Add Ingredient</span>
          </button>
        </div>
      </motion.div>

      {/* Tab Navigation */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="card p-1"
      >
        <div className="flex bg-gray-100 rounded-xl p-1">
          {[
            { id: 'ingredients', label: 'Ingredients', icon: Package, count: ingredients.filter(i => !i.used).length, alert: expiringIngredients.length },
            { id: 'meals', label: 'Recipes', icon: Utensils, count: meals.length },
            { id: 'plan', label: 'Meal Plan', icon: Calendar, count: mealPlans.length },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                activeTab === tab.id
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <tab.icon size={16} />
              <span>{tab.label}</span>
              <span className="px-2 py-0.5 rounded-full text-xs" style={{
                backgroundColor: activeTab === tab.id ? '#8b5cf6' : 'transparent',
                color: activeTab === tab.id ? 'white' : 'inherit'
              }}>
                {tab.count}
              </span>
              {tab.alert && tab.alert > 0 && (
                <span className="ml-1 w-2 h-2 rounded-full" style={{ backgroundColor: '#ef4444' }} />
              )}
            </button>
          ))}
        </div>
      </motion.div>

      {/* Alert Banner for Expiring Items */}
      {expiringIngredients.length > 0 && activeTab === 'ingredients' && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="card p-4" style={{ backgroundColor: '#fef2f2', borderColor: '#fecaca' }}
        >
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-red-100">
              <AlertCircle size={18} className="text-red-600" />
            </div>
            <div className="flex-1">
              <p className="font-medium text-red-800">{expiringIngredients.length} ingredient{expiringIngredients.length > 1 ? 's' : ''} expiring soon!</p>
              <p className="text-sm text-red-600">{CHARACTERS['chef-chaos'].catchphrases[2]}</p>
            </div>
            <button onClick={() => setActiveTab('meals')} className="btn-secondary text-sm">
              <Utensils size={16} /> Cook them now
            </button>
          </div>
        </motion.div>
      )}

      {/* Ingredients Tab */}
      {activeTab === 'ingredients' && (
        <IngredientsTab
          ingredients={filteredIngredients}
          expiringIngredients={expiringIngredients}
          availableIngredients={availableIngredients}
          search={search}
          setSearch={setSearch}
          showForm={showIngredientForm}
          setShowForm={setShowIngredientForm}
          editingIngredient={editingIngredient}
          formData={ingredientFormData}
          setFormData={setIngredientFormData}
          onSubmit={handleIngredientSubmit}
          onEdit={handleEditIngredient}
          onDelete={handleDeleteIngredient}
          onUse={handleUseIngredient}
          getCategoryInfo={getCategoryInfo}
          getExpiryStatus={getExpiryStatus}
        />
      )}

      {/* Meals Tab */}
      {activeTab === 'meals' && (
        <MealsTab
          meals={meals}
          availableIngredients={availableIngredients}
          showForm={showMealForm}
          setShowForm={setShowMealForm}
          editingMeal={editingMeal}
          formData={mealFormData}
          setFormData={setMealFormData}
          onSubmit={handleMealSubmit}
          onEdit={handleEditMeal}
          onDelete={handleDeleteMeal}
          getMealCategoryInfo={getMealCategoryInfo}
          suggestedMeals={suggestedMeals}
        />
      )}

      {/* Meal Plan Tab */}
      {activeTab === 'plan' && (
        <MealPlanTab
          selectedDate={selectedDate}
          setSelectedDate={setSelectedDate}
          today={today}
          mealPlans={mealPlans}
          meals={meals}
          todayMealPlan={todayMealPlan}
          suggestedMeals={suggestedMeals}
          availableIngredients={availableIngredients}
          onMealPlanChange={handleMealPlanChange}
          getMealCategoryInfo={getMealCategoryInfo}
        />
      )}

      {/* Modals */}
      <AnimatePresence>
        {showIngredientForm && (
          <IngredientFormModal
            isOpen={showIngredientForm}
            onClose={resetIngredientForm}
            onSubmit={handleIngredientSubmit}
            formData={ingredientFormData}
            setFormData={setIngredientFormData}
            editing={!!editingIngredient}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showMealForm && (
          <MealFormModal
            isOpen={showMealForm}
            onClose={resetMealForm}
            onSubmit={handleMealSubmit}
            formData={mealFormData}
            setFormData={setMealFormData}
            editing={!!editingMeal}
            availableIngredients={availableIngredients}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

// Components
interface IngredientsTabProps {
  ingredients: Ingredient[];
  expiringIngredients: Ingredient[];
  availableIngredients: Ingredient[];
  search: string;
  setSearch: (s: string) => void;
  showForm: boolean;
  setShowForm: (s: boolean) => void;
  editingIngredient: Ingredient | null;
  formData: any;
  setFormData: (d: any) => void;
  onSubmit: (e: React.FormEvent) => void;
  onEdit: (ing: Ingredient) => void;
  onDelete: (id: string) => void;
  onUse: (ing: Ingredient) => void;
  getCategoryInfo: (id: string) => any;
  getExpiryStatus: (ing: Ingredient) => string | null;
}

const IngredientsTab: React.FC<IngredientsTabProps> = ({
  ingredients,
  expiringIngredients,
  availableIngredients,
  search,
  setSearch,
  showForm,
  setShowForm,
  editingIngredient,
  formData,
  setFormData,
  onSubmit,
  onEdit,
  onDelete,
  onUse,
  getCategoryInfo,
  getExpiryStatus,
}) => {
  const today = format(new Date(), 'yyyy-MM-dd');

  if (ingredients.length === 0) {
    return (
      <EmptyState
        icon={Package}
        title="No ingredients yet"
        description="Add ingredients from your kitchen to start planning meals"
        actionLabel="Add Ingredient"
        onAction={() => setShowForm(true)}
      />
    );
  }

  return (
    <div className="space-y-4">
      {/* Search */}
      <div className="flex items-center gap-4 mb-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input
            type="text"
            placeholder="Search ingredients..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input pl-10"
          />
        </div>
      </div>

      {/* Expiring Section */}
      {expiringIngredients.length > 0 && (
        <div className="space-y-2">
          <h3 className="font-medium text-gray-900 flex items-center gap-2">
            <AlertCircle size={18} className="text-red-500" />
            Expiring Soon ({expiringIngredients.length})
          </h3>
          <div className="space-y-2">
            {expiringIngredients.map((ingredient, index) => (
              <IngredientCard
                key={ingredient.id}
                ingredient={ingredient}
                index={index}
                getCategoryInfo={getCategoryInfo}
                getExpiryStatus={getExpiryStatus}
                onEdit={onEdit}
                onDelete={onDelete}
                onUse={onUse}
              />
            ))}
          </div>
        </div>
      )}

      {/* All Ingredients by Category */}
      <div className="space-y-6">
        {INGREDIENT_CATEGORIES.map(cat => {
          const catIngredients = ingredients.filter(i => i.category === cat.id);
          if (catIngredients.length === 0) return null;
          return (
            <div key={cat.id} className="space-y-2">
              <h3 className="font-medium text-gray-900 flex items-center gap-2">
                <span className="text-lg">{cat.icon}</span>
                {cat.label} ({catIngredients.filter(i => !i.used).length})
              </h3>
              <div className="space-y-2">
                {catIngredients.map((ingredient, index) => (
                  <IngredientCard
                    key={ingredient.id}
                    ingredient={ingredient}
                    index={index}
                    getCategoryInfo={getCategoryInfo}
                    getExpiryStatus={getExpiryStatus}
                    onEdit={onEdit}
                    onDelete={onDelete}
                    onUse={onUse}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface IngredientCardProps {
  ingredient: Ingredient;
  index: number;
  getCategoryInfo: (id: string) => any;
  getExpiryStatus: (ing: Ingredient) => string | null;
  onEdit: (ing: Ingredient) => void;
  onDelete: (id: string) => void;
  onUse: (ing: Ingredient) => void;
}

const IngredientCard: React.FC<IngredientCardProps> = ({
  ingredient,
  index,
  getCategoryInfo,
  getExpiryStatus,
  onEdit,
  onDelete,
  onUse,
}) => {
  const category = getCategoryInfo(ingredient.category);
  const expiryStatus = getExpiryStatus(ingredient);
  const daysUntil = ingredient.expiryDate && !ingredient.used
    ? Math.ceil((new Date(ingredient.expiryDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))
    : null;

  const statusColors = {
    expired: { bg: 'bg-red-50', border: 'border-red-100', text: 'text-red-700', label: 'EXPIRED' },
    today: { bg: 'bg-red-50', border: 'border-red-100', text: 'text-red-700', label: 'TODAY' },
    soon: { bg: 'bg-orange-50', border: 'border-orange-100', text: 'text-orange-700', label: `${daysUntil}d` },
    week: { bg: 'bg-yellow-50', border: 'border-yellow-100', text: 'text-yellow-700', label: `${daysUntil}d` },
    fresh: { bg: 'bg-green-50', border: 'border-green-100', text: 'text-green-700', label: 'Fresh' },
  };
  const status = expiryStatus ? statusColors[expiryStatus as keyof typeof statusColors] : null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.03 }}
      className={`card p-3 transition-all ${ingredient.used ? 'opacity-50 bg-gray-50' : status?.bg || ''} ${status?.border || ''}`}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center text-lg flex-shrink-0" style={{ backgroundColor: `${category?.color || '#64748b'}20` }}>
            {category?.icon || '📦'}
          </div>
          <div className="min-w-0">
            <p className={`font-medium text-gray-900 ${ingredient.used ? 'line-through text-gray-400' : ''}`}>
              {ingredient.name}
            </p>
            <div className="flex items-center gap-2 text-sm text-gray-500 mt-0.5">
              <span>{ingredient.quantity} {ingredient.unit}</span>
              <span className="px-2 py-0.5 rounded text-xs" style={{ backgroundColor: `${category?.color || '#64748b'}20`, color: category?.color || '#64748b' }}>
                {category?.label || ingredient.category}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {status && (
            <span className={`px-2 py-1 rounded text-xs font-medium ${status.text}`} style={{ backgroundColor: status.bg.replace('bg-', 'bg-').replace('50', '100') }}>
              {status.label}
            </span>
          )}
          {!ingredient.used && (
            <>
              <button onClick={() => onUse(ingredient)} className="p-2 rounded-lg hover:bg-gray-100 transition-colors text-gray-500 hover:text-gray-700" aria-label="Use ingredient">
                <Minus size={16} />
              </button>
              <button onClick={() => onEdit(ingredient)} className="p-2 rounded-lg hover:bg-gray-100 transition-colors text-gray-500 hover:text-gray-700" aria-label="Edit">
                <Edit size={16} />
              </button>
            </>
          )}
          <button onClick={() => onDelete(ingredient.id)} className="p-2 rounded-lg hover:bg-red-50 transition-colors text-gray-500 hover:text-red-600" aria-label="Delete">
            <Trash2 size={16} />
          </button>
        </div>
      </div>
      {ingredient.expiryDate && !ingredient.used && daysUntil !== null && daysUntil <= 14 && (
        <p className="text-xs text-gray-500 ml-13 mt-1">Expires {format(parseISO(ingredient.expiryDate), 'MMM d')} ({daysUntil > 0 ? daysUntil + ' days' : daysUntil === 0 ? 'today' : 'expired'})</p>
      )}
    </motion.div>
  );
};

interface MealsTabProps {
  meals: Meal[];
  availableIngredients: Ingredient[];
  showForm: boolean;
  setShowForm: (s: boolean) => void;
  editingMeal: Meal | null;
  formData: any;
  setFormData: (d: any) => void;
  onSubmit: (e: React.FormEvent) => void;
  onEdit: (meal: Meal) => void;
  onDelete: (id: string) => void;
  getMealCategoryInfo: (id: string) => any;
  suggestedMeals: Meal[];
}

const MealsTab: React.FC<MealsTabProps> = ({
  meals,
  availableIngredients,
  showForm,
  setShowForm,
  editingMeal,
  formData,
  setFormData,
  onSubmit,
  onEdit,
  onDelete,
  getMealCategoryInfo,
  suggestedMeals,
}) => {
  if (meals.length === 0 && suggestedMeals.length === 0) {
    return (
      <EmptyState
        icon={Utensils}
        title="No recipes yet"
        description="Add your favorite recipes to plan meals easily"
        actionLabel="Add Recipe"
        onAction={() => setShowForm(true)}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Suggested Meals */}
      {suggestedMeals.length > 0 && (
        <div className="space-y-2">
          <h3 className="font-medium text-gray-900 flex items-center gap-2">
            <Heart size={18} className="text-pink-500" />
            Can Make Now ({suggestedMeals.length})
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {suggestedMeals.slice(0, 6).map((meal, index) => (
              <SuggestedMealCard key={meal.id} meal={meal} index={index} getMealCategoryInfo={getMealCategoryInfo} />
            ))}
          </div>
        </div>
      )}

      {/* All Recipes */}
      <div className="space-y-2">
        <h3 className="font-medium text-gray-900">All Recipes ({meals.length})</h3>
        {meals.length === 0 ? (
          <p className="text-gray-500 text-center py-8">No recipes added yet</p>
        ) : (
          <div className="space-y-2">
            {meals.map((meal, index) => (
              <MealCard
                key={meal.id}
                meal={meal}
                index={index}
                getMealCategoryInfo={getMealCategoryInfo}
                availableIngredients={availableIngredients}
                onEdit={onEdit}
                onDelete={onDelete}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

interface SuggestedMealCardProps {
  meal: Meal;
  index: number;
  getMealCategoryInfo: (id: string) => any;
}

const SuggestedMealCard: React.FC<SuggestedMealCardProps> = ({ meal, index, getMealCategoryInfo }) => {
  const cat = getMealCategoryInfo(meal.category);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      className="card p-4 hover:shadow-lg transition-shadow" style={{ borderColor: '#ec4899', backgroundColor: '#fdf2f8' }}
    >
      <div className="flex items-start gap-3">
        <div className="w-12 h-12 rounded-xl flex items-center justify-center text-xl flex-shrink-0" style={{ backgroundColor: 'rgba(236, 72, 153, 0.1)' }}>
          {cat?.icon || '🍽️'}
        </div>
        <div className="flex-1 min-w-0">
          <h4 className="font-bold text-gray-900">{meal.name}</h4>
          <p className="text-sm text-gray-500 mt-1">{meal.description || 'No description'}</p>
          <div className="flex flex-wrap items-center gap-2 mt-2 text-xs">
            <span className="px-2 py-0.5 rounded" style={{ backgroundColor: '#ec489920', color: '#ec4899' }}>
              {cat?.label || meal.category}
            </span>
            <span className="text-gray-500 flex items-center gap-1">
              <Clock size={12} /> {meal.prepTime + meal.cookTime} min
            </span>
            <span className="text-gray-500 flex items-center gap-1">
              <Users size={12} /> {meal.servings} servings
            </span>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

interface MealCardProps {
  meal: Meal;
  index: number;
  getMealCategoryInfo: (id: string) => any;
  availableIngredients: Ingredient[];
  onEdit: (meal: Meal) => void;
  onDelete: (id: string) => void;
}

const MealCard: React.FC<MealCardProps> = ({ meal, index, getMealCategoryInfo, availableIngredients, onEdit, onDelete }) => {
  const cat = getMealCategoryInfo(meal.category);
  const canMake = meal.ingredients.every(mi => {
    const ing = availableIngredients.find(ai => ai.id === mi.ingredientId || ai.name.toLowerCase() === mi.name.toLowerCase());
    return ing && ing.quantity >= mi.quantity;
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.03 }}
      className="card p-4 hover:bg-gray-50 transition-colors"
    >
      <div className="flex items-start justify-between">
        <div className="flex items-start gap-3 flex-1 min-w-0">
          <div className="w-12 h-12 rounded-xl flex items-center justify-center text-xl flex-shrink-0" style={{ backgroundColor: `${cat?.color || '#ec4899'}20` }}>
            {cat?.icon || '🍽️'}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h4 className="font-bold text-gray-900">{meal.name}</h4>
              <span className="px-2 py-0.5 rounded text-xs" style={{ backgroundColor: `${cat?.color || '#ec4899'}20`, color: cat?.color || '#ec4899' }}>
                {cat?.label || meal.category}
              </span>
              {canMake && (
                <span className="px-2 py-0.5 rounded text-xs bg-green-100 text-green-700 flex items-center gap-1">
                  <Check size={10} /> Can make
                </span>
              )}
            </div>
            <p className="text-sm text-gray-500 mt-1 truncate">{meal.description || 'No description'}</p>
            <div className="flex flex-wrap items-center gap-3 mt-2 text-sm text-gray-500">
              <span className="flex items-center gap-1"><Clock size={14} /> {meal.prepTime + meal.cookTime} min</span>
              <span className="flex items-center gap-1"><Users size={14} /> {meal.servings} servings</span>
              <span className="flex items-center gap-1"><Package size={14} /> {meal.ingredients.length} ingredients</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button onClick={() => onEdit(meal)} className="p-2 rounded-lg hover:bg-gray-100 transition-colors text-gray-500" aria-label="Edit">
            <Edit size={16} />
          </button>
          <button onClick={() => onDelete(meal.id)} className="p-2 rounded-lg hover:bg-red-50 transition-colors text-gray-500 hover:text-red-600" aria-label="Delete">
            <Trash2 size={16} />
          </button>
        </div>
      </div>
    </motion.div>
  );
};

interface MealPlanTabProps {
  selectedDate: string;
  setSelectedDate: (d: string) => void;
  today: string;
  mealPlans: MealPlan[];
  meals: Meal[];
  todayMealPlan: MealPlan | null;
  suggestedMeals: Meal[];
  availableIngredients: Ingredient[];
  onMealPlanChange: (type: MealCategory, mealId: string | null) => void;
  getMealCategoryInfo: (id: string) => any;
}

const MealPlanTab: React.FC<MealPlanTabProps> = ({
  selectedDate,
  setSelectedDate,
  today,
  mealPlans,
  meals,
  todayMealPlan,
  suggestedMeals,
  availableIngredients,
  onMealPlanChange,
  getMealCategoryInfo,
}) => {
  const prevDay = () => setSelectedDate(format(subDays(parseISO(selectedDate), 1), 'yyyy-MM-dd'));
  const nextDay = () => setSelectedDate(format(addDays(parseISO(selectedDate), 1), 'yyyy-MM-dd'));

  return (
    <div className="space-y-6">
      {/* Date Selector */}
      <div className="card p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex items-center gap-4">
          <button onClick={prevDay} className="p-2 rounded-lg hover:bg-gray-100 transition-colors">
            <ChevronDown size={20} className="text-gray-600" />
          </button>
          <span className="text-lg font-bold text-gray-900 min-w-[150px] text-center">
            {format(parseISO(selectedDate), 'EEEE, MMMM d, yyyy')}
          </span>
          <button onClick={nextDay} className="p-2 rounded-lg hover:bg-gray-100 transition-colors">
            <ChevronDown size={20} className="text-gray-600 rotate-180" />
          </button>
          {selectedDate !== today && (
            <button onClick={() => setSelectedDate(today)} className="btn-secondary text-sm ml-2">
              <Sun size={16} /> Today
            </button>
          )}
        </div>
      </div>

      {/* Meal Plan Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        {MEAL_CATEGORIES.map(cat => (
          <MealPlanSlot
            key={cat.id}
            category={cat}
            selectedDate={selectedDate}
            mealPlan={todayMealPlan}
            meals={meals}
            suggestedMeals={suggestedMeals}
            availableIngredients={availableIngredients}
            onChange={onMealPlanChange}
            getMealCategoryInfo={getMealCategoryInfo}
          />
        ))}
      </div>

      {/* Suggested Meals for Planning */}
      {suggestedMeals.length > 0 && (
        <div className="card p-6">
          <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
            <Heart size={20} className="text-pink-500" />
            Suggested for Your Ingredients
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {suggestedMeals.slice(0, 6).map((meal, index) => (
              <PlanSuggestionCard
                key={meal.id}
                meal={meal}
                index={index}
                selectedDate={selectedDate}
                mealPlan={todayMealPlan}
                onAdd={(type) => onMealPlanChange(type, meal.id)}
                getMealCategoryInfo={getMealCategoryInfo}
              />
            ))}
          </div>
        </div>
      )}

      {/* Weekly Overview */}
      <div className="card p-6">
        <h3 className="font-bold text-gray-900 mb-4">Weekly Overview</h3>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="text-left text-sm text-gray-500 border-b border-gray-100">
                <th className="pb-2">Day</th>
                {MEAL_CATEGORIES.map(cat => (
                  <th key={cat.id} className="pb-2 px-2">{cat.icon} {cat.label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: 7 }, (_, i) => {
                const date = format(addDays(parseISO(today), i), 'yyyy-MM-dd');
                const plan = mealPlans.find(m => m.date === date);
                return (
                  <tr key={date} className="border-b border-gray-50">
                    <td className="py-3 font-medium">
                      {format(parseISO(date), 'EEE MMM d')}
                      {date === today && <span className="ml-2 px-1.5 py-0.5 text-xs rounded bg-primary-100 text-primary-600">Today</span>}
                    </td>
                    {MEAL_CATEGORIES.map(cat => (
                      <td key={cat.id} className="py-3 px-2">
                        {plan?.meals[cat.id] ? (
                          <span className="text-sm text-gray-900">
                            {meals.find(m => m.id === plan.meals[cat.id])?.name || 'Unknown'}
                          </span>
                        ) : (
                          <span className="text-gray-400 text-sm">—</span>
                        )}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

interface MealPlanSlotProps {
  category: any;
  selectedDate: string;
  mealPlan: MealPlan | null;
  meals: Meal[];
  suggestedMeals: Meal[];
  availableIngredients: Ingredient[];
  onChange: (type: MealCategory, mealId: string | null) => void;
  getMealCategoryInfo: (id: string) => any;
}

const MealPlanSlot: React.FC<MealPlanSlotProps> = ({
  category,
  selectedDate,
  mealPlan,
  meals,
  suggestedMeals,
  availableIngredients,
  onChange,
  getMealCategoryInfo,
}) => {
  const mealId = mealPlan?.meals[category.id];
  const meal = mealId ? meals.find(m => m.id === mealId) : null;
  const catMeals = suggestedMeals.filter(m => m.category === category.id);
  const otherMeals = meals.filter(m => m.category === category.id);

  return (
    <div className="card p-4 h-full" style={{ borderColor: meal ? '#ec4899' : '#e2e8f0' }}>
      <div className="flex items-center gap-2 mb-3">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center text-lg" style={{ backgroundColor: 'rgba(236, 72, 153, 0.1)' }}>
          {category.icon}
        </div>
        <span className="font-medium text-gray-900">{category.label}</span>
      </div>

      {meal ? (
        <div className="space-y-2">
          <div className="p-3 rounded-xl" style={{ backgroundColor: '#fdf2f8' }}>
            <p className="font-medium text-gray-900">{meal.name}</p>
            <div className="flex items-center gap-2 text-xs text-gray-500 mt-1">
              <span>{meal.prepTime + meal.cookTime} min</span>
              <span>•</span>
              <span>{meal.servings} servings</span>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => onChange(category.id, null)}
              className="btn-secondary flex-1 text-sm"
            >
              Clear
            </button>
            <button
              onClick={() => onChange(category.id, meal.id)}
              className="btn-primary flex-1 text-sm"
            >
              <RotateCcw size={14} /> Swap
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          <p className="text-sm text-gray-500 text-center py-4">No meal planned</p>
          {catMeals.length > 0 && (
            <div className="space-y-1">
              {catMeals.slice(0, 3).map(m => (
                <button
                  key={m.id}
                  onClick={() => onChange(category.id, m.id)}
                  className="w-full text-left p-2 rounded-lg hover:bg-gray-50 transition-colors text-sm flex items-center justify-between"
                >
                  <span>{m.name}</span>
                  <span className="text-xs text-gray-400">{m.prepTime + m.cookTime} min</span>
                </button>
              ))}
            </div>
          )}
          {otherMeals.length > 0 && (
            <div className="space-y-1">
              {otherMeals.slice(0, 3).map(m => {
                const canMake = m.ingredients.every(mi => {
                  const ing = availableIngredients.find(ai => ai.id === mi.ingredientId || ai.name.toLowerCase() === mi.name.toLowerCase());
                  return ing && ing.quantity >= mi.quantity;
                });
                return (
                  <button
                    key={m.id}
                    onClick={() => onChange(category.id, m.id)}
                    className="w-full text-left p-2 rounded-lg hover:bg-gray-50 transition-colors text-sm flex items-center justify-between"
                    style={{ opacity: canMake ? 1 : 0.6 }}
                  >
                    <span>{m.name} {canMake ? '✓' : ''}</span>
                    <span className="text-xs text-gray-400">{m.prepTime + m.cookTime} min</span>
                  </button>
                );
              })}
            </div>
          )}
          {(catMeals.length === 0 && otherMeals.length === 0) && (
            <button className="btn-secondary w-full text-sm" onClick={() => window.location.href = '/food'}>
              <Plus size={14} /> Add Recipe
            </button>
          )}
        </div>
      )}
    </div>
  );
};

interface PlanSuggestionCardProps {
  meal: Meal;
  index: number;
  selectedDate: string;
  mealPlan: MealPlan | null;
  onAdd: (type: MealCategory) => void;
  getMealCategoryInfo: (id: string) => any;
}

const PlanSuggestionCard: React.FC<PlanSuggestionCardProps> = ({
  meal,
  index,
  selectedDate,
  mealPlan,
  onAdd,
  getMealCategoryInfo,
}) => {
  const cat = getMealCategoryInfo(meal.category);
  const alreadyPlanned = mealPlan?.meals[meal.category] === meal.id;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      className="card p-3 hover:shadow-md transition-shadow"
    >
      <div className="flex items-start gap-2">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center text-lg flex-shrink-0" style={{ backgroundColor: 'rgba(236, 72, 153, 0.1)' }}>
          {cat?.icon || '🍽️'}
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-medium text-gray-900 truncate">{meal.name}</p>
          <p className="text-xs text-gray-500">{meal.prepTime + meal.cookTime} min • {meal.servings} servings</p>
        </div>
        {alreadyPlanned ? (
          <span className="px-2 py-1 text-xs rounded bg-green-100 text-green-700">Planned</span>
        ) : (
          <button
            onClick={() => onAdd(meal.category as MealCategory)}
            className="px-2 py-1 text-xs rounded bg-primary-100 text-primary-700 hover:bg-primary-200 transition-colors"
          >
            Add
          </button>
        )}
      </div>
    </motion.div>
  );
};

// Modals
interface IngredientFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  formData: any;
  setFormData: (d: any) => void;
  editing: boolean;
}

const IngredientFormModal: React.FC<IngredientFormModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  formData,
  setFormData,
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
            <h2 className="text-xl font-bold text-gray-900">{editing ? 'Edit Ingredient' : 'Add Ingredient'}</h2>
            <button type="button" onClick={onClose} className="p-2 rounded-lg hover:bg-gray-100 transition-colors">
              <X size={20} className="text-gray-500" />
            </button>
          </div>

          <div className="p-6 space-y-5">
            <div>
              <label className="label">Name *</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="input"
                placeholder="e.g., Tomatoes"
                required
                autoFocus
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <label className="label">Quantity *</label>
                <input
                  type="number"
                  step="0.1"
                  value={formData.quantity}
                  onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                  className="input"
                  placeholder="5"
                  required
                  min="0"
                />
              </div>
              <div>
                <label className="label">Unit</label>
                <select
                  value={formData.unit}
                  onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                  className="input"
                >
                  {UNITS.map(u => <option key={u} value={u}>{u}</option>)}
                </select>
              </div>
            </div>

            <div>
              <label className="label">Category</label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="input"
              >
                {INGREDIENT_CATEGORIES.map(cat => (
                  <option key={cat.id} value={cat.id}>{cat.icon} {cat.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="label">Expiry Date</label>
              <input
                type="date"
                value={formData.expiryDate}
                onChange={(e) => setFormData({ ...formData, expiryDate: e.target.value })}
                className="input"
                min={format(new Date(), 'yyyy-MM-dd')}
              />
            </div>
          </div>

          <div className="p-6 border-t border-gray-100 flex justify-end gap-3 bg-gray-50 rounded-b-2xl">
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              {editing ? 'Save Changes' : 'Add Ingredient'}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
};

interface MealFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  formData: any;
  setFormData: (d: any) => void;
  editing: boolean;
  availableIngredients: Ingredient[];
}

const MealFormModal: React.FC<MealFormModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  formData,
  setFormData,
  editing,
  availableIngredients,
}) => {
  if (!isOpen) return null;

  const addIngredient = () => {
    setFormData({ ...formData, ingredients: [...formData.ingredients, { ingredientId: '', name: '', quantity: 1, unit: 'pieces' }] });
  };

  const removeIngredient = (idx: number) => {
    setFormData({ ...formData, ingredients: formData.ingredients.filter((_: any, i: number) => i !== idx) });
  };

  const addInstruction = () => {
    setFormData({ ...formData, instructions: [...formData.instructions, ''] });
  };

  const removeInstruction = (idx: number) => {
    if (formData.instructions.length <= 1) return;
    setFormData({ ...formData, instructions: formData.instructions.filter((_: any, i: number) => i !== idx) });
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
        className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
        onClick={e => e.stopPropagation()}
      >
        <form onSubmit={onSubmit}>
          <div className="p-6 border-b border-gray-100 flex items-center justify-between">
            <h2 className="text-xl font-bold text-gray-900">{editing ? 'Edit Recipe' : 'New Recipe'}</h2>
            <button type="button" onClick={onClose} className="p-2 rounded-lg hover:bg-gray-100 transition-colors">
              <X size={20} className="text-gray-500" />
            </button>
          </div>

          <div className="p-6 space-y-5">
            <div>
              <label className="label">Recipe Name *</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="input"
                placeholder="e.g., Pasta with Tomato Sauce"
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
                placeholder="Brief description..."
                rows={2}
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="label">Prep Time (min)</label>
                <input
                  type="number"
                  value={formData.prepTime}
                  onChange={(e) => setFormData({ ...formData, prepTime: parseInt(e.target.value) || 0 })}
                  className="input"
                  min="0"
                />
              </div>
              <div>
                <label className="label">Cook Time (min)</label>
                <input
                  type="number"
                  value={formData.cookTime}
                  onChange={(e) => setFormData({ ...formData, cookTime: parseInt(e.target.value) || 0 })}
                  className="input"
                  min="0"
                />
              </div>
              <div>
                <label className="label">Servings</label>
                <input
                  type="number"
                  value={formData.servings}
                  onChange={(e) => setFormData({ ...formData, servings: parseInt(e.target.value) || 1 })}
                  className="input"
                  min="1"
                />
              </div>
            </div>

            <div>
              <label className="label">Category</label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="input"
              >
                {MEAL_CATEGORIES.map(cat => (
                  <option key={cat.id} value={cat.id}>{cat.icon} {cat.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="label">Ingredients</label>
              <div className="space-y-2">
                {formData.ingredients.map((ing: any, idx: number) => (
                  <div key={idx} className="flex items-center gap-2">
                    <select
                      value={ing.ingredientId}
                      onChange={(e) => setFormData({ ...formData, ingredients: formData.ingredients.map((i: any, j: number) => j === idx ? { ...i, ingredientId: e.target.value, name: availableIngredients.find(a => a.id === e.target.value)?.name || '' } : i) })}
                      className="input flex-1"
                    >
                      <option value="">Select ingredient...</option>
                      {availableIngredients.map(a => (
                        <option key={a.id} value={a.id}>{a.name} ({a.quantity} {a.unit})</option>
                      ))}
                    </select>
                    <input
                      type="number"
                      step="0.1"
                      value={ing.quantity}
                      onChange={(e) => setFormData({ ...formData, ingredients: formData.ingredients.map((i: any, j: number) => j === idx ? { ...i, quantity: parseFloat(e.target.value) || 0 } : i) })}
                      className="input w-16"
                      placeholder="Qty"
                      min="0"
                    />
                    <select
                      value={ing.unit}
                      onChange={(e) => setFormData({ ...formData, ingredients: formData.ingredients.map((i: any, j: number) => j === idx ? { ...i, unit: e.target.value } : i) })}
                      className="input w-24"
                    >
                      {UNITS.map(u => <option key={u} value={u}>{u}</option>)}
                    </select>
                    <button type="button" onClick={() => removeIngredient(idx)} className="p-2 rounded-lg hover:bg-red-50 text-red-500" aria-label="Remove">
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
                <button type="button" onClick={addIngredient} className="btn-secondary text-sm">
                  <Plus size={16} /> Add Ingredient
                </button>
              </div>
            </div>

            <div>
              <label className="label">Instructions</label>
              <div className="space-y-2">
                {formData.instructions.map((inst: string, idx: number) => (
                  <div key={idx} className="flex items-center gap-2">
                    <span className="text-sm text-gray-500 w-6">{idx + 1}.</span>
                    <input
                      type="text"
                      value={inst}
                      onChange={(e) => setFormData({ ...formData, instructions: formData.instructions.map((i: string, j: number) => j === idx ? e.target.value : i) })}
                      className="input flex-1"
                      placeholder={`Step ${idx + 1}...`}
                    />
                    {formData.instructions.length > 1 && (
                      <button type="button" onClick={() => removeInstruction(idx)} className="p-2 rounded-lg hover:bg-red-50 text-red-500" aria-label="Remove">
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>
                ))}
                <button type="button" onClick={addInstruction} className="btn-secondary text-sm">
                  <Plus size={16} /> Add Step
                </button>
              </div>
            </div>

            <div>
              <label className="label">Tags (comma separated)</label>
              <input
                type="text"
                value={formData.tags}
                onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                className="input"
                placeholder="quick, healthy, vegetarian"
              />
            </div>
          </div>

          <div className="p-6 border-t border-gray-100 flex justify-end gap-3 bg-gray-50 rounded-b-2xl">
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              {editing ? 'Save Changes' : 'Create Recipe'}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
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
    <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4" style={{ backgroundColor: 'rgba(236, 72, 153, 0.1)' }}>
      <Icon size={32} className="text-pink-600" />
    </div>
    <h3 className="text-lg font-bold text-gray-900 mb-1">{title}</h3>
    <p className="text-gray-500 mb-6">{description}</p>
    <button onClick={onAction} className="btn-primary">
      <Plus size={18} />
      <span>{actionLabel}</span>
    </button>
  </div>
);