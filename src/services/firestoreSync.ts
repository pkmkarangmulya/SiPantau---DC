import { signInWithPopup, signOut, User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  Unsubscribe,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  buildAppSettingsFirestoreFields,
  buildCaseFirestoreUpdatableFields,
  buildKecamatanFirestoreFields,
  buildKelurahanFirestoreFields,
  buildMediaFirestoreFields,
  buildPuskesmasFirestoreFields,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  sanitizeId,
  sanitizeOptionalId,
  truncateBounded,
  truncateNonEmpty,
} from '../firebase';
import {
  DbdCase,
  Kecamatan,
  Kelurahan,
  MediaContentItem,
  Puskesmas,
  SystemSettings,
  UserRole,
} from '../types/dbd';
import { mergeSystemSettings } from '../utils/themeRegistry';

export interface FirebaseUserProfile {
  uid: string;
  displayName: string;
  role: UserRole;
  unitName: string;
  puskesmasId?: string;
  kecamatanId?: string;
  kabupatenKotaId?: string;
}

export interface FirebasePrivateInfo {
  uid: string;
  email: string;
  nip?: string;
  phone?: string;
}

export interface ResolvedFirebaseSession {
  firebaseUser: User;
  profile: FirebaseUserProfile;
  privateInfo: FirebasePrivateInfo;
  isAdmin: boolean;
}

// Track document IDs known to exist in Firestore from active listeners
const knownIds = {
  cases: new Set<string>(),
  puskesmas: new Set<string>(),
  kecamatan: new Set<string>(),
  kelurahan: new Set<string>(),
  media: new Set<string>(),
  appSettings: false,
  portalLogos: new Set<string>(),
};

