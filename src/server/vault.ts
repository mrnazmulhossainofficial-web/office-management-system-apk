import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import type { AuditLogEntry, OperatorProfile, PersonnelRecord, Role } from '../types/hris.ts';
import {
  computeBlindIndex,
  decryptText,
  deriveKeyFromEnvSecret,
  encryptText,
  generateDek,
  hashPin,
  unwrapDekWithPin,
  verifyPin,
  wrapDekWithPin,
} from './crypto.ts';

export interface StoredOperator extends OperatorProfile {
  pinSalt: string;
  pinHash: string;
  wrapSalt: string;
  wrappedDek: string;
}

export interface StoredPersonnel extends PersonnelRecord {
  nidBlindIndex?: string;
  cellBlindIndex?: string;
}

export interface VaultFileSchema {
  version: number;
  initialized: boolean;
  encryptionMode: 'env_key' | 'pin_wrapped';
  operators: StoredOperator[];
  personnel: StoredPersonnel[];
  auditLogs: AuditLogEntry[];
}

function getVaultPaths(): { dataDir: string; vaultFile: string } {
  const configured = process.env['HRIS_DATA_DIR']?.trim();
  const dataDir = configured ? path.resolve(configured) : path.resolve(process.cwd(), 'data');
  return {
    dataDir,
    vaultFile: path.join(dataDir, 'hris-vault.json'),
  };
}

const SENSITIVE_FIELDS = [
  'nidNo',
  'cellPhone',
  'whatsappNo',
  'nearestRelMobile',
  'fatherCell',
  'motherCell',
  'spouseCell',
  'emergencyMobile',
] as const;

export function encryptPersonnelRecord(record: PersonnelRecord, dek: Buffer): StoredPersonnel {
  const clone: StoredPersonnel = { ...record };
  for (const field of SENSITIVE_FIELDS) {
    clone[field] = encryptText(record[field] ?? '', dek);
  }
  clone.nidBlindIndex = computeBlindIndex(record.nidNo ?? '', dek);
  clone.cellBlindIndex = computeBlindIndex(record.cellPhone ?? '', dek);
  return clone;
}

export function decryptPersonnelRecord(stored: StoredPersonnel, dek: Buffer): PersonnelRecord {
  const { nidBlindIndex: _n, cellBlindIndex: _c, ...rest } = stored;
  const clone: PersonnelRecord = { ...rest };
  for (const field of SENSITIVE_FIELDS) {
    clone[field] = decryptText(stored[field] ?? '', dek);
  }
  return clone;
}

export async function readVault(): Promise<VaultFileSchema> {
  const { vaultFile } = getVaultPaths();
  try {
    const raw = await fs.readFile(vaultFile, 'utf8');
    const parsed = JSON.parse(raw) as VaultFileSchema;
    return parsed;
  } catch {
    const initial: VaultFileSchema = {
      version: 1,
      initialized: false,
      encryptionMode: process.env['DATA_ENCRYPTION_KEY'] ? 'env_key' : 'pin_wrapped',
      operators: [],
      personnel: [],
      auditLogs: [],
    };
    return initial;
  }
}

export async function writeVault(vault: VaultFileSchema): Promise<void> {
  const { dataDir, vaultFile } = getVaultPaths();
  await fs.mkdir(dataDir, { recursive: true });
  const tmpFile = path.join(dataDir, `hris-vault.${crypto.randomUUID()}.tmp.json`);
  await fs.writeFile(tmpFile, JSON.stringify(vault, null, 2), 'utf8');
  await fs.rename(tmpFile, vaultFile);
}

export function sanitizeOperator(op: StoredOperator): OperatorProfile {
  return {
    id: op.id,
    username: op.username,
    displayNameEn: op.displayNameEn,
    displayNameBn: op.displayNameBn,
    role: op.role,
    active: op.active,
    createdAt: op.createdAt,
  };
}

export function getEnvDekIfConfigured(): Buffer | null {
  const envKey = process.env['DATA_ENCRYPTION_KEY']?.trim();
  if (!envKey) return null;
  return deriveKeyFromEnvSecret(envKey);
}

