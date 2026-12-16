import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  getFirestore,
  serverTimestamp,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import {
  DbdCase,
  KabupatenKota,
  Kecamatan,
  Kelurahan,
  MediaContentItem,
  Puskesmas,
  SystemSettings,
  TindakLanjutType,
  UserAccount,
} from './types/dbd';

export const BOOTSTRAPPED_ADMIN_EMAIL = 'rizkinurul71@gmail.com';

const REQUIRED_VITE_FIREBASE_KEYS = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_APP_ID',
  'VITE_FIREBASE_DATABASE_ID',
] as const;

const envVal = (key: string): string | undefined => {
  const raw = (import.meta.env?.[key] as string | undefined) ?? '';
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : undefined;
};

const missingEnvVars = REQUIRED_VITE_FIREBASE_KEYS.filter(
  (key) => !envVal(key)
);

export const resolvedFirebaseConfig = {
  projectId: envVal('VITE_FIREBASE_PROJECT_ID') || firebaseConfig.projectId,
  appId: envVal('VITE_FIREBASE_APP_ID') || firebaseConfig.appId,
  apiKey: envVal('VITE_FIREBASE_API_KEY') || firebaseConfig.apiKey,
  authDomain: envVal('VITE_FIREBASE_AUTH_DOMAIN') || firebaseConfig.authDomain,
  firestoreDatabaseId:
    envVal('VITE_FIREBASE_DATABASE_ID') || firebaseConfig.firestoreDatabaseId,
  storageBucket:
    envVal('VITE_FIREBASE_STORAGE_BUCKET') || firebaseConfig.storageBucket,
  messagingSenderId:
    envVal('VITE_FIREBASE_MESSAGING_SENDER_ID') ||
    firebaseConfig.messagingSenderId,
  measurementId:
    envVal('VITE_FIREBASE_MEASUREMENT_ID') || firebaseConfig.measurementId,
  oAuthClientId:
    envVal('VITE_FIREBASE_OAUTH_CLIENT_ID') || firebaseConfig.oAuthClientId,
};

export const firebaseConfigDiagnostics = {
  source:
    missingEnvVars.length === 0
      ? ('env' as const)
      : ('firebase-applet-config.json (fallback)' as const),
  usingFallbackJson: missingEnvVars.length > 0,
  missingEnvVars: [...missingEnvVars],
  isValid: Boolean(
    resolvedFirebaseConfig.apiKey &&
      resolvedFirebaseConfig.authDomain &&
      resolvedFirebaseConfig.projectId &&
      resolvedFirebaseConfig.appId &&
      resolvedFirebaseConfig.firestoreDatabaseId
  ),
  projectId: resolvedFirebaseConfig.projectId,
  firestoreDatabaseId: resolvedFirebaseConfig.firestoreDatabaseId,
  authDomain: resolvedFirebaseConfig.authDomain,
};

if (!firebaseConfigDiagnostics.isValid) {
  console.error(
    '[Firebase Config Error] Konfigurasi Firebase belum lengkap. Pastikan variabel environment VITE_FIREBASE_* atau firebase-applet-config.json terisi:',
    firebaseConfigDiagnostics
  );
} else if (missingEnvVars.length > 0 && import.meta.env.PROD) {
  console.warn(
    `[Firebase Config Notice] Variabel environment Netlify (${missingEnvVars.join(', ')}) belum terisi di build publik; menggunakan fallback firebase-applet-config.json (projectId: ${resolvedFirebaseConfig.projectId}).`
  );
}

export const app = initializeApp(resolvedFirebaseConfig);
export const db = getFirestore(app, resolvedFirebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: Array<{
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }>;
  };
}

