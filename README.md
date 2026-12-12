# LIFE DEPARTMENT

> **Your life is a mess. We have a department for that.**

A complete AI-powered 3D cartoon virtual office application for life management.

## 🎯 Features

### Five Original Cartoon Characters
- **Boss Bot** (🤖) - Chief Coordinator - Intelligent, sarcastic, professional
- **Sloth** (🦥) - Productivity Manager - Lazy, witty, secretly brilliant
- **Penny** (💰) - Finance Manager - Strict, dramatic, financially obsessed
- **Brocc** (🥦) - Health Manager - Energetic, fitness-obsessed, encouraging
- **Chef Chaos** (🍳) - Food Manager - Dramatic, creative, hates food waste

### Four Life Management Departments
1. **Productivity** - Tasks, deadlines, priorities, progress tracking
2. **Finance** - Expenses, budgets, category spending, charts
3. **Health** - Habits, water intake, exercise, streak tracking
4. **Food** - Ingredients, meal planning, recipes, expiry tracking

### Signature Features
- **3D Virtual Office** - Immersive cartoon office with Three.js/React Three Fiber
- **Department Meetings** - All 5 characters discuss your data and create action plans
- **AI Character Chat** - Talk to each character with distinct personalities
- **Contextual Humor** - Sarcastic comments, funny observations, character arguments
- **Persistent Storage** - LocalStorage with demo data option

## 🛠 Tech Stack

- **Frontend**: React 18 + TypeScript + Vite
- **Styling**: Tailwind CSS
- **3D Graphics**: Three.js + React Three Fiber + @react-three/drei
- **Animations**: Framer Motion
- **State Management**: Zustand with persistence
- **Charts**: Recharts
- **Icons**: Lucide React
- **Date Handling**: date-fns
- **Routing**: React Router v6
- **Notifications**: react-hot-toast

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- npm or yarn

### Installation

```bash
# Navigate to project
cd life-department

# Install dependencies
npm install

# Start development server
npm run dev
```

The app will open at `http://localhost:3000`

### Building for Production

```bash
npm run build
```

Output will be in the `dist` folder.

## 📁 Project Structure

```
life-department/
├── public/
│   └── favicon.svg
├── src/
│   ├── components/
│   │   ├── character/       # Character chat panel
│   │   ├── layout/          # Main layout with sidebar
│   │   ├── office/          # 3D virtual office (Three.js)
│   │   └── ui/              # Reusable UI components
│   ├── data/
│   │   └── characters.ts    # Character definitions & personalities
│   ├── pages/
│   │   ├── OfficePage.tsx   # Main 3D office view
│   │   ├── DashboardPage.tsx # Daily overview dashboard
│   │   ├── ProductivityPage.tsx
│   │   ├── FinancePage.tsx
│   │   ├── HealthPage.tsx
│   │   ├── FoodPage.tsx
│   │   ├── MeetingPage.tsx  # Department meeting feature
│   │   ├── ChatPage.tsx     # Character AI chat
│   │   └── SettingsPage.tsx
│   ├── services/
│   │   └── aiService.ts     # AI integration (demo + real)
│   ├── store/
│   │   └── useAppStore.ts   # Zustand store with persistence
│   ├── types/
│   │   └── index.ts         # TypeScript types
│   ├── styles/
│   │   └── globals.css      # Tailwind + custom styles
│   ├── App.tsx
│   └── main.tsx
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── tailwind.config.js
└── postcss.config.js
```

## 🎮 Usage Guide

### First Visit
1. The app loads with demo data automatically
2. Explore the **3D Virtual Office** - click characters to visit departments
3. Check the **Dashboard** for your daily overview
4. Start a **Department Meeting** for a coordinated action plan

### Managing Tasks (Productivity)
- Add tasks with priorities, due dates, categories
- Mark complete, edit, delete
- Filter by status (pending, completed, overdue, today)
- Sloth provides witty commentary

### Tracking Finances
- Log expenses with categories
- Set monthly budgets per category
- View spending charts (daily bars, category pie)
- Penny gives dramatic financial reality checks

### Building Habits (Health)
- Create daily/weekly habits with targets
- Track water intake (8 glasses default)
- Log exercise with duration/calories
- Maintain streaks - Brocc celebrates every win

### Planning Meals (Food)
- Add ingredients with quantities & expiry dates
- Create recipes with ingredients & instructions
- Plan meals for each day (breakfast/lunch/dinner/snack)
- Get suggestions based on available ingredients
- Chef Chaos shames food waste dramatically

### Department Meetings
- Click "Department Meeting" from anywhere
- All 5 characters discuss your actual data
- Receive a prioritized action plan
- Export or share the plan

### Character Chat
- Visit `/chat/{character-id}` or click chat in office
- Each character has unique personality & knowledge
- Ask questions, get recommendations, discuss your data
- Quick action buttons for common requests

## 🎨 Customization

### Themes
- Light / Dark / System theme in Settings
- Custom color palette in `tailwind.config.js`

### Characters
Modify `src/data/characters.ts` to:
- Change personalities & system prompts
- Update catchphrases
- Adjust colors & avatars

### AI Integration
In `src/services/aiService.ts`:
- Set `aiProvider: 'openai'` or `'anthropic'` in settings
- Add API key in Settings → AI Settings
- Modify system prompts per character

## 🔧 Configuration

### Environment Variables (optional)
Create `.env.local`:
```env
VITE_OPENAI_API_KEY=your_key
VITE_ANTHROPIC_API_KEY=your_key
```

### Demo Mode
By default, the app runs in demo mode with simulated AI responses. Add an API key in Settings to enable real AI.

## 📱 Responsive Design

- **Desktop**: Full sidebar, multi-column layouts, 3D office
- **Tablet**: Collapsible sidebar, adapted grids
- **Mobile**: Bottom navigation, stacked layouts, touch-friendly

## ♿ Accessibility

- Semantic HTML
- ARIA labels on interactive elements
- Keyboard navigation
- Focus indicators
- Reduced motion support
- Color contrast compliance

## 🧪 Testing Checklist

- [ ] Create/complete tasks persist after refresh
- [ ] Expenses calculate correctly with budgets
- [ ] Habits track streaks properly
- [ ] Ingredients expire & suggest meals
- [ ] Characters have distinct personalities
- [ ] Department meeting uses real data
- [ ] Navigation works between all pages
- [ ] Responsive on mobile/tablet/desktop

## 📄 License

MIT License - Feel free to use for your own projects!

---

**Built with ❤️ for the hackathon**

*Your life management team is ready. Let's organize that chaos.*