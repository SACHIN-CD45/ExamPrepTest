import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider, useAuth } from './context/AuthContext';

// Layout
import { AdminLayout } from './layouts/AdminLayout';

// Screens
import { LoginScreen } from './pages/Auth/LoginScreen';
import { DashboardScreen } from './pages/Dashboard/DashboardScreen';
import { CategoriesScreen } from './pages/Categories/CategoriesScreen';
import { StatesScreen } from './pages/States/StatesScreen';
import { QualificationsScreen } from './pages/Qualifications/QualificationsScreen';
import { SubjectsScreen } from './pages/Subjects/SubjectsScreen';
import { ExamsScreen } from './pages/Exams/ExamsScreen';
import { QuestionBankScreen } from './pages/QuestionBank/QuestionBankScreen';
import { BulkImportScreen } from './pages/QuestionBank/BulkImportScreen';
import { MockTestsScreen } from './pages/MockTests/MockTestsScreen';
import { PaperUploadStudioScreen } from './pages/MockTests/PaperUploadStudioScreen';
import { AIPaperSetterStudioScreen } from './pages/MockTests/AIPaperSetterStudioScreen';
import { LiveTestsScreen } from './pages/LiveTests/LiveTestsScreen';
import { NotesScreen } from './pages/Notes/NotesScreen';
import { UsersScreen } from './pages/Users/UsersScreen';
import { ResultsScreen } from './pages/Results/ResultsScreen';
import { NotificationsScreen } from './pages/Notifications/NotificationsScreen';
import { SettingsScreen } from './pages/Settings/SettingsScreen';
import { BannersScreen } from './pages/Banners/BannersScreen';
import { CurrentAffairsScreen } from './pages/CurrentAffairs/CurrentAffairsScreen';
import { DailyQuizAutoPilotScreen } from './pages/CurrentAffairs/DailyQuizAutoPilotScreen';
import { PlansScreen } from './pages/Plans/PlansScreen';
import { CouponsScreen } from './pages/Coupons/CouponsScreen';
import { ProctoringScreen } from './pages/Proctoring/ProctoringScreen';
import { SupportTicketsScreen } from './pages/Support/SupportTicketsScreen';
import { GuideScreen } from './pages/Guide/GuideScreen';
import { BlogsScreen } from './pages/Blogs/BlogsScreen';
import { FeedbacksScreen } from './pages/Feedbacks/FeedbacksScreen';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 2, // 2 minutes
      refetchOnWindowFocus: false,
    },
  },
});

// Protected Route Guard
const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, token, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-xs text-slate-400">
        Verifying administrative authorization...
      </div>
    );
  }

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
};

export const App: React.FC = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginScreen />} />

            {/* Protected Super Admin Suite */}
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <AdminLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="/dashboard" replace />} />
              <Route path="dashboard" element={<DashboardScreen />} />
              <Route path="categories" element={<CategoriesScreen />} />
              <Route path="states" element={<StatesScreen />} />
              <Route path="qualifications" element={<QualificationsScreen />} />
              <Route path="subjects" element={<SubjectsScreen />} />
              <Route path="exams" element={<ExamsScreen />} />
              <Route path="questions" element={<QuestionBankScreen />} />
              <Route path="questions/import" element={<BulkImportScreen />} />
              <Route path="mock-tests" element={<MockTestsScreen />} />
              <Route path="mock-tests/upload-studio" element={<PaperUploadStudioScreen />} />
              <Route path="mock-tests/ai-studio" element={<AIPaperSetterStudioScreen />} />
              <Route path="ai-paper-studio" element={<AIPaperSetterStudioScreen />} />
              <Route path="live-tests" element={<LiveTestsScreen />} />
              <Route path="banners" element={<BannersScreen />} />
              <Route path="current-affairs" element={<CurrentAffairsScreen />} />
              <Route path="daily-quiz-autopilot" element={<DailyQuizAutoPilotScreen />} />
              <Route path="blogs" element={<BlogsScreen />} />
              <Route path="plans" element={<PlansScreen />} />
              <Route path="coupons" element={<CouponsScreen />} />
              <Route path="proctoring" element={<ProctoringScreen />} />
              <Route path="support-tickets" element={<SupportTicketsScreen />} />
              <Route path="feedbacks" element={<FeedbacksScreen />} />
              <Route path="notes" element={<NotesScreen />} />
              <Route path="users" element={<UsersScreen />} />
              <Route path="results" element={<ResultsScreen />} />
              <Route path="notifications" element={<NotificationsScreen />} />
              <Route path="settings" element={<SettingsScreen />} />
              <Route path="guide" element={<GuideScreen />} />

              {/* Convenience Aliases */}
              <Route path="user/exams" element={<Navigate to="/exams" replace />} />
              <Route path="user/tests" element={<Navigate to="/mock-tests" replace />} />
              <Route path="user/profile" element={<Navigate to="/settings" replace />} />
              <Route path="user/notes" element={<Navigate to="/notes" replace />} />
            </Route>

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
};

export default App;