export function getReadableFirestoreErrorMessage(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  let extracted = raw;
  let pathHint = '';
  let authSummary = '';
  let isLikelyNonAdminAuth = false;

  try {
    const parsed = JSON.parse(raw) as Partial<FirestoreErrorInfo>;
    if (parsed && typeof parsed.error === 'string') {
      extracted = parsed.error;
      if (parsed.path) pathHint = ` (${parsed.path})`;
      const authEmail = (parsed.authInfo?.email || '').trim().toLowerCase();
      const verified = parsed.authInfo?.emailVerified;
      const uid = parsed.authInfo?.userId;
      if (!uid) {
        authSummary = ' [Firebase Auth: belum login]';
        isLikelyNonAdminAuth = true;
      } else {
        const isBootAdminEmail =
          authEmail === 'super_admin@sismonev-dbd.internal' ||
          (authEmail === BOOTSTRAPPED_ADMIN_EMAIL && verified === true) ||
          (authEmail === 'superadmin@dinkes.garutkab.go.id' && verified === true);
        if (!isBootAdminEmail) {
          isLikelyNonAdminAuth = true;
        }
        authSummary = ` [Auth: ${authEmail || uid}${verified ? ' (terverifikasi)' : ''}]`;
      }
    }
  } catch {
    // Plain message
  }

  const lower = extracted.toLowerCase();
  if (
    lower.includes('permission-denied') ||
    lower.includes('missing or insufficient permissions')
  ) {
    if (isLikelyNonAdminAuth && authSummary) {
      return `Izin Firestore ditolak${pathHint}${authSummary}. Menautkan email di profil tidak mengubah akun login Firebase Auth; untuk akses Admin Cloud Firestore penuh, login menggunakan username "Super_Admin" atau Google "${BOOTSTRAPPED_ADMIN_EMAIL}" dan pastikan firestore.rules telah di-Publish (project: ${resolvedFirebaseConfig.projectId}).`;
    }
    return `Izin Firestore ditolak${pathHint}${authSummary}. Pastikan domain web terdaftar di Firebase Authentication → Authorized domains dan firestore.rules terbaru telah di-Publish pada project "${resolvedFirebaseConfig.projectId}" (database: "${resolvedFirebaseConfig.firestoreDatabaseId}").`;
  }
  if (lower.includes('unauthenticated')) {
    return 'Sesi Firebase Auth belum aktif atau kedaluwarsa. Silakan login ulang.';
  }
  if (lower.includes('unavailable') || lower.includes('client is offline')) {
    return 'Koneksi ke Cloud Firestore sedang terputus atau jaringan tidak stabil.';
  }
  if (lower.includes('quota exceeded') || lower.includes('resource-exhausted')) {
    return 'Kuota harian Firestore tercapai. Silakan coba lagi setelah kuota direset.';
  }
  if (lower.includes('failed-precondition')) {
    return `Operasi Firestore memerlukan indeks atau kondisi dokumen yang sesuai${pathHint}.`;
  }
  return extracted || 'Terjadi kendala sinkronisasi Cloud Firestore.';
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData.map((provider) => ({
          providerId: provider.providerId,
          displayName: provider.displayName,
          email: provider.email,
          photoUrl: provider.photoURL,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'app_settings', 'global'));
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('the client is offline')
    ) {
      console.error(
        'Please check your Firebase configuration. Client is offline.'
      );
    }
  }
}

// ---------------------------------------------------------------------------
// Blueprint-Synchronized Sanitizers (Matches firebase-blueprint.json & firestore.rules)
// ---------------------------------------------------------------------------

export function sanitizeId(val: string, fallback = 'item'): string {
  const cleaned = val
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .slice(0, 128);
  return cleaned.length > 0 ? cleaned : fallback;
}

export function sanitizeOptionalId(val: string | undefined): string {
  if (!val) return '';
  return val
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .slice(0, 128);
}

export function truncateBounded(
  val: string | undefined,
  maxLen: number,
  fallback = ''
): string {
  const trimmed = (val ?? '').trim();
  if (!trimmed) return fallback.slice(0, maxLen);
  return trimmed.slice(0, maxLen);
}

export function truncateNonEmpty(
  val: string | undefined,
  maxLen: number,
  fallback = '-'
): string {
  const trimmed = (val ?? '').trim();
  if (!trimmed) return fallback.slice(0, maxLen);
  return trimmed.slice(0, maxLen);
}

export function clampNumber(
  val: number | undefined,
  min: number,
  max: number,
  fallback = 0
): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

export function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== undefined)
      .map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (
    value !== null &&
    typeof value === 'object' &&
    Object.prototype.toString.call(value) === '[object Object]' &&
    (Object.getPrototypeOf(value) === Object.prototype ||
      Object.getPrototypeOf(value) === null)
  ) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return value;
}

export function emailToInviteId(email: string): string {
  const normalized = email.trim().toLowerCase();
  try {
    const bytes = new TextEncoder().encode(normalized);
    let bin = '';
    bytes.forEach((b) => {
      bin += String.fromCharCode(b);
    });
    const b64 = btoa(bin)
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/g, '');
    return sanitizeId(`inv-${b64}`, 'inv-email');
  } catch {
    return sanitizeId(`inv-${normalized}`, 'inv-email');
  }
}

const ALLOWED_TINDAK_LANJUT: TindakLanjutType[] = [
  'PSN 3M Plus',
  'Larvasidasi',
  'Fogging Fokus',
  'Penyuluhan',
];

