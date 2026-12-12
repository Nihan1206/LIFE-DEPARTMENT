'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  User, Bell, Moon, Sun, Palette, Key, Database,
  Trash2, Download, Upload, Shield, Info, ChevronRight,
  ToggleLeft, ToggleRight, Eye, EyeOff, Bot, Sparkles
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { CHARACTERS, CharacterId } from '../data/characters';
import { useToast } from '../components/ui/Toast';

export const SettingsPage: React.FC = () => {
  const { addToast } = useToast();
  const { user, settings, updateSettings, clearAllData, loadDemoData } = useAppStore();
  const [activeTab, setActiveTab] = useState<'general' | 'appearance' | 'ai' | 'data' | 'about'>('general');
  const [apiKey, setApiKey] = useState('');
  const [showApiKey, setShowApiKey] = useState(false);
  const [newUserName, setNewUserName] = useState(user?.name || '');

  const tabs = [
    { id: 'general', label: 'General', icon: User, description: 'Account and notifications' },
    { id: 'appearance', label: 'Appearance', icon: Palette, description: 'Theme and display options' },
    { id: 'ai', label: 'AI Settings', icon: Bot, description: 'Configure AI providers' },
    { id: 'data', label: 'Data', icon: Database, description: 'Backup, restore, and reset' },
    { id: 'about', label: 'About', icon: Info, description: 'Version and credits' },
  ];

  const handleSaveProfile = () => {
    if (newUserName.trim()) {
      updateSettings({ language: newUserName.trim() }); // Using language field for demo
      // In a real app, you'd update the user object
      addToast('success', 'Profile updated');
    }
  };

  const handleSaveAI = () => {
    updateSettings({ apiKey, aiProvider: apiKey ? 'openai' : 'demo' });
    addToast('success', 'AI settings saved');
  };

  const handleExportData = () => {
    const state = useAppStore.getState();
    const data = {
      user: state.user,
      tasks: state.tasks,
      expenses: state.expenses,
      habits: state.habits,
      ingredients: state.ingredients,
      meals: state.meals,
      settings: state.settings,
      exportDate: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `life-department-backup-${format(new Date(), 'yyyy-MM-dd')}.json`;
    a.click();
    URL.revokeObjectURL(url);
    addToast('success', 'Data exported');
  };

  const handleImportData = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target?.result as string);
        // In a real app, you'd validate and import the data
        addToast('success', 'Data imported (demo - not actually applied)');
      } catch {
        addToast('error', 'Invalid file format');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleResetData = () => {
    if (confirm('This will delete ALL your data. Are you sure?')) {
      if (confirm('This cannot be undone. Really delete everything?')) {
        clearAllData();
        addToast('success', 'All data cleared');
      }
    }
  };

  const handleLoadDemo = () => {
    if (confirm('This will replace your current data with demo data. Continue?')) {
      loadDemoData();
      addToast('success', 'Demo data loaded');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center gap-3"
      >
        <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ backgroundColor: 'rgba(139, 92, 246, 0.1)' }}>
          <Bot size={24} className="text-primary-600" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
          <p className="text-gray-600">Configure your Life Department experience</p>
        </div>
      </motion.div>

      {/* Tab Navigation */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="card p-1"
      >
        <div className="flex gap-1 overflow-x-auto">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-medium transition-all whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
              }`}
            >
              <tab.icon size={18} />
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      </motion.div>

      {/* Tab Content */}
      <AnimatePresence mode="wait">
        {/* General Tab */}
        {activeTab === 'general' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-6"
          >
            <SettingsSection title="Profile" icon={User}>
              <div className="flex items-center gap-4">
                <div className="w-20 h-20 rounded-2xl flex items-center justify-center text-3xl flex-shrink-0" style={{ backgroundColor: 'rgba(139, 92, 246, 0.1)' }}>
                  <span role="img">{CHARACTERS['boss-bot'].avatar}</span>
                </div>
                <div className="flex-1">
                  <label className="label">Your Name</label>
                  <input
                    type="text"
                    value={newUserName}
                    onChange={(e) => setNewUserName(e.target.value)}
                    className="input"
                    placeholder="Department Head"
                  />
                  <button onClick={handleSaveProfile} className="btn-primary mt-3">
                    Save Changes
                  </button>
                </div>
              </div>
              <div className="mt-4 pt-4 border-t border-gray-100">
                <p className="text-sm text-gray-500">Role: Chief Life Officer</p>
                <p className="text-sm text-gray-500">Member since: {user?.createdAt ? format(parseISO(user.createdAt), 'MMMM d, yyyy') : 'Today'}</p>
              </div>
            </SettingsSection>

            <SettingsSection title="Notifications" icon={Bell}>
              <SettingToggle
                label="Push Notifications"
                description="Receive notifications about tasks, habits, and meetings"
                checked={user?.preferences?.notifications ?? true}
                onChange={(checked) => updateSettings({ notifications: checked })}
              />
              <SettingToggle
                label="Character Voice"
                description="Enable text-to-speech for character responses"
                checked={user?.preferences?.characterVoice ?? false}
                onChange={(checked) => updateSettings({ characterVoice: checked })}
              />
              <SettingToggle
                label="Auto-save"
                description="Automatically save changes as you type"
                checked={user?.preferences?.autoSave ?? true}
                onChange={(checked) => updateSettings({ autoSave: checked })}
              />
            </SettingsSection>

            <SettingsSection title="Language & Region" icon={Info}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="label">Language</label>
                  <select className="input" defaultValue={settings.language}>
                    <option value="en">English</option>
                    <option value="es">Spanish</option>
                    <option value="fr">French</option>
                    <option value="de">German</option>
                    <option value="ja">Japanese</option>
                  </select>
                </div>
                <div>
                  <label className="label">Timezone</label>
                  <select className="input" defaultValue={settings.timezone}>
                    <option value="America/Los_Angeles">Pacific Time (US & Canada)</option>
                    <option value="America/New_York">Eastern Time (US & Canada)</option>
                    <option value="Europe/London">London</option>
                    <option value="Europe/Paris">Paris</option>
                    <option value="Asia/Tokyo">Tokyo</option>
                  </select>
                </div>
              </div>
            </SettingsSection>
          </motion.div>
        )}

        {/* Appearance Tab */}
        {activeTab === 'appearance' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-6"
          >
            <SettingsSection title="Theme" icon={Palette}>
              <div className="grid grid-cols-3 gap-4">
                {[
                  { id: 'light', label: 'Light', icon: Sun, desc: 'Clean and bright' },
                  { id: 'dark', label: 'Dark', icon: Moon, desc: 'Easy on the eyes' },
                  { id: 'system', label: 'System', icon: Sparkles, desc: 'Follows OS setting' },
                ].map(theme => (
                  <button
                    key={theme.id}
                    className={`p-4 rounded-xl border-2 transition-all text-left ${
                      settings.aiProvider === theme.id
                        ? 'border-primary-500 bg-primary-50'
                        : 'border-gray-200 hover:border-primary-300'
                    }`}
                    onClick={() => updateSettings({ aiProvider: theme.id as any })}
                  >
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: settings.aiProvider === theme.id ? '#8b5cf6' : '#f1f5f9' }}>
                        <theme.icon size={20} className={settings.aiProvider === theme.id ? 'text-white' : 'text-gray-500'} />
                      </div>
                      <span className="font-medium text-gray-900">{theme.label}</span>
                    </div>
                    <p className="text-sm text-gray-500">{theme.desc}</p>
                  </button>
                ))}
              </div>
            </SettingsSection>

            <SettingsSection title="Display" icon={Eye}>
              <SettingToggle
                label="Compact Mode"
                description="Reduce spacing for more content on screen"
                checked={false}
                onChange={() => {}}
              />
              <SettingToggle
                label="Show Character Animations"
                description="Enable animated character interactions"
                checked={true}
                onChange={() => {}}
              />
              <SettingToggle
                label="Reduce Motion"
                description="Minimize animations for accessibility"
                checked={false}
                onChange={() => {}}
              />
            </SettingsSection>
          </motion.div>
        )}

        {/* AI Tab */}
        {activeTab === 'ai' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-6"
          >
            <SettingsSection title="AI Provider" icon={Bot}>
              <div className="space-y-3">
                {[
                  { id: 'demo', label: 'Demo Mode', desc: 'Simulated responses (no API key needed)', icon: Sparkles },
                  { id: 'openai', label: 'OpenAI', desc: 'GPT-4o, GPT-4o-mini', icon: Bot },
                  { id: 'anthropic', label: 'Anthropic', desc: 'Claude 3.5 Sonnet, Haiku', icon: Bot },
                ].map(provider => (
                  <button
                    key={provider.id}
                    className={`w-full p-4 rounded-xl border-2 transition-all text-left flex items-center gap-4 ${
                      settings.aiProvider === provider.id
                        ? 'border-primary-500 bg-primary-50'
                        : 'border-gray-200 hover:border-primary-300'
                    }`}
                    onClick={() => updateSettings({ aiProvider: provider.id as any })}
                  >
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: settings.aiProvider === provider.id ? '#8b5cf6' : '#f1f5f9' }}>
                      <provider.icon size={20} className={settings.aiProvider === provider.id ? 'text-white' : 'text-gray-500'} />
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-gray-900">{provider.label}</p>
                      <p className="text-sm text-gray-500">{provider.desc}</p>
                    </div>
                    {settings.aiProvider === provider.id && (
                      <div className="w-5 h-5 rounded-full border-2 flex items-center justify-center text-primary-500 border-primary-500">
                        <Check size={10} />
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </SettingsSection>

            <SettingsSection title="API Configuration" icon={Key}>
              <div className="space-y-4">
                <div>
                  <label className="label">API Key</label>
                  <div className="flex gap-2">
                    <input
                      type={showApiKey ? 'text' : 'password'}
                      value={apiKey}
                      onChange={(e) => setApiKey(e.target.value)}
                      className="input flex-1"
                      placeholder="sk-... or sk-ant-..."
                    />
                    <button
                      onClick={() => setShowApiKey(!showApiKey)}
                      className="btn-secondary"
                      aria-label={showApiKey ? 'Hide API key' : 'Show API key'}
                    >
                      {showApiKey ? <EyeOff size={20} /> : <Eye size={20} />}
                    </button>
                  </div>
                  <p className="text-sm text-gray-500 mt-1">
                    Your API key is stored locally in your browser and never sent to our servers.
                  </p>
                </div>

                <div>
                  <label className="label">Model</label>
                  <select
                    value={settings.model}
                    onChange={(e) => updateSettings({ model: e.target.value })}
                    className="input"
                  >
                    <option value="gpt-4o-mini">GPT-4o Mini (Fast, Cheap)</option>
                    <option value="gpt-4o">GPT-4o (Best Quality)</option>
                    <option value="claude-3-5-sonnet">Claude 3.5 Sonnet</option>
                    <option value="claude-3-5-haiku">Claude 3.5 Haiku (Fast)</option>
                  </select>
                </div>

                <button onClick={handleSaveAI} className="btn-primary" disabled={settings.aiProvider === 'demo'}>
                  Save AI Settings
                </button>
              </div>
            </SettingsSection>

            <SettingsSection title="Character Personalities" icon={Sparkles}>
              <p className="text-gray-500 mb-4">Each character has a unique personality. In demo mode, responses are simulated with their distinct voices.</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                {(Object.keys(CHARACTERS) as CharacterId[]).map(charId => {
                  const char = CHARACTERS[charId];
                  return (
                    <div key={charId} className="p-3 rounded-xl border border-gray-100 hover:border-primary-200 transition-colors" style={{ borderLeftColor: char.color }}>
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-xl" role="img">{char.avatar}</span>
                        <span className="font-medium text-gray-900">{char.name}</span>
                      </div>
                      <p className="text-sm text-gray-500">{char.role}</p>
                      <p className="text-xs text-gray-400 mt-2 italic">"{char.catchphrases[0]}"</p>
                    </div>
                  );
                })}
              </div>
            </SettingsSection>
          </motion.div>
        )}

        {/* Data Tab */}
        {activeTab === 'data' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-6"
          >
            <SettingsSection title="Export Data" icon={Download}>
              <p className="text-gray-500 mb-4">Download a complete backup of all your Life Department data as a JSON file.</p>
              <button onClick={handleExportData} className="btn-primary">
                <Download size={18} />
                <span>Export All Data</span>
              </button>
            </SettingsSection>

            <SettingsSection title="Import Data" icon={Upload}>
              <p className="text-gray-500 mb-4">Restore your data from a previously exported JSON file.</p>
              <label className="btn-secondary cursor-pointer">
                <Upload size={18} />
                <span>Choose File</span>
                <input type="file" accept=".json" onChange={handleImportData} className="hidden" />
              </label>
            </SettingsSection>

            <SettingsSection title="Demo Data" icon={Sparkles}>
              <p className="text-gray-500 mb-4">Load sample data to explore all features of Life Department.</p>
              <button onClick={handleLoadDemo} className="btn-secondary">
                <Sparkles size={18} />
                <span>Load Demo Data</span>
              </button>
            </SettingsSection>

            <SettingsSection title="Danger Zone" icon={Trash2} variant="danger">
              <p className="text-gray-500 mb-4">These actions are irreversible. Please be careful.</p>
              <button onClick={handleResetData} className="btn-danger">
                <Trash2 size={18} />
                <span>Delete All Data</span>
              </button>
            </SettingsSection>
          </motion.div>
        )}

        {/* About Tab */}
        {activeTab === 'about' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-6"
          >
            <SettingsSection title="About Life Department" icon={Info}>
              <div className="text-center py-8">
                <div className="w-20 h-20 rounded-2xl flex items-center justify-center mx-auto mb-4" style={{ backgroundColor: 'rgba(139, 92, 246, 0.1)' }}>
                  <Bot size={40} className="text-primary-600" />
                </div>
                <h2 className="text-2xl font-bold text-gray-900 mb-2">LIFE DEPARTMENT</h2>
                <p className="text-gray-600 mb-4">Your life is a mess. We have a department for that.</p>
                <p className="text-sm text-gray-500">Version 1.0.0 (Demo)</p>
              </div>
            </SettingsSection>

            <SettingsSection title="The Team" icon={Users}>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                {(Object.keys(CHARACTERS) as CharacterId[]).map(charId => {
                  const char = CHARACTERS[charId];
                  return (
                    <div key={charId} className="p-4 rounded-xl text-center" style={{ backgroundColor: `${char.color}10`, borderColor: `${char.color}30` }}>
                      <div className="w-16 h-16 rounded-2xl flex items-center justify-center text-3xl mx-auto mb-3" style={{ backgroundColor: `${char.color}20` }}>
                        <span role="img">{char.avatar}</span>
                      </div>
                      <h4 className="font-bold text-gray-900">{char.name}</h4>
                      <p className="text-sm text-gray-500">{char.role}</p>
                    </div>
                  );
                })}
              </div>
            </SettingsSection>

            <SettingsSection title="Tech Stack" icon={Shield}>
              <div className="flex flex-wrap gap-2">
                {['React 18', 'TypeScript', 'Tailwind CSS', 'Three.js', 'React Three Fiber', 'Framer Motion', 'Zustand', 'Recharts', 'date-fns', 'Lucide React'].map(tech => (
                  <span key={tech} className="px-3 py-1 rounded-full text-sm font-medium" style={{ backgroundColor: '#f1f5f9', color: '#475569' }}>
                    {tech}
                  </span>
                ))}
              </div>
            </SettingsSection>

            <SettingsSection title="Credits" icon={Info}>
              <div className="space-y-2 text-sm text-gray-600">
                <p>Built with ❤️ for the hackathon</p>
                <p>Characters designed for Life Department</p>
                <p>Icons by <a href="https://lucide.dev" target="_blank" rel="noopener" className="text-primary-600 hover:underline">Lucide</a></p>
                <p>Fonts: <a href="https://fonts.google.com/specimen/Inter" target="_blank" rel="noopener" className="text-primary-600 hover:underline">Inter</a> & <a href="https://fonts.google.com/specimen/Poppins" target="_blank" rel="noopener" className="text-primary-600 hover:underline">Poppins</a></p>
              </div>
            </SettingsSection>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

// Helper Components
interface SettingsSectionProps {
  title: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  children: React.ReactNode;
  variant?: 'default' | 'danger';
}

const SettingsSection: React.FC<SettingsSectionProps> = ({ title, icon: Icon, children, variant = 'default' }) => (
  <motion.div
    className={`card p-6 ${variant === 'danger' ? 'border-red-100' : ''}`}
  >
    <div className="flex items-center gap-3 mb-5">
      <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: variant === 'danger' ? 'rgba(239, 68, 68, 0.1)' : 'rgba(139, 92, 246, 0.1)' }}>
        <Icon size={20} className={variant === 'danger' ? 'text-red-600' : 'text-primary-600'} />
      </div>
      <h2 className="text-lg font-bold text-gray-900">{title}</h2>
    </div>
    {children}
  </motion.div>
);

interface SettingToggleProps {
  label: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

const SettingToggle: React.FC<SettingToggleProps> = ({ label, description, checked, onChange }) => (
  <div className="flex items-center justify-between py-3 border-b border-gray-100 last:border-0">
    <div className="flex-1">
      <p className="font-medium text-gray-900">{label}</p>
      <p className="text-sm text-gray-500">{description}</p>
    </div>
    <button
      onClick={() => onChange(!checked)}
      className={`relative w-11 h-6 rounded-full transition-colors ${checked ? 'bg-primary-500' : 'bg-gray-200'}`}
      aria-label={checked ? `Disable ${label}` : `Enable ${label}`}
    >
      <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-5' : 'translate-x-0.5'}`} />
    </button>
  </div>
);

import { format, parseISO } from 'date-fns';