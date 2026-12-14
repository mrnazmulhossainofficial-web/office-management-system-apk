import express, { type NextFunction, type Request, type Response } from 'express';
import crypto from 'node:crypto';
import type http from 'node:http';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import dotenv from 'dotenv';
import type { AuditLogEntry, OperatorProfile, PersonnelRecord, Role } from './src/types/hris.ts';
import {
  authenticateOperator,
  createSubOperator,
  decryptPersonnelRecord,
  encryptPersonnelRecord,
  getEnvDekIfConfigured,
  initializeFirstAdmin,
  readVault,
  sanitizeOperator,
  writeVault,
} from './src/server/vault.ts';

dotenv.config();

interface ActiveSession {
  token: string;
  operator: OperatorProfile;
  dek: Buffer;
  expiresAt: number;
}

interface AuthedRequest extends Request {
  session?: ActiveSession;
}

const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const sessions = new Map<string, ActiveSession>();

function createSession(operator: OperatorProfile, dek: Buffer): ActiveSession {
  const token = crypto.randomBytes(32).toString('hex');
  const session: ActiveSession = {
    token,
    operator,
    dek,
    expiresAt: Date.now() + SESSION_TTL_MS,
  };
  sessions.set(token, session);
  return session;
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  const session = sessions.get(token);
  if (!session || session.expiresAt < Date.now()) {
    if (session) sessions.delete(token);
    res.status(401).json({ error: 'Session expired or locked. Please unlock with PIN.' });
    return;
  }
  session.expiresAt = Date.now() + SESSION_TTL_MS;
  req.session = session;
  next();
}

function requireRole(allowed: Role[]) {
  return (req: AuthedRequest, res: Response, next: NextFunction): void => {
    if (!req.session || !allowed.includes(req.session.operator.role)) {
      res.status(403).json({ error: 'Insufficient permissions for this action.' });
      return;
    }
    next();
  };
}

function isSafePhotoUrl(url: string): boolean {
  if (!url) return true;
  if (url.startsWith('/src/assets/')) return true;
  if (/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(url)) {
    return url.length <= 2_500_000;
  }
  return false;
}

