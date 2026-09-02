import mongoose from 'mongoose';

const bannerSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  subtitle: { type: String, default: '' },
  badgeText: { type: String, default: 'LIVE ARENA' },
  ctaText: { type: String, default: 'Join Live Test Now' },
  targetUrl: { type: String, default: '/user/live-tests' },
  testId: { type: mongoose.Schema.Types.ObjectId, ref: 'Test', default: null },
  bgGradient: { 
    type: String, 
    default: 'from-[#12132e] via-[#1a1b49] to-[#0d0e24]' 
  },
  candidateCount: { type: Number, default: 0 },
  countdownEndAt: { type: Date, default: null },
  sortOrder: { type: Number, default: 1 },
  isActive: { type: Boolean, default: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

export const Banner = mongoose.model('Banner', bannerSchema);
