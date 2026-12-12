import type { CharacterId, ChatMessage, MessageContext, AIRequest, AIResponse, MeetingRequest, MeetingActionItem } from '../types';
import { CHARACTERS } from '../data/characters';
import { useAppStore } from '../store/useAppStore';

// Demo responses for when AI is not available
const DEMO_RESPONSES: Record<CharacterId, string[]> = {
  'boss-bot': [
    "Welcome back. Your life management team has reviewed your activities. Unfortunately, the situation requires a meeting.",
    "I've analyzed your data across all departments. The verdict? You're busy but not productive. There's a difference.",
    "Your productivity is questionable, your spending is creative, your health is aspirational, and your fridge is optimistic. Shall we begin?",
    "Another day, another attempt at organization. I've coordinated a response. Try to keep up.",
    "The good news: you're alive. The bad news: your to-do list is longer than a CVS receipt. Let's prioritize.",
  ],
  sloth: [
    "You have pending tasks. I suggest we start with one. Maybe. Even Rome wasn't built in a day. Probably because they didn't have smartphones.",
    "Your deadline has officially become a historical event. Congratulations on making history.",
    "I'd help more, but I'm currently optimizing my nap schedule. It's a very rigorous process.",
    "Productivity is a marathon. And I'm the guy napping at mile one. But seriously, just do the first thing.",
    "You have 7 pending tasks. That's 6 more than ideal. Want me to hide the list so you feel better?",
  ],
  penny: [
    "I checked your expenses. Your wallet would like to speak to you privately. It's feeling neglected.",
    "Your budget was a suggestion apparently. We need to discuss this. Preferably before you're eating ramen for retirement.",
    "That purchase? Your future self just facepalmed. So did your compound interest.",
    "Money doesn't grow on trees. It grows in index funds. Which you don't have. Yet.",
    "You spent 40% of your budget on 'food'. Unless you're a competitive eater, we need to talk.",
  ],
  brocc: [
    "You haven't moved much today. Even your chair is getting tired of carrying you. Stand up. Stretch. Now.",
    "Your water bottle has been sitting untouched. It's starting to feel abandoned. Hydration isn't a suggestion. It's a lifestyle.",
    "Your body called. It said 'thank you' for that walk. Also 'more please.' Streaks are like plants. Water them daily or they die.",
    "Zero exercise today? Your muscles are filing a formal complaint. Even a 5-minute walk counts. Do it.",
    "Habit streak broken? So what. Start a new one. Champions aren't made in one day. They're made daily.",
  ],
  'chef-chaos': [
    "Why are you ordering food? There are ingredients in your kitchen waiting for their big moment. The tomatoes are practically auditioning.",
    "You have tomatoes, onions and eggs. Stop acting like your refrigerator is empty. That's a frittata waiting to happen.",
    "Those vegetables aren't getting younger. Neither are you. Cook them. Food waste is a tragedy. Your wallet agrees with me.",
    "Leftovers aren't leftovers. They're encore performances. Reheat with respect. The microwave is your stage.",
    "Your fridge called. It's feeling underappreciated. Also, that spinach expires tomorrow. Make something. Now.",
  ],
};

// Get relevant context for AI
function buildContext(): MessageContext {
  const state = useAppStore.getState();
  const dashboard = state.getDashboardData();

  return {
    tasks: dashboard.tasks.todayDue,
    expenses: state.expenses.slice(-10),
    habits: state.habits.filter(h => !h.archived),
    ingredients: state.ingredients.filter(i => !i.used && i.quantity > 0),
    summary: `Today: ${dashboard.tasks.pending} pending tasks, $${dashboard.finance.todaySpent} spent today, ${dashboard.health.habitsCompleted}/${dashboard.health.habitsTotal} habits done, ${dashboard.food.ingredientsExpiring} ingredients expiring soon.`,
  };
}

// Get conversation history
function getConversationHistory(characterId: CharacterId): ChatMessage[] {
  const state = useAppStore.getState();
  const conversation = state.conversations.find(c => c.characterId === characterId);
  return conversation?.messages.slice(-10) || [];
}

// Generate AI response (demo mode)
export async function generateAIResponse(request: AIRequest): Promise<AIResponse> {
  const settings = useAppStore.getState().settings;

  if (settings.aiProvider === 'demo' || !settings.apiKey) {
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 800 + Math.random() * 1200));

    const responses = DEMO_RESPONSES[request.characterId] || DEMO_RESPONSES['boss-bot'];
    const response = responses[Math.floor(Math.random() * responses.length)];

    return {
      content: response,
      characterId: request.characterId,
      suggestions: getSuggestionsForCharacter(request.characterId),
    };
  }

  // Real AI integration would go here
  // For now, fall back to demo
  return generateAIResponse({ ...request, characterId: request.characterId });
}

