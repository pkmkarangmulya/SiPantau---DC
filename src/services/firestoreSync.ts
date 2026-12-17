import {
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  linkWithCredential,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateEmail,
  updatePassword,
  updateProfile,
  User,
  UserCredential,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  DocumentData,
  DocumentReference,
  documentId,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  QueryConstraint,
  QueryDocumentSnapshot,
  serverTimestamp,
  setDoc,
  startAfter,
  Timestamp,
  Unsubscribe,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  buildAccountInviteUpdatableFields,
  buildAppSettingsFirestoreFields,
  buildCaseFirestoreUpdatableFields,
  buildKabupatenFirestoreFields,
  buildKecamatanFirestoreFields,
  buildKelurahanFirestoreFields,
  buildMediaFirestoreFields,
  buildOfficerAccountUpdatableFields,
  buildPublicCaseSummaryUpdatableFields,
  buildPuskesmasCreateFields,
  buildPuskesmasFirestoreFields,
  clampNumber,
  db,
  emailToInviteId,
  getReadableFirestoreErrorMessage,
  googleProvider,
  handleFirestoreError,
  OperationType,
  sanitizeId,
  sanitizeOptionalId,
  truncateBounded,
  truncateNonEmpty,
} from '../firebase';
import { INITIAL_ACCOUNTS, INITIAL_CASES } from '../data/seedData';
import {
  DbdCase,
  KabupatenKota,
  Kecamatan,
  Kelurahan,
  MediaContentItem,
  Puskesmas,
  SystemSettings,
  UserAccount,
  UserRole,
} from '../types/dbd';
import { mergeSystemSettings } from '../utils/themeRegistry';

const RESERVED_ADMIN_USERNAMES = new Set([
  'super_admin',
  'superadmin',
  'admin',
  'dinkes',
  'administrator',
  'root',
]);

export const AUTH_INTERNAL_DOMAIN = 'sismonev-dbd.internal';

export function usernameToSyntheticEmail(username: string): string {
  const clean = username.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '');
  return `${clean}@${AUTH_INTERNAL_DOMAIN}`;
}

export function isSyntheticEmail(email: string): boolean {
  return email.toLowerCase().endsWith(`@${AUTH_INTERNAL_DOMAIN}`);
}

export interface FirebaseUserProfile {
  uid: string;
  displayName: string;
  role: UserRole;
  unitName: string;
  username?: string;
  email?: string;
  hasLinkedEmail?: boolean;
  puskesmasId?: string;
  kecamatanId?: string;
  kabupatenKotaId?: string;
}

export interface FirebasePrivateInfo {
  uid: string;
  email: string;
  username?: string;
  hasLinkedEmail?: boolean;
  nip?: string;
  phone?: string;
}

export interface ResolvedFirebaseSession {
  firebaseUser: User;
  profile: FirebaseUserProfile;
  privateInfo: FirebasePrivateInfo;
  isAdmin: boolean;
  persistedPuskesmasId: string;
}

export interface PublicBootstrapPayload {
  cloudInitialized: boolean;
  publicCases?: DbdCase[];
  kabupatenKota?: KabupatenKota[];
  kecamatan?: Kecamatan[];
  kelurahan?: Kelurahan[];
  puskesmas?: Puskesmas[];
  mediaItems?: MediaContentItem[];
  systemSettings?: SystemSettings;
  portalLogos?: Record<string, string>;
}

export interface SeedSnapshotPayload {
  cases: DbdCase[];
  kabupatenKota: KabupatenKota[];
  kecamatan: Kecamatan[];
  puskesmas: Puskesmas[];
  kelurahan: Kelurahan[];
  mediaItems: MediaContentItem[];
  accounts: UserAccount[];
  portalLogos: Record<string, string>;
  systemSettings: SystemSettings;
}

// Track document IDs known to exist in Firestore
const knownIds = {
  cases: new Set<string>(),
  publicCases: new Set<string>(),
  puskesmas: new Set<string>(),
  kabupatenKota: new Set<string>(),
  kecamatan: new Set<string>(),
  kelurahan: new Set<string>(),
  media: new Set<string>(),
  officerAccounts: new Set<string>(),
  accountInvites: new Set<string>(),
  appSettings: false,
  portalLogos: new Set<string>(),
  syncManifest: false,
};

const sessionCacheState = {
  publicBootstrapAt: 0,
  publicBootstrapCloudInit: false,
};

export const CASES_PAGE_SIZE = 50;

export interface CasesPaginationCursor {
  primaryLastDoc: QueryDocumentSnapshot<DocumentData> | null;
  referredLastDoc: QueryDocumentSnapshot<DocumentData> | null;
  primaryHasMore: boolean;
  referredHasMore: boolean;
  hasMore: boolean;
  totalCount: number | null;
}

export function resetKnownFirestoreIds(): void {
  knownIds.cases.clear();
  knownIds.publicCases.clear();
  knownIds.puskesmas.clear();
  knownIds.kabupatenKota.clear();
  knownIds.kecamatan.clear();
  knownIds.kelurahan.clear();
  knownIds.media.clear();
  knownIds.officerAccounts.clear();
  knownIds.accountInvites.clear();
  knownIds.appSettings = false;
  knownIds.portalLogos.clear();
  knownIds.syncManifest = false;
  sessionCacheState.publicBootstrapAt = 0;
  sessionCacheState.publicBootstrapCloudInit = false;
}

