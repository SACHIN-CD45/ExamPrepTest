import React, { Suspense, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

// Core Layout & Error Boundary
import { UserLayout } from './layouts/UserLayout/UserLayout';
import { WebPushPromptBanner } from './components/Notifications/WebPushPromptBanner';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { setupOfflineAutoSyncListener } from './lib/offlineSync';
import { studentApi } from './lib/api';

// High-Performance Route-Level Code Splitting (React.lazy)
const LandingScreen = React.lazy(() => import('./pages/Landing/LandingScreen').then(m => ({ default: m.LandingScreen })));
const WelcomeScreen = React.lazy(() => import('./pages/Welcome/WelcomeScreen').then(m => ({ default: m.WelcomeScreen })));
const HomeScreen = React.lazy(() => import('./pages/userpanelapp/Home/HomeScreen').then(m => ({ default: m.HomeScreen })));
const ExamsScreen = React.lazy(() => import('./pages/userpanelapp/Exams/ExamsScreen').then(m => ({ default: m.ExamsScreen })));
const ExamSyllabusScreen = React.lazy(() => import('./pages/userpanelapp/Exams/ExamSyllabusScreen').then(m => ({ default: m.ExamSyllabusScreen })));
const MockTestsScreen = React.lazy(() => import('./pages/userpanelapp/MockTests/MockTestsScreen').then(m => ({ default: m.MockTestsScreen })));
const TestInstructionsScreen = React.lazy(() => import('./pages/userpanelapp/TestEngine/TestInstructionsScreen').then(m => ({ default: m.TestInstructionsScreen })));
const TestEngineScreen = React.lazy(() => import('./pages/userpanelapp/TestEngine/TestEngineScreen').then(m => ({ default: m.TestEngineScreen })));
const ResultScreen = React.lazy(() => import('./pages/userpanelapp/Results/ResultScreen').then(m => ({ default: m.ResultScreen })));
const LiveTestsScreen = React.lazy(() => import('./pages/userpanelapp/LiveTests/LiveTestsScreen').then(m => ({ default: m.LiveTestsScreen })));
const LeaderboardScreen = React.lazy(() => import('./pages/userpanelapp/Leaderboard/LeaderboardScreen').then(m => ({ default: m.LeaderboardScreen })));
const NotesScreen = React.lazy(() => import('./pages/userpanelapp/Notes/NotesScreen').then(m => ({ default: m.NotesScreen })));
const ProfileScreen = React.lazy(() => import('./pages/userpanelapp/Profile/ProfileScreen').then(m => ({ default: m.ProfileScreen })));
const NotificationsScreen = React.lazy(() => import('./pages/userpanelapp/Notifications/NotificationsScreen').then(m => ({ default: m.NotificationsScreen })));
const CurrentAffairsScreen = React.lazy(() => import('./pages/userpanelapp/CurrentAffairs/CurrentAffairsScreen').then(m => ({ default: m.CurrentAffairsScreen })));
const MistakeNotebookScreen = React.lazy(() => import('./pages/userpanelapp/Mistakes/MistakeNotebookScreen').then(m => ({ default: m.MistakeNotebookScreen })));
const SubscriptionScreen = React.lazy(() => import('./pages/userpanelapp/Subscription/SubscriptionScreen').then(m => ({ default: m.SubscriptionScreen })));
const CheckoutScreen = React.lazy(() => import('./pages/userpanelapp/Subscription/CheckoutScreen').then(m => ({ default: m.CheckoutScreen })));
const ExploreScreen = React.lazy(() => import('./pages/userpanelapp/Explore/ExploreScreen').then(m => ({ default: m.ExploreScreen })));
const ExploreCategoryScreen = React.lazy(() => import('./pages/userpanelapp/Explore/ExploreCategoryScreen').then(m => ({ default: m.ExploreCategoryScreen })));
const ExamDetailScreen = React.lazy(() => import('./pages/userpanelapp/Exams/ExamDetailScreen').then(m => ({ default: m.ExamDetailScreen })));
const TestSolutionsScreen = React.lazy(() => import('./pages/userpanelapp/Results/TestSolutionsScreen').then(m => ({ default: m.TestSolutionsScreen })));
const NoteDetailScreen = React.lazy(() => import('./pages/userpanelapp/Notes/NoteDetailScreen').then(m => ({ default: m.NoteDetailScreen })));
const CurrentAffairsDetailScreen = React.lazy(() => import('./pages/userpanelapp/CurrentAffairs/CurrentAffairsDetailScreen').then(m => ({ default: m.CurrentAffairsDetailScreen })));
const SupportScreen = React.lazy(() => import('./pages/userpanelapp/Support/SupportScreen').then(m => ({ default: m.SupportScreen })));
const BookmarksScreen = React.lazy(() => import('./pages/userpanelapp/Bookmarks/BookmarksScreen').then(m => ({ default: m.BookmarksScreen })));
const FlashcardsScreen = React.lazy(() => import('./pages/userpanelapp/Flashcards/FlashcardsScreen').then(m => ({ default: m.FlashcardsScreen })));
const PrivacyPolicyScreen = React.lazy(() => import('./pages/Legal/PrivacyPolicyScreen').then(m => ({ default: m.PrivacyPolicyScreen })));
const TermsConditionScreen = React.lazy(() => import('./pages/Legal/TermsConditionScreen').then(m => ({ default: m.TermsConditionScreen })));
const RefundPolicyScreen = React.lazy(() => import('./pages/Legal/RefundPolicyScreen').then(m => ({ default: m.RefundPolicyScreen })));
const BlogListScreen = React.lazy(() => import('./pages/Blog/BlogListScreen').then(m => ({ default: m.BlogListScreen })));
const BlogDetailScreen = React.lazy(() => import('./pages/Blog/BlogDetailScreen').then(m => ({ default: m.BlogDetailScreen })));
const OMRPortalScreen = React.lazy(() => import('./pages/userpanelapp/OMR/OMRPortalScreen').then(m => ({ default: m.OMRPortalScreen })));
const SamplePapersScreen = React.lazy(() => import('./pages/userpanelapp/SamplePapers/SamplePapersScreen').then(m => ({ default: m.SamplePapersScreen })));

// Ultra-fast Skeleton Fallback for Sub-second Route Transitions
const PageLoader: React.FC = () => (
  <div className="min-h-[60vh] flex items-center justify-center p-8">
    <div className="flex flex-col items-center gap-3">
      <div className="w-9 h-9 border-3 border-indigo-500/20 border-t-indigo-600 rounded-full animate-spin" />
      <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500 tracking-wider uppercase">Loading...</span>
    </div>
  </div>
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 15, // 15 seconds fast sync with Super Admin updates
      refetchOnWindowFocus: true,
      refetchOnMount: true,
      retry: 1,
    },
  },
});

