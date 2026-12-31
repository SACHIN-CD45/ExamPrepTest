import mongoose from 'mongoose';

const courseSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
  subtitle: { type: String, default: '', trim: true },
  description: { type: String, default: '' },
  thumbnailUrl: { type: String, default: '' },
  categoryId: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', default: null },
  examId: { type: mongoose.Schema.Types.ObjectId, ref: 'Exam', default: null },
  targetLabel: { type: String, default: '', trim: true }, // e.g. "Class 10th Board", "UP Police Constable"
  instructorName: { type: String, default: 'Examlyn Faculty', trim: true },
  instructorTitle: { type: String, default: 'Subject Expert', trim: true },
  language: { type: String, enum: ['Bilingual', 'Hindi', 'English'], default: 'Bilingual' },
  isFree: { type: Boolean, default: true },
  price: { type: Number, default: 0, min: 0 },
  originalPrice: { type: Number, default: 0, min: 0 },
  validityDays: { type: Number, default: 365, min: 1 },
  syllabusHighlights: [{ type: String }],
  tags: [{ type: String }],
  linkedTestIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Test' }],
  isPublished: { type: Boolean, default: true },
  isFeatured: { type: Boolean, default: false },
  sortOrder: { type: Number, default: 0 },
  enrolledCount: { type: Number, default: 0 },
  totalLectures: { type: Number, default: 0 },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null }
}, { timestamps: true });

courseSchema.index({ isPublished: 1, categoryId: 1, examId: 1 });
courseSchema.index({ isFree: 1, isFeatured: 1 });

export const Course = mongoose.model('Course', courseSchema);
