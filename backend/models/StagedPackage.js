import mongoose from 'mongoose';

const stagedSectionSchema = new mongoose.Schema({
  id: { type: String, required: true },
  name: { type: String, required: true },
  subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', default: null },
  positiveMarks: { type: Number, default: 2 },
  negativeMarks: { type: Number, default: 0.50 },
  questions: [{ type: mongoose.Schema.Types.Mixed }] // Stores canonical question objects
}, { _id: false });

const stagedPackageSchema = new mongoose.Schema({
  batchId: { type: String, required: true, index: true },
  fileName: { type: String, required: true },
  contentType: { 
    type: String, 
    enum: ['test', 'practice', 'notes', 'syllabus', 'pyq', 'live_test', 'questions', 'mock_test', 'topic_drill', 'quiz', 'sample_paper', 'model_paper'], 
    default: 'test' 
  },
  subType: { 
    type: String, 
    enum: ['full_mock', 'practice_test', 'subject_test', 'topic_test', 'chapter_test', 'mini_mock', 'custom', 'questions', 'drill', 'topic_drill', 'sectional', 'pyq_pattern', 'practice_set', 'revision_notes', 'formula_sheet', 'sample_paper', 'model_paper', 'board_paper'], 
    default: 'full_mock' 
  },
  hierarchy: {
    categoryId: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', default: null, index: true },
    categoryName: { type: String, default: '' },
    groupId: { type: mongoose.Schema.Types.ObjectId, ref: 'PreparationGroup', default: null },
    groupName: { type: String, default: '' },
    examId: { type: mongoose.Schema.Types.ObjectId, ref: 'Exam', default: null, index: true },
    examName: { type: String, default: '' },
    subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', default: null },
    subjectName: { type: String, default: '' },
    chapterId: { type: mongoose.Schema.Types.ObjectId, ref: 'Chapter', default: null },
    chapterName: { type: String, default: '' },
    topicId: { type: mongoose.Schema.Types.ObjectId, ref: 'Topic', default: null },
    topicName: { type: String, default: '' }
  },
  testMeta: {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    durationMinutes: { type: Number, default: 60 },
    totalMarks: { type: Number, default: 100 },
    positiveMarks: { type: Number, default: 2 },
    negativeMarks: { type: Number, default: 0.50 },
    difficulty: { type: String, enum: ['easy', 'medium', 'hard', 'all_levels'], default: 'medium' },
    mode: { type: String, enum: ['online_cbt', 'offline_omr', 'hybrid'], default: 'online_cbt' },
    isFree: { type: Boolean, default: true }
  },
  mode: { type: String, enum: ['online_cbt', 'offline_omr', 'hybrid'], default: 'online_cbt' },
  sections: [stagedSectionSchema],
  status: {
    type: String,
    enum: ['UPLOADED', 'PARSED', 'VALIDATED', 'READY_FOR_PREVIEW', 'DRAFT', 'PUBLISHED', 'FAILED'],
    default: 'PARSED',
    index: true
  },
  validationSummary: {
    totalQuestions: { type: Number, default: 0 },
    validQuestions: { type: Number, default: 0 },
    invalidQuestions: { type: Number, default: 0 },
    duplicateQuestions: { type: Number, default: 0 },
    errors: [{ type: String }],
    warnings: [{ type: String }]
  },
  publishedTestId: { type: mongoose.Schema.Types.ObjectId, ref: 'Test', default: null },
  publishSchedule: {
    isScheduled: { type: Boolean, default: false },
    publishAt: { type: Date, default: null }
  },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

// Compound index for querying staged packages by admin & status
stagedPackageSchema.index({ batchId: 1, status: 1 });
stagedPackageSchema.index({ 'hierarchy.examId': 1, status: 1 });

export const StagedPackage = mongoose.model('StagedPackage', stagedPackageSchema);