// Dynamic Root Router:
// For native installed app (Capacitor/PWA standalone/app mode), route to /welcome or /user/home.
// For all standard web visitors on laptop, desktop, or mobile website, render the rich Public Landing Page.
const RootEntrypoint: React.FC = () => {
  const isCapacitorApp = typeof window !== 'undefined' && (
    Boolean((window as any).Capacitor?.isNativePlatform?.()) ||
    Boolean(window.matchMedia?.('(display-mode: standalone)')?.matches) ||
    localStorage.getItem('is_capacitor_app') === 'true' ||
    new URLSearchParams(window.location.search).get('app') === 'true'
  );

  const hasSeenWelcome = typeof window !== 'undefined' && localStorage.getItem('examlyn_seen_welcome');

  if (isCapacitorApp) {
    if (!hasSeenWelcome) {
      return <Navigate to="/welcome" replace />;
    }
    return <Navigate to="/user/home" replace />;
  }

  // Public Landing Page for all website visitors (Laptop, Desktop, and Mobile browsers)
  return <LandingScreen />;
};

export const App: React.FC = () => {
  // Global Offline Auto-Sync Daemon: Automatically uploads buffered tests to MongoDB when network reconnects
  useEffect(() => {
    const cleanup = setupOfflineAutoSyncListener(studentApi.submitTest);
    return cleanup;
  }, []);

  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <Suspense fallback={<PageLoader />}>
            <Routes>
              {/* Smart Root Entrypoint (Public Landing Page on Web / App onboarding in Native App) */}
              <Route path="/" element={<RootEntrypoint />} />
              <Route path="/landing" element={<LandingScreen />} />
              <Route path="/welcome" element={<WelcomeScreen />} />

              {/* ─────────────────────────────────────────────────────────────
                  PUBLIC SEO BLOGS & EXAM GUIDES (Google Crawlable)
              ───────────────────────────────────────────────────────────── */}
              <Route path="/blog" element={<BlogListScreen />} />
              <Route path="/blogs" element={<Navigate to="/blog" replace />} />
              <Route path="/blog/:slug" element={<BlogDetailScreen />} />

              {/* ─────────────────────────────────────────────────────────────
                  PUBLIC LEGAL & COMPLIANCE ROUTES
              ───────────────────────────────────────────────────────────── */}
              <Route path="/privacy-policy" element={<PrivacyPolicyScreen />} />
              <Route path="/privacy" element={<PrivacyPolicyScreen />} />
              <Route path="/terms-and-conditions" element={<TermsConditionScreen />} />
              <Route path="/terms" element={<TermsConditionScreen />} />
              <Route path="/refund-policy" element={<RefundPolicyScreen />} />
              <Route path="/refunds" element={<RefundPolicyScreen />} />

              {/* ─────────────────────────────────────────────────────────────
                  STUDENT / CANDIDATE APPLICATION (Mobile Web + Desktop + Capacitor)
              ───────────────────────────────────────────────────────────── */}
              <Route path="/user" element={<UserLayout />}>
                <Route index element={<Navigate to="/user/home" replace />} />
                <Route path="home" element={<HomeScreen />} />
                <Route path="dashboard" element={<Navigate to="/user/home" replace />} />
                <Route path="pass" element={<SubscriptionScreen />} />
                <Route path="checkout" element={<Navigate to="/user/pass" replace />} />
                <Route path="checkout/:planId" element={<CheckoutScreen />} />
                <Route path="subscription" element={<Navigate to="/user/pass" replace />} />
                <Route path="exams" element={<ExamsScreen />} />
                <Route path="exam" element={<Navigate to="/user/exams" replace />} />
                <Route path="exams/:id" element={<ExamDetailScreen />} />
                <Route path="exam/:id" element={<ExamDetailScreen />} />
                <Route path="exams/:id/syllabus" element={<ExamSyllabusScreen />} />
                <Route path="syllabus" element={<ExamSyllabusScreen />} />
                <Route path="syllabus/:id" element={<ExamSyllabusScreen />} />
                <Route path="tests" element={<MockTestsScreen />} />
                <Route path="tests/:id/instructions" element={<TestInstructionsScreen />} />
                <Route path="sample-papers" element={<SamplePapersScreen />} />
                <Route path="model-papers" element={<Navigate to="/user/sample-papers" replace />} />
                <Route path="live-tests" element={<LiveTestsScreen />} />
                <Route path="results/:id" element={<ResultScreen />} />
                <Route path="results/:id/solutions" element={<TestSolutionsScreen />} />
                <Route path="results" element={<ResultScreen />} />
                <Route path="leaderboard" element={<LeaderboardScreen />} />
                <Route path="notes" element={<NotesScreen />} />
                <Route path="notes/:id" element={<NoteDetailScreen />} />
                <Route path="current-affairs" element={<CurrentAffairsScreen />} />
                <Route path="current-affairs/:id" element={<CurrentAffairsDetailScreen />} />
                <Route path="mistakes" element={<MistakeNotebookScreen />} />
                <Route path="bookmarks" element={<BookmarksScreen />} />
                <Route path="flashcards" element={<FlashcardsScreen />} />
                <Route path="support" element={<SupportScreen />} />
                <Route path="profile" element={<ProfileScreen />} />
                <Route path="notifications" element={<NotificationsScreen />} />
                <Route path="explore" element={<ExploreScreen />} />
                <Route path="explore/:slug" element={<ExploreCategoryScreen />} />
                <Route path="omr-portal" element={<OMRPortalScreen />} />
                <Route path="omr" element={<Navigate to="/user/omr-portal" replace />} />
              </Route>

              {/* Dedicated Fullscreen Exam Engine (Distraction-Free) */}
              <Route path="/user/tests/:id/engine" element={<TestEngineScreen />} />

              {/* Catch-all fallback */}
              <Route path="*" element={<Navigate to="/user/home" replace />} />
            </Routes>
          </Suspense>
          <WebPushPromptBanner />
        </BrowserRouter>
      </QueryClientProvider>
    </ErrorBoundary>
  );
};

export default App;
