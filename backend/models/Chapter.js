import mongoose from 'mongoose';

const chapterSchema = new mongoose.Schema({
  subjectId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Subject', 
    required: true,
    index: true 
  },
  examIds: [{ 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Exam' 
  }],
  name: { type: String, required: true, trim: true },
  slug: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  sortOrder: { type: Number, default: 1 },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

chapterSchema.index({ subjectId: 1, sortOrder: 1, name: 1 });
chapterSchema.index({ subjectId: 1, slug: 1 }, { unique: true });

export const Chapter = mongoose.model('Chapter', chapterSchema);
