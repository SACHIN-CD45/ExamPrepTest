export type UserRole = 'SUPER_ADMIN' | 'ADMIN' | 'CONTENT_MANAGER' | 'MODERATOR' | 'STUDENT';

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  rollNumber?: string;
  avatar?: string;
  role: UserRole;
  selectedState?: string;
  qualification?: string;
  socialCategory?: 'UR' | 'OBC_NCL' | 'OBC_CL' | 'EWS' | 'SC' | 'ST';
  targetExams?: string[];
  testsAttempted: number;
  avgScore: number;
  accuracy: number;
  bestRank: number;
  streakDays: number;
  lastActiveDate: string;
  status: 'active' | 'blocked';
  subscription?: {
    status: string;
    planId?: string;
    planName?: string;
    purchasedAt?: string;
    expiresAt?: string;
  };
  isPro?: boolean;
  createdAt: string;
}

export type CategoryType = 'central' | 'state';

export interface Category {
  id: string;
  name: string;
  slug: string;
  parentId?: string | null;
  type: CategoryType;
  stateName?: string;
  icon?: string;
  level: number;
  order: number;
  isActive: boolean;
  examCount?: number;
  children?: Category[];
}

export interface Exam {
  id: string;
  title: string;
  shortName: string;
  organization: string;
  categoryId: string;
  categoryName: string;
  eligibility: '10th' | '12th' | 'Graduate' | 'Post Graduate';
  description: string;
  totalTests: number;
  notesCount: number;
  isPopular: boolean;
  isActive: boolean;
  pattern: {
    durationMinutes: number;
    totalQuestions: number;
    totalMarks: number;
    negativeMarking: number;
  };
  sections: {
    name: string;
    questionsCount: number;
    marks: number;
  }[];
}

export interface QuestionOption {
  id: string; // 'A' | 'B' | 'C' | 'D'
  text: string;
  textHi?: string;
  imageUrl?: string;
}

export interface Question {
  id: string;
  text: string;
  textHi?: string;
  imageUrl?: string;
  options: QuestionOption[];
  correctOptionId: string; // e.g. 'A', 'B', 'C', 'D'
  explanation: string;
  explanationHi?: string;
  sectionName?: string;
  subjectId: string;
  subjectName: string;
  difficulty: 'easy' | 'medium' | 'hard';
  examIds: string[];
  tags: string[];
  positiveMarks?: number;
  negativeMarks?: number;
  topic?: string;
  createdAt: string;
}

export interface TestSection {
  id: string;
  name: string;
  subjectId: string;
  questionIds: string[];
  durationMinutes?: number;
  positiveMarks: number;
  negativeMarks: number;
}

export type TestType = 'full_mock' | 'sectional' | 'topic_wise' | 'pyq' | 'live' | 'practice' | 'daily_quiz';
export type TestStatus = 'draft' | 'scheduled' | 'live' | 'completed' | 'archived';

export interface MockTest {
  id: string;
  title: string;
  subtitle?: string;
  examId: string;
  examName: string;
  subjectId?: string;
  subjectName?: string;
  topic?: string;
  difficulty?: 'easy' | 'medium' | 'hard' | 'all_levels';
  type: TestType;
  status: TestStatus;
  durationMinutes: number;
  duration?: number;
  totalQuestions: number;
  totalMarks: number;
  positiveMarks: number;
  negativeMarks: number;
  attemptsCount: number;
  isLive?: boolean;
  liveStartTime?: string;
  liveEndTime?: string;
  activeCandidates?: number;
  sections: TestSection[];
  questions?: Question[];
  createdAt: string;
}

export type QuestionAttemptStatus = 
  | 'unvisited' 
  | 'not_answered' 
  | 'answered' 
  | 'marked_for_review' 
  | 'answered_and_marked';

export interface AttemptAnswer {
  questionId: string;
  selectedOptionId?: string;
  status: QuestionAttemptStatus;
  timeSpentSeconds: number;
  timeSpent?: number;
  isCorrect?: boolean;
  marksObtained?: number;
}

export interface SectionResultSummary {
  sectionId: string;
  sectionName: string;
  score: number;
  maxScore: number;
  correct: number;
  wrong: number;
  skipped: number;
  accuracy: number;
}

export interface TestAttempt {
  id: string;
  testId: string;
  testTitle: string;
  examName: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  rollNumber?: string;
  questionSnapshots?: any[];
  startTime: string;
  submitTime: string;
  answers: Record<string, AttemptAnswer>;
  score: number;
  totalMarks: number;
  correctCount: number;
  wrongCount: number;
  skippedCount: number;
  accuracy: number;
  percentile: number;
  allIndiaRank: number;
  totalParticipants: number;
  stateRank: number;
  userCategory?: 'UR' | 'OBC_NCL' | 'OBC_CL' | 'EWS' | 'SC' | 'ST';
  categoryRank?: number;
  totalCategoryParticipants?: number;
  timeSpentSeconds: number;
  sectionBreakdown: SectionResultSummary[];
  isLive?: boolean;
  isLiveResultPending?: boolean;
  liveEndTime?: string;
}

export interface LeaderboardEntry {
  rank: number;
  userId: string;
  userName: string;
  avatar?: string;
  userCategory?: string;
  categoryRank?: number;
  score: number;
  accuracy: number;
  timeTakenMinutes: number;
  state: string;
  isCurrentUser?: boolean;
  badge?: 'Gold' | 'Silver' | 'Bronze' | 'Top 10';
}

export interface ShortNote {
  id: string;
  title: string;
  categoryId: string;
  categoryName: string;
  subject: string;
  readTimeMinutes: number;
  contentMarkdown: string;
  pdfUrl?: string;
  coverImage?: string;
  isBookmarked?: boolean;
  viewsCount: number;
  isPublished: boolean;
  updatedAt: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: 'live_test' | 'new_test' | 'exam_alert' | 'study_reminder' | 'system';
  targetAudience: string;
  examId?: string;
  isRead: boolean;
  createdAt: string;
  link?: string;
}

export interface AuditLog {
  id: string;
  adminName: string;
  adminRole: string;
  action: string;
  details: string;
  ipAddress: string;
  timestamp: string;
}
