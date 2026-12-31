import crypto from 'crypto';

const PREFIX = 'enc:v1:';
const ALGO = 'aes-256-gcm';

function deriveKey() {
  const raw = String(process.env.CONFIG_ENCRYPTION_KEY || '').trim();
  if (raw) {
    // Accept 64-char hex directly as 32-byte key, or SHA-256 derive any strong passphrase
    if (/^[0-9a-fA-F]{64}$/.test(raw)) {
      return Buffer.from(raw, 'hex');
    }
    return crypto.createHash('sha256').update(raw, 'utf8').digest();
  }
  const fallback = String(process.env.JWT_SECRET || '').trim();
  if (fallback) {
    return crypto.createHash('sha256').update(`examlyn-vault:${fallback}`, 'utf8').digest();
  }
  throw new Error('CONFIG_ENCRYPTION_KEY (or JWT_SECRET) is required for AES-256-GCM encryption.');
}

export function isEncrypted(value) {
  return typeof value === 'string' && value.startsWith(PREFIX);
}

/**
 * Encrypt sensitive string at rest using AES-256-GCM (authenticated encryption).
 * Idempotent: returns already-encrypted values unchanged.
 */
export function encryptSecret(plaintext) {
  const raw = String(plaintext ?? '');
  if (!raw) return '';
  if (isEncrypted(raw)) return raw;

  const key = deriveKey();
  const iv = crypto.randomBytes(12); // 96-bit recommended GCM nonce
  const cipher = crypto.createCipheriv(ALGO, key, iv);
  const encrypted = Buffer.concat([cipher.update(raw, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return `${PREFIX}${iv.toString('base64')}:${authTag.toString('base64')}:${encrypted.toString('base64')}`;
}

/**
 * Decrypt AES-256-GCM secret back to plaintext in memory ONLY.
 * Seamlessly returns legacy plaintext values prior to migration so zero downtime occurs.
 */
export function decryptSecret(value) {
  const raw = String(value ?? '');
  if (!raw) return '';
  if (!isEncrypted(raw)) return raw;

  const parts = raw.slice(PREFIX.length).split(':');
  if (parts.length !== 3) {
    throw new Error('Invalid encrypted secret payload format.');
  }
  const [ivB64, tagB64, dataB64] = parts;
  const iv = Buffer.from(ivB64, 'base64');
  const authTag = Buffer.from(tagB64, 'base64');
  const ciphertext = Buffer.from(dataB64, 'base64');

  const key = deriveKey();
  const decipher = crypto.createDecipheriv(ALGO, key, iv);
  decipher.setAuthTag(authTag);
  const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  return decrypted.toString('utf8');
}

/**
 * Safely mask a secret for SuperAdmin display (never leaks plaintext or ciphertext).
 */
export function maskSecret(value) {
  if (!value) return '';
  try {
    const plain = decryptSecret(value);
    if (!plain) return '';
    if (plain.length <= 4) return '••••';
    return `••••${plain.slice(-4)}`;
  } catch {
    return '••••';
  }
}
