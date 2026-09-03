import mongoose from 'mongoose';

const omrSettingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'omr_config',
      unique: true,
    },
    teacherFreeQuota: {
      type: Number,
      default: 3,
      min: 0,
    },
    teacherProPrice: {
      type: Number,
      default: 199,
      min: 0,
    },
    teacherProBooklets: {
      type: Number,
      default: 10,
      min: 1,
    },
    studentPassPrice: {
      type: Number,
      default: 49,
      min: 0,
    },
    enableAiCameraScan: {
      type: Boolean,
      default: true,
    },
    defaultExamPatterns: {
      type: Map,
      of: Number,
      default: {
        'bihar-board': 50,
        'ssc-gd': 80,
        'bihar-police': 100,
        'railway-ntpc': 100,
        'up-police': 150,
        'neet': 180,
        'jee-main': 75,
      },
    },
  },
  { timestamps: true }
);

export const OMRSettings = mongoose.model('OMRSettings', omrSettingsSchema);
export default OMRSettings;
