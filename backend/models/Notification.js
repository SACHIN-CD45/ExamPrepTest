import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema({
  title: { type: String, required: true },
  message: { type: String, required: true },
  type: { 
    type: String, 
    enum: ['live_test', 'new_test', 'exam_alert', 'study_reminder', 'system'], 
    default: 'system' 
  },
  targetAudience: { type: String, default: 'All Candidates' },
  examId: { type: String },
  link: { type: String }
}, { timestamps: true });

export const Notification = mongoose.model('Notification', notificationSchema);
