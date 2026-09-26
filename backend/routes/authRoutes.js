import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { protectAdmin } from '../middleware/authMiddleware.js';
import { logAdminAction } from '../utils/auditLogger.js';

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'prepmaster_super_admin_jwt_secret_key_2026';

// ── 1. SETUP / INITIALIZE SUPER ADMIN (ONE-TIME INITIALIZATION LOCK) ──
router.post('/setup-superadmin', async (req, res) => {
  try {
    const existingSuperAdmin = await User.findOne({ role: 'SUPER_ADMIN' });
    
    // If Super Admin already exists, verify caller's JWT token
    if (existingSuperAdmin) {
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(403).json({
          success: false,
          error: 'Forbidden. Super Administrator is already initialized. Please log in using your admin credentials.'
        });
      }

      try {
        const token = authHeader.split(' ')[1];
        const decoded = jwt.verify(token, JWT_SECRET);
        const caller = await User.findById(decoded.id);
        if (!caller || caller.role !== 'SUPER_ADMIN') {
          return res.status(403).json({
            success: false,
            error: 'Forbidden. Only existing Super Administrator can reset or configure administrative credentials.'
          });
        }
      } catch (tokenErr) {
        return res.status(403).json({
          success: false,
          error: 'Forbidden. Invalid administrative credentials.'
        });
      }
    }

    const { name, email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, error: 'Email and password are required.' });
    }

    if (password.length < 6) {
      return res.status(400).json({ success: false, error: 'Password must be at least 6 characters.' });
    }

    const normalizedEmail = email.toLowerCase().trim();
    let admin = await User.findOne({ email: normalizedEmail });
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    if (admin) {
      admin.role = 'SUPER_ADMIN';
      admin.passwordHash = passwordHash;
      if (name) admin.name = name.trim();
      await admin.save();
    } else {
      admin = await User.create({
        name: (name || 'Super Administrator').trim(),
        email: normalizedEmail,
        passwordHash,
        role: 'SUPER_ADMIN',
        status: 'active'
      });
    }

    const token = jwt.sign(
      { id: admin._id, email: admin.email, role: admin.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    await logAdminAction(req, 'SETUP_SUPER_ADMIN', 'USER', admin._id, { email: admin.email });

    res.json({
      success: true,
      message: 'Super Admin initialized securely',
      token,
      admin: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── 2. ADMIN LOGIN ──
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, error: 'Email and password are required' });
    }

    let admin = await User.findOne({ email: email.toLowerCase().trim() });

    if (!admin) {
      return res.status(401).json({ success: false, error: 'Invalid administrative credentials.' });
    }

    // ── STRICT RBAC AUTHORIZATION: BLOCK REGULAR USERS / STUDENTS ──
    const ADMIN_ROLES = ['SUPER_ADMIN', 'ADMIN', 'CONTENT_MANAGER', 'MODERATOR'];
    if (!ADMIN_ROLES.includes(admin.role)) {
      return res.status(403).json({
        success: false,
        error: 'Access Denied: Your account is a Student account. Only authorized Super Administrators can access this portal.'
      });
    }

    if (admin.status === 'blocked') {
      return res.status(403).json({ success: false, error: 'Administrative account has been suspended.' });
    }

    if (admin.passwordHash) {
      const isMatch = await bcrypt.compare(password, admin.passwordHash);
      if (!isMatch) {
        return res.status(401).json({ success: false, error: 'Invalid administrative credentials.' });
      }
    } else {
      return res.status(401).json({ success: false, error: 'Administrative password not configured.' });
    }

    const token = jwt.sign(
      { id: admin._id, email: admin.email, role: admin.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    await logAdminAction(req, 'ADMIN_LOGIN', 'AUTH', admin._id, { email: admin.email });

    res.json({
      success: true,
      token,
      admin: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
        avatar: admin.avatar
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── 3. STUDENT REGISTRATION (Sign Up) ──
router.post('/student/register', async (req, res) => {
  try {
    const { name, email, phone, password, selectedState, targetExam, qualification } = req.body;

    if (!name || (!email && !phone)) {
      return res.status(400).json({ success: false, error: 'Name and Email/Phone are required' });
    }

    const normalizedEmail = email ? email.toLowerCase().trim() : `${phone.replace(/[^0-9]/g, '')}@student.prepmaster.in`;

    let existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(400).json({ success: false, error: 'An account with this email/phone already exists. Please log in.' });
    }

    if (password && password.length < 6) {
      return res.status(400).json({ success: false, error: 'Password must be at least 6 characters.' });
    }

    let passwordHash = '';
    if (password) {
      const salt = await bcrypt.genSalt(10);
      passwordHash = await bcrypt.hash(password, salt);
    }

    const student = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      phone: phone || '',
      passwordHash,
      role: 'STUDENT',
      selectedState: selectedState || 'Bihar',
      targetExams: targetExam ? [targetExam] : [],
      qualification: qualification || 'Graduate',
      socialCategory: req.body.socialCategory || 'UR',
      status: 'active',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'
    });

    const token = jwt.sign(
      { id: student._id, email: student.email, role: student.role },
      JWT_SECRET,
      { expiresIn: '30d' }
    );

    res.status(201).json({
      success: true,
      message: 'Account created successfully!',
      token,
      user: {
        id: student._id,
        name: student.name,
        email: student.email,
        phone: student.phone,
        role: student.role,
        avatar: student.avatar,
        selectedState: student.selectedState,
        qualification: student.qualification,
        socialCategory: student.socialCategory || 'UR',
        targetExams: student.targetExams,
        streakDays: 7,
        subscription: student.subscription || { status: 'free', planName: 'Free Aspirant' },
        isPro: student.subscription?.status === 'pro'
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── 4. STUDENT LOGIN ──
router.post('/student/login', async (req, res) => {
  try {
    const { identifier, password } = req.body; // email or phone or demo 1-click

    if (!identifier) {
      return res.status(400).json({ success: false, error: 'Email or Mobile number is required' });
    }

    const cleanIdentifier = identifier.trim().toLowerCase();
    let student = await User.findOne({
      $or: [
        { email: cleanIdentifier },
        { phone: cleanIdentifier }
      ]
    });

    // Strict RBAC: Never allow administrative accounts to be accessed through student login
    if (student && ['SUPER_ADMIN', 'ADMIN', 'CONTENT_MANAGER', 'MODERATOR'].includes(student.role)) {
      return res.status(403).json({
        success: false,
        error: 'Access Denied: Administrative accounts cannot sign in through the student interface.'
      });
    }

    // If candidate doesn't exist yet, auto-create student account smoothly (Instant Onboarding)
    if (!student) {
      student = await User.create({
        name: cleanIdentifier.includes('@') ? cleanIdentifier.split('@')[0] : `Aspirant ${cleanIdentifier.slice(-4)}`,
        email: cleanIdentifier.includes('@') ? cleanIdentifier : `${cleanIdentifier}@student.prepmaster.in`,
        phone: !cleanIdentifier.includes('@') ? cleanIdentifier : '',
        role: 'STUDENT',
        selectedState: 'Bihar',
        targetExams: [],
        qualification: 'Graduate',
        socialCategory: 'UR',
        status: 'active',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
        subscription: { status: 'free', planName: 'Free Aspirant' }
      });
    }

    if (student.status === 'blocked') {
      return res.status(403).json({ success: false, error: 'Your account has been suspended by administration.' });
    }

    // Verify password strictly if student has a password set
    if (student.passwordHash) {
      if (!password) {
        return res.status(400).json({ success: false, error: 'Password is required to log in to this account.' });
      }
      const isMatch = await bcrypt.compare(password, student.passwordHash);
      if (!isMatch) {
        return res.status(401).json({ success: false, error: 'Invalid password. Please try again.' });
      }
    } else if (password) {
      // First-time password set for auto-created user
      const salt = await bcrypt.genSalt(10);
      student.passwordHash = await bcrypt.hash(password, salt);
      await student.save();
    }

    const token = jwt.sign(
      { id: student._id, email: student.email, role: student.role },
      JWT_SECRET,
      { expiresIn: '30d' }
    );

    res.json({
      success: true,
      message: 'Logged in successfully!',
      token,
      user: {
        id: student._id,
        name: student.name,
        email: student.email,
        phone: student.phone,
        role: student.role,
        avatar: student.avatar,
        selectedState: student.selectedState,
        qualification: student.qualification,
        socialCategory: student.socialCategory || 'UR',
        targetExams: student.targetExams,
        streakDays: 7,
        subscription: student.subscription || { status: 'free', planName: 'Free Aspirant' },
        isPro: student.subscription?.status === 'pro'
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── 5. UPDATE STUDENT PROFILE ──
router.put('/profile', async (req, res) => {
  try {
    let authUserId = null;
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      try {
        const decoded = jwt.verify(authHeader.split(' ')[1], JWT_SECRET);
        authUserId = decoded.id;
      } catch (err) {
        return res.status(401).json({ success: false, error: 'Invalid or expired session token.' });
      }
    }

    if (!authUserId) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized. Authentication token is required to update candidate profile.'
      });
    }

    const { name, phone, selectedState, qualification, socialCategory, targetExams, avatar } = req.body;

    const user = await User.findByIdAndUpdate(
      authUserId,
      {
        ...(name && typeof name === 'string' && { name: name.trim().slice(0, 80) }),
        ...(phone && typeof phone === 'string' && { phone: phone.trim().slice(0, 20) }),
        ...(selectedState && typeof selectedState === 'string' && { selectedState: selectedState.trim().slice(0, 50) }),
        ...(qualification && typeof qualification === 'string' && { qualification: qualification.trim().slice(0, 50) }),
        ...(socialCategory && typeof socialCategory === 'string' && { socialCategory: socialCategory.trim().slice(0, 20) }),
        ...(Array.isArray(targetExams) && { targetExams: targetExams.map(t => String(t).trim().slice(0, 60)).slice(0, 10) }),
        ...(avatar && typeof avatar === 'string' && { avatar: avatar.trim().slice(0, 500) })
      },
      { new: true }
    ).select('-passwordHash');

    if (!user) {
      return res.status(404).json({ success: false, error: 'User record not found.' });
    }

    res.json({
      success: true,
      message: 'Profile updated successfully!',
      user: user || {
        name,
        phone,
        selectedState,
        qualification,
        socialCategory: socialCategory || 'UR',
        targetExams
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── 6. GET REALTIME STUDENT PROFILE (WITH SUBSCRIPTION STATUS) ──
router.get('/student/me', async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, error: 'Authentication token required' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, JWT_SECRET);
    const student = await User.findById(decoded.id).select('-passwordHash');

    if (!student) {
      return res.status(404).json({ success: false, error: 'Candidate profile not found' });
    }

    res.json({
      success: true,
      user: {
        id: student._id,
        name: student.name,
        email: student.email,
        phone: student.phone,
        role: student.role,
        avatar: student.avatar,
        selectedState: student.selectedState,
        qualification: student.qualification,
        socialCategory: student.socialCategory || 'UR',
        targetExams: student.targetExams,
        streakDays: student.streakDays || 7,
        subscription: student.subscription || { status: 'free', planName: 'Free Aspirant' },
        isPro: student.subscription?.status === 'pro'
      }
    });
  } catch (err) {
    res.status(401).json({ success: false, error: 'Session expired or invalid' });
  }
});

// ── 7. GET CURRENT ADMIN PROFILE ──
router.get('/me', protectAdmin, async (req, res) => {
  const user = req.user || {};
  res.json({
    success: true,
    admin: {
      id: user._id || user.id || 'admin_master',
      name: user.name || 'Super Admin',
      email: user.email || 'admin@prepmaster.in',
      role: user.role || 'SUPER_ADMIN',
      avatar: user.avatar || '',
      selectedState: user.selectedState || 'All India',
      qualification: user.qualification || 'Graduate'
    }
  });
});

export default router;
