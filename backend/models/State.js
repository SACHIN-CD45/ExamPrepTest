import mongoose from 'mongoose';

const stateSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  code: { type: String, required: true, unique: true, uppercase: true, trim: true },
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
  type: { type: String, enum: ['State', 'Union Territory'], default: 'State' },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

export const State = mongoose.model('State', stateSchema);
