import React, { Suspense, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

// Core Layout & Error Boundary
import { UserLayout } from './layouts/UserLayout/UserLayout';
import { WebPushPromptBanner } from './components/Notifications/WebPushPromptBanner';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { setupOfflineAutoSyncListener } from './lib/offlineSync';
import { studentApi } from './lib/api';
import { lazyWithRetry } from './lib/lazyWithRetry';

// High-Performance Route-Level Code Splitting with Auto-Heal on New Deployments
const LandingScreen = lazyWithRetry(() => import('./pages/Landing/LandingScreen').then(m => ({ default: m.LandingScreen })), 'LandingScreen');
const WelcomeScreen = lazyWithRetry(() => import('./pages/Welcome/WelcomeScreen').then(m => ({ default: m.WelcomeScreen })), 'WelcomeScreen');
const HomeScreen = lazyWithRetry(() => import('./pages/userpanelapp/Home/HomeScreen').then(m => ({ default: m.HomeScreen })), 'HomeScreen');
const ExamsScreen = lazyWithRetry(() => import('./pages/userpanelapp/Exams/ExamsScreen').then(m => ({ default: m.ExamsScreen })), 'ExamsScreen');
const ExamSyllabusScreen = lazyWithRetry(() => import('./pages/userpanelapp/Exams/ExamSyllabusScreen').then(m => ({ default: m.ExamSyllabusScreen })), 'ExamSyllabusScreen');
const MockTestsScreen = lazyWithRetry(() => import('./pages/userpanelapp/MockTests/MockTestsScreen').then(m => ({ default: m.MockTestsScreen })), 'MockTestsScreen');
const TestInstructionsScreen = lazyWithRetry(() => import('./pages/userpanelapp/TestEngine/TestInstructionsScreen').then(m => ({ default: m.TestInstructionsScreen })), 'TestInstructionsScreen');
const TestEngineScreen = lazyWithRetry(() => import('./pages/userpanelapp/TestEngine/TestEngineScreen').then(m => ({ default: m.TestEngineScreen })), 'TestEngineScreen');
const ResultScreen = lazyWithRetry(() => import('./pages/userpanelapp/Results/ResultScreen').then(m => ({ default: m.ResultScreen })), 'ResultScreen');
const LiveTestsScreen = lazyWithRetry(() => import('./pages/userpanelapp/LiveTests/LiveTestsScreen').then(m => ({ default: m.LiveTestsScreen })), 'LiveTestsScreen');
const LeaderboardScreen = lazyWithRetry(() => import('./pages/userpanelapp/Leaderboard/LeaderboardScreen').then(m => ({ default: m.LeaderboardScreen })), 'LeaderboardScreen');
const NotesScreen = lazyWithRetry(() => import('./pages/userpanelapp/Notes/NotesScreen').then(m => ({ default: m.NotesScreen })), 'NotesScreen');
const ProfileScreen = lazyWithRetry(() => import('./pages/userpanelapp/Profile/ProfileScreen').then(m => ({ default: m.ProfileScreen })), 'ProfileScreen');
const NotificationsScreen = lazyWithRetry(() => import('./pages/userpanelapp/Notifications/NotificationsScreen').then(m => ({ default: m.NotificationsScreen })), 'NotificationsScreen');
const CurrentAffairsScreen = lazyWithRetry(() => import('./pages/userpanelapp/CurrentAffairs/CurrentAffairsScreen').then(m => ({ default: m.CurrentAffairsScreen })), 'CurrentAffairsScreen');
const MistakeNotebookScreen = lazyWithRetry(() => import('./pages/userpanelapp/Mistakes/MistakeNotebookScreen').then(m => ({ default: m.MistakeNotebookScreen })), 'MistakeNotebookScreen');
const SubscriptionScreen = lazyWithRetry(() => import('./pages/userpanelapp/Subscription/SubscriptionScreen').then(m => ({ default: m.SubscriptionScreen })), 'SubscriptionScreen');
const CheckoutScreen = lazyWithRetry(() => import('./pages/userpanelapp/Subscription/CheckoutScreen').then(m => ({ default: m.CheckoutScreen })), 'CheckoutScreen');
const ExploreScreen = lazyWithRetry(() => import('./pages/userpanelapp/Explore/ExploreScreen').then(m => ({ default: m.ExploreScreen })), 'ExploreScreen');
const ExploreCategoryScreen = lazyWithRetry(() => import('./pages/userpanelapp/Explore/ExploreCategoryScreen').then(m => ({ default: m.ExploreCategoryScreen })), 'ExploreCategoryScreen');
const ExamDetailScreen = lazyWithRetry(() => import('./pages/userpanelapp/Exams/ExamDetailScreen').then(m => ({ default: m.ExamDetailScreen })), 'ExamDetailScreen');
const TestSolutionsScreen = lazyWithRetry(() => import('./pages/userpanelapp/Results/TestSolutionsScreen').then(m => ({ default: m.TestSolutionsScreen })), 'TestSolutionsScreen');
const NoteDetailScreen = lazyWithRetry(() => import('./pages/userpanelapp/Notes/NoteDetailScreen').then(m => ({ default: m.NoteDetailScreen })), 'NoteDetailScreen');
const CurrentAffairsDetailScreen = lazyWithRetry(() => import('./pages/userpanelapp/CurrentAffairs/CurrentAffairsDetailScreen').then(m => ({ default: m.CurrentAffairsDetailScreen })), 'CurrentAffairsDetailScreen');
const SupportScreen = lazyWithRetry(() => import('./pages/userpanelapp/Support/SupportScreen').then(m => ({ default: m.SupportScreen })), 'SupportScreen');
const BookmarksScreen = lazyWithRetry(() => import('./pages/userpanelapp/Bookmarks/BookmarksScreen').then(m => ({ default: m.BookmarksScreen })), 'BookmarksScreen');
const FlashcardsScreen = lazyWithRetry(() => import('./pages/userpanelapp/Flashcards/FlashcardsScreen').then(m => ({ default: m.FlashcardsScreen })), 'FlashcardsScreen');
const PrivacyPolicyScreen = lazyWithRetry(() => import('./pages/Legal/PrivacyPolicyScreen').then(m => ({ default: m.PrivacyPolicyScreen })), 'PrivacyPolicyScreen');
const TermsConditionScreen = lazyWithRetry(() => import('./pages/Legal/TermsConditionScreen').then(m => ({ default: m.TermsConditionScreen })), 'TermsConditionScreen');
const RefundPolicyScreen = lazyWithRetry(() => import('./pages/Legal/RefundPolicyScreen').then(m => ({ default: m.RefundPolicyScreen })), 'RefundPolicyScreen');
const BlogListScreen = lazyWithRetry(() => import('./pages/Blog/BlogListScreen').then(m => ({ default: m.BlogListScreen })), 'BlogListScreen');
const BlogDetailScreen = lazyWithRetry(() => import('./pages/Blog/BlogDetailScreen').then(m => ({ default: m.BlogDetailScreen })), 'BlogDetailScreen');
const OMRPortalScreen = lazyWithRetry(() => import('./pages/userpanelapp/OMR/OMRPortalScreen').then(m => ({ default: m.OMRPortalScreen })), 'OMRPortalScreen');
const SamplePapersScreen = lazyWithRetry(() => import('./pages/userpanelapp/SamplePapers/SamplePapersScreen').then(m => ({ default: m.SamplePapersScreen })), 'SamplePapersScreen');
const AITeacherScreen = lazyWithRetry(() => import('./pages/userpanelapp/AITeacher/AITeacherScreen').then(m => ({ default: m.AITeacherScreen })), 'AITeacherScreen');
const CoursesScreen = lazyWithRetry(() => import('./pages/userpanelapp/Courses/CoursesScreen').then(m => ({ default: m.CoursesScreen })), 'CoursesScreen');
const CourseDetailScreen = lazyWithRetry(() => import('./pages/userpanelapp/Courses/CourseDetailScreen').then(m => ({ default: m.CourseDetailScreen })), 'CourseDetailScreen');

// Ultra-fast Skeleton Fallback for Sub-second Route Transitions
const PageLoader: React.FC = () => (
  <div className="min-h-[60vh] w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5 animate-pulse" aria-busy="true" aria-label="Loading page">
    <div className="h-7 w-48 rounded-lg bg-slate-200/80 dark:bg-slate-800" />
    <div className="h-36 w-full rounded-2xl bg-slate-200/70 dark:bg-slate-800/80" />
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      <div className="h-28 rounded-xl bg-slate-200/70 dark:bg-slate-800/80" />
      <div className="h-28 rounded-xl bg-slate-200/70 dark:bg-slate-800/80" />
      <div className="h-28 rounded-xl bg-slate-200/70 dark:bg-slate-800/80 hidden lg:block" />
    </div>
  </div>
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 2, // 2 minutes fresh in-memory data (prevents backend spam)
      gcTime: 1000 * 60 * 15, // 15 minutes cache lifetime
      refetchOnWindowFocus: false, // ZERO spam when candidate switches tabs or minimizes
      refetchOnMount: false, // Instant sub-second page transitions using warm cache
      refetchOnReconnect: true, // Only refresh if user re-connects to internet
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
                <Route path="courses" element={<CoursesScreen />} />
                <Route path="batches" element={<Navigate to="/user/courses" replace />} />
                <Route path="courses/:id" element={<CourseDetailScreen />} />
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
                <Route path="ai-teacher" element={<AITeacherScreen />} />
                <Route path="ai-guru" element={<Navigate to="/user/ai-teacher" replace />} />
                <Route path="doubt-solver" element={<Navigate to="/user/ai-teacher" replace />} />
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
