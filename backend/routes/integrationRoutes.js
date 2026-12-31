import express from 'express';
import { SystemConfig } from '../models/SystemConfig.js';
import { protectAdmin, requireRole } from '../middleware/authMiddleware.js';
import { logAdminAction } from '../utils/auditLogger.js';
import { sendTestSmtpEmail, getSmtpConfig } from '../utils/emailService.js';
import { encryptSecret, decryptSecret, isEncrypted, maskSecret } from '../utils/cryptoVault.js';

const router = express.Router();

// ── 1. PUBLIC: NON-SECRET RUNTIME FLAGS (APK URL, Gateway Active, OTP Ready) ──
router.get('/public', async (req, res) => {
  try {
    const cfg = await SystemConfig.findOne({ key: 'system_config' }).lean();
    const smtpReady = Boolean(await getSmtpConfig());
    let hasKey = false;
    try {
      hasKey = Boolean(decryptSecret(cfg?.paymentGateway?.apiKey || ''));
    } catch {
      hasKey = Boolean(cfg?.paymentGateway?.apiKey);
    }
    res.setHeader('Cache-Control', 'public, max-age=30, stale-while-revalidate=60');
    res.json({
      success: true,
      integrations: {
        otpEnabled: smtpReady,
        gatewayProvider: cfg?.paymentGateway?.provider || 'sumiopay',
        gatewayEnabled: Boolean(cfg?.paymentGateway?.enabled && hasKey),
        gatewayTestMode: Boolean(cfg?.paymentGateway?.testMode),
        upiFallbackEnabled: Boolean(cfg?.paymentGateway?.upiFallbackEnabled),
        apkDownloadUrl: cfg?.appDistribution?.apkDownloadUrl || '/Examlyn.apk',
        apkVersionLabel: cfg?.appDistribution?.apkVersionLabel || 'v1.3 Android APK',
        apkVersionCode: Number(cfg?.appDistribution?.apkVersionCode || 3),
        webReleaseVersion: cfg?.appDistribution?.webReleaseVersion || '2027.01.01.r4',
        forceUpdate: Boolean(cfg?.appDistribution?.forceUpdate),
        updateMessage: cfg?.appDistribution?.updateMessage || '',
        showDownloadPopup: cfg?.appDistribution?.showDownloadPopup !== false,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── 2. SUPER_ADMIN: GET MASKED SYSTEM INTEGRATIONS CONFIG (SECRETS NEVER RETURNED) ──
router.get('/config', protectAdmin, requireRole('SUPER_ADMIN'), async (req, res) => {
  try {
    let cfg = await SystemConfig.findOne({ key: 'system_config' }).lean();
    if (!cfg) {
      const created = await SystemConfig.create({ key: 'system_config' });
      cfg = created.toObject();
    }

    const secretFields = [
      cfg.smtp?.pass,
      cfg.paymentGateway?.apiKey,
      cfg.paymentGateway?.apiSecret,
      cfg.paymentGateway?.webhookSecret,
    ].filter(Boolean);

    res.json({
      success: true,
      config: {
        encryptionActive: true,
        allSecretsEncrypted: secretFields.length === 0 || secretFields.every((v) => isEncrypted(v)),
        smtp: {
          enabled: Boolean(cfg.smtp?.enabled),
          host: cfg.smtp?.host || '',
          port: cfg.smtp?.port || 587,
          secure: Boolean(cfg.smtp?.secure),
          user: cfg.smtp?.user || '',
          fromName: cfg.smtp?.fromName || 'Examlyn by SumioTech',
          fromEmail: cfg.smtp?.fromEmail || 'examlyn@sumiotech.in',
          hasPassword: Boolean(cfg.smtp?.pass),
          passwordMasked: maskSecret(cfg.smtp?.pass),
          passwordEncrypted: isEncrypted(cfg.smtp?.pass),
        },
        paymentGateway: {
          provider: cfg.paymentGateway?.provider || 'sumiopay',
          enabled: Boolean(cfg.paymentGateway?.enabled),
          testMode: Boolean(cfg.paymentGateway?.testMode),
          apiBaseUrl: cfg.paymentGateway?.apiBaseUrl || 'https://apipay.sumiotech.in/api',
          upiFallbackEnabled: Boolean(cfg.paymentGateway?.upiFallbackEnabled),
          hasApiKey: Boolean(cfg.paymentGateway?.apiKey),
          apiKeyMasked: maskSecret(cfg.paymentGateway?.apiKey),
          hasApiSecret: Boolean(cfg.paymentGateway?.apiSecret),
          apiSecretMasked: maskSecret(cfg.paymentGateway?.apiSecret),
          hasWebhookSecret: Boolean(cfg.paymentGateway?.webhookSecret),
          webhookSecretMasked: maskSecret(cfg.paymentGateway?.webhookSecret),
          secretsEncrypted:
            (!cfg.paymentGateway?.apiKey || isEncrypted(cfg.paymentGateway.apiKey)) &&
            (!cfg.paymentGateway?.apiSecret || isEncrypted(cfg.paymentGateway.apiSecret)) &&
            (!cfg.paymentGateway?.webhookSecret || isEncrypted(cfg.paymentGateway.webhookSecret)),
        },
        appDistribution: {
          apkDownloadUrl: cfg.appDistribution?.apkDownloadUrl || '/Examlyn.apk',
          apkVersionLabel: cfg.appDistribution?.apkVersionLabel || 'v1.3 Android APK',
          apkVersionCode: Number(cfg.appDistribution?.apkVersionCode || 3),
          webReleaseVersion: cfg.appDistribution?.webReleaseVersion || '2027.01.01.r4',
          forceUpdate: Boolean(cfg.appDistribution?.forceUpdate),
          updateMessage: cfg.appDistribution?.updateMessage || '',
          showDownloadPopup: cfg.appDistribution?.showDownloadPopup !== false,
        },
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── 3. SUPER_ADMIN: SAVE SMTP, SUMIOPAY & APK DISTRIBUTION CONFIG (AES-256-GCM AT REST) ──
router.put('/config', protectAdmin, requireRole('SUPER_ADMIN'), async (req, res) => {
  try {
    const { smtp, paymentGateway, appDistribution } = req.body;
    let cfg = await SystemConfig.findOne({ key: 'system_config' });
    if (!cfg) cfg = new SystemConfig({ key: 'system_config' });

    if (smtp && typeof smtp === 'object') {
      if (smtp.enabled !== undefined) cfg.smtp.enabled = Boolean(smtp.enabled);
      if (smtp.host !== undefined) cfg.smtp.host = String(smtp.host).trim().slice(0, 150);
      if (smtp.port !== undefined) cfg.smtp.port = Number(smtp.port) || 587;
      if (smtp.secure !== undefined) cfg.smtp.secure = Boolean(smtp.secure);
      if (smtp.user !== undefined) cfg.smtp.user = String(smtp.user).trim().slice(0, 150);
      if (smtp.fromName !== undefined) cfg.smtp.fromName = String(smtp.fromName).trim().slice(0, 100);
      if (smtp.fromEmail !== undefined) cfg.smtp.fromEmail = String(smtp.fromEmail).trim().slice(0, 150);
      if (smtp.pass && String(smtp.pass).trim()) {
        cfg.smtp.pass = encryptSecret(String(smtp.pass).trim());
      } else if (cfg.smtp.pass && !isEncrypted(cfg.smtp.pass)) {
        cfg.smtp.pass = encryptSecret(cfg.smtp.pass);
      }
    }

    if (paymentGateway && typeof paymentGateway === 'object') {
      if (paymentGateway.provider !== undefined) {
        cfg.paymentGateway.provider = String(paymentGateway.provider).trim().slice(0, 40);
      }
      if (paymentGateway.enabled !== undefined) {
        cfg.paymentGateway.enabled = Boolean(paymentGateway.enabled);
      }
      if (paymentGateway.testMode !== undefined) {
        cfg.paymentGateway.testMode = Boolean(paymentGateway.testMode);
      }
      if (paymentGateway.upiFallbackEnabled !== undefined) {
        cfg.paymentGateway.upiFallbackEnabled = Boolean(paymentGateway.upiFallbackEnabled);
      }
      if (paymentGateway.apiBaseUrl !== undefined) {
        const cleanUrl = String(paymentGateway.apiBaseUrl).trim().slice(0, 200);
        if (cleanUrl) {
          if (/^(sp_live_|sp_test_|sp_sec|whsec_)/i.test(cleanUrl)) {
            return res.status(400).json({
              success: false,
              error: 'Gateway API Base URL cannot be an API key or secret. Use https://apipay.sumiotech.in/api here, and paste sp_live_... inside API Key.',
            });
          }
          if (!/^https:\/\/[a-z0-9.-]+/i.test(cleanUrl)) {
            return res.status(400).json({
              success: false,
              error: 'Gateway API Base URL must start with https:// (e.g. https://apipay.sumiotech.in/api).',
            });
          }
        }
        cfg.paymentGateway.apiBaseUrl = cleanUrl || 'https://apipay.sumiotech.in/api';
      }
      if (paymentGateway.apiKey && String(paymentGateway.apiKey).trim()) {
        cfg.paymentGateway.apiKey = encryptSecret(String(paymentGateway.apiKey).trim());
      } else if (cfg.paymentGateway.apiKey && !isEncrypted(cfg.paymentGateway.apiKey)) {
        cfg.paymentGateway.apiKey = encryptSecret(cfg.paymentGateway.apiKey);
      }
      if (paymentGateway.apiSecret && String(paymentGateway.apiSecret).trim()) {
        cfg.paymentGateway.apiSecret = encryptSecret(String(paymentGateway.apiSecret).trim());
      } else if (cfg.paymentGateway.apiSecret && !isEncrypted(cfg.paymentGateway.apiSecret)) {
        cfg.paymentGateway.apiSecret = encryptSecret(cfg.paymentGateway.apiSecret);
      }
      if (paymentGateway.webhookSecret && String(paymentGateway.webhookSecret).trim()) {
        cfg.paymentGateway.webhookSecret = encryptSecret(String(paymentGateway.webhookSecret).trim());
      } else if (cfg.paymentGateway.webhookSecret && !isEncrypted(cfg.paymentGateway.webhookSecret)) {
        cfg.paymentGateway.webhookSecret = encryptSecret(cfg.paymentGateway.webhookSecret);
      }
    }

    if (appDistribution && typeof appDistribution === 'object') {
      if (appDistribution.apkDownloadUrl !== undefined) {
        const u = String(appDistribution.apkDownloadUrl).trim();
        if (!u || u.startsWith('/') || u.startsWith('https://') || u.startsWith('http://')) {
          cfg.appDistribution.apkDownloadUrl = u || '/Examlyn.apk';
        }
      }
      if (appDistribution.apkVersionLabel !== undefined) cfg.appDistribution.apkVersionLabel = String(appDistribution.apkVersionLabel).trim().slice(0, 40);
      if (appDistribution.apkVersionCode !== undefined) cfg.appDistribution.apkVersionCode = Math.max(1, Number(appDistribution.apkVersionCode) || 1);
      if (appDistribution.webReleaseVersion !== undefined) cfg.appDistribution.webReleaseVersion = String(appDistribution.webReleaseVersion).trim().slice(0, 40);
      if (appDistribution.forceUpdate !== undefined) cfg.appDistribution.forceUpdate = Boolean(appDistribution.forceUpdate);
      if (appDistribution.updateMessage !== undefined) cfg.appDistribution.updateMessage = String(appDistribution.updateMessage).trim().slice(0, 240);
      if (appDistribution.showDownloadPopup !== undefined) cfg.appDistribution.showDownloadPopup = Boolean(appDistribution.showDownloadPopup);
    }

    cfg.updatedBy = req.user._id;
    await cfg.save();

    await logAdminAction(req, 'UPDATE_INTEGRATIONS', 'SYSTEM_CONFIG', cfg._id, {
      smtpEnabled: cfg.smtp.enabled,
      gatewayEnabled: cfg.paymentGateway.enabled,
      encryptedAtRest: true,
      apkDownloadUrl: cfg.appDistribution.apkDownloadUrl,
    });

    res.json({ success: true, message: 'All settings saved & secrets encrypted (AES-256-GCM) in MongoDB.' });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// ── 4. SUPER_ADMIN: SEND TEST SMTP EMAIL ──
router.post('/test-smtp', protectAdmin, requireRole('SUPER_ADMIN'), async (req, res) => {
  try {
    const to = String(req.body?.to || req.user?.email || '').trim();
    if (!to) return res.status(400).json({ success: false, error: 'Recipient email is required.' });
    const result = await sendTestSmtpEmail(to);
    if (!result.sent) return res.status(400).json({ success: false, error: result.reason });
    res.json({ success: true, message: `Test email sent to ${to}!` });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

export default router;
