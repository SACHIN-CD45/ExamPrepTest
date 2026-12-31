import express from 'express';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { EmailOtp } from '../models/EmailOtp.js';
import { sendOtpEmail, sendWelcomeEmail, sendAdmin2faOtpEmail } from '../utils/emailService.js';
import { generateBase32Secret, verifyTotpCode, buildOtpAuthUri, generateBackupCodes, hashSecretCode } from '../utils/totp.js';
import { protectAdmin, JWT_SECRET, ADMIN_ROLES } from '../middleware/authMiddleware.js';
import { logAdminAction } from '../utils/auditLogger.js';

const router = express.Router();

const isSafeAvatarUrl = (url) => {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  return trimmed.startsWith('https://') || trimmed.startsWith('http://') || trimmed.startsWith('/');
};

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

    // ── TWO-FACTOR AUTHENTICATION GATE (TOTP Authenticator or Email OTP) ──
    if (admin.twoFactorEnabled && ['totp', 'email'].includes(admin.twoFactorMethod)) {
      const challengeToken = jwt.sign(
        { id: admin._id, email: admin.email, role: admin.role, purpose: '2fa_challenge' },
        JWT_SECRET,
        { expiresIn: '5m' }
      );

      if (admin.twoFactorMethod === 'email') {
        const otp = String(crypto.randomInt(100000, 1000000));
        await EmailOtp.deleteMany({ email: admin.email, purpose: 'admin_2fa' });
        await EmailOtp.create({
          email: admin.email,
          otpHash: hashOtp(admin.email, otp),
          purpose: 'admin_2fa',
          expiresAt: new Date(Date.now() + 5 * 60 * 1000),
        });
        await sendAdmin2faOtpEmail(admin.email, otp);
      }

      const [local, domain] = admin.email.split('@');
      const maskedEmail = `${local.slice(0, 2)}***@${domain}`;

      return res.json({
        success: true,
        requires2FA: true,
        method: admin.twoFactorMethod,
        challengeToken,
        maskedEmail,
      });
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
        avatar: admin.avatar,
        twoFactorEnabled: Boolean(admin.twoFactorEnabled),
        twoFactorMethod: admin.twoFactorMethod || 'none',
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

    const normalizedEmail = email ? email.toLowerCase().trim() : `${phone.replace(/[^0-9]/g, '')}@student.examlyn.in`;

    let existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(400).json({ success: false, error: 'An account with this email/phone already exists. Please log in.' });
    }

    if (!password || String(password).length < 6) {
      return res.status(400).json({ success: false, error: 'Password must be at least 6 characters.' });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const student = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      phone: phone ? phone.replace(/[^\d+]/g, '').slice(0, 15) : '',
      passwordHash,
      role: 'STUDENT',
      selectedState: selectedState || 'All India',
      targetExams: targetExam ? [targetExam] : [],
      qualification: qualification || 'Graduate',
      socialCategory: req.body.socialCategory || 'UR',
      status: 'active',
      avatar: ''
    });

    const token = jwt.sign(
      { id: student._id, email: student.email, role: student.role },
      JWT_SECRET,
      { expiresIn: '30d' }
    );

    // Fire-and-forget welcome email (never blocks registration speed)
    sendWelcomeEmail(student.email, student.name).catch(() => {});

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
        streakDays: student.streakDays || 0,
        subscription: student.subscription || { status: 'free', planName: 'Free Aspirant' },
        isPro: student.subscription?.status === 'pro' || student.subscription?.status === 'active'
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
    if (student && ADMIN_ROLES.includes(student.role)) {
      return res.status(403).json({
        success: false,
        error: 'Access Denied: Administrative accounts cannot sign in through the student interface.'
      });
    }

    // Require account creation via registration when no user exists
    if (!student) {
      return res.status(401).json({
        success: false,
        error: 'No student account found with this email or mobile number. Please create an account first.'
      });
    }

    if (student.status === 'blocked') {
      return res.status(403).json({ success: false, error: 'Your account has been suspended by administration.' });
    }

    // Verify password strictly
    if (student.passwordHash) {
      if (!password) {
        return res.status(400).json({ success: false, error: 'Password is required to log in to this account.' });
      }
      const isMatch = await bcrypt.compare(password, student.passwordHash);
      if (!isMatch) {
        return res.status(401).json({ success: false, error: 'Invalid password. Please try again.' });
      }
    } else {
      return res.status(403).json({
        success: false,
        error: 'This account has no password configured. Please contact support to reset access.'
      });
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
        streakDays: student.streakDays || 0,
        subscription: student.subscription || { status: 'free', planName: 'Free Aspirant' },
        isPro: student.subscription?.status === 'pro' || student.subscription?.status === 'active'
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── 5. UPDATE STUDENT PROFILE (PUT /profile & PATCH /student/profile) ──
const handleUpdateProfile = async (req, res) => {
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
    const allowedCategories = ['UR', 'OBC_NCL', 'OBC_CL', 'EWS', 'SC', 'ST'];

    const updateFields = {
      ...(name && typeof name === 'string' && { name: name.trim().slice(0, 80) }),
      ...(phone && typeof phone === 'string' && { phone: phone.trim().slice(0, 20) }),
      ...(selectedState && typeof selectedState === 'string' && { selectedState: selectedState.trim().slice(0, 50) }),
      ...(qualification && typeof qualification === 'string' && { qualification: qualification.trim().slice(0, 50) }),
      ...(socialCategory && typeof socialCategory === 'string' && allowedCategories.includes(socialCategory.trim()) && { socialCategory: socialCategory.trim() }),
      ...(Array.isArray(targetExams) && { targetExams: targetExams.map(t => String(t).trim().slice(0, 60)).slice(0, 10) }),
      ...(avatar !== undefined && (avatar === '' || isSafeAvatarUrl(avatar)) && { avatar: String(avatar).trim().slice(0, 500) })
    };

    const user = await User.findByIdAndUpdate(authUserId, updateFields, { new: true }).select('-passwordHash');

    if (!user) {
      return res.status(404).json({ success: false, error: 'User record not found.' });
    }

    res.json({
      success: true,
      message: 'Profile updated successfully!',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        avatar: user.avatar,
        selectedState: user.selectedState,
        qualification: user.qualification,
        socialCategory: user.socialCategory || 'UR',
        targetExams: user.targetExams,
        streakDays: user.streakDays || 0,
        subscription: user.subscription || { status: 'free', planName: 'Free Aspirant' },
        isPro: user.subscription?.status === 'pro' || user.subscription?.status === 'active'
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};

router.put('/profile', handleUpdateProfile);
router.patch('/student/profile', handleUpdateProfile);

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
        streakDays: student.streakDays || 0,
        subscription: student.subscription || { status: 'free', planName: 'Free Aspirant' },
        isPro: student.subscription?.status === 'pro' || student.subscription?.status === 'active'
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
      email: user.email || 'admin@examlyn.in',
      role: user.role || 'SUPER_ADMIN',
      avatar: user.avatar || '',
      selectedState: user.selectedState || 'All India',
      qualification: user.qualification || 'Graduate',
      twoFactorEnabled: Boolean(user.twoFactorEnabled),
      twoFactorMethod: user.twoFactorMethod || 'none',
    }
  });
});

