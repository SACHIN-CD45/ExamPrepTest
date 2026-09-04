import mongoose from 'mongoose';

const liveTestSchema = new mongoose.Schema({
  testId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Test', 
    required: true,
    index: true 
  },
  examId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Exam', 
    required: true,
    index: true 
  },
  title: { type: String, required: true, trim: true },
  startTime: { type: Date, required: true, index: true },
  endTime: { type: Date, required: true, index: true },
  duration: { type: Number, required: true, default: 60 }, // minutes
  leaderboardEnabled: { type: Boolean, default: true },
  allowLateJoinMinutes: { type: Number, default: 15 },
  participantsCount: { type: Number, default: 0 },
  status: { 
    type: String, 
    enum: ['scheduled', 'live', 'completed'], 
    default: 'scheduled',
    index: true
  }
}, { timestamps: true });

liveTestSchema.index({ status: 1, startTime: 1 });

export const LiveTest = mongoose.model('LiveTest', liveTestSchema);
