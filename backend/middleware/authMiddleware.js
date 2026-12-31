import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';

const DEV_EPHEMERAL_SECRET = crypto.randomBytes(48).toString('hex');
if (!process.env.JWT_SECRET) {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('FATAL: JWT_SECRET environment variable must be set in production.');
  }
  console.warn('⚠️ [Auth] JWT_SECRET is not set in environment; using ephemeral secret for this session.');
}

export const JWT_SECRET = process.env.JWT_SECRET || DEV_EPHEMERAL_SECRET;
export const ADMIN_ROLES = ['SUPER_ADMIN', 'ADMIN', 'CONTENT_MANAGER', 'MODERATOR'];

/**
 * Strict Admin Authentication Middleware
 * Requires a valid Bearer JWT token belonging to an active Admin or SuperAdmin user.
 */
export const protectAdmin = async (req, res, next) => {
  try {
    let token = req.headers.authorization;

    if (token && token.startsWith('Bearer ')) {
      token = token.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized. Authentication token is required to access administrative resources.'
      });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, JWT_SECRET);
      if (decoded?.purpose === '2fa_challenge') {
        return res.status(401).json({
          success: false,
          error: 'Unauthorized. Complete two-factor verification before accessing administrative resources.'
        });
      }
    } catch (jwtErr) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized. Invalid or expired administrative session token.'
      });
    }

    const user = await User.findById(decoded.id).select('-passwordHash');
    if (!user) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized. Administrative user record does not exist.'
      });
    }

    if (user.status === 'blocked') {
      return res.status(403).json({
        success: false,
        error: 'Forbidden. This administrative account has been suspended.'
      });
    }

    if (!ADMIN_ROLES.includes(user.role)) {
      return res.status(403).json({
        success: false,
        error: `Forbidden. Role '${user.role}' lacks administrative permissions.`
      });
    }

    req.user = user;
    next();
  } catch (err) {
    res.status(500).json({ success: false, error: 'Internal authentication error.' });
  }
};

/**
 * Strict Student Authentication Middleware
 * Verifies student token and attaches student profile to request.
 */
export const protectStudent = async (req, res, next) => {
  try {
    let token = req.headers.authorization;

    if (token && token.startsWith('Bearer ')) {
      token = token.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        error: 'Authentication token required.'
      });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, JWT_SECRET);
      if (decoded?.purpose === '2fa_challenge') {
        return res.status(401).json({
          success: false,
          error: 'Complete two-factor verification first.'
        });
      }
    } catch (jwtErr) {
      return res.status(401).json({
        success: false,
        error: 'Invalid or expired session. Please log in again.'
      });
    }

    const user = await User.findById(decoded.id).select('-passwordHash');
    if (!user) {
      return res.status(401).json({
        success: false,
        error: 'User account not found.'
      });
    }

    if (user.status === 'blocked') {
      return res.status(403).json({
        success: false,
        error: 'Your account has been suspended.'
      });
    }

    req.user = user;
    next();
  } catch (err) {
    res.status(500).json({ success: false, error: 'Authentication processing failed.' });
  }
};

/**
 * Optional Authentication Middleware
 * Parses JWT token if present, but allows guest access if not present.
 */
export const optionalAuth = async (req, res, next) => {
  try {
    let token = req.headers.authorization;

    if (token && token.startsWith('Bearer ')) {
      token = token.split(' ')[1];
    }

    if (token) {
      try {
        const decoded = jwt.verify(token, JWT_SECRET);
        const user = await User.findById(decoded.id).select('-passwordHash');
        if (user && user.status !== 'blocked') {
          req.user = user;
        }
      } catch (jwtErr) {
        // Token invalid, proceed as guest
      }
    }
    next();
  } catch (err) {
    next();
  }
};

/**
 * Role-Based Access Control Middleware
 */
export const requireRole = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        error: `Forbidden. Role '${req.user?.role || 'Guest'}' does not have required permissions: [${roles.join(', ')}].`
      });
    }
    next();
  };
};

// Backward-compatible aliases
export const authMiddleware = protectStudent;
export const protect = protectStudent;
export default protectStudent;
