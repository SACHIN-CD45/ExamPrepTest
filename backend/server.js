import 'dotenv/config';
import express from 'express';
import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import cors from 'cors';
import compression from 'compression';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';

// Routes
import authRoutes from './routes/authRoutes.js';
import categoryRoutes from './routes/categoryRoutes.js';
import examRoutes from './routes/examRoutes.js';
import questionRoutes from './routes/questionRoutes.js';
import testRoutes from './routes/testRoutes.js';
import attemptRoutes from './routes/attemptRoutes.js';
import noteRoutes from './routes/noteRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import subjectRoutes from './routes/subjectRoutes.js';
import bannerRoutes from './routes/bannerRoutes.js';
import dailyRoutes from './routes/dailyRoutes.js';
import mistakeRoutes from './routes/mistakeRoutes.js';
import planRoutes from './routes/planRoutes.js';
import couponRoutes from './routes/couponRoutes.js';
import ticketRoutes from './routes/ticketRoutes.js';
import proctoringRoutes from './routes/proctoringRoutes.js';
import translateRoutes from './routes/translateRoutes.js';
import blogRoutes from './routes/blogRoutes.js';
import feedbackRoutes from './routes/feedbackRoutes.js';
import settingRoutes from './routes/settingRoutes.js';
import hierarchyRoutes from './routes/hierarchyRoutes.js';
import stagingRoutes from './routes/stagingRoutes.js';
import sitemapRoutes from './routes/sitemapRoutes.js';
import bookmarkRoutes from './routes/bookmarkRoutes.js';
import digitizerRoutes from './routes/digitizerRoutes.js';
import assistantRoutes from './routes/assistantRoutes.js';
import courseRoutes from './routes/courseRoutes.js';
import staffRoutes from './routes/staffRoutes.js';
import integrationRoutes from './routes/integrationRoutes.js';
import { handleSumioPayWebhook } from './routes/webhookRoutes.js';
import { State } from './models/State.js';
import { JWT_SECRET, ADMIN_ROLES } from './middleware/authMiddleware.js';

// ── ENTERPRISE PROCESS CRASH PREVENTER (Zero Downtime Standard) ──
process.on('uncaughtException', (err) => {
  console.error('🛡️ [CRITICAL - Uncaught Exception Safely Intercepted]:', err?.stack || err?.message || err);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('🛡️ [CRITICAL - Unhandled Rejection Safely Intercepted]:', reason);
});

const app = express();
const server = http.createServer(app);

// Trust Reverse Proxy (Render / Cloudflare / Nginx load balancers)
app.set('trust proxy', 1);

// ── ENTERPRISE CORS CONFIGURATION ──
const allowedOrigins = [
  'https://www.examlyn.in',
  'https://examlyn.in',
  'https://superadmin.examlyn.in',
  'https://api.examlyn.in',
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:3000',
  'capacitor://localhost',
  'ionic://localhost',
  'https://localhost',
  'http://localhost',
  'https://127.0.0.1',
  'http://127.0.0.1',
  ...(process.env.CLIENT_URLS ? process.env.CLIENT_URLS.split(',').map(s => s.trim()).filter(Boolean) : [])
];

const isOriginAllowed = (origin) => {
  // Allow requests with no origin (Mobile apps, Capacitor native HTTP, Curl, Server-to-server)
  if (!origin) return true;
  
  // Exact domain match
  if (allowedOrigins.includes(origin)) return true;
  
  // Match any Vercel preview/production deployments (*.vercel.app)
  if (origin.endsWith('.vercel.app')) return true;

  // Allow Capacitor / Ionic mobile WebView localhost origins with any port
  if (origin.startsWith('capacitor://') || origin.startsWith('ionic://') || origin === 'https://localhost' || origin === 'http://localhost') {
    return true;
  }

  // Match local development ports
  if (process.env.NODE_ENV !== 'production') {
    if (origin.startsWith('http://localhost:') || origin.startsWith('http://127.0.0.1:')) {
      return true;
    }
  }

  return false;
};

