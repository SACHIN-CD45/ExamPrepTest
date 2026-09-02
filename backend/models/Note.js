import mongoose from 'mongoose';

const noteSchema = new mongoose.Schema({
  title: { type: String, required: true },
  categoryId: { type: mongoose.Schema.Types.ObjectId, ref: 'Category' },
  categoryName: { type: String, default: '' },
  subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject' },
  subject: { type: String, default: 'General Studies' },
  examIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Exam' }],
  readTimeMinutes: { type: Number, default: 5 },
  contentMarkdown: { type: String, required: true },
  pdfUrl: { type: String, default: '' },
  coverImage: { type: String, default: '' },
  viewsCount: { type: Number, default: 0 },
  status: { type: String, enum: ['published', 'draft', 'archived'], default: 'published' },
  isPublished: { type: Boolean, default: true }
}, { timestamps: true });

export const Note = mongoose.model('Note', noteSchema);
