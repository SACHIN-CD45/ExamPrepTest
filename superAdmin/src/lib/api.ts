import axios from 'axios';

/**
 * Enterprise-grade Dynamic API Base URL Resolver for SuperAdmin
 * 1. Checks explicit VITE_API_URL (from Vercel Environment Variables or .env)
 * 2. Defaults to production domain https://api.examlyn.in/api in production mode
 * 3. Defaults to http://localhost:5001/api in development mode
 */
export const getApiBaseUrl = (): string => {
  const envUrl = import.meta.env.VITE_API_URL;
  if (envUrl && typeof envUrl === 'string' && envUrl.trim() !== '') {
    return envUrl.trim().replace(/\/+$/, '');
  }
  if (import.meta.env.DEV) {
    return 'http://localhost:5001/api';
  }
  return 'https://api.examlyn.in/api';
};

/**
 * Enterprise-grade Dynamic Student Portal URL Resolver
 * Used for live previewing tests, questions, and blog posts
 */
export const getStudentPortalUrl = (): string => {
  const portalUrl = import.meta.env.VITE_STUDENT_PORTAL_URL;
  if (portalUrl && typeof portalUrl === 'string' && portalUrl.trim() !== '') {
    return portalUrl.trim().replace(/\/+$/, '');
  }
  if (typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')) {
    return 'http://localhost:5173';
  }
  return 'https://www.examlyn.in';
};

export const API_BASE_URL = getApiBaseUrl();

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 120000,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
});

// Attach JWT Token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('prepmaster_admin_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle unauthorized responses
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('prepmaster_admin_token');
      localStorage.removeItem('prepmaster_admin_user');
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// ── API SERVICE REPOSITORIES ──

export const authApi = {
  login: (data: { email: string; password?: string }) => 
    api.post('/auth/login', data).then(r => r.data),
  verify2FA: (data: { challengeToken: string; code: string; isRecoveryCode?: boolean }) =>
    api.post('/auth/login/verify-2fa', data).then(r => r.data),
  resend2FAEmail: (challengeToken: string) =>
    api.post('/auth/2fa/resend-email', { challengeToken }).then(r => r.data),
  get2FAStatus: () =>
    api.get('/auth/2fa/status').then(r => r.data),
  initTotp: () =>
    api.post('/auth/2fa/totp/init').then(r => r.data),
  enableTotp: (code: string) =>
    api.post('/auth/2fa/totp/enable', { code }).then(r => r.data),
  enableEmail2FA: (password: string) =>
    api.post('/auth/2fa/email/enable', { password }).then(r => r.data),
  disable2FA: (password: string) =>
    api.post('/auth/2fa/disable', { password }).then(r => r.data),
  setupSuperAdmin: (data: { name: string; email: string; password?: string }) => 
    api.post('/auth/setup-superadmin', data).then(r => r.data),
  getMe: () => 
    api.get('/auth/me').then(r => r.data),
};

export const dashboardApi = {
  getStats: () => 
    api.get('/admin/dashboard/stats').then(r => r.data),
};

export const categoriesApi = {
  getAll: () => 
    api.get('/admin/categories').then(r => r.data),
  create: (data: any) => 
    api.post('/admin/categories', data).then(r => r.data),
  seedSchoolEcosystem: () =>
    api.post('/admin/categories/seed-school-ecosystem').then(r => r.data),
  update: (id: string, data: any) => 
    api.patch(`/admin/categories/${id}`, data).then(r => r.data),
  delete: (id: string) => 
    api.delete(`/admin/categories/${id}`).then(r => r.data),
};

export const statesApi = {
  getAll: () => 
    api.get('/admin/states').then(r => r.data),
  create: (data: any) => 
    api.post('/admin/states', data).then(r => r.data),
  update: (id: string, data: any) => 
    api.patch(`/admin/states/${id}`, data).then(r => r.data),
  delete: (id: string) => 
    api.delete(`/admin/states/${id}`).then(r => r.data),
};

