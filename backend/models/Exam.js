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
  stateId: { type: mongoose.Schema.Types.ObjectId, ref: 'State', default: null },
  qualificationIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Qualification' }],
  subjectIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Subject' }],
  logo: { type: String, default: '' },
  syllabus: { type: String, default: '' },
  eligibility: { type: String, default: '' },
  examPattern: { type: String, default: '' },
  duration: { type: Number, required: true, default: 60 }, // minutes
  totalMarks: { type: Number, required: true, default: 200 },
  positiveMarks: { type: Number, default: 2 },
  negativeMarks: { type: Number, default: 0.50 },
  sections: [examSectionSchema],
  status: { 
    type: String, 
    enum: ['draft', 'published', 'archived'], 
    default: 'published' 
  }
}, { timestamps: true });

examSchema.index({ name: 'text', conductingBody: 'text' });

export const Exam = mongoose.model('Exam', examSchema);
