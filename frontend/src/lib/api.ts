import axios from 'axios';
import { Capacitor } from '@capacitor/core';

const PROD_API_URL = 'https://api.examlyn.in/api';

/**
 * Enterprise-grade Dynamic API Base URL Resolver
 * 1. Explicit VITE_API_URL always wins (except never localhost on native Android/iOS APK).
 * 2. Native Capacitor APK ALWAYS connects to https://api.examlyn.in/api (fixes localhost WebView bug).
 * 3. Local web dev (`vite dev`) connects to http://localhost:5001/api.
 * 4. Production web builds always default to https://api.examlyn.in/api.
 */
export const getApiBaseUrl = (): string => {
  const envUrl = import.meta.env.VITE_API_URL;
  const isNative = typeof window !== 'undefined' && Capacitor.isNativePlatform();

  if (envUrl && typeof envUrl === 'string' && envUrl.trim() !== '') {
    const normalized = envUrl.trim().replace(/\/+$/, '');
    if (!(isNative && /^http:\/\/(localhost|127\.0\.0\.1)/i.test(normalized))) {
      return normalized;
    }
  }

  if (isNative) {
    return PROD_API_URL;
  }

  if (import.meta.env.DEV) {
    return 'http://localhost:5001/api';
  }

  return PROD_API_URL;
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

// ── IN-FLIGHT API REQUEST DEDUPLICATOR & SHORT-LIVED READ CACHE ──
// Prevents duplicate parallel network calls when multiple components mount simultaneously
const inFlightRequests = new Map<string, Promise<any>>();
const clientReadCache = new Map<string, { data: any; expiry: number }>();

export const clearApiReadCache = (urlPrefix?: string) => {
  if (!urlPrefix) {
    clientReadCache.clear();
    return;
  }
  for (const key of clientReadCache.keys()) {
    if (key.includes(urlPrefix)) {
      clientReadCache.delete(key);
    }
  }
};

export const getDeduplicatedGet = async <T = any>(url: string, params?: any, ttlMs = 15000): Promise<T> => {
  const cacheKey = `GET:${url}:${params ? JSON.stringify(params) : ''}`;
  const now = Date.now();

  // Periodically prune expired entries to prevent unbounded memory growth
  if (clientReadCache.size > 100) {
    for (const [k, entry] of clientReadCache.entries()) {
      if (entry.expiry <= now) clientReadCache.delete(k);
    }
  }

  // 1. Check in-memory fast cache
  const cached = clientReadCache.get(cacheKey);
  if (cached && cached.expiry > now) {
    return cached.data;
  }
  if (cached) clientReadCache.delete(cacheKey);

  // 2. Check if identical request is currently in-flight
  if (inFlightRequests.has(cacheKey)) {
    return inFlightRequests.get(cacheKey)!;
  }

  // 3. Dispatch fresh request and share promise
  const promise = api.get(url, { params })
    .then((res) => {
      if (res.data) {
        clientReadCache.set(cacheKey, { data: res.data, expiry: now + ttlMs });
      }
      return res.data;
    })
    .finally(() => {
      inFlightRequests.delete(cacheKey);
    });

  inFlightRequests.set(cacheKey, promise);
  return promise;
};

// Invalidate cached GET reads on mutations & cleanly handle 401 Unauthorized responses
api.interceptors.response.use(
  (response) => {
    const method = response.config?.method?.toLowerCase();
    if (method && ['post', 'put', 'patch', 'delete'].includes(method)) {
      const resource = response.config?.url?.split('?')[0]?.split('/').slice(0, 2).join('/');
      if (resource) clearApiReadCache(resource);
    }
    return response;
  },
  (error) => {
    if (error.response?.status === 401) {
      const url = error.config?.url || '';
      const isAuthRoute = url.includes('/auth/student/login') || url.includes('/auth/student/register');
      if (!isAuthRoute && localStorage.getItem('student_token')) {
        console.warn('Student authentication token expired or invalid — clearing session.');
        localStorage.removeItem('student_token');
        clearApiReadCache();
      }
    }
    return Promise.reject(error);
  }
);

export const studentApi = {
  // Categories (Deduplicated)
  getCategories: () => getDeduplicatedGet('/categories', { activeOnly: 'true' }, 30000).then((d: any) => d?.categories || []),
  getCategoryTree: () => getDeduplicatedGet('/categories/tree', undefined, 60000).then((d: any) => d?.tree || []),
  getCategoryRoots: () => getDeduplicatedGet('/categories/roots', undefined, 60000).then((d: any) => d?.categories || []),
  getCategoryBySlug: (slug: string) => getDeduplicatedGet(`/categories/by-slug/${slug}`, undefined, 30000),

  // Exams (Deduplicated)
  getExams: (params?: any) => getDeduplicatedGet('/exams', params, 30000).then((d: any) => d?.exams || []),
  getExamById: (id: string) => getDeduplicatedGet(`/exams/${id}`, undefined, 30000).then((d: any) => d?.exam),

  // Universal Hierarchy & Context Handshake
  getHierarchyTree: () => getDeduplicatedGet('/hierarchy/tree', undefined, 60000).then((d: any) => d?.tree || []),
  getExamContext: (examId: string, goalName?: string) => 
    getDeduplicatedGet(`/hierarchy/context/${examId}`, goalName ? { goalName } : undefined, 30000).then((d: any) => d?.exam),
  saveUserActiveContext: (data: any) => api.put('/hierarchy/user-active-context', data).then((r: any) => r.data),
  getPracticeTree: (examId?: string, subjectId?: string) => getDeduplicatedGet('/hierarchy/practice/tree', { examId, subjectId }, 30000).then((d: any) => d?.curriculum || []),
  generatePracticeSession: (data: any) => api.post('/hierarchy/practice/generate-session', data).then((r: any) => r.data),
  getSubjectsWithTopics: (examId?: string, goalName?: string) => 
    getDeduplicatedGet(`/hierarchy/subjects-with-topics/${examId || 'all'}`, goalName ? { goalName } : undefined, 30000).then((d: any) => d?.subjects || []),
  getTeacherClassroomPapers: () => getDeduplicatedGet('/hierarchy/teacher/classroom-papers', undefined, 30000).then((d: any) => d?.tests || []),

  // Mock Tests & Live Mocks (Deduplicated)
  getTests: (params?: any) => getDeduplicatedGet('/tests', params, 15000).then((d: any) => d?.tests || []),
  getTestById: (id: string, opts?: { includeAnswers?: boolean }) =>
    getDeduplicatedGet(
      `/tests/${id}`,
      opts?.includeAnswers ? { includeAnswers: 'true' } : undefined,
      opts?.includeAnswers ? 0 : 20000
    ).then((d: any) => d?.test),
  getSamplePapers: (params?: any) => getDeduplicatedGet('/tests/sample-papers', params, 30000).then((d: any) => d?.samplePapers || []),
  getPlatformStats: () => getDeduplicatedGet('/tests/public-stats', undefined, 60000).then((d: any) => d?.stats || {}),
  generateTopicDrill: (data: {
    topic: string;
    questionCount: number;
    difficulty: 'easy' | 'medium' | 'hard' | 'mixed';
    language: 'en' | 'hi' | 'both';
    examId?: string;
    examLabel?: string;
  }) => api.post('/tests/generate-topic-drill', data, { timeout: 120000 }).then((r: any) => r.data),
  registerLiveTest: (testId: string, userId?: string) => api.post(`/tests/${testId}/register`, { userId }).then((r: any) => r.data),

  // Runtime App Layout & Module Visibility Control (SuperAdmin synced)
  getAppConfig: () => getDeduplicatedGet('/settings/app-config', undefined, 60000).then((d: any) => d?.config || null),
  getPublicIntegrations: () => getDeduplicatedGet('/integrations/public', undefined, 60000).then((d: any) => d?.integrations || null),

  // Email OTP Login / Verify
  sendEmailOtp: (email: string) => api.post('/auth/send-otp', { email }).then((r: any) => r.data),
  verifyEmailOtp: (data: { email: string; otp: string; name?: string }) => api.post('/auth/verify-otp', data).then((r: any) => r.data),

  // Live Arena Tests & Daily Live Series
  getLiveTests: () => getDeduplicatedGet('/tests', { type: 'live' }, 15000).then((d: any) => d?.tests || []),
  getDailyLiveSeries: () => getDeduplicatedGet('/tests/daily-live-series', undefined, 15000),

  // Official Answer Key (Teacher / QR Paper Code Lookup)
  getAnswerKeyById: (id: string) => api.get(`/tests/${encodeURIComponent(id)}/answer-key`).then((r: any) => r.data?.answerKey),
  getAnswerKeyByCode: (paperCode: string) => api.get(`/tests/by-code/${encodeURIComponent(paperCode)}/answer-key`).then((r: any) => r.data?.answerKey),

  // Real Leaderboard from MongoDB
  getLeaderboard: (testId?: string, category?: string) => 
    getDeduplicatedGet(`/attempts/leaderboard/${testId || 'all'}`, category && category !== 'ALL' ? { category } : undefined, 15000).then((d: any) => d?.leaderboard || []),

  // AI Performance Coach & Weakness Analysis
  getPerformanceAnalysis: () => getDeduplicatedGet('/attempts/performance/analysis', undefined, 30000),

  // Notes Library
  getNotes: (params?: any) => getDeduplicatedGet('/notes', params, 30000).then((d: any) => d?.notes || []),

  // Push Notifications
  getNotifications: () => getDeduplicatedGet('/notifications', undefined, 15000).then((d: any) => d?.notifications || []),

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
  getActiveCoupons: () => api.get('/coupons/active').then((r: any) => r.data.coupons || []),
  getPaymentSettings: () => api.get('/plans/payment-settings').then((r: any) => r.data.settings),
  validateCoupon: (code: string, orderAmount: number) => 
    api.post('/coupons/validate', { code, orderAmount }).then((r: any) => r.data),
  createPlanGatewayOrder: (data: { planId: string; couponCode?: string; returnUrl?: string }) =>
    api.post('/plans/gateway/create-order', data).then((r: any) => r.data),
  getPlanGatewayStatus: (orderId: string) =>
    api.get(`/plans/gateway/status/${encodeURIComponent(orderId)}`).then((r: any) => r.data),
  getTeacherStatus: () =>
    api.get('/plans/teacher/status').then((r: any) => r.data?.teacher),
  consumeTeacherQuota: () =>
    api.post('/plans/teacher/consume-quota').then((r: any) => r.data),
  createTeacherGatewayOrder: () =>
    api.post('/plans/teacher/gateway/create-order').then((r: any) => r.data),
  getTeacherGatewayStatus: (orderId: string) =>
    api.get(`/plans/teacher/gateway/status/${encodeURIComponent(orderId)}`).then((r: any) => r.data),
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

export const digitizerApi = {
  parsePaper: (formData: FormData) =>
    api.post('/digitizer/parse', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    }).then((r: any) => r.data),
  parsePaperText: (data: { rawText: string; defaultMarks?: number; defaultNegativeMarks?: number; targetSubject?: string }) =>
    api.post('/digitizer/parse', data).then((r: any) => r.data),
  createTest: (data: { testMeta: any; questions: any[]; saveToQuestionBank?: boolean }) =>
    api.post('/digitizer/create-test', data).then((r: any) => r.data)
};

export const assistantApi = {
  chat: (data: { message: string; conversationHistory?: any[]; studentContext?: any }) =>
    api.post('/assistant/chat', data).then((r: any) => r.data),
  explainQuestion: (data: {
    questionId?: string;
    questionText?: string;
    questionTextHi?: string;
    options?: any[];
    correctAnswer?: string;
    explanation?: string;
    userSelectedAnswer?: string;
  }) => api.post('/assistant/explain-question', data).then((r: any) => r.data),
  getQuickPrompts: (params?: { examName?: string }) =>
    api.get('/assistant/quick-prompts', { params }).then((r: any) => r.data.prompts),
  solveDoubt: (formDataOrData: FormData | { questionText: string; subjectGuru?: string; examTarget?: string }) => {
    if (formDataOrData instanceof FormData) {
      return api.post('/assistant/solve-doubt', formDataOrData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 60000,
      }).then((r: any) => r.data);
    }
    return api.post('/assistant/solve-doubt', formDataOrData, { timeout: 45000 }).then((r: any) => r.data);
  },
  getSampleDoubts: () =>
    api.get('/assistant/sample-doubts').then((r: any) => r.data.samples)
};