export const qualificationsApi = {
  getAll: () => 
    api.get('/admin/qualifications').then(r => r.data),
  create: (data: any) => 
    api.post('/admin/qualifications', data).then(r => r.data),
  update: (id: string, data: any) => 
    api.patch(`/admin/qualifications/${id}`, data).then(r => r.data),
  delete: (id: string) => 
    api.delete(`/admin/qualifications/${id}`).then(r => r.data),
};

export const subjectsApi = {
  getAll: () => 
    api.get('/admin/subjects').then(r => r.data),
  create: (data: any) => 
    api.post('/admin/subjects', data).then(r => r.data),
  update: (id: string, data: any) => 
    api.patch(`/admin/subjects/${id}`, data).then(r => r.data),
  delete: (id: string) => 
    api.delete(`/admin/subjects/${id}`).then(r => r.data),
};

export const examsApi = {
  getAll: (params?: any) => 
    api.get('/admin/exams', { params }).then(r => r.data),
  create: (data: any) => 
    api.post('/admin/exams', data).then(r => r.data),
  provision15Mocks: (examId: string) => 
    api.post(`/admin/exams/${examId}/provision-15-mocks`).then(r => r.data),
  update: (id: string, data: any) => 
    api.patch(`/admin/exams/${id}`, data).then(r => r.data),
  delete: (id: string) => 
    api.delete(`/admin/exams/${id}`).then(r => r.data),
};

export const hierarchyApi = {
  getTree: () => 
    api.get('/hierarchy/tree').then(r => r.data),
  getContext: (examId: string) => 
    api.get(`/hierarchy/context/${examId}`).then(r => r.data),
  getGroups: (categoryId?: string) => 
    api.get('/hierarchy/groups', { params: { categoryId } }).then(r => r.data),
  createGroup: (data: any) => 
    api.post('/hierarchy/groups', data).then(r => r.data),
  updateGroup: (id: string, data: any) => 
    api.put(`/hierarchy/groups/${id}`, data).then(r => r.data),
  deleteGroup: (id: string) => 
    api.delete(`/hierarchy/groups/${id}`).then(r => r.data),
  getChapters: (subjectId?: string) => 
    api.get('/hierarchy/chapters', { params: { subjectId } }).then(r => r.data),
  createChapter: (data: any) => 
    api.post('/hierarchy/chapters', data).then(r => r.data),
  updateChapter: (id: string, data: any) =>
    api.put(`/hierarchy/chapters/${id}`, data).then(r => r.data),
  deleteChapter: (id: string) =>
    api.delete(`/hierarchy/chapters/${id}`).then(r => r.data),
  getTopics: (chapterId?: string, subjectId?: string) => 
    api.get('/hierarchy/topics', { params: { chapterId, subjectId } }).then(r => r.data),
  createTopic: (data: any) => 
    api.post('/hierarchy/topics', data).then(r => r.data),
  updateTopic: (id: string, data: any) =>
    api.put(`/hierarchy/topics/${id}`, data).then(r => r.data),
  deleteTopic: (id: string) =>
    api.delete(`/hierarchy/topics/${id}`).then(r => r.data),
  generateBlueprintTest: (data: any) => 
    api.post('/hierarchy/tests/generate-from-blueprint', data).then(r => r.data),
  publishContent: (data: {
    contentType: 'questions' | 'mock_test' | 'notes' | 'chapter' | 'syllabus';
    categoryId?: string;
    groupId?: string;
    examId?: string;
    subjectId?: string;
    chapterId?: string;
    payload: any;
  }) => api.post('/hierarchy/publish-content', data).then(r => r.data),
};