export function buildPuskesmasFirestoreFields(pkm: Puskesmas) {
  return {
    code: truncateNonEmpty(pkm.code, 32, 'PKM-000'),
    kodeKemenkes: truncateBounded(pkm.kodeKemenkes, 32, ''),
    name: truncateNonEmpty(pkm.name, 160, 'Puskesmas'),
    kabupatenKotaId: sanitizeId(pkm.kabupatenKotaId, 'kab-3205'),
    kecamatanId: sanitizeId(pkm.kecamatanId, 'kec-320501'),
    address: truncateBounded(pkm.address, 300, '-'),
    kepalaPuskesmas: truncateBounded(pkm.kepalaPuskesmas, 120, '-'),
    nipKepalaPuskesmas: truncateBounded(pkm.nipKepalaPuskesmas, 40, '-'),
    kategori: truncateBounded(pkm.kategori, 64, 'Non Rawat Inap'),
    phone: truncateBounded(pkm.phone, 32, '-'),
    emailUnit: truncateBounded(pkm.emailUnit, 160, ''),
    facilityType:
      pkm.facilityType === 'rs_klinik'
        ? ('rs_klinik' as const)
        : ('puskesmas' as const),
    updatedAt: serverTimestamp(),
  };
}

export function buildPuskesmasCreateFields(
  pkm: Puskesmas,
  ownerId?: string
) {
  const base = buildPuskesmasFirestoreFields(pkm);
  const cleanOwnerId = ownerId ? sanitizeOptionalId(ownerId) : '';
  return {
    id: sanitizeId(pkm.id),
    ...base,
    ...(cleanOwnerId ? { ownerId: cleanOwnerId } : {}),
  };
}

export function buildKabupatenFirestoreFields(kab: KabupatenKota) {
  return {
    code: truncateNonEmpty(kab.code, 32, '3205'),
    name: truncateNonEmpty(kab.name, 120, 'Kabupaten Garut'),
    type: kab.type === 'Kota' ? ('Kota' as const) : ('Kabupaten' as const),
    population: clampNumber(kab.population, 0, 100_000_000, 0),
    updatedAt: serverTimestamp(),
  };
}

export function buildKecamatanFirestoreFields(kec: Kecamatan) {
  return {
    code: truncateNonEmpty(kec.code, 32, '320500'),
    name: truncateNonEmpty(kec.name, 120, 'Kecamatan'),
    kabupatenKotaId: sanitizeId(kec.kabupatenKotaId, 'kab-3205'),
    population: clampNumber(kec.population, 0, 100_000_000, 0),
    updatedAt: serverTimestamp(),
  };
}

export function buildKelurahanFirestoreFields(
  kel: Kelurahan,
  includeIdentityCodes = true
) {
  const base = {
    name: truncateNonEmpty(kel.name, 120, 'Desa'),
    jenis: kel.jenis === 'Kelurahan' ? 'Kelurahan' : ('Desa' as const),
    provinsiName: truncateBounded(kel.provinsiName, 120, 'Provinsi Jawa Barat'),
    kabupatenKotaId: sanitizeId(kel.kabupatenKotaId, 'kab-3205'),
    kecamatanId: sanitizeId(kel.kecamatanId, 'kec-320501'),
    puskesmasId: sanitizeOptionalId(kel.puskesmasId),
    population: clampNumber(kel.population, 0, 20_000_000, 0),
    sasaran: clampNumber(kel.sasaran, 0, 20_000_000, 0),
    updatedAt: serverTimestamp(),
  };
  if (!includeIdentityCodes) {
    return base;
  }
  return {
    code: truncateNonEmpty(kel.code, 32, '3205000000'),
    provinsiCode: truncateBounded(kel.provinsiCode, 16, '32'),
    ...base,
  };
}

function normalizeDateStr(val: string | undefined, fallback = '2026-01-01'): string {
  const s = truncateBounded(val, 20, fallback);
  return s.length >= 8 ? s : fallback;
}

const ALLOWED_CASE_CATEGORIES = ['Dengue', 'Chikungunya', 'Malaria'] as const;
const ALLOWED_LAB_STATUS = ['Positif', 'Negatif', 'Belum Diperiksa'] as const;
const ALLOWED_MALARIA_MICRO = [
  'Belum Diperiksa',
  'Negatif',
  'Positif P. falciparum',
  'Positif P. vivax',
  'Positif Mix',
] as const;

