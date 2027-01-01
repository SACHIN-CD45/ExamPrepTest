import mongoose from 'mongoose';

const questionOptionSchema = new mongoose.Schema({
  id: { type: String, required: true }, // 'A' | 'B' | 'C' | 'D'
  text: { type: String, required: true },
  textHi: { type: String, default: '' },
  image: { type: String, default: '' },
  imageUrl: { type: String, default: '' }
}, { _id: false });

const questionSchema = new mongoose.Schema({
  questionText: { type: String, required: true, trim: true },
  questionTextHi: { type: String, default: '', trim: true },
  questionType: { 
    type: String, 
    default: 'single_choice',
    trim: true,
    lowercase: true
  },
  options: [questionOptionSchema],
  correctAnswer: { type: String, required: true }, // e.g. 'A' | 'B' | 'C' | 'D' | '45.5' | 'A-2, B-4'
  explanation: { type: String, required: true, trim: true },
  explanationHi: { type: String, default: '', trim: true },
  
  // High-Definition Figures & Diagrams
  image: { type: String, default: '' },
  imageUrl: { type: String, default: '' },
  diagramUrl: { type: String, default: '' },

  // Comprehension / Paragraph / Passage & Reasoning Puzzles
  passage: { type: String, default: '' },
  passageHi: { type: String, default: '' },
  puzzleInfo: { type: String, default: '' },
  direction: { type: String, default: '' },
  directionHi: { type: String, default: '' },

  // Match the Following (List-I / Column A & List-II / Column B)
  columnA: [{
    id: { type: String },
    text: { type: String },
    textHi: { type: String, default: '' },
    image: { type: String, default: '' }
  }],
  columnB: [{
    id: { type: String },
    text: { type: String },
    textHi: { type: String, default: '' },
    image: { type: String, default: '' }
  }],
  matchPairs: [{
    leftId: { type: String },
    rightId: { type: String }
  }],

  // Fill in the Blank & Numerical Inputs
  blankAnswer: { type: String, default: '' },
  numericalRange: {
    min: { type: Number },
    max: { type: Number }
  },

  subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', default: null, index: true },
  chapterId: { type: mongoose.Schema.Types.ObjectId, ref: 'Chapter', default: null, index: true },
  topicId: { type: mongoose.Schema.Types.ObjectId, ref: 'Topic', default: null, index: true },
  topic: { type: String, default: '', trim: true },
  groupId: { type: mongoose.Schema.Types.ObjectId, ref: 'PreparationGroup', default: null, index: true },
  examIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Exam' }],
  categoryIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Category' }],
  difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'medium', index: true },
  examLanguage: { type: String, enum: ['en', 'hi', 'both'], default: 'both' },
  marks: { type: Number, default: 2 },
  negativeMarks: { type: Number, default: 0.50 },
  tags: [{ type: String, trim: true }],
  source: { type: String, default: 'QuestionBank' },
  status: { type: String, enum: ['draft', 'published', 'archived'], default: 'published' },
  verification: {
    status: { type: String, enum: ['unverified', 'verified', 'flagged_wrong', 'needs_review'], default: 'unverified', index: true },
    confidence: { type: Number, default: 0, min: 0, max: 100 },
    suggestedAnswer: { type: String, default: '' },
    reason: { type: String, default: '' },
    provider: { type: String, default: '' },
    checkedAt: { type: Date, default: null }
  },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

questionSchema.index({ subjectId: 1, difficulty: 1, status: 1 });
questionSchema.index({ chapterId: 1, difficulty: 1, status: 1 });
questionSchema.index({ topicId: 1, difficulty: 1, status: 1 });
questionSchema.index({ examIds: 1, status: 1 });
// Automatic question type and diagram/passage normalization
questionSchema.pre('validate', function(next) {
  if (this.questionType) {
    let t = String(this.questionType).toLowerCase().trim();
    if (['mcq', 'single', 'scq', 'single_choice_question', 'objective'].includes(t)) {
      this.questionType = 'single_choice';
    } else if (['msq', 'multi', 'multiple', 'multi_choice'].includes(t)) {
      this.questionType = 'multiple_choice';
    } else if (['paragraph', 'comprehension', 'case_study', 'reading_comprehension'].includes(t)) {
      this.questionType = 'passage';
    } else if (['integer', 'nat'].includes(t)) {
      this.questionType = 'numerical';
    } else if (['diagram', 'image', 'figure', 'image_based'].includes(t)) {
      this.questionType = 'diagram_based';
    } else if (['blank', 'fill_in_the_blank'].includes(t)) {
      this.questionType = 'fill_blank';
    } else if (['matrix', 'matching'].includes(t)) {
      this.questionType = 'match_the_following';
    } else if (['theory', 'written', 'essay'].includes(t)) {
      this.questionType = 'subjective';
    }
  }

  // Ensure diagramUrl / image are kept in sync
  if (!this.imageUrl && (this.image || this.diagramUrl)) {
    this.imageUrl = this.image || this.diagramUrl;
  }
  if (!this.diagramUrl && (this.image || this.imageUrl)) {
    this.diagramUrl = this.image || this.imageUrl;
  }

  next();
});

export const Question = mongoose.model('Question', questionSchema);