function getSuggestionsForCharacter(characterId: CharacterId): string[] {
  const suggestions: Record<CharacterId, string[]> = {
    'boss-bot': ['Start department meeting', 'Show daily summary', 'Prioritize my day', 'What should I focus on?'],
    sloth: ['Show my tasks', 'What should I do first?', 'Break down a task', 'Mark task complete'],
    penny: ['Show spending summary', 'Set budget', 'Add expense', 'How much left this month?'],
    brocc: ['Log water', 'Log exercise', 'Show habit streaks', 'Remind me to move'],
    'chef-chaos': ['Suggest meals', 'Show expiring ingredients', 'Add ingredient', 'Plan meals for week'],
  };
  return suggestions[characterId] || [];
}

// Department Meeting Generation
export async function generateDepartmentMeeting(request: MeetingRequest): Promise<{
  participants: Array<{ characterId: CharacterId; message: string; reaction?: string }>;
  actionPlan: MeetingActionItem[];
  summary: string;
}> {
  const settings = useAppStore.getState().settings;

  if (settings.aiProvider === 'demo' || !settings.apiKey) {
    await new Promise(resolve => setTimeout(resolve, 1500 + Math.random() * 1000));

    const { userData } = request;
    const dashboard = userData;

    // Generate character responses based on actual data
    const participants = [];

    // Sloth comments on tasks
    if (dashboard.tasks.pending > 0) {
      participants.push({
        characterId: 'sloth' as CharacterId,
        message: dashboard.tasks.overdue > 0
          ? `We have ${dashboard.tasks.overdue} overdue assignments. I suggest we panic. Or just do the first one. Panic takes energy.`
          : `We have ${dashboard.tasks.pending} pending assignments. I suggest we start with one. Even Rome wasn't built in a day.`,
        reaction: dashboard.tasks.overdue > 0 ? 'sarcastic' : 'amused',
      });
    } else {
      participants.push({
        characterId: 'sloth' as CharacterId,
        message: "No pending tasks? Suspicious. Either you're organized or you've given up. I'll assume the former.",
        reaction: 'amused',
      });
    }

    // Penny comments on finance
    if (dashboard.finance.budgetPercentage > 80) {
      participants.push({
        characterId: 'penny' as CharacterId,
        message: `Before panicking, can we discuss the spending situation? You're at ${Math.round(dashboard.finance.budgetPercentage)}% of your monthly budget. Your wallet is sending distress signals.`,
        reaction: 'concerned',
      });
    } else if (dashboard.finance.todaySpent > 50) {
      participants.push({
        characterId: 'penny' as CharacterId,
        message: `You spent $${dashboard.finance.todaySpent.toFixed(2)} today. That's... enthusiastic. Your budget is sweating.`,
        reaction: 'sarcastic',
      });
    } else {
      participants.push({
        characterId: 'penny' as CharacterId,
        message: `Financially speaking, you're behaving. For now. ${dashboard.finance.budgetRemaining.toFixed(2)} remaining this month. Don't make me regret saying that.`,
        reaction: 'agree',
      });
    }

    // Brocc comments on health
    if (!dashboard.health.exerciseToday) {
      participants.push({
        characterId: 'brocc' as CharacterId,
        message: `Nobody has exercised today. This office is becoming a furniture showroom. Even your chair is considering unionizing.`,
        reaction: 'concerned',
      });
    } else {
      participants.push({
        characterId: 'brocc' as CharacterId,
        message: `Someone actually moved today! ${dashboard.health.habitsCompleted}/${dashboard.health.habitsTotal} habits complete. Your body sent a thank-you note.`,
        reaction: 'amused',
      });
    }

    if (dashboard.health.waterIntake < dashboard.health.waterTarget * 0.5) {
      participants.push({
        characterId: 'brocc' as CharacterId,
        message: `Also, ${dashboard.health.waterIntake}/${dashboard.health.waterTarget} glasses of water. Your kidneys are filing a formal complaint.`,
        reaction: 'sarcastic',
      });
    }

    // Chef Chaos comments on food
    if (dashboard.food.ingredientsExpiring > 0) {
      participants.push({
        characterId: 'chef-chaos' as CharacterId,
        message: `Also, someone needs to use those ${dashboard.food.ingredientsExpiring} expiring ingredients before they retire. The vegetables have been rehearsing their final performance.`,
        reaction: 'concerned',
      });
    } else if (dashboard.food.suggestedMeals.length > 0) {
      participants.push({
        characterId: 'chef-chaos' as CharacterId,
        message: `Your kitchen is actually stocked! ${dashboard.food.suggestedMeals.length} meals possible with current ingredients. Stop ordering takeout like a civilian.`,
        reaction: 'amused',
      });
    } else {
      participants.push({
        characterId: 'chef-chaos' as CharacterId,
        message: `Your refrigerator is eerily empty. Are you eating air? Because that's not a food group I recognize.`,
        reaction: 'sarcastic',
      });
    }

    // Boss Bot summary and action plan
    const actionPlan: MeetingActionItem[] = [];

    // Priority task
    if (dashboard.tasks.todayDue.length > 0) {
      actionPlan.push({
        id: '1',
        type: 'task',
        priority: 'urgent',
        title: dashboard.tasks.todayDue[0].title,
        description: `Due today. ${dashboard.tasks.todayDue[0].description || 'No description'}`,
        assignedTo: 'sloth',
        dueDate: dashboard.tasks.todayDue[0].dueDate,
      });
    } else if (dashboard.tasks.pending > 0) {
      const topTask = dashboard.tasks.todayDue[0] || { title: 'Review pending tasks', description: '' };
      actionPlan.push({
        id: '1',
        type: 'task',
        priority: 'high',
        title: topTask.title || 'Review pending tasks',
        description: topTask.description || 'Pick the most important task and start',
        assignedTo: 'sloth',
      });
    }

    // Financial recommendation
    if (dashboard.finance.budgetPercentage > 80) {
      actionPlan.push({
        id: '2',
        type: 'finance',
        priority: 'high',
        title: 'Review spending - budget at ' + Math.round(dashboard.finance.budgetPercentage) + '%',
        description: `You've spent $${dashboard.finance.monthSpent.toFixed(2)} of $${(dashboard.finance.monthSpent + dashboard.finance.budgetRemaining).toFixed(2)}. Consider pausing non-essential purchases.`,
        assignedTo: 'penny',
      });
    } else {
      actionPlan.push({
        id: '2',
        type: 'finance',
        priority: 'low',
        title: 'Log today\'s expenses',
        description: `You've spent $${dashboard.finance.todaySpent.toFixed(2)} today. Keep tracking to stay on budget.`,
        assignedTo: 'penny',
      });
    }

    // Health recommendation
    if (!dashboard.health.exerciseToday) {
      actionPlan.push({
        id: '3',
        type: 'health',
        priority: 'high',
        title: 'Move your body - even 10 minutes',
        description: 'No exercise recorded today. A short walk, stretch, or bodyweight session counts.',
        assignedTo: 'brocc',
      });
    } else if (dashboard.health.waterIntake < dashboard.health.waterTarget) {
      actionPlan.push({
        id: '3',
        type: 'health',
        priority: 'medium',
        title: `Drink ${dashboard.health.waterTarget - dashboard.health.waterIntake} more glasses of water`,
        description: `Only ${dashboard.health.waterIntake}/${dashboard.health.waterTarget} glasses today. Hydration check.`,
        assignedTo: 'brocc',
      });
    } else {
      actionPlan.push({
        id: '3',
        type: 'health',
        priority: 'low',
        title: 'Maintain habit streaks',
        description: `Great work on ${dashboard.health.habitsCompleted} habits today. Keep the momentum.`,
        assignedTo: 'brocc',
      });
    }

    // Food recommendation
    if (dashboard.food.ingredientsExpiring > 0) {
      actionPlan.push({
        id: '4',
        type: 'food',
        priority: 'high',
        title: `Use ${dashboard.food.ingredientsExpiring} expiring ingredients`,
        description: 'Check expiring items and cook something before they go bad.',
        assignedTo: 'chef-chaos',
      });
    } else if (dashboard.food.mealPlanToday) {
      actionPlan.push({
        id: '4',
        type: 'food',
        priority: 'medium',
        title: 'Follow today\'s meal plan',
        description: 'You have a meal plan set. Stick to it and save money.',
        assignedTo: 'chef-chaos',
      });
    } else {
      actionPlan.push({
        id: '4',
        type: 'food',
        priority: 'medium',
        title: 'Plan tomorrow\'s meals',
        description: 'No meal plan for today. Use available ingredients to plan ahead.',
        assignedTo: 'chef-chaos',
      });
    }

    // Order recommendation
    actionPlan.push({
      id: '5',
      type: 'task',
      priority: 'medium',
      title: 'Complete tasks in priority order',
      description: '1. Urgent deadlines → 2. High priority → 3. Medium → 4. Low. One at a time.',
      assignedTo: 'sloth',
    });

    const summary = `Meeting complete. ${actionPlan.length} action items generated. Your team is disappointed but motivated. Execute the plan.`;

    return { participants, actionPlan, summary };
  }

  // Real AI integration would go here
  return generateDepartmentMeeting(request);
}