export function resetKnownFirestoreIds(): void {
  knownIds.cases.clear();
  knownIds.puskesmas.clear();
  knownIds.kecamatan.clear();
  knownIds.kelurahan.clear();
  knownIds.media.clear();
  knownIds.appSettings = false;
  knownIds.portalLogos.clear();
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

export async function resolveOrBootstrapFirebaseUser(
  user: User
): Promise<ResolvedFirebaseSession> {
  const email = (user.email ?? '').trim().toLowerCase();
  const isBootstrappedAdmin =
    Boolean(user.emailVerified) && email === BOOTSTRAPPED_ADMIN_EMAIL;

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
      // Missing admin marker denies get for non-admins; treat as false
      isAdmin = false;
    }
  }

  let profileData: FirebaseUserProfile | null = null;
  try {
    const userSnap = await getDoc(userDocRef);
    if (userSnap.exists()) {
      const d = userSnap.data();
      profileData = {
        uid: String(d.uid || user.uid),
        displayName: String(d.displayName || user.displayName || 'Petugas'),
        role:
          d.role === 'dinkes'
            ? 'dinkes'
            : d.role === 'rumah_sakit'
              ? 'rumah_sakit'
              : 'puskesmas',
        unitName: String(d.unitName || 'Unit Layanan'),
        puskesmasId: d.puskesmasId ? String(d.puskesmasId) : '',
        kecamatanId: d.kecamatanId ? String(d.kecamatanId) : '',
        kabupatenKotaId: d.kabupatenKotaId ? String(d.kabupatenKotaId) : '',
      };
      if (profileData.role === 'dinkes') {
        isAdmin = isAdmin || isBootstrappedAdmin;
      }
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `users/${user.uid}`);
  }

  if (!profileData) {
    const defaultRole: UserRole = isAdmin ? 'dinkes' : 'puskesmas';
    const createdProfile: FirebaseUserProfile = isAdmin
      ? {
          uid: user.uid,
          displayName: truncateNonEmpty(
            user.displayName || 'Administrator Program (Admin)',
            120,
            'Administrator'
          ),
          role: 'dinkes',
          unitName: 'Dinas Kesehatan Kabupaten Garut (Akses Penuh)',
          puskesmasId: 'pkm-garut-1030644',
          kecamatanId: 'kec-320501',
          kabupatenKotaId: 'kab-3205',
        }
      : {
          uid: user.uid,
          displayName: truncateNonEmpty(
            user.displayName || email.split('@')[0] || 'Petugas',
            120,
            'Petugas'
          ),
          role: 'puskesmas',
          unitName: 'Unit Puskesmas',
          puskesmasId: '',
          kecamatanId: '',
          kabupatenKotaId: '',
        };

    try {
      await setDoc(userDocRef, {
        uid: sanitizeId(user.uid),
        displayName: createdProfile.displayName,
        role: defaultRole,
        unitName: truncateNonEmpty(createdProfile.unitName, 160, 'Unit'),
        puskesmasId: sanitizeOptionalId(createdProfile.puskesmasId),
        kecamatanId: sanitizeOptionalId(createdProfile.kecamatanId),
        kabupatenKotaId: sanitizeOptionalId(createdProfile.kabupatenKotaId),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      profileData = createdProfile;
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
        email: String(p.email || email),
        nip: p.nip ? String(p.nip) : '-',
        phone: p.phone ? String(p.phone) : '-',
      };
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `users/${user.uid}/private/info`);
  }

  if (!privateData) {
    const cleanEmail = truncateNonEmpty(email || `${user.uid}@local`, 160);
    try {
      await setDoc(privateDocRef, {
        uid: sanitizeId(user.uid),
        email: cleanEmail,
        nip: '-',
        phone: '-',
        updatedAt: serverTimestamp(),
      });
      privateData = {
        uid: user.uid,
        email: cleanEmail,
        nip: '-',
        phone: '-',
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
          email: truncateNonEmpty(email, 160),
          grantedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `admins/${user.uid}`);
    }
  }

  return {
    firebaseUser: user,
    profile: profileData,
    privateInfo: privateData,
    isAdmin,
  };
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

export interface FirestoreSyncCallbacks {
  onCases: (items: DbdCase[]) => void;
  onPuskesmas: (items: Puskesmas[]) => void;
  onKecamatan: (items: Kecamatan[]) => void;
  onKelurahan: (items: Kelurahan[]) => void;
  onMedia: (items: MediaContentItem[]) => void;
  onSystemSettings: (settings: SystemSettings) => void;
  onPortalLogos: (patch: Record<string, string>) => void;
  onError: (error: Error) => void;
}

export function subscribeToFirestoreCollections(
  session: ResolvedFirebaseSession,
  callbacks: FirestoreSyncCallbacks
): () => void {
  if (!session.firebaseUser.emailVerified) {
    return () => {};
  }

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

  const pkmId = session.profile.puskesmasId || '';
  const kabId = session.profile.kabupatenKotaId || '';

  const mapCaseDocSnapshot = (
    docSnap: { id: string; data: () => Record<string, unknown> }
  ): DbdCase => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const d = docSnap.data() as Record<string, any>;
    const nowIso = new Date().toISOString();
    return {
      id: String(d.id || docSnap.id),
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
      caseCategories: Array.isArray(d.caseCategories)
        ? d.caseCategories
        : undefined,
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
      monitoringLogs: Array.isArray(d.monitoringLogs)
        ? d.monitoringLogs
        : undefined,
      pe: {
        statusPe: d.pe?.statusPe === 'Sudah PE' ? 'Sudah PE' : 'Belum PE',
        tanggalPe: d.pe?.tanggalPe ? String(d.pe.tanggalPe) : undefined,
        rumahDiperiksa: Number(d.pe?.rumahDiperiksa) || 0,
        rumahPositifJentik: Number(d.pe?.rumahPositifJentik) || 0,
        abj: Number(d.pe?.abj) || 0,
        tindakLanjut: Array.isArray(d.pe?.tindakLanjut)
          ? d.pe.tindakLanjut
          : [],
        kepalaKeluarga: d.pe?.kepalaKeluarga
          ? String(d.pe.kepalaKeluarga)
          : undefined,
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
        daftarRumah: Array.isArray(d.pe?.daftarRumah)
          ? d.pe.daftarRumah
          : undefined,
        kesimpulanPe: d.pe?.kesimpulanPe
          ? String(d.pe.kesimpulanPe)
          : undefined,
      },
      verificationStatus: d.verificationStatus || 'Menunggu Verifikasi',
      verificationNote: d.verificationNote
        ? String(d.verificationNote)
        : undefined,
      verifiedBy: d.verifiedBy ? String(d.verifiedBy) : undefined,
      verifiedAt: d.verifiedAt ? String(d.verifiedAt) : undefined,
      isKlbFlag: Boolean(d.isKlbFlag),
      reportedByUserId: String(d.reportedByUserId || ''),
      reportedByName: String(d.reportedByName || ''),
      catatan: d.catatan ? String(d.catatan) : undefined,
      createdAt: timestampToIso(d.createdAt, nowIso),
      updatedAt: timestampToIso(d.updatedAt, nowIso),
    };
  };

  // 1. Surveillance Cases (Bounded query matching security rules)
  if (session.isAdmin || pkmId || session.profile.role === 'rumah_sakit') {
    const casesQuery = session.isAdmin
      ? query(collection(db, 'cases'), orderBy('updatedAt', 'desc'), limit(250))
      : session.profile.role === 'rumah_sakit'
        ? query(
            collection(db, 'cases'),
            where('reportedByUserId', '==', session.firebaseUser.uid),
            limit(250)
          )
        : query(
            collection(db, 'cases'),
            where('puskesmasId', '==', pkmId),
            limit(250)
          );
    unsubs.push(
      onSnapshot(
        casesQuery,
        (snapshot) => {
          const items: DbdCase[] = snapshot.docs.map((docSnap) => {
            knownIds.cases.add(docSnap.id);
            return mapCaseDocSnapshot(docSnap);
          });
          if (items.length > 0) {
            callbacks.onCases(items);
          }
        },
        (err) => reportAsyncError(err, OperationType.LIST, 'cases')
      )
    );

    if (!session.isAdmin && pkmId) {
      const referredCasesQuery = query(
        collection(db, 'cases'),
        where('faskesPerawatId', '==', pkmId),
        limit(250)
      );
      unsubs.push(
        onSnapshot(
          referredCasesQuery,
          (snapshot) => {
            const items: DbdCase[] = snapshot.docs.map((docSnap) => {
              knownIds.cases.add(docSnap.id);
              return mapCaseDocSnapshot(docSnap);
            });
            if (items.length > 0) {
              callbacks.onCases(items);
            }
          },
          (err) => reportAsyncError(err, OperationType.LIST, 'cases/referred')
        )
      );
    }
  }

  // 2. Media Items (Program & Berita)
  const mediaQuery = session.isAdmin
    ? query(collection(db, 'media_items'), limit(100))
    : query(
        collection(db, 'media_items'),
        where('type', 'in', ['program', 'berita']),
        limit(100)
      );
  unsubs.push(
    onSnapshot(
      mediaQuery,
      (snapshot) => {
        const nextIds = new Set<string>();
        const items: MediaContentItem[] = snapshot.docs.map((docSnap) => {
          nextIds.add(docSnap.id);
          const d = docSnap.data();
          return {
            id: String(d.id || docSnap.id),
            type: d.type === 'berita' ? 'berita' : 'program',
            title: String(d.title || ''),
            subtitle: String(d.subtitle || ''),
            description: String(d.description || ''),
            imageUrl: String(d.imageUrl || ''),
            date: String(d.date || ''),
            author: String(d.author || ''),
          };
        });
        knownIds.media = nextIds;
        if (items.length > 0) {
          callbacks.onMedia(items);
        }
      },
      (err) => reportAsyncError(err, OperationType.LIST, 'media_items')
    )
  );

  // 3. Puskesmas Master Units
  if (session.isAdmin) {
    unsubs.push(
      onSnapshot(
        query(collection(db, 'puskesmas'), limit(150)),
        (snapshot) => {
          const nextIds = new Set<string>();
          const items: Puskesmas[] = snapshot.docs.map((docSnap) => {
            nextIds.add(docSnap.id);
            const d = docSnap.data();
            return {
              id: String(d.id || docSnap.id),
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
          });
          knownIds.puskesmas = nextIds;
          if (items.length > 0) {
            callbacks.onPuskesmas(items);
          }
        },
        (err) => reportAsyncError(err, OperationType.LIST, 'puskesmas')
      )
    );
  } else if (pkmId) {
    unsubs.push(
      onSnapshot(
        query(collection(db, 'puskesmas'), where('id', '==', pkmId), limit(1)),
        (snapshot) => {
          const items: Puskesmas[] = [];
          snapshot.docs.forEach((docSnap) => {
            knownIds.puskesmas.add(docSnap.id);
            const d = docSnap.data();
            items.push({
              id: String(d.id || docSnap.id),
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
            });
          });
          if (items.length > 0) {
            callbacks.onPuskesmas(items);
          }
        },
        (err) => reportAsyncError(err, OperationType.LIST, `puskesmas/${pkmId}`)
      )
    );
  }

  // 4. Wilayah Kecamatan
  if (session.isAdmin || kabId) {
    const kecQuery = session.isAdmin
      ? query(collection(db, 'wilayah_kecamatan'), limit(100))
      : query(
          collection(db, 'wilayah_kecamatan'),
          where('kabupatenKotaId', '==', kabId),
          limit(100)
        );
    unsubs.push(
      onSnapshot(
        kecQuery,
        (snapshot) => {
          const nextIds = new Set<string>();
          const items: Kecamatan[] = snapshot.docs.map((docSnap) => {
            nextIds.add(docSnap.id);
            const d = docSnap.data();
            return {
              id: String(d.id || docSnap.id),
              code: String(d.code || ''),
              name: String(d.name || ''),
              kabupatenKotaId: String(d.kabupatenKotaId || ''),
              population: Number(d.population) || 0,
            };
          });
          knownIds.kecamatan = nextIds;
          if (items.length > 0) {
            callbacks.onKecamatan(items);
          }
        },
        (err) => reportAsyncError(err, OperationType.LIST, 'wilayah_kecamatan')
      )
    );
  }

  // 5. Wilayah Kelurahan / Desa
  if (session.isAdmin || kabId || pkmId) {
    const kelQuery = session.isAdmin
      ? query(collection(db, 'wilayah_kelurahan'), limit(500))
      : kabId
        ? query(
            collection(db, 'wilayah_kelurahan'),
            where('kabupatenKotaId', '==', kabId),
            limit(500)
          )
        : query(
            collection(db, 'wilayah_kelurahan'),
            where('puskesmasId', '==', pkmId),
            limit(200)
          );
    unsubs.push(
      onSnapshot(
        kelQuery,
        (snapshot) => {
          const nextIds = new Set<string>();
          const items: Kelurahan[] = snapshot.docs.map((docSnap) => {
            nextIds.add(docSnap.id);
            const d = docSnap.data();
            return {
              id: String(d.id || docSnap.id),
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
          });
          knownIds.kelurahan = nextIds;
          if (items.length > 0) {
            callbacks.onKelurahan(items);
          }
        },
        (err) => reportAsyncError(err, OperationType.LIST, 'wilayah_kelurahan')
      )
    );
  }

  // 6. Global App Settings
  unsubs.push(
    onSnapshot(
      doc(db, 'app_settings', 'global'),
      (docSnap) => {
        knownIds.appSettings = docSnap.exists();
        if (docSnap.exists()) {
          const d = docSnap.data() as Partial<SystemSettings>;
          callbacks.onSystemSettings(mergeSystemSettings(d));
        }
      },
      (err) => reportAsyncError(err, OperationType.GET, 'app_settings/global')
    )
  );

  // 7. Scoped Portal Logos
  const logoKeysToWatch = session.isAdmin
    ? ['dinkes', 'puskesmas-default', 'rs-default']
    : session.profile.role === 'rumah_sakit'
      ? Array.from(new Set(['rs-default', pkmId].filter(Boolean)))
      : Array.from(new Set(['puskesmas-default', pkmId].filter(Boolean)));

  logoKeysToWatch.forEach((scopeKey) => {
    unsubs.push(
      onSnapshot(
        doc(db, 'portal_logos', scopeKey),
        (docSnap) => {
          if (docSnap.exists()) {
            knownIds.portalLogos.add(scopeKey);
            const d = docSnap.data();
            if (typeof d.imageUrl === 'string' && d.imageUrl) {
              callbacks.onPortalLogos({ [scopeKey]: d.imageUrl });
            }
          } else {
            knownIds.portalLogos.delete(scopeKey);
          }
        },
        (err) =>
          reportAsyncError(err, OperationType.GET, `portal_logos/${scopeKey}`)
      )
    );
  });

  return () => {
    unsubs.forEach((unsub) => unsub());
  };
}

function isFirebaseWriteReady(): boolean {
  return Boolean(auth.currentUser && auth.currentUser.emailVerified);
}

export async function persistPuskesmasToFirestore(
  pkm: Puskesmas,
  forceCreate = false
): Promise<void> {
  if (!isFirebaseWriteReady()) return;
  const docId = sanitizeId(pkm.id);
  const ref = doc(db, 'puskesmas', docId);
  const fields = buildPuskesmasFirestoreFields({ ...pkm, id: docId });
  try {
    if (!forceCreate && knownIds.puskesmas.has(docId)) {
      await updateDoc(ref, fields);
    } else {
      await setDoc(ref, { id: docId, ...fields });
      knownIds.puskesmas.add(docId);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `puskesmas/${docId}`);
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

export async function persistCaseToFirestore(
  item: DbdCase,
  isAdminActor: boolean,
  forceCreate = false,
  relatedPuskesmas?: Puskesmas
): Promise<void> {
  if (!isFirebaseWriteReady() || !auth.currentUser) return;
  const docId = sanitizeId(item.id);
  const ref = doc(db, 'cases', docId);

  if (isAdminActor && relatedPuskesmas && !knownIds.puskesmas.has(relatedPuskesmas.id)) {
    await persistPuskesmasToFirestore(relatedPuskesmas, true);
  }

  try {
    if (!forceCreate && knownIds.cases.has(docId)) {
      await updateDoc(
        ref,
        buildCaseFirestoreUpdatableFields({ ...item, id: docId }, isAdminActor)
      );
    } else {
      await setDoc(ref, {
        id: docId,
        noRegister: truncateNonEmpty(item.noRegister, 64, 'DBD-2026-0001'),
        reportedByUserId: sanitizeId(auth.currentUser.uid),
        reportedByName: truncateNonEmpty(
          item.reportedByName || auth.currentUser.displayName || 'Petugas',
          120,
          'Petugas'
        ),
        ...buildCaseFirestoreUpdatableFields({ ...item, id: docId }, isAdminActor),
        createdAt: serverTimestamp(),
      });
      knownIds.cases.add(docId);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `cases/${docId}`);
  }
}

export async function deleteCaseFromFirestore(caseId: string): Promise<void> {
  if (!isFirebaseWriteReady()) return;
  const docId = sanitizeId(caseId);
  try {
    await deleteDoc(doc(db, 'cases', docId));
    knownIds.cases.delete(docId);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `cases/${docId}`);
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

let settingsDebounceTimer: number | null = null;

export function persistAppSettingsDebounced(settings: SystemSettings): void {
  if (!isFirebaseWriteReady() || !auth.currentUser) return;
  if (settingsDebounceTimer !== null) {
    window.clearTimeout(settingsDebounceTimer);
  }
  const uid = auth.currentUser.uid;
  settingsDebounceTimer = window.setTimeout(() => {
    settingsDebounceTimer = null;
    if (!isFirebaseWriteReady()) return;
    const ref = doc(db, 'app_settings', 'global');
    const fields = buildAppSettingsFirestoreFields(settings, uid);
    const op = knownIds.appSettings ? updateDoc(ref, fields) : setDoc(ref, fields);
    op.then(() => {
      knownIds.appSettings = true;
    }).catch((err) => {
      try {
        handleFirestoreError(err, OperationType.WRITE, 'app_settings/global');
      } catch {
        // Logged via handleFirestoreError
      }
    });
  }, 600);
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

export async function persistUserProfileToFirestore(payload: {
  displayName: string;
  email: string;
  nip: string;
  phone: string;
}): Promise<void> {
  if (!isFirebaseWriteReady() || !auth.currentUser) return;
  const uid = auth.currentUser.uid;
  try {
    await updateDoc(doc(db, 'users', uid), {
      displayName: truncateNonEmpty(payload.displayName, 120, 'Petugas'),
      updatedAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'users', uid, 'private', 'info'), {
      email: truncateNonEmpty(payload.email, 160),
      nip: truncateBounded(payload.nip, 40, '-'),
      phone: truncateBounded(payload.phone, 32, '-'),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
  }
}
