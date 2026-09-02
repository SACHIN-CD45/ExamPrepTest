import mongoose from 'mongoose';

const qualificationSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
  description: { type: String, default: '' },
  sortOrder: { type: Number, default: 1 },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

export const Qualification = mongoose.model('Qualification', qualificationSchema);