export const stagingApi = {
  createPackages: (data: { packages: any[]; batchId?: string }) =>
    api.post('/staging/packages', data).then(r => r.data),
  getPackages: (batchId: string) =>
    api.get('/staging/packages', { params: { batchId } }).then(r => r.data),
  ingest: (batchId: string, packages: any[]) =>
    api.post('/staging/packages', { batchId, packages }).then(r => r.data),
  getAll: (params?: any) =>
    api.get('/staging/packages', { params }).then(r => r.data),
  getById: (id: string) =>
    api.get(`/staging/packages/${id}`).then(r => r.data),
  update: (id: string, data: any) =>
    api.patch(`/staging/packages/${id}`, data).then(r => r.data),
  delete: (id: string) =>
    api.delete(`/staging/packages/${id}`).then(r => r.data),
  deleteBatch: (batchId: string) =>
    api.delete(`/staging/batches/${batchId}`).then(r => r.data),
  publish: (id: string) =>
    api.post(`/staging/packages/${id}/publish`, {}, { timeout: 300000 }).then(r => r.data),
  publishBatch: (packageIds: string[]) =>
    api.post('/staging/packages/publish-batch', { packageIds }, { timeout: 300000 }).then(r => r.data),
};

export const questionsApi = {
  getPaginated: (params?: any) => 
    api.get('/admin/questions', { params }).then(r => r.data),
  create: (data: any) => 
    api.post('/admin/questions', data).then(r => r.data),
  update: (id: string, data: any) => 
    api.patch(`/admin/questions/${id}`, data).then(r => r.data),
  delete: (id: string) => 
    api.delete(`/admin/questions/${id}`).then(r => r.data),
  importBulk: (data: {
    questions: any[];
    fileName?: string;
    categoryId?: string;
    examId?: string;
    subjectId?: string;
    chapterId?: string;
    topicId?: string;
    topic?: string;
    examLanguage?: 'en' | 'hi' | 'both';
    skipDuplicates?: boolean;
  }) => api.post('/admin/questions/import', data).then(r => r.data),
  scanDuplicates: (data?: { subjectId?: string; examId?: string; limit?: number }) =>
    api.post('/admin/questions/scan-duplicates', data || {}).then(r => r.data),
  removeDuplicates: (ids: string[]) =>
    api.post('/admin/questions/remove-duplicates', { ids }).then(r => r.data),
  verifyAnswers: (data: {
    questionIds?: string[];
    subjectId?: string;
    examId?: string;
    onlyUnverified?: boolean;
    useAi?: boolean;
    limit?: number;
  }) => api.post('/admin/questions/verify-answers', data, { timeout: 180000 }).then(r => r.data),
  applyVerificationFix: (id: string, suggestedAnswer?: string) =>
    api.post(`/admin/questions/${id}/apply-verification-fix`, { suggestedAnswer }).then(r => r.data),
  translateMissing: (data?: { questionIds?: string[]; subjectId?: string; limit?: number }) =>
    api.post('/admin/questions/translate-missing', data || {}, { timeout: 180000 }).then(r => r.data),
};

export const testsApi = {
  getAll: (params?: any) => 
    api.get('/admin/tests', { params }).then(r => r.data),
  create: (data: any) => 
    api.post('/admin/tests', data).then(r => r.data),
  createWithQuestions: (data: any) => 
    api.post('/admin/tests/with-questions', data).then(r => r.data),
  autoGeneratePaper: (data: any) => 
    api.post('/admin/tests/auto-generate-paper', data).then(r => r.data),
  provisionTopicPractice: (data: any) => 
    api.post('/admin/tests/provision-topic-practice', data).then(r => r.data),
  toggleAccess: (id: string) =>
    api.patch(`/admin/tests/${id}/toggle-access`).then(r => r.data),
  update: (id: string, data: any) => 
    api.patch(`/admin/tests/${id}`, data).then(r => r.data),
  delete: (id: string) => 
    api.delete(`/admin/tests/${id}`).then(r => r.data),
  bulkToggleAccess: (testIds: string[], isFree: boolean) =>
    api.patch('/admin/tests/bulk-access', { testIds, isFree }).then(r => r.data),
  bulkDelete: (testIds: string[]) =>
    api.post('/admin/tests/bulk-delete', { testIds }).then(r => r.data),
  getStructure: (id: string) =>
    api.get(`/admin/tests/${id}/structure`).then(r => r.data),
  updateStructure: (id: string, data: { title?: string; duration?: number; sections: any[] }) =>
    api.patch(`/admin/tests/${id}/structure`, data).then(r => r.data),
};

