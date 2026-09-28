import axios from 'axios';

/**
 * Enterprise-grade Dynamic API Base URL Resolver
 * 1. Checks explicit VITE_API_URL (from Vercel Environment Variables or .env)
 * 2. Defaults to production domain https://api.examlyn.in/api in production mode
 * 3. Defaults to http://localhost:5001/api in development mode
 */
export const getApiBaseUrl = (): string => {
  const envUrl = import.meta.env.VITE_API_URL;
  if (envUrl && typeof envUrl === 'string' && envUrl.trim() !== '') {
    return envUrl.trim().replace(/\/+$/, '');
  }
  if (import.meta.env.DEV || (typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'))) {
    return 'http://localhost:5001/api';
  }
  return 'https://api.examlyn.in/api';
};

export const API_BASE_URL = getApiBaseUrl();

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 25000,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
});

// Automatically attach candidate JWT token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('student_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Cleanly handle 401 Unauthorized responses
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Optional: Clear stale token if session is rejected
      const isAuthRoute = error.config?.url?.includes('/auth/student/login') || error.config?.url?.includes('/auth/student/register');
      if (!isAuthRoute && localStorage.getItem('student_token')) {
        console.warn('Student authentication token expired or invalid.');
      }
    }
    return Promise.reject(error);
  }
);