export async function initializeFirstAdmin(params: {
  username: string;
  displayNameEn: string;
  displayNameBn: string;
  pin: string;
}): Promise<{ operator: OperatorProfile; dek: Buffer }> {
  const vault = await readVault();
  if (vault.initialized && vault.operators.length > 0) {
    throw new Error('System is already initialized.');
  }

  const envDek = getEnvDekIfConfigured();
  const dek = envDek ?? generateDek();

  const { salt, hash } = hashPin(params.pin);
  const { wrapSalt, wrappedDek } = wrapDekWithPin(dek, params.pin);

  const adminOp: StoredOperator = {
    id: `op-${crypto.randomUUID().slice(0, 8)}`,
    username: params.username.trim().toLowerCase(),
    displayNameEn: params.displayNameEn.trim(),
    displayNameBn: params.displayNameBn.trim() || params.displayNameEn.trim(),
    role: 'admin',
    active: true,
    createdAt: new Date().toISOString(),
    pinSalt: salt,
    pinHash: hash,
    wrapSalt,
    wrappedDek,
  };

  const auditEntry: AuditLogEntry = {
    id: `aud-${crypto.randomUUID().slice(0, 8)}`,
    timestamp: new Date().toISOString(),
    actorName: adminOp.displayNameEn,
    actorRole: 'admin',
    action: 'SETUP_ADMIN',
    summary: 'Initialized local encrypted drive vault.',
  };

  const nextVault: VaultFileSchema = {
    version: 1,
    initialized: true,
    encryptionMode: envDek ? 'env_key' : 'pin_wrapped',
    operators: [adminOp],
    personnel: [],
    auditLogs: [auditEntry],
  };

  await writeVault(nextVault);
  return { operator: sanitizeOperator(adminOp), dek };
}

export async function authenticateOperator(params: {
  username?: string;
  pin: string;
}): Promise<{ operator: OperatorProfile; dek: Buffer } | null> {
  const vault = await readVault();
  const envAdminPin = process.env['ADMIN_PIN']?.trim();

  // Optional ADMIN_PIN environment override
  if (envAdminPin && params.pin === envAdminPin) {
    const adminOp = vault.operators.find((o) => o.role === 'admin' && o.active);
    const envDek = getEnvDekIfConfigured();
    if (adminOp && envDek) {
      return { operator: sanitizeOperator(adminOp), dek: envDek };
    }
  }

  const candidates = params.username
    ? vault.operators.filter((o) => o.username === params.username?.trim().toLowerCase() && o.active)
    : vault.operators.filter((o) => o.active);

  for (const op of candidates) {
    if (verifyPin(params.pin, op.pinSalt, op.pinHash)) {
      const envDek = getEnvDekIfConfigured();
      const dek = envDek ?? unwrapDekWithPin(op.wrappedDek, params.pin, op.wrapSalt);
      return { operator: sanitizeOperator(op), dek };
    }
  }

  return null;
}

export async function createSubOperator(params: {
  actor: OperatorProfile;
  dek: Buffer;
  username: string;
  displayNameEn: string;
  displayNameBn: string;
  role: Role;
  pin: string;
}): Promise<OperatorProfile> {
  const vault = await readVault();
  const normalizedUser = params.username.trim().toLowerCase();
  if (vault.operators.some((o) => o.username === normalizedUser)) {
    throw new Error('An operator with that username already exists.');
  }

  const { salt, hash } = hashPin(params.pin);
  const { wrapSalt, wrappedDek } = wrapDekWithPin(params.dek, params.pin);

  const newOp: StoredOperator = {
    id: `op-${crypto.randomUUID().slice(0, 8)}`,
    username: normalizedUser,
    displayNameEn: params.displayNameEn.trim(),
    displayNameBn: params.displayNameBn.trim() || params.displayNameEn.trim(),
    role: params.role,
    active: true,
    createdAt: new Date().toISOString(),
    pinSalt: salt,
    pinHash: hash,
    wrapSalt,
    wrappedDek,
  };

  vault.operators.push(newOp);
  vault.auditLogs.unshift({
    id: `aud-${crypto.randomUUID().slice(0, 8)}`,
    timestamp: new Date().toISOString(),
    actorName: params.actor.displayNameEn,
    actorRole: params.actor.role,
    action: 'USER_MANAGE',
    summary: `Created ${params.role} account (${newOp.username}).`,
  });
  await writeVault(vault);
  return sanitizeOperator(newOp);
}
