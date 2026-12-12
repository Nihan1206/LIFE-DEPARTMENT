'use client';

import React, { Suspense, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  CheckSquare,
  Wallet,
  Heart,
  Utensils,
  Users,
  MessageCircle,
  Settings,
  Bot,
  Building2,
  X,
  Menu,
  Bell,
  Sun,
  Moon,
  ChevronDown,
} from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { ErrorBoundary } from '../../components/ui/ErrorBoundary';
import { CHARACTERS, CharacterId } from '../../data/characters';
import { CharacterPanel } from '../character/CharacterPanel';

const NAV_ITEMS = [
  { path: '/office', icon: Building2, label: 'Main Office', description: 'Virtual 3D office' },
  { path: '/dashboard', icon: LayoutDashboard, label: 'Dashboard', description: 'Daily overview' },
  { path: '/productivity', icon: CheckSquare, label: 'Productivity', description: 'Tasks & deadlines', character: 'sloth' },
  { path: '/finance', icon: Wallet, label: 'Finance', description: 'Expenses & budgets', character: 'penny' },
  { path: '/health', icon: Heart, label: 'Health', description: 'Habits & wellness', character: 'brocc' },
  { path: '/food', icon: Utensils, label: 'Food', description: 'Meals & ingredients', character: 'chef-chaos' },
  { path: '/meeting', icon: Users, label: 'Department Meeting', description: 'Team coordination' },
  { path: '/chat/boss-bot', icon: MessageCircle, label: 'Character Chat', description: 'Talk to your team' },
  { path: '/settings', icon: Settings, label: 'Settings', description: 'Preferences' },
];

interface MainLayoutProps {
  children: React.ReactNode;
}

