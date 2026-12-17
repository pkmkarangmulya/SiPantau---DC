import express from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import nodemailer from 'nodemailer';
import { requireAuth, type AuthRequest } from './src/middleware/auth.ts';
import { getOrCreateUser, getCasesForUser, createCase } from './src/db/queries.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface SyncedAccountInfo {
  id: string;
  name: string;
  email: string;
}

interface ResetTokenRecord {
  accountId: string;
  email: string;
  expiresAt: number;
}

const registeredAccountsByEmail = new Map<string, SyncedAccountInfo>();
const resetTokenStore = new Map<string, ResetTokenRecord>();
const RESET_TOKEN_TTL_MS = 15 * 60 * 1000;

function hashResetToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

function purgeExpiredTokens() {
  const now = Date.now();
  for (const [key, rec] of resetTokenStore.entries()) {
    if (rec.expiresAt <= now) {
      resetTokenStore.delete(key);
    }
  }
}

function resolveSafeBaseUrl(req: express.Request): string {
  const envUrl = process.env.APP_URL?.trim();
  if (envUrl && envUrl !== 'MY_APP_URL') {
    try {
      const parsed = new URL(envUrl);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return parsed.origin;
      }
    } catch {
      // fall through to host validation
    }
  }
  const rawHost =
    (typeof req.headers['x-forwarded-host'] === 'string'
      ? req.headers['x-forwarded-host'].split(',')[0].trim()
      : req.headers.host) || 'localhost:3000';
  const safeHost = /^[a-zA-Z0-9.-]+(:\d+)?$/.test(rawHost)
    ? rawHost
    : 'localhost:3000';
  const rawProto =
    typeof req.headers['x-forwarded-proto'] === 'string'
      ? req.headers['x-forwarded-proto'].split(',')[0].trim()
      : req.protocol;
  const safeProto = rawProto === 'https' ? 'https' : 'http';
  return `${safeProto}://${safeHost}`;
}

