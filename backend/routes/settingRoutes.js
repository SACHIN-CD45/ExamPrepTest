import express from 'express';
import { LandingSettings } from '../models/LandingSettings.js';
import { protectAdmin, requireRole } from '../middleware/authMiddleware.js';
import { logAdminAction } from '../utils/auditLogger.js';

const router = express.Router();

/**
 * ─────────────────────────────────────────────────────────────────────────────
 * 1. PUBLIC: GET LANDING PAGE DYNAMIC SETTINGS
 * Fast public endpoint for student landing page rendering
 * ─────────────────────────────────────────────────────────────────────────────
 */
router.get('/landing', async (req, res) => {
  try {
    let settings = await LandingSettings.findOne({ key: 'landing_config' });

    if (!settings) {
      settings = await LandingSettings.create({
        key: 'landing_config',
      });
    }

    res.json({
      success: true,
      settings,
    });
  } catch (err) {
    console.error('Error fetching landing settings:', err);
    res.status(500).json({ success: false, error: 'Failed to retrieve landing configuration.' });
  }
});

/**
 * ─────────────────────────────────────────────────────────────────────────────
 * 2. ADMIN: UPDATE LANDING PAGE SETTINGS (SUPERADMIN & ADMIN ONLY)
 * Full control over colors, typography, hero copy, CTAs, and live counters
 * ─────────────────────────────────────────────────────────────────────────────
 */
