import mongoose from 'mongoose';

const enrollmentSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  courseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
  enrollmentType: { type: String, enum: ['free', 'paid', 'admin_grant'], default: 'free' },
  amountPaid: { type: Number, default: 0, min: 0 },
  orderRef: { type: String, default: '' },
  enrolledAt: { type: Date, default: Date.now },
  expiresAt: { type: Date, default: null },
  completedLectureIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'VideoLecture' }],
  lastLectureId: { type: mongoose.Schema.Types.ObjectId, ref: 'VideoLecture', default: null },
  lastWatchedAt: { type: Date, default: null },
  progressPercent: { type: Number, default: 0, min: 0, max: 100 },
  status: { type: String, enum: ['active', 'expired', 'revoked'], default: 'active' }
}, { timestamps: true });

enrollmentSchema.index({ userId: 1, courseId: 1 }, { unique: true });

export const Enrollment = mongoose.model('Enrollment', enrollmentSchema);
