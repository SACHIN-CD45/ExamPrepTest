import { AuditLog } from '../models/AuditLog.js';

export const logAdminAction = async (req, action, entityType = 'SYSTEM', entityId = '', metadata = {}) => {
  try {
    const admin = req?.user || { _id: null, name: 'Super Admin', role: 'SUPER_ADMIN' };
    const ipAddress = req?.headers['x-forwarded-for'] || req?.socket?.remoteAddress || '127.0.0.1';
    const userAgent = req?.headers['user-agent'] || 'SuperAdmin-Client/1.0';

    await AuditLog.create({
      adminId: admin._id,
      adminName: admin.name || 'Super Admin',
      adminRole: admin.role || 'SUPER_ADMIN',
      action: action.toUpperCase(),
      entityType: entityType.toUpperCase(),
      entityId: String(entityId || ''),
      metadata,
      ipAddress,
      userAgent
    });
  } catch (err) {
    console.error('AuditLog error:', err.message);
  }
};
