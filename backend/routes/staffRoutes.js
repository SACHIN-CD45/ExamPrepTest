import express from 'express';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { StaffTask } from '../models/StaffTask.js';
import { protectAdmin, requireRole, ADMIN_ROLES } from '../middleware/authMiddleware.js';
import { logAdminAction } from '../utils/auditLogger.js';
import { sendStaffInviteEmail, sendStaffTaskAssignedEmail } from '../utils/emailService.js';

const router = express.Router();
router.use(protectAdmin);

// ── 1. LIST ALL STAFF MEMBERS WITH TASK SUMMARY ──
router.get('/', async (req, res) => {
  try {
    const staff = await User.find({ role: { $in: ADMIN_ROLES } })
      .select('-passwordHash')
      .sort({ createdAt: -1 })
      .lean();

    const staffIds = staff.map(s => s._id);
    const taskStats = await StaffTask.aggregate([
      { $match: { assignedTo: { $in: staffIds } } },
      {
        $group: {
          _id: '$assignedTo',
          total: { $sum: 1 },
          open: { $sum: { $cond: [{ $ne: ['$status', 'DONE'] }, 1, 0] } },
          done: { $sum: { $cond: [{ $eq: ['$status', 'DONE'] }, 1, 0] } }
        }
      }
    ]);
    const statsMap = Object.fromEntries(taskStats.map(t => [String(t._id), t]));

    const enriched = staff.map(s => ({
      ...s,
      taskCounts: statsMap[String(s._id)] || { total: 0, open: 0, done: 0 }
    }));

    res.json({ success: true, count: enriched.length, staff: enriched });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── 2. CREATE STAFF ACCOUNT ──
const ALL_STAFF_PERMISSIONS = [
  'UPLOAD_QUESTIONS',
  'UPLOAD_PAPERS',
  'REVIEW_CONTENT',
  'PUBLISH_LIVE',
  'MANAGE_COURSES',
  'MANAGE_NOTES',
  'MANAGE_SUPPORT',
  'MANAGE_TEACHERS',
  'VIEW_ANALYTICS'
];

router.post('/', requireRole('SUPER_ADMIN', 'ADMIN'), async (req, res) => {
  try {
    const { name, email, phone, password, role, instituteName, staffDesignation, staffPermissions } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ success: false, error: 'Name, email, and password are required.' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ success: false, error: 'Password must be at least 6 characters.' });
    }
    const allowedStaffRoles = ['ADMIN', 'CONTENT_MANAGER', 'MODERATOR'];
    const targetRole = allowedStaffRoles.includes(role) ? role : 'CONTENT_MANAGER';
    if (role === 'SUPER_ADMIN' && req.user.role !== 'SUPER_ADMIN') {
      return res.status(403).json({ success: false, error: 'Only a Super Admin can assign the SUPER_ADMIN role.' });
    }

    const cleanEmail = String(email).toLowerCase().trim();
    const existing = await User.findOne({ email: cleanEmail });
    if (existing) {
      return res.status(409).json({ success: false, error: 'An account with this email already exists.' });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(String(password), salt);
    const validPermissions = Array.isArray(staffPermissions)
      ? staffPermissions.filter(p => ALL_STAFF_PERMISSIONS.includes(p))
      : [];

    const newStaff = await User.create({
      name: String(name).trim().slice(0, 80),
      email: cleanEmail,
      phone: String(phone || '').trim().slice(0, 20),
      passwordHash,
      role: role === 'SUPER_ADMIN' && req.user.role === 'SUPER_ADMIN' ? 'SUPER_ADMIN' : targetRole,
      staffDesignation: String(staffDesignation || '').trim().slice(0, 80),
      staffPermissions: validPermissions,
      instituteName: String(instituteName || '').trim().slice(0, 120),
      status: 'active'
    });

    await logAdminAction(req, 'CREATE_STAFF', 'USER', newStaff._id, {
      email: newStaff.email,
      role: newStaff.role,
      designation: newStaff.staffDesignation,
      permissions: validPermissions
    });

    const mailResult = await sendStaffInviteEmail(newStaff.email, {
      name: newStaff.name,
      email: newStaff.email,
      tempPassword: String(password),
      role: newStaff.role,
      designation: newStaff.staffDesignation,
      permissions: validPermissions,
      isReset: false,
      dashboardUrl: process.env.ADMIN_PORTAL_URL || 'https://superadmin.examlyn.in/login',
    }).catch(() => ({ sent: false, reason: 'Email delivery error.' }));

    res.status(201).json({
      success: true,
      staff: newStaff.toJSON(),
      emailSent: Boolean(mailResult?.sent),
      emailNote: mailResult?.sent
        ? `Login credentials emailed to ${newStaff.email}.`
        : (mailResult?.reason || 'Staff created (configure SMTP in Integrations to auto-email credentials).'),
    });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// ── 3. UPDATE STAFF ACCOUNT (ROLE / STATUS / PASSWORD RESET) ──
router.patch('/:id', requireRole('SUPER_ADMIN', 'ADMIN'), async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, error: 'Invalid staff ID.' });
    }
    const target = await User.findById(req.params.id);
    if (!target || !ADMIN_ROLES.includes(target.role)) {
      return res.status(404).json({ success: false, error: 'Staff member not found.' });
    }
    if (target.role === 'SUPER_ADMIN' && req.user.role !== 'SUPER_ADMIN') {
      return res.status(403).json({ success: false, error: 'Only a Super Admin can modify another Super Admin.' });
    }

    const { name, phone, role, status, password, instituteName, staffDesignation, staffPermissions } = req.body;
    if (name) target.name = String(name).trim().slice(0, 80);
    if (phone !== undefined) target.phone = String(phone).trim().slice(0, 20);
    if (instituteName !== undefined) target.instituteName = String(instituteName).trim().slice(0, 120);
    if (staffDesignation !== undefined) target.staffDesignation = String(staffDesignation).trim().slice(0, 80);
    if (Array.isArray(staffPermissions)) {
      target.staffPermissions = staffPermissions.filter(p => ALL_STAFF_PERMISSIONS.includes(p));
    }
    if (status && ['active', 'blocked'].includes(status)) {
      if (String(target._id) === String(req.user._id) && status === 'blocked') {
        return res.status(400).json({ success: false, error: 'You cannot suspend your own account.' });
      }
      target.status = status;
    }
    if (role && ADMIN_ROLES.includes(role)) {
      if (role === 'SUPER_ADMIN' && req.user.role !== 'SUPER_ADMIN') {
        return res.status(403).json({ success: false, error: 'Only a Super Admin can grant SUPER_ADMIN role.' });
      }
      target.role = role;
    }
    let passwordResetPlain = '';
    if (password && String(password).length >= 6) {
      const salt = await bcrypt.genSalt(10);
      target.passwordHash = await bcrypt.hash(String(password), salt);
      passwordResetPlain = String(password);
    }

    await target.save();
    await logAdminAction(req, 'UPDATE_STAFF', 'USER', target._id, { role: target.role, status: target.status });

    let emailSent = false;
    if (passwordResetPlain) {
      const resMail = await sendStaffInviteEmail(target.email, {
        name: target.name,
        email: target.email,
        tempPassword: passwordResetPlain,
        role: target.role,
        designation: target.staffDesignation,
        permissions: target.staffPermissions || [],
        isReset: true,
        dashboardUrl: process.env.ADMIN_PORTAL_URL || 'https://superadmin.examlyn.in/login',
      }).catch(() => ({ sent: false }));
      emailSent = Boolean(resMail?.sent);
    }

    res.json({ success: true, staff: target.toJSON(), emailSent });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// ── 4. DELETE STAFF ACCOUNT ──
router.delete('/:id', requireRole('SUPER_ADMIN'), async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, error: 'Invalid staff ID.' });
    }
    if (String(req.params.id) === String(req.user._id)) {
      return res.status(400).json({ success: false, error: 'You cannot delete your own Super Admin account.' });
    }
    await StaffTask.deleteMany({ assignedTo: req.params.id });
    await User.findByIdAndDelete(req.params.id);
    await logAdminAction(req, 'DELETE_STAFF', 'USER', req.params.id, {});
    res.json({ success: true, message: 'Staff member removed.' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/* ==========================================================================
   5. STAFF TASK ASSIGNMENT & WORKFLOW BOARD
   ========================================================================== */
router.get('/tasks/all', async (req, res) => {
  try {
    const { status, assignedTo, priority } = req.query;
    const filter = {};
    if (status && ['TODO', 'IN_PROGRESS', 'REVIEW', 'DONE'].includes(status)) filter.status = status;
    if (priority && ['LOW', 'MEDIUM', 'HIGH', 'URGENT'].includes(priority)) filter.priority = priority;

    // Non-admin staff see only their own tasks unless SUPER_ADMIN / ADMIN
    if (!['SUPER_ADMIN', 'ADMIN'].includes(req.user.role)) {
      filter.assignedTo = req.user._id;
    } else if (assignedTo && mongoose.Types.ObjectId.isValid(assignedTo)) {
      filter.assignedTo = assignedTo;
    }

    const tasks = await StaffTask.find(filter)
      .populate('assignedTo', 'name email role')
      .populate('assignedBy', 'name email role')
      .sort({ createdAt: -1 })
      .lean();

    const summary = {
      total: tasks.length,
      todo: tasks.filter(t => t.status === 'TODO').length,
      inProgress: tasks.filter(t => t.status === 'IN_PROGRESS').length,
      review: tasks.filter(t => t.status === 'REVIEW').length,
      done: tasks.filter(t => t.status === 'DONE').length
    };

    res.json({ success: true, summary, tasks });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/tasks', requireRole('SUPER_ADMIN', 'ADMIN'), async (req, res) => {
  try {
    const { title, description, assignedTo, priority, category, targetRef, dueDate } = req.body;
    if (!title || !assignedTo || !mongoose.Types.ObjectId.isValid(assignedTo)) {
      return res.status(400).json({ success: false, error: 'Task title and a valid staff member are required.' });
    }

    const assignee = await User.findById(assignedTo).select('role name');
    if (!assignee || !ADMIN_ROLES.includes(assignee.role)) {
      return res.status(404).json({ success: false, error: 'Assigned staff member not found.' });
    }

    const task = await StaffTask.create({
      title: String(title).trim().slice(0, 180),
      description: String(description || '').trim(),
      assignedTo: assignee._id,
      assignedBy: req.user._id,
      priority: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'].includes(priority) ? priority : 'MEDIUM',
      category: ['CONTENT', 'VIDEO', 'TEST_SERIES', 'NOTES', 'SUPPORT', 'MODERATION', 'MARKETING', 'OTHER'].includes(category) ? category : 'CONTENT',
      targetRef: String(targetRef || '').trim().slice(0, 120),
      dueDate: dueDate ? new Date(dueDate) : null,
      status: 'TODO'
    });

    await logAdminAction(req, 'ASSIGN_TASK', 'STAFF_TASK', task._id, { assignedTo: assignee.name, title: task.title });
    const populated = await StaffTask.findById(task._id)
      .populate('assignedTo', 'name email role')
      .populate('assignedBy', 'name email role')
      .lean();

    let emailSent = false;
    if (populated?.assignedTo?.email) {
      const mailRes = await sendStaffTaskAssignedEmail(populated.assignedTo.email, {
        name: populated.assignedTo.name,
        title: task.title,
        description: task.description,
        priority: task.priority,
        dueDate: task.dueDate,
        dashboardUrl: (process.env.ADMIN_PORTAL_URL || 'https://superadmin.examlyn.in').replace(/\/login\/?$/, '') + '/staff',
      }).catch(() => ({ sent: false }));
      emailSent = Boolean(mailRes?.sent);
    }

    res.status(201).json({ success: true, task: populated, emailSent });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

router.patch('/tasks/:id', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, error: 'Invalid task ID.' });
    }
    const task = await StaffTask.findById(req.params.id);
    if (!task) return res.status(404).json({ success: false, error: 'Task not found.' });

    const isAdmin = ['SUPER_ADMIN', 'ADMIN'].includes(req.user.role);
    const isAssignee = String(task.assignedTo) === String(req.user._id);
    if (!isAdmin && !isAssignee) {
      return res.status(403).json({ success: false, error: 'Unauthorized to update this task.' });
    }

    const { status, notes, priority, title, description, dueDate, assignedTo, targetRef, category } = req.body;
    if (status && ['TODO', 'IN_PROGRESS', 'REVIEW', 'DONE'].includes(status)) {
      task.status = status;
      task.completedAt = status === 'DONE' ? new Date() : null;
    }
    if (notes !== undefined) task.notes = String(notes).slice(0, 2000);

    if (isAdmin) {
      if (title) task.title = String(title).trim().slice(0, 180);
      if (description !== undefined) task.description = String(description).trim();
      if (priority && ['LOW', 'MEDIUM', 'HIGH', 'URGENT'].includes(priority)) task.priority = priority;
      if (category && ['CONTENT', 'VIDEO', 'TEST_SERIES', 'NOTES', 'SUPPORT', 'MODERATION', 'MARKETING', 'OTHER'].includes(category)) task.category = category;
      if (targetRef !== undefined) task.targetRef = String(targetRef).trim().slice(0, 120);
      if (dueDate !== undefined) task.dueDate = dueDate ? new Date(dueDate) : null;
      if (assignedTo && mongoose.Types.ObjectId.isValid(assignedTo)) task.assignedTo = assignedTo;
    }

    await task.save();
    const populated = await StaffTask.findById(task._id)
      .populate('assignedTo', 'name email role')
      .populate('assignedBy', 'name email role')
      .lean();
    res.json({ success: true, task: populated });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

router.delete('/tasks/:id', requireRole('SUPER_ADMIN', 'ADMIN'), async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, error: 'Invalid task ID.' });
    }
    await StaffTask.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Task removed.' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
