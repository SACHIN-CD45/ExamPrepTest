import mongoose from 'mongoose';

const staffTaskSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  assignedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  priority: { type: String, enum: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'], default: 'MEDIUM' },
  status: { type: String, enum: ['TODO', 'IN_PROGRESS', 'REVIEW', 'DONE'], default: 'TODO', index: true },
  category: {
    type: String,
    enum: ['CONTENT', 'VIDEO', 'TEST_SERIES', 'NOTES', 'SUPPORT', 'MODERATION', 'MARKETING', 'OTHER'],
    default: 'CONTENT'
  },
  targetRef: { type: String, default: '' }, // e.g. "Class 10th Maths", "UP Police Mock 4"
  dueDate: { type: Date, default: null },
  notes: { type: String, default: '' },
  completedAt: { type: Date, default: null }
}, { timestamps: true });

export const StaffTask = mongoose.model('StaffTask', staffTaskSchema);