export function buildCaseFirestoreUpdatableFields(
  item: DbdCase,
  isAdminActor: boolean
) {
  const tindakLanjut = Array.from(
    new Set(
      (item.pe?.tindakLanjut ?? []).filter((t): t is TindakLanjutType =>
        ALLOWED_TINDAK_LANJUT.includes(t)
      )
    )
  ).slice(0, 4);

  const caseCategories = Array.from(
    new Set(
      (item.caseCategories ?? ['Dengue']).filter((cat) =>
        (ALLOWED_CASE_CATEGORIES as readonly string[]).includes(cat)
      )
    )
  ).slice(0, 3);

  const categoryDiagnoses: Record<string, string> = {};
  if (item.categoryDiagnoses?.dengue) {
    categoryDiagnoses.dengue = truncateNonEmpty(item.categoryDiagnoses.dengue, 32, 'DBD');
  }
  if (item.categoryDiagnoses?.chikungunya) {
    categoryDiagnoses.chikungunya = truncateNonEmpty(
      item.categoryDiagnoses.chikungunya,
      48,
      'Suspek Chikungunya'
    );
  }
  if (item.categoryDiagnoses?.malaria) {
    categoryDiagnoses.malaria = truncateNonEmpty(
      item.categoryDiagnoses.malaria,
      48,
      'Suspek Malaria'
    );
  }

  const monitoringLogs = (item.monitoringLogs ?? []).slice(0, 60).map((log, idx) => ({
    id: sanitizeId(log.id || `mon-${idx}`, `mon-${idx}`),
    tanggalPantau: normalizeDateStr(log.tanggalPantau),
    hariKe: clampNumber(log.hariKe, 1, 365, idx + 1),
    suhuTubuh: clampNumber(log.suhuTubuh, 30, 45, 37),
    ...(log.trombosit !== undefined
      ? { trombosit: clampNumber(log.trombosit, 0, 2_000_000, 0) }
      : {}),
    kondisiKlinis: (['Membaik', 'Stabil', 'Perlu Perhatian', 'Kritis'].includes(
      log.kondisiKlinis
    )
      ? log.kondisiKlinis
      : 'Stabil') as 'Membaik' | 'Stabil' | 'Perlu Perhatian' | 'Kritis',
    catatan: truncateBounded(log.catatan, 300, ''),
    petugasNama: truncateNonEmpty(log.petugasNama, 120, 'Petugas'),
    createdAt: truncateNonEmpty(log.createdAt, 40, new Date().toISOString()),
  }));

  const shared = {
    nik: truncateNonEmpty(item.nik, 32, '-'),
    namaPasien: truncateNonEmpty(item.namaPasien, 120, 'Pasien'),
    tanggalLahir: truncateBounded(item.tanggalLahir, 20, ''),
    umur: clampNumber(item.umur, 0, 150, 0),
    kelompokUsia: truncateBounded(item.kelompokUsia, 32, ''),
    jenisKelamin: item.jenisKelamin === 'P' ? 'P' : ('L' as const),
    alamat: truncateNonEmpty(item.alamat, 300, '-'),
    rtRw: truncateBounded(item.rtRw, 24, '000/000'),
    kabupatenKotaId: sanitizeId(item.kabupatenKotaId, 'kab-3205'),
    kecamatanId: sanitizeId(item.kecamatanId, 'kec-320501'),
    kelurahanId: sanitizeId(item.kelurahanId, 'kel-3205011005'),
    statusPerawatan:
      item.statusPerawatan === 'Rawat Jalan'
        ? ('Rawat Jalan' as const)
        : ('Rawat Inap' as const),
    tipeFaskesPerawat:
      item.tipeFaskesPerawat === 'Puskesmas DTP'
        ? ('Puskesmas DTP' as const)
        : item.tipeFaskesPerawat === 'Rumah Sakit'
          ? ('Rumah Sakit' as const)
          : ('' as const),
    faskesPerawatId: sanitizeOptionalId(item.faskesPerawatId),
    faskesPerawat: truncateNonEmpty(item.faskesPerawat, 160, '-'),
    tanggalSakit: normalizeDateStr(item.tanggalSakit),
    tanggalMasukFaskes: normalizeDateStr(item.tanggalMasukFaskes),
    tanggalLapor: normalizeDateStr(item.tanggalLapor),
    isBackdate: Boolean(item.isBackdate),
    backdateProposedDate: truncateBounded(item.backdateProposedDate, 20, ''),
    backdateReason: truncateBounded(item.backdateReason, 200, ''),
    backdateStatus: (['Menunggu Persetujuan Dinkes', 'Disetujui', 'Ditolak'].includes(
      item.backdateStatus || ''
    )
      ? item.backdateStatus
      : '') as '' | 'Menunggu Persetujuan Dinkes' | 'Disetujui' | 'Ditolak',
    mingguEpidemiologi: clampNumber(item.mingguEpidemiologi, 1, 53, 1),
    tahun: clampNumber(item.tahun, 2000, 2100, 2026),
    caseCategories,
    categoryDiagnoses,
    diagnosis: (['DD', 'DBD', 'SSD', 'Suspek'].includes(item.diagnosis)
      ? item.diagnosis
      : 'DBD') as DbdCase['diagnosis'],
    statusAkhir: (['Dirawat', 'Sembuh', 'Meninggal'].includes(item.statusAkhir)
      ? item.statusAkhir
      : 'Dirawat') as DbdCase['statusAkhir'],
    tanggalAkhirPemantauan: truncateBounded(item.tanggalAkhirPemantauan, 20, ''),
    monitoringStatus:
      item.monitoringStatus === 'Selesai Pemantauan' ||
      item.monitoringStatus === 'Selesai Perawatan' ||
      item.statusAkhir !== 'Dirawat'
        ? ('Selesai Pemantauan' as const)
        : ('Aktif Dipantau' as const),
    monitoringLogs,
    lab: {
      trombosit: clampNumber(item.lab?.trombosit, 0, 2_000_000, 0),
      hematokrit: clampNumber(item.lab?.hematokrit, 0, 100, 0),
      ns1: ((ALLOWED_LAB_STATUS as readonly string[]).includes(item.lab?.ns1)
        ? item.lab.ns1
        : 'Belum Diperiksa') as DbdCase['lab']['ns1'],
      igmIgg: ((ALLOWED_LAB_STATUS as readonly string[]).includes(item.lab?.igmIgg)
        ? item.lab.igmIgg
        : 'Belum Diperiksa') as DbdCase['lab']['igmIgg'],
      chikungunyaIgm: ((ALLOWED_LAB_STATUS as readonly string[]).includes(
        item.lab?.chikungunyaIgm || ''
      )
        ? item.lab.chikungunyaIgm
        : 'Belum Diperiksa') as NonNullable<DbdCase['lab']['chikungunyaIgm']>,
      chikungunyaPcr: ((ALLOWED_LAB_STATUS as readonly string[]).includes(
        item.lab?.chikungunyaPcr || ''
      )
        ? item.lab.chikungunyaPcr
        : 'Belum Diperiksa') as NonNullable<DbdCase['lab']['chikungunyaPcr']>,
      malariaRdt: ((ALLOWED_LAB_STATUS as readonly string[]).includes(
        item.lab?.malariaRdt || ''
      )
        ? item.lab.malariaRdt
        : 'Belum Diperiksa') as NonNullable<DbdCase['lab']['malariaRdt']>,
      malariaMikroskopis: ((ALLOWED_MALARIA_MICRO as readonly string[]).includes(
        item.lab?.malariaMikroskopis || ''
      )
        ? item.lab.malariaMikroskopis
        : 'Belum Diperiksa') as NonNullable<DbdCase['lab']['malariaMikroskopis']>,
    },
    pe: {
      statusPe: (item.pe?.statusPe === 'Sudah PE'
        ? 'Sudah PE'
        : 'Belum PE') as DbdCase['pe']['statusPe'],
      tanggalPe: truncateBounded(item.pe?.tanggalPe, 20, ''),
      rumahDiperiksa: clampNumber(item.pe?.rumahDiperiksa, 0, 100_000, 0),
      rumahPositifJentik: clampNumber(
        item.pe?.rumahPositifJentik,
        0,
        100_000,
        0
      ),
      abj: clampNumber(item.pe?.abj, 0, 100, 0),
      tindakLanjut,
      ...(item.pe?.kepalaKeluarga !== undefined
        ? { kepalaKeluarga: truncateBounded(item.pe.kepalaKeluarga, 120, '') }
        : {}),
      ...(item.pe?.noKk !== undefined
        ? { noKk: truncateBounded(item.pe.noKk, 24, '') }
        : {}),
      ...(item.pe?.noKkBelumDiketahui !== undefined
        ? { noKkBelumDiketahui: Boolean(item.pe.noKkBelumDiketahui) }
        : {}),
      ...(item.pe?.petugasPe !== undefined
        ? { petugasPe: truncateBounded(item.pe.petugasPe, 120, '') }
        : {}),
      ...(item.pe?.jumlahPenderitaDemam !== undefined
        ? {
            jumlahPenderitaDemam: clampNumber(
              item.pe.jumlahPenderitaDemam,
              0,
              10_000,
              0
            ),
          }
        : {}),
      ...(item.pe?.jumlahSuspekTambahan !== undefined
        ? {
            jumlahSuspekTambahan: clampNumber(
              item.pe.jumlahSuspekTambahan,
              0,
              10_000,
              0
            ),
          }
        : {}),
      ...(item.pe?.kontainerDiperiksa !== undefined
        ? {
            kontainerDiperiksa: clampNumber(
              item.pe.kontainerDiperiksa,
              0,
              100_000,
              0
            ),
          }
        : {}),
      ...(item.pe?.kontainerPositif !== undefined
        ? {
            kontainerPositif: clampNumber(
              item.pe.kontainerPositif,
              0,
              100_000,
              0
            ),
          }
        : {}),
      ...(item.pe?.hi !== undefined
        ? { hi: clampNumber(item.pe.hi, 0, 100, 0) }
        : {}),
      ...(item.pe?.ci !== undefined
        ? { ci: clampNumber(item.pe.ci, 0, 100, 0) }
        : {}),
      ...(item.pe?.bi !== undefined
        ? { bi: clampNumber(item.pe.bi, 0, 10_000, 0) }
        : {}),
      ...(item.pe?.jenisTpaPositif !== undefined
        ? {
            jenisTpaPositif: item.pe.jenisTpaPositif
              .slice(0, 10)
              .map((t) => truncateBounded(t, 64, ''))
              .filter(Boolean),
          }
        : {}),
      ...(item.pe?.daftarSuspek !== undefined
        ? {
            daftarSuspek: item.pe.daftarSuspek.slice(0, 50).map((s, idx) => ({
              id: sanitizeId(s.id || `spk-${idx}`, `spk-${idx}`),
              nama: truncateNonEmpty(s.nama, 120, 'Suspek'),
              nik: truncateBounded(s.nik, 24, ''),
              nikBelumDiketahui: Boolean(s.nikBelumDiketahui),
              tanggalLahir: truncateBounded(s.tanggalLahir, 20, ''),
              umur: clampNumber(s.umur, 0, 150, 0),
              kelompokUsia: truncateBounded(s.kelompokUsia, 32, ''),
              jenisKelamin: s.jenisKelamin === 'P' ? 'P' : ('L' as const),
              hubunganAlamat: truncateBounded(s.hubunganAlamat, 120, '-'),
              gejala: truncateBounded(s.gejala, 120, 'Demam'),
              statusUji: (
                ['Demam', 'Suspek', 'Positif NS1/IgM', 'Negatif'].includes(
                  s.statusUji
                )
                  ? s.statusUji
                  : 'Demam'
              ) as 'Demam' | 'Suspek' | 'Positif NS1/IgM' | 'Negatif',
              locked: Boolean(s.locked),
            })),
          }
        : {}),
      ...(item.pe?.daftarRumah !== undefined
        ? {
            daftarRumah: item.pe.daftarRumah.slice(0, 100).map((r, idx) => ({
              id: sanitizeId(r.id || `rmh-${idx}`, `rmh-${idx}`),
              namaKk: truncateNonEmpty(r.namaKk, 120, 'KK'),
              noKk: truncateBounded(r.noKk, 24, ''),
              noKkBelumDiketahui: Boolean(r.noKkBelumDiketahui),
              kontainerDiperiksa: clampNumber(r.kontainerDiperiksa, 0, 1000, 0),
              kontainerPositif: clampNumber(r.kontainerPositif, 0, 1000, 0),
              jenisTpaPositif: (r.jenisTpaPositif ?? [])
                .slice(0, 10)
                .map((t) => truncateBounded(t, 64, ''))
                .filter(Boolean),
              statusJentik:
                r.statusJentik === 'Positif Jentik'
                  ? ('Positif Jentik' as const)
                  : ('Negatif Jentik' as const),
              isRumahIndeks: Boolean(r.isRumahIndeks),
            })),
          }
        : {}),
      ...(item.pe?.kesimpulanPe !== undefined
        ? { kesimpulanPe: truncateBounded(item.pe.kesimpulanPe, 300, '') }
        : {}),
    },
    verificationNote: truncateBounded(item.verificationNote, 500, ''),
    catatan: truncateBounded(item.catatan, 500, ''),
    updatedAt: serverTimestamp(),
  };

  if (isAdminActor) {
    return {
      ...shared,
      puskesmasId: sanitizeId(item.puskesmasId, 'pkm-garut-1030644'),
      verificationStatus: ([
        'Menunggu Verifikasi',
        'Terverifikasi',
        'Perlu Revisi',
      ].includes(item.verificationStatus)
        ? item.verificationStatus
        : 'Menunggu Verifikasi') as DbdCase['verificationStatus'],
      verifiedBy: truncateBounded(item.verifiedBy, 120, ''),
      verifiedAt: truncateBounded(item.verifiedAt, 32, ''),
      isKlbFlag: Boolean(item.isKlbFlag),
    };
  }

  return {
    ...shared,
    verificationStatus: 'Menunggu Verifikasi' as const,
  };
}

