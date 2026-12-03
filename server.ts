import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import multer from 'multer';

interface FirebaseAppletConfig {
  projectId: string;
}

interface AuthenticatedRequest extends Request {
  uid?: string;
}

interface StoredFileMeta {
  ownerId: string;
  originalName: string;
  mimeType: string;
  size: number;
  createdAt: string;
}

const PORT = Number(process.env.PORT || 3000);
const MAX_FILE_SIZE_BYTES = 20 * 1024 * 1024; // 20 MB (matches firestore.rules)
const MAX_USER_QUOTA_BYTES = 100 * 1024 * 1024; // 100 MB per user vault
const SAFE_ID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;

const STORAGE_ROOT = path.resolve(process.cwd(), '.vault-storage');
fs.mkdirSync(STORAGE_ROOT, { recursive: true });

const firebaseConfigPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
const firebaseConfig = JSON.parse(fs.readFileSync(firebaseConfigPath, 'utf-8')) as FirebaseAppletConfig;

const adminApp = getApps().length
  ? getApp()
  : initializeApp({ projectId: firebaseConfig.projectId });
const adminAuth = getAuth(adminApp);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: 1,
  },
});

function resolveUserDir(uid: string): string {
  if (!SAFE_ID_REGEX.test(uid)) {
    throw new Error('ID pengguna tidak valid.');
  }
  const userDir = path.resolve(STORAGE_ROOT, uid);
  if (!userDir.startsWith(STORAGE_ROOT + path.sep)) {
    throw new Error('Jalur direktori tidak valid.');
  }
  return userDir;
}

function resolveUserFilePaths(uid: string, storageKey: string): { binPath: string; metaPath: string } {
  if (!SAFE_ID_REGEX.test(storageKey)) {
    throw new Error('Kunci penyimpanan tidak valid.');
  }
  const userDir = resolveUserDir(uid);
  const binPath = path.resolve(userDir, `${storageKey}.bin`);
  const metaPath = path.resolve(userDir, `${storageKey}.meta.json`);
  if (!binPath.startsWith(userDir + path.sep) || !metaPath.startsWith(userDir + path.sep)) {
    throw new Error('Akses file ditolak.');
  }
  return { binPath, metaPath };
}

function getUserUsedBytes(userDir: string): number {
  if (!fs.existsSync(userDir)) return 0;
  let total = 0;
  for (const entry of fs.readdirSync(userDir)) {
    if (entry.endsWith('.bin')) {
      const stat = fs.statSync(path.join(userDir, entry));
      total += stat.size;
    }
  }
  return total;
}

interface DiskSummaryItem {
  storageKey: string;
  originalName: string;
  mimeType: string;
  size: number;
  createdAt: string;
}

function getUserDashboardSummary(userDir: string, uid: string) {
  let usedBytes = 0;
  let storedObjectCount = 0;
  const recentDiskFiles: DiskSummaryItem[] = [];

  if (fs.existsSync(userDir)) {
    for (const entry of fs.readdirSync(userDir)) {
      if (entry.endsWith('.meta.json')) {
        const storageKey = entry.slice(0, -'.meta.json'.length);
        if (!SAFE_ID_REGEX.test(storageKey)) continue;
        const metaPath = path.join(userDir, entry);
        const binPath = path.join(userDir, `${storageKey}.bin`);
        if (!fs.existsSync(binPath)) continue;
        try {
          const meta = JSON.parse(fs.readFileSync(metaPath, 'utf-8')) as StoredFileMeta;
          if (meta.ownerId !== uid) continue;
          const binStat = fs.statSync(binPath);
          usedBytes += binStat.size;
          storedObjectCount += 1;
          recentDiskFiles.push({
            storageKey,
            originalName: meta.originalName,
            mimeType: meta.mimeType,
            size: binStat.size,
            createdAt: meta.createdAt,
          });
        } catch {
          // Skip malformed metadata entry safely
        }
      }
    }
  }

  recentDiskFiles.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));

  const remainingBytes = Math.max(0, MAX_USER_QUOTA_BYTES - usedBytes);
  const usagePercentage = Math.min(
    100,
    Math.round((usedBytes / MAX_USER_QUOTA_BYTES) * 1000) / 10,
  );

  return {
    usedBytes,
    quotaBytes: MAX_USER_QUOTA_BYTES,
    remainingBytes,
    usagePercentage,
    storedObjectCount,
    recentDiskFiles: recentDiskFiles.slice(0, 5),
  };
}

