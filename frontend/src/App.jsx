import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { ThemeProvider } from './context/ThemeContext';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';

import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import CalculatorPage from './pages/CalculatorPage';
import FoodsPage from './pages/FoodsPage';
import MealPlannerPage from './pages/MealPlannerPage';
import CalorieTrackerPage from './pages/CalorieTrackerPage';
import RecommendationsPage from './pages/RecommendationsPage';
import RoutinePage from './pages/RoutinePage';
import ReportsPage from './pages/ReportsPage';
import ProfilePage from './pages/ProfilePage';

function ProtectedPage({ children }) {
  return (
    <ProtectedRoute>
      <Layout>{children}</Layout>
    </ProtectedRoute>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <ToastProvider>
          <AuthProvider>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />

              <Route path="/dashboard" element={<ProtectedPage><DashboardPage /></ProtectedPage>} />
              <Route path="/calculator" element={<ProtectedPage><CalculatorPage /></ProtectedPage>} />
              <Route path="/foods" element={<ProtectedPage><FoodsPage /></ProtectedPage>} />
              <Route path="/meal-planner" element={<ProtectedPage><MealPlannerPage /></ProtectedPage>} />
              <Route path="/calorie-tracker" element={<ProtectedPage><CalorieTrackerPage /></ProtectedPage>} />
              <Route path="/recommendations" element={<ProtectedPage><RecommendationsPage /></ProtectedPage>} />
              <Route path="/routine" element={<ProtectedPage><RoutinePage /></ProtectedPage>} />
              <Route path="/reports" element={<ProtectedPage><ReportsPage /></ProtectedPage>} />
              <Route path="/profile" element={<ProtectedPage><ProfilePage /></ProtectedPage>} />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </AuthProvider>
        </ToastProvider>
      </BrowserRouter>
    </ThemeProvider>
  );
}
