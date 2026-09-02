import mongoose from 'mongoose';

const currentAffairSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  titleHi: { type: String, default: '', trim: true },
  summary: { type: String, required: true },
  summaryHi: { type: String, default: '' },
  category: { 
    type: String, 
    enum: ['National', 'International', 'Economy & Banking', 'Defense & Security', 'Sports', 'Science & Tech', 'Awards & Appointments', 'State Current Affairs'],
    default: 'National' 
  },
  keyTakeaways: [{ type: String }],
  keyTakeawaysHi: [{ type: String }],
  date: { type: Date, default: Date.now },
  pdfUrl: { type: String, default: '' },
  imageUrl: { type: String, default: '' },
  tags: [{ type: String }],
  isActive: { type: Boolean, default: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

currentAffairSchema.index({ date: -1, category: 1 });

export const CurrentAffair = mongoose.model('CurrentAffair', currentAffairSchema);
