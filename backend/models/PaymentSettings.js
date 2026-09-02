import mongoose from 'mongoose';

const paymentSettingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'upi_config',
      unique: true,
    },
    upiId: {
      type: String,
      default: 'zk6388502-1@okhdfcbank',
      trim: true,
    },
    merchantName: {
      type: String,
      default: 'Examlyn EdTech',
      trim: true,
    },
    qrNote: {
      type: String,
      default: 'Examlyn Pass',
      trim: true,
    },
    instructions: {
      type: String,
      default: 'Scan QR with Google Pay, PhonePe, or Paytm. Enter 12-digit UTR to unlock instantly.',
    },
    customQrImageUrl: {
      type: String,
      default: '',
      trim: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

export const PaymentSettings = mongoose.model('PaymentSettings', paymentSettingsSchema);
export default PaymentSettings;
