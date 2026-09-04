import mongoose from 'mongoose';

const preparationGroupSchema = new mongoose.Schema({
  categoryId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Category', 
    required: true,
    index: true
  },
  name: { type: String, required: true, trim: true },
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
  icon: { type: String, default: 'Folder' },
  banner: { type: String, default: '' },
  description: { type: String, default: '' },
  sortOrder: { type: Number, default: 1 },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

preparationGroupSchema.index({ categoryId: 1, sortOrder: 1, name: 1 });

export const PreparationGroup = mongoose.model('PreparationGroup', preparationGroupSchema);