const corsOptions = {
  origin: (origin, callback) => {
    if (isOriginAllowed(origin)) {
      callback(null, true);
    } else {
      console.warn(`⚠️ [CORS Blocked] Origin not whitelisted: ${origin}`);
      callback(null, false);
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept', 'Origin'],
  exposedHeaders: ['Content-Range', 'X-Content-Range'],
  maxAge: 86400 // Cache preflight requests for 24 hours
};

const io = new SocketIOServer(server, {
  cors: {
    origin: (origin, callback) => {
      callback(null, isOriginAllowed(origin));
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    credentials: true
  },
  pingTimeout: 20000,
  pingInterval: 25000,
  maxHttpBufferSize: 1e6
});

// High-concurrency HTTP Keep-Alive tuning (helps proxies & 10k concurrent clients)
server.keepAliveTimeout = 65000;
server.headersTimeout = 66000;

const PORT = process.env.PORT || 5001;
const MONGODB_URI = process.env.MONGODB_URI;
if (!MONGODB_URI) {
  console.error('❌ FATAL: MONGODB_URI environment variable is not configured. Check backend/.env.');
  process.exit(1);
}

// High-Performance Middleware
app.use(compression({ level: 6, threshold: 512 }));
app.use(cors(corsOptions));
app.options('*', cors(corsOptions)); // Handle preflight for all routes

// SumioPay HMAC-SHA256 Raw-Body Webhook Listener (MUST stay BEFORE express.json!)
app.post('/api/webhook', express.raw({ type: 'application/json', limit: '1mb' }), handleSumioPayWebhook);
app.post('/api/webhooks/sumiopay', express.raw({ type: 'application/json', limit: '1mb' }), handleSumioPayWebhook);

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Enterprise HTTP Security Headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', req.path.startsWith('/api') ? 'DENY' : 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(self), microphone=(), geolocation=()');
  if (process.env.NODE_ENV === 'production') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  res.removeHeader('X-Powered-By');
  next();
});

// ── ENTERPRISE SECURITY: NOSQL INJECTION, OPERATOR SANITIZATION & PROTOTYPE POLLUTION DEFENSE ──
const DANGEROUS_KEYS = ['__proto__', 'constructor', 'prototype'];

const sanitizeInput = (obj, seen = new WeakSet()) => {
  if (!obj || typeof obj !== 'object') return;
  if (seen.has(obj)) return;
  seen.add(obj);
  if (Array.isArray(obj)) {
    for (const item of obj) sanitizeInput(item, seen);
    return;
  }
  for (const key of Object.keys(obj)) {
    if (key.startsWith('$') || key.includes('.') || DANGEROUS_KEYS.includes(key.toLowerCase())) {
      delete obj[key];
    } else if (typeof obj[key] === 'object' && obj[key] !== null) {
      sanitizeInput(obj[key], seen);
    }
  }
};

app.use((req, res, next) => {
  if (req.body) sanitizeInput(req.body);
  if (req.query) sanitizeInput(req.query);
  if (req.params) sanitizeInput(req.params);
  next();
});

// ── TIERED IN-MEMORY RATE LIMITERS (User-Aware for Coaching WiFi/NAT + Strict IP Auth) ──
const createRateLimiter = ({ windowMs, max, message, skip, keyByUser = false }) => {
  const buckets = new Map();
  const timer = setInterval(() => {
    const now = Date.now();
    for (const [key, rec] of buckets.entries()) {
      if (now > rec.resetTime) buckets.delete(key);
    }
  }, Math.max(windowMs, 60 * 1000));
  if (timer.unref) timer.unref();

  const resolveKey = (req) => {
    if (keyByUser) {
      const authHeader = req.headers.authorization;
      if (authHeader && authHeader.startsWith('Bearer ')) {
        try {
          const token = authHeader.slice(7);
          const decoded = jwt.verify(token, JWT_SECRET);
          if (decoded?.id) return `u:${decoded.id}`;
        } catch {
          // Fall back to IP if token invalid/expired
        }
      }
    }
    const ip = String(req.ip || req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown').split(',')[0].trim();
    return `ip:${ip}`;
  };

  return (req, res, next) => {
    if (skip && skip(req)) return next();
    const clientKey = resolveKey(req);
    const now = Date.now();
    const rec = buckets.get(clientKey);

    if (!rec || now > rec.resetTime) {
      if (buckets.size > 50000) buckets.clear(); // bound memory under DDoS spray
      buckets.set(clientKey, { count: 1, resetTime: now + windowMs });
      res.setHeader('X-RateLimit-Limit', String(max));
      res.setHeader('X-RateLimit-Remaining', String(max - 1));
      return next();
    }

    if (rec.count >= max) {
      const retryAfterSec = Math.max(1, Math.ceil((rec.resetTime - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      res.setHeader('X-RateLimit-Limit', String(max));
      res.setHeader('X-RateLimit-Remaining', '0');
      return res.status(429).json({ success: false, error: message });
    }

    rec.count += 1;
    res.setHeader('X-RateLimit-Limit', String(max));
    res.setHeader('X-RateLimit-Remaining', String(Math.max(0, max - rec.count)));
    next();
  };
};

const globalApiLimiter = createRateLimiter({
  windowMs: 60 * 1000, // 1 min
  max: 400, // High ceiling & user-aware so shared college/coaching WiFi doesn't block students
  keyByUser: true,
  message: 'Too many requests. Please slow down and try again shortly.',
  skip: (req) => req.path === '/health' || req.path === '/sitemap.xml'
});

const authRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000, // 15 mins
  max: 35,
  message: 'Too many authentication attempts from this IP. Please wait 15 minutes before trying again.'
});

const aiRateLimiter = createRateLimiter({
  windowMs: 60 * 1000, // 1 min
  max: 25,
  keyByUser: true,
  message: 'AI & OCR rate limit reached (25 requests/min). Please wait a moment before scanning again.'
});

const paymentRateLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1000, // 10 mins
  max: 25,
  keyByUser: true,
  message: 'Too many payment/coupon requests. Please wait a few minutes and try again.'
});

