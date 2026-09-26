import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { 
  User, 
  Category, 
  Exam, 
  Question, 
  MockTest, 
  TestAttempt, 
  AttemptAnswer, 
  QuestionAttemptStatus,
  ShortNote, 
  NotificationItem, 
  LeaderboardEntry,
  AuditLog
} from '../types';
import { SupportedLanguage } from '../lib/i18n/translations';

interface ActiveTestState {
  testId: string | null;
  test: MockTest | null;
  currentSectionId: string;
  currentQuestionIndex: number;
  answers: Record<string, AttemptAnswer>; // questionId -> AttemptAnswer
  timeRemainingSeconds: number;
  isCompleted: boolean;
  startedAt: string | null;
  liveAnnouncement: string | null;
}

interface AppStore {
  // Theme
  isDarkMode: boolean;
  toggleDarkMode: () => void;

  // Auth & User
  user: User;
  token: string | null;
  isAuthenticated: boolean;
  authModalOpen: boolean;
  authModalCallback: (() => void) | null;
  openAuthModal: (callback?: () => void) => void;
  closeAuthModal: () => void;
  requireAuth: (action: () => void) => void;
  loginStudent: (user: Partial<User>, token: string) => void;
  logoutStudent: () => void;
  setUser: (user: Partial<User>) => void;
  setUserRole: (role: User['role']) => void;

  // Universal Configuration-Driven Preparation Context
  targetGoal: {
    examId: string;
    examName: string;
    state: string;
    categoryId?: string;
    categoryName?: string;
    groupId?: string;
    groupName?: string;
    conductingBody?: string;
  };
  setTargetGoal: (
    examId: string, 
    examName: string, 
    state?: string, 
    extra?: { 
      categoryId?: string; 
      categoryName?: string; 
      groupId?: string; 
      groupName?: string;
      conductingBody?: string;
    }
  ) => void;
  goalModalOpen: boolean;
  openGoalModal: () => void;
  closeGoalModal: () => void;

  // Regional Language Engine
  language: SupportedLanguage;
  setLanguage: (lang: SupportedLanguage) => void;

  // Data Collections
  categories: Category[];
  exams: Exam[];
  questions: Question[];
  mockTests: MockTest[];
  notes: ShortNote[];
  notifications: NotificationItem[];
  leaderboard: LeaderboardEntry[];
  attempts: TestAttempt[];
  auditLogs: AuditLog[];

  // Category Actions
  addCategory: (category: Omit<Category, 'id'>) => void;
  updateCategory: (id: string, updates: Partial<Category>) => void;
  deleteCategory: (id: string) => void;

  // Exam Actions
  addExam: (exam: Omit<Exam, 'id'>) => void;
  updateExam: (id: string, updates: Partial<Exam>) => void;
  deleteExam: (id: string) => void;

  // Question Actions
  addQuestion: (question: Partial<Question> | any) => void;
  updateQuestion: (id: string, updates: Partial<Question>) => void;
  deleteQuestion: (id: string) => void;
  bulkAddQuestions: (newQuestions: Omit<Question, 'id' | 'createdAt'>[]) => number;

  // Test Actions
  addMockTest: (test: Omit<MockTest, 'id' | 'createdAt' | 'attemptsCount'>) => void;
  updateMockTest: (id: string, updates: Partial<MockTest>) => void;
  deleteMockTest: (id: string) => void;

  // Active Test Engine Actions
  activeTest: ActiveTestState;
  startTest: (test: MockTest, testQuestions?: any[]) => void;
  selectOption: (questionId: string, optionId: string) => void;
  clearAnswer: (questionId: string) => void;
  markForReview: (questionId: string) => void;
  setSection: (sectionId: string) => void;
  setQuestionIndex: (index: number) => void;
  decrementTimer: () => void;
  setLiveAnnouncement: (message: string | null) => void;
  submitTest: () => TestAttempt | null;
  recordServerAttempt: (serverAttempt: any) => void;
  resetActiveTest: () => void;

  // Notes & Bookmarks
  toggleBookmarkNote: (noteId: string) => void;
  addNote: (note: Omit<ShortNote, 'id' | 'viewsCount' | 'updatedAt'>) => void;
  updateNote: (id: string, updates: Partial<ShortNote>) => void;
  deleteNote: (id: string) => void;

