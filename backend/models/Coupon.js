import mongoose from 'mongoose';

const couponSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true, uppercase: true, trim: true },
  description: { type: String, default: 'Special Discount Offer' },
  discountType: { type: String, enum: ['percentage', 'flat'], default: 'percentage' },
  discountValue: { type: Number, required: true }, // e.g. 20 (20% off) or 20 (₹20 off)
  minOrderAmount: { type: Number, default: 0 },
  maxDiscountAmount: { type: Number, default: 100 },
  maxUses: { type: Number, default: 1000 },
  usedCount: { type: Number, default: 0 },
  validFrom: { type: Date, default: Date.now },
  validTill: { type: Date, default: () => new Date(Date.now() + 90 * 24 * 60 * 60 * 1000) },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

couponSchema.index({ code: 1, isActive: 1 });

export const Coupon = mongoose.model('Coupon', couponSchema);