export const aiPaperApi = {
  generate: (data: { examName: string; subjectName?: string; topic?: string; totalQuestions?: number; difficulty?: string; type?: string }) =>
    api.post('/admin/ai-paper/generate', data).then(r => r.data),
  publish: (data: any) =>
    api.post('/admin/ai-paper/publish', data).then(r => r.data),
};

export const dailyAutoPilotApi = {
  getStatus: () => 
    api.get('/daily/auto-pilot/status').then(r => r.data),
  rotate: () => 
    api.post('/daily/auto-pilot/rotate').then(r => r.data),
};

export const liveTestsApi = {
  getAll: () => 
    api.get('/admin/live-tests').then(r => r.data),
  start: (id: string) => 
    api.post(`/admin/live-tests/${id}/start`).then(r => r.data),
  pause: (id: string) => 
    api.post(`/admin/live-tests/${id}/pause`).then(r => r.data),
  extend: (id: string, minutes: number) => 
    api.post(`/admin/live-tests/${id}/extend`, { minutes }).then(r => r.data),
  broadcast: (id: string, message: string) => 
    api.post(`/admin/live-tests/${id}/broadcast`, { message }).then(r => r.data),
  end: (id: string) => 
    api.post(`/admin/live-tests/${id}/end`).then(r => r.data),
};

export const notesApi = {
  getAll: () => 
    api.get('/admin/notes').then(r => r.data),
  create: (data: any) => 
    api.post('/admin/notes', data).then(r => r.data),
  update: (id: string, data: any) => 
    api.patch(`/admin/notes/${id}`, data).then(r => r.data),
  delete: (id: string) => 
    api.delete(`/admin/notes/${id}`).then(r => r.data),
};

export const supportApi = {
  getAll: (params?: any) => 
    api.get('/tickets', { params }).then(r => r.data),
  reply: (id: string, message: string) => 
    api.post(`/tickets/${id}/reply`, { message }).then(r => r.data),
  updateStatus: (id: string, status: string) => 
    api.patch(`/tickets/${id}/status`, { status }).then(r => r.data),
};

export const blogsApi = {
  getAll: (params?: any) => 
    api.get('/blogs/admin/all', { params }).then(r => r.data.data || r.data || []),
  getById: (slug: string) => 
    api.get(`/blogs/${slug}`).then(r => r.data.data || r.data),
  create: (data: any) => 
    api.post('/blogs', data).then(r => r.data),
  update: (id: string, data: any) => 
    api.put(`/blogs/${id}`, data).then(r => r.data),
  delete: (id: string) => 
    api.delete(`/blogs/${id}`).then(r => r.data),
};

export const usersApi = {
  getAll: (params?: any) => 
    api.get('/admin/users', { params }).then(r => r.data),
  create: (data: any) =>
    api.post('/admin/users', data).then(r => r.data),
  updateStatus: (id: string, status: string) => 
    api.patch(`/admin/users/${id}/status`, { status }).then(r => r.data),
  updateRole: (id: string, role: string) => 
    api.patch(`/admin/users/${id}/role`, { role }).then(r => r.data),
  updateTeacherAssignments: (id: string, data: { assignedCategories?: string[]; assignedExams?: string[]; assignedSubjects?: string[]; instituteName?: string }) =>
    api.patch(`/admin/users/${id}/teacher-assignments`, data).then(r => r.data),
};

export const resultsApi = {
  getAll: (params?: any) => 
    api.get('/admin/results', { params }).then(r => r.data),
};

export const notificationsApi = {
  getAll: () => 
    api.get('/admin/notifications').then(r => r.data),
  send: (data: any) => 
    api.post('/admin/notifications', data).then(r => r.data),
};

export const auditLogsApi = {
  getPaginated: (params?: any) => 
    api.get('/admin/audit-logs', { params }).then(r => r.data),
};

export const bannersApi = {
  getAll: () => 
    api.get('/admin/banners').then(r => r.data),
  create: (data: any) => 
    api.post('/admin/banners', data).then(r => r.data),
  update: (id: string, data: any) => 
    api.patch(`/admin/banners/${id}`, data).then(r => r.data),
  delete: (id: string) => 
    api.delete(`/admin/banners/${id}`).then(r => r.data),
};

