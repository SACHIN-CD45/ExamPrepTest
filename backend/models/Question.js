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
    enum: [
      'single_choice', 
      'multiple_choice', 
      'numerical', 
      'fill_blank', 
      'match_the_following', 
      'matrix_match', 
      'diagram_based', 
      'subjective', 
      'descriptive'
    ], 
    default: 'single_choice' 
  },
  options: [questionOptionSchema],
  correctAnswer: { type: String, required: true }, // e.g. 'A' | 'B' | 'C' | 'D' | '45.5' | 'A-2, B-4'
  explanation: { type: String, required: true, trim: true },
  explanationHi: { type: String, default: '', trim: true },
  
  // High-Definition Figures & Diagrams
  image: { type: String, default: '' },
  imageUrl: { type: String, default: '' },
  diagramUrl: { type: String, default: '' },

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
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

questionSchema.index({ subjectId: 1, difficulty: 1, status: 1 });
questionSchema.index({ chapterId: 1, difficulty: 1, status: 1 });
questionSchema.index({ topicId: 1, difficulty: 1, status: 1 });
questionSchema.index({ examIds: 1, status: 1 });
questionSchema.index({ createdAt: -1 });

export const Question = mongoose.model('Question', questionSchema);