function sanitizeHeaderFilename(name: string): string {
  return name.replace(/["\\\r\n]/g, '_').slice(0, 200) || 'file';
}

async function requireVerifiedUser(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Sesi tidak ditemukan. Silakan masuk terlebih dahulu.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Token autentikasi kosong.' });
    return;
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    if (!SAFE_ID_REGEX.test(decoded.uid)) {
      res.status(403).json({ error: 'Identitas pengguna tidak valid.' });
      return;
    }
    if (decoded.email_verified !== true) {
      res.status(403).json({
        error: 'Email Anda belum diverifikasi. Silakan verifikasi email terlebih dahulu.',
      });
      return;
    }
    req.uid = decoded.uid;
    next();
  } catch {
    res.status(401).json({ error: 'Sesi kedaluwarsa atau tidak valid. Silakan masuk ulang.' });
  }
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok' });
  });

  app.get('/api/dashboard/summary', requireVerifiedUser, (req: AuthenticatedRequest, res: Response) => {
    try {
      const uid = req.uid;
      if (!uid) {
        res.status(401).json({ error: 'Tidak terautentikasi.' });
        return;
      }
      const userDir = resolveUserDir(uid);
      const summary = getUserDashboardSummary(userDir, uid);
      res.setHeader('Cache-Control', 'private, no-store');
      res.json(summary);
    } catch {
      res.status(500).json({ error: 'Gagal memuat ringkasan dasbor.' });
    }
  });

  app.post(
    '/api/files/upload',
    requireVerifiedUser,
    (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      upload.single('file')(req, res, (err: unknown) => {
        if (err instanceof multer.MulterError) {
          if (err.code === 'LIMIT_FILE_SIZE') {
            res.status(413).json({ error: 'Ukuran file melebihi batas maksimal 20 MB.' });
            return;
          }
          res.status(400).json({ error: 'Gagal memproses unggahan file.' });
          return;
        }
        if (err) {
          res.status(400).json({ error: 'Permintaan unggahan tidak valid.' });
          return;
        }
        next();
      });
    },
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const uid = req.uid;
        if (!uid) {
          res.status(401).json({ error: 'Tidak terautentikasi.' });
          return;
        }

        const file = req.file;
        if (!file) {
          res.status(400).json({ error: 'Tidak ada file yang dipilih untuk diunggah.' });
          return;
        }

        const userDir = resolveUserDir(uid);
        await fs.promises.mkdir(userDir, { recursive: true });

        const currentUsage = getUserUsedBytes(userDir);
        if (currentUsage + file.size > MAX_USER_QUOTA_BYTES) {
          res.status(413).json({
            error: 'Kuota penyimpanan 100 MB untuk akun Anda telah penuh. Hapus beberapa file terlebih dahulu.',
          });
          return;
        }

        const storageKey = crypto.randomUUID();
        const { binPath, metaPath } = resolveUserFilePaths(uid, storageKey);
        const originalName = (file.originalname || 'dokumen').slice(0, 255);
        const mimeType = (file.mimetype || 'application/octet-stream').slice(0, 128);

        const meta: StoredFileMeta = {
          ownerId: uid,
          originalName,
          mimeType,
          size: file.size,
          createdAt: new Date().toISOString(),
        };

        await fs.promises.writeFile(binPath, file.buffer);
        await fs.promises.writeFile(metaPath, JSON.stringify(meta), 'utf-8');

        res.status(201).json({
          storageKey,
          originalName,
          mimeType,
          size: file.size,
        });
      } catch {
        res.status(500).json({ error: 'Terjadi kesalahan saat menyimpan file.' });
      }
    },
  );

  app.get('/api/files/:storageKey', requireVerifiedUser, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const uid = req.uid;
      const storageKey = String(req.params.storageKey || '');
      if (!uid || !SAFE_ID_REGEX.test(storageKey)) {
        res.status(400).json({ error: 'Parameter file tidak valid.' });
        return;
      }

      const { binPath, metaPath } = resolveUserFilePaths(uid, storageKey);
      if (!fs.existsSync(binPath) || !fs.existsSync(metaPath)) {
        res.status(404).json({ error: 'File tidak ditemukan.' });
        return;
      }

      const meta = JSON.parse(await fs.promises.readFile(metaPath, 'utf-8')) as StoredFileMeta;
      if (meta.ownerId !== uid) {
        res.status(403).json({ error: 'Anda tidak memiliki izin untuk mengakses file ini.' });
        return;
      }

      const safeFilename = sanitizeHeaderFilename(meta.originalName);
      const isActiveHtmlOrSvg =
        meta.mimeType === 'text/html' || meta.mimeType === 'image/svg+xml';

      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'private, no-store');
      res.setHeader(
        'Content-Type',
        isActiveHtmlOrSvg ? 'application/octet-stream' : meta.mimeType || 'application/octet-stream',
      );
      res.setHeader(
        'Content-Disposition',
        `${isActiveHtmlOrSvg ? 'attachment' : 'inline'}; filename="${safeFilename}"`,
      );

      res.sendFile(binPath);
    } catch {
      res.status(500).json({ error: 'Gagal memuat file.' });
    }
  });

  app.delete('/api/files/:storageKey', requireVerifiedUser, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const uid = req.uid;
      const storageKey = String(req.params.storageKey || '');
      if (!uid || !SAFE_ID_REGEX.test(storageKey)) {
        res.status(400).json({ error: 'Parameter file tidak valid.' });
        return;
      }

      const { binPath, metaPath } = resolveUserFilePaths(uid, storageKey);
      if (fs.existsSync(metaPath)) {
        const meta = JSON.parse(await fs.promises.readFile(metaPath, 'utf-8')) as StoredFileMeta;
        if (meta.ownerId !== uid) {
          res.status(403).json({ error: 'Anda tidak memiliki izin untuk menghapus file ini.' });
          return;
        }
        await fs.promises.unlink(metaPath);
      }
      if (fs.existsSync(binPath)) {
        await fs.promises.unlink(binPath);
      }

      res.json({ deleted: true });
    } catch {
      res.status(500).json({ error: 'Gagal menghapus file dari penyimpanan.' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ClientVault server berjalan di http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Gagal menjalankan server:', err);
  process.exit(1);
});
