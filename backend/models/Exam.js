import mongoose from 'mongoose';

const examSectionSchema = new mongoose.Schema({
  name: { type: String, required: true },
  subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject' },
  questionsCount: { type: Number, default: 25 },
  marks: { type: Number, default: 50 },
  positiveMarks: { type: Number, default: 2 },
  negativeMarks: { type: Number, default: 0.50 }
});

const examSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
  description: { type: String, default: '' },
  conductingBody: { type: String, required: true, trim: true },
  categoryIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Category' }],
  groupId: { type: mongoose.Schema.Types.ObjectId, ref: 'PreparationGroup', default: null, index: true },
  stateId: { type: mongoose.Schema.Types.ObjectId, ref: 'State', default: null },
  qualificationIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Qualification' }],
  subjectIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Subject' }],
  logo: { type: String, default: '' },
  syllabus: { type: String, default: '' },
  eligibility: { type: String, default: '' },
  examPattern: { type: String, default: '' },
  duration: { type: Number, required: true, default: 60 }, // minutes
  totalQuestions: { type: Number, default: 100 },
  totalMarks: { type: Number, required: true, default: 200 },
  positiveMarks: { type: Number, default: 2 },
  negativeMarks: { type: Number, default: 0.50 },
  sections: [examSectionSchema],
  
  // Universal Configuration-Driven Modules
  enabledModules: {
    practice: { enabled: { type: Boolean, default: true } },
    topicPractice: { enabled: { type: Boolean, default: true } },
    chapterTests: { enabled: { type: Boolean, default: false } },
    subjectTests: { enabled: { type: Boolean, default: true } },
    mockTests: { enabled: { type: Boolean, default: true } },
    testSeries: { enabled: { type: Boolean, default: true } },
    notes: { enabled: { type: Boolean, default: true } },
    syllabus: { enabled: { type: Boolean, default: true } },
    pyq: { enabled: { type: Boolean, default: true } },
    liveTests: { enabled: { type: Boolean, default: false } },
    analytics: { enabled: { type: Boolean, default: true } }
  },

  // Configurable Level Distributions (Percentages)
  levelDistributions: {
    level1: {
      easy: { type: Number, default: 70 },
      medium: { type: Number, default: 30 },
      hard: { type: Number, default: 0 }
    },
    level2: {
      easy: { type: Number, default: 30 },
      medium: { type: Number, default: 50 },
      hard: { type: Number, default: 20 }
    },
    level3: {
      easy: { type: Number, default: 0 },
      medium: { type: Number, default: 50 },
      hard: { type: Number, default: 50 }
    }
  },

  mode: {
    type: String,
    enum: ['online_cbt', 'offline_omr', 'hybrid'],
    default: 'online_cbt'
  },

  status: { 
    type: String, 
    enum: ['draft', 'published', 'archived'], 
    default: 'published' 
  }
}, { timestamps: true });

examSchema.index({ name: 'text', conductingBody: 'text' });

export const Exam = mongoose.model('Exam', examSchema);