function validatePersonnelPayload(body: unknown): { valid: boolean; error?: string; record?: PersonnelRecord } {
  if (!body || typeof body !== 'object') {
    return { valid: false, error: 'Invalid JSON payload' };
  }
  const p = body as Partial<PersonnelRecord>;
  if (!p.regNo || typeof p.regNo !== 'string' || p.regNo.trim().length < 2) {
    return { valid: false, error: 'Regimental / Employee No is required.' };
  }
  if (!p.fullNameEn || typeof p.fullNameEn !== 'string' || p.fullNameEn.trim().length < 2) {
    return { valid: false, error: 'Full Name (English) is required.' };
  }
  if (!isSafePhotoUrl(p.photoUrl ?? '')) {
    return { valid: false, error: 'Invalid photo format. Use PNG/JPG/WebP image.' };
  }

  const now = new Date().toISOString();
  const normalized: PersonnelRecord = {
    id: typeof p.id === 'string' && p.id.trim() ? p.id.trim() : `pers-${crypto.randomUUID().slice(0, 8)}`,
    status: p.status === 'draft' || p.status === 'pending_review' ? p.status : 'active',
    createdAt: typeof p.createdAt === 'string' && p.createdAt ? p.createdAt : now,
    updatedAt: now,
    regNo: p.regNo.trim(),
    rankEn: String(p.rankEn ?? '').trim(),
    rankBn: String(p.rankBn ?? '').trim(),
    fullNameEn: p.fullNameEn.trim(),
    fullNameBn: String(p.fullNameBn ?? '').trim(),
    photoUrl: String(p.photoUrl ?? ''),
    currentUnitEn: String(p.currentUnitEn ?? '').trim(),
    currentUnitBn: String(p.currentUnitBn ?? '').trim(),
    dob: String(p.dob ?? '').trim(),
    enrollmentDate: String(p.enrollmentDate ?? '').trim(),
    currentRankDate: String(p.currentRankDate ?? '').trim(),
    bloodGroup: String(p.bloodGroup ?? '').trim(),
    nidNo: String(p.nidNo ?? '').trim(),
    passportNo: String(p.passportNo ?? '').trim(),
    passportIssueDate: String(p.passportIssueDate ?? '').trim(),
    passportExpiryDate: String(p.passportExpiryDate ?? '').trim(),
    cellPhone: String(p.cellPhone ?? '').trim(),
    whatsappNo: String(p.whatsappNo ?? '').trim(),
    facebookId: String(p.facebookId ?? '').trim(),
    email: String(p.email ?? '').trim(),
    presentAddressEn: String(p.presentAddressEn ?? '').trim(),
    presentAddressBn: String(p.presentAddressBn ?? '').trim(),
    permVillageEn: String(p.permVillageEn ?? '').trim(),
    permVillageBn: String(p.permVillageBn ?? '').trim(),
    permPostOfficeEn: String(p.permPostOfficeEn ?? '').trim(),
    permPostOfficeBn: String(p.permPostOfficeBn ?? '').trim(),
    permThanaEn: String(p.permThanaEn ?? '').trim(),
    permThanaBn: String(p.permThanaBn ?? '').trim(),
    permDistrictEn: String(p.permDistrictEn ?? '').trim(),
    permDistrictBn: String(p.permDistrictBn ?? '').trim(),
    civilEducation: Array.isArray(p.civilEducation) ? p.civilEducation : [],
    otherQualEn: String(p.otherQualEn ?? '').trim(),
    otherQualBn: String(p.otherQualBn ?? '').trim(),
    skillsEn: String(p.skillsEn ?? '').trim(),
    skillsBn: String(p.skillsBn ?? '').trim(),
    professionalCourses: Array.isArray(p.professionalCourses) ? p.professionalCourses : [],
    hobbyEn: String(p.hobbyEn ?? '').trim(),
    hobbyBn: String(p.hobbyBn ?? '').trim(),
    servicePostings: Array.isArray(p.servicePostings) ? p.servicePostings : [],
    medalsEn: String(p.medalsEn ?? '').trim(),
    medalsBn: String(p.medalsBn ?? '').trim(),
    aprHistory: Array.isArray(p.aprHistory) ? p.aprHistory : [],
    punishmentsEn: String(p.punishmentsEn ?? 'Nil').trim() || 'Nil',
    punishmentsBn: String(p.punishmentsBn ?? 'নাই').trim() || 'নাই',
    nearestRelNameEn: String(p.nearestRelNameEn ?? '').trim(),
    nearestRelNameBn: String(p.nearestRelNameBn ?? '').trim(),
    nearestRelUnitEn: String(p.nearestRelUnitEn ?? '').trim(),
    nearestRelUnitBn: String(p.nearestRelUnitBn ?? '').trim(),
    nearestRelMobile: String(p.nearestRelMobile ?? '').trim(),
    fatherNameEn: String(p.fatherNameEn ?? '').trim(),
    fatherNameBn: String(p.fatherNameBn ?? '').trim(),
    fatherDeceased: Boolean(p.fatherDeceased),
    fatherCell: String(p.fatherCell ?? '').trim(),
    motherNameEn: String(p.motherNameEn ?? '').trim(),
    motherNameBn: String(p.motherNameBn ?? '').trim(),
    motherDeceased: Boolean(p.motherDeceased),
    motherCell: String(p.motherCell ?? '').trim(),
    spouseNameEn: String(p.spouseNameEn ?? '').trim(),
    spouseNameBn: String(p.spouseNameBn ?? '').trim(),
    spouseCell: String(p.spouseCell ?? '').trim(),
    children: Array.isArray(p.children) ? p.children : [],
    emergencyNameEn: String(p.emergencyNameEn ?? '').trim(),
    emergencyNameBn: String(p.emergencyNameBn ?? '').trim(),
    emergencyRelationEn: String(p.emergencyRelationEn ?? '').trim(),
    emergencyRelationBn: String(p.emergencyRelationBn ?? '').trim(),
    emergencyMobile: String(p.emergencyMobile ?? '').trim(),
  };

  return { valid: true, record: normalized };
}

export interface StartServerOptions {
  port?: number;
  host?: string;
  distDir?: string;
}