app.use('/api', globalApiLimiter);
app.use('/api/auth/login', authRateLimiter);
app.use('/api/auth/login/verify-2fa', authRateLimiter);
app.use('/api/auth/2fa/resend-email', authRateLimiter);
app.use('/api/auth/student/login', authRateLimiter);
app.use('/api/auth/student/register', authRateLimiter);
app.use('/api/auth/send-otp', authRateLimiter);
app.use('/api/auth/verify-otp', authRateLimiter);
app.use('/api/auth/setup-superadmin', authRateLimiter);
app.use('/api/assistant', aiRateLimiter);
app.use('/api/digitizer', aiRateLimiter);
app.use('/api/translate', aiRateLimiter);
app.use('/api/plans/submit-utr', paymentRateLimiter);
app.use('/api/plans/gateway/create-order', paymentRateLimiter);
app.use('/api/courses/:id/submit-utr', paymentRateLimiter);
app.use('/api/courses/:id/gateway/create-order', paymentRateLimiter);
app.use('/api/coupons/validate', paymentRateLimiter);

// Root Gateway Status Endpoint
app.get('/', (req, res) => {
  res.json({
    status: 'online',
    service: 'Examlyn Enterprise API Gateway',
    version: '2.5.0-pro',
    environment: process.env.NODE_ENV || 'development',
    cors: {
      active: true,
      allowedDomains: ['examlyn.in', 'www.examlyn.in', 'superadmin.examlyn.in']
    },
    endpoints: {
      health: '/api/health',
      docs: 'https://www.examlyn.in'
    },
    timestamp: new Date().toISOString()
  });
});

// Health check endpoint (Available at both /health and /api/health)
const healthHandler = (req, res) => {
  res.json({
    status: 'online',
    platform: 'Examlyn Enterprise CBT Suite',
    version: '3.0.0-pro',
    timestamp: new Date().toISOString(),
    uptime: Math.floor(process.uptime()),
    environment: process.env.NODE_ENV || 'production',
  });
};
app.get('/health', healthHandler);
app.get('/api/health', healthHandler);

// Dynamic Live Sitemap for Googlebot & Search Engines (Public & Auto-Updated from MongoDB)
app.use('/sitemap.xml', sitemapRoutes);
app.use('/api/sitemap.xml', sitemapRoutes);

// Ensure search engines never index private internal API endpoints
app.use('/api', (req, res, next) => {
  if (req.path === '/sitemap.xml') return next();
  res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
  next();
});

