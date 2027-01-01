import mongoose from 'mongoose';

const noteSchema = new mongoose.Schema({
  title: { type: String, required: true },
  titleHi: { type: String, default: '' },
  slug: { type: String },
  language: { type: String, enum: ['en', 'hi', 'both'], default: 'both' },
  year: { type: Number, default: null },
  examYearLabel: { type: String, default: '' },
  categoryId: { type: mongoose.Schema.Types.ObjectId, ref: 'Category' },
  categoryIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Category' }],
  categoryName: { type: String, default: '' },
  subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject' },
  subject: { type: String, default: 'General Studies' },
  examIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Exam' }],
  examName: { type: String, default: '' },
  chapterId: { type: mongoose.Schema.Types.ObjectId, ref: 'Chapter', default: null },
  chapter: { type: String, default: '' },
  topicId: { type: mongoose.Schema.Types.ObjectId, ref: 'Topic', default: null },
  topic: { type: String, default: '' },
  materialType: { 
    type: String, 
    enum: ['revision_notes', 'pdf_capsule', 'formula_sheet', 'handwritten', 'summary', 'previous_year_pdf'], 
    default: 'revision_notes' 
  },
  readTimeMinutes: { type: Number, default: 5 },
  content: { type: String, default: '' },
  contentMarkdown: { type: String, default: '' },
  pdfUrl: { type: String, default: '' },
  coverImage: { type: String, default: '' },
  viewsCount: { type: Number, default: 0 },
  isFree: { type: Boolean, default: true },
  requiresPass: { type: Boolean, default: false },
  status: { type: String, enum: ['published', 'draft', 'review', 'scheduled', 'archived'], default: 'published' },
  scheduledAt: { type: Date, default: null, index: true },
  publishedAt: { type: Date, default: null },
  isPublished: { type: Boolean, default: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

export const Note = mongoose.model('Note', noteSchema);
