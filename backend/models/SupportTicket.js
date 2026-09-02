import mongoose from 'mongoose';

const supportTicketSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.Mixed, default: 'guest_student' },
  userName: { type: String, default: 'Candidate' },
  userEmail: { type: String, default: '' },
  questionId: { type: mongoose.Schema.Types.Mixed },
  questionText: { type: String, default: '' },
  testId: { type: mongoose.Schema.Types.Mixed },
  testTitle: { type: String, default: '' },
  issueType: { 
    type: String, 
    enum: ['QUESTION_TYPO', 'WRONG_ANSWER_KEY', 'BLURRY_IMAGE', 'TECHNICAL_ISSUE', 'PAYMENT_QUERY', 'OTHER'], 
    default: 'QUESTION_TYPO' 
  },
  subject: { type: String, required: true },
  description: { type: String, required: true },
  status: { 
    type: String, 
    enum: ['OPEN', 'IN_REVIEW', 'RESOLVED', 'REJECTED'], 
    default: 'OPEN' 
  },
  priority: { 
    type: String, 
    enum: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'], 
    default: 'MEDIUM' 
  },
  resolutionNotes: { type: String, default: '' },
  resolvedBy: { type: String, default: '' },
  resolvedAt: { type: Date }
}, { timestamps: true });

supportTicketSchema.index({ status: 1, issueType: 1, createdAt: -1 });

export const SupportTicket = mongoose.model('SupportTicket', supportTicketSchema);