// Get character greeting
export function getCharacterGreeting(characterId: CharacterId): string {
  const character = CHARACTERS[characterId];
  const greetings = character.catchphrases;
  return greetings[Math.floor(Math.random() * greetings.length)];
}

// Get contextual character message
export function getContextualMessage(characterId: CharacterId, context: MessageContext): string {
  const dashboard = useAppStore.getState().getDashboardData();

  switch (characterId) {
    case 'sloth':
      if (dashboard.tasks.overdue > 0) {
        return `You have ${dashboard.tasks.overdue} overdue tasks. Your deadline has officially become a historical event.`;
      }
      if (dashboard.tasks.pending > 5) {
        return `You have ${dashboard.tasks.pending} pending tasks. I suggest we start with one. Even Rome wasn't built in a day.`;
      }
      if (dashboard.tasks.completed > dashboard.tasks.pending) {
        return `More tasks done than pending? Suspicious. But I'll allow it.`;
      }
      return `You have ${dashboard.tasks.pending} pending tasks. Want me to hide the list so you feel better?`;

    case 'penny':
      if (dashboard.finance.budgetPercentage > 100) {
        return `You're over budget by $${Math.abs(dashboard.finance.budgetRemaining).toFixed(2)}. Your budget was a suggestion apparently. We need to discuss this.`;
      }
      if (dashboard.finance.budgetPercentage > 80) {
        return `You're at ${Math.round(dashboard.finance.budgetPercentage)}% of your monthly budget. Your wallet would like to speak to you privately.`;
      }
      if (dashboard.finance.todaySpent > 50) {
        return `You spent $${dashboard.finance.todaySpent.toFixed(2)} today. That purchase? Your future self just facepalmed.`;
      }
      return `Financially speaking, you're behaving. For now. $${dashboard.finance.budgetRemaining.toFixed(2)} remaining this month.`;

    case 'brocc':
      if (!dashboard.health.exerciseToday && dashboard.health.waterIntake < 2) {
        return `You haven't moved much today AND barely drank water. Even your chair is getting tired of carrying you. And your water bottle feels abandoned.`;
      }
      if (!dashboard.health.exerciseToday) {
        return `Nobody has exercised today. This office is becoming a furniture showroom. Even a 5-minute walk counts.`;
      }
      if (dashboard.health.waterIntake < dashboard.health.waterTarget * 0.5) {
        return `Your water bottle has been sitting untouched. It's starting to feel abandoned. ${dashboard.health.waterIntake}/${dashboard.health.waterTarget} glasses. Drink the water.`;
      }
      return `Your body called. It said 'thank you' for completing ${dashboard.health.habitsCompleted} habits today. Also 'more please.'`;

    case 'chef-chaos':
      if (dashboard.food.ingredientsExpiring > 2) {
        return `You have ${dashboard.food.ingredientsExpiring} ingredients expiring soon. Those vegetables aren't getting younger. Neither are you. Cook them.`;
      }
      if (dashboard.food.ingredientsExpiring > 0) {
        return `Someone needs to use those expiring ingredients before they retire. The vegetables have been rehearsing their final performance.`;
      }
      if (dashboard.food.suggestedMeals.length > 0) {
        return `You have ingredients for ${dashboard.food.suggestedMeals.length} meals. Stop acting like your refrigerator is empty.`;
      }
      return `Your refrigerator is eerily empty. Are you eating air? Because that's not a food group I recognize.`;

    case 'boss-bot':
      if (dashboard.tasks.overdue > 0 && dashboard.finance.budgetPercentage > 80) {
        return `Welcome back. Your life management team has reviewed your activities. Unfortunately, the situation requires a meeting. Overdue tasks AND budget concerns.`;
      }
      if (dashboard.tasks.pending > 5) {
        return `Welcome back. Your life management team has reviewed your activities. You have ${dashboard.tasks.pending} pending tasks. I've coordinated a response. Try to keep up.`;
      }
      return `Welcome back. Your life management team has reviewed your activities. Let's make today slightly more organized than yesterday.`;

    default:
      return 'Hello! How can I help you today?';
  }
}