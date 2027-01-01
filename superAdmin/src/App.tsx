import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider, useAuth } from './context/AuthContext';

// Layout
import { AdminLayout } from './layouts/AdminLayout';
import { ErrorBoundary } from './components/ui/ErrorBoundary';

// Screens
import { LoginScreen } from './pages/Auth/LoginScreen';

// Lazy Loaded SuperAdmin Modules
const DashboardScreen = React.lazy(() => import('./pages/Dashboard/DashboardScreen').then(m => ({ default: m.DashboardScreen })));
const CategoriesScreen = React.lazy(() => import('./pages/Categories/CategoriesScreen').then(m => ({ default: m.CategoriesScreen })));
const StatesScreen = React.lazy(() => import('./pages/States/StatesScreen').then(m => ({ default: m.StatesScreen })));
const QualificationsScreen = React.lazy(() => import('./pages/Qualifications/QualificationsScreen').then(m => ({ default: m.QualificationsScreen })));
const SubjectsScreen = React.lazy(() => import('./pages/Subjects/SubjectsScreen').then(m => ({ default: m.SubjectsScreen })));
const ExamsScreen = React.lazy(() => import('./pages/Exams/ExamsScreen').then(m => ({ default: m.ExamsScreen })));
const QuestionBankScreen = React.lazy(() => import('./pages/QuestionBank/QuestionBankScreen').then(m => ({ default: m.QuestionBankScreen })));
const BulkImportScreen = React.lazy(() => import('./pages/QuestionBank/BulkImportScreen').then(m => ({ default: m.BulkImportScreen })));
const MockTestsScreen = React.lazy(() => import('./pages/MockTests/MockTestsScreen').then(m => ({ default: m.MockTestsScreen })));
const PaperUploadStudioScreen = React.lazy(() => import('./pages/MockTests/PaperUploadStudioScreen').then(m => ({ default: m.PaperUploadStudioScreen })));
const ModelPaperEngineScreen = React.lazy(() => import('./pages/MockTests/ModelPaperEngineScreen').then(m => ({ default: m.ModelPaperEngineScreen })));
const ReviewQueueScreen = React.lazy(() => import('./pages/ReviewQueue/ReviewQueueScreen').then(m => ({ default: m.ReviewQueueScreen })));
const OMRSettingsScreen = React.lazy(() => import('./pages/OMRSettings/OMRSettingsScreen').then(m => ({ default: m.OMRSettingsScreen })));
const PaperBuilderScreen = React.lazy(() => import('./pages/PaperBuilder/PaperBuilderScreen').then(m => ({ default: m.PaperBuilderScreen })));
const RevenueAnalyticsScreen = React.lazy(() => import('./pages/Revenue/RevenueAnalyticsScreen').then(m => ({ default: m.RevenueAnalyticsScreen })));
const AppControlScreen = React.lazy(() => import('./pages/AppControl/AppControlScreen').then(m => ({ default: m.AppControlScreen })));
const IntegrationsScreen = React.lazy(() => import('./pages/Integrations/IntegrationsScreen').then(m => ({ default: m.IntegrationsScreen })));
const AIPaperSetterStudioScreen = React.lazy(() => import('./pages/MockTests/AIPaperSetterStudioScreen').then(m => ({ default: m.AIPaperSetterStudioScreen })));
const LiveTestsScreen = React.lazy(() => import('./pages/LiveTests/LiveTestsScreen').then(m => ({ default: m.LiveTestsScreen })));
const NotesScreen = React.lazy(() => import('./pages/Notes/NotesScreen').then(m => ({ default: m.NotesScreen })));
const UsersScreen = React.lazy(() => import('./pages/Users/UsersScreen').then(m => ({ default: m.UsersScreen })));
const ResultsScreen = React.lazy(() => import('./pages/Results/ResultsScreen').then(m => ({ default: m.ResultsScreen })));
const NotificationsScreen = React.lazy(() => import('./pages/Notifications/NotificationsScreen').then(m => ({ default: m.NotificationsScreen })));
const SettingsScreen = React.lazy(() => import('./pages/Settings/SettingsScreen').then(m => ({ default: m.SettingsScreen })));
const BannersScreen = React.lazy(() => import('./pages/Banners/BannersScreen').then(m => ({ default: m.BannersScreen })));
const CurrentAffairsScreen = React.lazy(() => import('./pages/CurrentAffairs/CurrentAffairsScreen').then(m => ({ default: m.CurrentAffairsScreen })));
const DailyQuizAutoPilotScreen = React.lazy(() => import('./pages/CurrentAffairs/DailyQuizAutoPilotScreen').then(m => ({ default: m.DailyQuizAutoPilotScreen })));
const PlansScreen = React.lazy(() => import('./pages/Plans/PlansScreen').then(m => ({ default: m.PlansScreen })));
const CouponsScreen = React.lazy(() => import('./pages/Coupons/CouponsScreen').then(m => ({ default: m.CouponsScreen })));
const ProctoringScreen = React.lazy(() => import('./pages/Proctoring/ProctoringScreen').then(m => ({ default: m.ProctoringScreen })));
const SupportTicketsScreen = React.lazy(() => import('./pages/Support/SupportTicketsScreen').then(m => ({ default: m.SupportTicketsScreen })));
const GuideScreen = React.lazy(() => import('./pages/Guide/GuideScreen').then(m => ({ default: m.GuideScreen })));
const BlogsScreen = React.lazy(() => import('./pages/Blogs/BlogsScreen').then(m => ({ default: m.BlogsScreen })));
const FeedbacksScreen = React.lazy(() => import('./pages/Feedbacks/FeedbacksScreen').then(m => ({ default: m.FeedbacksScreen })));
const LandingSettingsScreen = React.lazy(() => import('./pages/Landing/LandingSettingsScreen').then(m => ({ default: m.LandingSettingsScreen })));
const UniversalContentStudioScreen = React.lazy(() => import('./pages/UniversalStudio/UniversalContentStudioScreen').then(m => ({ default: m.UniversalContentStudioScreen })));
const UnifiedContentPublishingWizard = React.lazy(() => import('./pages/PublishingWizard/UnifiedContentPublishingWizard').then(m => ({ default: m.UnifiedContentPublishingWizard })));
const CoursesAdminScreen = React.lazy(() => import('./pages/Courses/CoursesAdminScreen').then(m => ({ default: m.CoursesAdminScreen })));
const StaffManagementScreen = React.lazy(() => import('./pages/Staff/StaffManagementScreen').then(m => ({ default: m.StaffManagementScreen })));
const ScheduleQueueScreen = React.lazy(() => import('./pages/ScheduleQueue/ScheduleQueueScreen').then(m => ({ default: m.ScheduleQueueScreen })));

