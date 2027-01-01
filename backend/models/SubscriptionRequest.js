import mongoose from 'mongoose';

const subscriptionRequestSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    userName: {
      type: String,
      required: true,
      trim: true,
    },
    userEmail: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    userPhone: {
      type: String,
      default: '',
    },
    itemType: {
      type: String,
      enum: ['TEST_PASS', 'COURSE', 'TEACHER_PRO'],
      default: 'TEST_PASS',
      index: true,
    },
    teacherBookletsLimit: {
      type: Number,
      default: 0,
    },
    planId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Plan',
      required: false,
      default: null,
    },
    courseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: false,
      default: null,
    },
    courseTitle: {
      type: String,
      default: '',
    },
    planName: {
      type: String,
      required: true,
    },
    planDurationDays: {
      type: Number,
      default: 365,
    },
    baseAmount: {
      type: Number,
      required: true,
    },
    discountAmount: {
      type: Number,
      default: 0,
    },
    finalAmount: {
      type: Number,
      required: true,
    },
    couponCode: {
      type: String,
      default: '',
    },
    utrNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    upiIdUsed: {
      type: String,
      default: '',
    },
    sumioPayOrderId: {
      type: String,
      default: '',
      trim: true,
      index: true,
    },
    exactPayableAmount: {
      type: Number,
      default: null,
    },
    upiIntentUrl: {
      type: String,
      default: '',
    },
    checkoutUrl: {
      type: String,
      default: '',
    },
    expiresAt: {
      type: Date,
      default: null,
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'expired'],
      default: 'pending',
    },
    adminRemarks: {
      type: String,
      default: '',
    },
    approvedAt: {
      type: Date,
      default: null,
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

subscriptionRequestSchema.index({ status: 1, createdAt: -1 });
subscriptionRequestSchema.index({ itemType: 1, status: 1, createdAt: -1 });

export const SubscriptionRequest = mongoose.model('SubscriptionRequest', subscriptionRequestSchema);
export default SubscriptionRequest;
