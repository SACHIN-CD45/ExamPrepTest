import mongoose from 'mongoose';

const landingSettingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'landing_config',
      unique: true,
      required: true,
    },
    // ── THEME & VISUAL BRANDING ──
    primaryColor: {
      type: String,
      default: '#0F766E', // Royal Academic Teal
      trim: true,
    },
    accentColor: {
      type: String,
      default: '#D97706', // Warm Saffron Amber
      trim: true,
    },
    fontFamily: {
      type: String,
      default: 'Inter',
      enum: ['Inter', 'Outfit', 'Plus Jakarta Sans', 'Roboto', 'Poppins', 'Lexend'],
    },
    heroCardGradient: {
      type: String,
      default: 'teal-white',
    },

    // ── HERO SECTION CONTENT ──
    heroBadgeText: {
      type: String,
      default: '100% Authentic Exam-Hall Simulation & OMR Kits',
      trim: true,
    },
    heroTitle: {
      type: String,
      default: 'Practice Like the Real Exam: CBT Mocks & OMR Practice',
      trim: true,
    },
    heroSubtitle: {
      type: String,
      default: 'Official exam-pattern practice for Banking, State Police, SSC, Railways, Teaching, and Board Exams (Class 10th & 12th) with time-bound Computer-Based Test (CBT) halls, real-time All-India rank percentiles, and 1-click printable OMR kits.',
      trim: true,
    },
    heroCtaPrimaryText: {
      type: String,
      default: 'Start Free Mock Test Now',
      trim: true,
    },
    heroCtaPrimaryLink: {
      type: String,
      default: '/user/home',
      trim: true,
    },
    heroCtaSecondaryText: {
      type: String,
      default: 'Printable OMR Portal',
      trim: true,
    },
    heroCtaSecondaryLink: {
      type: String,
      default: '/user/omr-portal',
      trim: true,
    },
    heroTags: {
      type: [String],
      default: [
        'Bihar Police Constable',
        'SSC CGL & GD',
        'Railway RRB NTPC',
        'Class 10th & 12th',
        'BPSC Civil Services',
        'SBI Clerk'
      ],
    },

    // ── REALTIME METRICS STRIP COUNTERS ──
    statStreamsCount: {
      type: String,
      default: '32+',
      trim: true,
    },
    statMocksCount: {
      type: String,
      default: '12+',
      trim: true,
    },
    statPassStartingPrice: {
      type: String,
      default: '₹49',
      trim: true,
    },
    statPatternAccuracy: {
      type: String,
      default: '100%',
      trim: true,
    },

    // ── TOP ANNOUNCEMENT TICKER ──
    announcementActive: {
      type: Boolean,
      default: false,
    },
    announcementText: {
      type: String,
      default: '⚡ Sunday All-India Mega CBT Live Mock Test is now LIVE! Free entry for all aspirants.',
      trim: true,
    },
    announcementLink: {
      type: String,
      default: '/user/live-tests',
      trim: true,
    },

    // ── APP MODULE VISIBILITY & PLATFORM CONTROL (SuperAdmin Master Switches) ──
    appVisibility: {
      showVideoBatches: { type: Boolean, default: true },
      showDailyLiveSeries: { type: Boolean, default: true },
      showOMRPortal: { type: Boolean, default: true },
      showAIDoubtSolver: { type: Boolean, default: true },
      showSamplePapers: { type: Boolean, default: true },
      showCurrentAffairs: { type: Boolean, default: true },
      showTestPassBanner: { type: Boolean, default: true },
      showBlogs: { type: Boolean, default: true },
      maintenanceMode: { type: Boolean, default: false },
      maintenanceMessage: { type: String, default: '', trim: true },
      defaultLanguage: { type: String, enum: ['en', 'hi'], default: 'en' }
    },

    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

export const LandingSettings = mongoose.model('LandingSettings', landingSettingsSchema);
