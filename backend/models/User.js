import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  phone: { type: String },
  rollNumber: { 
    type: String, 
    unique: true, 
    sparse: true,
    default: function() {
      const year = new Date().getFullYear();
      const randomDigits = Math.floor(100000 + Math.random() * 900000);
      return `EXM-${year}-${randomDigits}`;
    }
  },
  passwordHash: { type: String },
  avatar: { type: String },
  role: { 
    type: String, 
    enum: ['SUPER_ADMIN', 'ADMIN', 'CONTENT_MANAGER', 'MODERATOR', 'STUDENT', 'TEACHER'], 
    default: 'STUDENT' 
  },
  staffDesignation: { type: String, default: '', trim: true },
  staffPermissions: [{
    type: String,
    enum: [
      'UPLOAD_QUESTIONS',
      'UPLOAD_PAPERS',
      'REVIEW_CONTENT',
      'PUBLISH_LIVE',
      'MANAGE_COURSES',
      'MANAGE_NOTES',
      'MANAGE_SUPPORT',
      'MANAGE_TEACHERS',
      'VIEW_ANALYTICS'
    ]
  }],
  assignedCategories: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Category' }],
  assignedExams: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Exam' }],
  assignedSubjects: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Subject' }],
  instituteName: { type: String, default: '' },
  coachingWatermark: { type: String, default: '' },
  isEducatorVerified: { type: Boolean, default: false },
  selectedState: { type: String, default: 'Bihar' },
  qualification: { type: String, default: 'Graduate' },
  socialCategory: { 
    type: String, 
    enum: ['UR', 'OBC_NCL', 'OBC_CL', 'EWS', 'SC', 'ST'], 
    default: 'UR' 
  },
  targetExams: [{ type: String }],
  activeContext: {
    categoryId: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', default: null },
    categoryName: { type: String, default: '' },
    groupId: { type: mongoose.Schema.Types.ObjectId, ref: 'PreparationGroup', default: null },
    groupName: { type: String, default: '' },
    examId: { type: mongoose.Schema.Types.ObjectId, ref: 'Exam', default: null },
    examName: { type: String, default: '' },
    examSlug: { type: String, default: '' }
  },
  testsAttempted: { type: Number, default: 0 },
  avgScore: { type: Number, default: 0 },
  accuracy: { type: Number, default: 0 },
  bestRank: { type: Number, default: 0 },
  streakDays: { type: Number, default: 1 },
  status: { type: String, enum: ['active', 'blocked'], default: 'active' },
  subscription: {
    status: { type: String, enum: ['free', 'pro'], default: 'free' },
    planId: { type: mongoose.Schema.Types.ObjectId, ref: 'Plan' },
    planName: { type: String, default: 'Free Aspirant' },
    purchasedAt: { type: Date },
    expiresAt: { type: Date }
  },
  teacherSubscription: {
    status: { type: String, enum: ['free', 'pro'], default: 'free' },
    bookletsLimit: { type: Number, default: 0 },
    bookletsUsed: { type: Number, default: 0 },
    freeQuotaMonth: { type: String, default: '' },
    freeQuotaUsed: { type: Number, default: 0 },
    purchasedAt: { type: Date },
    expiresAt: { type: Date }
  },
  // Two-Factor Authentication (SuperAdmin & Staff Security)
  twoFactorEnabled: { type: Boolean, default: false },
  twoFactorMethod: { type: String, enum: ['none', 'totp', 'email'], default: 'none' },
  twoFactorSecret: { type: String, default: '' },
  twoFactorPendingSecret: { type: String, default: '' },
  twoFactorBackupHashes: [{ type: String }]
}, { timestamps: true });

// Strict Security: Never expose passwordHash or 2FA secrets in API JSON responses
userSchema.set('toJSON', {
  transform: function(doc, ret) {
    delete ret.passwordHash;
    delete ret.twoFactorSecret;
    delete ret.twoFactorPendingSecret;
    delete ret.twoFactorBackupHashes;
    return ret;
  }
});

userSchema.set('toObject', {
  transform: function(doc, ret) {
    delete ret.passwordHash;
    delete ret.twoFactorSecret;
    delete ret.twoFactorPendingSecret;
    delete ret.twoFactorBackupHashes;
    return ret;
  }
});

userSchema.index({ role: 1, status: 1 });

export const User = mongoose.model('User', userSchema);

