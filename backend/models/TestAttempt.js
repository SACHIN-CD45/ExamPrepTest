import mongoose from 'mongoose';

const securityEventSchema = new mongoose.Schema({
  eventType: { 
    type: String, 
    enum: [
      'TAB_SWITCH', 
      'FULLSCREEN_EXIT', 
      'APP_BACKGROUND', 
      'FACE_MISSING', 
      'MULTIPLE_FACES', 
      'VOICE_DETECTED', 
      'WINDOW_BLUR', 
      'BACK_BUTTON_ATTEMPT',
      'DEVTOOLS_ATTEMPT'
    ],
    required: true 
  },
  startedAt: { type: Date, default: Date.now },
  endedAt: { type: Date, default: Date.now },
  durationSeconds: { type: Number, default: 0 },
  occurrences: { type: Number, default: 1 },
  riskPoints: { type: Number, default: 0 },
  metadata: { type: mongoose.Schema.Types.Mixed, default: {} }
}, { _id: false });

const testAttemptSchema = new mongoose.Schema({
  testId: { type: mongoose.Schema.Types.ObjectId, ref: 'Test', required: true },
  testTitle: { type: String, required: true },
  examName: { type: String },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  userName: { type: String, required: true },
  userAvatar: { type: String },
  startTime: { type: Date, default: Date.now },
  submitTime: { type: Date, default: Date.now },
  answers: { type: Map, of: Object, default: {} },
  score: { type: Number, required: true },
  totalMarks: { type: Number, required: true },
  correctCount: { type: Number, default: 0 },
  wrongCount: { type: Number, default: 0 },
  skippedCount: { type: Number, default: 0 },
  accuracy: { type: Number, default: 0 },
  percentile: { type: Number, default: 0 },
  allIndiaRank: { type: Number, default: 1 },
  totalParticipants: { type: Number, default: 1 },
  stateRank: { type: Number, default: 1 },
  userCategory: { type: String, enum: ['UR', 'OBC_NCL', 'OBC_CL', 'EWS', 'SC', 'ST', 'ALL'], default: 'UR' },
  categoryRank: { type: Number, default: 1 },
  totalCategoryParticipants: { type: Number, default: 1 },
  timeSpentSeconds: { type: Number, default: 0 },
  sectionBreakdown: [{
    sectionId: { type: String },
    sectionName: { type: String },
    score: { type: Number },
    maxScore: { type: Number },
    correct: { type: Number },
    wrong: { type: Number },
    skipped: { type: Number },
    accuracy: { type: Number }
  }],

  // SECURE EXAM MODE & PROCTORING AUDIT DATA
  securityEvents: [securityEventSchema],
  riskScore: { type: Number, default: 0 },
  riskLevel: { 
    type: String, 
    enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'], 
    default: 'LOW' 
  },
  warningCount: { type: Number, default: 0 },
  integrityStatus: { 
    type: String, 
    enum: ['VERIFIED', 'REQUIRES_REVIEW', 'FLAGGED', 'DISQUALIFIED'], 
    default: 'VERIFIED' 
  },
  autoSubmittedDueToViolations: { type: Boolean, default: false },
  proctoringNotes: { type: String, default: '' }
}, { timestamps: true });

// High-speed Leaderboard and Candidate Ranking Indexes
testAttemptSchema.index({ testId: 1, score: -1, accuracy: -1, timeSpentSeconds: 1 });
testAttemptSchema.index({ userId: 1, createdAt: -1 });
testAttemptSchema.index({ createdAt: -1 });
testAttemptSchema.index({ integrityStatus: 1, riskLevel: 1 });

export const TestAttempt = mongoose.model('TestAttempt', testAttemptSchema);
