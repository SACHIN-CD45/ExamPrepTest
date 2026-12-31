import mongoose from 'mongoose';

const systemConfigSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'system_config',
      unique: true,
      required: true,
    },
    smtp: {
      enabled: { type: Boolean, default: false },
      host: { type: String, default: '', trim: true },
      port: { type: Number, default: 587 },
      secure: { type: Boolean, default: false },
      user: { type: String, default: '', trim: true },
      pass: { type: String, default: '' },
      fromName: { type: String, default: 'Examlyn by SumioTech', trim: true },
      fromEmail: { type: String, default: 'examlyn@sumiotech.in', trim: true },
    },
    paymentGateway: {
      provider: { type: String, default: 'sumiopay', trim: true },
      enabled: { type: Boolean, default: false },
      testMode: { type: Boolean, default: false },
      apiBaseUrl: { type: String, default: 'https://apipay.sumiotech.in/api', trim: true },
      apiKey: { type: String, default: '' },
      apiSecret: { type: String, default: '' },
      webhookSecret: { type: String, default: '' },
      upiFallbackEnabled: { type: Boolean, default: false },
    },
    appDistribution: {
      apkDownloadUrl: { type: String, default: '/Examlyn.apk', trim: true },
      apkVersionLabel: { type: String, default: 'v1.3 Android APK', trim: true },
      apkVersionCode: { type: Number, default: 3 },
      webReleaseVersion: { type: String, default: '2027.01.01.r4', trim: true },
      forceUpdate: { type: Boolean, default: false },
      updateMessage: { type: String, default: '', trim: true },
      showDownloadPopup: { type: Boolean, default: true },
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

export const SystemConfig = mongoose.model('SystemConfig', systemConfigSchema);
export default SystemConfig;