function timestampToIso(val: unknown, fallback: string): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string' && val.length >= 8) {
    return val;
  }
  return fallback;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapPuskesmasDoc(id: string, d: Record<string, any>): Puskesmas {
  return {
    id: String(d.id || id),
    code: String(d.code || ''),
    kodeKemenkes: d.kodeKemenkes ? String(d.kodeKemenkes) : undefined,
    name: String(d.name || ''),
    kabupatenKotaId: String(d.kabupatenKotaId || ''),
    kecamatanId: String(d.kecamatanId || ''),
    address: String(d.address || '-'),
    kepalaPuskesmas: String(d.kepalaPuskesmas || '-'),
    nipKepalaPuskesmas: d.nipKepalaPuskesmas
      ? String(d.nipKepalaPuskesmas)
      : undefined,
    kategori: d.kategori ? String(d.kategori) : undefined,
    phone: d.phone ? String(d.phone) : undefined,
    emailUnit: d.emailUnit ? String(d.emailUnit) : undefined,
    facilityType: d.facilityType === 'rs_klinik' ? 'rs_klinik' : 'puskesmas',
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapKabupatenDoc(id: string, d: Record<string, any>): KabupatenKota {
  return {
    id: String(d.id || id),
    code: String(d.code || ''),
    name: String(d.name || ''),
    type: d.type === 'Kota' ? 'Kota' : 'Kabupaten',
    population: Number(d.population) || 0,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapKecamatanDoc(id: string, d: Record<string, any>): Kecamatan {
  return {
    id: String(d.id || id),
    code: String(d.code || ''),
    name: String(d.name || ''),
    kabupatenKotaId: String(d.kabupatenKotaId || ''),
    population: Number(d.population) || 0,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapKelurahanDoc(id: string, d: Record<string, any>): Kelurahan {
  return {
    id: String(d.id || id),
    code: String(d.code || ''),
    name: String(d.name || ''),
    jenis: d.jenis === 'Kelurahan' ? 'Kelurahan' : 'Desa',
    provinsiCode: d.provinsiCode ? String(d.provinsiCode) : undefined,
    provinsiName: d.provinsiName ? String(d.provinsiName) : undefined,
    kabupatenKotaId: String(d.kabupatenKotaId || ''),
    kecamatanId: String(d.kecamatanId || ''),
    puskesmasId: String(d.puskesmasId || ''),
    population: Number(d.population) || 0,
    sasaran: d.sasaran !== undefined ? Number(d.sasaran) : undefined,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapMediaDoc(id: string, d: Record<string, any>): MediaContentItem {
  return {
    id: String(d.id || id),
    type: d.type === 'berita' ? 'berita' : 'program',
    title: String(d.title || ''),
    subtitle: String(d.subtitle || ''),
    description: String(d.description || ''),
    imageUrl: String(d.imageUrl || ''),
    date: String(d.date || ''),
    author: String(d.author || ''),
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapPublicCaseDoc(id: string, d: Record<string, any>): DbdCase {
  const nowIso = new Date().toISOString();
  const createdIso = timestampToIso(d.createdAt, nowIso);
  const updatedIso = timestampToIso(d.updatedAt, createdIso);
  return {
    id: String(d.id || id),
    noRegister: String(d.id || id),
    nik: '-',
    namaPasien: 'Pasien Terlapor',
    umur: 0,
    jenisKelamin: 'L',
    alamat: '-',
    rtRw: '-',
    kabupatenKotaId: String(d.kabupatenKotaId || ''),
    kecamatanId: String(d.kecamatanId || ''),
    kelurahanId: '',
    puskesmasId: String(d.puskesmasId || ''),
    statusPerawatan:
      d.statusPerawatan === 'Rawat Jalan'
        ? 'Rawat Jalan'
        : d.statusPerawatan === 'Rawat Inap'
          ? 'Rawat Inap'
          : undefined,
    tipeFaskesPerawat:
      d.tipeFaskesPerawat === 'Puskesmas DTP'
        ? 'Puskesmas DTP'
        : d.tipeFaskesPerawat === 'Rumah Sakit'
          ? 'Rumah Sakit'
          : undefined,
    faskesPerawatId: d.faskesPerawatId ? String(d.faskesPerawatId) : undefined,
    faskesPerawat: String(d.faskesPerawat || ''),
    tanggalSakit: String(d.tanggalSakit || ''),
    tanggalMasukFaskes: String(d.tanggalSakit || ''),
    tanggalLapor: String(d.tanggalSakit || ''),
    mingguEpidemiologi: Number(d.mingguEpidemiologi) || 1,
    tahun: Number(d.tahun) || 2026,
    caseCategories: Array.isArray(d.caseCategories) ? d.caseCategories : undefined,
    categoryDiagnoses:
      d.categoryDiagnoses && typeof d.categoryDiagnoses === 'object'
        ? d.categoryDiagnoses
        : undefined,
    diagnosis: d.diagnosis || 'DBD',
    lab: {
      trombosit: 0,
      hematokrit: 0,
      ns1: 'Belum Diperiksa',
      igmIgg: 'Belum Diperiksa',
      chikungunyaIgm: d.chikungunyaIgm || undefined,
      chikungunyaPcr: d.chikungunyaPcr || undefined,
      malariaRdt: d.malariaRdt || undefined,
      malariaMikroskopis: d.malariaMikroskopis || undefined,
    },
    statusAkhir: d.statusAkhir || 'Dirawat',
    pe: {
      statusPe: d.peStatus === 'Sudah PE' ? 'Sudah PE' : 'Belum PE',
      rumahDiperiksa: Number(d.peRumahDiperiksa) || 0,
      rumahPositifJentik: 0,
      abj: Number(d.peAbj) || 0,
      tindakLanjut: [],
    },
    verificationStatus: d.verificationStatus || 'Menunggu Verifikasi',
    isKlbFlag: Boolean(d.isKlbFlag),
    reportedByUserId: String(d.reportedByUserId || ''),
    reportedByName: 'Petugas Surveilans',
    createdAt: createdIso,
    updatedAt: updatedIso,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapOfficerAccountDoc(id: string, d: Record<string, any>): UserAccount {
  return {
    id: String(d.id || id),
    username: d.username ? String(d.username) : undefined,
    name: String(d.name || ''),
    email: String(d.email || ''),
    password: '',
    role:
      d.role === 'dinkes'
        ? 'dinkes'
        : d.role === 'rumah_sakit'
          ? 'rumah_sakit'
          : 'puskesmas',
    canSwitchPortal: Boolean(d.canSwitchPortal),
    unitName: String(d.unitName || ''),
    puskesmasId: d.puskesmasId ? String(d.puskesmasId) : undefined,
    kecamatanId: d.kecamatanId ? String(d.kecamatanId) : undefined,
    kabupatenKotaId: d.kabupatenKotaId ? String(d.kabupatenKotaId) : undefined,
    nip: String(d.nip || '-'),
    phone: String(d.phone || '-'),
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapCaseDocSnapshot(id: string, d: Record<string, any>): DbdCase {
  const nowIso = new Date().toISOString();
  return {
    id: String(d.id || id),
    noRegister: String(d.noRegister || ''),
    nik: String(d.nik || ''),
    namaPasien: String(d.namaPasien || ''),
    tanggalLahir: d.tanggalLahir ? String(d.tanggalLahir) : undefined,
    umur: Number(d.umur) || 0,
    kelompokUsia: d.kelompokUsia || undefined,
    jenisKelamin: d.jenisKelamin === 'P' ? 'P' : 'L',
    alamat: String(d.alamat || ''),
    rtRw: String(d.rtRw || ''),
    kabupatenKotaId: String(d.kabupatenKotaId || ''),
    kecamatanId: String(d.kecamatanId || ''),
    kelurahanId: String(d.kelurahanId || ''),
    puskesmasId: String(d.puskesmasId || ''),
    statusPerawatan:
      d.statusPerawatan === 'Rawat Jalan'
        ? 'Rawat Jalan'
        : d.statusPerawatan === 'Rawat Inap'
          ? 'Rawat Inap'
          : undefined,
    tipeFaskesPerawat:
      d.tipeFaskesPerawat === 'Puskesmas DTP'
        ? 'Puskesmas DTP'
        : d.tipeFaskesPerawat === 'Rumah Sakit'
          ? 'Rumah Sakit'
          : undefined,
    faskesPerawatId: d.faskesPerawatId ? String(d.faskesPerawatId) : undefined,
    faskesPerawat: String(d.faskesPerawat || ''),
    tanggalSakit: String(d.tanggalSakit || ''),
    tanggalMasukFaskes: String(d.tanggalMasukFaskes || ''),
    tanggalLapor: String(d.tanggalLapor || ''),
    isBackdate: typeof d.isBackdate === 'boolean' ? d.isBackdate : undefined,
    backdateProposedDate: d.backdateProposedDate
      ? String(d.backdateProposedDate)
      : undefined,
    backdateReason: d.backdateReason ? String(d.backdateReason) : undefined,
    backdateStatus: d.backdateStatus ? d.backdateStatus : undefined,
    mingguEpidemiologi: Number(d.mingguEpidemiologi) || 1,
    tahun: Number(d.tahun) || 2026,
    caseCategories: Array.isArray(d.caseCategories) ? d.caseCategories : undefined,
    categoryDiagnoses:
      d.categoryDiagnoses && typeof d.categoryDiagnoses === 'object'
        ? d.categoryDiagnoses
        : undefined,
    diagnosis: d.diagnosis || 'DBD',
    lab: {
      trombosit: Number(d.lab?.trombosit) || 0,
      hematokrit: Number(d.lab?.hematokrit) || 0,
      ns1: d.lab?.ns1 || 'Belum Diperiksa',
      igmIgg: d.lab?.igmIgg || 'Belum Diperiksa',
      chikungunyaIgm: d.lab?.chikungunyaIgm || undefined,
      chikungunyaPcr: d.lab?.chikungunyaPcr || undefined,
      malariaRdt: d.lab?.malariaRdt || undefined,
      malariaMikroskopis: d.lab?.malariaMikroskopis || undefined,
    },
    statusAkhir: d.statusAkhir || 'Dirawat',
    tanggalAkhirPemantauan: d.tanggalAkhirPemantauan
      ? String(d.tanggalAkhirPemantauan)
      : undefined,
    monitoringStatus:
      d.monitoringStatus === 'Selesai Pemantauan'
        ? 'Selesai Pemantauan'
        : d.monitoringStatus === 'Aktif Dipantau'
          ? 'Aktif Dipantau'
          : undefined,
    monitoringLogs: Array.isArray(d.monitoringLogs) ? d.monitoringLogs : undefined,
    pe: {
      statusPe: d.pe?.statusPe === 'Sudah PE' ? 'Sudah PE' : 'Belum PE',
      tanggalPe: d.pe?.tanggalPe ? String(d.pe.tanggalPe) : undefined,
      rumahDiperiksa: Number(d.pe?.rumahDiperiksa) || 0,
      rumahPositifJentik: Number(d.pe?.rumahPositifJentik) || 0,
      abj: Number(d.pe?.abj) || 0,
      tindakLanjut: Array.isArray(d.pe?.tindakLanjut) ? d.pe.tindakLanjut : [],
      kepalaKeluarga: d.pe?.kepalaKeluarga ? String(d.pe.kepalaKeluarga) : undefined,
      noKk: d.pe?.noKk ? String(d.pe.noKk) : undefined,
      noKkBelumDiketahui:
        typeof d.pe?.noKkBelumDiketahui === 'boolean'
          ? d.pe.noKkBelumDiketahui
          : undefined,
      petugasPe: d.pe?.petugasPe ? String(d.pe.petugasPe) : undefined,
      jumlahPenderitaDemam:
        d.pe?.jumlahPenderitaDemam !== undefined
          ? Number(d.pe.jumlahPenderitaDemam)
          : undefined,
      jumlahSuspekTambahan:
        d.pe?.jumlahSuspekTambahan !== undefined
          ? Number(d.pe.jumlahSuspekTambahan)
          : undefined,
      kontainerDiperiksa:
        d.pe?.kontainerDiperiksa !== undefined
          ? Number(d.pe.kontainerDiperiksa)
          : undefined,
      kontainerPositif:
        d.pe?.kontainerPositif !== undefined
          ? Number(d.pe.kontainerPositif)
          : undefined,
      hi: d.pe?.hi !== undefined ? Number(d.pe.hi) : undefined,
      ci: d.pe?.ci !== undefined ? Number(d.pe.ci) : undefined,
      bi: d.pe?.bi !== undefined ? Number(d.pe.bi) : undefined,
      jenisTpaPositif: Array.isArray(d.pe?.jenisTpaPositif)
        ? d.pe.jenisTpaPositif
        : undefined,
      daftarSuspek: Array.isArray(d.pe?.daftarSuspek)
        ? d.pe.daftarSuspek
        : undefined,
      daftarRumah: Array.isArray(d.pe?.daftarRumah) ? d.pe.daftarRumah : undefined,
      kesimpulanPe: d.pe?.kesimpulanPe ? String(d.pe.kesimpulanPe) : undefined,
    },
    verificationStatus: d.verificationStatus || 'Menunggu Verifikasi',
    verificationNote: d.verificationNote ? String(d.verificationNote) : undefined,
    verifiedBy: d.verifiedBy ? String(d.verifiedBy) : undefined,
    verifiedAt: d.verifiedAt ? String(d.verifiedAt) : undefined,
    isKlbFlag: Boolean(d.isKlbFlag),
    reportedByUserId: String(d.reportedByUserId || ''),
    reportedByName: String(d.reportedByName || ''),
    catatan: d.catatan ? String(d.catatan) : undefined,
    createdAt: timestampToIso(d.createdAt, nowIso),
    updatedAt: timestampToIso(d.updatedAt, nowIso),
  };
}

/**
 * One-time public read on app boot so unauthenticated Beranda visitors &
 * cache-cleared browsers immediately reflect saved Cloud Firestore data
 * (Hero, Banner, Brand, Logo, Partner Logos, Theme, Media, Wilayah, Faskes, De-identified Cases).
 */
export async function fetchPublicBootstrapData(): Promise<PublicBootstrapPayload> {
  const result: PublicBootstrapPayload = { cloudInitialized: false };
  try {
    const manifestSnap = await getDoc(doc(db, 'sync_manifest', 'state'));
    knownIds.syncManifest = manifestSnap.exists();
    result.cloudInitialized = manifestSnap.exists();
  } catch {
    result.cloudInitialized = false;
  }

  const [
    settingsRes,
    logosRes,
    mediaRes,
    kabRes,
    kecRes,
    kelRes,
    pkmRes,
    publicCasesRes,
  ] = await Promise.allSettled([
    getDoc(doc(db, 'app_settings', 'global')),
    getDocs(query(collection(db, 'portal_logos'), limit(150))),
    getDocs(
      query(
        collection(db, 'media_items'),
        orderBy('date', 'desc'),
        orderBy(documentId()),
        limit(50)
      )
    ),
    getDocs(query(collection(db, 'kabupaten_kota'), limit(50))),
    getDocs(query(collection(db, 'wilayah_kecamatan'), limit(100))),
    getDocs(query(collection(db, 'wilayah_kelurahan'), limit(500))),
    getDocs(query(collection(db, 'puskesmas'), limit(150))),
    getDocs(
      query(
        collection(db, 'public_cases'),
        orderBy('updatedAt', 'desc'),
        orderBy(documentId()),
        limit(100)
      )
    ),
  ]);

  if (settingsRes.status === 'fulfilled' && settingsRes.value.exists()) {
    knownIds.appSettings = true;
    result.systemSettings = mergeSystemSettings(
      settingsRes.value.data() as Partial<SystemSettings>
    );
  }

  if (logosRes.status === 'fulfilled') {
    const logos: Record<string, string> = {};
    knownIds.portalLogos.clear();
    logosRes.value.docs.forEach((docSnap) => {
      knownIds.portalLogos.add(docSnap.id);
      const d = docSnap.data();
      if (typeof d.imageUrl === 'string' && d.imageUrl) {
        logos[String(d.scopeKey || docSnap.id)] = d.imageUrl;
      }
    });
    if (result.cloudInitialized || Object.keys(logos).length > 0) {
      result.portalLogos = logos;
    }
  }

  if (mediaRes.status === 'fulfilled') {
    knownIds.media.clear();
    const items = mediaRes.value.docs.map((docSnap) => {
      knownIds.media.add(docSnap.id);
      return mapMediaDoc(docSnap.id, docSnap.data());
    });
    if (result.cloudInitialized || items.length > 0) {
      result.mediaItems = items;
    }
  }

  if (kabRes.status === 'fulfilled') {
    knownIds.kabupatenKota.clear();
    const items = kabRes.value.docs.map((docSnap) => {
      knownIds.kabupatenKota.add(docSnap.id);
      return mapKabupatenDoc(docSnap.id, docSnap.data());
    });
    if (result.cloudInitialized && items.length > 0) {
      result.kabupatenKota = items;
    }
  }

  if (kecRes.status === 'fulfilled') {
    knownIds.kecamatan.clear();
    const items = kecRes.value.docs.map((docSnap) => {
      knownIds.kecamatan.add(docSnap.id);
      return mapKecamatanDoc(docSnap.id, docSnap.data());
    });
    if (result.cloudInitialized && items.length > 0) {
      result.kecamatan = items;
    }
  }

  if (kelRes.status === 'fulfilled') {
    knownIds.kelurahan.clear();
    const items = kelRes.value.docs.map((docSnap) => {
      knownIds.kelurahan.add(docSnap.id);
      return mapKelurahanDoc(docSnap.id, docSnap.data());
    });
    if (result.cloudInitialized && items.length > 0) {
      result.kelurahan = items;
    }
  }

  if (pkmRes.status === 'fulfilled') {
    knownIds.puskesmas.clear();
    const items = pkmRes.value.docs.map((docSnap) => {
      knownIds.puskesmas.add(docSnap.id);
      return mapPuskesmasDoc(docSnap.id, docSnap.data());
    });
    if (result.cloudInitialized && items.length > 0) {
      result.puskesmas = items;
    }
  }

  if (publicCasesRes.status === 'fulfilled') {
    knownIds.publicCases.clear();
    const items = publicCasesRes.value.docs.map((docSnap) => {
      knownIds.publicCases.add(docSnap.id);
      return mapPublicCaseDoc(docSnap.id, docSnap.data());
    });
    if (result.cloudInitialized && items.length > 0) {
      result.publicCases = items;
    }
  }

  if (result.cloudInitialized) {
    sessionCacheState.publicBootstrapAt = Date.now();
    sessionCacheState.publicBootstrapCloudInit = true;
  }

  return result;
}

const resolveInFlightMap = new Map<string, Promise<ResolvedFirebaseSession>>();

export async function resolveOrBootstrapFirebaseUser(
  user: User
): Promise<ResolvedFirebaseSession> {
  const existingPromise = resolveInFlightMap.get(user.uid);
  if (existingPromise) {
    return existingPromise;
  }
  const promise = resolveOrBootstrapFirebaseUserImpl(user).finally(() => {
    resolveInFlightMap.delete(user.uid);
  });
  resolveInFlightMap.set(user.uid, promise);
  return promise;
}

async function resolveOrBootstrapFirebaseUserImpl(
  user: User
): Promise<ResolvedFirebaseSession> {
  const email = (user.email ?? '').trim().toLowerCase();
  const isSynthetic = isSyntheticEmail(email);
  const usernameGuess = isSynthetic ? email.split('@')[0] : '';
  const isSuperAdminEmail =
    email === 'super_admin@sismonev-dbd.internal' ||
    (Boolean(user.emailVerified) && email === 'superadmin@dinkes.garutkab.go.id');
  const isBootstrappedAdmin =
    (Boolean(user.emailVerified) && email === BOOTSTRAPPED_ADMIN_EMAIL) ||
    isSuperAdminEmail;

  const userDocRef = doc(db, 'users', user.uid);
  const privateDocRef = doc(db, 'users', user.uid, 'private', 'info');
  const adminMarkerRef = doc(db, 'admins', user.uid);

  let isAdmin = isBootstrappedAdmin;
  if (!isAdmin) {
    try {
      const markerSnap = await getDoc(adminMarkerRef);
      if (markerSnap.exists()) {
        isAdmin = true;
      }
    } catch {
      isAdmin = false;
    }
  }

  // Look up optional Dinkes-provisioned invite for this email
  let inviteData: {
    role: UserRole;
    name: string;
    unitName: string;
    puskesmasId: string;
    kecamatanId: string;
    kabupatenKotaId: string;
    nip: string;
    phone: string;
  } | null = null;

  if (!isAdmin && email && !isSynthetic) {
    try {
      const inviteSnap = await getDoc(
        doc(db, 'account_invites', emailToInviteId(email))
      );
      if (inviteSnap.exists()) {
        const d = inviteSnap.data();
        const invRole: UserRole =
          d.role === 'rumah_sakit'
            ? 'rumah_sakit'
            : d.role === 'dinkes'
              ? 'puskesmas'
              : 'puskesmas';
        inviteData = {
          role: invRole,
          name: String(d.name || user.displayName || 'Petugas'),
          unitName: String(d.unitName || 'Unit Layanan'),
          puskesmasId: d.puskesmasId ? sanitizeOptionalId(String(d.puskesmasId)) : '',
          kecamatanId: d.kecamatanId ? sanitizeOptionalId(String(d.kecamatanId)) : '',
          kabupatenKotaId: d.kabupatenKotaId
            ? sanitizeOptionalId(String(d.kabupatenKotaId))
            : '',
          nip: d.nip ? String(d.nip) : '-',
          phone: d.phone ? String(d.phone) : '-',
        };
      }
    } catch {
      inviteData = null;
    }
  }

  let profileData: FirebaseUserProfile | null = null;
  let persistedPuskesmasId = '';
  try {
    const userSnap = await getDoc(userDocRef);
    if (userSnap.exists()) {
      const d = userSnap.data();
      persistedPuskesmasId = d.puskesmasId ? String(d.puskesmasId) : '';
      const docUsername = d.username ? String(d.username) : usernameGuess;
      const docEmail = d.email ? String(d.email) : (!isSynthetic ? email : '');
      const hasLinkedEmail =
        Boolean(d.hasLinkedEmail) || (!isSynthetic && Boolean(docEmail));
      profileData = {
        uid: String(d.uid || user.uid),
        displayName: String(
          d.displayName || user.displayName || docUsername || 'Petugas'
        ),
        role: isAdmin
          ? 'dinkes'
          : d.role === 'dinkes'
            ? 'dinkes'
            : d.role === 'rumah_sakit'
              ? 'rumah_sakit'
              : 'puskesmas',
        unitName: String(d.unitName || 'Unit Layanan'),
        username: docUsername,
        email: docEmail,
        hasLinkedEmail,
        puskesmasId: persistedPuskesmasId,
        kecamatanId: d.kecamatanId ? String(d.kecamatanId) : '',
        kabupatenKotaId: d.kabupatenKotaId ? String(d.kabupatenKotaId) : '',
      };
      if (isAdmin && d.role !== 'dinkes') {
        await updateDoc(userDocRef, {
          role: 'dinkes',
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }
      if (!profileData.puskesmasId && inviteData?.puskesmasId) {
        profileData = {
          ...profileData,
          role: inviteData.role,
          unitName: inviteData.unitName,
          puskesmasId: inviteData.puskesmasId,
          kecamatanId: inviteData.kecamatanId,
          kabupatenKotaId: inviteData.kabupatenKotaId,
        };
      }
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `users/${user.uid}`);
  }

  if (!profileData) {
    let invitePuskesmasExists = false;
    if (inviteData?.puskesmasId) {
      try {
        const pSnap = await getDoc(doc(db, 'puskesmas', inviteData.puskesmasId));
        invitePuskesmasExists = pSnap.exists();
      } catch {
        invitePuskesmasExists = false;
      }
    }

    const isSuperAdminUser = isBootstrappedAdmin;

    const createdProfile: FirebaseUserProfile = isSuperAdminUser
      ? {
          uid: user.uid,
          displayName: truncateNonEmpty(
            user.displayName || 'Super Administrator',
            120,
            'Super Administrator'
          ),
          username: usernameGuess || 'Super_Admin',
          role: 'dinkes',
          unitName: 'Dinas Kesehatan Kabupaten Garut (Super Admin Akses Penuh)',
          puskesmasId: '',
          kecamatanId: '',
          kabupatenKotaId: 'kab-3205',
          email: !isSynthetic ? email : '',
          hasLinkedEmail: !isSynthetic && Boolean(email),
        }
      : inviteData
        ? {
            uid: user.uid,
            displayName: truncateNonEmpty(
              user.displayName || inviteData.name,
              120,
              'Petugas'
            ),
            username: usernameGuess || email.split('@')[0],
            role: inviteData.role,
            unitName: truncateNonEmpty(inviteData.unitName, 160, 'Unit Layanan'),
            puskesmasId: invitePuskesmasExists ? inviteData.puskesmasId : '',
            kecamatanId: inviteData.kecamatanId,
            kabupatenKotaId: inviteData.kabupatenKotaId,
            email: !isSynthetic ? email : '',
            hasLinkedEmail: !isSynthetic && Boolean(email),
          }
        : {
            uid: user.uid,
            displayName: truncateNonEmpty(
              user.displayName || usernameGuess || email.split('@')[0] || 'Petugas',
              120,
              'Petugas'
            ),
            username: usernameGuess || email.split('@')[0],
            role: 'puskesmas',
            unitName: 'Unit Puskesmas',
            puskesmasId: '',
            kecamatanId: '',
            kabupatenKotaId: '',
            email: !isSynthetic ? email : '',
            hasLinkedEmail: !isSynthetic && Boolean(email),
          };

    try {
      await setDoc(userDocRef, {
        uid: sanitizeId(user.uid),
        displayName: createdProfile.displayName,
        username: createdProfile.username || '',
        role: createdProfile.role,
        unitName: truncateNonEmpty(createdProfile.unitName, 160, 'Unit'),
        puskesmasId: sanitizeOptionalId(createdProfile.puskesmasId),
        kecamatanId: sanitizeOptionalId(createdProfile.kecamatanId),
        kabupatenKotaId: sanitizeOptionalId(createdProfile.kabupatenKotaId),
        email: createdProfile.email || '',
        hasLinkedEmail: Boolean(createdProfile.hasLinkedEmail),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      profileData = createdProfile;
      persistedPuskesmasId = createdProfile.puskesmasId || '';
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}`);
    }
  }

  let privateData: FirebasePrivateInfo | null = null;
  try {
    const privSnap = await getDoc(privateDocRef);
    if (privSnap.exists()) {
      const p = privSnap.data();
      privateData = {
        uid: String(p.uid || user.uid),
        email: String(p.email || (!isSynthetic ? email : '')),
        username: p.username ? String(p.username) : usernameGuess,
        hasLinkedEmail: Boolean(p.hasLinkedEmail) || (!isSynthetic && Boolean(p.email)),
        nip: p.nip ? String(p.nip) : '-',
        phone: p.phone ? String(p.phone) : '-',
      };
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `users/${user.uid}/private/info`);
  }

  if (!privateData) {
    const cleanEmail = !isSynthetic && email ? truncateNonEmpty(email, 160) : '';
    const defaultNip = truncateBounded(inviteData?.nip, 40, '-');
    const defaultPhone = truncateBounded(inviteData?.phone, 32, '-');
    try {
      await setDoc(privateDocRef, {
        uid: sanitizeId(user.uid),
        username: profileData?.username || usernameGuess,
        email: cleanEmail,
        hasLinkedEmail: Boolean(cleanEmail),
        nip: defaultNip,
        phone: defaultPhone,
        updatedAt: serverTimestamp(),
      });
      privateData = {
        uid: user.uid,
        email: cleanEmail,
        username: profileData?.username || usernameGuess,
        hasLinkedEmail: Boolean(cleanEmail),
        nip: defaultNip,
        phone: defaultPhone,
      };
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.CREATE,
        `users/${user.uid}/private/info`
      );
    }
  }

  if (isAdmin) {
    try {
      const markerSnap = await getDoc(adminMarkerRef);
      if (!markerSnap.exists()) {
        await setDoc(adminMarkerRef, {
          uid: sanitizeId(user.uid),
          email: truncateBounded(
            profileData?.email || (!isSynthetic ? email : email),
            160,
            email
          ),
          username: profileData?.username || usernameGuess,
          grantedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `admins/${user.uid}`);
    }
  }

  return {
    firebaseUser: user,
    profile: profileData ?? {
      uid: user.uid,
      displayName: user.displayName || 'Petugas',
      role: 'puskesmas',
      unitName: 'Unit Layanan',
    },
    privateInfo: privateData ?? {
      uid: user.uid,
      email: !isSynthetic ? email : '',
      hasLinkedEmail: !isSynthetic && Boolean(email),
    },
    isAdmin,
    persistedPuskesmasId,
  };
}

export interface SignUpExtras {
  name?: string;
  role?: UserRole;
  unitName?: string;
  puskesmasId?: string;
  kecamatanId?: string;
  kabupatenKotaId?: string;
  nip?: string;
  phone?: string;
}

/**
 * Mendaftarkan akun baru hanya menggunakan username dan password
 * (tanpa mewajibkan alamat email saat pendaftaran awal).
 * Password dienkripsi dan di-hash aman oleh Firebase Authentication.
 */
export async function signUpWithUsernamePassword(
  username: string,
  password: string,
  extras?: SignUpExtras
): Promise<ResolvedFirebaseSession> {
  const cleanUsername = username.trim();
  if (cleanUsername.length < 3 || cleanUsername.length > 64) {
    throw new Error('Username harus terdiri dari 3 hingga 64 karakter.');
  }
  if (!/^[a-zA-Z0-9_-]+$/.test(cleanUsername)) {
    throw new Error(
      'Username hanya boleh berisi huruf, angka, garis bawah (_), atau tanda hubung (-).'
    );
  }
  if (password.length < 6) {
    throw new Error('Kata sandi minimal harus terdiri dari 6 karakter.');
  }

  const usernameLower = cleanUsername.toLowerCase();
  if (RESERVED_ADMIN_USERNAMES.has(usernameLower)) {
    throw new Error(
      `Username "${cleanUsername}" dicadangkan oleh sistem. Gunakan username lain atau masuk melalui form Login.`
    );
  }

  const usernameDocRef = doc(db, 'usernames', usernameLower);

  // 1. Buat akun di Firebase Auth menggunakan pemetaan email sintetis internal
  //    (Firebase Auth memastikan keunikan secara atomik tanpa pre-read publik ke /usernames)
  const authEmail = usernameToSyntheticEmail(cleanUsername);
  let cred: UserCredential;
  try {
    cred = await createUserWithEmailAndPassword(auth, authEmail, password);
  } catch (err: any) {
    if (err?.code === 'auth/email-already-in-use') {
      throw new Error(
        `Username "${cleanUsername}" sudah terdaftar. Silakan masuk melalui tab Login.`
      );
    }
    if (err?.code === 'auth/weak-password') {
      throw new Error('Kata sandi terlalu lemah. Gunakan minimal 6 karakter.');
    }
    if (err?.code === 'auth/operation-not-allowed') {
      throw new Error(
        'Metode pendaftaran Username/Password belum diaktifkan di Firebase Console → Authentication → Sign-in method (Email/Password).'
      );
    }
    if (err?.code === 'auth/unauthorized-domain') {
      const host =
        typeof window !== 'undefined' ? window.location.hostname : 'domain ini';
      throw new Error(
        `Domain "${host}" belum terdaftar di Firebase Authentication → Settings → Authorized domains.`
      );
    }
    throw new Error(err?.message || 'Gagal mendaftarkan akun baru.');
  }

  const user = cred.user;
  const displayName = truncateNonEmpty(
    extras?.name?.trim() || cleanUsername,
    120,
    cleanUsername
  );

  try {
    await updateProfile(user, { displayName });
  } catch {
    // optional
  }

  // 2. Pendaftaran mandiri dibatasi ke role fasilitas (puskesmas / rumah_sakit)
  const role: UserRole =
    extras?.role === 'rumah_sakit' ? 'rumah_sakit' : 'puskesmas';
  const unitName = truncateNonEmpty(
    extras?.unitName ||
      (role === 'rumah_sakit'
        ? 'Unit Rumah Sakit / Klinik'
        : 'Unit Puskesmas'),
    160,
    'Unit Layanan'
  );

  // Verifikasi puskesmasId ada di Firestore jika disertakan agar sesuai aturan security
  let validPuskesmasId = '';
  const requestedPkmId = extras?.puskesmasId
    ? sanitizeOptionalId(extras.puskesmasId)
    : '';
  if (requestedPkmId) {
    if (knownIds.puskesmas.has(requestedPkmId)) {
      validPuskesmasId = requestedPkmId;
    } else {
      const pkmSnap = await getDoc(doc(db, 'puskesmas', requestedPkmId)).catch(
        () => null
      );
      if (pkmSnap?.exists()) {
        validPuskesmasId = requestedPkmId;
      }
    }
  }

  // 3. Simpan pemetaan username, profil publik, dan info privat dalam satu atomic writeBatch
  const userDocRef = doc(db, 'users', user.uid);
  const privateDocRef = doc(db, 'users', user.uid, 'private', 'info');
  const signupBatch = writeBatch(db);

  signupBatch.set(userDocRef, {
    uid: user.uid,
    displayName,
    username: cleanUsername,
    role,
    unitName,
    puskesmasId: validPuskesmasId,
    kecamatanId: extras?.kecamatanId
      ? sanitizeOptionalId(extras.kecamatanId)
      : '',
    kabupatenKotaId: extras?.kabupatenKotaId
      ? sanitizeOptionalId(extras.kabupatenKotaId)
      : 'kab-3205',
    email: '',
    hasLinkedEmail: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  signupBatch.set(privateDocRef, {
    uid: user.uid,
    username: cleanUsername,
    email: '',
    hasLinkedEmail: false,
    nip: truncateBounded(extras?.nip, 40, '-'),
    phone: truncateBounded(extras?.phone, 32, '-'),
    updatedAt: serverTimestamp(),
  });
  signupBatch.set(usernameDocRef, {
    uid: user.uid,
    username: cleanUsername,
    createdAt: serverTimestamp(),
  });
  await signupBatch.commit();

  return resolveOrBootstrapFirebaseUser(user);
}

/**
 * Masuk menggunakan username atau email dan kata sandi.
 * Akun default seed (termasuk Super_Admin) otomatis diprovisikan ke Firebase Auth
 * pada login pertama apabila kredensial cocok persis dengan daftar seed resmi.
 */
export async function signInWithUsernamePassword(
  identifier: string,
  password: string
): Promise<ResolvedFirebaseSession> {
  const cleanId = identifier.trim();
  if (!cleanId) {
    throw new Error('Masukkan username atau alamat email.');
  }
  if (!password) {
    throw new Error('Masukkan kata sandi.');
  }

  const isEmail = cleanId.includes('@');
  const cleanLower = cleanId.toLowerCase();
  let authEmail = isEmail ? cleanLower : usernameToSyntheticEmail(cleanId);

  if (!isEmail && /^[a-z0-9_-]{1,80}$/.test(cleanLower)) {
    try {
      const unameSnap = await getDoc(doc(db, 'usernames', cleanLower));
      const mappedAuthEmail = unameSnap.data()?.authEmail;
      if (
        unameSnap.exists() &&
        typeof mappedAuthEmail === 'string' &&
        isSyntheticEmail(mappedAuthEmail)
      ) {
        authEmail = mappedAuthEmail.trim().toLowerCase();
      }
    } catch {
      // Fallback ke email sintetis standar
    }
  }

  let userCred: UserCredential;
  try {
    userCred = await signInWithEmailAndPassword(auth, authEmail, password);
  } catch (err: any) {
    const code = String(err?.code || '');

    if (code === 'auth/operation-not-allowed') {
      throw new Error(
        'Autentikasi Username/Password (Email/Password) belum diaktifkan di Firebase Console → Authentication → Sign-in method.'
      );
    }
    if (code === 'auth/unauthorized-domain') {
      const host =
        typeof window !== 'undefined' ? window.location.hostname : 'domain ini';
      throw new Error(
        `Domain "${host}" belum didaftarkan di Firebase Authentication → Settings → Authorized domains.`
      );
    }
    if (code === 'auth/network-request-failed') {
      throw new Error(
        'Gagal terhubung ke Firebase Authentication. Periksa koneksi internet Anda.'
      );
    }
    if (code === 'auth/too-many-requests') {
      throw new Error(
        'Terlalu banyak percobaan login gagal. Silakan tunggu beberapa saat lalu coba lagi.'
      );
    }

    // Jika akun default seed belum pernah dibuat di Firebase Auth, provisikan hanya jika username & password cocok persis
    const matchedSeed = !isEmail
      ? INITIAL_ACCOUNTS.find(
          (acc) =>
            acc.username?.toLowerCase() === cleanLower &&
            acc.password === password
        )
      : INITIAL_ACCOUNTS.find(
          (acc) =>
            acc.email.toLowerCase() === cleanLower &&
            acc.password === password
        );

    const canAutoProvisionSeed =
      matchedSeed &&
      (code === 'auth/user-not-found' || code === 'auth/invalid-credential');

    if (canAutoProvisionSeed && matchedSeed) {
      const provisionAuthEmail = matchedSeed.username
        ? usernameToSyntheticEmail(matchedSeed.username)
        : matchedSeed.email.toLowerCase();
      try {
        userCred = await createUserWithEmailAndPassword(
          auth,
          provisionAuthEmail,
          password
        );
        const canonicalUsername = matchedSeed.username || cleanId;
        await updateProfile(userCred.user, {
          displayName: matchedSeed.name,
        }).catch(() => {});

        await setDoc(doc(db, 'usernames', canonicalUsername.toLowerCase()), {
          uid: userCred.user.uid,
          username: canonicalUsername,
          createdAt: serverTimestamp(),
        }).catch(() => {});

        // Provisikan profil Firestore sesuai data seed (non-admin cek eksistensi puskesmas terlebih dulu)
        const isSeedSuperAdmin =
          canonicalUsername.toLowerCase() === 'super_admin';
        let validPkmId = '';
        if (matchedSeed.puskesmasId && !isSeedSuperAdmin) {
          const pkmSnap = await getDoc(
            doc(db, 'puskesmas', matchedSeed.puskesmasId)
          ).catch(() => null);
          if (pkmSnap?.exists()) {
            validPkmId = matchedSeed.puskesmasId;
          }
        }

        if (!isSeedSuperAdmin) {
          const seedRole: UserRole =
            matchedSeed.role === 'rumah_sakit' ? 'rumah_sakit' : 'puskesmas';
          await setDoc(doc(db, 'users', userCred.user.uid), {
            uid: userCred.user.uid,
            displayName: truncateNonEmpty(matchedSeed.name, 120, 'Petugas'),
            username: canonicalUsername,
            role: seedRole,
            unitName: truncateNonEmpty(matchedSeed.unitName, 160, 'Unit'),
            puskesmasId: validPkmId,
            kecamatanId: sanitizeOptionalId(matchedSeed.kecamatanId),
            kabupatenKotaId: sanitizeOptionalId(matchedSeed.kabupatenKotaId),
            email: matchedSeed.email || '',
            hasLinkedEmail: Boolean(matchedSeed.email),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          await setDoc(doc(db, 'users', userCred.user.uid, 'private', 'info'), {
            uid: userCred.user.uid,
            username: canonicalUsername,
            email: matchedSeed.email || '',
            hasLinkedEmail: Boolean(matchedSeed.email),
            nip: truncateBounded(matchedSeed.nip, 40, '-'),
            phone: truncateBounded(matchedSeed.phone, 32, '-'),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (createErr: any) {
        if (createErr?.code === 'auth/email-already-in-use') {
          throw new Error('Username atau kata sandi tidak sesuai.');
        }
        throw new Error(
          createErr?.message || 'Username atau kata sandi tidak sesuai.'
        );
      }
    } else if (
      code === 'auth/wrong-password' ||
      code === 'auth/invalid-credential'
    ) {
      throw new Error('Username atau kata sandi tidak sesuai.');
    } else if (code === 'auth/user-not-found') {
      throw new Error(
        'Username belum terdaftar di Firebase Auth. Silakan daftar akun baru terlebih dahulu.'
      );
    } else {
      throw new Error(
        err?.message || 'Gagal masuk. Periksa username dan kata sandi Anda.'
      );
    }
  }

  return resolveOrBootstrapFirebaseUser(userCred.user);
}

/**
 * Menambahkan atau memperbarui alamat email ke profil akun pengguna di Cloud Firestore
 * (koleksi `users/{uid}` dan `users/{uid}/private/info`), serta menjaga agar akun
 * berbasis username sintetis tetap dapat masuk dengan username mereka.
 */
export async function linkOrUpdateEmailToAccount(
  realEmail: string
): Promise<{ ok: boolean; error?: string; message?: string }> {
  const cleanEmail = realEmail.trim().toLowerCase();
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(cleanEmail)) {
    return {
      ok: false,
      error: 'Format alamat email tidak valid (contoh: nama@domain.com).',
    };
  }
  if (isSyntheticEmail(cleanEmail)) {
    return {
      ok: false,
      error: 'Gunakan alamat email aktif yang sebenarnya (bukan domain internal).',
    };
  }

  const currentUser = auth.currentUser;
  if (!currentUser) {
    return {
      ok: false,
      error:
        'Sesi login Firebase belum aktif. Masuk kembali dengan username/password atau Google terlebih dahulu.',
    };
  }

  const uid = currentUser.uid;
  const authEmailLower = (currentUser.email || '').trim().toLowerCase();
  const isCurrentSynthetic = isSyntheticEmail(authEmailLower);
  const isCurrentBootstrappedAdmin =
    authEmailLower === 'super_admin@sismonev-dbd.internal' ||
    (Boolean(currentUser.emailVerified) &&
      (authEmailLower === BOOTSTRAPPED_ADMIN_EMAIL ||
        authEmailLower === 'superadmin@dinkes.garutkab.go.id'));

  try {
    const userDocRef = doc(db, 'users', uid);
    const privateDocRef = doc(db, 'users', uid, 'private', 'info');
    const adminRef = doc(db, 'admins', uid);

    const [userSnap, adminSnap] = await Promise.all([
      getDoc(userDocRef).catch(() => null),
      getDoc(adminRef).catch(() => null),
    ]);

    if (!userSnap?.exists()) {
      await resolveOrBootstrapFirebaseUser(currentUser);
    }

    const linkBatch = writeBatch(db);
    linkBatch.update(userDocRef, {
      email: cleanEmail,
      hasLinkedEmail: true,
      updatedAt: serverTimestamp(),
    });
    linkBatch.set(
      privateDocRef,
      {
        uid,
        email: cleanEmail,
        hasLinkedEmail: true,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    if (adminSnap?.exists()) {
      linkBatch.update(adminRef, { email: cleanEmail });
    }
    await linkBatch.commit();
  } catch (err: any) {
    return {
      ok: false,
      error: `Gagal menyimpan email ke Cloud Firestore: ${err?.message || String(err)}`,
    };
  }

  let authUpdated = false;
  if (!isCurrentSynthetic) {
    try {
      await updateEmail(currentUser, cleanEmail);
      authUpdated = true;
    } catch {
      // Tetap lanjut karena email berhasil ditautkan di profil Firestore
    }
  }

  const extraAdminHint =
    !isCurrentBootstrappedAdmin && cleanEmail === BOOTSTRAPPED_ADMIN_EMAIL
      ? ' Catatan: Penautan ini menyimpan email kontak di profil Firestore, tetapi otoritas Admin Cloud Firestore tetap menggunakan kredensial login Firebase Auth (gunakan tombol "Masuk Google Admin" atau akun "Super_Admin" untuk akses admin penuh).'
      : '';

  return {
    ok: true,
    message: authUpdated
      ? `Alamat email "${cleanEmail}" berhasil ditautkan ke profil database dan kredensial Firebase.`
      : `Alamat email "${cleanEmail}" berhasil ditautkan ke profil akun Anda di Cloud Firestore.${extraAdminHint}`,
  };
}

export async function changeFirebasePasswordForCurrentUser(payload: {
  currentPassword: string;
  newPassword: string;
  skipCurrentPasswordIfUnset?: boolean;
}): Promise<{ ok: boolean; error?: string }> {
  const user = auth.currentUser;
  if (!user) {
    return { ok: false, error: 'Sesi Firebase tidak aktif.' };
  }
  if (!user.email) {
    return {
      ok: false,
      error: 'Akun Firebase Auth belum memiliki alamat email autentikasi.',
    };
  }
  if (payload.newPassword.length < 6) {
    return {
      ok: false,
      error: 'Kata sandi baru minimal harus 6 karakter.',
    };
  }

  const hasPasswordProvider = user.providerData.some(
    (p) => p.providerId === 'password'
  );
  const hasGoogleProvider = user.providerData.some(
    (p) => p.providerId === 'google.com'
  );

  // Jika login melalui Google dan belum memiliki penyedia kata sandi, tautkan kata sandi baru langsung
  if (!hasPasswordProvider) {
    const cred = EmailAuthProvider.credential(user.email, payload.newPassword);
    try {
      await linkWithCredential(user, cred);
      await user.reload().catch(() => {});
      return { ok: true };
    } catch (err: any) {
      if (err?.code === 'auth/requires-recent-login') {
        try {
          await reauthenticateWithPopup(user, googleProvider);
          await linkWithCredential(user, cred);
          await user.reload().catch(() => {});
          return { ok: true };
        } catch (reauthErr: any) {
          return {
            ok: false,
            error:
              reauthErr?.message ||
              'Gagal memverifikasi ulang akun Google sebelum membuat kata sandi baru.',
          };
        }
      }
      if (
        err?.code === 'auth/provider-already-linked' ||
        err?.code === 'auth/credential-already-in-use'
      ) {
        try {
          await updatePassword(user, payload.newPassword);
          await user.reload().catch(() => {});
          return { ok: true };
        } catch (updErr: any) {
          return {
            ok: false,
            error: updErr?.message || 'Gagal memperbarui kata sandi Firebase Auth.',
          };
        }
      }
      return {
        ok: false,
        error: err?.message || 'Gagal menautkan kata sandi baru ke akun Firebase Auth.',
      };
    }
  }

  // Sudah memiliki penyedia Email/Password
  try {
    if (!payload.skipCurrentPasswordIfUnset) {
      if (!payload.currentPassword) {
        return { ok: false, error: 'Masukkan kata sandi saat ini.' };
      }
      const cred = EmailAuthProvider.credential(
        user.email,
        payload.currentPassword
      );
      await reauthenticateWithCredential(user, cred);
    }
    await updatePassword(user, payload.newPassword);
    await user.reload().catch(() => {});
    return { ok: true };
  } catch (err: any) {
    if (
      err?.code === 'auth/requires-recent-login' &&
      hasGoogleProvider
    ) {
      try {
        await reauthenticateWithPopup(user, googleProvider);
        await updatePassword(user, payload.newPassword);
        await user.reload().catch(() => {});
        return { ok: true };
      } catch (reauthErr: any) {
        return {
          ok: false,
          error:
            reauthErr?.message ||
            'Gagal memverifikasi ulang akun Google sebelum mengganti kata sandi.',
        };
      }
    }
    if (
      err?.code === 'auth/wrong-password' ||
      err?.code === 'auth/invalid-credential'
    ) {
      return {
        ok: false,
        error: 'Kata sandi saat ini tidak sesuai.',
      };
    }
    if (err?.code === 'auth/requires-recent-login') {
      return {
        ok: false,
        error:
          'Demi keamanan, silakan keluar lalu login ulang atau ubah melalui Profil Dinkes dengan memasukkan kata sandi saat ini.',
      };
    }
    return {
      ok: false,
      error: err?.message || 'Gagal memperbarui kata sandi Firebase Auth.',
    };
  }
}

export async function updateFirebaseAccountPassword(
  newPassword: string
): Promise<{ ok: boolean; error?: string }> {
  return changeFirebasePasswordForCurrentUser({
    currentPassword: '',
    newPassword,
    skipCurrentPasswordIfUnset: true,
  });
}

export async function signInWithGoogleAccount(): Promise<ResolvedFirebaseSession> {
  const credential = await signInWithPopup(auth, googleProvider);
  if (!credential.user.emailVerified || !credential.user.email) {
    throw new Error('Akun Google belum memiliki email terverifikasi.');
  }
  return resolveOrBootstrapFirebaseUser(credential.user);
}

export async function signOutFirebase(): Promise<void> {
  resetKnownFirestoreIds();
  await signOut(auth);
}

interface BatchWriteOp {
  ref: DocumentReference;
  data: Record<string, unknown>;
  mode?: 'set' | 'update';
}

async function commitChunkedBatchSets(
  ops: BatchWriteOp[],
  chunkSize = 200
): Promise<void> {
  for (let i = 0; i < ops.length; i += chunkSize) {
    const slice = ops.slice(i, i + chunkSize);
    const batch = writeBatch(db);
    slice.forEach((op) => {
      if (op.mode === 'update') {
        batch.update(op.ref, op.data);
      } else {
        batch.set(op.ref, op.data);
      }
    });
    await batch.commit();
  }
}

/**
 * Seeds Cloud Firestore once when an Admin signs in on an uninitialized database
 * (no `/sync_manifest/state` doc yet), or when Admin explicitly resets data.
 */
export async function seedInitialFirestoreIfNeeded(
  session: ResolvedFirebaseSession,
  payload: SeedSnapshotPayload,
  forceOverwrite = false
): Promise<boolean> {
  if (!session.isAdmin) return false;
  const currentAuthUser = auth.currentUser;
  if (!currentAuthUser || currentAuthUser.uid !== session.firebaseUser.uid) {
    throw new Error(
      'Sesi autentikasi Firebase belum siap atau tidak cocok. Silakan masuk ulang sebelum sinkronisasi database.'
    );
  }
  await currentAuthUser.getIdToken(true);
  const rawUid = currentAuthUser.uid;
  const uid = sanitizeId(rawUid);

  // Pastikan marker admin & profil user sudah tercatat sebelum operasi seeding
  const authEmail = (currentAuthUser.email ?? '').trim().toLowerCase();
  const isBootstrappedAuth =
    authEmail === 'super_admin@sismonev-dbd.internal' ||
    (Boolean(currentAuthUser.emailVerified) &&
      (authEmail === BOOTSTRAPPED_ADMIN_EMAIL ||
        authEmail === 'superadmin@dinkes.garutkab.go.id'));

  if (isBootstrappedAuth) {
    try {
      const adminRef = doc(db, 'admins', rawUid);
      const adminSnap = await getDoc(adminRef);
      if (!adminSnap.exists()) {
        await setDoc(adminRef, {
          uid,
          email: truncateBounded(session.profile.email || authEmail, 160, authEmail),
          username: session.profile.username || 'Super_Admin',
          grantedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `admins/${rawUid}`);
    }
  }

  const manifestRef = doc(db, 'sync_manifest', 'state');
  let manifestExists = false;
  let manifestVersion = 1;
  try {
    const manifestSnap = await getDoc(manifestRef);
    if (manifestSnap.exists()) {
      manifestExists = true;
      manifestVersion = Number(manifestSnap.data()?.seededVersion) || 1;
      knownIds.syncManifest = true;
      if (!forceOverwrite) {
        return false;
      }
    }
  } catch {
    // Proceed if check fails cleanly
  }

  const casesToSeed =
    payload.cases.length > 0 || manifestExists ? payload.cases : INITIAL_CASES;

  // Batch Stage 1: Master Wilayah & Puskesmas (required for cross-collection exists rules)
  try {
    const stage1Ops: BatchWriteOp[] = [];

    payload.kabupatenKota.forEach((kab) => {
      const docId = sanitizeId(kab.id);
      stage1Ops.push({
        ref: doc(db, 'kabupaten_kota', docId),
        data: { id: docId, ...buildKabupatenFirestoreFields({ ...kab, id: docId }) },
      });
      knownIds.kabupatenKota.add(docId);
    });

    payload.kecamatan.forEach((kec) => {
      const docId = sanitizeId(kec.id);
      stage1Ops.push({
        ref: doc(db, 'wilayah_kecamatan', docId),
        data: { id: docId, ...buildKecamatanFirestoreFields({ ...kec, id: docId }) },
      });
      knownIds.kecamatan.add(docId);
    });

    payload.puskesmas.forEach((pkm) => {
      const docId = sanitizeId(pkm.id);
      stage1Ops.push({
        ref: doc(db, 'puskesmas', docId),
        data: { id: docId, ...buildPuskesmasFirestoreFields({ ...pkm, id: docId }) },
      });
      knownIds.puskesmas.add(docId);
    });

    payload.kelurahan.forEach((kel) => {
      const docId = sanitizeId(kel.id);
      stage1Ops.push({
        ref: doc(db, 'wilayah_kelurahan', docId),
        data: {
          id: docId,
          ...buildKelurahanFirestoreFields({ ...kel, id: docId }, true),
        },
      });
      knownIds.kelurahan.add(docId);
    });

    await commitChunkedBatchSets(stage1Ops);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'seed_stage1');
  }

  // Client-side mirror of isValidDbdCase rule checks (zero PII returned in diagnostic string)
  const diagnoseCasePayloadViolation = (
    d: Record<string, unknown>,
    expectedId: string,
    expectedUid: string
  ): string => {
    const idRe = /^[a-zA-Z0-9_-]+$/;
    const optIdRe = /^[a-zA-Z0-9_-]*$/;
    const reqKeys = [
      'id', 'noRegister', 'nik', 'namaPasien', 'umur', 'jenisKelamin',
      'alamat', 'rtRw', 'kabupatenKotaId', 'kecamatanId', 'kelurahanId',
      'puskesmasId', 'faskesPerawat', 'tanggalSakit', 'tanggalMasukFaskes',
      'tanggalLapor', 'mingguEpidemiologi', 'tahun', 'diagnosis',
      'statusAkhir', 'lab', 'pe', 'verificationStatus',
      'reportedByUserId', 'reportedByName', 'createdAt', 'updatedAt',
    ];
    const allowedKeys = new Set([
      'id', 'noRegister', 'nik', 'namaPasien', 'tanggalLahir', 'umur',
      'kelompokUsia', 'jenisKelamin', 'alamat', 'rtRw',
      'kabupatenKotaId', 'kecamatanId', 'kelurahanId', 'puskesmasId',
      'statusPerawatan', 'tipeFaskesPerawat', 'faskesPerawatId',
      'faskesPerawat', 'tanggalSakit', 'tanggalMasukFaskes', 'tanggalLapor',
      'isBackdate', 'backdateProposedDate', 'backdateReason', 'backdateStatus',
      'mingguEpidemiologi', 'tahun', 'caseCategories', 'categoryDiagnoses',
      'diagnosis', 'statusAkhir', 'tanggalAkhirPemantauan',
      'monitoringStatus', 'monitoringLogs', 'lab', 'pe',
      'verificationStatus', 'verificationNote', 'verifiedBy', 'verifiedAt',
      'isKlbFlag', 'catatan', 'reportedByUserId', 'reportedByName',
      'createdAt', 'updatedAt',
    ]);
    const lab = (d.lab && typeof d.lab === 'object' ? d.lab : {}) as Record<string, unknown>;
    const pe = (d.pe && typeof d.pe === 'object' ? d.pe : {}) as Record<string, unknown>;
    const labReq = ['trombosit', 'hematokrit', 'ns1', 'igmIgg'];
    const labAllow = new Set([...labReq, 'chikungunyaIgm', 'chikungunyaPcr', 'malariaRdt', 'malariaMikroskopis']);
    const peReq = ['statusPe', 'rumahDiperiksa', 'rumahPositifJentik', 'abj', 'tindakLanjut'];
    const peAllow = new Set([
      'statusPe', 'tanggalPe', 'rumahDiperiksa', 'rumahPositifJentik',
      'abj', 'tindakLanjut', 'kepalaKeluarga', 'noKk', 'noKkBelumDiketahui',
      'petugasPe', 'jumlahPenderitaDemam', 'jumlahSuspekTambahan',
      'kontainerDiperiksa', 'kontainerPositif', 'hi', 'ci', 'bi',
      'jenisTpaPositif', 'daftarSuspek', 'daftarRumah', 'kesimpulanPe',
    ]);
    const labStatuses = ['Positif', 'Negatif', 'Belum Diperiksa'];
    const malariaStatuses = ['Belum Diperiksa', 'Negatif', 'Positif P. falciparum', 'Positif P. vivax', 'Positif Mix'];
    const missingReq = reqKeys.filter((k) => !(k in d));
    const extraKeys = Object.keys(d).filter((k) => !allowedKeys.has(k));
    const checks: Array<[string, boolean]> = [
      ['reqKeys', missingReq.length === 0],
      ['extraKeys', extraKeys.length === 0],
      ['id_match', d.id === expectedId && typeof d.id === 'string' && idRe.test(d.id)],
      ['uid_match', d.reportedByUserId === expectedUid && typeof d.reportedByUserId === 'string' && idRe.test(d.reportedByUserId)],
      ['noReg', typeof d.noRegister === 'string' && d.noRegister.length >= 1 && d.noRegister.length <= 64],
      ['nik', typeof d.nik === 'string' && d.nik.length >= 1 && d.nik.length <= 32],
      ['nama', typeof d.namaPasien === 'string' && d.namaPasien.length >= 1 && d.namaPasien.length <= 120],
      ['tglLahir', d.tanggalLahir === undefined || (typeof d.tanggalLahir === 'string' && d.tanggalLahir.length <= 20)],
      ['jk', d.jenisKelamin === 'L' || d.jenisKelamin === 'P'],
      ['umur', typeof d.umur === 'number' && d.umur >= 0 && d.umur <= 150],
      ['kelUsia', d.kelompokUsia === undefined || (typeof d.kelompokUsia === 'string' && d.kelompokUsia.length <= 32)],
      ['alamat', typeof d.alamat === 'string' && d.alamat.length >= 1 && d.alamat.length <= 300],
      ['rtRw', typeof d.rtRw === 'string' && d.rtRw.length <= 24],
      ['kab', typeof d.kabupatenKotaId === 'string' && idRe.test(d.kabupatenKotaId)],
      ['kec', typeof d.kecamatanId === 'string' && idRe.test(d.kecamatanId)],
      ['kel', typeof d.kelurahanId === 'string' && idRe.test(d.kelurahanId)],
      ['pkm', typeof d.puskesmasId === 'string' && idRe.test(d.puskesmasId)],
      ['statusPerawatan', d.statusPerawatan === undefined || ['Rawat Jalan', 'Rawat Inap'].includes(String(d.statusPerawatan))],
      ['tipeFaskes', d.tipeFaskesPerawat === undefined || ['Puskesmas DTP', 'Rumah Sakit', ''].includes(String(d.tipeFaskesPerawat))],
      ['faskesId', d.faskesPerawatId === undefined || (typeof d.faskesPerawatId === 'string' && optIdRe.test(d.faskesPerawatId))],
      ['faskes', typeof d.faskesPerawat === 'string' && d.faskesPerawat.length >= 1 && d.faskesPerawat.length <= 160],
      ['tglSakit', typeof d.tanggalSakit === 'string' && d.tanggalSakit.length >= 8 && d.tanggalSakit.length <= 20],
      ['tglMasuk', typeof d.tanggalMasukFaskes === 'string' && d.tanggalMasukFaskes.length >= 8 && d.tanggalMasukFaskes.length <= 20],
      ['tglLapor', typeof d.tanggalLapor === 'string' && d.tanggalLapor.length >= 8 && d.tanggalLapor.length <= 20],
      ['isBackdate', d.isBackdate === undefined || typeof d.isBackdate === 'boolean'],
      ['bdPropDate', d.backdateProposedDate === undefined || (typeof d.backdateProposedDate === 'string' && d.backdateProposedDate.length <= 20)],
      ['bdReason', d.backdateReason === undefined || (typeof d.backdateReason === 'string' && d.backdateReason.length <= 200)],
      ['backdateStatus', d.backdateStatus === undefined || ['Menunggu Persetujuan Dinkes', 'Disetujui', 'Ditolak', ''].includes(String(d.backdateStatus))],
      ['epi', typeof d.mingguEpidemiologi === 'number' && d.mingguEpidemiologi >= 1 && d.mingguEpidemiologi <= 53],
      ['tahun', typeof d.tahun === 'number' && d.tahun >= 2000 && d.tahun <= 2100],
      ['diag', ['DD', 'DBD', 'SSD', 'Suspek'].includes(String(d.diagnosis))],
      ['statusAkhir', ['Dirawat', 'Sembuh', 'Meninggal'].includes(String(d.statusAkhir))],
      ['tglAkhir', d.tanggalAkhirPemantauan === undefined || (typeof d.tanggalAkhirPemantauan === 'string' && d.tanggalAkhirPemantauan.length <= 20)],
      ['monStatus', d.monitoringStatus === undefined || ['Aktif Dipantau', 'Selesai Pemantauan'].includes(String(d.monitoringStatus))],
      ['monLogs', d.monitoringLogs === undefined || (Array.isArray(d.monitoringLogs) && d.monitoringLogs.length <= 60 && (d.monitoringLogs.length === 0 || (typeof d.monitoringLogs[0] === 'object' && d.monitoringLogs[0] !== null)))],
      ['verif', ['Menunggu Verifikasi', 'Terverifikasi', 'Perlu Revisi'].includes(String(d.verificationStatus))],
      ['klb', d.isKlbFlag === undefined || typeof d.isKlbFlag === 'boolean'],
      ['repName', typeof d.reportedByName === 'string' && d.reportedByName.length >= 1 && d.reportedByName.length <= 120],
      ['catatan', d.catatan === undefined || (typeof d.catatan === 'string' && d.catatan.length <= 500)],
      ['verNote', d.verificationNote === undefined || (typeof d.verificationNote === 'string' && d.verificationNote.length <= 500)],
      ['verBy', d.verifiedBy === undefined || (typeof d.verifiedBy === 'string' && d.verifiedBy.length <= 120)],
      ['verAt', d.verifiedAt === undefined || (typeof d.verifiedAt === 'string' && d.verifiedAt.length <= 32)],
      ['cat', d.caseCategories === undefined || (Array.isArray(d.caseCategories) && d.caseCategories.length <= 3 && d.caseCategories.every((x) => ['Dengue', 'Chikungunya', 'Malaria'].includes(String(x))))],
      ['catDiag', d.categoryDiagnoses === undefined || (typeof d.categoryDiagnoses === 'object' && d.categoryDiagnoses !== null && !Array.isArray(d.categoryDiagnoses) && Object.keys(d.categoryDiagnoses).length <= 5)],
      ['labKeys', labReq.every((k) => k in lab) && Object.keys(lab).every((k) => labAllow.has(k))],
      ['labVals', typeof lab.trombosit === 'number' && lab.trombosit >= 0 && lab.trombosit <= 2000000 && typeof lab.hematokrit === 'number' && lab.hematokrit >= 0 && lab.hematokrit <= 100 && labStatuses.includes(String(lab.ns1)) && labStatuses.includes(String(lab.igmIgg)) && (lab.chikungunyaIgm === undefined || labStatuses.includes(String(lab.chikungunyaIgm))) && (lab.chikungunyaPcr === undefined || labStatuses.includes(String(lab.chikungunyaPcr))) && (lab.malariaRdt === undefined || labStatuses.includes(String(lab.malariaRdt))) && (lab.malariaMikroskopis === undefined || malariaStatuses.includes(String(lab.malariaMikroskopis)))],
      ['peKeys', peReq.every((k) => k in pe) && Object.keys(pe).every((k) => peAllow.has(k))],
      ['peVals', ['Sudah PE', 'Belum PE'].includes(String(pe.statusPe)) && (pe.tanggalPe === undefined || (typeof pe.tanggalPe === 'string' && pe.tanggalPe.length <= 20)) && typeof pe.rumahDiperiksa === 'number' && pe.rumahDiperiksa >= 0 && pe.rumahDiperiksa <= 100000 && typeof pe.rumahPositifJentik === 'number' && pe.rumahPositifJentik >= 0 && pe.rumahPositifJentik <= 100000 && typeof pe.abj === 'number' && pe.abj >= 0 && pe.abj <= 100 && Array.isArray(pe.tindakLanjut) && pe.tindakLanjut.length <= 4 && pe.tindakLanjut.every((t) => ['PSN 3M Plus', 'Larvasidasi', 'Fogging Fokus', 'Penyuluhan'].includes(String(t))) && (pe.kesimpulanPe === undefined || (typeof pe.kesimpulanPe === 'string' && pe.kesimpulanPe.length <= 300))],
      ['timestamps', Boolean(d.createdAt) && Boolean(d.updatedAt)],
    ];
    const failed = checks.filter(([, ok]) => !ok).map(([name]) => name);
    return failed.length > 0 ? failed.join(',') : 'none';
  };

  // Batch Stage 2: Commit each collection in small deduplicated batches for clear diagnostics & rule-budget safety
  const commitStage2Collection = async (
    label: string,
    ops: Array<BatchWriteOp & { docId?: string; createData?: Record<string, unknown> }>
  ): Promise<void> => {
    if (ops.length === 0) return;
    const chunkSize = label === 'cases' ? 1 : label === 'public_cases' ? 3 : 10;
    try {
      await commitChunkedBatchSets(ops, chunkSize);
    } catch {
      const updateCount = ops.filter((o) => o.mode === 'update').length;
      const setCount = ops.length - updateCount;
      // Fall back to per-document execution to auto-repair legacy update conflicts or pinpoint exact failing docId
      for (const op of ops) {
        const opId = op.docId || op.ref.id;
        const opMode = op.mode || 'set';
        try {
          if (opMode === 'update') {
            await updateDoc(op.ref, op.data);
          } else {
            await setDoc(op.ref, op.data);
          }
        } catch (singleErr) {
          if (opMode === 'update' && op.createData) {
            try {
              await deleteDoc(op.ref);
              await setDoc(op.ref, op.createData);
              continue;
            } catch (repairErr) {
              handleFirestoreError(
                repairErr,
                OperationType.WRITE,
                `seed_stage2/${label}/${opId}:repair`
              );
            }
          }
          let existsOnServer = false;
          if (opMode === 'set') {
            const snap = await getDoc(op.ref).catch(() => null);
            existsOnServer = Boolean(snap?.exists());
            if (existsOnServer) {
              try {
                await deleteDoc(op.ref);
                await setDoc(op.ref, op.data);
                continue;
              } catch (recreateErr) {
                handleFirestoreError(
                  recreateErr,
                  OperationType.WRITE,
                  `seed_stage2/${label}/${opId}:recreate`
                );
              }
            }
          }
          const ruleDiag =
            label === 'cases'
              ? `[upd=${updateCount},set=${setCount},srv=${existsOnServer},bad=${diagnoseCasePayloadViolation(op.data, opId, session.firebaseUser.uid)}]`
              : `[upd=${updateCount},set=${setCount},srv=${existsOnServer}]`;
          handleFirestoreError(
            singleErr,
            OperationType.WRITE,
            `seed_stage2/${label}/${opId}:${opMode}${ruleDiag}`
          );
        }
      }
    }
  };

  const CASE_ALLOWED_KEYS = new Set([
    'id', 'noRegister', 'nik', 'namaPasien', 'tanggalLahir', 'umur',
    'kelompokUsia', 'jenisKelamin', 'alamat', 'rtRw',
    'kabupatenKotaId', 'kecamatanId', 'kelurahanId', 'puskesmasId',
    'statusPerawatan', 'tipeFaskesPerawat', 'faskesPerawatId',
    'faskesPerawat', 'tanggalSakit', 'tanggalMasukFaskes', 'tanggalLapor',
    'isBackdate', 'backdateProposedDate', 'backdateReason', 'backdateStatus',
    'mingguEpidemiologi', 'tahun', 'caseCategories', 'categoryDiagnoses',
    'diagnosis', 'statusAkhir', 'tanggalAkhirPemantauan',
    'monitoringStatus', 'monitoringLogs', 'lab', 'pe',
    'verificationStatus', 'verificationNote', 'verifiedBy', 'verifiedAt',
    'isKlbFlag', 'catatan', 'reportedByUserId', 'reportedByName',
    'createdAt', 'updatedAt',
  ]);
  const PUB_ALLOWED_KEYS = new Set([
    'id', 'kabupatenKotaId', 'kecamatanId', 'puskesmasId',
    'statusPerawatan', 'tipeFaskesPerawat', 'faskesPerawatId',
    'faskesPerawat', 'tanggalSakit', 'mingguEpidemiologi', 'tahun',
    'caseCategories', 'categoryDiagnoses', 'diagnosis', 'statusAkhir',
    'peStatus', 'peRumahDiperiksa', 'peAbj',
    'chikungunyaIgm', 'chikungunyaPcr', 'malariaRdt', 'malariaMikroskopis',
    'verificationStatus', 'isKlbFlag', 'reportedByUserId',
    'createdAt', 'updatedAt',
  ]);
  const MEDIA_ALLOWED_KEYS = new Set([
    'id', 'type', 'title', 'subtitle', 'description',
    'imageUrl', 'date', 'author', 'ownerId', 'createdAt', 'updatedAt',
  ]);

  const fetchDocsByIdChunks = async (
    colName: string,
    targetIds: string[]
  ): Promise<QueryDocumentSnapshot<DocumentData>[]> => {
    const uniqueIds = Array.from(new Set(targetIds.filter(Boolean)));
    const docs: QueryDocumentSnapshot<DocumentData>[] = [];
    for (let i = 0; i < uniqueIds.length; i += 30) {
      const chunk = uniqueIds.slice(i, i + 30);
      const snap = await getDocs(
        query(collection(db, colName), where(documentId(), 'in', chunk))
      );
      docs.push(...snap.docs);
    }
    return docs;
  };

  const targetCaseIds = casesToSeed.map((c) => sanitizeId(c.id));
  const targetMediaIds = payload.mediaItems.map((m) => sanitizeId(m.id));

  const [existingCaseDocs, existingPubDocs, existingMediaDocs] =
    await Promise.all([
      fetchDocsByIdChunks('cases', targetCaseIds),
      fetchDocsByIdChunks('public_cases', targetCaseIds),
      fetchDocsByIdChunks('media_items', targetMediaIds),
    ]);

  const existingCaseIds = new Set<string>();
  const staleRefsToDelete: ReturnType<typeof doc>[] = [];

  existingCaseDocs.forEach((docSnap) => {
    const d = docSnap.data();
    const hasOnlyAllowedKeys = Object.keys(d).every((k) => CASE_ALLOWED_KEYS.has(k));
    const isUpdatable =
      d.createdAt instanceof Timestamp &&
      d.id === docSnap.id &&
      typeof d.reportedByUserId === 'string' &&
      d.reportedByUserId.length > 0 &&
      typeof d.reportedByName === 'string' &&
      d.reportedByName.length > 0 &&
      typeof d.noRegister === 'string' &&
      d.noRegister.length > 0 &&
      hasOnlyAllowedKeys;
    if (isUpdatable) {
      existingCaseIds.add(docSnap.id);
    } else {
      staleRefsToDelete.push(docSnap.ref);
    }
  });

  const existingPubIds = new Set<string>();
  existingPubDocs.forEach((docSnap) => {
    const d = docSnap.data();
    const hasOnlyAllowedKeys = Object.keys(d).every((k) => PUB_ALLOWED_KEYS.has(k));
    const isUpdatable =
      d.createdAt instanceof Timestamp &&
      d.id === docSnap.id &&
      typeof d.reportedByUserId === 'string' &&
      d.reportedByUserId.length > 0 &&
      hasOnlyAllowedKeys;
    if (isUpdatable) {
      existingPubIds.add(docSnap.id);
    } else {
      staleRefsToDelete.push(docSnap.ref);
    }
  });

  const existingMediaIds = new Set<string>();
  existingMediaDocs.forEach((docSnap) => {
    const d = docSnap.data();
    const hasOnlyAllowedKeys = Object.keys(d).every((k) => MEDIA_ALLOWED_KEYS.has(k));
    const isUpdatable =
      d.createdAt instanceof Timestamp &&
      d.id === docSnap.id &&
      typeof d.ownerId === 'string' &&
      d.ownerId.length > 0 &&
      hasOnlyAllowedKeys;
    if (isUpdatable) {
      existingMediaIds.add(docSnap.id);
    } else {
      staleRefsToDelete.push(docSnap.ref);
    }
  });

  if (staleRefsToDelete.length > 0) {
    try {
      for (let i = 0; i < staleRefsToDelete.length; i += 20) {
        const batch = writeBatch(db);
        staleRefsToDelete.slice(i, i + 20).forEach((ref) => batch.delete(ref));
        await batch.commit();
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, 'seed_stage2/cleanup');
    }
  }

  // 2a. Cases + 2b. Public Cases
  const caseOpsMap = new Map<
    string,
    BatchWriteOp & { docId?: string; createData?: Record<string, unknown> }
  >();
  const pubCaseOpsMap = new Map<
    string,
    BatchWriteOp & { docId?: string; createData?: Record<string, unknown> }
  >();
  casesToSeed.forEach((c) => {
    const docId = sanitizeId(c.id);
    const caseFields = buildCaseFirestoreUpdatableFields({ ...c, id: docId }, true);
    const fullCaseData: Record<string, unknown> = {
      id: docId,
      noRegister: truncateNonEmpty(c.noRegister, 64, 'DBD-2026-0001'),
      reportedByUserId: rawUid,
      reportedByName: truncateNonEmpty(
        c.reportedByName || session.profile.displayName || 'Administrator',
        120,
        'Administrator'
      ),
      ...caseFields,
      createdAt: serverTimestamp(),
    };
    if (existingCaseIds.has(docId)) {
      caseOpsMap.set(docId, {
        docId,
        ref: doc(db, 'cases', docId),
        mode: 'update',
        data: caseFields,
        createData: fullCaseData,
      });
    } else {
      caseOpsMap.set(docId, {
        docId,
        ref: doc(db, 'cases', docId),
        mode: 'set',
        data: fullCaseData,
      });
    }
    knownIds.cases.add(docId);

    const pubFields = buildPublicCaseSummaryUpdatableFields(
      { ...c, id: docId },
      true
    );
    const fullPubData: Record<string, unknown> = {
      id: docId,
      reportedByUserId: rawUid,
      ...pubFields,
      createdAt: serverTimestamp(),
    };
    if (existingPubIds.has(docId)) {
      pubCaseOpsMap.set(docId, {
        docId,
        ref: doc(db, 'public_cases', docId),
        mode: 'update',
        data: pubFields,
        createData: fullPubData,
      });
    } else {
      pubCaseOpsMap.set(docId, {
        docId,
        ref: doc(db, 'public_cases', docId),
        mode: 'set',
        data: fullPubData,
      });
    }
    knownIds.publicCases.add(docId);
  });

  await commitStage2Collection('cases', Array.from(caseOpsMap.values()));
  await commitStage2Collection('public_cases', Array.from(pubCaseOpsMap.values()));

  // 2c. Media Items
  const mediaOpsMap = new Map<
    string,
    BatchWriteOp & { docId?: string; createData?: Record<string, unknown> }
  >();
  payload.mediaItems.forEach((m) => {
    const docId = sanitizeId(m.id);
    const mediaFields = buildMediaFirestoreFields({ ...m, id: docId });
    const fullMediaData: Record<string, unknown> = {
      id: docId,
      ownerId: uid,
      ...mediaFields,
      createdAt: serverTimestamp(),
    };
    if (existingMediaIds.has(docId)) {
      mediaOpsMap.set(docId, {
        docId,
        ref: doc(db, 'media_items', docId),
        mode: 'update',
        data: mediaFields,
        createData: fullMediaData,
      });
    } else {
      mediaOpsMap.set(docId, {
        docId,
        ref: doc(db, 'media_items', docId),
        mode: 'set',
        data: fullMediaData,
      });
    }
    knownIds.media.add(docId);
  });
  await commitStage2Collection('media_items', Array.from(mediaOpsMap.values()));

  // 2d. Officer Accounts + 2e. Account Invites
  const officerOpsMap = new Map<string, BatchWriteOp>();
  const inviteOpsMap = new Map<string, BatchWriteOp>();
  payload.accounts.forEach((acc) => {
    if (acc.id === session.firebaseUser.uid) return;
    if (isBootstrappedAuth && acc.id === 'usr-super-admin') return;
    const docId = sanitizeId(acc.id);
    officerOpsMap.set(docId, {
      ref: doc(db, 'officer_accounts', docId),
      data: {
        id: docId,
        ...buildOfficerAccountUpdatableFields(acc),
      },
    });
    knownIds.officerAccounts.add(docId);

    const inviteId = emailToInviteId(acc.email);
    inviteOpsMap.set(inviteId, {
      ref: doc(db, 'account_invites', inviteId),
      data: {
        id: inviteId,
        ...buildAccountInviteUpdatableFields(acc),
      },
    });
    knownIds.accountInvites.add(inviteId);
  });
  await commitStage2Collection(
    'officer_accounts',
    Array.from(officerOpsMap.values())
  );
  await commitStage2Collection(
    'account_invites',
    Array.from(inviteOpsMap.values())
  );

  // 2f. Portal Logos
  const logoOpsMap = new Map<string, BatchWriteOp>();
  Object.entries(payload.portalLogos).forEach(([scopeKey, imageUrl]) => {
    const trimmed = truncateBounded(imageUrl, 700_000, '');
    if (!trimmed) return;
    const cleanScope = sanitizeId(scopeKey, 'dinkes');
    logoOpsMap.set(cleanScope, {
      ref: doc(db, 'portal_logos', cleanScope),
      data: {
        scopeKey: cleanScope,
        imageUrl: trimmed,
        updatedByUid: uid,
        updatedAt: serverTimestamp(),
      },
    });
    knownIds.portalLogos.add(cleanScope);
  });
  await commitStage2Collection('portal_logos', Array.from(logoOpsMap.values()));

  // 2g. Global App Settings
  await commitStage2Collection('app_settings', [
    {
      ref: doc(db, 'app_settings', 'global'),
      data: buildAppSettingsFirestoreFields(payload.systemSettings, uid),
    },
  ]);
  knownIds.appSettings = true;

  // Stage 3: Finalize Cloud Manifest Singleton
  try {
    if (manifestExists) {
      await updateDoc(manifestRef, {
        seededVersion: Math.min(1000, manifestVersion + 1),
        seededByUid: uid,
        seededAt: serverTimestamp(),
      });
    } else {
      await setDoc(manifestRef, {
        id: 'state',
        seededVersion: 1,
        seededByUid: uid,
        seededAt: serverTimestamp(),
      });
    }
    knownIds.syncManifest = true;
    return true;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'sync_manifest/state');
  }
}

export interface FirestoreSyncCallbacks {
  onCloudInitialized: (initialized: boolean) => void;
  onCases: (items: DbdCase[], pagination: CasesPaginationCursor) => void;
  onKabupaten: (items: KabupatenKota[]) => void;
  onPuskesmas: (items: Puskesmas[]) => void;
  onKecamatan: (items: Kecamatan[]) => void;
  onKelurahan: (items: Kelurahan[]) => void;
  onMedia: (items: MediaContentItem[]) => void;
  onOfficerAccounts: (items: UserAccount[]) => void;
  onSystemSettings: (settings: SystemSettings) => void;
  onPortalLogos: (logos: Record<string, string>) => void;
  onError: (error: Error) => void;
}

function buildCasesConstraintsForSession(
  session: ResolvedFirebaseSession
): {
  primary: QueryConstraint[];
  referred: QueryConstraint[] | null;
} {
  const pkmId = session.persistedPuskesmasId || '';
  if (session.isAdmin) {
    return {
      primary: [orderBy('updatedAt', 'desc'), orderBy(documentId())],
      referred: null,
    };
  }
  if (session.profile.role === 'rumah_sakit' || !pkmId) {
    return {
      primary: [
        where('reportedByUserId', '==', session.firebaseUser.uid),
        orderBy('updatedAt', 'desc'),
        orderBy(documentId()),
      ],
      referred: pkmId
        ? [
            where('faskesPerawatId', '==', pkmId),
            orderBy('updatedAt', 'desc'),
            orderBy(documentId()),
          ]
        : null,
    };
  }
  return {
    primary: [
      where('puskesmasId', '==', pkmId),
      orderBy('updatedAt', 'desc'),
      orderBy(documentId()),
    ],
    referred: [
      where('faskesPerawatId', '==', pkmId),
      orderBy('updatedAt', 'desc'),
      orderBy(documentId()),
    ],
  };
}

/**
 * Loads reference & configuration collections ONCE per authenticated session
 * (replaces 8 persistent idle onSnapshot listeners, saving reads while keeping data fresh).
 */
export async function hydrateAuthenticatedCollections(
  session: ResolvedFirebaseSession,
  callbacks: FirestoreSyncCallbacks,
  forceRefreshReferences = false
): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== session.firebaseUser.uid) {
    return;
  }

  const pkmId = session.persistedPuskesmasId || '';
  const kabId = session.profile.kabupatenKotaId || '';

  const cacheWarm =
    !forceRefreshReferences &&
    sessionCacheState.publicBootstrapCloudInit &&
    Date.now() - sessionCacheState.publicBootstrapAt < 5 * 60 * 1000 &&
    knownIds.kabupatenKota.size > 0 &&
    knownIds.puskesmas.size > 0;

  if (!cacheWarm) {
    try {
      const manifestSnap = await getDoc(doc(db, 'sync_manifest', 'state'));
      knownIds.syncManifest = manifestSnap.exists();
      callbacks.onCloudInitialized(manifestSnap.exists());
    } catch {
      // Ignore transient manifest read failures
    }

    const pkmQuery = session.isAdmin
      ? query(collection(db, 'puskesmas'), limit(150))
      : kabId
        ? query(
            collection(db, 'puskesmas'),
            where('kabupatenKotaId', '==', kabId),
            orderBy('name', 'asc'),
            orderBy(documentId()),
            limit(150)
          )
        : pkmId
          ? query(collection(db, 'puskesmas'), where('id', '==', pkmId), limit(10))
          : null;

    const kabQuery = session.isAdmin
      ? query(collection(db, 'kabupaten_kota'), limit(50))
      : kabId
        ? query(collection(db, 'kabupaten_kota'), where('id', '==', kabId), limit(10))
        : null;

    const kecQuery = session.isAdmin
      ? query(collection(db, 'wilayah_kecamatan'), limit(100))
      : kabId
        ? query(
            collection(db, 'wilayah_kecamatan'),
            where('kabupatenKotaId', '==', kabId),
            orderBy('name', 'asc'),
            orderBy(documentId()),
            limit(100)
          )
        : null;

    const kelQuery = session.isAdmin
      ? query(collection(db, 'wilayah_kelurahan'), limit(500))
      : kabId
        ? query(
            collection(db, 'wilayah_kelurahan'),
            where('kabupatenKotaId', '==', kabId),
            orderBy('name', 'asc'),
            orderBy(documentId()),
            limit(500)
          )
        : pkmId
          ? query(
              collection(db, 'wilayah_kelurahan'),
              where('puskesmasId', '==', pkmId),
              orderBy('name', 'asc'),
              orderBy(documentId()),
              limit(200)
            )
          : null;

    const [
      settingsRes,
      logosRes,
      mediaRes,
      pkmRes,
      kabRes,
      kecRes,
      kelRes,
    ] = await Promise.allSettled([
      getDoc(doc(db, 'app_settings', 'global')),
      getDocs(query(collection(db, 'portal_logos'), limit(150))),
      getDocs(
        query(
          collection(db, 'media_items'),
          orderBy('date', 'desc'),
          orderBy(documentId()),
          limit(50)
        )
      ),
      pkmQuery ? getDocs(pkmQuery) : Promise.resolve(null),
      kabQuery ? getDocs(kabQuery) : Promise.resolve(null),
      kecQuery ? getDocs(kecQuery) : Promise.resolve(null),
      kelQuery ? getDocs(kelQuery) : Promise.resolve(null),
    ]);

    if (settingsRes.status === 'fulfilled' && settingsRes.value.exists()) {
      knownIds.appSettings = true;
      callbacks.onSystemSettings(
        mergeSystemSettings(settingsRes.value.data() as Partial<SystemSettings>)
      );
    }

    if (logosRes.status === 'fulfilled') {
      const nextIds = new Set<string>();
      const logos: Record<string, string> = {};
      logosRes.value.docs.forEach((docSnap) => {
        nextIds.add(docSnap.id);
        const d = docSnap.data();
        if (typeof d.imageUrl === 'string' && d.imageUrl) {
          logos[String(d.scopeKey || docSnap.id)] = d.imageUrl;
        }
      });
      knownIds.portalLogos = nextIds;
      if (knownIds.syncManifest || Object.keys(logos).length > 0) {
        callbacks.onPortalLogos(logos);
      }
    }

    if (mediaRes.status === 'fulfilled') {
      const nextIds = new Set<string>();
      const items = mediaRes.value.docs.map((docSnap) => {
        nextIds.add(docSnap.id);
        return mapMediaDoc(docSnap.id, docSnap.data());
      });
      knownIds.media = nextIds;
      if (knownIds.syncManifest || items.length > 0) {
        callbacks.onMedia(items);
      }
    }

    if (pkmRes.status === 'fulfilled' && pkmRes.value) {
      const nextIds = new Set<string>();
      const items = pkmRes.value.docs.map((docSnap) => {
        nextIds.add(docSnap.id);
        return mapPuskesmasDoc(docSnap.id, docSnap.data());
      });
      knownIds.puskesmas = nextIds;
      if (knownIds.syncManifest || items.length > 0) {
        callbacks.onPuskesmas(items);
      }
    }

    if (kabRes.status === 'fulfilled' && kabRes.value) {
      const nextIds = new Set<string>();
      const items = kabRes.value.docs.map((docSnap) => {
        nextIds.add(docSnap.id);
        return mapKabupatenDoc(docSnap.id, docSnap.data());
      });
      knownIds.kabupatenKota = nextIds;
      if (items.length > 0) {
        callbacks.onKabupaten(items);
      }
    }

    if (kecRes.status === 'fulfilled' && kecRes.value) {
      const nextIds = new Set<string>();
      const items = kecRes.value.docs.map((docSnap) => {
        nextIds.add(docSnap.id);
        return mapKecamatanDoc(docSnap.id, docSnap.data());
      });
      knownIds.kecamatan = nextIds;
      if (knownIds.syncManifest || items.length > 0) {
        callbacks.onKecamatan(items);
      }
    }

    if (kelRes.status === 'fulfilled' && kelRes.value) {
      const nextIds = new Set<string>();
      const items = kelRes.value.docs.map((docSnap) => {
        nextIds.add(docSnap.id);
        return mapKelurahanDoc(docSnap.id, docSnap.data());
      });
      knownIds.kelurahan = nextIds;
      if (knownIds.syncManifest || items.length > 0) {
        callbacks.onKelurahan(items);
      }
    }
  } else {
    callbacks.onCloudInitialized(true);
  }

  // Admin-only officer accounts roster (one-time fetch per login)
  if (session.isAdmin) {
    try {
      const offSnap = await getDocs(query(collection(db, 'officer_accounts'), limit(200)));
      const nextIds = new Set<string>();
      const items = offSnap.docs.map((docSnap) => {
        nextIds.add(docSnap.id);
        return mapOfficerAccountDoc(docSnap.id, docSnap.data());
      });
      knownIds.officerAccounts = nextIds;
      if (knownIds.syncManifest || items.length > 0) {
        callbacks.onOfficerAccounts(items);
      }
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.LIST, 'officer_accounts');
      } catch (thrown) {
        callbacks.onError(
          thrown instanceof Error ? thrown : new Error(String(thrown))
        );
      }
    }
  }
}

/**
 * Fetches the next cursor page of surveillance cases (50 docs per query) using startAfter().
 */
export async function fetchMoreCasesPage(
  session: ResolvedFirebaseSession,
  cursor: CasesPaginationCursor
): Promise<{
  cases: DbdCase[];
  nextCursor: CasesPaginationCursor;
}> {
  if (!auth.currentUser || auth.currentUser.uid !== session.firebaseUser.uid) {
    return { cases: [], nextCursor: cursor };
  }

  const { primary, referred } = buildCasesConstraintsForSession(session);
  const pageMap = new Map<string, DbdCase>();

  let nextPrimaryLastDoc = cursor.primaryLastDoc;
  let nextPrimaryHasMore = cursor.primaryHasMore;
  let nextReferredLastDoc = cursor.referredLastDoc;
  let nextReferredHasMore = cursor.referredHasMore;

  const tasks: Promise<void>[] = [];

  if (cursor.primaryHasMore && cursor.primaryLastDoc) {
    tasks.push(
      getDocs(
        query(
          collection(db, 'cases'),
          ...primary,
          startAfter(cursor.primaryLastDoc),
          limit(CASES_PAGE_SIZE)
        )
      ).then((snap) => {
        snap.docs.forEach((d) => {
          knownIds.cases.add(d.id);
          pageMap.set(d.id, mapCaseDocSnapshot(d.id, d.data()));
        });
        nextPrimaryLastDoc =
          snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : null;
        nextPrimaryHasMore = snap.docs.length === CASES_PAGE_SIZE;
      })
    );
  }

  if (referred && cursor.referredHasMore && cursor.referredLastDoc) {
    tasks.push(
      getDocs(
        query(
          collection(db, 'cases'),
          ...referred,
          startAfter(cursor.referredLastDoc),
          limit(CASES_PAGE_SIZE)
        )
      ).then((snap) => {
        snap.docs.forEach((d) => {
          knownIds.cases.add(d.id);
          pageMap.set(d.id, mapCaseDocSnapshot(d.id, d.data()));
        });
        nextReferredLastDoc =
          snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : null;
        nextReferredHasMore = snap.docs.length === CASES_PAGE_SIZE;
      })
    );
  }

  try {
    await Promise.all(tasks);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'cases/page');
  }

  return {
    cases: Array.from(pageMap.values()),
    nextCursor: {
      primaryLastDoc: nextPrimaryLastDoc,
      referredLastDoc: nextReferredLastDoc,
      primaryHasMore: nextPrimaryHasMore,
      referredHasMore: nextReferredHasMore,
      hasMore: nextPrimaryHasMore || nextReferredHasMore,
      totalCount: cursor.totalCount,
    },
  };
}

export function subscribeToFirestoreCollections(
  session: ResolvedFirebaseSession,
  callbacks: FirestoreSyncCallbacks
): () => void {
  if (!auth.currentUser || auth.currentUser.uid !== session.firebaseUser.uid) {
    return () => {};
  }

  let disposed = false;
  const unsubs: Unsubscribe[] = [];
  const reportAsyncError = (
    err: unknown,
    op: OperationType,
    path: string | null
  ) => {
    try {
      handleFirestoreError(err, op, path);
    } catch (thrown) {
      callbacks.onError(
        thrown instanceof Error ? thrown : new Error(String(thrown))
      );
    }
  };

  // 1. One-time hydration for reference, settings, logos, media, and officer accounts
  void hydrateAuthenticatedCollections(session, callbacks);

  // 2. Live real-time listener ONLY on the bounded first page of surveillance cases
  const { primary, referred } = buildCasesConstraintsForSession(session);
  const primaryMap = new Map<string, DbdCase>();
  const referredMap = new Map<string, DbdCase>();

  let primaryLastDoc: QueryDocumentSnapshot<DocumentData> | null = null;
  let referredLastDoc: QueryDocumentSnapshot<DocumentData> | null = null;
  let primaryHasMore = false;
  let referredHasMore = false;
  let totalCount: number | null = null;

  const emitCombinedCases = () => {
    if (disposed) return;
    const combined = new Map<string, DbdCase>();
    primaryMap.forEach((v, k) => combined.set(k, v));
    referredMap.forEach((v, k) => combined.set(k, v));
    combined.forEach((_, k) => knownIds.cases.add(k));
    const items = Array.from(combined.values());
    if (!session.isAdmin || knownIds.syncManifest || items.length > 0) {
      callbacks.onCases(items, {
        primaryLastDoc,
        referredLastDoc,
        primaryHasMore,
        referredHasMore,
        hasMore: primaryHasMore || referredHasMore,
        totalCount,
      });
    }
  };

  // Fetch exact case count via getCountFromServer without downloading docs
  void (async () => {
    try {
      const counts = await Promise.all([
        getCountFromServer(query(collection(db, 'cases'), ...primary)),
        referred
          ? getCountFromServer(query(collection(db, 'cases'), ...referred))
          : Promise.resolve(null),
      ]);
      if (disposed) return;
      totalCount =
        counts[0].data().count + (counts[1] ? counts[1].data().count : 0);
      emitCombinedCases();
    } catch {
      // Optional count badge
    }
  })();

  unsubs.push(
    onSnapshot(
      query(collection(db, 'cases'), ...primary, limit(CASES_PAGE_SIZE)),
      (snapshot) => {
        primaryMap.clear();
        snapshot.docs.forEach((docSnap) => {
          primaryMap.set(
            docSnap.id,
            mapCaseDocSnapshot(docSnap.id, docSnap.data())
          );
        });
        primaryLastDoc =
          snapshot.docs.length > 0
            ? snapshot.docs[snapshot.docs.length - 1]
            : null;
        primaryHasMore = snapshot.docs.length === CASES_PAGE_SIZE;
        emitCombinedCases();
      },
      (err) => reportAsyncError(err, OperationType.LIST, 'cases')
    )
  );

  if (referred) {
    unsubs.push(
      onSnapshot(
        query(collection(db, 'cases'), ...referred, limit(CASES_PAGE_SIZE)),
        (snapshot) => {
          referredMap.clear();
          snapshot.docs.forEach((docSnap) => {
            referredMap.set(
              docSnap.id,
              mapCaseDocSnapshot(docSnap.id, docSnap.data())
            );
          });
          referredLastDoc =
            snapshot.docs.length > 0
              ? snapshot.docs[snapshot.docs.length - 1]
              : null;
          referredHasMore = snapshot.docs.length === CASES_PAGE_SIZE;
          emitCombinedCases();
        },
        (err) => reportAsyncError(err, OperationType.LIST, 'cases/referred')
      )
    );
  }

  return () => {
    disposed = true;
    unsubs.forEach((unsub) => unsub());
  };
}

function isFirebaseWriteReady(): boolean {
  return Boolean(auth.currentUser);
}

export async function persistPuskesmasToFirestore(
  pkm: Puskesmas,
  forceCreate = false,
  isAdminActor = true
): Promise<void> {
  if (!isFirebaseWriteReady() || !auth.currentUser) return;
  const docId = sanitizeId(pkm.id);
  const ref = doc(db, 'puskesmas', docId);
  try {
    if (!forceCreate && knownIds.puskesmas.has(docId)) {
      await updateDoc(ref, buildPuskesmasFirestoreFields({ ...pkm, id: docId }));
    } else {
      const ownerId =
        !isAdminActor && pkm.facilityType === 'rs_klinik'
          ? auth.currentUser.uid
          : undefined;
      await setDoc(ref, buildPuskesmasCreateFields({ ...pkm, id: docId }, ownerId));
      knownIds.puskesmas.add(docId);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `puskesmas/${docId}`);
  }
}

export async function persistPuskesmasBatchToFirestore(
  pkmList: Puskesmas[],
  isAdminActor = true
): Promise<void> {
  if (!isFirebaseWriteReady() || !auth.currentUser || pkmList.length === 0) return;
  const ownerId = !isAdminActor ? auth.currentUser.uid : undefined;
  const ops: BatchWriteOp[] = pkmList.map((pkm) => {
    const docId = sanitizeId(pkm.id);
    knownIds.puskesmas.add(docId);
    return {
      ref: doc(db, 'puskesmas', docId),
      mode: 'set',
      data: buildPuskesmasCreateFields(
        { ...pkm, id: docId },
        pkm.facilityType === 'rs_klinik' ? ownerId : undefined
      ),
    };
  });
  try {
    await commitChunkedBatchSets(ops);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'puskesmas/batch');
  }
}

export async function deletePuskesmasFromFirestore(pkmId: string): Promise<void> {
  if (!isFirebaseWriteReady()) return;
  const docId = sanitizeId(pkmId);
  try {
    await deleteDoc(doc(db, 'puskesmas', docId));
    knownIds.puskesmas.delete(docId);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `puskesmas/${docId}`);
  }
}

export async function persistKabupatenToFirestore(
  kab: KabupatenKota,
  forceCreate = false
): Promise<void> {
  if (!isFirebaseWriteReady()) return;
  const docId = sanitizeId(kab.id);
  const ref = doc(db, 'kabupaten_kota', docId);
  const fields = buildKabupatenFirestoreFields({ ...kab, id: docId });
  try {
    if (!forceCreate && knownIds.kabupatenKota.has(docId)) {
      await updateDoc(ref, fields);
    } else {
      await setDoc(ref, { id: docId, ...fields });
      knownIds.kabupatenKota.add(docId);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `kabupaten_kota/${docId}`);
  }
}

export async function persistKecamatanToFirestore(
  kec: Kecamatan,
  forceCreate = false
): Promise<void> {
  if (!isFirebaseWriteReady()) return;
  const docId = sanitizeId(kec.id);
  const ref = doc(db, 'wilayah_kecamatan', docId);
  const fields = buildKecamatanFirestoreFields({ ...kec, id: docId });
  try {
    if (!forceCreate && knownIds.kecamatan.has(docId)) {
      await updateDoc(ref, fields);
    } else {
      await setDoc(ref, { id: docId, ...fields });
      knownIds.kecamatan.add(docId);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `wilayah_kecamatan/${docId}`);
  }
}

export async function persistKelurahanToFirestore(
  kel: Kelurahan,
  isAdminActor: boolean,
  forceCreate = false
): Promise<void> {
  if (!isFirebaseWriteReady()) return;
  const docId = sanitizeId(kel.id);
  const ref = doc(db, 'wilayah_kelurahan', docId);
  try {
    if (!forceCreate && knownIds.kelurahan.has(docId)) {
      await updateDoc(
        ref,
        buildKelurahanFirestoreFields({ ...kel, id: docId }, isAdminActor)
      );
    } else {
      await setDoc(ref, {
        id: docId,
        ...buildKelurahanFirestoreFields({ ...kel, id: docId }, true),
      });
      knownIds.kelurahan.add(docId);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `wilayah_kelurahan/${docId}`);
  }
}

export async function deleteKelurahanFromFirestore(kelId: string): Promise<void> {
  if (!isFirebaseWriteReady()) return;
  const docId = sanitizeId(kelId);
  try {
    await deleteDoc(doc(db, 'wilayah_kelurahan', docId));
    knownIds.kelurahan.delete(docId);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `wilayah_kelurahan/${docId}`);
  }
}

export async function persistWilayahBatchToFirestore(
  params: {
    kelurahan?: Array<{ item: Kelurahan; forceCreate?: boolean }>;
    kecamatan?: Array<{ item: Kecamatan; forceCreate?: boolean }>;
    kabupatenKota?: Array<{ item: KabupatenKota; forceCreate?: boolean }>;
  },
  isAdminActor: boolean
): Promise<void> {
  if (!isFirebaseWriteReady()) return;
  const ops: BatchWriteOp[] = [];

  (params.kelurahan ?? []).forEach(({ item, forceCreate }) => {
    const docId = sanitizeId(item.id);
    const ref = doc(db, 'wilayah_kelurahan', docId);
    if (!forceCreate && knownIds.kelurahan.has(docId)) {
      ops.push({
        ref,
        mode: 'update',
        data: buildKelurahanFirestoreFields({ ...item, id: docId }, isAdminActor),
      });
    } else {
      ops.push({
        ref,
        mode: 'set',
        data: {
          id: docId,
          ...buildKelurahanFirestoreFields({ ...item, id: docId }, true),
        },
      });
      knownIds.kelurahan.add(docId);
    }
  });

  (params.kecamatan ?? []).forEach(({ item, forceCreate }) => {
    const docId = sanitizeId(item.id);
    const ref = doc(db, 'wilayah_kecamatan', docId);
    const fields = buildKecamatanFirestoreFields({ ...item, id: docId });
    if (!forceCreate && knownIds.kecamatan.has(docId)) {
      ops.push({ ref, mode: 'update', data: fields });
    } else {
      ops.push({ ref, mode: 'set', data: { id: docId, ...fields } });
      knownIds.kecamatan.add(docId);
    }
  });

  (params.kabupatenKota ?? []).forEach(({ item, forceCreate }) => {
    const docId = sanitizeId(item.id);
    const ref = doc(db, 'kabupaten_kota', docId);
    const fields = buildKabupatenFirestoreFields({ ...item, id: docId });
    if (!forceCreate && knownIds.kabupatenKota.has(docId)) {
      ops.push({ ref, mode: 'update', data: fields });
    } else {
      ops.push({ ref, mode: 'set', data: { id: docId, ...fields } });
      knownIds.kabupatenKota.add(docId);
    }
  });

  if (ops.length === 0) return;
  try {
    await commitChunkedBatchSets(ops);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'wilayah/batch');
  }
}

export async function persistCaseToFirestore(
  item: DbdCase,
  isAdminActor: boolean,
  forceCreate = false,
  relatedPuskesmas?: Puskesmas
): Promise<void> {
  if (!isFirebaseWriteReady() || !auth.currentUser) return;
  const docId = sanitizeId(item.id);
  const caseRef = doc(db, 'cases', docId);
  const publicRef = doc(db, 'public_cases', docId);

  if (
    isAdminActor &&
    relatedPuskesmas &&
    !knownIds.puskesmas.has(relatedPuskesmas.id)
  ) {
    await persistPuskesmasToFirestore(relatedPuskesmas, true);
  }

  const caseUpdatable = buildCaseFirestoreUpdatableFields(
    { ...item, id: docId },
    isAdminActor
  );
  const publicUpdatable = buildPublicCaseSummaryUpdatableFields(
    { ...item, id: docId },
    isAdminActor
  );

  try {
    const batch = writeBatch(db);
    if (!forceCreate && knownIds.cases.has(docId)) {
      batch.update(caseRef, caseUpdatable);
      if (knownIds.publicCases.has(docId)) {
        batch.update(publicRef, publicUpdatable);
      } else {
        batch.set(publicRef, {
          id: docId,
          reportedByUserId: sanitizeId(
            item.reportedByUserId || auth.currentUser.uid
          ),
          ...publicUpdatable,
          createdAt: serverTimestamp(),
        });
      }
      await batch.commit();
      knownIds.publicCases.add(docId);
    } else {
      const uid = sanitizeId(auth.currentUser.uid);
      batch.set(caseRef, {
        id: docId,
        noRegister: truncateNonEmpty(item.noRegister, 64, 'DBD-2026-0001'),
        reportedByUserId: uid,
        reportedByName: truncateNonEmpty(
          item.reportedByName || auth.currentUser.displayName || 'Petugas',
          120,
          'Petugas'
        ),
        ...caseUpdatable,
        createdAt: serverTimestamp(),
      });
      batch.set(publicRef, {
        id: docId,
        reportedByUserId: uid,
        ...publicUpdatable,
        createdAt: serverTimestamp(),
      });
      await batch.commit();
      knownIds.cases.add(docId);
      knownIds.publicCases.add(docId);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `cases/${docId}`);
  }
}

export async function persistCaseMonitoringToFirestore(
  item: DbdCase
): Promise<void> {
  if (!isFirebaseWriteReady() || !auth.currentUser) return;
  const docId = sanitizeId(item.id);
  const caseRef = doc(db, 'cases', docId);
  const publicRef = doc(db, 'public_cases', docId);

  const monitoringLogs = (item.monitoringLogs ?? []).slice(0, 60).map((log, idx) => ({
    id: sanitizeId(log.id || `mon-${idx}`, `mon-${idx}`),
    tanggalPantau: truncateNonEmpty(log.tanggalPantau, 20, '2026-01-01'),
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

  const statusAkhir = (['Dirawat', 'Sembuh', 'Meninggal'].includes(item.statusAkhir)
    ? item.statusAkhir
    : 'Dirawat') as DbdCase['statusAkhir'];

  const monitoringStatus =
    item.monitoringStatus === 'Selesai Pemantauan' ||
    item.monitoringStatus === 'Selesai Perawatan' ||
    statusAkhir !== 'Dirawat'
      ? ('Selesai Pemantauan' as const)
      : ('Aktif Dipantau' as const);

  try {
    const batch = writeBatch(db);
    batch.update(caseRef, {
      monitoringLogs,
      monitoringStatus,
      statusAkhir,
      tanggalAkhirPemantauan: truncateBounded(item.tanggalAkhirPemantauan, 20, ''),
      updatedAt: serverTimestamp(),
    });
    if (knownIds.publicCases.has(docId)) {
      batch.update(publicRef, {
        statusAkhir,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `cases/${docId}/monitoring`);
  }
}

export async function deleteCaseFromFirestore(caseId: string): Promise<void> {
  if (!isFirebaseWriteReady()) return;
  const docId = sanitizeId(caseId);
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'cases', docId));
    if (knownIds.publicCases.has(docId)) {
      batch.delete(doc(db, 'public_cases', docId));
    } else {
      // Check once in case public_cases doc exists from a prior session
      const pubSnap = await getDoc(doc(db, 'public_cases', docId)).catch(() => null);
      if (pubSnap?.exists()) {
        batch.delete(doc(db, 'public_cases', docId));
      }
    }
    await batch.commit();
    knownIds.cases.delete(docId);
    knownIds.publicCases.delete(docId);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `cases/${docId}`);
  }
}

export async function deleteCasesBatchFromFirestore(
  caseIds: string[]
): Promise<void> {
  if (!isFirebaseWriteReady() || caseIds.length === 0) return;
  const cleanIds = Array.from(new Set(caseIds.map((id) => sanitizeId(id))));
  const existingPublicIds = new Set<string>();
  const unknownPublicIds: string[] = [];

  cleanIds.forEach((id) => {
    if (knownIds.publicCases.has(id)) {
      existingPublicIds.add(id);
    } else {
      unknownPublicIds.push(id);
    }
  });

  // Lookup any unknown public_cases existence in chunks of 30 (1 query per 30 cases)
  for (let i = 0; i < unknownPublicIds.length; i += 30) {
    const chunk = unknownPublicIds.slice(i, i + 30);
    const snap = await getDocs(
      query(collection(db, 'public_cases'), where(documentId(), 'in', chunk))
    ).catch(() => null);
    snap?.docs.forEach((d) => existingPublicIds.add(d.id));
  }

  try {
    // 100 cases <= 200 delete operations per atomic batch
    for (let i = 0; i < cleanIds.length; i += 100) {
      const slice = cleanIds.slice(i, i + 100);
      const batch = writeBatch(db);
      slice.forEach((docId) => {
        batch.delete(doc(db, 'cases', docId));
        if (existingPublicIds.has(docId)) {
          batch.delete(doc(db, 'public_cases', docId));
        }
      });
      await batch.commit();
      slice.forEach((docId) => {
        knownIds.cases.delete(docId);
        knownIds.publicCases.delete(docId);
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, 'cases/batch');
  }
}

export async function persistMediaToFirestore(
  item: MediaContentItem,
  forceCreate = false
): Promise<void> {
  if (!isFirebaseWriteReady() || !auth.currentUser) return;
  const docId = sanitizeId(item.id);
  const ref = doc(db, 'media_items', docId);
  const fields = buildMediaFirestoreFields({ ...item, id: docId });
  try {
    if (!forceCreate && knownIds.media.has(docId)) {
      await updateDoc(ref, fields);
    } else {
      await setDoc(ref, {
        id: docId,
        ownerId: sanitizeId(auth.currentUser.uid),
        ...fields,
        createdAt: serverTimestamp(),
      });
      knownIds.media.add(docId);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `media_items/${docId}`);
  }
}

export async function deleteMediaFromFirestore(mediaId: string): Promise<void> {
  if (!isFirebaseWriteReady()) return;
  const docId = sanitizeId(mediaId);
  try {
    await deleteDoc(doc(db, 'media_items', docId));
    knownIds.media.delete(docId);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `media_items/${docId}`);
  }
}

export async function persistOfficerAccountAndInviteToFirestore(
  acc: UserAccount,
  prevEmail?: string,
  forceCreate = false
): Promise<void> {
  if (!isFirebaseWriteReady()) return;
  const docId = sanitizeId(acc.id);
  const inviteId = emailToInviteId(acc.email);
  const oldInviteId = prevEmail ? emailToInviteId(prevEmail) : '';

  const accountRef = doc(db, 'officer_accounts', docId);
  const inviteRef = doc(db, 'account_invites', inviteId);
  const accountFields = buildOfficerAccountUpdatableFields(acc);
  const inviteFields = buildAccountInviteUpdatableFields(acc);

  try {
    const batch = writeBatch(db);
    if (!forceCreate && knownIds.officerAccounts.has(docId)) {
      batch.update(accountRef, accountFields);
    } else {
      batch.set(accountRef, { id: docId, ...accountFields });
    }
    if (!forceCreate && knownIds.accountInvites.has(inviteId)) {
      batch.update(inviteRef, inviteFields);
    } else {
      batch.set(inviteRef, { id: inviteId, ...inviteFields });
    }
    if (oldInviteId && oldInviteId !== inviteId && knownIds.accountInvites.has(oldInviteId)) {
      batch.delete(doc(db, 'account_invites', oldInviteId));
      knownIds.accountInvites.delete(oldInviteId);
    }
    await batch.commit();
    knownIds.officerAccounts.add(docId);
    knownIds.accountInvites.add(inviteId);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `officer_accounts/${docId}`);
  }
}

export async function deleteOfficerAccountAndInviteFromFirestore(
  accounts: UserAccount[]
): Promise<void> {
  if (!isFirebaseWriteReady() || accounts.length === 0) return;
  try {
    const batch = writeBatch(db);
    accounts.forEach((acc) => {
      const docId = sanitizeId(acc.id);
      const inviteId = emailToInviteId(acc.email);
      batch.delete(doc(db, 'officer_accounts', docId));
      batch.delete(doc(db, 'account_invites', inviteId));
      knownIds.officerAccounts.delete(docId);
      knownIds.accountInvites.delete(inviteId);
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, 'officer_accounts');
  }
}

let settingsDebounceTimer: number | null = null;

export async function persistAppSettingsNow(
  settings: SystemSettings
): Promise<void> {
  if (!isFirebaseWriteReady() || !auth.currentUser) return;
  if (settingsDebounceTimer !== null) {
    window.clearTimeout(settingsDebounceTimer);
    settingsDebounceTimer = null;
  }
  const ref = doc(db, 'app_settings', 'global');
  const fields = buildAppSettingsFirestoreFields(settings, auth.currentUser.uid);
  try {
    if (knownIds.appSettings) {
      await updateDoc(ref, fields);
    } else {
      await setDoc(ref, fields);
      knownIds.appSettings = true;
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'app_settings/global');
  }
}

export function persistAppSettingsDebounced(settings: SystemSettings): void {
  if (!isFirebaseWriteReady() || !auth.currentUser) return;
  if (settingsDebounceTimer !== null) {
    window.clearTimeout(settingsDebounceTimer);
  }
  settingsDebounceTimer = window.setTimeout(() => {
    settingsDebounceTimer = null;
    void persistAppSettingsNow(settings).catch(() => {
      // Logged via handleFirestoreError
    });
  }, 1200);
}

export async function persistPortalLogoToFirestore(
  scopeKey: string,
  imageUrl: string
): Promise<void> {
  if (!isFirebaseWriteReady() || !auth.currentUser) return;
  const cleanScope = sanitizeId(scopeKey, 'dinkes');
  const trimmedUrl = truncateBounded(imageUrl, 700_000, '');
  if (!trimmedUrl) {
    await deletePortalLogoFromFirestore(cleanScope);
    return;
  }
  const ref = doc(db, 'portal_logos', cleanScope);
  try {
    if (knownIds.portalLogos.has(cleanScope)) {
      await updateDoc(ref, {
        imageUrl: trimmedUrl,
        updatedByUid: sanitizeId(auth.currentUser.uid),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        scopeKey: cleanScope,
        imageUrl: trimmedUrl,
        updatedByUid: sanitizeId(auth.currentUser.uid),
        updatedAt: serverTimestamp(),
      });
      knownIds.portalLogos.add(cleanScope);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `portal_logos/${cleanScope}`);
  }
}

export async function deletePortalLogoFromFirestore(
  scopeKey: string
): Promise<void> {
  if (!isFirebaseWriteReady()) return;
  const cleanScope = sanitizeId(scopeKey, 'dinkes');
  try {
    await deleteDoc(doc(db, 'portal_logos', cleanScope));
    knownIds.portalLogos.delete(cleanScope);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `portal_logos/${cleanScope}`);
  }
}

export async function syncPortalLogosBatchToFirestore(
  upserts: Array<{ scopeKey: string; imageUrl: string }>,
  deleteKeys: string[]
): Promise<void> {
  if (!isFirebaseWriteReady() || !auth.currentUser) return;
  const uid = sanitizeId(auth.currentUser.uid);
  const ops: Array<{
    type: 'set' | 'update' | 'delete';
    ref: ReturnType<typeof doc>;
    data?: Record<string, unknown>;
    scope: string;
  }> = [];

  upserts.forEach(({ scopeKey, imageUrl }) => {
    const cleanScope = sanitizeId(scopeKey, 'dinkes');
    const trimmedUrl = truncateBounded(imageUrl, 700_000, '');
    if (!trimmedUrl) return;
    const ref = doc(db, 'portal_logos', cleanScope);
    if (knownIds.portalLogos.has(cleanScope)) {
      ops.push({
        type: 'update',
        scope: cleanScope,
        ref,
        data: {
          imageUrl: trimmedUrl,
          updatedByUid: uid,
          updatedAt: serverTimestamp(),
        },
      });
    } else {
      ops.push({
        type: 'set',
        scope: cleanScope,
        ref,
        data: {
          scopeKey: cleanScope,
          imageUrl: trimmedUrl,
          updatedByUid: uid,
          updatedAt: serverTimestamp(),
        },
      });
    }
  });

  Array.from(new Set(deleteKeys)).forEach((scopeKey) => {
    const cleanScope = sanitizeId(scopeKey, 'dinkes');
    ops.push({
      type: 'delete',
      scope: cleanScope,
      ref: doc(db, 'portal_logos', cleanScope),
    });
  });

  if (ops.length === 0) return;

  try {
    for (let i = 0; i < ops.length; i += 200) {
      const slice = ops.slice(i, i + 200);
      const batch = writeBatch(db);
      slice.forEach((op) => {
        if (op.type === 'delete') {
          batch.delete(op.ref);
        } else if (op.type === 'update' && op.data) {
          batch.update(op.ref, op.data);
        } else if (op.data) {
          batch.set(op.ref, op.data);
        }
      });
      await batch.commit();
      slice.forEach((op) => {
        if (op.type === 'delete') {
          knownIds.portalLogos.delete(op.scope);
        } else {
          knownIds.portalLogos.add(op.scope);
        }
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'portal_logos/batch');
  }
}

export async function persistUserProfileToFirestore(payload: {
  displayName: string;
  username?: string;
  prevUsername?: string;
  unitName?: string;
  email: string;
  nip: string;
  phone: string;
}): Promise<{ ok: boolean; error?: string; resolvedUsername?: string }> {
  if (!isFirebaseWriteReady() || !auth.currentUser) {
    return {
      ok: false,
      error: 'Sesi Firebase belum aktif. Silakan masuk ulang terlebih dahulu.',
    };
  }

  const currentUser = auth.currentUser;
  const uid = currentUser.uid;
  const cleanUid = sanitizeId(uid);
  const authEmailLower = (currentUser.email || '').trim().toLowerCase();
  const isCurrentSynthetic = isSyntheticEmail(authEmailLower);

  const cleanDisplayName = truncateNonEmpty(payload.displayName, 120, 'Petugas');
  const cleanEmail = payload.email.trim().toLowerCase();
  const validLinked =
    Boolean(cleanEmail) &&
    !isSyntheticEmail(cleanEmail) &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail);

  const cleanUsername = payload.username?.trim();
  const prevUsernameLower = (payload.prevUsername || '').trim().toLowerCase();
  const newUsernameLower = cleanUsername ? cleanUsername.toLowerCase() : '';

  if (cleanUsername !== undefined) {
    if (cleanUsername.length < 3 || cleanUsername.length > 64) {
      return {
        ok: false,
        error: 'Username harus terdiri dari 3 hingga 64 karakter.',
      };
    }
    if (!/^[a-zA-Z0-9_-]+$/.test(cleanUsername)) {
      return {
        ok: false,
        error:
          'Username hanya boleh berisi huruf, angka, garis bawah (_), atau tanda hubung (-).',
      };
    }
  }

  try {
    const userDocRef = doc(db, 'users', uid);
    const privateDocRef = doc(db, 'users', uid, 'private', 'info');
    const adminRef = doc(db, 'admins', uid);

    const [userSnap, adminSnap, newUnameSnap, prevUnameSnap] = await Promise.all([
      getDoc(userDocRef).catch(() => null),
      getDoc(adminRef).catch(() => null),
      cleanUsername
        ? getDoc(doc(db, 'usernames', newUsernameLower)).catch(() => null)
        : Promise.resolve(null),
      prevUsernameLower && prevUsernameLower !== newUsernameLower
        ? getDoc(doc(db, 'usernames', prevUsernameLower)).catch(() => null)
        : Promise.resolve(null),
    ]);

    if (
      cleanUsername &&
      newUnameSnap?.exists() &&
      newUnameSnap.data()?.uid !== uid
    ) {
      return {
        ok: false,
        error: `Username "${cleanUsername}" sudah digunakan oleh akun lain di Cloud Firestore.`,
      };
    }

    if (!userSnap?.exists()) {
      await resolveOrBootstrapFirebaseUser(currentUser);
    }

    const batch = writeBatch(db);
    batch.update(userDocRef, {
      displayName: cleanDisplayName,
      ...(cleanUsername ? { username: cleanUsername } : {}),
      ...(payload.unitName?.trim()
        ? { unitName: truncateNonEmpty(payload.unitName, 160, 'Unit Layanan') }
        : {}),
      ...(validLinked
        ? { email: truncateBounded(cleanEmail, 160, ''), hasLinkedEmail: true }
        : {}),
      updatedAt: serverTimestamp(),
    });
    batch.set(
      privateDocRef,
      {
        uid: cleanUid,
        ...(cleanUsername ? { username: cleanUsername } : {}),
        ...(cleanEmail
          ? { email: truncateBounded(cleanEmail, 160, ''), hasLinkedEmail: validLinked }
          : {}),
        nip: truncateBounded(payload.nip, 40, '-'),
        phone: truncateBounded(payload.phone, 32, '-'),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    if (adminSnap?.exists() && (cleanUsername || validLinked)) {
      batch.update(adminRef, {
        ...(cleanUsername ? { username: cleanUsername } : {}),
        ...(validLinked ? { email: truncateBounded(cleanEmail, 160, '') } : {}),
      });
    }
    if (cleanUsername) {
      const newUnameRef = doc(db, 'usernames', newUsernameLower);
      if (!newUnameSnap?.exists()) {
        batch.set(newUnameRef, {
          uid,
          username: cleanUsername,
          ...(isCurrentSynthetic ? { authEmail: authEmailLower } : {}),
          createdAt: serverTimestamp(),
        });
      } else if (newUnameSnap.data()?.uid === uid) {
        batch.update(newUnameRef, {
          username: cleanUsername,
          ...(isCurrentSynthetic ? { authEmail: authEmailLower } : {}),
        });
      }
      if (
        prevUsernameLower &&
        prevUsernameLower !== newUsernameLower &&
        prevUnameSnap?.exists() &&
        prevUnameSnap.data()?.uid === uid
      ) {
        batch.delete(doc(db, 'usernames', prevUsernameLower));
      }
    }
    await batch.commit();
    await updateProfile(currentUser, { displayName: cleanDisplayName }).catch(
      () => {}
    );
    return { ok: true, resolvedUsername: cleanUsername };
  } catch (err) {
    return {
      ok: false,
      error: getReadableFirestoreErrorMessage(err),
    };
  }
}