// REST API Endpoints
app.use('/api/auth', authRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/exams', examRoutes);
app.use('/api/questions', questionRoutes);
app.use('/api/tests', testRoutes);
app.use('/api/attempts', attemptRoutes);
app.use('/api/notes', noteRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/admin/notifications', notificationRoutes);
app.use('/api/admin/staff', staffRoutes);
app.use('/api/integrations', integrationRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/subjects', subjectRoutes);
app.use('/api/banners', bannerRoutes);
app.use('/api/daily', dailyRoutes);
app.use('/api/mistakes', mistakeRoutes);
app.use('/api/plans', planRoutes);
app.use('/api/coupons', couponRoutes);
app.use('/api/tickets', ticketRoutes);
app.use('/api/proctoring', proctoringRoutes);
app.use('/api/translate', translateRoutes);
app.use('/api/blogs', blogRoutes);
app.use('/api/admin/blogs', blogRoutes);
app.use('/api/feedbacks', feedbackRoutes);
app.use('/api/settings', settingRoutes);
app.use('/api/hierarchy', hierarchyRoutes);
app.use('/api/context', hierarchyRoutes);
app.use('/api/staging', stagingRoutes);
app.use('/api/bookmarks', bookmarkRoutes);
app.use('/api/digitizer', digitizerRoutes);
app.use('/api/assistant', assistantRoutes);

// Public States Directory endpoint
app.get('/api/states', async (req, res) => {
  try {
    const states = await State.find({ isActive: { $ne: false } }).sort({ name: 1 }).lean();
    res.json({ success: true, count: states.length, states });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Global 404 Route Handler for undefined API requests
app.use('/api/*', (req, res) => {
  res.status(404).json({ success: false, message: `API Endpoint ${req.originalUrl} does not exist.` });
});

// Global Express Exception Handling Middleware (CTO Standard)
app.use((err, req, res, next) => {
  console.error('💥 [Server Exception]:', err.stack || err.message);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal Server Error',
    ...(process.env.NODE_ENV === 'development' ? { stack: err.stack } : {})
  });
});

// Socket.IO Real-Time Engine (Throttled Room Counts — prevents O(N^2) broadcast storm at 10k users)
const roomBroadcastTimers = new Map();
const scheduleRoomCountBroadcast = (roomName, testId) => {
  if (roomBroadcastTimers.has(roomName)) return;
  const t = setTimeout(() => {
    roomBroadcastTimers.delete(roomName);
    const room = io.sockets.adapter.rooms.get(roomName);
    io.to(roomName).emit('room_occupancy', {
      testId,
      activeCandidates: room ? room.size : 0,
      timestamp: new Date().toISOString()
    });
  }, 2000);
  if (t.unref) t.unref();
  roomBroadcastTimers.set(roomName, t);
};

io.on('connection', (socket) => {
  // Join live test hall room
  socket.on('join_live_test', ({ testId }) => {
    if (!testId) return;
    const roomName = `live_test_${String(testId)}`;
    socket.join(roomName);
    scheduleRoomCountBroadcast(roomName, String(testId));
  });

  // Admin broadcast trigger (Protected with token validation)
  socket.on('admin_broadcast', ({ testId, message, token }) => {
    const authToken = token || socket.handshake?.auth?.token;
    
    if (authToken) {
      try {
        const decoded = jwt.verify(authToken, JWT_SECRET);
        if (ADMIN_ROLES.includes(decoded.role)) {
          io.to(`live_test_${testId}`).emit('live_announcement', {
            message,
            timestamp: new Date().toISOString()
          });
          return;
        }
      } catch (err) {
        console.warn('⚠️ [Socket] Rejected unauthorized admin_broadcast:', err.message);
      }
    }
  });

  // Live timer sync from server
  socket.on('sync_timer', () => {
    socket.emit('server_time_sync', {
      serverTime: Date.now()
    });
  });

  socket.on('disconnecting', () => {
    for (const roomName of socket.rooms) {
      if (roomName.startsWith('live_test_')) {
        const testId = roomName.slice('live_test_'.length);
        scheduleRoomCountBroadcast(roomName, testId);
      }
    }
  });
});

import { ensureDefaultBanner, ensureSuperAdmin } from './utils/seedData.js';
import { seedPlans } from './utils/seedPlans.js';
import { seedGovtExamSuite2026 } from './utils/seedGovtExamSuite2026.js';
import { initDailyQuizCron } from './utils/dailyQuizAutoPilot.js';
import { startKeepAliveBot } from './utils/keepAliveBot.js';
import { initScheduledPublishWorker } from './utils/scheduledPublishWorker.js';

// Connect to MongoDB & Start Server (High-Speed Connection Pool)
const connectDB = async () => {
  try {
    await mongoose.connect(MONGODB_URI, {
      serverSelectionTimeoutMS: 10000,
      connectTimeoutMS: 10000,
      maxPoolSize: 100,
      minPoolSize: 10,
      socketTimeoutMS: 45000,
    });
    console.log('✅ MongoDB connected with high-speed connection pool (100 max connections)');
    await ensureSuperAdmin();
    await ensureDefaultBanner();
    await seedPlans();
    initScheduledPublishWorker(60 * 1000);
    // Auto-seeding disabled to ensure 100% database parity with SuperAdmin
    // await seedGovtExamSuite2026();
    // initDailyQuizCron();
    console.log('⚡ All Core Services Ready for High-Concurrency Production Traffic!');
  } catch (err) {
    console.error('❌ MongoDB connection error, retrying in 5s:', err.message);
    setTimeout(connectDB, 5000);
  }
};

connectDB();

server.listen(PORT, () => {
  console.log(`🚀 Examlyn Backend running at http://localhost:${PORT}`);
  // Activate 24/7 Render Keep-Alive AutoBot
  startKeepAliveBot();
});

// Graceful Process Termination Handlers
const handleGracefulShutdown = (signal) => {
  console.log(`🛑 Received ${signal}. Draining connections gracefully...`);
  server.close(async () => {
    console.log('HTTP & WebSocket server closed.');
    try {
      await mongoose.connection.close(false);
      console.log('MongoDB connection closed cleanly.');
      process.exit(0);
    } catch (e) {
      console.error('Error during MongoDB disconnect:', e);
      process.exit(1);
    }
  });

  setTimeout(() => {
    console.error('⚠️ Forceful shutdown invoked after timeout.');
    process.exit(1);
  }, 10000);
};

process.on('SIGTERM', () => handleGracefulShutdown('SIGTERM'));
process.on('SIGINT', () => handleGracefulShutdown('SIGINT'));

export { app, io };
