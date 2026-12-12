import React, { useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { ToastProvider } from './components/ui/Toast';
import { useAppStore } from './store/useAppStore';
import { MainLayout } from './components/layout/MainLayout';
import { OfficePage } from './pages/OfficePage';
import { DashboardPage } from './pages/DashboardPage';
import { ProductivityPage } from './pages/ProductivityPage';
import { FinancePage } from './pages/FinancePage';
import { HealthPage } from './pages/HealthPage';
import { FoodPage } from './pages/FoodPage';
import { MeetingPage } from './pages/MeetingPage';
import { ChatPage } from './pages/ChatPage';
import { SettingsPage } from './pages/SettingsPage';
import './styles/globals.css';

function App() {
  const loadDemoData = useAppStore((state) => state.loadDemoData);
  const user = useAppStore((state) => state.user);

  useEffect(() => {
    // Load demo data on first visit
    if (user?.preferences?.demoMode !== false && !localStorage.getItem('life-department-visited')) {
      loadDemoData();
      localStorage.setItem('life-department-visited', 'true');
    }
  }, [loadDemoData, user]);

  return (
    <>
      <ToastProvider>
        <MainLayout>
          <Routes>
            <Route path="/" element={<Navigate to="/office" replace />} />
            <Route path="/office" element={<OfficePage />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/productivity" element={<ProductivityPage />} />
            <Route path="/finance" element={<FinancePage />} />
            <Route path="/health" element={<HealthPage />} />
            <Route path="/food" element={<FoodPage />} />
            <Route path="/meeting" element={<MeetingPage />} />
            <Route path="/chat/:characterId" element={<ChatPage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Routes>
        </MainLayout>
      </ToastProvider>
    </>
  );
}

export default App;