// ── 7B. ADMIN TWO-FACTOR AUTHENTICATION (2FA): VERIFY, RESEND, SETUP & DISABLE ──
router.post('/login/verify-2fa', async (req, res) => {
  try {
    const { challengeToken, code, isRecoveryCode = false } = req.body;
    if (!challengeToken || !code) {
      return res.status(400).json({ success: false, error: 'Verification token and code are required.' });
    }

    let decoded;
    try {
      decoded = jwt.verify(challengeToken, JWT_SECRET);
    } catch {
      return res.status(401).json({ success: false, error: '2FA session expired. Please sign in again.' });
    }
    if (decoded?.purpose !== '2fa_challenge') {
      return res.status(401).json({ success: false, error: 'Invalid verification token.' });
    }

    const admin = await User.findById(decoded.id);
    if (!admin || !ADMIN_ROLES.includes(admin.role) || admin.status === 'blocked') {
      return res.status(403).json({ success: false, error: 'Administrative account unavailable.' });
    }

    let verified = false;
    if (isRecoveryCode) {
      const normalized = String(code).trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
      const providedHash = hashSecretCode(normalized);
      const idx = (admin.twoFactorBackupHashes || []).indexOf(providedHash);
      if (idx !== -1) {
        admin.twoFactorBackupHashes.splice(idx, 1);
        await admin.save();
        verified = true;
      }
    } else if (admin.twoFactorMethod === 'totp') {
      verified = verifyTotpCode(admin.twoFactorSecret, code, 1);
    } else if (admin.twoFactorMethod === 'email') {
      const cleanCode = String(code).trim();
      const record = await EmailOtp.findOne({ email: admin.email, purpose: 'admin_2fa' }).sort({ createdAt: -1 });
      if (!record || record.expiresAt < new Date()) {
        return res.status(400).json({ success: false, error: 'OTP expired. Please resend a new code.' });
      }
      if (record.attempts >= 5) {
        await EmailOtp.deleteMany({ email: admin.email, purpose: 'admin_2fa' });
        return res.status(429).json({ success: false, error: 'Too many invalid attempts. Please sign in again.' });
      }
      const expectedBuf = Buffer.from(record.otpHash, 'utf8');
      const providedBuf = Buffer.from(hashOtp(admin.email, cleanCode), 'utf8');
      if (expectedBuf.length === providedBuf.length && crypto.timingSafeEqual(expectedBuf, providedBuf)) {
        await EmailOtp.deleteMany({ email: admin.email, purpose: 'admin_2fa' });
        verified = true;
      } else {
        record.attempts += 1;
        await record.save();
      }
    }

    if (!verified) {
      return res.status(401).json({ success: false, error: 'Invalid 2FA verification code.' });
    }

    const token = jwt.sign(
      { id: admin._id, email: admin.email, role: admin.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );
    await logAdminAction(req, 'ADMIN_LOGIN_2FA', 'AUTH', admin._id, { method: admin.twoFactorMethod, recovery: Boolean(isRecoveryCode) });

    res.json({
      success: true,
      token,
      admin: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
        avatar: admin.avatar,
        twoFactorEnabled: Boolean(admin.twoFactorEnabled),
        twoFactorMethod: admin.twoFactorMethod || 'none',
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/2fa/resend-email', async (req, res) => {
  try {
    const { challengeToken } = req.body;
    const decoded = jwt.verify(String(challengeToken || ''), JWT_SECRET);
    if (decoded?.purpose !== '2fa_challenge') {
      return res.status(401).json({ success: false, error: 'Invalid challenge token.' });
    }
    const admin = await User.findById(decoded.id).select('email twoFactorEnabled twoFactorMethod status');
    if (!admin || !admin.twoFactorEnabled || admin.twoFactorMethod !== 'email') {
      return res.status(400).json({ success: false, error: 'Email 2FA is not enabled for this account.' });
    }
    const otp = String(crypto.randomInt(100000, 1000000));
    await EmailOtp.deleteMany({ email: admin.email, purpose: 'admin_2fa' });
    await EmailOtp.create({
      email: admin.email,
      otpHash: hashOtp(admin.email, otp),
      purpose: 'admin_2fa',
      expiresAt: new Date(Date.now() + 5 * 60 * 1000),
    });
    const mailRes = await sendAdmin2faOtpEmail(admin.email, otp);
    if (!mailRes.sent) {
      return res.status(503).json({ success: false, error: mailRes.reason || 'SMTP unavailable.' });
    }
    res.json({ success: true, message: 'A fresh 2FA code has been emailed.' });
  } catch {
    res.status(401).json({ success: false, error: '2FA session expired. Please sign in again.' });
  }
});

router.get('/2fa/status', protectAdmin, async (req, res) => {
  const admin = await User.findById(req.user._id).select('twoFactorEnabled twoFactorMethod twoFactorBackupHashes');
  res.json({
    success: true,
    enabled: Boolean(admin?.twoFactorEnabled),
    method: admin?.twoFactorMethod || 'none',
    remainingBackupCodes: admin?.twoFactorBackupHashes?.length || 0,
  });
});

router.post('/2fa/totp/init', protectAdmin, async (req, res) => {
  try {
    const admin = await User.findById(req.user._id);
    const secret = generateBase32Secret(20);
    admin.twoFactorPendingSecret = secret;
    await admin.save();
    const otpauthUri = buildOtpAuthUri({ secret, accountName: admin.email, issuer: 'Examlyn SuperAdmin' });
    res.json({ success: true, secret, otpauthUri });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/2fa/totp/enable', protectAdmin, async (req, res) => {
  try {
    const { code } = req.body;
    const admin = await User.findById(req.user._id);
    if (!admin?.twoFactorPendingSecret) {
      return res.status(400).json({ success: false, error: 'Start Authenticator setup first.' });
    }
    if (!verifyTotpCode(admin.twoFactorPendingSecret, code, 1)) {
      return res.status(400).json({ success: false, error: 'Invalid 6-digit Authenticator code. Check device time and try again.' });
    }
    const { plainCodes, hashes } = generateBackupCodes(8);
    admin.twoFactorSecret = admin.twoFactorPendingSecret;
    admin.twoFactorPendingSecret = '';
    admin.twoFactorEnabled = true;
    admin.twoFactorMethod = 'totp';
    admin.twoFactorBackupHashes = hashes;
    await admin.save();
    await logAdminAction(req, 'ENABLE_2FA_TOTP', 'AUTH', admin._id, { email: admin.email });
    res.json({ success: true, message: 'Authenticator App 2FA enabled!', backupCodes: plainCodes });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/2fa/email/enable', protectAdmin, async (req, res) => {
  try {
    const { password } = req.body;
    const admin = await User.findById(req.user._id);
    const ok = password && admin.passwordHash && (await bcrypt.compare(String(password), admin.passwordHash));
    if (!ok) return res.status(401).json({ success: false, error: 'Current password is required to enable Email 2FA.' });

    // Test SMTP works before locking admin behind email 2FA
    const testOtp = String(crypto.randomInt(100000, 1000000));
    const mailRes = await sendAdmin2faOtpEmail(admin.email, testOtp);
    if (!mailRes.sent) {
      return res.status(400).json({
        success: false,
        error: 'Configure & verify SMTP inside Integrations first so you never get locked out of Email 2FA.',
      });
    }
    const { plainCodes, hashes } = generateBackupCodes(8);
    admin.twoFactorEnabled = true;
    admin.twoFactorMethod = 'email';
    admin.twoFactorBackupHashes = hashes;
    await admin.save();
    await logAdminAction(req, 'ENABLE_2FA_EMAIL', 'AUTH', admin._id, { email: admin.email });
    res.json({ success: true, message: 'Email OTP 2FA enabled! Save your recovery codes.', backupCodes: plainCodes });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/2fa/disable', protectAdmin, async (req, res) => {
  try {
    const { password } = req.body;
    const admin = await User.findById(req.user._id);
    const ok = password && admin.passwordHash && (await bcrypt.compare(String(password), admin.passwordHash));
    if (!ok) return res.status(401).json({ success: false, error: 'Current password is required to disable 2FA.' });

    admin.twoFactorEnabled = false;
    admin.twoFactorMethod = 'none';
    admin.twoFactorSecret = '';
    admin.twoFactorPendingSecret = '';
    admin.twoFactorBackupHashes = [];
    await admin.save();
    await logAdminAction(req, 'DISABLE_2FA', 'AUTH', admin._id, { email: admin.email });
    res.json({ success: true, message: 'Two-factor authentication disabled.' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── 8. EMAIL OTP LOGIN / VERIFY (SHA-256 hashed OTP, 10m TTL, max 5 attempts) ──
const hashOtp = (email, otp) =>
  crypto.createHash('sha256').update(`${String(email).toLowerCase().trim()}:${String(otp)}`).digest('hex');

router.post('/send-otp', async (req, res) => {
  try {
    const email = String(req.body?.email || '').toLowerCase().trim();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ success: false, error: 'Please enter a valid email address.' });
    }

    const otp = String(crypto.randomInt(100000, 1000000));
    const otpHash = hashOtp(email, otp);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await EmailOtp.deleteMany({ email });
    await EmailOtp.create({ email, otpHash, purpose: 'login', expiresAt });

    const mailRes = await sendOtpEmail(email, otp);
    if (!mailRes.sent) {
      return res.status(503).json({
        success: false,
        error: mailRes.reason || 'Email OTP service is not configured yet. Please configure SMTP in SuperAdmin or use password login.'
      });
    }

    res.json({ success: true, message: `A 6-digit OTP has been sent to ${email}. It expires in 10 minutes.` });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/verify-otp', async (req, res) => {
  try {
    const email = String(req.body?.email || '').toLowerCase().trim();
    const otp = String(req.body?.otp || '').trim();
    const name = String(req.body?.name || '').trim().slice(0, 80);

    if (!email || !/^\d{6}$/.test(otp)) {
      return res.status(400).json({ success: false, error: 'Valid email and 6-digit OTP are required.' });
    }

    const record = await EmailOtp.findOne({ email }).sort({ createdAt: -1 });
    if (!record || record.expiresAt < new Date()) {
      return res.status(400).json({ success: false, error: 'OTP expired or not found. Please request a new OTP.' });
    }
    if (record.attempts >= 5) {
      await EmailOtp.deleteMany({ email });
      return res.status(429).json({ success: false, error: 'Too many wrong attempts. Please request a new OTP.' });
    }

    const expectedBuf = Buffer.from(record.otpHash, 'utf8');
    const providedBuf = Buffer.from(hashOtp(email, otp), 'utf8');
    if (expectedBuf.length !== providedBuf.length || !crypto.timingSafeEqual(expectedBuf, providedBuf)) {
      record.attempts += 1;
      await record.save();
      return res.status(400).json({ success: false, error: 'Incorrect OTP. Please try again.' });
    }

    await EmailOtp.deleteMany({ email });

    let student = await User.findOne({ email });
    let isNewUser = false;
    if (!student) {
      isNewUser = true;
      const defaultName = name || email.split('@')[0].replace(/[._-]+/g, ' ').trim();
      student = await User.create({
        name: defaultName || 'Aspirant',
        email,
        role: 'STUDENT',
        status: 'active',
        selectedState: req.body?.selectedState || 'All India',
        qualification: req.body?.qualification || 'Graduate',
      });
      sendWelcomeEmail(student.email, student.name).catch(() => {});
    }

    if (student.status === 'blocked') {
      return res.status(403).json({ success: false, error: 'Your account has been suspended.' });
    }

    const token = jwt.sign(
      { id: student._id, email: student.email, role: student.role },
      JWT_SECRET,
      { expiresIn: '30d' }
    );

    res.json({
      success: true,
      isNewUser,
      message: isNewUser ? 'Account created & verified!' : 'Email verified! Signed in successfully.',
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
        streakDays: student.streakDays || 0,
        subscription: student.subscription || { status: 'free', planName: 'Free Aspirant' },
        isPro: student.subscription?.status === 'pro' || student.subscription?.status === 'active'
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
