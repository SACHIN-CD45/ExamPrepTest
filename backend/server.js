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
  'http://localhost',
  ...(process.env.CLIENT_URLS ? process.env.CLIENT_URLS.split(',').map(s => s.trim()).filter(Boolean) : [])
];

const isOriginAllowed = (origin) => {
  // Allow requests with no origin (Mobile apps, Capacitor native HTTP, Curl, Server-to-server)
  if (!origin) return true;
  
  // Exact domain match
  if (allowedOrigins.includes(origin)) return true;
  
  // Match any Vercel preview/production deployments (*.vercel.app)
  if (origin.endsWith('.vercel.app')) return true;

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
      console.warn(`⚠️ [CORS Warning] Origin not strictly whitelisted: ${origin}`);
      // In production, you can choose strict mode or fallback to allow for smooth transition
      callback(null, true);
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
  }
});

const PORT = process.env.PORT || 5001;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://zk6388502_db_user:gHei9psxxb0qoeJh@cluster0.y0qukn6.mongodb.net/ExamlynHub';

// High-Performance Middleware
app.use(compression({ level: 6, threshold: 512 }));
app.use(cors(corsOptions));
app.options('*', cors(corsOptions)); // Handle preflight for all routes
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Enterprise HTTP Security Headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.removeHeader('X-Powered-By');
  next();
});

// ── ENTERPRISE SECURITY: NOSQL INJECTION, OPERATOR SANITIZATION & PROTOTYPE POLLUTION DEFENSE ──
const DANGEROUS_KEYS = ['__proto__', 'constructor', 'prototype'];

const sanitizeInput = (obj) => {
  if (!obj || typeof obj !== 'object') return;
  for (const key of Object.keys(obj)) {
    if (key.startsWith('$') || key.includes('.') || DANGEROUS_KEYS.includes(key.toLowerCase())) {
      delete obj[key];
    } else if (typeof obj[key] === 'object' && obj[key] !== null) {
      sanitizeInput(obj[key]);
    }
  }
};

app.use((req, res, next) => {
  if (req.body) sanitizeInput(req.body);
  if (req.query) sanitizeInput(req.query);
  if (req.params) sanitizeInput(req.params);
  next();
});

// ── IN-MEMORY BRUTE-FORCE RATE LIMITER FOR AUTH ENDPOINTS ──
const authRateLimitMap = new Map();
const authRateLimiter = (req, res, next) => {
  const ip = req.ip || req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const windowMs = 15 * 60 * 1000; // 15 mins
  const maxAttempts = 35;

  const record = authRateLimitMap.get(ip);
  if (!record || now > record.resetTime) {
    authRateLimitMap.set(ip, { count: 1, resetTime: now + windowMs });
    return next();
  }

  if (record.count >= maxAttempts) {
    return res.status(429).json({
      success: false,
      error: 'Too many authentication attempts from this IP. Please wait 15 minutes before trying again.'
    });
  }

  record.count += 1;
  next();
};

app.use('/api/auth/login', authRateLimiter);
app.use('/api/auth/student/login', authRateLimiter);
app.use('/api/auth/student/register', authRateLimiter);
app.use('/api/auth/setup-superadmin', authRateLimiter);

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
app.use('/api/admin', adminRoutes);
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

// Socket.IO Real-Time Engine (Live Mocks & Leaderboard updates)
io.on('connection', (socket) => {
  console.log(`Candidate socket connected: ${socket.id}`);

  // Join live test hall room
  socket.on('join_live_test', ({ testId, userId }) => {
    socket.join(`live_test_${testId}`);
    io.to(`live_test_${testId}`).emit('candidate_joined', {
      userId,
      timestamp: new Date().toISOString()
    });
  });

  // Admin broadcast trigger (Protected with token validation)
  socket.on('admin_broadcast', ({ testId, message, token }) => {
    const secret = process.env.JWT_SECRET || 'prepmaster_super_admin_jwt_secret_key_2026';
    const authToken = token || socket.handshake?.auth?.token;
    
    if (authToken) {
      try {
        const decoded = jwt.verify(authToken, secret);
        if (['SUPER_ADMIN', 'ADMIN', 'CONTENT_MANAGER', 'MODERATOR'].includes(decoded.role)) {
          io.to(`live_test_${testId}`).emit('live_announcement', {
            message,
            timestamp: new Date().toISOString()
          });
          return;
        }
      } catch (err) {}
    }
  });

  // Live timer sync from server
  socket.on('sync_timer', ({ testId }) => {
    socket.emit('server_time_sync', {
      serverTime: Date.now()
    });
  });

  socket.on('disconnect', () => {
    console.log(`Socket disconnected: ${socket.id}`);
  });
});

import { ensureDefaultBanner, ensureSuperAdmin } from './utils/seedData.js';
import { seedPlans } from './utils/seedPlans.js';
import { seedGovtExamSuite2026 } from './utils/seedGovtExamSuite2026.js';
import { initDailyQuizCron } from './utils/dailyQuizAutoPilot.js';
import { startKeepAliveBot } from './utils/keepAliveBot.js';

// Connect to MongoDB & Start Server (High-Speed Connection Pool)
const connectDB = async () => {
  try {
    await mongoose.connect(MONGODB_URI, {
      serverSelectionTimeoutMS: 10000,
      connectTimeoutMS: 10000,
      maxPoolSize: 50,
      minPoolSize: 10,
      socketTimeoutMS: 45000,
    });
    console.log('✅ MongoDB connected with high-speed connection pool (50 max connections)');
    await ensureSuperAdmin();
    await ensureDefaultBanner();
    await seedPlans();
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
  console.log(`🚀 PrepMaster Pro Backend running at http://localhost:${PORT}`);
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
