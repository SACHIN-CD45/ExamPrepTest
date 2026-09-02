import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

// Student Layout
import { UserLayout } from './layouts/UserLayout/UserLayout';

// Student Application Pages (Mobile App + Desktop)
import { WelcomeScreen } from './pages/Welcome/WelcomeScreen';
import { HomeScreen } from './pages/userpanelapp/Home/HomeScreen';
import { ExamsScreen } from './pages/userpanelapp/Exams/ExamsScreen';
import { ExamSyllabusScreen } from './pages/userpanelapp/Exams/ExamSyllabusScreen';
import { MockTestsScreen } from './pages/userpanelapp/MockTests/MockTestsScreen';
import { TestInstructionsScreen } from './pages/userpanelapp/TestEngine/TestInstructionsScreen';
import { TestEngineScreen } from './pages/userpanelapp/TestEngine/TestEngineScreen';
import { ResultScreen } from './pages/userpanelapp/Results/ResultScreen';
import { LiveTestsScreen } from './pages/userpanelapp/LiveTests/LiveTestsScreen';
import { LeaderboardScreen } from './pages/userpanelapp/Leaderboard/LeaderboardScreen';
import { NotesScreen } from './pages/userpanelapp/Notes/NotesScreen';
import { ProfileScreen } from './pages/userpanelapp/Profile/ProfileScreen';
import { NotificationsScreen } from './pages/userpanelapp/Notifications/NotificationsScreen';
import { CurrentAffairsScreen } from './pages/userpanelapp/CurrentAffairs/CurrentAffairsScreen';
import { MistakeNotebookScreen } from './pages/userpanelapp/Mistakes/MistakeNotebookScreen';
import { SubscriptionScreen } from './pages/userpanelapp/Subscription/SubscriptionScreen';
import { CheckoutScreen } from './pages/userpanelapp/Subscription/CheckoutScreen';
import { ExploreScreen } from './pages/userpanelapp/Explore/ExploreScreen';
import { ExploreCategoryScreen } from './pages/userpanelapp/Explore/ExploreCategoryScreen';
import { ExamDetailScreen } from './pages/userpanelapp/Exams/ExamDetailScreen';
import { TestSolutionsScreen } from './pages/userpanelapp/Results/TestSolutionsScreen';
import { NoteDetailScreen } from './pages/userpanelapp/Notes/NoteDetailScreen';
import { CurrentAffairsDetailScreen } from './pages/userpanelapp/CurrentAffairs/CurrentAffairsDetailScreen';
import { SupportScreen } from './pages/userpanelapp/Support/SupportScreen';
import { BookmarksScreen } from './pages/userpanelapp/Bookmarks/BookmarksScreen';
import { FlashcardsScreen } from './pages/userpanelapp/Flashcards/FlashcardsScreen';

import { LandingScreen } from './pages/Landing/LandingScreen';
import { PrivacyPolicyScreen } from './pages/Legal/PrivacyPolicyScreen';
import { TermsConditionScreen } from './pages/Legal/TermsConditionScreen';
import { RefundPolicyScreen } from './pages/Legal/RefundPolicyScreen';
import { BlogListScreen } from './pages/Blog/BlogListScreen';
import { BlogDetailScreen } from './pages/Blog/BlogDetailScreen';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      refetchOnWindowFocus: false,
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
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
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
            <Route path="exams/:id" element={<ExamDetailScreen />} />
            <Route path="exams/:id/syllabus" element={<ExamSyllabusScreen />} />
            <Route path="syllabus" element={<ExamSyllabusScreen />} />
            <Route path="tests" element={<MockTestsScreen />} />
            <Route path="tests/:id/instructions" element={<TestInstructionsScreen />} />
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
            <Route path="blog" element={<BlogListScreen />} />
            <Route path="blog/:slug" element={<BlogDetailScreen />} />
            <Route path="support" element={<SupportScreen />} />
            <Route path="profile" element={<ProfileScreen />} />
            <Route path="notifications" element={<NotificationsScreen />} />
            <Route path="explore" element={<ExploreScreen />} />
            <Route path="explore/:slug" element={<ExploreCategoryScreen />} />
          </Route>

          {/* Dedicated Fullscreen Exam Engine (Distraction-Free) */}
          <Route path="/user/tests/:id/engine" element={<TestEngineScreen />} />

          {/* Catch-all fallback */}
          <Route path="*" element={<Navigate to="/user/home" replace />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
};

export default App;