export const currentAffairsApi = {
  getAll: (params?: any) => 
    api.get('/daily/current-affairs', { params }).then(r => r.data.currentAffairs || []),
  create: (data: any) => 
    api.post('/daily/current-affairs', data).then(r => r.data),
  delete: (id: string) => 
    api.delete(`/daily/current-affairs/${id}`).then(r => r.data),
  aiGenerateCapsule: (data: { topic?: string; category?: string }) => 
    api.post('/daily/ai-generate-capsule', data).then(r => r.data),
  aiGenerateQuiz: (data: { title?: string; category?: string }) => 
    api.post('/daily/ai-generate-quiz', data).then(r => r.data),
};

export const plansApi = {
  getAll: () => 
    api.get('/plans/admin/all').then(r => r.data),
  create: (data: any) => 
    api.post('/plans', data).then(r => r.data),
  update: (id: string, data: any) => 
    api.patch(`/plans/${id}`, data).then(r => r.data),
  delete: (id: string) => 
    api.delete(`/plans/${id}`).then(r => r.data),
  getPaymentSettings: () =>
    api.get('/plans/payment-settings').then(r => r.data.settings),
  updatePaymentSettings: (data: { upiId: string; merchantName: string; qrNote?: string; instructions?: string; customQrImageUrl?: string }) =>
    api.put('/plans/admin/payment-settings', data).then(r => r.data),
  getRequests: (params?: { status?: string; search?: string }) =>
    api.get('/plans/admin/requests', { params }).then(r => r.data),
  actionRequest: (id: string, action: 'approve' | 'reject', remarks?: string) =>
    api.patch(`/plans/admin/requests/${id}/action`, { action, remarks }).then(r => r.data),
};

export const couponsApi = {
  getAll: () => 
    api.get('/coupons').then(r => r.data),
  create: (data: any) => 
    api.post('/coupons', data).then(r => r.data),
  update: (id: string, data: any) => 
    api.patch(`/coupons/${id}`, data).then(r => r.data),
  delete: (id: string) => 
    api.delete(`/coupons/${id}`).then(r => r.data),
};

export const ticketsApi = {
  getAll: (params?: any) => 
    api.get('/tickets', { params }).then(r => r.data),
  resolve: (id: string, data: any) => 
    api.patch(`/tickets/${id}/resolve`, data).then(r => r.data),
};

export const proctoringApi = {
  getFlaggedAttempts: () => 
    api.get('/proctoring/flagged-attempts').then(r => r.data),
  disqualify: (data: { attemptId: string; reason?: string }) => 
    api.post('/proctoring/disqualify', data).then(r => r.data),
};

export const feedbackAdminApi = {
  getAll: (params?: { status?: string; search?: string }) => 
    api.get('/feedbacks/admin', { params }).then(r => r.data),
  updateStatus: (id: string, data: { status?: string; isFeatured?: boolean }) => 
    api.patch(`/feedbacks/admin/${id}/status`, data).then(r => r.data),
  delete: (id: string) => 
    api.delete(`/feedbacks/admin/${id}`).then(r => r.data),
};

export const landingSettingsApi = {
  get: () => api.get('/settings/landing').then(r => r.data.settings),
  update: (data: any) => api.put('/settings/landing', data).then(r => r.data),
};

export const digitizerApi = {
  parsePaper: (formData: FormData) =>
    api.post('/digitizer/parse', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    }).then(r => r.data),
  parsePaperText: (data: { rawText: string; defaultMarks?: number; defaultNegativeMarks?: number; targetSubject?: string }) =>
    api.post('/digitizer/parse', data).then(r => r.data),
  ocrImage: (formData: FormData) =>
    api.post('/digitizer/ocr-image', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    }).then(r => r.data),
  createTest: (data: { testMeta: any; questions: any[]; saveToQuestionBank?: boolean }) =>
    api.post('/digitizer/create-test', data).then(r => r.data)
};