export function buildPublicCaseSummaryUpdatableFields(
  item: DbdCase,
  isAdminActor: boolean
) {
  const caseCategories = Array.from(
    new Set(
      (item.caseCategories ?? ['Dengue']).filter((cat) =>
        (ALLOWED_CASE_CATEGORIES as readonly string[]).includes(cat)
      )
    )
  ).slice(0, 3);

  const categoryDiagnoses: Record<string, string> = {};
  if (item.categoryDiagnoses?.dengue) {
    categoryDiagnoses.dengue = truncateNonEmpty(
      item.categoryDiagnoses.dengue,
      32,
      'DBD'
    );
  }
  if (item.categoryDiagnoses?.chikungunya) {
    categoryDiagnoses.chikungunya = truncateNonEmpty(
      item.categoryDiagnoses.chikungunya,
      48,
      'Suspek Chikungunya'
    );
  }
  if (item.categoryDiagnoses?.malaria) {
    categoryDiagnoses.malaria = truncateNonEmpty(
      item.categoryDiagnoses.malaria,
      48,
      'Suspek Malaria'
    );
  }

  const base = {
    kabupatenKotaId: sanitizeId(item.kabupatenKotaId, 'kab-3205'),
    kecamatanId: sanitizeId(item.kecamatanId, 'kec-320501'),
    statusPerawatan:
      item.statusPerawatan === 'Rawat Jalan'
        ? ('Rawat Jalan' as const)
        : ('Rawat Inap' as const),
    tipeFaskesPerawat:
      item.tipeFaskesPerawat === 'Puskesmas DTP'
        ? ('Puskesmas DTP' as const)
        : item.tipeFaskesPerawat === 'Rumah Sakit'
          ? ('Rumah Sakit' as const)
          : ('' as const),
    faskesPerawatId: sanitizeOptionalId(item.faskesPerawatId),
    faskesPerawat: truncateNonEmpty(item.faskesPerawat, 160, '-'),
    tanggalSakit: normalizeDateStr(item.tanggalSakit),
    mingguEpidemiologi: clampNumber(item.mingguEpidemiologi, 1, 53, 1),
    tahun: clampNumber(item.tahun, 2000, 2100, 2026),
    caseCategories,
    categoryDiagnoses,
    diagnosis: (['DD', 'DBD', 'SSD', 'Suspek'].includes(item.diagnosis)
      ? item.diagnosis
      : 'DBD') as DbdCase['diagnosis'],
    statusAkhir: (['Dirawat', 'Sembuh', 'Meninggal'].includes(item.statusAkhir)
      ? item.statusAkhir
      : 'Dirawat') as DbdCase['statusAkhir'],
    peStatus: (item.pe?.statusPe === 'Sudah PE'
      ? 'Sudah PE'
      : 'Belum PE') as DbdCase['pe']['statusPe'],
    peRumahDiperiksa: clampNumber(item.pe?.rumahDiperiksa, 0, 100_000, 0),
    peAbj: clampNumber(item.pe?.abj, 0, 100, 0),
    chikungunyaIgm: ((ALLOWED_LAB_STATUS as readonly string[]).includes(
      item.lab?.chikungunyaIgm || ''
    )
      ? item.lab.chikungunyaIgm
      : 'Belum Diperiksa') as NonNullable<DbdCase['lab']['chikungunyaIgm']>,
    chikungunyaPcr: ((ALLOWED_LAB_STATUS as readonly string[]).includes(
      item.lab?.chikungunyaPcr || ''
    )
      ? item.lab.chikungunyaPcr
      : 'Belum Diperiksa') as NonNullable<DbdCase['lab']['chikungunyaPcr']>,
    malariaRdt: ((ALLOWED_LAB_STATUS as readonly string[]).includes(
      item.lab?.malariaRdt || ''
    )
      ? item.lab.malariaRdt
      : 'Belum Diperiksa') as NonNullable<DbdCase['lab']['malariaRdt']>,
    malariaMikroskopis: ((ALLOWED_MALARIA_MICRO as readonly string[]).includes(
      item.lab?.malariaMikroskopis || ''
    )
      ? item.lab.malariaMikroskopis
      : 'Belum Diperiksa') as NonNullable<
      DbdCase['lab']['malariaMikroskopis']
    >,
    updatedAt: serverTimestamp(),
  };

  if (isAdminActor) {
    return {
      ...base,
      puskesmasId: sanitizeId(item.puskesmasId, 'pkm-garut-1030644'),
      verificationStatus: ([
        'Menunggu Verifikasi',
        'Terverifikasi',
        'Perlu Revisi',
      ].includes(item.verificationStatus)
        ? item.verificationStatus
        : 'Menunggu Verifikasi') as DbdCase['verificationStatus'],
      isKlbFlag: Boolean(item.isKlbFlag),
    };
  }

  return {
    ...base,
    puskesmasId: sanitizeId(item.puskesmasId, 'pkm-garut-1030644'),
    verificationStatus: 'Menunggu Verifikasi' as const,
  };
}