  // Notifications
  markNotificationRead: (id: string) => void;
  clearAllNotifications: () => void;
  broadcastNotification: (notif: Omit<NotificationItem, 'id' | 'isRead' | 'createdAt'>) => void;

  // Live Test Admin Controls
  updateLiveTestStatus: (testId: string, status: MockTest['status']) => void;
  extendLiveTestTime: (testId: string, additionalMinutes: number) => void;
  addAuditLog: (action: string, details: string) => void;
}

export const GUEST_USER: User = {
  id: '',
  name: 'Guest Aspirant',
  email: '',
  phone: '',
  rollNumber: 'EXM-2026-LIVE89',
  avatar: '',
  role: 'STUDENT',
  selectedState: '',
  qualification: '',
  socialCategory: 'UR',
  targetExams: [],
  testsAttempted: 0,
  avgScore: 0,
  accuracy: 0,
  bestRank: 0,
  streakDays: 0,
  lastActiveDate: new Date().toISOString(),
  status: 'active',
  subscription: {
    status: 'free',
    planName: 'Free Aspirant'
  },
  isPro: false,
  createdAt: new Date().toISOString()
};

export const useStore = create<AppStore>()(
  persist(
    (set, get) => ({
      isDarkMode: false,
      toggleDarkMode: () => set((state) => {
        const next = !state.isDarkMode;
        if (next) {
          document.documentElement.classList.add('dark');
        } else {
          document.documentElement.classList.remove('dark');
        }
        return { isDarkMode: next };
      }),

      user: GUEST_USER,
      token: localStorage.getItem('student_token') || null,
      isAuthenticated: !!localStorage.getItem('student_token'),
      authModalOpen: false,
      authModalCallback: null,

      openAuthModal: (callback) => set({
        authModalOpen: true,
        authModalCallback: callback || null
      }),

      closeAuthModal: () => set({
        authModalOpen: false,
        authModalCallback: null
      }),

      requireAuth: (action) => {
        const state = get();
        if (state.isAuthenticated && state.token) {
          action();
        } else {
          set({
            authModalOpen: true,
            authModalCallback: action
          });
        }
      },

      loginStudent: (userData, token) => {
        localStorage.setItem('student_token', token);
        const rollNumber = userData.rollNumber || (userData.id ? `EXM-2026-${userData.id.slice(-6).toUpperCase()}` : 'EXM-2026-782914');
        const primaryTargetExam = userData.targetExams?.[0];
        
        set((state) => ({
          user: { ...state.user, ...userData, rollNumber },
          token,
          isAuthenticated: true,
          authModalOpen: false,
          targetGoal: primaryTargetExam
            ? {
                examId: primaryTargetExam.toLowerCase().replace(/[^a-z0-9]/g, '_'),
                examName: primaryTargetExam,
                state: userData.selectedState || 'All India'
              }
            : state.targetGoal
        }));

        const cb = get().authModalCallback;
        if (cb) {
          cb();
          set({ authModalCallback: null });
        }
      },

      logoutStudent: () => {
        localStorage.removeItem('student_token');
        set({
          user: GUEST_USER,
          token: null,
          isAuthenticated: false,
          attempts: [],
          targetGoal: {
            examId: 'all',
            examName: 'All Govt & Academic Exams',
            state: 'All India'
          }
        });
      },

      setUser: (userUpdates) => set((state) => ({
        user: { ...state.user, ...userUpdates }
      })),
      setUserRole: (role) => set((state) => ({ user: { ...state.user, role } })),

      targetGoal: {
        examId: 'all',
        examName: 'All Govt & Academic Exams',
        state: 'All India',
      },

      goalModalOpen: false,
      openGoalModal: () => set({ goalModalOpen: true }),
      closeGoalModal: () => set({ goalModalOpen: false }),

      language: (localStorage.getItem('examlyn_lang') as SupportedLanguage) || 'en',
      setLanguage: (lang) => {
        try {
          localStorage.setItem('examlyn_lang', lang);
        } catch (_) {}
        set({ language: lang });
      },

      setTargetGoal: (examId, examName, state = 'All India', extra) => {
        set((prev) => ({
          targetGoal: {
            examId,
            examName,
            state,
            categoryId: extra?.categoryId || prev.targetGoal.categoryId,
            categoryName: extra?.categoryName || prev.targetGoal.categoryName,
            groupId: extra?.groupId || prev.targetGoal.groupId,
            groupName: extra?.groupName || prev.targetGoal.groupName,
            conductingBody: extra?.conductingBody || prev.targetGoal.conductingBody,
          },
          user: {
            ...prev.user,
            targetExams: examId === 'all' ? [] : [examName],
            selectedState: state
          }
        }));
      },

      categories: [],
      exams: [],
      questions: [],
      mockTests: [],
      notes: [],
      notifications: [],
      leaderboard: [],
      attempts: [],
      auditLogs: [],

      activeTest: {
        testId: null,
        test: null,
        currentSectionId: '',
        currentQuestionIndex: 0,
        answers: {},
        timeRemainingSeconds: 0,
        isCompleted: false,
        startedAt: null,
        liveAnnouncement: null,
      },

      // Category CRUD
      addCategory: (cat) => set((state) => {
        const newCategory: Category = {
          ...cat,
          id: `cat-${Date.now()}`,
          order: state.categories.length + 1,
          examCount: 0,
        };
        return { categories: [...state.categories, newCategory] };
      }),
      updateCategory: (id, updates) => set((state) => ({
        categories: state.categories.map((c) => (c.id === id ? { ...c, ...updates } : c))
      })),
      deleteCategory: (id) => set((state) => ({
        categories: state.categories.filter((c) => c.id !== id)
      })),

      // Exam CRUD
      addExam: (examData) => set((state) => {
        const newExam: Exam = {
          ...examData,
          id: `exam-${Date.now()}`,
          totalTests: 0,
          notesCount: 0,
          isPopular: false,
          isActive: true
        };
        return { exams: [...state.exams, newExam] };
      }),
      updateExam: (id, updates) => set((state) => ({
        exams: state.exams.map((e) => (e.id === id ? { ...e, ...updates } : e))
      })),
      deleteExam: (id) => set((state) => ({
        exams: state.exams.filter((e) => e.id !== id)
      })),

      // Question CRUD
      addQuestion: (qData: any) => set((state) => {
        const qId = qData.id || qData._id || `q-${Date.now()}`;
        const newQ: Question = {
          ...qData,
          id: qId,
          createdAt: qData.createdAt || new Date().toISOString()
        };
        const existingIdx = state.questions.findIndex(q => q.id === qId);
        if (existingIdx >= 0) {
          const updated = [...state.questions];
          updated[existingIdx] = newQ;
          return { questions: updated };
        }
        return { questions: [...state.questions, newQ] };
      }),
      updateQuestion: (id, updates) => set((state) => ({
        questions: state.questions.map((q) => (q.id === id ? { ...q, ...updates } : q))
      })),
      deleteQuestion: (id) => set((state) => ({
        questions: state.questions.filter((q) => q.id !== id)
      })),
      bulkAddQuestions: (newQuestions: any[]) => {
        const timestamp = new Date().toISOString();
        const formatted: Question[] = newQuestions.map((q, idx) => ({
          ...q,
          id: q.id || q._id || `q-bulk-${Date.now()}-${idx}`,
          createdAt: q.createdAt || timestamp
        }));
        set((state) => {
          const existingMap = new Map(state.questions.map(q => [q.id, q]));
          formatted.forEach(q => existingMap.set(q.id, q));
          return { questions: Array.from(existingMap.values()) };
        });
        return formatted.length;
      },

      // Mock Test CRUD
      addMockTest: (testData) => set((state) => {
        const newTest: MockTest = {
          ...testData,
          id: `test-${Date.now()}`,
          attemptsCount: 0,
          createdAt: new Date().toISOString()
        };
        return { mockTests: [...state.mockTests, newTest] };
      }),
      updateMockTest: (id, updates) => set((state) => ({
        mockTests: state.mockTests.map((t) => (t.id === id ? { ...t, ...updates } : t))
      })),
      deleteMockTest: (id) => set((state) => ({
        mockTests: state.mockTests.filter((t) => t.id !== id)
      })),

      // Test Engine Implementation
      startTest: (test: MockTest, testQuestions?: any[]) => {
        const initialAnswers: Record<string, AttemptAnswer> = {};
        const safeSections = Array.isArray(test?.sections) && test.sections.length > 0 
          ? test.sections 
          : [{ id: 'sec_1', name: 'General Section', questionIds: [], positiveMarks: test?.positiveMarks || 1, negativeMarks: test?.negativeMarks || 0 }];
        
        // Populate all question IDs across sections as unvisited
        safeSections.forEach((sec) => {
          const qids = Array.isArray(sec?.questionIds) ? sec.questionIds : [];
          qids.forEach((qid) => {
            if (qid) {
              initialAnswers[qid] = {
                questionId: qid,
                status: 'unvisited',
                timeSpentSeconds: 0
              };
            }
          });
        });

        // Set the first question as not_answered (visited)
        const firstSectionId = safeSections[0]?.id || 'sec_1';
        const firstQId = safeSections[0]?.questionIds?.[0];
        if (firstQId && initialAnswers[firstQId]) {
          initialAnswers[firstQId].status = 'not_answered';
        }

        const safeDuration = Number(test?.durationMinutes) > 0 ? Number(test.durationMinutes) : 60;
        const normalizedTest: MockTest = {
          ...test,
          sections: safeSections.map((s, idx) => ({
            ...s,
            id: s.id || `sec_${idx + 1}`,
            name: s.name || `Section ${idx + 1}`,
            questionIds: Array.isArray(s.questionIds) ? s.questionIds : []
          }))
        };

        // Register questions in store
        if (testQuestions && Array.isArray(testQuestions) && testQuestions.length > 0) {
          const timestamp = new Date().toISOString();
          const formatted: Question[] = testQuestions.map((q, idx) => {
            const rawOpts = Array.isArray(q?.options) ? q.options : [];
            const safeOpts = rawOpts.map((opt: any, optIdx: number) => {
              if (typeof opt === 'string') {
                return {
                  id: ['A','B','C','D','E','F'][optIdx] || String.fromCharCode(65 + optIdx),
                  text: opt,
                  textHi: opt,
                  imageUrl: ''
                };
              }
              return {
                id: opt?.id || ['A','B','C','D','E','F'][optIdx] || String.fromCharCode(65 + optIdx),
                text: opt?.text || '',
                textHi: opt?.textHi || opt?.text || '',
                imageUrl: opt?.imageUrl || opt?.image || ''
              };
            });

            const stableId = q?.id || q?._id || `q_${idx}`;
            if (!initialAnswers[stableId]) {
              initialAnswers[stableId] = {
                questionId: stableId,
                status: idx === 0 ? 'not_answered' : 'unvisited',
                timeSpentSeconds: 0
              };
            }

            return {
              ...q,
              id: stableId,
              text: q?.questionText || q?.text || 'Question Prompt',
              textHi: q?.questionTextHi || q?.textHi || '',
              options: safeOpts,
              correctOptionId: q?.correctAnswer || q?.correctOptionId || null,
              explanation: q?.explanation || '',
              explanationHi: q?.explanationHi || '',
              subjectId: q?.subjectId || 'general',
              subjectName: q?.subjectName || 'General Section',
              difficulty: q?.difficulty || 'medium',
              examIds: Array.isArray(q?.examIds) ? q.examIds : [],
              tags: Array.isArray(q?.tags) ? q.tags : [],
              createdAt: q?.createdAt || timestamp
            };
          });

          // Ensure first question in answers is set as not_answered
          const firstFormattedQId = formatted[0]?.id;
          if (firstFormattedQId && initialAnswers[firstFormattedQId]) {
            initialAnswers[firstFormattedQId].status = 'not_answered';
          }

          set((state) => {
            const existingMap = new Map(state.questions.map(q => [q.id, q]));
            formatted.forEach(q => existingMap.set(q.id, q));
            return {
              questions: Array.from(existingMap.values()),
              activeTest: {
                testId: normalizedTest.id,
                test: normalizedTest,
                currentSectionId: firstSectionId,
                currentQuestionIndex: 0,
                answers: initialAnswers,
                timeRemainingSeconds: safeDuration * 60,
                isCompleted: false,
                startedAt: new Date().toISOString(),
                liveAnnouncement: null,
              }
            };
          });
          return;
        }

        set({
          activeTest: {
            testId: normalizedTest.id,
            test: normalizedTest,
            currentSectionId: firstSectionId,
            currentQuestionIndex: 0,
            answers: initialAnswers,
            timeRemainingSeconds: safeDuration * 60,
            isCompleted: false,
            startedAt: new Date().toISOString(),
            liveAnnouncement: null,
          }
        });
      },

      selectOption: (questionId, optionId) => set((state) => {
        const currentAns = state.activeTest.answers[questionId];
        const newStatus: QuestionAttemptStatus = 
          currentAns?.status === 'marked_for_review' || currentAns?.status === 'answered_and_marked'
            ? 'answered_and_marked'
            : 'answered';

        return {
          activeTest: {
            ...state.activeTest,
            answers: {
              ...state.activeTest.answers,
              [questionId]: {
                questionId,
                selectedOptionId: optionId,
                status: newStatus,
                timeSpentSeconds: (currentAns?.timeSpentSeconds || 0) + 1
              }
            }
          }
        };
      }),

      clearAnswer: (questionId) => set((state) => {
        const currentAns = state.activeTest.answers[questionId];
        return {
          activeTest: {
            ...state.activeTest,
            answers: {
              ...state.activeTest.answers,
              [questionId]: {
                questionId,
                selectedOptionId: undefined,
                status: currentAns?.status === 'answered_and_marked' ? 'marked_for_review' : 'not_answered',
                timeSpentSeconds: currentAns?.timeSpentSeconds || 0
              }
            }
          }
        };
      }),

      markForReview: (questionId) => set((state) => {
        const currentAns = state.activeTest.answers[questionId];
        let newStatus: QuestionAttemptStatus = 'marked_for_review';
        if (currentAns?.selectedOptionId) {
          newStatus = currentAns.status === 'answered_and_marked' ? 'answered' : 'answered_and_marked';
        } else {
          newStatus = currentAns?.status === 'marked_for_review' ? 'not_answered' : 'marked_for_review';
        }

        return {
          activeTest: {
            ...state.activeTest,
            answers: {
              ...state.activeTest.answers,
              [questionId]: {
                ...currentAns,
                questionId,
                status: newStatus,
                timeSpentSeconds: currentAns?.timeSpentSeconds || 0
              }
            }
          }
        };
      }),

      setSection: (sectionId) => set((state) => ({
        activeTest: {
          ...state.activeTest,
          currentSectionId: sectionId,
          currentQuestionIndex: 0
        }
      })),

      setQuestionIndex: (index) => set((state) => {
        const currentSec = state.activeTest.test?.sections.find(s => s.id === state.activeTest.currentSectionId);
        const qid = currentSec?.questionIds[index];
        const answers = { ...state.activeTest.answers };
        if (qid && answers[qid] && answers[qid].status === 'unvisited') {
          answers[qid] = { ...answers[qid], status: 'not_answered' };
        }
        return {
          activeTest: {
            ...state.activeTest,
            currentQuestionIndex: index,
            answers
          }
        };
      }),

      decrementTimer: () => set((state) => {
        if (state.activeTest.timeRemainingSeconds <= 1) {
          return {
            activeTest: {
              ...state.activeTest,
              timeRemainingSeconds: 0,
              isCompleted: true
            }
          };
        }
        return {
          activeTest: {
            ...state.activeTest,
            timeRemainingSeconds: state.activeTest.timeRemainingSeconds - 1
          }
        };
      }),

      setLiveAnnouncement: (msg) => set((state) => ({
        activeTest: { ...state.activeTest, liveAnnouncement: msg }
      })),

      submitTest: () => {
        const state = get();
        const { test, answers, startedAt, timeRemainingSeconds } = state.activeTest;
        if (!test) return null;

        const totalQuestions = Object.keys(answers).length || test.totalQuestions;
        let score = 0;
        let correctCount = 0;
        let wrongCount = 0;
        let skippedCount = 0;

        const sectionResults: Record<string, { sectionId: string; sectionName: string; score: number; maxScore: number; correct: number; wrong: number; skipped: number; accuracy: number }> = {};

        test.sections.forEach((sec) => {
          sectionResults[sec.id] = {
            sectionId: sec.id,
            sectionName: sec.name,
            score: 0,
            maxScore: sec.questionIds.length * sec.positiveMarks,
            correct: 0,
            wrong: 0,
            skipped: 0,
            accuracy: 0
          };

          sec.questionIds.forEach((qid) => {
            const userAns = answers[qid];
            const originalQ = state.questions.find(q => q.id === qid);
            if (!userAns || !userAns.selectedOptionId) {
              skippedCount++;
              sectionResults[sec.id].skipped++;
            } else if (originalQ?.correctOptionId && userAns.selectedOptionId === originalQ.correctOptionId) {
              correctCount++;
              score += sec.positiveMarks;
              sectionResults[sec.id].correct++;
              sectionResults[sec.id].score += sec.positiveMarks;
            } else if (originalQ?.correctOptionId) {
              wrongCount++;
              score -= sec.negativeMarks;
              sectionResults[sec.id].wrong++;
              sectionResults[sec.id].score -= sec.negativeMarks;
            } else {
              // Answer key hidden from client during test for security; pending server-authoritative evaluation
              sectionResults[sec.id].skipped++;
            }
          });

          const totalAttemptedInSec = sectionResults[sec.id].correct + sectionResults[sec.id].wrong;
          sectionResults[sec.id].accuracy = totalAttemptedInSec > 0 
            ? Math.round((sectionResults[sec.id].correct / totalAttemptedInSec) * 100) 
            : 0;
        });

        const totalAttempted = correctCount + wrongCount;
        const accuracy = totalAttempted > 0 ? Number(((correctCount / totalAttempted) * 100).toFixed(1)) : 0;
        const timeSpentSeconds = (test.durationMinutes * 60) - timeRemainingSeconds;

        // 1. Calculate dynamic percentile strictly (0 - 100%)
        const scoreRatio = Math.max(0, Math.min(1, score / Math.max(1, test.totalMarks)));
        const percentile = Number(Math.min(99.8, Math.max(15.0, (scoreRatio * 75 + (accuracy * 0.20) + 5))).toFixed(1));

        // 2. Mathematically Sound Rank Calculation (Rank <= totalParticipants ALWAYS)
        const baseParticipants = Math.max(1, (test.attemptsCount || 0) + 1);
        const computedRank = Math.max(1, Math.round(((100 - percentile) / 100) * (baseParticipants - 1)) + 1);
        const allIndiaRank = Math.min(baseParticipants, computedRank);
        const totalParticipants = baseParticipants;
        const stateRank = Math.max(1, Math.min(allIndiaRank, Math.round(allIndiaRank * 0.08)));

        const isLive = test.type === 'live' || test.isLive || test.status === 'live';

        // 3. Preserve the EXACT questions belonging to THIS test
        const testQIds = test.sections ? test.sections.flatMap(s => s.questionIds) : [];
        const questionSnapshots = testQIds.map(qid => state.questions.find(q => q.id === qid)).filter(Boolean);

        const attemptRecord: TestAttempt = {
          id: `attempt-${Date.now()}`,
          testId: test.id,
          testTitle: test.title,
          examName: test.examName,
          userId: state.user.id,
          userName: state.user.name,
          userAvatar: state.user.avatar,
          rollNumber: state.user.rollNumber || (state.user.id ? `EXM-2026-${state.user.id.slice(-6).toUpperCase()}` : 'EXM-2026-LIVE89'),
          startTime: startedAt || new Date().toISOString(),
          submitTime: new Date().toISOString(),
          answers,
          questionSnapshots: questionSnapshots.length > 0 ? (questionSnapshots as any) : undefined,
          score: Math.max(0, Number(score.toFixed(2))),
          totalMarks: test.totalMarks,
          correctCount,
          wrongCount,
          skippedCount,
          accuracy,
          percentile,
          allIndiaRank,
          totalParticipants,
          stateRank,
          userCategory: state.user.socialCategory || 'UR',
          categoryRank: Math.max(1, Math.min(allIndiaRank, Math.round(allIndiaRank * 0.35))),
          totalCategoryParticipants: Math.max(1, Math.round(totalParticipants * 0.35)),
          timeSpentSeconds,
          sectionBreakdown: Object.values(sectionResults),
          isLive,
          isLiveResultPending: isLive,
          liveEndTime: test.liveEndTime || new Date(Date.now() + 1000 * 60 * 60 * 3).toISOString()
        };

        // Increment attempts count on test
        const updatedMockTests = state.mockTests.map((t) => 
          t.id === test.id ? { ...t, attemptsCount: (t.attemptsCount || 0) + 1 } : t
        );

        set({
          attempts: [attemptRecord, ...state.attempts],
          mockTests: updatedMockTests,
          user: {
            ...state.user,
            testsAttempted: state.user.testsAttempted + 1,
            avgScore: Number(((state.user.avgScore * state.user.testsAttempted + score) / (state.user.testsAttempted + 1)).toFixed(1)),
            accuracy: Number(((state.user.accuracy + accuracy) / 2).toFixed(1))
          },
          activeTest: {
            ...state.activeTest,
            isCompleted: true
          }
        });

        return attemptRecord;
      },

      recordServerAttempt: (serverAttempt) => set((state) => {
        if (!serverAttempt) return state;
        const normalizedId = String(serverAttempt.id || serverAttempt._id);
        const normalized: TestAttempt = {
          ...serverAttempt,
          id: normalizedId,
          testId: String(serverAttempt.testId?._id || serverAttempt.testId || state.activeTest.testId || 'test'),
          answers: serverAttempt.evaluatedAnswers || serverAttempt.answers || {},
        };
        const remaining = state.attempts.filter(a => a.id !== normalizedId && a.id !== String(serverAttempt._id));
        return {
          attempts: [normalized, ...remaining],
          activeTest: {
            ...state.activeTest,
            isCompleted: true
          }
        };
      }),

      resetActiveTest: () => set({
        activeTest: {
          testId: null,
          test: null,
          currentSectionId: '',
          currentQuestionIndex: 0,
          answers: {},
          timeRemainingSeconds: 0,
          isCompleted: false,
          startedAt: null,
          liveAnnouncement: null,
        }
      }),

      // Notes
      toggleBookmarkNote: (noteId) => set((state) => ({
        notes: state.notes.map((n) => (n.id === noteId ? { ...n, isBookmarked: !n.isBookmarked } : n))
      })),
      addNote: (noteData) => set((state) => {
        const newNote: ShortNote = {
          ...noteData,
          id: `note-${Date.now()}`,
          viewsCount: 0,
          updatedAt: new Date().toISOString().split('T')[0]
        };
        return { notes: [newNote, ...state.notes] };
      }),
      updateNote: (id, updates) => set((state) => ({
        notes: state.notes.map((n) => (n.id === id ? { ...n, ...updates } : n))
      })),
      deleteNote: (id) => set((state) => ({
        notes: state.notes.filter((n) => n.id !== id)
      })),

      // Notifications
      markNotificationRead: (id) => set((state) => ({
        notifications: state.notifications.map((n) => (n.id === id ? { ...n, isRead: true } : n))
      })),
      clearAllNotifications: () => set({ notifications: [] }),
      broadcastNotification: (notifData) => set((state) => {
        const newNotif: NotificationItem = {
          ...notifData,
          id: `notif-${Date.now()}`,
          isRead: false,
          createdAt: 'Just now'
        };
        return { notifications: [newNotif, ...state.notifications] };
      }),

      // Admin Live Controls
      updateLiveTestStatus: (testId, status) => set((state) => ({
        mockTests: state.mockTests.map((t) => (t.id === testId ? { ...t, status, isLive: status === 'live' } : t))
      })),
      extendLiveTestTime: (testId, additionalMinutes) => set((state) => {
        // If active test is this test, also increase time remaining
        const active = state.activeTest;
        let newActive = active;
        if (active.testId === testId) {
          newActive = {
            ...active,
            timeRemainingSeconds: active.timeRemainingSeconds + (additionalMinutes * 60),
            liveAnnouncement: `⏱️ Admin has extended test time by +${additionalMinutes} minutes!`
          };
        }
        return {
          activeTest: newActive,
          mockTests: state.mockTests.map((t) => 
            t.id === testId ? { ...t, durationMinutes: t.durationMinutes + additionalMinutes } : t
          )
        };
      }),
      addAuditLog: (action, details) => set((state) => ({
        auditLogs: [
          {
            id: `log-${Date.now()}`,
            adminName: state.user.name,
            adminRole: state.user.role,
            action,
            details,
            ipAddress: '127.0.0.1',
            timestamp: new Date().toLocaleString('en-IN')
          },
          ...state.auditLogs
        ]
      }))
    }),
    {
      name: 'prepmaster-pro-storage',
      partialize: (state) => ({
        isDarkMode: state.isDarkMode,
        user: state.user,
        targetGoal: state.targetGoal,
        language: state.language,
        activeTest: state.activeTest
      })
    }
  )
);
