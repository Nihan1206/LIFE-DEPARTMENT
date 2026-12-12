'use client';

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Send, Mic, Volume2, VolumeX, Copy, Check } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { CHARACTERS, CharacterId, getCharacter } from '../../data/characters';
import { generateAIResponse, getContextualMessage } from '../../services/aiService';
import type { ChatMessage, MessageContext } from '../../types';
import { v4 as uuidv4 } from 'uuid';

interface CharacterPanelProps {
  characterId: CharacterId;
  onClose: () => void;
}

export const CharacterPanel: React.FC<CharacterPanelProps> = ({ characterId, onClose }) => {
  const character = getCharacter(characterId);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [context, setContext] = useState<MessageContext | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const { addMessage, getConversation, conversations } = useAppStore();

  // Load conversation history
  useEffect(() => {
    const conversation = getConversation(characterId);
    if (conversation) {
      setMessages(conversation.messages);
    } else {
      // Add initial greeting
      const greeting: ChatMessage = {
        id: uuidv4(),
        characterId,
        role: 'assistant',
        content: character.catchphrases[0],
        timestamp: new Date().toISOString(),
      };
      setMessages([greeting]);
    }
    loadContext();
  }, [characterId, getConversation]);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Load context from app data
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
    if (!input.trim() || isLoading) return;

    const userMessage: ChatMessage = {
      id: uuidv4(),
      characterId,
      role: 'user',
      content: input.trim(),
      timestamp: new Date().toISOString(),
    };

    setMessages(prev => [...prev, userMessage]);
    const currentInput = input;
    setInput('');
    setIsLoading(true);

    try {
      const conversation = getConversation(characterId);
      const history = conversation?.messages || [];

      const response = await generateAIResponse({
        characterId,
        userMessage: currentInput,
        context: context!,
        conversationHistory: history,
      });

      const aiMessage: ChatMessage = {
        id: uuidv4(),
        characterId,
        role: 'assistant',
        content: response.content,
        timestamp: new Date().toISOString(),
      };

      setMessages(prev => [...prev, aiMessage]);

      // Save to store
      let convId = conversation?.id;
      if (!convId) {
        convId = useAppStore.getState().addConversation(characterId);
      }
      addMessage(convId, userMessage);
      addMessage(convId, aiMessage);
    } catch (error) {
      console.error('AI response error:', error);
      const errorMessage: ChatMessage = {
        id: uuidv4(),
        characterId,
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
  };

  const quickActions = getQuickActions(characterId);

  return (
    <motion.div
      initial={{ opacity: 0, x: 300, y: 100 }}
      animate={{ opacity: 1, x: 0, y: 0 }}
      exit={{ opacity: 0, x: 300, y: 100 }}
      className="fixed bottom-4 right-4 z-50 w-full max-w-md lg:max-w-lg h-[60vh] max-h-[70vh] flex flex-col"
      role="dialog"
      aria-label={`Chat with ${character.name}`}
    >
      {/* Panel */}
      <div className="flex-1 flex flex-col bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden">
        {/* Header */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-gray-100 bg-gradient-to-r from-primary-50 to-purple-50">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center text-2xl" style={{ backgroundColor: `${character.color}20` }}>
            <span role="img" aria-label={character.name}>{character.avatar}</span>
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-gray-900 truncate">{character.name}</h3>
              <span className="badge px-2 py-0.5 text-xs" style={{ backgroundColor: `${character.color}20`, color: character.color }}>
                {character.role}
              </span>
            </div>
            <p className="text-xs text-gray-500 truncate">{character.personality.split('.')[0]}.</p>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setVoiceEnabled(!voiceEnabled)}
              className="p-2 rounded-lg hover:bg-white/50 transition-colors"
              aria-label={voiceEnabled ? 'Disable voice' : 'Enable voice'}
            >
              {voiceEnabled ? <Volume2 size={18} className="text-primary-600" /> : <VolumeX size={18} className="text-gray-400" />}
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-lg hover:bg-white/50 transition-colors"
              aria-label="Close chat"
            >
              <X size={18} className="text-gray-500" />
            </button>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4" ref={messagesEndRef}>
          <AnimatePresence mode="popLayout">
            {messages.map((message, index) => (
              <motion.div
                key={message.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ delay: index * 0.05 }}
                className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div className={`max-w-[80%] ${message.role === 'user' ? 'text-right' : ''}`}>
                  {message.role === 'assistant' && (
                    <div className="flex items-start gap-2 mb-1">
                      <div className="w-6 h-6 rounded-lg flex items-center justify-center text-sm flex-shrink-0" style={{ backgroundColor: `${character.color}20` }}>
                        <span role="img">{character.avatar}</span>
                      </div>
                      <span className="text-xs font-medium text-gray-500 self-center">{character.name}</span>
                    </div>
                  )}
                  <div
                    className={`inline-block px-4 py-2.5 rounded-2xl ${
                      message.role === 'user'
                        ? 'bg-primary-500 text-white rounded-br-sm'
                        : 'bg-gray-100 text-gray-900 rounded-bl-sm'
                    }`}
                  >
                    <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                  </div>
                  <div className="flex items-center gap-1 mt-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <span className="text-xs text-gray-400">
                      {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                    {message.role === 'assistant' && (
                      <button
                        onClick={() => copyMessage(message.content)}
                        className="p-1 rounded hover:bg-gray-200 transition-colors"
                        aria-label="Copy message"
                      >
                        <Copy size={12} className="text-gray-400" />
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
          {isLoading && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex justify-start"
            >
              <div className="flex items-start gap-2">
                <div className="w-6 h-6 rounded-lg flex items-center justify-center text-sm flex-shrink-0" style={{ backgroundColor: `${character.color}20` }}>
                  <span role="img">{character.avatar}</span>
                </div>
                <div className="bg-gray-100 rounded-2xl rounded-bl-sm px-4 py-2.5">
                  <div className="flex gap-1">
                    <span className="w-2 h-2 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="w-2 h-2 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="w-2 h-2 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              </div>
            </motion.div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Quick Actions */}
        {quickActions.length > 0 && (
          <div className="px-4 py-2 border-t border-gray-100 bg-gray-50/50">
            <div className="flex flex-wrap gap-2">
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
            </div>
          </div>
        )}

        {/* Input */}
        <form onSubmit={handleSend} className="p-4 border-t border-gray-100 bg-white">
          <div className="flex items-end gap-2">
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              placeholder={`Ask ${character.name}...`}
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
              <Send size={20} />
            </button>
          </div>
          <p className="text-xs text-gray-400 text-center mt-2">
            Demo mode — AI responses are simulated. Add API key in Settings for real AI.
          </p>
        </form>
      </div>

      {/* Contextual message banner */}
      {context && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="fixed bottom-[calc(60vh+1rem)] right-4 max-w-md px-4 py-3 rounded-xl shadow-lg border border-gray-100 bg-white"
          style={{ boxShadow: '0 10px 40px rgba(0,0,0,0.15)' }}
        >
          <div className="flex items-start gap-2">
            <div className="w-8 h-8 rounded-xl flex items-center justify-center text-sm flex-shrink-0" style={{ backgroundColor: `${character.color}20` }}>
              <span role="img">{character.avatar}</span>
            </div>
            <p className="text-sm text-gray-700 pt-0.5">{getContextualMessage(characterId, context)}</p>
          </div>
        </motion.div>
      )}
    </motion.div>
  );
};

function getQuickActions(characterId: CharacterId): string[] {
  const actions: Record<CharacterId, string[]> = {
    'boss-bot': ['Start department meeting', 'Show daily summary', 'Prioritize my day', 'What should I focus on?'],
    sloth: ['Show my tasks', 'What should I do first?', 'Break down a task', 'Mark task complete'],
    penny: ['Show spending summary', 'Set budget', 'Add expense', 'How much left this month?'],
    brocc: ['Log water', 'Log exercise', 'Show habit streaks', 'Remind me to move'],
    'chef-chaos': ['Suggest meals', 'Show expiring ingredients', 'Add ingredient', 'Plan meals for week'],
  };
  return actions[characterId] || [];
}