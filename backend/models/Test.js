import mongoose from 'mongoose';

const testSectionSchema = new mongoose.Schema({
  id: { type: String, required: true },
  name: { type: String, required: true },
  subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject' },
  questionIds: [{ type: mongoose.Schema.Types.Mixed }],
  positiveMarks: { type: Number, default: 2 },
  negativeMarks: { type: Number, default: 0.50 }
}, { _id: false });

const testSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  examId: { type: mongoose.Schema.Types.ObjectId, ref: 'Exam', required: true },
  subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject' },
  chapterId: { type: mongoose.Schema.Types.ObjectId, ref: 'Chapter' },
  topicId: { type: mongoose.Schema.Types.ObjectId, ref: 'Topic' },
  topic: { type: String, default: '' },
  categoryIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Category' }],
  type: { 
    type: String, 
    enum: [
      'practice', 
      'practice_test',
      'practice_set',
      'full_mock', 
      'sectional', 
      'subject_test', 
      'topic_wise', 
      'topic_test',
      'topic_drill',
      'chapter_test', 
      'mini_mock', 
      'pyq',
      'pyq_pattern',
      'live', 
      'live_test', 
      'daily_quiz',
      'quiz',
      'drill',
      'questions',
      'sample_paper',
      'model_paper',
      'board_paper'
    ], 
    default: 'full_mock' 
  },
  isSamplePaper: { type: Boolean, default: false },
  board: { type: String, default: '', trim: true }, // e.g. 'BSEB', 'CBSE', 'UPMSP', 'ICSE'
  classLevel: { type: String, default: '', trim: true }, // e.g. 'Class 10', 'Class 12', 'Class 9', 'Class 11'
  mode: {
    type: String,
    enum: ['online_cbt', 'offline_omr', 'hybrid'],
    default: 'online_cbt'
  },
  difficulty: {
    type: String,
    enum: ['easy', 'medium', 'hard', 'all_levels'],
    default: 'medium'
  },
  isMegaMock: { type: Boolean, default: false },
  isPyq: { type: Boolean, default: false },
  isPYQ: { type: Boolean, default: false },
  year: { type: Number },
  shift: { type: String, default: '' },
  expectedCutoffs: {
    ur: { type: Number, default: 0 },
    obc: { type: Number, default: 0 },
    ews: { type: Number, default: 0 },
    sc: { type: Number, default: 0 },
    st: { type: Number, default: 0 }
  },
  topperAverageSpeedSeconds: { type: Number, default: 35 },
  duration: { type: Number, required: true, default: 60 }, // minutes
  totalMarks: { type: Number, required: true, default: 200 },
  positiveMarks: { type: Number, default: 2 },
  negativeMarks: { type: Number, default: 0.50 },
  totalQuestions: { type: Number, default: 0 },
  sections: [testSectionSchema],
  questionIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Question' }],
  
  // IMMUTABLE TEST QUESTION SNAPSHOTS (With Bilingual EN/HI Support, Diagrams & Specialized Formats)
  questionSnapshots: [{
    questionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Question' },
    questionText: String,
    questionTextHi: String,
    questionType: { type: String, default: 'single_choice' },
    image: String,
    imageUrl: String,
    diagramUrl: String,
    passage: String,
    passageHi: String,
    puzzleInfo: String,
    direction: String,
    directionHi: String,
    options: [{
      id: String,
      text: String,
      textHi: String,
      image: String,
      imageUrl: String
    }],
    correctAnswer: String,
    explanation: String,
    explanationHi: String,
    subjectName: String,
    difficulty: String,
    positiveMarks: Number,
    negativeMarks: Number,
    columnA: [{
      id: String,
      text: String,
      textHi: String,
      image: String
    }],
    columnB: [{
      id: String,
      text: String,
      textHi: String,
      image: String
    }],
    matchPairs: [{
      leftId: String,
      rightId: String
    }],
    blankAnswer: String,
    numericalRange: {
      min: Number,
      max: Number
    }
  }],

  language: { type: String, default: 'both' },
  leaderboardEnabled: { type: Boolean, default: true },
  solutionVisibility: { type: String, enum: ['immediately', 'after_test_end', 'never'], default: 'immediately' },
  
  // PAYWALL ACCESS CONTROL (Free Demo vs Examlyn Test Pass)
  isFree: { type: Boolean, default: false },
  requiresPass: { type: Boolean, default: true },
  accessType: { 
    type: String, 
    enum: ['free', 'pass_required', 'premium'], 
    default: 'pass_required' 
  },
  targetAudience: {
    type: String,
    enum: ['all', 'students_only', 'coaching_teachers_only'],
    default: 'all'
  },
  isTeacherExclusive: { type: Boolean, default: false },
  attemptsCount: { type: Number, default: 0 },

  // LIVE ARENA REAL SCHEDULE & PRE-REGISTRATION
  startAt: { type: Date, default: null },
  endAt: { type: Date, default: null },
  liveStartDate: { type: Date, default: null },
  liveEndDate: { type: Date, default: null },
  isLive: { type: Boolean, default: false },
  registeredUserIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  registeredCandidatesCount: { type: Number, default: 0 },

  // DAILY LIVE SERIES & SERIES GROUPING
  seriesName: { type: String, default: '', trim: true },
  isDailyLiveSeries: { type: Boolean, default: false },
  dailySlotDate: { type: String, default: '', trim: true }, // YYYY-MM-DD (IST)

  // UNIQUE PAPER CODE FOR TEACHER QR & INSTANT ANSWER KEY LOOKUP
  paperCode: {
    type: String,
    unique: true,
    sparse: true,
    trim: true,
    uppercase: true
  },

  // STAFF REVIEW & APPROVAL WORKFLOW (Uploader -> Checker -> Publisher)
  reviewStatus: {
    type: String,
    enum: ['pending', 'approved', 'changes_requested'],
    default: 'approved'
  },
  reviewerNotes: { type: String, default: '' },
  submittedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  reviewedAt: { type: Date, default: null },

  status: { 
    type: String, 
    enum: ['draft', 'review', 'scheduled', 'published', 'live', 'completed', 'archived'], 
    default: 'scheduled' 
  },
  scheduledAt: { type: Date, default: null, index: true },
  publishedAt: { type: Date, default: null },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },

  // SECURE EXAM MODE & PROCTORING CONFIGURATION
  securityMode: { 
    type: String, 
    enum: ['practice', 'standard', 'secure'], 
    default: 'secure' 
  },
  securityConfig: {
    requireFullscreen: { type: Boolean, default: true },
    requireCamera: { type: Boolean, default: true },
    requireAudio: { type: Boolean, default: true },
    monitorFacePresence: { type: Boolean, default: true },
    detectMultipleFaces: { type: Boolean, default: true },
    detectVoice: { type: Boolean, default: true },
    detectTabSwitch: { type: Boolean, default: true },
    detectAppBackground: { type: Boolean, default: true },
    preventScreenSleep: { type: Boolean, default: true },
    maxWarnings: { type: Number, default: 5 },
    autoSubmitOnMaxViolations: { type: Boolean, default: true }
  }
}, { timestamps: true });

// High-speed compound indexes for query execution & 10k concurrent reads
testSchema.index({ status: 1, type: 1, createdAt: -1 });
testSchema.index({ status: 1, scheduledAt: 1 });
testSchema.index({ examId: 1, status: 1, type: 1 });
testSchema.index({ subjectId: 1, status: 1 });
testSchema.index({ type: 1, status: 1 });
testSchema.index({ isSamplePaper: 1, status: 1 });
testSchema.index({ board: 1, classLevel: 1, status: 1 });
testSchema.index({ isDailyLiveSeries: 1, dailySlotDate: 1, status: 1 });
testSchema.index({ isLive: 1, status: 1, liveStartDate: 1, liveEndDate: 1 });
testSchema.index({ reviewStatus: 1, status: 1, createdAt: -1 });
testSchema.index({ targetAudience: 1, status: 1 });

export const Test = mongoose.model('Test', testSchema);
