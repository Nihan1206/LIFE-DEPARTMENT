'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Send, Mic, Volume2, VolumeX, Copy, Check, ChevronLeft, Sparkles, Loader2 } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { useToast } from '../components/ui/Toast';
import { CHARACTERS, CharacterId } from '../data/characters';
import { generateAIResponse, getContextualMessage } from '../services/aiService';
import type { ChatMessage, MessageContext } from '../types';
import { v4 as uuidv4 } from 'uuid';

export const ChatPage: React.FC = () => {
  const { characterId } = useParams<{ characterId: string }>();
  const character = characterId ? CHARACTERS[characterId as CharacterId] : null;
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [context, setContext] = useState<MessageContext | null>(null);
  const [showContext, setShowContext] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const { addMessage, getConversation, conversations, addConversation } = useAppStore();
  const { addToast } = useToast();

  // Load conversation history
  useEffect(() => {
    if (!characterId) return;
    const conversation = getConversation(characterId as CharacterId);
    if (conversation) {
      setMessages(conversation.messages);
    } else {
      const greeting: ChatMessage = {
        id: uuidv4(),
        characterId: characterId as CharacterId,
        role: 'assistant',
        content: character?.catchphrases[0] || 'Hello! How can I help you?',
        timestamp: new Date().toISOString(),
      };
      setMessages([greeting]);
    }
    loadContext();
  }, [characterId]);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const loadContext = () => {
    const state = useAppStore.getState();
    const dashboard = state.getDashboardData();
    setContext({
      tasks: dashboard.tasks.todayDue,
      expenses: state.expenses.slice(-10),
      habits: state.habits.filter(h => !h.archived),
      ingredients: state.ingredients.filter(i => !i.used && i.quantity > 0),
      summary: `Today: ${dashboard.tasks.pending} pending tasks, $${dashboard.finance.todaySpent} spent today, ${dashboard.health.habitsCompleted}/${dashboard.health.habitsTotal} habits done, ${dashboard.food.ingredientsExpiring} ingredients expiring soon.`,
    });
  };

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || isLoading || !characterId) return;

    const userMessage: ChatMessage = {
      id: uuidv4(),
      characterId: characterId as CharacterId,
      role: 'user',
      content: input.trim(),
      timestamp: new Date().toISOString(),
    };

    setMessages(prev => [...prev, userMessage]);
    const currentInput = input;
    setInput('');
    setIsLoading(true);

    try {
      const conversation = getConversation(characterId as CharacterId);
      const history = conversation?.messages || [];

      const response = await generateAIResponse({
        characterId: characterId as CharacterId,
        userMessage: currentInput,
        context: context!,
        conversationHistory: history,
      });

      const aiMessage: ChatMessage = {
        id: uuidv4(),
        characterId: characterId as CharacterId,
        role: 'assistant',
        content: response.content,
        timestamp: new Date().toISOString(),
      };

      setMessages(prev => [...prev, aiMessage]);

      const existingConv = conversation || { id: addConversation(characterId as CharacterId) };
      addMessage(existingConv.id, userMessage);
      addMessage(existingConv.id, aiMessage);

    } catch (error) {
      console.error('AI response error:', error);
      const errorMessage: ChatMessage = {
        id: uuidv4(),
        characterId: characterId as CharacterId,
        role: 'assistant',
        content: "I'm having trouble connecting right now. Try again in a moment?",
        timestamp: new Date().toISOString(),
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickAction = async (action: string) => {
    setInput(action);
    await handleSend();
  };

  const copyMessage = (content: string) => {
    navigator.clipboard.writeText(content);
    addToast('success', 'Copied to clipboard');
  };

  const quickActions = getQuickActions(characterId);

  return (
    <div className="h-[calc(100vh-200px)] min-h-[600px] flex flex-col">
      {/* Header */}
      <div className="flex items-center gap-4 p-4 border-b border-gray-100">
        <Link to="/office" className="p-2 rounded-lg hover:bg-gray-100 transition-colors">
          <ChevronLeft size={20} className="text-gray-500" />
        </Link>
        {character && (
          <>
            <div className="flex items-center gap-2">
              <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ backgroundColor: `${character.color}15` }}>
                <span role="img" aria-label={character.name}>{character.avatar}</span>
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900 truncate">{character.name}</h1>
                <p className="text-sm text-gray-500">{character.role}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setVoiceEnabled(!voiceEnabled)}
                className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
                aria-label="Voice"
              >
                {voiceEnabled ? <Volume2 size={20} className="text-primary-600" /> : <VolumeX size={20} className="text-gray-400" />}
              </button>
              <button
                onClick={() => setShowContext(!showContext)}
                className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
                aria-label="Toggle context"
              >
                <Sparkles size={20} className={showContext ? 'text-primary-600' : 'text-gray-400'} />
              </button>
              <button
                onClick={() => setContext(null)}
                className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
                aria-label="Clear context"
              >
                <X size={20} className="text-gray-500" />
              </button>
            </div>
          </>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4" ref={messagesEndRef}>
        {messages.map((message, index) => (
          <div
            key={message.id}
            className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div className={`max-w-[85%] ${message.role === 'user' ? 'text-right' : ''}`}>
              {message.role === 'assistant' && (
                <div className="flex items-start gap-2 mb-1">
                  <div className="w-7 h-7 rounded-xl flex items-center justify-center text-sm flex-shrink-0" style={{ backgroundColor: `${character?.color || '#8b5cf6'}15` }}>
                    <span role="img">{character?.avatar || '🤖'}</span>
                  </div>
                  <span className="text-xs font-medium text-gray-500 self-center pt-1">{character?.name || 'Assistant'}</span>
                </div>
              )}
              <div
                className={`inline-block px-4 py-3 rounded-2xl ${
                  message.role === 'user'
                    ? 'bg-primary-500 text-white rounded-br-sm'
                    : 'bg-gray-100 text-gray-900 rounded-bl-sm'
                }`}
              >
                <p className="text-sm whitespace-pre-wrap">{message.content}</p>
              </div>
              <div className="flex items-center gap-2 mt-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <span className="text-xs text-gray-400">
                  {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
                {message.role === 'assistant' && (
                  <button
                    onClick={() => copyMessage(message.content)}
                    className="p-1.5 rounded hover:bg-gray-200 transition-colors"
                    aria-label="Copy message"
                  >
                    <Copy size={14} className="text-gray-400" />
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex justify-start">
            <div className="flex items-start gap-2">
              <div className="w-7 h-7 rounded-xl flex items-center justify-center text-sm flex-shrink-0" style={{ backgroundColor: `${character?.color || '#8b5cf6'}15` }}>
                <span role="img">{character?.avatar || '🤖'}</span>
              </div>
              <div className="bg-gray-100 rounded-2xl rounded-bl-sm px-4 py-3">
                <div className="flex gap-1">
                  <div className="w-2 h-2 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                  <div className="w-2 h-2 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                  <div className="w-2 h-2 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div className="px-4 py-2 border-t border-gray-100 bg-gray-50">
        <div className="flex flex-wrap gap-2">
          {quickActions.length > 0 && (
            <>
              {quickActions.map((action) => (
                <button
                  key={action}
                  onClick={() => handleQuickAction(action)}
                  disabled={isLoading}
                  className="px-3 py-1.5 rounded-full text-xs font-medium text-gray-700 bg-white border border-gray-200 hover:border-primary-300 hover:text-primary-600 transition-all disabled:opacity-50"
                >
                  {action}
                </button>
              ))}
            </>
          )}
        </div>
      </div>

      {/* Input */}
      <form onSubmit={handleSend} className="p-4 border-t border-gray-100 bg-white">
        <div className="flex items-end gap-2">
          <input
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder={`Ask ${character?.name || 'the assistant'}...`}
            className="flex-1 px-4 py-3 rounded-2xl border border-gray-200 bg-gray-50 text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all resize-none min-h-[48px] max-h-32"
            rows={1}
            disabled={isLoading}
            aria-label="Message input"
          />
          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            className="btn-primary p-3 rounded-2xl disabled:opacity-50"
            aria-label="Send message"
          >
            {isLoading ? <Loader2 size={20} className="animate-spin" /> : <Send size={20} />}
          </button>
        </div>
        <p className="text-xs text-gray-400 text-center mt-2">
          Demo mode — AI responses are simulated. Add API key in Settings for real AI.
        </p>
      </form>

      {/* Context Banner */}
      {context && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="fixed bottom-[calc(100vh-200px+1rem)] right-4 max-w-md px-4 py-3 rounded-xl shadow-lg border border-gray-100 bg-white"
          style={{ boxShadow: '0 10px 40px rgba(0,0,0,0.15)', zIndex: 40 }}
        >
          <div className="flex items-start gap-1">
            <div className="w-8 h-8 rounded-xl flex items-center justify-center text-sm flex-shrink-0" style={{ backgroundColor: `${character?.color || '#8b5cf6'}15` }}>
              <span role="img">{character?.avatar || '🤖'}</span>
            </div>
            <p className="text-sm text-gray-700 pt-0.5">{getContextualMessage(characterId as CharacterId, context)}</p>
          </div>
        </motion.div>
      )}
    </div>
  );
};

function getQuickActions(characterId?: string): string[] {
  const actions: Record<CharacterId, string[]> = {
    'boss-bot': ['Start department meeting', 'Show daily summary', 'Prioritize my day', 'What should I focus on?'],
    sloth: ['Show my tasks', 'What should I do first?', 'Break down a task', 'Mark task complete'],
    penny: ['Show spending summary', 'Set budget', 'Add expense', 'How much left this month?'],
    brocc: ['Log water', 'Log exercise', 'Show habit streaks', 'Remind me to move'],
    'chef-chaos': ['Suggest meals', 'Show expiring ingredients', 'Add ingredient', 'Plan meals for week'],
  };
  return characterId ? actions[characterId as CharacterId] || [] : [];
}