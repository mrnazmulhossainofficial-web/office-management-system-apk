import crypto from 'node:crypto';

const ENC_PREFIX = 'enc:v1:';

export function deriveKeyFromEnvSecret(secret: string): Buffer {
  return crypto.scryptSync(secret, 'hris-env-dek-salt-v1', 32);
}

export function generateDek(): Buffer {
  return crypto.randomBytes(32);
}

export function encryptText(plaintext: string, dek: Buffer): string {
  if (!plaintext) return '';
  if (plaintext.startsWith(ENC_PREFIX)) return plaintext;
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', dek, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `${ENC_PREFIX}${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`;
}

export function decryptText(ciphertext: string, dek: Buffer): string {
  if (!ciphertext) return '';
  if (!ciphertext.startsWith(ENC_PREFIX)) return ciphertext;
  const parts = ciphertext.slice(ENC_PREFIX.length).split(':');
  if (parts.length !== 3) return '';
  const [ivHex, tagHex, dataHex] = parts;
  const iv = Buffer.from(ivHex, 'hex');
  const authTag = Buffer.from(tagHex, 'hex');
  const encrypted = Buffer.from(dataHex, 'hex');
  const decipher = crypto.createDecipheriv('aes-256-gcm', dek, iv);
  decipher.setAuthTag(authTag);
  const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
  return decrypted.toString('utf8');
}

export function computeBlindIndex(value: string, dek: Buffer): string {
  const normalized = value.replace(/[\s\-+]/g, '').toLowerCase();
  if (!normalized) return '';
  return crypto.createHmac('sha256', dek).update(normalized).digest('hex');
}

export function hashPin(pin: string): { salt: string; hash: string } {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(pin, salt, 64).toString('hex');
  return { salt, hash };
}

export function verifyPin(pin: string, salt: string, expectedHashHex: string): boolean {
  const derived = crypto.scryptSync(pin, salt, 64);
  const expected = Buffer.from(expectedHashHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function wrapDekWithPin(dek: Buffer, pin: string): { wrapSalt: string; wrappedDek: string } {
  const wrapSalt = crypto.randomBytes(16).toString('hex');
  const wrappingKey = crypto.scryptSync(pin, wrapSalt, 32);
  const wrappedDek = encryptText(dek.toString('hex'), wrappingKey);
  return { wrapSalt, wrappedDek };
}

export function unwrapDekWithPin(wrappedDek: string, pin: string, wrapSalt: string): Buffer {
  const wrappingKey = crypto.scryptSync(pin, wrapSalt, 32);
  const hex = decryptText(wrappedDek, wrappingKey);
  return Buffer.from(hex, 'hex');
}