export function buildMediaFirestoreFields(item: MediaContentItem) {
  return {
    type: item.type === 'berita' ? 'berita' : ('program' as const),
    title: truncateNonEmpty(item.title, 200, 'Informasi'),
    subtitle: truncateBounded(item.subtitle, 200, ''),
    description: truncateBounded(item.description, 1200, ''),
    imageUrl: truncateNonEmpty(
      item.imageUrl,
      700_000,
      '/src/assets/images/kegiatan_psn_jumantik_1797045652122.jpg'
    ),
    date: normalizeDateStr(item.date),
    author: truncateNonEmpty(item.author, 120, 'Dinas Kesehatan'),
    updatedAt: serverTimestamp(),
  };
}

export function buildOfficerAccountUpdatableFields(acc: UserAccount) {
  const email = truncateNonEmpty(acc.email.trim().toLowerCase(), 160, 'petugas@dinkes.go.id');
  return {
    username: truncateBounded(acc.username, 80, ''),
    name: truncateNonEmpty(acc.name, 120, 'Petugas'),
    email: email.length >= 3 ? email : 'petugas@dinkes.go.id',
    role:
      acc.role === 'dinkes'
        ? ('dinkes' as const)
        : acc.role === 'rumah_sakit'
          ? ('rumah_sakit' as const)
          : ('puskesmas' as const),
    canSwitchPortal: Boolean(acc.canSwitchPortal),
    unitName: truncateNonEmpty(acc.unitName, 160, 'Unit Layanan'),
    puskesmasId: sanitizeOptionalId(acc.puskesmasId),
    kecamatanId: sanitizeOptionalId(acc.kecamatanId),
    kabupatenKotaId: sanitizeOptionalId(acc.kabupatenKotaId),
    nip: truncateBounded(acc.nip, 40, '-'),
    phone: truncateBounded(acc.phone, 32, '-'),
    updatedAt: serverTimestamp(),
  };
}