router.put('/landing', protectAdmin, requireRole('SUPER_ADMIN', 'ADMIN'), async (req, res) => {
  try {
    const {
      primaryColor,
      accentColor,
      fontFamily,
      heroCardGradient,
      heroBadgeText,
      heroTitle,
      heroSubtitle,
      heroCtaPrimaryText,
      heroCtaPrimaryLink,
      heroCtaSecondaryText,
      heroCtaSecondaryLink,
      heroTags,
      statStreamsCount,
      statMocksCount,
      statPassStartingPrice,
      statPatternAccuracy,
      announcementActive,
      announcementText,
      announcementLink,
    } = req.body;

    let settings = await LandingSettings.findOne({ key: 'landing_config' });
    if (!settings) {
      settings = new LandingSettings({ key: 'landing_config' });
    }

    // Sanitize and validate colors (hex or safe color string)
    if (primaryColor && typeof primaryColor === 'string') {
      settings.primaryColor = primaryColor.trim().slice(0, 20);
    }
    if (accentColor && typeof accentColor === 'string') {
      settings.accentColor = accentColor.trim().slice(0, 20);
    }
    if (fontFamily && typeof fontFamily === 'string') {
      const allowedFonts = ['Inter', 'Outfit', 'Plus Jakarta Sans', 'Roboto', 'Poppins', 'Lexend'];
      if (allowedFonts.includes(fontFamily.trim())) {
        settings.fontFamily = fontFamily.trim();
      }
    }
    if (heroCardGradient && typeof heroCardGradient === 'string') {
      settings.heroCardGradient = heroCardGradient.trim().slice(0, 30);
    }

    // Hero Text Copy
    if (heroBadgeText !== undefined && typeof heroBadgeText === 'string') {
      settings.heroBadgeText = heroBadgeText.trim().slice(0, 120);
    }
    if (heroTitle !== undefined && typeof heroTitle === 'string') {
      settings.heroTitle = heroTitle.trim().slice(0, 200);
    }
    if (heroSubtitle !== undefined && typeof heroSubtitle === 'string') {
      settings.heroSubtitle = heroSubtitle.trim().slice(0, 500);
    }

    // CTAs
    if (heroCtaPrimaryText !== undefined && typeof heroCtaPrimaryText === 'string') {
      settings.heroCtaPrimaryText = heroCtaPrimaryText.trim().slice(0, 50);
    }
    if (heroCtaPrimaryLink !== undefined && typeof heroCtaPrimaryLink === 'string') {
      settings.heroCtaPrimaryLink = heroCtaPrimaryLink.trim().slice(0, 100);
    }
    if (heroCtaSecondaryText !== undefined && typeof heroCtaSecondaryText === 'string') {
      settings.heroCtaSecondaryText = heroCtaSecondaryText.trim().slice(0, 50);
    }
    if (heroCtaSecondaryLink !== undefined && typeof heroCtaSecondaryLink === 'string') {
      settings.heroCtaSecondaryLink = heroCtaSecondaryLink.trim().slice(0, 100);
    }

    // Hero Tags (Chips)
    if (Array.isArray(heroTags)) {
      settings.heroTags = heroTags.map(t => String(t).trim().slice(0, 40)).filter(Boolean).slice(0, 10);
    } else if (typeof heroTags === 'string') {
      settings.heroTags = heroTags.split(',').map(t => t.trim().slice(0, 40)).filter(Boolean).slice(0, 10);
    }

    // Counters
    if (statStreamsCount !== undefined && typeof statStreamsCount === 'string') {
      settings.statStreamsCount = statStreamsCount.trim().slice(0, 20);
    }
    if (statMocksCount !== undefined && typeof statMocksCount === 'string') {
      settings.statMocksCount = statMocksCount.trim().slice(0, 20);
    }
    if (statPassStartingPrice !== undefined && typeof statPassStartingPrice === 'string') {
      settings.statPassStartingPrice = statPassStartingPrice.trim().slice(0, 20);
    }
    if (statPatternAccuracy !== undefined && typeof statPatternAccuracy === 'string') {
      settings.statPatternAccuracy = statPatternAccuracy.trim().slice(0, 20);
    }

    // Top Ticker
    if (announcementActive !== undefined) {
      settings.announcementActive = Boolean(announcementActive);
    }
    if (announcementText !== undefined && typeof announcementText === 'string') {
      settings.announcementText = announcementText.trim().slice(0, 200);
    }
    if (announcementLink !== undefined && typeof announcementLink === 'string') {
      settings.announcementLink = announcementLink.trim().slice(0, 100);
    }

    settings.updatedBy = req.user?._id;
    await settings.save();

    await logAdminAction(req, 'UPDATE_LANDING_SETTINGS', 'SITE_CONFIG', settings._id, {
      fontFamily: settings.fontFamily,
      primaryColor: settings.primaryColor,
      accentColor: settings.accentColor,
    });

    res.json({
      success: true,
      message: '✅ Landing Page Studio configuration saved and published live!',
      settings,
    });
  } catch (err) {
    console.error('Error updating landing settings:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * 3. PUBLIC: GET APP MODULE VISIBILITY & RUNTIME CONFIG
 */
router.get('/app-config', async (req, res) => {
  try {
    let settings = await LandingSettings.findOne({ key: 'landing_config' })
      .select('appVisibility announcementActive announcementText announcementLink primaryColor accentColor')
      .lean();

    const defaultVisibility = {
      showVideoBatches: true,
      showDailyLiveSeries: true,
      showOMRPortal: true,
      showAIDoubtSolver: true,
      showSamplePapers: true,
      showCurrentAffairs: true,
      showTestPassBanner: true,
      showBlogs: true,
      maintenanceMode: false,
      maintenanceMessage: '',
      defaultLanguage: 'en'
    };

    res.setHeader('Cache-Control', 'public, max-age=30, stale-while-revalidate=60');
    res.json({
      success: true,
      config: {
        appVisibility: { ...defaultVisibility, ...(settings?.appVisibility || {}) },
        announcementActive: Boolean(settings?.announcementActive),
        announcementText: settings?.announcementText || '',
        announcementLink: settings?.announcementLink || '/user/live-tests',
        primaryColor: settings?.primaryColor || '#0F766E',
        accentColor: settings?.accentColor || '#D97706'
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * 4. ADMIN: UPDATE APP MODULE VISIBILITY & MAINTENANCE MODE
 */
router.put('/app-config', protectAdmin, requireRole('SUPER_ADMIN', 'ADMIN'), async (req, res) => {
  try {
    const { appVisibility, announcementActive, announcementText, announcementLink } = req.body;
    let settings = await LandingSettings.findOne({ key: 'landing_config' });
    if (!settings) {
      settings = new LandingSettings({ key: 'landing_config' });
    }

    if (appVisibility && typeof appVisibility === 'object') {
      const current = settings.appVisibility?.toObject ? settings.appVisibility.toObject() : (settings.appVisibility || {});
      settings.appVisibility = {
        showVideoBatches: appVisibility.showVideoBatches !== undefined ? Boolean(appVisibility.showVideoBatches) : (current.showVideoBatches ?? true),
        showDailyLiveSeries: appVisibility.showDailyLiveSeries !== undefined ? Boolean(appVisibility.showDailyLiveSeries) : (current.showDailyLiveSeries ?? true),
        showOMRPortal: appVisibility.showOMRPortal !== undefined ? Boolean(appVisibility.showOMRPortal) : (current.showOMRPortal ?? true),
        showAIDoubtSolver: appVisibility.showAIDoubtSolver !== undefined ? Boolean(appVisibility.showAIDoubtSolver) : (current.showAIDoubtSolver ?? true),
        showSamplePapers: appVisibility.showSamplePapers !== undefined ? Boolean(appVisibility.showSamplePapers) : (current.showSamplePapers ?? true),
        showCurrentAffairs: appVisibility.showCurrentAffairs !== undefined ? Boolean(appVisibility.showCurrentAffairs) : (current.showCurrentAffairs ?? true),
        showTestPassBanner: appVisibility.showTestPassBanner !== undefined ? Boolean(appVisibility.showTestPassBanner) : (current.showTestPassBanner ?? true),
        showBlogs: appVisibility.showBlogs !== undefined ? Boolean(appVisibility.showBlogs) : (current.showBlogs ?? true),
        maintenanceMode: appVisibility.maintenanceMode !== undefined ? Boolean(appVisibility.maintenanceMode) : (current.maintenanceMode ?? false),
        maintenanceMessage: appVisibility.maintenanceMessage !== undefined ? String(appVisibility.maintenanceMessage).trim().slice(0, 300) : (current.maintenanceMessage || ''),
        defaultLanguage: ['en', 'hi'].includes(appVisibility.defaultLanguage) ? appVisibility.defaultLanguage : (current.defaultLanguage || 'en')
      };
    }

    if (announcementActive !== undefined) settings.announcementActive = Boolean(announcementActive);
    if (announcementText !== undefined) settings.announcementText = String(announcementText).trim().slice(0, 200);
    if (announcementLink !== undefined) settings.announcementLink = String(announcementLink).trim().slice(0, 120);
    settings.updatedBy = req.user?._id;

    await settings.save();
    await logAdminAction(req, 'UPDATE_APP_CONTROL', 'SITE_CONFIG', settings._id, {
      maintenanceMode: settings.appVisibility?.maintenanceMode,
      defaultLanguage: settings.appVisibility?.defaultLanguage
    });

    res.json({ success: true, message: 'App layout & module visibility saved live.', settings });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
