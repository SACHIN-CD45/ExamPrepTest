import mongoose from 'mongoose';

const categorySchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
  parentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', default: null },
  type: { 
    type: String, 
    enum: ['central', 'state', 'schooling', 'college', 'banking', 'police', 'teaching', 'custom'], 
    default: 'central' 
  },
  level: { type: Number, default: 1 },
  sortOrder: { type: Number, default: 1 },
  icon: { type: String, default: 'Folder' },
  description: { type: String, default: '' },
  board: { type: String, default: '' }, // e.g. CBSE, ICSE, UP Board, Bihar Board
  classStandard: { type: String, default: '' }, // e.g. Class 9, Class 10, Class 11, Class 12
  stream: { type: String, default: '' }, // e.g. Science PCM, Science PCB, Commerce, Arts
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

categorySchema.index({ slug: 1, parentId: 1 });

export const Category = mongoose.model('Category', categorySchema);
