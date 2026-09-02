import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema({
  adminId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  adminName: { type: String, required: true },
  adminRole: { type: String, default: 'SUPER_ADMIN' },
  action: { type: String, required: true, uppercase: true }, // e.g. CREATE_EXAM, PUBLISH_TEST, etc.
  entityType: { type: String, default: 'SYSTEM' }, // e.g. EXAM, QUESTION, CATEGORY, TEST, USER
  entityId: { type: String, default: '' },
  metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  ipAddress: { type: String, default: '127.0.0.1' },
  userAgent: { type: String, default: 'SuperAdmin-Web/1.0' }
}, { timestamps: true });

auditLogSchema.index({ action: 1, entityType: 1, createdAt: -1 });

export const AuditLog = mongoose.model('AuditLog', auditLogSchema);