const AdminLoader: React.FC = () => (
  <div className="min-h-[50vh] flex items-center justify-center p-8">
    <div className="flex flex-col items-center gap-2">
      <div className="w-8 h-8 border-3 border-brand-500/20 border-t-brand-600 rounded-full animate-spin" />
      <span className="text-[11px] font-medium text-slate-500">Loading module...</span>
    </div>
  </div>
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30 * 1000, // 30s warm cache for instant tab switching; mutations invalidate immediately
      gcTime: 5 * 60 * 1000,
      refetchOnWindowFocus: false,
      refetchOnMount: false,
      retry: 1,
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

  const ADMIN_ROLES = ['SUPER_ADMIN', 'ADMIN', 'CONTENT_MANAGER', 'MODERATOR'];
  if (!token || !user || !ADMIN_ROLES.includes(user.role)) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
};

export const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <BrowserRouter>
          <React.Suspense fallback={<AdminLoader />}>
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
                <Route path="publishing-wizard" element={<UnifiedContentPublishingWizard />} />
                <Route path="universal-studio" element={<UniversalContentStudioScreen />} />
                <Route path="questions" element={<QuestionBankScreen />} />
                <Route path="questions/import" element={<BulkImportScreen />} />
                <Route path="mock-tests" element={<MockTestsScreen />} />
                <Route path="paper-builder" element={<PaperBuilderScreen />} />
                <Route path="revenue" element={<RevenueAnalyticsScreen />} />
                <Route path="app-control" element={<AppControlScreen />} />
                <Route path="integrations" element={<IntegrationsScreen />} />
                <Route path="model-paper-engine" element={<ModelPaperEngineScreen />} />
                <Route path="review-queue" element={<ReviewQueueScreen />} />
                <Route path="omr-settings" element={<OMRSettingsScreen />} />
                <Route path="mock-tests/upload-studio" element={<PaperUploadStudioScreen />} />
                <Route path="mock-tests/ai-studio" element={<AIPaperSetterStudioScreen />} />
                <Route path="ai-paper-studio" element={<AIPaperSetterStudioScreen />} />
                <Route path="live-tests" element={<LiveTestsScreen />} />
                <Route path="banners" element={<BannersScreen />} />
                <Route path="current-affairs" element={<CurrentAffairsScreen />} />
                <Route path="daily-quiz-autopilot" element={<DailyQuizAutoPilotScreen />} />
                <Route path="schedule-queue" element={<ScheduleQueueScreen />} />
                <Route path="blogs" element={<BlogsScreen />} />
                <Route path="plans" element={<PlansScreen />} />
                <Route path="coupons" element={<CouponsScreen />} />
                <Route path="proctoring" element={<ProctoringScreen />} />
                <Route path="support-tickets" element={<SupportTicketsScreen />} />
                <Route path="feedbacks" element={<FeedbacksScreen />} />
                <Route path="landing-settings" element={<LandingSettingsScreen />} />
                <Route path="landing-page" element={<LandingSettingsScreen />} />
                <Route path="notes" element={<NotesScreen />} />
                <Route path="courses" element={<CoursesAdminScreen />} />
                <Route path="staff" element={<StaffManagementScreen />} />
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
        </React.Suspense>
      </BrowserRouter>
    </AuthProvider>
  </QueryClientProvider>
</ErrorBoundary>
  );
};

export default App;