export const MainLayout: React.FC<MainLayoutProps> = ({ children }) => {
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activePanel, setActivePanel] = useState<CharacterId | null>(null);
  const { user, settings, updateSettings } = useAppStore();

  const toggleTheme = () => {
    const newTheme = settings.aiProvider === 'dark' ? 'light' : 'dark';
    updateSettings({ aiProvider: newTheme as any });
  };

  const currentPath = location.pathname;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Mobile menu button */}
      <button
        className="fixed top-4 left-4 z-50 lg:hidden btn-secondary"
        onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
        aria-label="Toggle menu"
      >
        {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
      </button>

      {/* Sidebar */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 bg-black/50 lg:hidden"
            onClick={() => setMobileMenuOpen(false)}
          />
        )}
      </AnimatePresence>

      <aside
        className={`fixed top-0 left-0 z-40 h-screen bg-white border-r border-gray-100 transition-all duration-300 ${
          sidebarOpen ? 'w-72' : 'w-20'
        } lg:translate-x-0 ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className={`flex items-center gap-3 p-4 border-b border-gray-100 ${!sidebarOpen ? 'justify-center' : ''}`}>
            <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: '#8b5cf6' }}>
              <Bot size={22} className="text-white" />
            </div>
            {sidebarOpen && (
              <div>
                <h1 className="font-bold text-xl text-gray-900">LIFE DEPARTMENT</h1>
                <p className="text-xs text-gray-500">Your life is a mess. We have a department for that.</p>
              </div>
            )}
          </div>

          {/* Navigation */}
          <nav className="flex-1 overflow-y-auto p-3 space-y-1" role="navigation" aria-label="Main navigation">
            {NAV_ITEMS.map((item) => {
              const isActive = currentPath === item.path || (item.path !== '/chat/boss-bot' && currentPath.startsWith(item.path));
              const character = item.character ? CHARACTERS[item.character as CharacterId] : null;

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={({ isActive: active }) => `
                    flex items-center gap-3 px-3 py-3 rounded-xl transition-all duration-200
                    ${active
                      ? 'bg-primary-50 text-primary-600 shadow-sm'
                      : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                    }
                    ${!sidebarOpen ? 'justify-center' : ''}
                  `}
                  title={sidebarOpen ? undefined : `${item.label}: ${item.description}`}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <div className={`flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${
                    isActive ? 'bg-primary-100' : 'bg-gray-100 hover:bg-gray-200'
                  }`}>
                    {character ? (
                      <span className="text-xl" role="img" aria-label={character.name}>{character.avatar}</span>
                    ) : (
                      <item.icon size={20} className={isActive ? 'text-primary-600' : 'text-gray-500'} />
                    )}
                  </div>
                  {sidebarOpen && (
                    <div className="flex-1 text-left min-w-0">
                      <div className="font-medium truncate">{item.label}</div>
                      <div className="text-xs text-gray-500 truncate">{item.description}</div>
                    </div>
                  )}
                  {isActive && sidebarOpen && (
                    <div className="w-1 h-6 rounded-r-full" style={{ backgroundColor: '#8b5cf6' }} />
                  )}
                </NavLink>
              );
            })}
          </nav>

          {/* User profile / bottom */}
          <div className={`p-3 border-t border-gray-100 ${!sidebarOpen ? 'hidden' : ''}`}>
            <div className="flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-gray-100 transition-colors">
              <div className="w-8 h-8 rounded-full flex items-center justify-center text-white font-bold" style={{ backgroundColor: '#8b5cf6' }}>
                {user?.name?.charAt(0).toUpperCase() || 'U'}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm text-gray-900 truncate">{user?.name || 'Department Head'}</p>
                <p className="text-xs text-gray-500 truncate">Chief Life Officer</p>
              </div>
            </div>
          </div>

          {/* Collapse button */}
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className={`absolute -right-2 top-1/2 -translate-y-1/2 w-4 h-12 rounded-r-lg bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition-colors lg:hidden ${!sidebarOpen ? 'rotate-180' : ''}`}
            aria-label={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
          >
            <ChevronDown size={16} className="text-gray-500" />
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main
        className={`transition-all duration-300 min-h-screen ${
          sidebarOpen ? 'lg:ml-72' : 'lg:ml-20'
        }`}
      >
        {/* Top bar */}
        <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-xl border-b border-gray-100">
          <div className="flex items-center justify-between px-6 py-4">
            <div className="flex items-center gap-4">
              <h1 className="text-xl font-bold text-gray-900 hidden sm:block">
                {NAV_ITEMS.find(i => currentPath === i.path || (i.path !== '/chat/boss-bot' && currentPath.startsWith(i.path)))?.label || 'LIFE DEPARTMENT'}
              </h1>
            </div>

            <div className="flex items-center gap-3">
              {/* Notifications */}
              <button className="relative p-2 rounded-xl hover:bg-gray-100 transition-colors">
                <Bell size={22} className="text-gray-600" />
                <span className="absolute top-1 right-1 w-2 h-2 rounded-full" style={{ backgroundColor: '#ef4444' }} />
              </button>

              {/* Theme toggle */}
              <button
                onClick={toggleTheme}
                className="p-2 rounded-xl hover:bg-gray-100 transition-colors"
                aria-label="Toggle theme"
              >
                <Sun size={22} className="text-gray-600" />
              </button>

              {/* User menu */}
              <div className="relative">
                <button className="flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-gray-100 transition-colors">
                  <div className="w-8 h-8 rounded-full flex items-center justify-center text-white font-medium" style={{ backgroundColor: '#8b5cf6' }}>
                    {user?.name?.charAt(0).toUpperCase() || 'U'}
                  </div>
                  <span className="hidden md:block text-sm font-medium text-gray-700">{user?.name || 'Department Head'}</span>
                  <ChevronDown size={16} className="text-gray-500 hidden md:block" />
                </button>
              </div>
            </div>
          </div>
        </header>

        {/* Page content */}
        <div className="p-6">
          <ErrorBoundary>
            {children}
          </ErrorBoundary>
        </div>
      </main>

      {/* Character Panels */}
      <AnimatePresence>
        {activePanel && (
          <CharacterPanel
            characterId={activePanel}
            onClose={() => setActivePanel(null)}
          />
        )}
      </AnimatePresence>

      {/* Floating action button for department meeting */}
      {currentPath !== '/meeting' && (
        <motion.button
          onClick={() => window.location.href = '/meeting'}
          className="fixed bottom-6 right-6 z-40 btn-primary px-6 py-3 shadow-2xl"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          style={{ boxShadow: '0 10px 40px rgba(139, 92, 246, 0.4)' }}
        >
          <Users size={20} />
          <span className="hidden sm:inline">Department Meeting</span>
        </motion.button>
      )}
    </div>
  );
};