export const coursesApi = {
  getAll: () => api.get('/courses/admin/all').then(r => r.data),
  create: (data: any) => api.post('/courses', data).then(r => r.data),
  update: (id: string, data: any) => api.patch(`/courses/${id}`, data).then(r => r.data),
  delete: (id: string) => api.delete(`/courses/${id}`).then(r => r.data),
  getLectures: (courseId: string) => api.get(`/courses/admin/${courseId}/lectures`).then(r => r.data),
  addLecture: (courseId: string, data: any) => api.post(`/courses/${courseId}/lectures`, data).then(r => r.data),
  updateLecture: (courseId: string, lectureId: string, data: any) =>
    api.patch(`/courses/${courseId}/lectures/${lectureId}`, data).then(r => r.data),
  deleteLecture: (courseId: string, lectureId: string) =>
    api.delete(`/courses/${courseId}/lectures/${lectureId}`).then(r => r.data),
  getEnrollments: (params?: { type?: string; courseId?: string }) =>
    api.get('/courses/admin/enrollments', { params }).then(r => r.data),
  grantAccess: (courseId: string, userId: string) =>
    api.post(`/courses/${courseId}/grant-access`, { userId }).then(r => r.data),
};

export const staffApi = {
  getStaff: () => api.get('/admin/staff').then(r => r.data),
  createStaff: (data: any) => api.post('/admin/staff', data).then(r => r.data),
  updateStaff: (id: string, data: any) => api.patch(`/admin/staff/${id}`, data).then(r => r.data),
  deleteStaff: (id: string) => api.delete(`/admin/staff/${id}`).then(r => r.data),
  getTasks: (params?: { status?: string; assignedTo?: string; priority?: string }) =>
    api.get('/admin/staff/tasks/all', { params }).then(r => r.data),
  createTask: (data: any) => api.post('/admin/staff/tasks', data).then(r => r.data),
  updateTask: (id: string, data: any) => api.patch(`/admin/staff/tasks/${id}`, data).then(r => r.data),
  deleteTask: (id: string) => api.delete(`/admin/staff/tasks/${id}`).then(r => r.data),
};

export const reviewQueueApi = {
  getAll: (filter: 'pending' | 'changes_requested' | 'all' = 'pending') =>
    api.get('/admin/review-queue', { params: { filter } }).then(r => r.data),
  approve: (id: string, targetStatus: 'published' | 'live' | 'scheduled' = 'published', notes?: string) =>
    api.post(`/admin/review-queue/${id}/approve`, { targetStatus, notes }).then(r => r.data),
  reject: (id: string, notes: string) =>
    api.post(`/admin/review-queue/${id}/reject`, { notes }).then(r => r.data),
};

export const dailyLiveSeriesApi = {
  getAll: () => api.get('/admin/daily-live-series').then(r => r.data),
  schedule: (data: { testIds: string[]; seriesName: string; startDate: string; startTime: string; durationHours: number }) =>
    api.post('/admin/daily-live-series/schedule', data).then(r => r.data),
};

export const omrSettingsApi = {
  get: () => api.get('/plans/omr-settings').then(r => r.data),
  update: (data: { teacherFreeQuota: number; teacherProPrice: number; teacherProBooklets: number; studentPassPrice: number; enableAiCameraScan: boolean }) =>
    api.put('/plans/admin/omr-settings', data).then(r => r.data),
};

export const teachersApi = {
  getAll: () => api.get('/admin/teachers').then(r => r.data),
  verify: (id: string, isEducatorVerified: boolean) =>
    api.patch(`/admin/teachers/${id}/verify`, { isEducatorVerified, role: 'TEACHER' }).then(r => r.data),
};

export const revenueApi = {
  getOverview: () => api.get('/admin/revenue/overview').then(r => r.data),
};

export const appControlApi = {
  get: () => api.get('/settings/app-config').then(r => r.data),
  update: (data: any) => api.put('/settings/app-config', data).then(r => r.data),
};

export const integrationsApi = {
  getConfig: () => api.get('/integrations/config').then(r => r.data),
  updateConfig: (data: any) => api.put('/integrations/config', data).then(r => r.data),
  testSmtp: (to: string) => api.post('/integrations/test-smtp', { to }).then(r => r.data),
};