export async function startServer(
  options: StartServerOptions = {},
): Promise<{ server: http.Server; port: number }> {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  // Auth & Vault Status
  app.get('/api/auth/status', async (_req: Request, res: Response) => {
    try {
      const vault = await readVault();
      res.json({
        needsSetup: !vault.initialized || vault.operators.length === 0,
        envPinConfigured: Boolean(process.env['ADMIN_PIN']?.trim()),
        encryptionMode: getEnvDekIfConfigured() ? 'env_key' : vault.encryptionMode,
        operators: vault.operators.filter((o) => o.active).map(sanitizeOperator),
      });
    } catch (error) {
      console.error('Status check failed:', error);
      res.status(500).json({ error: 'Unable to read vault status' });
    }
  });

  // First-Run Admin PIN Claim
  app.post('/api/auth/setup', async (req: Request, res: Response) => {
    try {
      const { username, displayNameEn, displayNameBn, pin } = req.body ?? {};
      if (typeof pin !== 'string' || !/^\d{4,8}$/.test(pin.trim())) {
        res.status(400).json({ error: 'Admin PIN must be 4 to 8 digits.' });
        return;
      }
      if (typeof displayNameEn !== 'string' || displayNameEn.trim().length < 2) {
        res.status(400).json({ error: 'Operator name is required.' });
        return;
      }

      const { operator, dek } = await initializeFirstAdmin({
        username: typeof username === 'string' && username.trim() ? username : 'admin',
        displayNameEn,
        displayNameBn: typeof displayNameBn === 'string' ? displayNameBn : '',
        pin: pin.trim(),
      });

      const session = createSession(operator, dek);
      res.status(201).json({ token: session.token, operator });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Setup failed';
      res.status(400).json({ error: message });
    }
  });

  // PIN Unlock
  app.post('/api/auth/login', async (req: Request, res: Response) => {
    try {
      const { username, pin } = req.body ?? {};
      if (typeof pin !== 'string' || !pin.trim()) {
        res.status(400).json({ error: 'PIN is required.' });
        return;
      }

      const auth = await authenticateOperator({
        username: typeof username === 'string' ? username : undefined,
        pin: pin.trim(),
      });

      if (!auth) {
        res.status(401).json({ error: 'Invalid operator PIN.' });
        return;
      }

      const vault = await readVault();
      vault.auditLogs.unshift({
        id: `aud-${crypto.randomUUID().slice(0, 8)}`,
        timestamp: new Date().toISOString(),
        actorName: auth.operator.displayNameEn,
        actorRole: auth.operator.role,
        action: 'LOGIN',
        summary: `Unlocked terminal as ${auth.operator.role}.`,
      });
      if (vault.auditLogs.length > 250) vault.auditLogs = vault.auditLogs.slice(0, 250);
      await writeVault(vault);

      const session = createSession(auth.operator, auth.dek);
      res.json({ token: session.token, operator: auth.operator });
    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json({ error: 'Authentication failed' });
    }
  });

  // Lock Terminal
  app.post('/api/auth/logout', requireAuth, (req: AuthedRequest, res: Response) => {
    if (req.session) {
      sessions.delete(req.session.token);
    }
    res.json({ ok: true });
  });

  // Session Verify
  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res: Response) => {
    res.json({ operator: req.session!.operator });
  });

  // List Decrypted Personnel
  app.get('/api/personnel', requireAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const vault = await readVault();
      const dek = req.session!.dek;
      const records = vault.personnel.map((p) => decryptPersonnelRecord(p, dek));
      res.json({ personnel: records });
    } catch (error) {
      console.error('Failed to read personnel:', error);
      res.status(500).json({ error: 'Failed to decrypt personnel records.' });
    }
  });

  // Create Personnel (Admin & Operator)
  app.post(
    '/api/personnel',
    requireAuth,
    requireRole(['admin', 'operator']),
    async (req: AuthedRequest, res: Response) => {
      try {
        const validation = validatePersonnelPayload(req.body);
        if (!validation.valid || !validation.record) {
          res.status(400).json({ error: validation.error });
          return;
        }

        const vault = await readVault();
        const dek = req.session!.dek;
        const encrypted = encryptPersonnelRecord(validation.record, dek);

        vault.personnel.unshift(encrypted);
        vault.auditLogs.unshift({
          id: `aud-${crypto.randomUUID().slice(0, 8)}`,
          timestamp: new Date().toISOString(),
          actorName: req.session!.operator.displayNameEn,
          actorRole: req.session!.operator.role,
          action: 'CREATE_RECORD',
          targetRegNo: validation.record.regNo,
          summary: `Created 30-point dossier for ${validation.record.rankEn} ${validation.record.fullNameEn}.`,
        });
        await writeVault(vault);

        res.status(201).json({ personnel: validation.record });
      } catch (error) {
        console.error('Create personnel failed:', error);
        res.status(500).json({ error: 'Failed to save personnel record.' });
      }
    },
  );

  // Update Personnel (Admin & Operator)
  app.put(
    '/api/personnel/:id',
    requireAuth,
    requireRole(['admin', 'operator']),
    async (req: AuthedRequest, res: Response) => {
      try {
        const { id } = req.params;
        const validation = validatePersonnelPayload({ ...(req.body ?? {}), id });
        if (!validation.valid || !validation.record) {
          res.status(400).json({ error: validation.error });
          return;
        }

        const vault = await readVault();
        const idx = vault.personnel.findIndex((p) => p.id === id);
        if (idx === -1) {
          res.status(404).json({ error: 'Personnel record not found.' });
          return;
        }

        const dek = req.session!.dek;
        validation.record.createdAt = vault.personnel[idx].createdAt;
        const encrypted = encryptPersonnelRecord(validation.record, dek);
        vault.personnel[idx] = encrypted;

        vault.auditLogs.unshift({
          id: `aud-${crypto.randomUUID().slice(0, 8)}`,
          timestamp: new Date().toISOString(),
          actorName: req.session!.operator.displayNameEn,
          actorRole: req.session!.operator.role,
          action: 'UPDATE_RECORD',
          targetRegNo: validation.record.regNo,
          summary: `Updated biodata for ${validation.record.regNo} (${validation.record.fullNameEn}).`,
        });
        await writeVault(vault);

        res.json({ personnel: validation.record });
      } catch (error) {
        console.error('Update personnel failed:', error);
        res.status(500).json({ error: 'Failed to update personnel record.' });
      }
    },
  );

  // Quick Record New Posting (Admin & Operator)
  app.post(
    '/api/personnel/:id/postings',
    requireAuth,
    requireRole(['admin', 'operator']),
    async (req: AuthedRequest, res: Response) => {
      try {
        const { id } = req.params;
        const { unitNameEn, unitNameBn, fromDate, isAttachment, remarksEn, remarksBn } = req.body ?? {};
        if (!unitNameEn || !fromDate) {
          res.status(400).json({ error: 'Unit name and effective date are required.' });
          return;
        }

        const vault = await readVault();
        const idx = vault.personnel.findIndex((p) => p.id === id);
        if (idx === -1) {
          res.status(404).json({ error: 'Personnel record not found.' });
          return;
        }

        const dek = req.session!.dek;
        const record = decryptPersonnelRecord(vault.personnel[idx], dek);

        // Close previous current posting
        const prevDateObj = new Date(`${fromDate}T00:00:00`);
        prevDateObj.setDate(prevDateObj.getDate() - 1);
        const closeDate = Number.isNaN(prevDateObj.getTime())
          ? fromDate
          : prevDateObj.toISOString().slice(0, 10);

        record.servicePostings = record.servicePostings.map((sp) =>
          sp.isCurrent ? { ...sp, isCurrent: false, toDate: sp.toDate || closeDate } : sp,
        );

        record.servicePostings.push({
          id: `post-${crypto.randomUUID().slice(0, 8)}`,
          unitNameEn: String(unitNameEn).trim(),
          unitNameBn: String(unitNameBn || unitNameEn).trim(),
          fromDate: String(fromDate).trim(),
          toDate: '',
          isCurrent: true,
          isAttachment: Boolean(isAttachment),
          remarksEn: String(remarksEn ?? '').trim(),
          remarksBn: String(remarksBn ?? '').trim(),
        });

        record.currentUnitEn = String(unitNameEn).trim();
        record.currentUnitBn = String(unitNameBn || unitNameEn).trim();
        record.updatedAt = new Date().toISOString();

        vault.personnel[idx] = encryptPersonnelRecord(record, dek);
        vault.auditLogs.unshift({
          id: `aud-${crypto.randomUUID().slice(0, 8)}`,
          timestamp: new Date().toISOString(),
          actorName: req.session!.operator.displayNameEn,
          actorRole: req.session!.operator.role,
          action: 'RECORD_POSTING',
          targetRegNo: record.regNo,
          summary: `Recorded ${isAttachment ? 'attachment' : 'transfer'} to ${record.currentUnitEn}.`,
        });
        await writeVault(vault);

        res.json({ personnel: record });
      } catch (error) {
        console.error('Posting failed:', error);
        res.status(500).json({ error: 'Failed to record posting.' });
      }
    },
  );

  // Delete Personnel (Admin only)
  app.delete(
    '/api/personnel/:id',
    requireAuth,
    requireRole(['admin']),
    async (req: AuthedRequest, res: Response) => {
      try {
        const { id } = req.params;
        const vault = await readVault();
        const idx = vault.personnel.findIndex((p) => p.id === id);
        if (idx === -1) {
          res.status(404).json({ error: 'Record not found.' });
          return;
        }

        const removed = decryptPersonnelRecord(vault.personnel[idx], req.session!.dek);
        vault.personnel.splice(idx, 1);
        vault.auditLogs.unshift({
          id: `aud-${crypto.randomUUID().slice(0, 8)}`,
          timestamp: new Date().toISOString(),
          actorName: req.session!.operator.displayNameEn,
          actorRole: req.session!.operator.role,
          action: 'DELETE_RECORD',
          targetRegNo: removed.regNo,
          summary: `Deleted dossier for ${removed.regNo} (${removed.fullNameEn}).`,
        });
        await writeVault(vault);

        res.json({ ok: true });
      } catch (error) {
        console.error('Delete failed:', error);
        res.status(500).json({ error: 'Failed to delete record.' });
      }
    },
  );

  // Export Full Backup JSON to Computer Drive
  app.get(
    '/api/backup/export',
    requireAuth,
    requireRole(['admin', 'operator']),
    async (req: AuthedRequest, res: Response) => {
      try {
        const vault = await readVault();
        const dek = req.session!.dek;
        const records = vault.personnel.map((p) => decryptPersonnelRecord(p, dek));

        vault.auditLogs.unshift({
          id: `aud-${crypto.randomUUID().slice(0, 8)}`,
          timestamp: new Date().toISOString(),
          actorName: req.session!.operator.displayNameEn,
          actorRole: req.session!.operator.role,
          action: 'EXPORT_BACKUP',
          summary: `Exported ${records.length} personnel dossiers to Computer Drive JSON backup.`,
        });
        await writeVault(vault);

        res.json({
          format: 'hris-30point-backup-v1',
          exportedAt: new Date().toISOString(),
          exportedBy: req.session!.operator.displayNameEn,
          recordCount: records.length,
          personnel: records,
        });
      } catch (error) {
        console.error('Export failed:', error);
        res.status(500).json({ error: 'Failed to export backup.' });
      }
    },
  );

  // Import Backup JSON from Computer Drive (Admin only)
  app.post(
    '/api/backup/import',
    requireAuth,
    requireRole(['admin']),
    async (req: AuthedRequest, res: Response) => {
      try {
        const { personnel, mode } = req.body ?? {};
        if (!Array.isArray(personnel)) {
          res.status(400).json({ error: 'Invalid backup file: personnel array missing.' });
          return;
        }

        const validated: PersonnelRecord[] = [];
        for (const item of personnel) {
          const check = validatePersonnelPayload(item);
          if (!check.valid || !check.record) {
            res.status(400).json({ error: `Invalid record in backup: ${check.error}` });
            return;
          }
          validated.push(check.record);
        }

        const vault = await readVault();
        const dek = req.session!.dek;
        const encryptedList = validated.map((r) => encryptPersonnelRecord(r, dek));

        if (mode === 'replace') {
          vault.personnel = encryptedList;
        } else {
          // Merge by id or regNo
          const existingMap = new Map(vault.personnel.map((p) => [p.regNo, p]));
          for (const enc of encryptedList) {
            existingMap.set(enc.regNo, enc);
          }
          vault.personnel = Array.from(existingMap.values());
        }

        vault.auditLogs.unshift({
          id: `aud-${crypto.randomUUID().slice(0, 8)}`,
          timestamp: new Date().toISOString(),
          actorName: req.session!.operator.displayNameEn,
          actorRole: req.session!.operator.role,
          action: 'IMPORT_BACKUP',
          summary: `Imported ${validated.length} dossiers (${mode === 'replace' ? 'replace' : 'merge'}) from Computer Drive.`,
        });
        await writeVault(vault);

        res.json({ ok: true, count: vault.personnel.length });
      } catch (error) {
        console.error('Import failed:', error);
        res.status(500).json({ error: 'Failed to restore backup.' });
      }
    },
  );

  // Operators Management (Admin only)
  app.get(
    '/api/operators',
    requireAuth,
    requireRole(['admin']),
    async (_req: AuthedRequest, res: Response) => {
      const vault = await readVault();
      res.json({ operators: vault.operators.map(sanitizeOperator) });
    },
  );

  app.post(
    '/api/operators',
    requireAuth,
    requireRole(['admin']),
    async (req: AuthedRequest, res: Response) => {
      try {
        const { username, displayNameEn, displayNameBn, role, pin } = req.body ?? {};
        if (typeof username !== 'string' || username.trim().length < 2) {
          res.status(400).json({ error: 'Username is required.' });
          return;
        }
        if (typeof displayNameEn !== 'string' || displayNameEn.trim().length < 2) {
          res.status(400).json({ error: 'Display name is required.' });
          return;
        }
        if (!['admin', 'operator', 'viewer'].includes(role)) {
          res.status(400).json({ error: 'Invalid role.' });
          return;
        }
        if (typeof pin !== 'string' || !/^\d{4,8}$/.test(pin.trim())) {
          res.status(400).json({ error: 'PIN must be 4 to 8 digits.' });
          return;
        }

        const op = await createSubOperator({
          actor: req.session!.operator,
          dek: req.session!.dek,
          username,
          displayNameEn,
          displayNameBn: typeof displayNameBn === 'string' ? displayNameBn : '',
          role: role as Role,
          pin: pin.trim(),
        });
        res.status(201).json({ operator: op });
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Failed to create operator';
        res.status(400).json({ error: msg });
      }
    },
  );

  app.patch(
    '/api/operators/:id/toggle',
    requireAuth,
    requireRole(['admin']),
    async (req: AuthedRequest, res: Response) => {
      const vault = await readVault();
      const target = vault.operators.find((o) => o.id === req.params.id);
      if (!target) {
        res.status(404).json({ error: 'Operator not found.' });
        return;
      }
      if (target.id === req.session!.operator.id) {
        res.status(400).json({ error: 'Cannot disable your own active admin account.' });
        return;
      }
      target.active = !target.active;
      vault.auditLogs.unshift({
        id: `aud-${crypto.randomUUID().slice(0, 8)}`,
        timestamp: new Date().toISOString(),
        actorName: req.session!.operator.displayNameEn,
        actorRole: req.session!.operator.role,
        action: 'USER_MANAGE',
        summary: `${target.active ? 'Enabled' : 'Disabled'} operator ${target.username}.`,
      });
      await writeVault(vault);
      res.json({ operator: sanitizeOperator(target) });
    },
  );

  // Audit Logs (Admin only)
  app.get(
    '/api/audit-logs',
    requireAuth,
    requireRole(['admin']),
    async (_req: AuthedRequest, res: Response) => {
      const vault = await readVault();
      res.json({ logs: vault.auditLogs as AuditLogEntry[] });
    },
  );

  // Vite / Static Middleware
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = options.distDir ?? path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const host = options.host ?? '0.0.0.0';
  const requestedPort = options.port ?? 3000;

  return await new Promise((resolve, reject) => {
    const server = app.listen(requestedPort, host, () => {
      const address = server.address() as AddressInfo | null;
      const actualPort = address?.port ?? requestedPort;
      console.log(`Personnel Biodata HRIS server listening on http://${host}:${actualPort}`);
      resolve({ server, port: actualPort });
    });
    server.on('error', reject);
  });
}

const isElectronRuntime = Boolean((process.versions as Record<string, string | undefined>)['electron']);
if (!isElectronRuntime && process.env['HRIS_EMBEDDED'] !== 'true') {
  startServer();
}
