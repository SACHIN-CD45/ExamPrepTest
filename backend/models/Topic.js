import mongoose from 'mongoose';

const topicSchema = new mongoose.Schema({
  chapterId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Chapter', 
    required: true,
    index: true 
  },
  subjectId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Subject', 
    required: true,
    index: true 
  },
  name: { type: String, required: true, trim: true },
  slug: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  sortOrder: { type: Number, default: 1 },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

topicSchema.index({ chapterId: 1, sortOrder: 1, name: 1 });
topicSchema.index({ chapterId: 1, slug: 1 }, { unique: true });

export const Topic = mongoose.model('Topic', topicSchema);