export function buildAccountInviteUpdatableFields(acc: UserAccount) {
  const email = truncateNonEmpty(acc.email.trim().toLowerCase(), 160, 'petugas@dinkes.go.id');
  return {
    email: email.length >= 3 ? email : 'petugas@dinkes.go.id',
    name: truncateNonEmpty(acc.name, 120, 'Petugas'),
    role:
      acc.role === 'dinkes'
        ? ('dinkes' as const)
        : acc.role === 'rumah_sakit'
          ? ('rumah_sakit' as const)
          : ('puskesmas' as const),
    unitName: truncateNonEmpty(acc.unitName, 160, 'Unit Layanan'),
    puskesmasId: sanitizeOptionalId(acc.puskesmasId),
    kecamatanId: sanitizeOptionalId(acc.kecamatanId),
    kabupatenKotaId: sanitizeOptionalId(acc.kabupatenKotaId),
    nip: truncateBounded(acc.nip, 40, '-'),
    phone: truncateBounded(acc.phone, 32, '-'),
    updatedAt: serverTimestamp(),
  };
}

export function buildAppSettingsFirestoreFields(
  settings: SystemSettings,
  uid: string
) {
  return {
    themePresetId: truncateNonEmpty(settings.themePresetId, 64, 'kemenkes-emerald'),
    typographyPresetId: truncateNonEmpty(
      settings.typographyPresetId,
      64,
      'jakarta-dm'
    ),
    typographySettings: stripUndefinedDeep(settings.typographySettings),
    homeSettings: stripUndefinedDeep(settings.homeSettings),
    topHeaderSettings: stripUndefinedDeep(settings.topHeaderSettings),
    loginFormSettings: stripUndefinedDeep(settings.loginFormSettings),
    dinkesPageSettings: stripUndefinedDeep(settings.dinkesPageSettings),
    puskesmasPageSettings: stripUndefinedDeep(settings.puskesmasPageSettings),
    rsPageSettings: stripUndefinedDeep(settings.rsPageSettings),
    updatedByUid: sanitizeId(uid, 'admin'),
    updatedAt: serverTimestamp(),
  };
}
