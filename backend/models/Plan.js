import mongoose from 'mongoose';

const planSchema = new mongoose.Schema({
  name: { type: String, required: true },
  slug: { type: String, required: true, unique: true },
  description: { type: String, default: 'Full access to all Mock Tests, Bilingual Engine, and Mistake Vault' },
  price: { type: Number, required: true }, // e.g. 49, 79, 99
  originalPrice: { type: Number, required: true }, // e.g. 199, 299, 499
  durationDays: { type: Number, required: true }, // 30, 90, 180, 365
  durationLabel: { type: String, default: '1 Month' }, // '1 Month', '6 Months', '1 Year'
  badge: { type: String, default: '' }, // 'Popular', 'Best Value', 'Most Economical'
  features: [{ type: String }],
  mockTestsLimit: { type: Number, default: -1 }, // -1 = Unlimited, e.g. 2, 5, 10
  omrDownloadsLimit: { type: Number, default: -1 }, // -1 = Unlimited, e.g. 5, 20
  targetRole: { type: String, enum: ['ALL', 'STUDENT', 'TEACHER'], default: 'ALL' },
  isPopular: { type: Boolean, default: false },
  isActive: { type: Boolean, default: true },
  order: { type: Number, default: 0 }
}, { timestamps: true });

planSchema.index({ isActive: 1, order: 1 });

export const Plan = mongoose.model('Plan', planSchema);