function escapeHtmlText(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

interface ModuleNavMeta {
  id: string;
  title: string;
  breadcrumb: string;
  subtitle: string;
  allowedRoles: string[];
}

const MODULE_META: Record<string, ModuleNavMeta> = {
  dashboard: {
    id: 'dashboard',
    title: 'Ringkasan Program',
    breadcrumb: 'Program DBD / Ringkasan Program',
    subtitle:
      'Pemantauan kasus, indikator epidemiologi (IR & CFR), dan cakupan Penyelidikan Epidemiologi.',
    allowedRoles: ['dinkes', 'puskesmas', 'rumah_sakit'],
  },
  room_puskesmas: {
    id: 'room_puskesmas',
    title: 'Room Puskesmas',
    breadcrumb: 'Program DBD / Room Puskesmas',
    subtitle:
      'Pilih unit Puskesmas Kabupaten Garut untuk langsung masuk ke Halaman Puskesmas.',
    allowedRoles: ['dinkes'],
  },
  cases: {
    id: 'cases',
    title: 'Data Kasus & Input',
    breadcrumb: 'Program DBD / Data Kasus & Input',
    subtitle:
      'Pencatatan kasus klinis, hasil laboratorium (NS1/Trombosit), dan verifikasi laporan.',
    allowedRoles: ['dinkes', 'puskesmas', 'rumah_sakit'],
  },
  monitoring: {
    id: 'monitoring',
    title: 'Monitoring Kasus',
    breadcrumb: 'Program DBD / Monitoring Kasus',
    subtitle: '',
    allowedRoles: ['dinkes', 'puskesmas', 'rumah_sakit'],
  },
  recap: {
    id: 'recap',
    title: 'Rekapitulasi Wilayah',
    breadcrumb: 'Program DBD / Rekapitulasi Wilayah',
    subtitle:
      'Analisis beban kasus, Incidence Rate (IR per 100.000), CFR, dan cakupan PE per wilayah.',
    allowedRoles: ['dinkes', 'puskesmas', 'rumah_sakit'],
  },
  vector: {
    id: 'vector',
    title: 'PE & Kontrol Vektor',
    breadcrumb: 'Program DBD / PE & Kontrol Vektor',
    subtitle:
      'Pemantauan tindak lanjut 1x24 jam pasca laporan kasus, capaian ABJ, dan fogging fokus.',
    allowedRoles: ['dinkes', 'puskesmas', 'rumah_sakit'],
  },
  export: {
    id: 'export',
    title: 'Ekspor Laporan (Excel & PDF)',
    breadcrumb: 'Program DBD / Ekspor Laporan (Excel & PDF)',
    subtitle:
      'Penyusunan workbook Excel (.xlsx) serta pencetakan laporan PDF resmi lengkap dengan Titimangsa Kepala Puskesmas & Programer DBD.',
    allowedRoles: ['dinkes', 'puskesmas', 'rumah_sakit'],
  },
  puskesmas_list: {
    id: 'puskesmas_list',
    title: 'Daftar Nama Puskesmas',
    breadcrumb: 'Program DBD / Daftar Nama Puskesmas',
    subtitle:
      'Kelola daftar nama Puskesmas Kabupaten Garut lengkap dengan Kode Resmi Kemenkes RI.',
    allowedRoles: ['dinkes'],
  },
  cms_program: {
    id: 'cms_program',
    title: 'Program & Kegiatan',
    breadcrumb: 'Konten Publik / Program & Kegiatan',
    subtitle:
      'Kelola dokumentasi gambar dan informasi Program & Kegiatan pengendalian DBD.',
    allowedRoles: ['dinkes'],
  },
  cms_berita: {
    id: 'cms_berita',
    title: 'Berita & Informasi',
    breadcrumb: 'Konten Publik / Berita & Informasi',
    subtitle:
      'Kelola publikasi gambar dan berita kegiatan pengendalian DBD untuk halaman beranda.',
    allowedRoles: ['dinkes'],
  },
  master: {
    id: 'master',
    title: 'Master Wilayah & Akun',
    breadcrumb: 'Program DBD / Master Wilayah & Akun',
    subtitle:
      'Master wilayah Provinsi Jawa Barat (Kab/Kota hingga Desa/Kelurahan), proyeksi penduduk, dan manajemen akun petugas.',
    allowedRoles: ['dinkes', 'puskesmas', 'rumah_sakit'],
  },
  dinkes_profile: {
    id: 'dinkes_profile',
    title: 'Profil Dinkes',
    breadcrumb: 'Program DBD / Profil Dinkes',
    subtitle:
      'Kelola identitas instansi Dinas Kesehatan, profil petugas administrator, dan keamanan kata sandi.',
    allowedRoles: ['dinkes'],
  },
  settings_system: {
    id: 'settings_system',
    title: 'Settings System',
    breadcrumb: 'Program DBD / Settings System',
    subtitle: '',
    allowedRoles: ['dinkes'],
  },
};

const SETTINGS_SUB_META: Record<string, { id: string; title: string }> = {
  theme: { id: 'theme', title: 'Tema Warna' },
  typography: { id: 'typography', title: 'Typografi (e-Pus)' },
  home: { id: 'home', title: 'Halaman Beranda' },
  dinkes_page: { id: 'dinkes_page', title: 'Setting Halaman Dinkes' },
  puskesmas_page: { id: 'puskesmas_page', title: 'Setting Halaman Puskesmas' },
  rs_page: { id: 'rs_page', title: 'Setting Halaman RS' },
  login_form: { id: 'login_form', title: 'Form Login' },
  header: { id: 'header', title: 'Top Header Bar' },
};

const MASTER_SUB_META: Record<string, { id: string; title: string }> = {
  wilayah: { id: 'wilayah', title: 'Master Wilayah' },
  akun: { id: 'akun', title: 'Data Akun' },
  profil_dinkes: { id: 'profil_dinkes', title: 'Profil Dinkes' },
};

const PUBLIC_META: Record<string, { id: string; title: string; subtitle: string }> = {
  dasboard: {
    id: 'dasboard',
    title: 'Peta Sebaran Kasus DBD/Chikungunya di Kabupaten Garut',
    subtitle:
      'Visualisasi Target dan Capaian Program serta Peta Sebaran Kasus DBD/Chikungunya Kabupaten Garut dengan 67 Puskesmas.',
  },
  standar: {
    id: 'standar',
    title: 'Standar Indikator Program DBD Kemenkes',
    subtitle:
      'Acuan baku nasional Incidence Rate, Case Fatality Rate, Angka Bebas Jentik, dan respon PE 1x24 jam.',
  },
  program: {
    id: 'program',
    title: 'Program & Kegiatan Pengendalian DBD',
    subtitle: 'Galeri dokumentasi program dan kegiatan lapangan.',
  },
  berita: {
    id: 'berita',
    title: 'Berita & Informasi Program DBD',
    subtitle:
      'Informasi terkini, edukasi masyarakat, dan publikasi kegiatan Dinas Kesehatan & Puskesmas.',
  },
};

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'sipantau-dc', timestamp: new Date().toISOString() });
  });

  app.post('/api/db/sync-user', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const email = req.user!.email || '';
      const name = req.body?.name || req.user!.name || '';
      const role = req.body?.role || 'puskesmas';
      const user = await getOrCreateUser(uid, email, name, role);
      res.json({ ok: true, user });
    } catch (error: unknown) {
      console.error('Failed to sync user:', error);
      const message = error instanceof Error ? error.message : 'Failed to sync user';
      res.status(500).json({ ok: false, error: message });
    }
  });

  app.get('/api/db/cases', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const email = req.user!.email || '';
      await getOrCreateUser(uid, email);
      const casesList = await getCasesForUser(uid);
      res.json({ ok: true, cases: casesList });
    } catch (error: unknown) {
      console.error('Failed to fetch cases from DB:', error);
      const message = error instanceof Error ? error.message : 'Failed to fetch cases';
      res.status(500).json({ ok: false, error: message });
    }
  });

  app.post('/api/db/cases', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const email = req.user!.email || '';
      await getOrCreateUser(uid, email);
      const body = req.body;
      if (!body?.caseId || !body?.patientName) {
        res.status(400).json({ ok: false, error: 'caseId dan patientName wajib diisi.' });
        return;
      }
      const newCase = await createCase(uid, {
        caseId: body.caseId,
        patientName: body.patientName,
        nik: body.nik,
        age: body.age ? Number(body.age) : undefined,
        gender: body.gender,
        address: body.address,
        village: body.village,
        district: body.district,
        diagnosis: body.diagnosis,
        labResult: body.labResult,
        status: body.status,
      });
      res.json({ ok: true, case: newCase });
    } catch (error: unknown) {
      console.error('Failed to create case in DB:', error);
      const message = error instanceof Error ? error.message : 'Failed to create case';
      res.status(500).json({ ok: false, error: message });
    }
  });

  app.post('/api/auth/sync-accounts', (req, res) => {
    const rawList = req.body?.accounts;
    if (!Array.isArray(rawList)) {
      res.status(400).json({ ok: false, error: 'Payload akun tidak valid.' });
      return;
    }

    registeredAccountsByEmail.clear();
    for (const item of rawList) {
      if (
        item &&
        typeof item.id === 'string' &&
        typeof item.email === 'string' &&
        item.email.includes('@')
      ) {
        const normalizedEmail = item.email.trim().toLowerCase();
        registeredAccountsByEmail.set(normalizedEmail, {
          id: item.id,
          name: typeof item.name === 'string' ? item.name.trim() : 'Petugas',
          email: normalizedEmail,
        });
      }
    }

    res.json({ ok: true, count: registeredAccountsByEmail.size });
  });

  app.post('/api/auth/forgot-password', async (req, res) => {
    purgeExpiredTokens();
    const rawEmail = typeof req.body?.email === 'string' ? req.body.email.trim() : '';
    const normalizedEmail = rawEmail.toLowerCase();

    if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      res.status(400).json({
        ok: false,
        error: 'Masukkan alamat email yang valid.',
      });
      return;
    }

    const account = registeredAccountsByEmail.get(normalizedEmail);
    if (!account) {
      res.status(404).json({
        ok: false,
        error: 'Alamat email tidak ditemukan/belum terdaftar',
      });
      return;
    }

    const smtpHost = process.env.SMTP_HOST?.trim();
    const smtpUser = process.env.SMTP_USER?.trim();
    const smtpPass = process.env.SMTP_PASS?.trim();
    const smtpPort = Number(process.env.SMTP_PORT) || 587;
    const smtpSecure =
      process.env.SMTP_SECURE === 'true' || smtpPort === 465;
    const smtpFrom = process.env.SMTP_FROM?.trim() || smtpUser;

    if (!smtpHost || !smtpUser || !smtpPass) {
      res.status(503).json({
        ok: false,
        error:
          'Pengiriman email reset kata sandi memerlukan konfigurasi SMTP (SMTP_HOST, SMTP_USER, SMTP_PASS) pada server.',
      });
      return;
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = hashResetToken(rawToken);
    resetTokenStore.set(tokenHash, {
      accountId: account.id,
      email: account.email,
      expiresAt: Date.now() + RESET_TOKEN_TTL_MS,
    });

    const baseUrl = resolveSafeBaseUrl(req);
    const resetLink = `${baseUrl}/?resetToken=${encodeURIComponent(rawToken)}`;

    try {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpSecure,
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
      });

      const safeName = escapeHtmlText(account.name);
      const safeLink = escapeHtmlText(resetLink);

      await transporter.sendMail({
        from: smtpFrom,
        to: account.email,
        subject: 'Reset Kata Sandi - SIPANTAU-DC',
        text: `Halo ${account.name},\n\nKlik tautan berikut untuk melakukan reset kata sandi akun SIPANTAU-DC Anda (berlaku 15 menit):\n${resetLink}\n\nJika Anda tidak meminta reset kata sandi, abaikan email ini.`,
        html: `
          <div style="font-family: sans-serif; color: #0f172a; max-width: 520px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px;">
            <h2 style="margin: 0 0 12px; color: #022d1a;">Reset Kata Sandi SIPANTAU-DC</h2>
            <p style="margin: 0 0 16px; font-size: 14px; line-height: 1.6;">Halo <strong>${safeName}</strong>,</p>
            <p style="margin: 0 0 20px; font-size: 14px; line-height: 1.6;">Gunakan tombol di bawah ini untuk mengatur ulang kata sandi akun Anda. Tautan ini berlaku selama 15 menit.</p>
            <p style="margin: 0 0 20px;">
              <a href="${safeLink}" style="display: inline-block; padding: 12px 20px; background-color: #007d43; color: #ffffff; text-decoration: none; font-weight: 600; border-radius: 8px; font-size: 14px;">Reset Kata Sandi</a>
            </p>
            <p style="margin: 0; font-size: 12px; color: #64748b; word-break: break-all;">Atau buka tautan: ${safeLink}</p>
          </div>
        `,
      });

      res.json({
        ok: true,
        message: `Tautan reset kata sandi telah dikirim ke ${account.email}.`,
      });
    } catch {
      resetTokenStore.delete(tokenHash);
      res.status(502).json({
        ok: false,
        error: 'Gagal mengirim email reset kata sandi melalui server SMTP.',
      });
    }
  });

  app.get('/api/auth/verify-reset-token', (req, res) => {
    purgeExpiredTokens();
    const rawToken = typeof req.query.token === 'string' ? req.query.token.trim() : '';
    if (!/^[a-f0-9]{64}$/i.test(rawToken)) {
      res.status(400).json({
        ok: false,
        error: 'Tautan reset kata sandi tidak valid.',
      });
      return;
    }

    const record = resetTokenStore.get(hashResetToken(rawToken));
    if (!record || record.expiresAt <= Date.now()) {
      res.status(400).json({
        ok: false,
        error: 'Tautan reset kata sandi tidak valid atau sudah kedaluwarsa.',
      });
      return;
    }

    res.json({
      ok: true,
      email: record.email,
    });
  });

  app.post('/api/auth/reset-password', (req, res) => {
    purgeExpiredTokens();
    const rawToken = typeof req.body?.token === 'string' ? req.body.token.trim() : '';
    const newPassword =
      typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

    if (!/^[a-f0-9]{64}$/i.test(rawToken)) {
      res.status(400).json({
        ok: false,
        error: 'Token reset kata sandi tidak valid.',
      });
      return;
    }
    if (newPassword.length < 6) {
      res.status(400).json({
        ok: false,
        error: 'Kata sandi baru minimal 6 karakter.',
      });
      return;
    }

    const tokenHash = hashResetToken(rawToken);
    const record = resetTokenStore.get(tokenHash);
    if (!record || record.expiresAt <= Date.now()) {
      resetTokenStore.delete(tokenHash);
      res.status(400).json({
        ok: false,
        error: 'Tautan reset kata sandi tidak valid atau sudah kedaluwarsa.',
      });
      return;
    }

    resetTokenStore.delete(tokenHash);
    res.json({
      ok: true,
      accountId: record.accountId,
      email: record.email,
      message: 'Kata sandi berhasil diperbarui.',
    });
  });

  app.get('/api/nav/modules/:moduleId', (req, res) => {
    const moduleId = req.params.moduleId;
    const role = typeof req.query.role === 'string' ? req.query.role : 'puskesmas';
    const rawSub = typeof req.query.sub === 'string' ? req.query.sub : '';
    const meta = MODULE_META[moduleId];

    if (!meta) {
      res.status(404).json({ ok: false, error: 'Modul tidak ditemukan.' });
      return;
    }

    if (!meta.allowedRoles.includes(role)) {
      res.status(403).json({ ok: false, error: 'Role tidak memiliki akses ke modul ini.' });
      return;
    }

    const customTitle =
      moduleId === 'master' && role === 'puskesmas'
        ? 'Profil Unit, Akun & Sandi'
        : moduleId === 'master' && role === 'rumah_sakit'
          ? 'Profil RS, Akun & Sandi'
          : meta.title;

    const subMeta =
      moduleId === 'settings_system' && rawSub
        ? SETTINGS_SUB_META[rawSub]
        : moduleId === 'master' && role === 'dinkes' && rawSub
          ? MASTER_SUB_META[rawSub]
          : undefined;

    res.json({
      ok: true,
      module: {
        ...meta,
        title: customTitle,
        subMenu: subMeta?.id,
        subTitle: subMeta?.title,
        breadcrumb:
          subMeta
            ? `Program DBD / ${customTitle} / ${subMeta.title}`
            : moduleId.startsWith('cms_')
              ? meta.breadcrumb
              : `Program DBD / ${customTitle}`,
      },
      fetchedAt: new Date().toISOString(),
      transport: 'ajax-json',
    });
  });

  app.get('/api/public/sections/:sectionId', (req, res) => {
    const sectionId = req.params.sectionId;
    const meta = PUBLIC_META[sectionId];
    if (!meta) {
      res.status(404).json({ ok: false, error: 'Halaman publik tidak ditemukan.' });
      return;
    }
    res.json({
      ok: true,
      section: meta,
      fetchedAt: new Date().toISOString(),
      transport: 'ajax-json',
    });
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`SIPANTAU-DC server running on http://0.0.0.0:${port}`);
  });
}

startServer();
