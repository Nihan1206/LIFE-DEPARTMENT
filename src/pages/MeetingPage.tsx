'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Users, X, CheckCircle, AlertCircle, TrendingUp, Target,
  MessageSquare, RefreshCw, Clock, Download, Share2,
  ChevronLeft, ChevronRight, Play, Pause, SkipBack, SkipForward
} from 'lucide-react';
import { format } from 'date-fns';
import { useAppStore } from '../store/useAppStore';
import { CHARACTERS, CharacterId } from '../data/characters';
import { generateDepartmentMeeting, getContextualMessage } from '../services/aiService';
import type { DepartmentMeeting, MeetingActionItem } from '../types';
import { useToast } from '../components/ui/Toast';

export const MeetingPage: React.FC = () => {
  const { addToast } = useToast();
  const { getDashboardData, meetings, addMeeting, addNotification } = useAppStore();
  const [meetingData, setMeetingData] = useState<any>(null);
  const [meetingLoading, setMeetingLoading] = useState(false);
  const [meetingHistory, setMeetingHistory] = useState<DepartmentMeeting[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [showActionPlan, setShowActionPlan] = useState(false);

  const dashboard = getDashboardData();
  const steps = ['participants', 'discussion', 'action-plan', 'summary'];

  useEffect(() => {
    setMeetingHistory(meetings.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
  }, [meetings]);

  const handleStartMeeting = async () => {
    setMeetingLoading(true);
    setCurrentStep(0);
    setShowActionPlan(false);
    try {
      const result = await generateDepartmentMeeting({
        userData: dashboard,
        triggerReason: 'User initiated from meeting page',
      });
      setMeetingData(result);
      setIsPlaying(true);

      // Auto-advance through steps
      const advanceSteps = async () => {
        for (let i = 1; i < steps.length; i++) {
          await new Promise(resolve => setTimeout(resolve, 3000));
          if (!isPlaying) break;
          setCurrentStep(i);
        }
        setShowActionPlan(true);
        setIsPlaying(false);
      };
      advanceSteps();

      // Save meeting
      const newMeeting: DepartmentMeeting = {
        id: `meeting-${Date.now()}`,
        triggeredBy: 'user',
        participants: result.participants,
        actionPlan: result.actionPlan,
        summary: result.summary,
        createdAt: new Date().toISOString(),
      };
      addMeeting(newMeeting);

      // Add notification
      addNotification({
        type: 'meeting',
        title: 'Department Meeting Complete',
        message: 'Your team has created an action plan for today.',
        characterId: 'boss-bot',
        actionUrl: '/meeting',
      });

      addToast('success', 'Department meeting complete!');
    } catch (error) {
      addToast('error', 'Failed to start meeting');
    } finally {
      setMeetingLoading(false);
    }
  };

  const handlePause = () => setIsPlaying(!isPlaying);
  const handleRestart = () => handleStartMeeting();
  const handleNextStep = () => setCurrentStep(Math.min(currentStep + 1, steps.length - 1));
  const handlePrevStep = () => setCurrentStep(Math.max(currentStep - 1, 0));

  const participantOrder = ['sloth', 'penny', 'brocc', 'chef-chaos', 'boss-bot'] as CharacterId[];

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
            <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ backgroundColor: 'rgba(139, 92, 246, 0.1)' }}>
              <Users size={24} className="text-primary-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Department Meeting</h1>
              <p className="text-gray-600">All five characters discuss your life data and create an action plan</p>
            </div>
          </div>
          <p className="text-gray-500 italic">"Thank you for this productive chaos. Here is today's action plan."</p>
        </div>
        <button
          onClick={handleStartMeeting}
          disabled={meetingLoading}
          className="btn-primary px-8 py-3 text-lg"
        >
          {meetingLoading ? (
            <>
              <Loader2 size={20} className="animate-spin" />
              <span>Starting Meeting...</span>
            </>
          ) : meetingData ? (
            <>
              <RefreshCw size={20} />
              <span>New Meeting</span>
            </>
          ) : (
            <>
              <Play size={20} />
              <span>Start Meeting</span>
            </>
          )}
        </button>
      </motion.div>

      {/* Progress Indicator */}
      {meetingData && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="card p-4"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              {steps.map((step, index) => (
                <div key={step} className="flex items-center gap-2">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-all ${
                    index < currentStep ? 'bg-primary-500 text-white' :
                    index === currentStep ? 'bg-primary-100 text-primary-600 ring-2 ring-primary-500' :
                    'bg-gray-100 text-gray-400'
                  }`}>
                    {index < currentStep ? <CheckCircle size={16} /> : index + 1}
                  </div>
                  <span className={`text-sm font-medium hidden sm:block ${index <= currentStep ? 'text-gray-900' : 'text-gray-400'}`}>
                    {step === 'participants' ? 'Team' : step === 'discussion' ? 'Discussion' : step === 'action-plan' ? 'Actions' : 'Summary'}
                  </span>
                  {index < steps.length - 1 && (
                    <div className={`w-16 h-0.5 rounded hidden sm:block ${index < currentStep ? 'bg-primary-500' : 'bg-gray-100'}`} />
                  )}
                </div>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handlePrevStep}
                disabled={currentStep === 0}
                className="p-2 rounded-lg hover:bg-gray-100 transition-colors text-gray-500 disabled:opacity-50"
              >
                <ChevronLeft size={20} />
              </button>
              <button
                onClick={handlePause}
                className="btn-secondary"
              >
                {isPlaying ? <Pause size={20} /> : <Play size={20} />}
              </button>
              <button
                onClick={handleNextStep}
                disabled={currentStep === steps.length - 1}
                className="p-2 rounded-lg hover:bg-gray-100 transition-colors text-gray-500 disabled:opacity-50"
              >
                <ChevronRight size={20} />
              </button>
            </div>
          </div>
        </motion.div>
      )}

      {/* Meeting Content */}
      {meetingData ? (
        <AnimatePresence mode="wait">
          {/* Step 1: Participants */}
          {currentStep === 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-4"
            >
              <h2 className="text-xl font-bold text-gray-900">Meeting Participants</h2>
              <p className="text-gray-500">Your life management team has assembled</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                {participantOrder.map((charId, index) => (
                  <motion.div
                    key={charId}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className="card p-4 text-center hover:shadow-lg transition-shadow"
                    style={{ borderColor: `${CHARACTERS[charId].color}30` }}
                  >
                    <div className="w-16 h-16 rounded-2xl flex items-center justify-center text-3xl mx-auto mb-3" style={{ backgroundColor: `${CHARACTERS[charId].color}15` }}>
                      <span role="img">{CHARACTERS[charId].avatar}</span>
                    </div>
                    <h3 className="font-bold text-gray-900">{CHARACTERS[charId].name}</h3>
                    <p className="text-sm text-gray-500 mb-2">{CHARACTERS[charId].role}</p>
                    <span className="px-2 py-1 rounded-full text-xs font-medium" style={{ backgroundColor: `${CHARACTERS[charId].color}20`, color: CHARACTERS[charId].color }}>
                      {CHARACTERS[charId].department === 'coordinator' ? 'Coordinator' : 'Department Head'}
                    </span>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}

          {/* Step 2: Discussion */}
          {currentStep === 1 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              <h2 className="text-xl font-bold text-gray-900">Department Discussion</h2>
              <p className="text-gray-500">Each department reviews your data and shares their perspective</p>

              <div className="space-y-4">
                {meetingData.participants.map((participant: any, index: number) => {
                  const char = CHARACTERS[participant.characterId as CharacterId];
                  return (
                    <motion.div
                      key={index}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.2 }}
                      className="relative"
                      style={{ backgroundColor: `${char.color}10`, borderColor: `${char.color}30` }}
                    >
                      <div className="flex gap-4 p-5">
                        <div className="w-12 h-12 rounded-xl flex items-center justify-center text-xl flex-shrink-0" style={{ backgroundColor: `${char.color}20` }}>
                          <span role="img">{char.avatar}</span>
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <span className="font-bold text-gray-900">{char.name}</span>
                            <span className="text-xs px-2 py-0.5 rounded" style={{ backgroundColor: `${char.color}20`, color: char.color }}>
                              {char.role}
                            </span>
                            <ReactionBadge reaction={participant.reaction} />
                          </div>
                          <p className="text-gray-700 leading-relaxed">{participant.message}</p>
                        </div>
                      </div>
                      {/* Contextual data badge */}
                      <div className="absolute top-4 right-4 hidden sm:block">
                        <ContextualBadge characterId={participant.characterId} dashboard={dashboard} />
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* Step 3: Action Plan */}
          {currentStep === 2 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold text-gray-900">Action Plan</h2>
                  <p className="text-gray-500">Prioritized recommendations from your team</p>
                </div>
                <div className="flex items-center gap-2">
                  <button className="btn-secondary text-sm">
                    <Download size={16} /> Export
                  </button>
                  <button className="btn-secondary text-sm">
                    <Share2 size={16} /> Share
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                {meetingData.actionPlan.map((item: MeetingActionItem, index: number) => {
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
                      key={index}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.1 }}
                      className={`p-5 rounded-xl border ${pc.border} ${pc.bg} flex gap-4`}
                    >
                      <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ backgroundColor: `${char.color}20` }}>
                        <span role="img" className="text-lg">{char.avatar}</span>
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-bold text-gray-900">{item.title}</span>
                          <span className="text-xs px-2 py-0.5 rounded" style={{ backgroundColor: `${char.color}20`, color: char.color }}>
                            {char.name}
                          </span>
                          <span className={`text-xs px-2 py-0.5 rounded ${pc.text}`} style={{ backgroundColor: `${pc.text.replace('text-', 'bg-').replace('700', '100')}` }}>
                            {item.priority.toUpperCase()}
                          </span>
                        </div>
                        <p className="text-sm text-gray-600 mb-2">{item.description}</p>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500">
                          {item.dueDate && (
                            <span className="flex items-center gap-1">
                              <Clock size={12} /> Due {format(parseISO(item.dueDate), 'MMM d')}
                            </span>
                          )}
                          <span className="flex items-center gap-1">
                            <Target size={12} /> #{index + 1} Priority
                          </span>
                        </div>
                      </div>
                      <Icon size={24} className={pc.text} />
                    </motion.div>
                  );
                })}
              </div>

              {/* Suggested Order */}
              <div className="card p-5" style={{ backgroundColor: '#f8fafc', borderColor: '#e2e8f0' }}>
                <h3 className="font-bold text-gray-900 mb-3 flex items-center gap-2">
                  <Target size={20} className="text-primary-600" />
                  Suggested Execution Order
                </h3>
                <ol className="space-y-2">
                  {meetingData.actionPlan.map((item: MeetingActionItem, index: number) => (
                    <li key={index} className="flex items-center gap-3 p-3 rounded-lg bg-white">
                      <span className="w-6 h-6 rounded-full flex items-center justify-center text-sm font-bold text-white flex-shrink-0" style={{ backgroundColor: '#8b5cf6' }}>
                        {index + 1}
                      </span>
                      <span className="font-medium text-gray-900">{item.title}</span>
                      <span className="text-sm text-gray-500 ml-auto">by {CHARACTERS[item.assignedTo as CharacterId].name}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </motion.div>
          )}

          {/* Step 4: Summary */}
          {currentStep === 3 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              <h2 className="text-xl font-bold text-gray-900">Meeting Summary</h2>
              <div className="card p-6" style={{ backgroundColor: '#f8fafc', borderColor: '#e2e8f0' }}>
                <p className="text-gray-700 text-lg leading-relaxed">{meetingData.summary}</p>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard label="Action Items" value={meetingData.actionPlan.length} icon={Target} color="#8b5cf6" />
                <StatCard label="Urgent" value={meetingData.actionPlan.filter((a: any) => a.priority === 'urgent').length} icon={AlertCircle} color="#ef4444" />
                <StatCard label="High Priority" value={meetingData.actionPlan.filter((a: any) => a.priority === 'high').length} icon={TrendingUp} color="#f97316" />
                <StatCard label="Departments" value={new Set(meetingData.actionPlan.map((a: any) => a.assignedTo)).size} icon={Users} color="#22c55e" />
              </div>

              {/* Boss Bot Final Message */}
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="card p-6 text-center" style={{ backgroundColor: 'rgba(139, 92, 246, 0.05)', borderColor: 'rgba(139, 92, 246, 0.3)' }}
              >
                <div className="w-16 h-16 rounded-2xl flex items-center justify-center text-3xl mx-auto mb-4" style={{ backgroundColor: 'rgba(139, 92, 246, 0.1)' }}>
                  <span role="img">{CHARACTERS['boss-bot'].avatar}</span>
                </div>
                <p className="text-gray-700 italic text-lg">"Thank you for this productive chaos. Here is today's action plan. Execute it."</p>
                <p className="text-sm text-gray-500 mt-2">— {CHARACTERS['boss-bot'].name}, Chief Coordinator</p>
              </motion.div>

              <div className="flex justify-center gap-4">
                <button onClick={handleRestart} className="btn-primary">
                  <RefreshCw size={18} /> New Meeting
                </button>
                <button onClick={() => setCurrentStep(2)} className="btn-secondary">
                  <ChevronLeft size={18} /> Review Actions
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="card p-12 text-center"
        >
          <div className="w-24 h-24 rounded-2xl flex items-center justify-center mx-auto mb-6" style={{ backgroundColor: 'rgba(139, 92, 246, 0.1)' }}>
            <Users size={48} className="text-primary-600" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">No Meeting Yet</h2>
          <p className="text-gray-500 mb-8 max-w-md mx-auto">
            Start a department meeting to have all five characters analyze your life data and create a coordinated action plan.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <button onClick={handleStartMeeting} className="btn-primary px-8 py-3 text-lg">
              <Play size={20} />
              <span>Start First Meeting</span>
            </button>
            <Link to="/dashboard" className="btn-secondary px-8 py-3">
              <ChevronLeft size={18} />
              <span>Back to Dashboard</span>
            </Link>
          </div>
        </motion.div>
      )}

      {/* Meeting History */}
      {meetingHistory.length > 0 && (
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <h2 className="text-xl font-bold text-gray-900 mb-4">Meeting History</h2>
          <div className="space-y-3">
            {meetingHistory.slice(0, 5).map((meeting, index) => (
              <motion.div
                key={meeting.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                className="card p-4 hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: 'rgba(139, 92, 246, 0.1)' }}>
                      <Users size={20} className="text-primary-600" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">Department Meeting</p>
                      <p className="text-sm text-gray-500">
                        {format(parseISO(meeting.createdAt), 'MMM d, yyyy HH:mm')} • {meeting.actionPlan.length} actions
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-500">
                    <span className="px-2 py-0.5 rounded" style={{ backgroundColor: '#fef3c7', color: '#f59e0b' }}>
                      {meeting.triggeredBy}
                    </span>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.section>
      )}
    </div>
  );
};

// Helper Components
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

interface ContextualBadgeProps {
  characterId: string;
  dashboard: any;
}

const ContextualBadge: React.FC<ContextualBadgeProps> = ({ characterId, dashboard }) => {
  let text = '';
  let icon: React.ReactNode = null;
  let color = '#64748b';

  switch (characterId) {
    case 'sloth':
      text = `${dashboard.tasks.pending} tasks pending`;
      icon = <AlertCircle size={12} />;
      color = dashboard.tasks.overdue > 0 ? '#ef4444' : '#f97316';
      break;
    case 'penny':
      text = `${Math.round(dashboard.finance.budgetPercentage)}% budget used`;
      icon = <AlertCircle size={12} />;
      color = dashboard.finance.budgetPercentage > 80 ? '#ef4444' : '#22c55e';
      break;
    case 'brocc':
      text = `${dashboard.health.habitsCompleted}/${dashboard.health.habitsTotal} habits done`;
      icon = <CheckCircle size={12} />;
      color = dashboard.health.exerciseToday ? '#22c55e' : '#f97316';
      break;
    case 'chef-chaos':
      text = `${dashboard.food.ingredientsExpiring} expiring`;
      icon = <AlertCircle size={12} />;
      color = dashboard.food.ingredientsExpiring > 0 ? '#ef4444' : '#ec4899';
      break;
    case 'boss-bot':
      text = 'Coordinating...';
      icon = <Users size={12} />;
      color = '#8b5cf6';
      break;
  }

  return (
    <div className="flex items-center gap-1 px-2 py-1 rounded text-xs" style={{ backgroundColor: `${color}15`, color }}>
      {icon} {text}
    </div>
  );
};

interface StatCardProps {
  label: string;
  value: number;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  color: string;
}

const StatCard: React.FC<StatCardProps> = ({ label, value, icon: Icon, color }) => (
  <div className="card p-4 text-center">
    <div className="w-10 h-10 rounded-xl flex items-center justify-center mx-auto mb-2" style={{ backgroundColor: `${color}15` }}>
      <Icon size={20} style={{ color }} />
    </div>
    <p className="text-2xl font-bold text-gray-900">{value}</p>
    <p className="text-sm text-gray-500">{label}</p>
  </div>
);

import { Link } from 'react-router-dom';
import { Loader2 } from 'lucide-react';