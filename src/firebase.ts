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
  Kecamatan,
  Kelurahan,
  MediaContentItem,
  Puskesmas,
  SystemSettings,
  TindakLanjutType,
} from './types/dbd';

export const BOOTSTRAPPED_ADMIN_EMAIL = 'rizkinurul71@gmail.com';

export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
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
    await getDocFromServer(doc(db, 'test', 'connection'));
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

void testConnection();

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
    faskesPerawat: truncateNonEmpty(item.faskesPerawat, 160, '-'),
    tanggalSakit: normalizeDateStr(item.tanggalSakit),
    tanggalMasukFaskes: normalizeDateStr(item.tanggalMasukFaskes),
    tanggalLapor: normalizeDateStr(item.tanggalLapor),
    mingguEpidemiologi: clampNumber(item.mingguEpidemiologi, 1, 53, 1),
    tahun: clampNumber(item.tahun, 2000, 2100, 2026),
    diagnosis: (['DD', 'DBD', 'SSD', 'Suspek'].includes(item.diagnosis)
      ? item.diagnosis
      : 'DBD') as DbdCase['diagnosis'],
    statusAkhir: (['Dirawat', 'Sembuh', 'Meninggal'].includes(item.statusAkhir)
      ? item.statusAkhir
      : 'Dirawat') as DbdCase['statusAkhir'],
    lab: {
      trombosit: clampNumber(item.lab?.trombosit, 0, 2_000_000, 0),
      hematokrit: clampNumber(item.lab?.hematokrit, 0, 100, 0),
      ns1: (['Positif', 'Negatif', 'Belum Diperiksa'].includes(item.lab?.ns1)
        ? item.lab.ns1
        : 'Belum Diperiksa') as DbdCase['lab']['ns1'],
      igmIgg: (['Positif', 'Negatif', 'Belum Diperiksa'].includes(
        item.lab?.igmIgg
      )
        ? item.lab.igmIgg
        : 'Belum Diperiksa') as DbdCase['lab']['igmIgg'],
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
    typographySettings: settings.typographySettings,
    homeSettings: settings.homeSettings,
    topHeaderSettings: settings.topHeaderSettings,
    loginFormSettings: settings.loginFormSettings,
    dinkesPageSettings: settings.dinkesPageSettings,
    puskesmasPageSettings: settings.puskesmasPageSettings,
    updatedByUid: sanitizeId(uid, 'admin'),
    updatedAt: serverTimestamp(),
  };
}