export const studentApi = {
  // Categories
  getCategories: () => api.get('/categories', { params: { activeOnly: 'true' } }).then((r: any) => r.data.categories || []),
  getCategoryTree: () => api.get('/categories/tree').then((r: any) => r.data.tree || []),
  getCategoryRoots: () => api.get('/categories/roots').then((r: any) => r.data.categories || []),
  getCategoryBySlug: (slug: string) => api.get(`/categories/by-slug/${slug}`).then((r: any) => r.data),

  // Exams
  getExams: (params?: any) => api.get('/exams', { params }).then((r: any) => r.data.exams || []),
  getExamById: (id: string) => api.get(`/exams/${id}`).then((r: any) => r.data.exam),

  // Universal Hierarchy & Context Handshake
  getHierarchyTree: () => api.get('/hierarchy/tree').then((r: any) => r.data.tree || []),
  getExamContext: (examId: string, goalName?: string) => 
    api.get(`/hierarchy/context/${examId}`, { params: goalName ? { goalName } : {} }).then((r: any) => r.data.exam),
  saveUserActiveContext: (data: any) => api.put('/hierarchy/user-active-context', data).then((r: any) => r.data),
  getPracticeTree: (examId?: string, subjectId?: string) => api.get('/hierarchy/practice/tree', { params: { examId, subjectId } }).then((r: any) => r.data.curriculum || []),
  generatePracticeSession: (data: any) => api.post('/hierarchy/practice/generate-session', data).then((r: any) => r.data),
  getSubjectsWithTopics: (examId?: string, goalName?: string) => 
    api.get(`/hierarchy/subjects-with-topics/${examId || 'all'}`, { params: goalName ? { goalName } : {} }).then((r: any) => r.data.subjects || []),
  getTeacherClassroomPapers: () => api.get('/hierarchy/teacher/classroom-papers').then((r: any) => r.data.tests || []),

  // Mock Tests & Live Mocks
  getTests: (params?: any) => api.get('/tests', { params }).then((r: any) => r.data.tests || []),
  getTestById: (id: string) => api.get(`/tests/${id}`).then((r: any) => r.data.test),
  getSamplePapers: (params?: any) => api.get('/tests/sample-papers', { params }).then((r: any) => r.data.samplePapers || []),
  getPlatformStats: () => api.get('/tests/public-stats').then((r: any) => r.data.stats || {}),
  registerLiveTest: (testId: string, userId?: string) => api.post(`/tests/${testId}/register`, { userId }).then((r: any) => r.data),

  // Live Arena Tests
  getLiveTests: () => api.get('/tests?type=live').then((r: any) => r.data.tests || []),

  // Real Leaderboard from MongoDB
  getLeaderboard: (testId?: string, category?: string) => 
    api.get(`/attempts/leaderboard/${testId || 'all'}${category && category !== 'ALL' ? `?category=${category}` : ''}`).then((r: any) => r.data.leaderboard || []),

  // AI Performance Coach & Weakness Analysis
  getPerformanceAnalysis: () => api.get('/attempts/performance/analysis').then((r: any) => r.data),

  // Notes Library
  getNotes: (params?: any) => api.get('/notes', { params }).then((r: any) => r.data.notes || []),

  // Push Notifications
  getNotifications: () => api.get('/notifications').then((r: any) => r.data.notifications || []),

  // Realtime Autosave during test execution
  autosaveAnswer: (data: {
    attemptId?: string;
    questionId: string;
    selectedOptionId?: string;
    status?: string;
    timeSpentSeconds?: number;
  }) => api.post('/attempts/autosave', data).then((r: any) => r.data),

  // Final Test Submission & Instant Grading
  submitTest: (data: {
    testId: string;
    userId?: string;
    userName?: string;
    userAvatar?: string;
    selectedState?: string;
    timeSpentSeconds?: number;
    answers: Record<string, any>;
    antiCheatEvents?: any[];
  }) => api.post('/attempts/submit', data).then((r: any) => r.data),

  // Candidate Attempts List (History & Scorecards)
  getMyAttempts: (userId?: string) => 
    api.get(`/attempts/my-attempts${userId ? `?userId=${userId}` : ''}`).then((r: any) => r.data.attempts || []),

  // Bookmarks (MongoDB Atlas Cloud Sync)
  getBookmarks: (userId?: string) =>
    api.get(`/bookmarks${userId ? `?userId=${userId}` : ''}`).then((r: any) => r.data.bookmarks || []),

  toggleBookmark: (data: {
    questionId: string;
    question: string;
    questionHi?: string;
    options?: any[];
    correctAnswer?: any;
    explanation?: string;
    explanationHi?: string;
    subject?: string;
    testId?: string;
    testTitle?: string;
    examName?: string;
    userId?: string;
  }) => api.post('/bookmarks/toggle', data).then((r: any) => r.data),

  removeBookmark: (questionId: string, userId?: string) =>
    api.delete(`/bookmarks/${questionId}${userId ? `?userId=${userId}` : ''}`).then((r: any) => r.data),

  clearBookmarks: (userId?: string) =>
    api.delete(`/bookmarks${userId ? `?userId=${userId}` : ''}`).then((r: any) => r.data),

  // Single Result Scorecard
  getAttemptById: (id: string) => api.get(`/attempts/${id}`).then((r: any) => r.data.attempt),

  // ── SECURE EXAM MODE & PROCTORING AUDIT ──
  logSecurityEvent: (attemptId: string, data: {
    eventType: string;
    durationSeconds?: number;
    occurrences?: number;
    metadata?: any;
  }) => api.post(`/attempts/${attemptId}/security-events`, data).then((r: any) => r.data),

  getSecuritySummary: (attemptId: string) => 
    api.get(`/attempts/${attemptId}/security-summary`).then((r: any) => r.data.summary),

  // Subjects
  getSubjects: () => api.get('/subjects').then((r: any) => r.data.subjects || []),

  // States
  getStates: () => api.get('/states').then((r: any) => r.data.states || []),

  // Hero Banners & Live Arena Promotions
  getBanners: () => api.get('/banners').then((r: any) => r.data.banners || []),

  // ── DAILY HABIT & CURRENT AFFAIRS ──
  getDailyQuiz: () => api.get('/daily/quiz-today').then((r: any) => r.data.quiz),
  getCurrentAffairs: (params?: any) => api.get('/daily/current-affairs', { params }).then((r: any) => r.data.currentAffairs || []),

  // ── MISTAKE VAULT & ERROR NOTEBOOK ──
  getMistakes: (params?: { userId?: string; subject?: string; status?: string }) => 
    api.get('/mistakes', { params }).then((r: any) => r.data),
  toggleMistakeMastered: (mistakeId: string, isMastered: boolean) => 
    api.post('/mistakes/toggle-mastered', { mistakeId, isMastered }).then((r: any) => r.data),
  generateMistakeDrill: (data: { userId?: string; subject?: string; limit?: number }) => 
    api.post('/mistakes/generate-drill', data).then((r: any) => r.data.test),

  // ── PROFILE UPDATE ──
  updateProfile: (data: {
    userId?: string;
    email?: string;
    name?: string;
    phone?: string;
    selectedState?: string;
    qualification?: string;
    socialCategory?: string;
    targetExams?: string[];
    avatar?: string;
  }) => api.put('/auth/profile', data).then((r: any) => r.data),
  getStudentProfile: () => api.get('/auth/student/me').then((r: any) => r.data.user),

  // ── SUBSCRIPTION & TEST PASS MONETIZATION ──
  getPlans: () => api.get('/plans').then((r: any) => r.data.plans || []),
  getPaymentSettings: () => api.get('/plans/payment-settings').then((r: any) => r.data.settings),
  validateCoupon: (code: string, orderAmount: number) => 
    api.post('/coupons/validate', { code, orderAmount }).then((r: any) => r.data),
  submitUtrPayment: (data: {
    planId: string;
    userId: string;
    userName: string;
    userEmail: string;
    userPhone?: string;
    finalAmount: number;
    baseAmount: number;
    discountAmount?: number;
    couponCode?: string;
    utrNumber: string;
  }) => api.post('/plans/submit-utr', data).then((r: any) => r.data),
  getMySubscriptionRequest: (userId: string) => 
    api.get(`/plans/my-request/${userId}`).then((r: any) => r.data.request),
  subscribePlan: (data: {
    planId: string;
    userId?: string;
    email?: string;
    paymentId?: string;
    couponCode?: string;
    finalAmount?: number;
  }) => api.post('/plans/subscribe', data).then((r: any) => r.data),

  // ── CANDIDATE DOUBTS & ERROR REPORTING ──
  submitTicket: (data: {
    userId?: string;
    userName?: string;
    userEmail?: string;
    questionId?: string;
    questionText?: string;
    testId?: string;
    testTitle?: string;
    issueType?: string;
    subject: string;
    description: string;
  }) => api.post('/tickets', data).then((r: any) => r.data),
  getMyTickets: (userId: string) => api.get(`/tickets/user/${userId}`).then((r: any) => r.data.tickets || []),

  // ── SINGLE ITEM GETTERS FOR DEEP READERS ──
  getNoteById: (id: string) => api.get(`/notes/${id}`).then((r: any) => r.data.note),
  getCurrentAffairById: (id: string) => api.get(`/daily/current-affairs/${id}`).then((r: any) => r.data.currentAffair),
  getPlanById: (id: string) => api.get(`/plans/${id}`).then((r: any) => r.data.plan),

  // ── OMR DYNAMIC CONFIGURATION & MONETIZATION (SUPERADMIN CONTROLLED) ──
  getOMRSettings: () => api.get('/plans/omr-settings').then((r: any) => r.data.settings || null),
  updateOMRSettings: (data: any) => api.put('/plans/admin/omr-settings', data).then((r: any) => r.data),
  evaluateOMR: (data: {
    testId?: string;
    bookletSet?: string;
    answers: Record<number, string>;
    studentName?: string;
    rollNumber?: string;
    userId?: string;
  }) => api.post('/attempts/evaluate-omr', data).then((r: any) => r.data),

  // ── SEO BLOGS & EXAM GUIDES ──
  getBlogs: (params?: any) => api.get('/blogs', { params }).then((r: any) => r.data),
  getBlogBySlug: (slug: string) => api.get(`/blogs/${slug}`).then((r: any) => r.data),
};

export const blogApi = {
  getAll: (params?: any) => studentApi.getBlogs(params),
  getBySlug: (slug: string) => studentApi.getBlogBySlug(slug),
};

export const noteApi = {
  getAll: (params?: any) => studentApi.getNotes(params),
  getById: (id: string) => studentApi.getNoteById(id),
};

export const feedbackApi = {
  getPublicReviews: () => api.get('/feedbacks/public').then((r: any) => r.data),
  submitFeedback: (data: {
    userId?: string;
    userName: string;
    userAvatar?: string;
    targetExam?: string;
    state?: string;
    rating: number;
    comment: string;
    testId?: string;
    testTitle?: string;
  }) => api.post('/feedbacks', data).then((r: any) => r.data),
};

export const planApi = {
  getPlans: () => studentApi.getPlans(),
  getPaymentSettings: () => studentApi.getPaymentSettings(),
  getPlanById: (id: string) => studentApi.getPlanById(id),
};

export const settingsApi = {
  getLandingSettings: () => api.get('/settings/landing').then((r: any) => r.data.settings),
};


