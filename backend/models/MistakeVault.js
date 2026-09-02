import mongoose from 'mongoose';

const mistakeVaultSchema = new mongoose.Schema({
  userId: { type: String, required: true }, // Can be student identifier or token sub
  userName: { type: String, default: 'Candidate Aspirant' },
  questionId: { type: mongoose.Schema.Types.Mixed, required: true },
  testId: { type: mongoose.Schema.Types.Mixed },
  testTitle: { type: String, default: '' },
  subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject' },
  subjectName: { type: String, default: 'General' },
  topic: { type: String, default: '' },
  questionText: { type: String, required: true },
  questionTextHi: { type: String, default: '' },
  options: [{
    id: String,
    text: String,
    textHi: String
  }],
  correctAnswer: { type: String, required: true },
  userSelectedAnswer: { type: String, default: '' },
  explanation: { type: String, default: '' },
  explanationHi: { type: String, default: '' },
  difficulty: { type: String, default: 'medium' },
  isMastered: { type: Boolean, default: false },
  reviewCount: { type: Number, default: 1 },
  lastAttemptedAt: { type: Date, default: Date.now }
}, { timestamps: true });

mistakeVaultSchema.index({ userId: 1, isMastered: 1, subjectName: 1 });
mistakeVaultSchema.index({ userId: 1, questionId: 1 }, { unique: true });

export const MistakeVault = mongoose.model('MistakeVault', mistakeVaultSchema);
