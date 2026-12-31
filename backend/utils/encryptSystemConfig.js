import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { SystemConfig } from '../models/SystemConfig.js';
import { encryptSecret, decryptSecret, isEncrypted } from './cryptoVault.js';

dotenv.config();

const MONGO_URI = process.env.MONGODB_URI || process.env.MONGO_URI;
const DEFAULT_SUMIOPAY_API = 'https://apipay.sumiotech.in/api';

async function run() {
  if (!MONGO_URI) {
    console.error('MONGODB_URI is missing.');
    process.exit(1);
  }
  await mongoose.connect(MONGO_URI);
  const cfg = await SystemConfig.findOne({ key: 'system_config' });
  if (!cfg) {
    console.log('No system_config document found.');
    await mongoose.disconnect();
    return;
  }

  let fixedKeyPlacement = false;
  const rawBaseUrl = String(cfg.paymentGateway?.apiBaseUrl || '').trim();
  const rawApiKey = decryptSecret(cfg.paymentGateway?.apiKey || '');
  const rawApiSecret = decryptSecret(cfg.paymentGateway?.apiSecret || '');
  const rawWebhookSecret = decryptSecret(cfg.paymentGateway?.webhookSecret || '');
  const rawSmtpPass = decryptSecret(cfg.smtp?.pass || '');

  // Repair misplaced sp_live_ / sp_test_ key pasted into apiBaseUrl
  let finalBaseUrl = rawBaseUrl;
  let finalApiKey = rawApiKey;
  let finalApiSecret = rawApiSecret;

  if (/^(sp_live_|sp_test_)/i.test(rawBaseUrl)) {
    finalBaseUrl = DEFAULT_SUMIOPAY_API;
    // Preserve previous apiKey (sp_sec_...) inside apiSecret if apiSecret is empty
    if (!finalApiSecret && rawApiKey && /^sp_s/i.test(rawApiKey)) {
      finalApiSecret = rawApiKey;
    }
    finalApiKey = rawBaseUrl;
    fixedKeyPlacement = true;
  } else if (!finalBaseUrl || !/^https:\/\//i.test(finalBaseUrl)) {
    finalBaseUrl = DEFAULT_SUMIOPAY_API;
  }

  cfg.paymentGateway.apiBaseUrl = finalBaseUrl;
  cfg.paymentGateway.upiFallbackEnabled = false; // Zero manual UTR mode

  if (finalApiKey) cfg.paymentGateway.apiKey = encryptSecret(finalApiKey);
  if (finalApiSecret) cfg.paymentGateway.apiSecret = encryptSecret(finalApiSecret);
  if (rawWebhookSecret) cfg.paymentGateway.webhookSecret = encryptSecret(rawWebhookSecret);
  if (rawSmtpPass) cfg.smtp.pass = encryptSecret(rawSmtpPass);

  await cfg.save();

  // Verify round-trip decrypt in memory without printing secrets
  const verify = await SystemConfig.findOne({ key: 'system_config' }).lean();
  const okDecrypt =
    (!verify.smtp?.pass || decryptSecret(verify.smtp.pass) === rawSmtpPass) &&
    (!verify.paymentGateway?.apiKey || decryptSecret(verify.paymentGateway.apiKey) === finalApiKey) &&
    (!verify.paymentGateway?.apiSecret || decryptSecret(verify.paymentGateway.apiSecret) === finalApiSecret) &&
    (!verify.paymentGateway?.webhookSecret || decryptSecret(verify.paymentGateway.webhookSecret) === rawWebhookSecret);

  console.log(JSON.stringify({
    fixedKeyPlacement,
    apiBaseUrl: verify.paymentGateway.apiBaseUrl,
    upiFallbackEnabled: verify.paymentGateway.upiFallbackEnabled,
    smtpPassEncrypted: isEncrypted(verify.smtp?.pass),
    apiKeyEncrypted: isEncrypted(verify.paymentGateway?.apiKey),
    apiSecretEncrypted: isEncrypted(verify.paymentGateway?.apiSecret),
    webhookSecretEncrypted: isEncrypted(verify.paymentGateway?.webhookSecret),
    roundTripDecryptOk: okDecrypt,
    apiKeyStartsWithSpLive: finalApiKey.startsWith('sp_live_'),
    apiSecretStartsWithSpS: finalApiSecret.startsWith('sp_s'),
    webhookStartsWithWhsec: rawWebhookSecret.startsWith('whsec_'),
  }, null, 2));

  await mongoose.disconnect();
}

run().catch((err) => {
  console.error('Encryption migration failed:', err.message);
  process.exit(1);
});