export const courseApi = {
  getCourses: (params?: { categoryId?: string; examId?: string; isFree?: string; search?: string; featured?: string }) =>
    getDeduplicatedGet('/courses', params, 20000).then((d: any) => d?.courses || []),
  getCourseById: (id: string) =>
    api.get(`/courses/${id}`).then((r: any) => r.data),
  getMyEnrollments: () =>
    api.get('/courses/my/enrollments').then((r: any) => r.data?.enrollments || []),
  enrollFree: (courseId: string) =>
    api.post(`/courses/${courseId}/enroll-free`).then((r: any) => r.data),
  getMyCourseRequest: (courseId: string) =>
    api.get(`/courses/${courseId}/my-request`).then((r: any) => r.data?.request || null),
  createCourseGatewayOrder: (courseId: string, data: { couponCode?: string; returnUrl?: string }) =>
    api.post(`/courses/${courseId}/gateway/create-order`, data).then((r: any) => r.data),
  getCourseGatewayStatus: (orderId: string) =>
    api.get(`/courses/gateway/status/${encodeURIComponent(orderId)}`).then((r: any) => r.data),
  submitCourseUtr: (courseId: string, data: { utrNumber: string; couponCode?: string }) =>
    api.post(`/courses/${courseId}/submit-utr`, data).then((r: any) => r.data),
  setLectureProgress: (courseId: string, lectureId: string, completed: boolean) =>
    api.post(`/courses/${courseId}/lectures/${lectureId}/progress`, { completed }).then((r: any) => r.data),
};




