import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  getReadableFirestoreErrorMessage,
} from '../firebase';
import {
  changeFirebasePasswordForCurrentUser,
  deleteCaseFromFirestore,
  deleteKelurahanFromFirestore,
  deleteMediaFromFirestore,
  deleteOfficerAccountAndInviteFromFirestore,
  deletePortalLogoFromFirestore,
  deletePuskesmasFromFirestore,
  fetchPublicBootstrapData,
  fetchMoreCasesPage,
  CasesPaginationCursor,
  linkOrUpdateEmailToAccount,
  persistAppSettingsNow,
  persistCaseMonitoringToFirestore,
  persistCaseToFirestore,
  persistKabupatenToFirestore,
  persistKecamatanToFirestore,
  persistKelurahanToFirestore,
  persistMediaToFirestore,
  persistOfficerAccountAndInviteToFirestore,
  persistPortalLogoToFirestore,
  persistPuskesmasToFirestore,
  persistUserProfileToFirestore,
  ResolvedFirebaseSession,
  resolveOrBootstrapFirebaseUser,
  seedInitialFirestoreIfNeeded,
  signInWithGoogleAccount,
  signInWithUsernamePassword,
  signOutFirebase,
  signUpWithUsernamePassword,
  SignUpExtras,
  subscribeToFirestoreCollections,
} from '../services/firestoreSync';
import {
  INITIAL_ACCOUNTS,
  INITIAL_CASES,
  INITIAL_KABUPATEN_KOTA,
  INITIAL_KECAMATAN,
  INITIAL_KELURAHAN,
  INITIAL_MEDIA_CONTENT,
  INITIAL_PUSKESMAS,
} from '../data/seedData';
import {
  DailyMonitoringEntry,
  DbdCase,
  DiagnosisType,
  DinkesPageSettings,
  HomeLandingSettings,
  KabupatenKota,
  Kecamatan,
  Kelurahan,
  LoginFormSettings,
  MediaContentItem,
  OutcomeStatus,
  Puskesmas,
  PuskesmasPageSettings,
  RsPageSettings,
  SystemSettings,
  ThemePresetId,
  TopHeaderSettings,
  TypographyPresetId,
  TypographySettings,
  UserAccount,
  UserRole,
  VerificationStatus,
} from '../types/dbd';
import { calculateAbj, generateRegisterNo, getEpiWeek } from '../utils/epidemiology';
import {
  DEFAULT_DINKES_PAGE_SETTINGS,
  DEFAULT_HOME_SETTINGS,
  DEFAULT_LOGIN_FORM_SETTINGS,
  DEFAULT_PUSKESMAS_PAGE_SETTINGS,
  DEFAULT_RS_PAGE_SETTINGS,
  DEFAULT_SYSTEM_SETTINGS,
  DEFAULT_TOP_HEADER_SETTINGS,
  applyThemePresetToDom,
  applyTypographySettingsToDom,
  mergeSystemSettings,
} from '../utils/themeRegistry';

const STORAGE_KEY = 'sismonev_dbd_state_v8';

function syncParentPopulations(
  kecamatanList: Kecamatan[],
  kabupatenKotaList: KabupatenKota[],
  kelurahanList: Kelurahan[]
): { kecamatan: Kecamatan[]; kabupatenKota: KabupatenKota[] } {
  const kecPopMap = new Map<string, number>();
  kelurahanList.forEach((kel) => {
    kecPopMap.set(
      kel.kecamatanId,
      (kecPopMap.get(kel.kecamatanId) ?? 0) + (Number(kel.population) || 0)
    );
  });

  const nextKec = kecamatanList.map((k) => ({
    ...k,
    population: kecPopMap.get(k.id) ?? 0,
  }));

  const kabPopMap = new Map<string, number>();
  nextKec.forEach((kec) => {
    kabPopMap.set(
      kec.kabupatenKotaId,
      (kabPopMap.get(kec.kabupatenKotaId) ?? 0) + (Number(kec.population) || 0)
    );
  });

  const nextKab = kabupatenKotaList.map((kab) => ({
    ...kab,
    population: kabPopMap.get(kab.id) ?? 0,
  }));

  return { kecamatan: nextKec, kabupatenKota: nextKab };
}

function mergeRecordsById<T extends { id: string }>(
  base: T[],
  incoming: T[],
  prependNew = false
): T[] {
  if (incoming.length === 0) return base;
  const incomingMap = new Map(incoming.map((item) => [item.id, item]));
  const updatedBase = base.map((item) => incomingMap.get(item.id) ?? item);
  const baseIds = new Set(base.map((item) => item.id));
  const brandNew = incoming.filter((item) => !baseIds.has(item.id));
  return prependNew ? [...brandNew, ...updatedBase] : [...updatedBase, ...brandNew];
}

const DEFAULT_ADMIN_PUSKESMAS_ID =
  INITIAL_PUSKESMAS.find((p) => p.id === 'pkm-garut-1030644')?.id ??
  INITIAL_PUSKESMAS[0]?.id ??
  '';

interface PersistedState {
  cases: DbdCase[];
  kabupatenKota: KabupatenKota[];
  kecamatan: Kecamatan[];
  puskesmas: Puskesmas[];
  kelurahan: Kelurahan[];
  accounts: UserAccount[];
  mediaItems: MediaContentItem[];
  portalLogos: Record<string, string>;
  systemSettings: SystemSettings;
  currentUserId: string | null;
  adminPortalRole: UserRole;
  adminPuskesmasId: string;
  cloudAuthoritative?: boolean;
}

function loadInitialState(): PersistedState {
  try {
    const currentRaw = localStorage.getItem(STORAGE_KEY);
    if (currentRaw) {
      const parsed = JSON.parse(currentRaw) as Partial<PersistedState>;
      if (
        Array.isArray(parsed.cases) &&
        Array.isArray(parsed.kabupatenKota) &&
        Array.isArray(parsed.kecamatan) &&
        Array.isArray(parsed.puskesmas) &&
        Array.isArray(parsed.kelurahan) &&
        Array.isArray(parsed.accounts) &&
        Array.isArray(parsed.mediaItems)
      ) {
        const isCloudAuth = Boolean(parsed.cloudAuthoritative);
        const kelurahanToUse = isCloudAuth
          ? parsed.kelurahan
          : parsed.kelurahan.length >= INITIAL_KELURAHAN.length
            ? parsed.kelurahan
            : INITIAL_KELURAHAN;
        const kecamatanToUse = isCloudAuth
          ? parsed.kecamatan
          : parsed.kecamatan.length >= INITIAL_KECAMATAN.length
            ? parsed.kecamatan
            : INITIAL_KECAMATAN;

        const rawPuskesmas = isCloudAuth
          ? parsed.puskesmas
          : parsed.puskesmas.length > 0
            ? parsed.puskesmas
            : INITIAL_PUSKESMAS;
        const missingRsUnits = isCloudAuth
          ? []
          : INITIAL_PUSKESMAS.filter(
              (seedItem) =>
                seedItem.facilityType === 'rs_klinik' &&
                !rawPuskesmas.some(
                  (existing) =>
                    existing.id === seedItem.id ||
                    existing.name.toLowerCase() === seedItem.name.toLowerCase()
                )
            );
        const mergedPuskesmas =
          missingRsUnits.length > 0
            ? [...rawPuskesmas, ...missingRsUnits]
            : rawPuskesmas;

        const missingDefaultAccounts = INITIAL_ACCOUNTS.filter(
          (seedAcc) =>
            !parsed.accounts!.some(
              (existing) =>
                existing.id === seedAcc.id ||
                (seedAcc.username &&
                  existing.username?.toLowerCase() === seedAcc.username.toLowerCase())
            )
        );
        const mergedAccounts = [
          ...parsed.accounts.map((acc) => {
            const seed = INITIAL_ACCOUNTS.find(
              (s) =>
                s.id === acc.id ||
                (acc.username && s.username?.toLowerCase() === acc.username.toLowerCase())
            );
            return {
              ...acc,
              password: acc.password || seed?.password || '',
            };
          }),
          ...missingDefaultAccounts,
        ];

        const hasOnlyDeidentifiedSkeletons =
          parsed.cases.length > 0 &&
          parsed.cases.every(
            (c) =>
              c.namaPasien === 'Pasien Terlapor' &&
              c.nik === '-' &&
              c.kelurahanId === ''
          );
        const casesToUse =
          !isCloudAuth && (parsed.cases.length === 0 || hasOnlyDeidentifiedSkeletons)
            ? INITIAL_CASES
            : parsed.cases;

        return {
          cases: casesToUse,
          kabupatenKota:
            parsed.kabupatenKota.length > 0
              ? parsed.kabupatenKota
              : INITIAL_KABUPATEN_KOTA,
          kecamatan: kecamatanToUse,
          puskesmas: mergedPuskesmas,
          kelurahan: kelurahanToUse,
          accounts: mergedAccounts,
          mediaItems: parsed.mediaItems,
          portalLogos:
            parsed.portalLogos && typeof parsed.portalLogos === 'object'
              ? parsed.portalLogos
              : {},
          systemSettings: mergeSystemSettings(parsed.systemSettings),
          currentUserId: parsed.currentUserId ?? null,
          adminPortalRole: parsed.adminPortalRole ?? 'dinkes',
          adminPuskesmasId: parsed.adminPuskesmasId ?? DEFAULT_ADMIN_PUSKESMAS_ID,
          cloudAuthoritative: isCloudAuth,
        };
      }
    }

    const legacyRaw =
      localStorage.getItem('sismonev_dbd_state_v7') ||
      localStorage.getItem('sismonev_dbd_state_v6') ||
      localStorage.getItem('sismonev_dbd_state_v5');
    if (legacyRaw) {
      const parsed = JSON.parse(legacyRaw) as Partial<PersistedState>;
      if (
        Array.isArray(parsed.cases) &&
        Array.isArray(parsed.puskesmas) &&
        Array.isArray(parsed.accounts) &&
        Array.isArray(parsed.mediaItems)
      ) {
        const rawPuskesmas =
          parsed.puskesmas.length > 0 ? parsed.puskesmas : INITIAL_PUSKESMAS;
        const missingRsUnits = INITIAL_PUSKESMAS.filter(
          (seedItem) =>
            seedItem.facilityType === 'rs_klinik' &&
            !rawPuskesmas.some(
              (existing) =>
                existing.id === seedItem.id ||
                existing.name.toLowerCase() === seedItem.name.toLowerCase()
            )
        );
        const mergedPuskesmas =
          missingRsUnits.length > 0
            ? [...rawPuskesmas, ...missingRsUnits]
            : rawPuskesmas;
        const missingDefaultAccounts = INITIAL_ACCOUNTS.filter(
          (seedAcc) =>
            !parsed.accounts!.some(
              (existing) =>
                existing.id === seedAcc.id ||
                (seedAcc.username &&
                  existing.username?.toLowerCase() === seedAcc.username.toLowerCase())
            )
        );
        const mergedAccounts = [
          ...parsed.accounts.map((acc) => {
            const seed = INITIAL_ACCOUNTS.find(
              (s) =>
                s.id === acc.id ||
                (acc.username && s.username?.toLowerCase() === acc.username.toLowerCase())
            );
            return {
              ...acc,
              password: acc.password || seed?.password || '',
            };
          }),
          ...missingDefaultAccounts,
        ];

        return {
          cases: parsed.cases,
          kabupatenKota: INITIAL_KABUPATEN_KOTA,
          kecamatan: INITIAL_KECAMATAN,
          puskesmas: mergedPuskesmas,
          kelurahan: INITIAL_KELURAHAN,
          accounts: mergedAccounts,
          mediaItems: parsed.mediaItems,
          portalLogos:
            parsed.portalLogos && typeof parsed.portalLogos === 'object'
              ? parsed.portalLogos
              : {},
          systemSettings: mergeSystemSettings(parsed.systemSettings),
          currentUserId: parsed.currentUserId ?? null,
          adminPortalRole: parsed.adminPortalRole ?? 'dinkes',
          adminPuskesmasId: parsed.adminPuskesmasId ?? DEFAULT_ADMIN_PUSKESMAS_ID,
        };
      }
    }
  } catch {
    // Fallback to seed state
  }
  return {
    cases: INITIAL_CASES,
    kabupatenKota: INITIAL_KABUPATEN_KOTA,
    kecamatan: INITIAL_KECAMATAN,
    puskesmas: INITIAL_PUSKESMAS,
    kelurahan: INITIAL_KELURAHAN,
    accounts: INITIAL_ACCOUNTS,
    mediaItems: INITIAL_MEDIA_CONTENT,
    portalLogos: {},
    systemSettings: DEFAULT_SYSTEM_SETTINGS,
    currentUserId: null,
    adminPortalRole: 'dinkes',
    adminPuskesmasId: DEFAULT_ADMIN_PUSKESMAS_ID,
  };
}

export type CaseInputPayload = Omit<
  DbdCase,
  | 'id'
  | 'noRegister'
  | 'mingguEpidemiologi'
  | 'tahun'
  | 'verificationStatus'
  | 'verificationNote'
  | 'verifiedBy'
  | 'verifiedAt'
  | 'reportedByUserId'
  | 'reportedByName'
  | 'createdAt'
  | 'updatedAt'
>;

export function useDbdStore() {
  const [state, setState] = useState<PersistedState>(() => loadInitialState());
  const [authReady, setAuthReady] = useState(false);
  const [firebaseSession, setFirebaseSession] =
    useState<ResolvedFirebaseSession | null>(null);
  const [hasPasswordProvider, setHasPasswordProvider] = useState<boolean>(true);
  const [casesCursor, setCasesCursor] = useState<CasesPaginationCursor | null>(null);
  const [loadingMoreCases, setLoadingMoreCases] = useState(false);
  const [cloudSynced, setCloudSynced] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;
  const seedAttemptedForUidRef = useRef<string | null>(null);

  const isBootstrappedAdminSession = (session: ResolvedFirebaseSession | null): boolean => {
    if (!session?.isAdmin) return false;
    const email = (session.firebaseUser.email || '').trim().toLowerCase();
    return (
      email === BOOTSTRAPPED_ADMIN_EMAIL ||
      email === 'super_admin@sismonev-dbd.internal'
    );
  };

  const clearSyncError = useCallback(() => {
    setSyncError(null);
  }, []);

  useEffect(() => {
    const handleClear = () => setSyncError(null);
    window.addEventListener('firebase-error-reset', handleClear);
    return () => window.removeEventListener('firebase-error-reset', handleClear);
  }, []);

  const runFirestoreWrite = useCallback((promise: Promise<void>) => {
    promise.catch((err) => {
      setSyncError(getReadableFirestoreErrorMessage(err));
    });
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors on localStorage
    }
  }, [state]);

  useEffect(() => {
    applyThemePresetToDom(state.systemSettings.themePresetId);
  }, [state.systemSettings.themePresetId]);

  useEffect(() => {
    applyTypographySettingsToDom(state.systemSettings.typographySettings);
  }, [state.systemSettings.typographySettings]);

  // Public One-Time Cloud Bootstrap (hydrates Hero, Brand, Logo, Theme, Media, Wilayah, Faskes, De-identified Cases)
  useEffect(() => {
    let active = true;
    fetchPublicBootstrapData()
      .then((boot) => {
        if (!active) return;
        if (boot.cloudInitialized) {
          setCloudSynced(true);
        }
        setState((prev) => {
          const isSignedIn = Boolean(auth.currentUser);
          const nextCases =
            !isSignedIn &&
            boot.cloudInitialized &&
            boot.publicCases !== undefined &&
            boot.publicCases.length > 0
              ? boot.publicCases
              : !boot.cloudInitialized && prev.cases.length === 0
                ? INITIAL_CASES
                : prev.cases;
          return {
            ...prev,
            cases: nextCases,
            kabupatenKota:
              boot.kabupatenKota && boot.kabupatenKota.length > 0
                ? boot.kabupatenKota
                : prev.kabupatenKota,
            kecamatan:
              boot.kecamatan && boot.kecamatan.length > 0
                ? boot.kecamatan
                : prev.kecamatan,
            kelurahan:
              boot.kelurahan !== undefined && (boot.cloudInitialized || boot.kelurahan.length > 0)
                ? boot.kelurahan
                : prev.kelurahan,
            puskesmas:
              boot.puskesmas !== undefined && (boot.cloudInitialized || boot.puskesmas.length > 0)
                ? boot.puskesmas
                : prev.puskesmas,
            mediaItems:
              boot.mediaItems !== undefined ? boot.mediaItems : prev.mediaItems,
            systemSettings: boot.systemSettings ?? prev.systemSettings,
            portalLogos:
              boot.portalLogos !== undefined ? boot.portalLogos : prev.portalLogos,
            cloudAuthoritative: boot.cloudInitialized,
          };
        });
      })
      .catch(() => {
        // Offline or unreachable network falls back cleanly
      });

    return () => {
      active = false;
    };
  }, []);

  // Auth Readiness Gate: resolve Firebase user before activating Firestore listeners
  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, (fbUser) => {
      if (!active) return;
      if (!fbUser) {
        setFirebaseSession(null);
        setHasPasswordProvider(true);
        setAuthReady(true);
        seedAttemptedForUidRef.current = null;
        return;
      }

      setHasPasswordProvider(
        fbUser.providerData.some((p) => p.providerId === 'password')
      );

      resolveOrBootstrapFirebaseUser(fbUser)
        .then((session) => {
          if (!active) return;
          setFirebaseSession(session);
          setHasPasswordProvider(
            session.firebaseUser.providerData.some(
              (p) => p.providerId === 'password'
            )
          );
          setAuthReady(true);
          setSyncError(null);

          const resolvedUsername =
            session.profile.username ||
            session.privateInfo.username ||
            (session.privateInfo.email
              ? session.privateInfo.email.split('@')[0]
              : session.firebaseUser.uid.slice(0, 12));

          const fbAccount: UserAccount = {
            id: session.firebaseUser.uid,
            username: resolvedUsername,
            name: session.profile.displayName,
            email: session.privateInfo.email || '',
            password: '',
            role: session.profile.role,
            canSwitchPortal: session.isAdmin,
            unitName: session.profile.unitName,
            puskesmasId: session.profile.puskesmasId || undefined,
            kecamatanId: session.profile.kecamatanId || undefined,
            kabupatenKotaId: session.profile.kabupatenKotaId || undefined,
            nip: session.privateInfo.nip || '-',
            phone: session.privateInfo.phone || '-',
          };

          const dropSeedSuperAdmin = isBootstrappedAdminSession(session);
          setState((prev) => {
            const baseAccounts = dropSeedSuperAdmin
              ? prev.accounts.filter((a) => a.id !== 'usr-super-admin')
              : prev.accounts;
            const exists = baseAccounts.some((a) => a.id === fbAccount.id);
            const nextAccounts = exists
              ? baseAccounts.map((a) =>
                  a.id === fbAccount.id ? { ...a, ...fbAccount } : a
                )
              : [fbAccount, ...baseAccounts];
            return {
              ...prev,
              accounts: nextAccounts,
              currentUserId: fbAccount.id,
            };
          });
        })
        .catch((err) => {
          if (!active) return;
          setAuthReady(true);
          setSyncError(getReadableFirestoreErrorMessage(err));
        });
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  // First-time Admin Auto-Seed when Cloud Firestore has not been initialized yet
  useEffect(() => {
    if (!authReady || !firebaseSession?.isAdmin) return;
    if (seedAttemptedForUidRef.current === firebaseSession.firebaseUser.uid) return;
    seedAttemptedForUidRef.current = firebaseSession.firebaseUser.uid;

    const snapshot = stateRef.current;
    void seedInitialFirestoreIfNeeded(
      firebaseSession,
      {
        cases: snapshot.cases,
        kabupatenKota: snapshot.kabupatenKota,
        kecamatan: snapshot.kecamatan,
        puskesmas: snapshot.puskesmas,
        kelurahan: snapshot.kelurahan,
        mediaItems: snapshot.mediaItems,
        accounts: snapshot.accounts,
        portalLogos: snapshot.portalLogos,
        systemSettings: snapshot.systemSettings,
      },
      false
    )
      .then((didSeed) => {
        if (didSeed) {
          setCloudSynced(true);
          setState((prev) => ({ ...prev, cloudAuthoritative: true }));
        }
      })
      .catch((err) => {
        setSyncError(getReadableFirestoreErrorMessage(err));
      });
  }, [authReady, firebaseSession]);

  // Firestore Real-Time Listeners (ONLY when authReady && verified firebaseSession)
  useEffect(() => {
    if (!authReady || !firebaseSession) return;
    const unsub = subscribeToFirestoreCollections(firebaseSession, {
      onCloudInitialized: (initialized) => {
        if (initialized) {
          setCloudSynced(true);
          setState((prev) =>
            prev.cloudAuthoritative ? prev : { ...prev, cloudAuthoritative: true }
          );
        }
      },
      onCases: (cloudCases, pagination) => {
        setCasesCursor(pagination);
        setState((prev) => {
          const incomingMap = new Map(cloudCases.map((c) => [c.id, c]));
          const merged = prev.cases.map((c) => incomingMap.get(c.id) ?? c);
          const prevIds = new Set(prev.cases.map((c) => c.id));
          const brandNew = cloudCases.filter((c) => !prevIds.has(c.id));
          return {
            ...prev,
            cases: [...brandNew, ...merged],
            cloudAuthoritative: true,
          };
        });
      },
      onKabupaten: (cloudKab) => {
        setState((prev) => ({
          ...prev,
          kabupatenKota: cloudKab,
          cloudAuthoritative: true,
        }));
      },
      onPuskesmas: (cloudPuskesmas) => {
        setState((prev) => ({
          ...prev,
          puskesmas: firebaseSession.isAdmin
            ? cloudPuskesmas
            : mergeRecordsById(prev.puskesmas, cloudPuskesmas, false),
          cloudAuthoritative: true,
        }));
      },
      onKecamatan: (cloudKec) => {
        setState((prev) => ({
          ...prev,
          kecamatan: cloudKec,
          cloudAuthoritative: true,
        }));
      },
      onKelurahan: (cloudKel) => {
        setState((prev) => ({
          ...prev,
          kelurahan: cloudKel,
          cloudAuthoritative: true,
        }));
      },
      onMedia: (cloudMedia) => {
        setState((prev) => ({
          ...prev,
          mediaItems: cloudMedia,
          cloudAuthoritative: true,
        }));
      },
      onOfficerAccounts: (cloudAccounts) => {
        setState((prev) => {
          const selfAcc = prev.accounts.find(
            (a) => a.id === firebaseSession.firebaseUser.uid
          );

          // Preserve passwords from prev.accounts and INITIAL_ACCOUNTS
          const existingPasswordMap = new Map<string, string>();
          for (const acc of INITIAL_ACCOUNTS) {
            if (acc.password) {
              existingPasswordMap.set(acc.id, acc.password);
              if (acc.username) existingPasswordMap.set(acc.username.toLowerCase(), acc.password);
              if (acc.email) existingPasswordMap.set(acc.email.toLowerCase(), acc.password);
            }
          }
          for (const acc of prev.accounts) {
            if (acc.password) {
              existingPasswordMap.set(acc.id, acc.password);
              if (acc.username) existingPasswordMap.set(acc.username.toLowerCase(), acc.password);
              if (acc.email) existingPasswordMap.set(acc.email.toLowerCase(), acc.password);
            }
          }

          const hydratedCloud = cloudAccounts.map((acc) => {
            const preservedPassword =
              acc.password ||
              existingPasswordMap.get(acc.id) ||
              (acc.username ? existingPasswordMap.get(acc.username.toLowerCase()) : undefined) ||
              (acc.email ? existingPasswordMap.get(acc.email.toLowerCase()) : undefined) ||
              '';
            return {
              ...acc,
              password: preservedPassword,
            };
          });

          const dropSeedSuperAdmin = isBootstrappedAdminSession(firebaseSession);
          // Ensure default seed accounts are preserved if not yet in cloud
          const cloudIds = new Set(hydratedCloud.map((a) => a.id));
          const missingDefaults = INITIAL_ACCOUNTS.filter(
            (initAcc) =>
              !cloudIds.has(initAcc.id) &&
              !(dropSeedSuperAdmin && initAcc.id === 'usr-super-admin')
          );
          const allMerged = [...hydratedCloud, ...missingDefaults];

          const filteredCloud = allMerged.filter(
            (a) =>
              a.id !== firebaseSession.firebaseUser.uid &&
              !(dropSeedSuperAdmin && a.id === 'usr-super-admin')
          );
          return {
            ...prev,
            accounts: selfAcc ? [selfAcc, ...filteredCloud] : filteredCloud,
            cloudAuthoritative: true,
          };
        });
      },
      onSystemSettings: (cloudSettings) => {
        setState((prev) => ({
          ...prev,
          systemSettings: cloudSettings,
          cloudAuthoritative: true,
        }));
      },
      onPortalLogos: (logos) => {
        setState((prev) => ({
          ...prev,
          portalLogos: logos,
          cloudAuthoritative: true,
        }));
      },
      onError: (err) => {
        setSyncError(getReadableFirestoreErrorMessage(err));
      },
    });
    return unsub;
  }, [authReady, firebaseSession]);

  const rawUser =
    state.accounts.find((acc) => acc.id === state.currentUserId) ?? null;

  const currentUser: UserAccount | null = (() => {
    if (!rawUser) return null;
    if (!rawUser.canSwitchPortal) return rawUser;

    const pkmOnlyList = state.puskesmas.filter(
      (p) => p.facilityType !== 'rs_klinik'
    );
    const rsOnlyList = state.puskesmas.filter(
      (p) => p.facilityType === 'rs_klinik'
    );

    if (state.adminPortalRole === 'puskesmas') {
      const targetPkm =
        pkmOnlyList.find((p) => p.id === state.adminPuskesmasId) ??
        pkmOnlyList[0] ??
        state.puskesmas[0];
      if (targetPkm) {
        return {
          ...rawUser,
          role: 'puskesmas',
          puskesmasId: targetPkm.id,
          kecamatanId: targetPkm.kecamatanId,
          kabupatenKotaId: targetPkm.kabupatenKotaId,
          unitName: `${targetPkm.name} (Mode Admin)`,
        };
      }
    }

    if (state.adminPortalRole === 'rumah_sakit') {
      const targetRs =
        rsOnlyList.find((p) => p.id === state.adminPuskesmasId) ??
        rsOnlyList[0] ??
        state.puskesmas[0];
      if (targetRs) {
        return {
          ...rawUser,
          role: 'rumah_sakit',
          puskesmasId: targetRs.id,
          kecamatanId: targetRs.kecamatanId,
          kabupatenKotaId: targetRs.kabupatenKotaId,
          unitName: `${targetRs.name} (Mode Admin)`,
        };
      }
    }

    return {
      ...rawUser,
      role: 'dinkes',
      unitName: 'Dinas Kesehatan Prov. Jawa Barat (Admin)',
    };
  })();

  const buildAccountFromSession = (session: ResolvedFirebaseSession): UserAccount => ({
    id: session.firebaseUser.uid,
    username:
      session.profile.username ||
      session.privateInfo.username ||
      (session.privateInfo.email
        ? session.privateInfo.email.split('@')[0]
        : session.firebaseUser.uid.slice(0, 12)),
    name: session.profile.displayName,
    email: session.privateInfo.email || '',
    password: '',
    role: session.profile.role,
    canSwitchPortal: session.isAdmin,
    unitName: session.profile.unitName,
    puskesmasId: session.profile.puskesmasId || undefined,
    kecamatanId: session.profile.kecamatanId || undefined,
    kabupatenKotaId: session.profile.kabupatenKotaId || undefined,
    nip: session.privateInfo.nip || '-',
    phone: session.privateInfo.phone || '-',
  });

  const login = useCallback(
    async (
      identifier: string,
      password: string,
      portalChoice?: UserRole,
      puskesmasIdChoice?: string
    ): Promise<{ ok: boolean; error?: string }> => {
      try {
        const session = await signInWithUsernamePassword(identifier, password);
        if (
          portalChoice &&
          !session.isAdmin &&
          session.profile.role !== portalChoice
        ) {
          await signOutFirebase().catch(() => {});
          return {
            ok: false,
            error: 'Mohon maaf akun anda tidak diijinkan masuk pada portal ini.',
          };
        }

        setSyncError(null);
        setFirebaseSession(session);
        setHasPasswordProvider(
          session.firebaseUser.providerData.some((p) => p.providerId === 'password')
        );
        const fbAccount = buildAccountFromSession(session);
        const dropSeedSuperAdmin = isBootstrappedAdminSession(session);

        setState((prev) => {
          const baseAccounts = dropSeedSuperAdmin
            ? prev.accounts.filter((a) => a.id !== 'usr-super-admin')
            : prev.accounts;
          const exists = baseAccounts.some((a) => a.id === fbAccount.id);
          const nextAccounts = exists
            ? baseAccounts.map((a) =>
                a.id === fbAccount.id ? { ...a, ...fbAccount } : a
              )
            : [fbAccount, ...baseAccounts];
          return {
            ...prev,
            accounts: nextAccounts,
            currentUserId: fbAccount.id,
            adminPortalRole: session.isAdmin
              ? portalChoice ?? prev.adminPortalRole
              : prev.adminPortalRole,
            adminPuskesmasId:
              session.isAdmin && puskesmasIdChoice
                ? puskesmasIdChoice
                : prev.adminPuskesmasId,
          };
        });
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error:
            err instanceof Error
              ? err.message
              : 'Username/Email atau kata sandi tidak sesuai.',
        };
      }
    },
    []
  );

  const signUp = useCallback(
    async (
      username: string,
      password: string,
      extras?: SignUpExtras
    ): Promise<{ ok: boolean; error?: string }> => {
      try {
        const session = await signUpWithUsernamePassword(
          username,
          password,
          extras
        );
        setSyncError(null);
        setFirebaseSession(session);
        const fbAccount = buildAccountFromSession(session);

        setState((prev) => {
          const exists = prev.accounts.some((a) => a.id === fbAccount.id);
          const nextAccounts = exists
            ? prev.accounts.map((a) =>
                a.id === fbAccount.id ? { ...a, ...fbAccount } : a
              )
            : [fbAccount, ...prev.accounts];
          return {
            ...prev,
            accounts: nextAccounts,
            currentUserId: fbAccount.id,
          };
        });
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error:
            err instanceof Error
              ? err.message
              : 'Gagal mendaftarkan akun baru.',
        };
      }
    },
    []
  );

  const loginWithGoogle = useCallback(
    async (
      portalChoice?: UserRole,
      puskesmasIdChoice?: string
    ): Promise<{ ok: boolean; error?: string }> => {
      try {
        const session = await signInWithGoogleAccount();
        if (portalChoice && !session.isAdmin && session.profile.role !== portalChoice) {
          await signOutFirebase().catch(() => {});
          return {
            ok: false,
            error: 'Mohon maaf akun anda tidak diijinkan masuk pada portal ini.',
          };
        }
        if (!session.isAdmin && !session.profile.puskesmasId) {
          return {
            ok: false,
            error:
              'Akun Google Anda belum ditautkan ke unit Puskesmas/Rumah Sakit oleh Admin Dinkes.',
          };
        }
        setSyncError(null);
        setFirebaseSession(session);
        setHasPasswordProvider(
          session.firebaseUser.providerData.some((p) => p.providerId === 'password')
        );
        const fbAccount = buildAccountFromSession(session);
        const dropSeedSuperAdmin = isBootstrappedAdminSession(session);

        setState((prev) => {
          const baseAccounts = dropSeedSuperAdmin
            ? prev.accounts.filter((a) => a.id !== 'usr-super-admin')
            : prev.accounts;
          const exists = baseAccounts.some((a) => a.id === fbAccount.id);
          const nextAccounts = exists
            ? baseAccounts.map((a) =>
                a.id === fbAccount.id ? { ...a, ...fbAccount } : a
              )
            : [fbAccount, ...baseAccounts];
          return {
            ...prev,
            accounts: nextAccounts,
            currentUserId: fbAccount.id,
            adminPortalRole: session.isAdmin
              ? portalChoice ?? prev.adminPortalRole
              : prev.adminPortalRole,
            adminPuskesmasId:
              session.isAdmin && puskesmasIdChoice
                ? puskesmasIdChoice
                : prev.adminPuskesmasId,
          };
        });
        return { ok: true };
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Gagal masuk menggunakan akun Google.';
        if (msg.includes('popup-closed-by-user')) {
          return { ok: false, error: 'Jendela login Google ditutup sebelum selesai.' };
        }
        if (msg.includes('auth/unauthorized-domain')) {
          const host =
            typeof window !== 'undefined' ? window.location.hostname : 'domain ini';
          return {
            ok: false,
            error: `Domain "${host}" belum didaftarkan di Firebase Authentication → Settings → Authorized domains.`,
          };
        }
        if (msg.includes('auth/popup-blocked')) {
          return {
            ok: false,
            error:
              'Browser memblokir jendela login Google. Izinkan pop-up untuk situs ini lalu coba lagi.',
          };
        }
        return { ok: false, error: msg };
      }
    },
    []
  );

  const linkUserEmail = useCallback(
    async (
      email: string
    ): Promise<{ ok: boolean; message?: string; error?: string }> => {
      const res = await linkOrUpdateEmailToAccount(email);
      if (!res.ok) return res;

      const cleanEmail = email.trim().toLowerCase();
      setFirebaseSession((prev) =>
        prev
          ? {
              ...prev,
              profile: {
                ...prev.profile,
                email: cleanEmail,
                hasLinkedEmail: true,
              },
              privateInfo: {
                ...prev.privateInfo,
                email: cleanEmail,
                hasLinkedEmail: true,
              },
            }
          : prev
      );
      setState((prev) => ({
        ...prev,
        accounts: prev.accounts.map((acc) =>
          acc.id === prev.currentUserId ? { ...acc, email: cleanEmail } : acc
        ),
      }));
      return res;
    },
    []
  );

  const retryCloudSync = useCallback(async () => {
    if (!firebaseSession?.isAdmin) return;
    setSyncError(null);
    seedAttemptedForUidRef.current = firebaseSession.firebaseUser.uid;
    const snapshot = stateRef.current;
    try {
      const didSeed = await seedInitialFirestoreIfNeeded(
        firebaseSession,
        {
          cases: snapshot.cases,
          kabupatenKota: snapshot.kabupatenKota,
          kecamatan: snapshot.kecamatan,
          puskesmas: snapshot.puskesmas,
          kelurahan: snapshot.kelurahan,
          mediaItems: snapshot.mediaItems,
          accounts: snapshot.accounts,
          portalLogos: snapshot.portalLogos,
          systemSettings: snapshot.systemSettings,
        },
        false
      );
      if (didSeed) {
        setCloudSynced(true);
        setState((prev) => ({ ...prev, cloudAuthoritative: true }));
      }
    } catch (err) {
      setSyncError(getReadableFirestoreErrorMessage(err));
    }
  }, [firebaseSession]);

  const loadMoreCases = useCallback(async () => {
    if (!firebaseSession || !casesCursor || !casesCursor.hasMore || loadingMoreCases) return;
    setLoadingMoreCases(true);
    try {
      const res = await fetchMoreCasesPage(firebaseSession, casesCursor);
      setCasesCursor(res.nextCursor);
      if (res.cases.length > 0) {
        setState((prev) => {
          const existingIds = new Set(prev.cases.map((c) => c.id));
          const fresh = res.cases.filter((c) => !existingIds.has(c.id));
          return {
            ...prev,
            cases: [...prev.cases, ...fresh],
          };
        });
      }
    } catch (err) {
      setSyncError(getReadableFirestoreErrorMessage(err));
    } finally {
      setLoadingMoreCases(false);
    }
  }, [firebaseSession, casesCursor, loadingMoreCases]);

  const switchAdminPortal = useCallback(
    (role: UserRole, puskesmasId?: string) => {
      setState((prev) => ({
        ...prev,
        adminPortalRole: role,
        adminPuskesmasId: puskesmasId || prev.adminPuskesmasId,
      }));
    },
    []
  );

  const loginAsAccount = useCallback((accountId: string) => {
    setState((prev) => ({ ...prev, currentUserId: accountId }));
  }, []);

  const logout = useCallback(() => {
    setFirebaseSession(null);
    setHasPasswordProvider(true);
    setSyncError(null);
    void signOutFirebase().catch(() => {
      // ignore signOut failures
    });
    setState((prev) => ({ ...prev, currentUserId: null }));
  }, []);

  const updateAccountProfile = useCallback(
    async (payload: {
      name: string;
      username?: string;
      email: string;
      nip: string;
      phone: string;
    }): Promise<{ ok: boolean; error?: string }> => {
      if (!rawUser) {
        return { ok: false, error: 'Sesi pengguna tidak ditemukan.' };
      }
      const cleanName = payload.name.trim();
      const cleanEmail = payload.email.trim().toLowerCase();
      const cleanUsername =
        payload.username !== undefined ? payload.username.trim() : undefined;
      if (!cleanName) {
        return { ok: false, error: 'Nama lengkap petugas wajib diisi.' };
      }
      if (cleanUsername !== undefined) {
        if (cleanUsername.length < 3 || cleanUsername.length > 64) {
          return {
            ok: false,
            error: 'Username akun harus terdiri dari 3 hingga 64 karakter.',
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

      const ignoreSeedSuperAdmin = isBootstrappedAdminSession(firebaseSession);
      const otherAccounts = stateRef.current.accounts.filter(
        (acc) =>
          acc.id !== rawUser.id &&
          !(ignoreSeedSuperAdmin && acc.id === 'usr-super-admin')
      );

      if (cleanEmail) {
        const emailTaken = otherAccounts.some(
          (acc) => acc.email.toLowerCase() === cleanEmail
        );
        if (emailTaken) {
          return {
            ok: false,
            error: 'Email tersebut sudah digunakan oleh akun lain.',
          };
        }
      }
      if (cleanUsername) {
        const usernameTaken = otherAccounts.some(
          (acc) => acc.username?.toLowerCase() === cleanUsername.toLowerCase()
        );
        if (usernameTaken) {
          return {
            ok: false,
            error: `Username "${cleanUsername}" sudah digunakan oleh akun lain.`,
          };
        }
      }

      const nextNip = payload.nip.trim() || '-';
      const nextPhone = payload.phone.trim() || '-';

      if (firebaseSession) {
        const cloudRes = await persistUserProfileToFirestore({
          displayName: cleanName,
          ...(cleanUsername !== undefined
            ? { username: cleanUsername, prevUsername: rawUser.username }
            : {}),
          email: cleanEmail,
          nip: nextNip,
          phone: nextPhone,
        });
        if (!cloudRes.ok) {
          return {
            ok: false,
            error: cloudRes.error || 'Gagal memperbarui profil ke Cloud Firestore.',
          };
        }
        const isRealEmail =
          Boolean(cleanEmail) && !cleanEmail.endsWith('@sismonev-dbd.internal');
        setFirebaseSession((prev) =>
          prev
            ? {
                ...prev,
                profile: {
                  ...prev.profile,
                  displayName: cleanName,
                  ...(cleanUsername ? { username: cleanUsername } : {}),
                  ...(isRealEmail ? { email: cleanEmail, hasLinkedEmail: true } : {}),
                },
                privateInfo: {
                  ...prev.privateInfo,
                  ...(cleanUsername ? { username: cleanUsername } : {}),
                  ...(cleanEmail
                    ? { email: cleanEmail, hasLinkedEmail: isRealEmail }
                    : {}),
                  nip: nextNip,
                  phone: nextPhone,
                },
              }
            : prev
        );
      }

      setState((prev) => ({
        ...prev,
        accounts: prev.accounts.map((acc) =>
          acc.id === rawUser.id
            ? {
                ...acc,
                name: cleanName,
                username: cleanUsername || acc.username,
                email: cleanEmail || acc.email,
                nip: nextNip,
                phone: nextPhone,
              }
            : acc
        ),
      }));
      return { ok: true };
    },
    [rawUser, firebaseSession]
  );

  const changeAccountPassword = useCallback(
    async (payload: {
      currentPassword: string;
      newPassword: string;
    }): Promise<{ ok: boolean; error?: string }> => {
      if (!rawUser) {
        return { ok: false, error: 'Sesi pengguna tidak ditemukan.' };
      }
      if (payload.newPassword.length < 6) {
        return {
          ok: false,
          error: 'Kata sandi baru minimal harus 6 karakter.',
        };
      }

      if (auth.currentUser) {
        const res = await changeFirebasePasswordForCurrentUser({
          currentPassword: payload.currentPassword,
          newPassword: payload.newPassword,
        });
        if (!res.ok) return res;
        setHasPasswordProvider(true);
        setState((prev) => ({
          ...prev,
          accounts: prev.accounts.map((acc) =>
            acc.id === rawUser.id
              ? { ...acc, password: payload.newPassword }
              : acc
          ),
        }));
        return { ok: true };
      }

      if (rawUser.password && payload.currentPassword !== rawUser.password) {
        return {
          ok: false,
          error: 'Kata sandi saat ini tidak sesuai.',
        };
      }

      setState((prev) => ({
        ...prev,
        accounts: prev.accounts.map((acc) =>
          acc.id === rawUser.id
            ? { ...acc, password: payload.newPassword }
            : acc
        ),
      }));
      return { ok: true };
    },
    [rawUser]
  );

  const resetAccountPasswordById = useCallback(
    (accountId: string, newPassword: string): { ok: boolean; error?: string } => {
      if (newPassword.length < 6) {
        return { ok: false, error: 'Kata sandi baru minimal 6 karakter.' };
      }
      const targetExists = state.accounts.some((acc) => acc.id === accountId);
      if (!targetExists) {
        return { ok: false, error: 'Akun tidak ditemukan.' };
      }
      setState((prev) => ({
        ...prev,
        accounts: prev.accounts.map((acc) =>
          acc.id === accountId ? { ...acc, password: newPassword } : acc
        ),
      }));
      return { ok: true };
    },
    [state.accounts]
  );

  const addCase = useCallback(
    (payload: CaseInputPayload) => {
      if (!currentUser) return null;
      const nowIso = new Date().toISOString();
      const tahun = Number(payload.tanggalSakit.slice(0, 4)) || 2026;
      const abj = calculateAbj(
        payload.pe.rumahDiperiksa,
        payload.pe.rumahPositifJentik
      );

      const newCase: DbdCase = {
        ...payload,
        id: `case-${Date.now()}`,
        noRegister: generateRegisterNo(stateRef.current.cases.length, tahun),
        mingguEpidemiologi: getEpiWeek(payload.tanggalSakit),
        tahun,
        pe: {
          ...payload.pe,
          abj: payload.pe.statusPe === 'Sudah PE' ? abj : 0,
        },
        verificationStatus:
          currentUser.role === 'dinkes' ? 'Terverifikasi' : 'Menunggu Verifikasi',
        verifiedBy: currentUser.role === 'dinkes' ? currentUser.name : undefined,
        verifiedAt:
          currentUser.role === 'dinkes' ? nowIso.slice(0, 10) : undefined,
        reportedByUserId: currentUser.id,
        reportedByName: currentUser.name,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      setState((prev) => ({
        ...prev,
        cases: [newCase, ...prev.cases],
      }));
      if (firebaseSession) {
        const relatedPkm = stateRef.current.puskesmas.find(
          (p) => p.id === newCase.puskesmasId
        );
        runFirestoreWrite(
          persistCaseToFirestore(
            newCase,
            firebaseSession.isAdmin,
            true,
            relatedPkm
          )
        );
      }
      return newCase;
    },
    [currentUser, firebaseSession, runFirestoreWrite]
  );

  const updateCase = useCallback(
    (caseId: string, payload: CaseInputPayload): DbdCase | null => {
      if (!currentUser) return null;
      const nowIso = new Date().toISOString();
      const tahun = Number(payload.tanggalSakit.slice(0, 4)) || 2026;
      const abj = calculateAbj(
        payload.pe.rumahDiperiksa,
        payload.pe.rumahPositifJentik
      );
      const existingItem = stateRef.current.cases.find((c) => c.id === caseId);
      if (!existingItem) return null;
      const resetVerification =
        (currentUser.role === 'puskesmas' || currentUser.role === 'rumah_sakit') &&
        existingItem.verificationStatus === 'Perlu Revisi';
      const updatedItem: DbdCase = {
        ...existingItem,
        ...payload,
        mingguEpidemiologi: getEpiWeek(payload.tanggalSakit),
        tahun,
        pe: {
          ...payload.pe,
          abj: payload.pe.statusPe === 'Sudah PE' ? abj : 0,
        },
        verificationStatus: resetVerification
          ? 'Menunggu Verifikasi'
          : existingItem.verificationStatus,
        verificationNote: resetVerification
          ? undefined
          : existingItem.verificationNote,
        updatedAt: nowIso,
      };

      setState((prev) => ({
        ...prev,
        cases: prev.cases.map((item) => (item.id === caseId ? updatedItem : item)),
      }));
      if (firebaseSession) {
        const relatedPkm = stateRef.current.puskesmas.find(
          (p) => p.id === updatedItem.puskesmasId
        );
        runFirestoreWrite(
          persistCaseToFirestore(
            updatedItem,
            firebaseSession.isAdmin,
            false,
            relatedPkm
          )
        );
      }
      return updatedItem;
    },
    [currentUser, firebaseSession, runFirestoreWrite]
  );

  const deleteCase = useCallback(
    (caseId: string) => {
      setState((prev) => ({
        ...prev,
        cases: prev.cases.filter((c) => c.id !== caseId),
      }));
      if (firebaseSession) {
        runFirestoreWrite(deleteCaseFromFirestore(caseId));
      }
    },
    [firebaseSession, runFirestoreWrite]
  );

  const deleteCasesBatch = useCallback(
    (caseIds: string[]) => {
      const idSet = new Set(caseIds);
      setState((prev) => ({
        ...prev,
        cases: prev.cases.filter((c) => !idSet.has(c.id)),
      }));
      if (firebaseSession) {
        caseIds.forEach((id) => {
          runFirestoreWrite(deleteCaseFromFirestore(id));
        });
      }
    },
    [firebaseSession, runFirestoreWrite]
  );

  const approveBackdate = useCallback(
    (caseId: string): { ok: boolean; error?: string; updatedCase?: DbdCase } => {
      if (!currentUser || currentUser.role !== 'dinkes') {
        return { ok: false, error: 'Hanya Admin Dinkes yang dapat menyetujui backdate.' };
      }
      const nowIso = new Date().toISOString();
      const existing = stateRef.current.cases.find((c) => c.id === caseId);
      if (!existing) {
        return { ok: false, error: 'Data kasus tidak ditemukan.' };
      }
      const targetDate = existing.backdateProposedDate || existing.tanggalLapor;
      const updatedItem: DbdCase = {
        ...existing,
        tanggalLapor: targetDate,
        backdateStatus: 'Disetujui',
        updatedAt: nowIso,
      };
      setState((prev) => ({
        ...prev,
        cases: prev.cases.map((c) => (c.id === caseId ? updatedItem : c)),
      }));
      if (firebaseSession?.isAdmin) {
        const relatedPkm = stateRef.current.puskesmas.find(
          (p) => p.id === updatedItem.puskesmasId
        );
        runFirestoreWrite(
          persistCaseToFirestore(updatedItem, true, false, relatedPkm)
        );
      }
      return { ok: true, updatedCase: updatedItem };
    },
    [currentUser, firebaseSession, runFirestoreWrite]
  );

  const rejectBackdate = useCallback(
    (caseId: string): { ok: boolean; error?: string } => {
      if (!currentUser || currentUser.role !== 'dinkes') {
        return { ok: false, error: 'Hanya Admin Dinkes yang dapat menolak backdate.' };
      }
      const nowIso = new Date().toISOString();
      const existing = stateRef.current.cases.find((c) => c.id === caseId);
      if (!existing) {
        return { ok: false, error: 'Data kasus tidak ditemukan.' };
      }
      const updatedItem: DbdCase = {
        ...existing,
        backdateStatus: 'Ditolak',
        updatedAt: nowIso,
      };
      setState((prev) => ({
        ...prev,
        cases: prev.cases.map((c) => (c.id === caseId ? updatedItem : c)),
      }));
      if (firebaseSession?.isAdmin) {
        const relatedPkm = stateRef.current.puskesmas.find(
          (p) => p.id === updatedItem.puskesmasId
        );
        runFirestoreWrite(
          persistCaseToFirestore(updatedItem, true, false, relatedPkm)
        );
      }
      return { ok: true };
    },
    [currentUser, firebaseSession, runFirestoreWrite]
  );

  const addMonitoringEntry = useCallback(
    (
      caseId: string,
      entry: Omit<DailyMonitoringEntry, 'id' | 'hariKe' | 'petugasNama' | 'createdAt'>,
      extraPayload?: {
        newDiagnosis?: DiagnosisType;
        newCategoryDiagnoses?: any;
        referralType?: 'none' | 'Puskesmas DTP' | 'Rumah Sakit';
        targetFacilityName?: string;
        targetFacilityId?: string;
      }
    ): { ok: boolean; error?: string } => {
      if (!currentUser) {
        return { ok: false, error: 'Sesi pengguna tidak ditemukan.' };
      }
      const existingItem = stateRef.current.cases.find((c) => c.id === caseId);
      if (!existingItem) {
        return { ok: false, error: 'Data kasus tidak ditemukan.' };
      }
      const nowIso = new Date().toISOString();
      const prevLogs = existingItem.monitoringLogs ?? [];

      // Calculate date-based day offset (H-1, H-2, etc. per date)
      const baseDateStr = existingItem.tanggalMasukFaskes || existingItem.tanggalSakit || nowIso.slice(0, 10);
      const entryDate = new Date(entry.tanggalPantau);
      const startDate = new Date(baseDateStr);
      const diffTime = entryDate.getTime() - startDate.getTime();
      const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));
      const calculatedHariKe = Math.max(1, diffDays + 1);

      const newEntry: DailyMonitoringEntry = {
        ...entry,
        id: `mon-${Date.now()}`,
        hariKe: calculatedHariKe,
        petugasNama: currentUser.name,
        createdAt: nowIso,
      };

      let nextDiagnosis = existingItem.diagnosis;
      let nextCategoryDiagnoses = existingItem.categoryDiagnoses;
      if (extraPayload?.newDiagnosis) {
        nextDiagnosis = extraPayload.newDiagnosis;
        nextCategoryDiagnoses = {
          ...(existingItem.categoryDiagnoses ?? {}),
          dengue: extraPayload.newDiagnosis,
        };
      } else if (extraPayload?.newCategoryDiagnoses) {
        nextCategoryDiagnoses = extraPayload.newCategoryDiagnoses;
      }

      let nextFaskesPerawat = existingItem.faskesPerawat;
      let nextFaskesPerawatId = existingItem.faskesPerawatId;
      let nextPuskesmasId = existingItem.puskesmasId;
      let nextStatusPerawatan = existingItem.statusPerawatan;

      if (extraPayload?.referralType && extraPayload.referralType !== 'none' && extraPayload.targetFacilityName) {
        nextFaskesPerawat = extraPayload.targetFacilityName;
        nextFaskesPerawatId = extraPayload.targetFacilityId || '';
        nextStatusPerawatan = 'Rawat Inap';
      }

      const updatedItem: DbdCase = {
        ...existingItem,
        diagnosis: nextDiagnosis,
        categoryDiagnoses: nextCategoryDiagnoses,
        faskesPerawat: nextFaskesPerawat,
        faskesPerawatId: nextFaskesPerawatId,
        puskesmasId: nextPuskesmasId,
        statusPerawatan: nextStatusPerawatan,
        monitoringStatus: existingItem.statusAkhir === 'Dirawat' ? 'Aktif Dipantau' : 'Selesai Perawatan',
        monitoringLogs: [newEntry, ...prevLogs],
        updatedAt: nowIso,
      };
      setState((prev) => ({
        ...prev,
        cases: prev.cases.map((item) => (item.id === caseId ? updatedItem : item)),
      }));
      const hasReferral = Boolean(
        extraPayload?.referralType &&
          extraPayload.referralType !== 'none' &&
          extraPayload.targetFacilityName
      );
      if (firebaseSession) {
        const canFullWrite =
          firebaseSession.isAdmin ||
          existingItem.verificationStatus !== 'Terverifikasi';
        if (hasReferral && canFullWrite) {
          const relatedPkm = stateRef.current.puskesmas.find(
            (p) => p.id === updatedItem.puskesmasId
          );
          runFirestoreWrite(
            persistCaseToFirestore(
              updatedItem,
              firebaseSession.isAdmin,
              false,
              relatedPkm
            )
          );
        } else {
          runFirestoreWrite(persistCaseMonitoringToFirestore(updatedItem));
        }
      }
      return { ok: true };
    },
    [currentUser, firebaseSession, runFirestoreWrite]
  );

  const updateMonitoringOutcome = useCallback(
    (
      caseId: string,
      payload: {
        statusAkhir: OutcomeStatus;
        tanggalAkhirPemantauan?: string;
      }
    ): { ok: boolean; error?: string } => {
      if (!currentUser) {
        return { ok: false, error: 'Sesi pengguna tidak ditemukan.' };
      }
      const existingItem = stateRef.current.cases.find((c) => c.id === caseId);
      if (!existingItem) {
        return { ok: false, error: 'Data kasus tidak ditemukan.' };
      }
      const nowIso = new Date().toISOString();
      const updatedItem: DbdCase = {
        ...existingItem,
        statusAkhir: payload.statusAkhir,
        tanggalAkhirPemantauan:
          payload.statusAkhir === 'Dirawat'
            ? undefined
            : payload.tanggalAkhirPemantauan || nowIso.slice(0, 10),
        monitoringStatus:
          payload.statusAkhir === 'Dirawat'
            ? 'Aktif Dipantau'
            : 'Selesai Perawatan',
        updatedAt: nowIso,
      };
      setState((prev) => ({
        ...prev,
        cases: prev.cases.map((item) => (item.id === caseId ? updatedItem : item)),
      }));
      if (firebaseSession) {
        runFirestoreWrite(persistCaseMonitoringToFirestore(updatedItem));
      }
      return { ok: true };
    },
    [currentUser, firebaseSession, runFirestoreWrite]
  );

  const verifyCase = useCallback(
    (
      caseId: string,
      status: VerificationStatus,
      note?: string,
      klbFlag?: boolean
    ) => {
      if (!currentUser || currentUser.role !== 'dinkes') return;
      const nowIso = new Date().toISOString();
      const existingItem = stateRef.current.cases.find((c) => c.id === caseId);
      if (!existingItem) return;
      const updatedItem: DbdCase = {
        ...existingItem,
        verificationStatus: status,
        verificationNote: note?.trim() ? note.trim() : undefined,
        verifiedBy: currentUser.name,
        verifiedAt: nowIso.slice(0, 10),
        isKlbFlag: klbFlag !== undefined ? klbFlag : existingItem.isKlbFlag,
        updatedAt: nowIso,
      };
      setState((prev) => ({
        ...prev,
        cases: prev.cases.map((item) => (item.id === caseId ? updatedItem : item)),
      }));
      if (firebaseSession?.isAdmin) {
        const relatedPkm = stateRef.current.puskesmas.find(
          (p) => p.id === updatedItem.puskesmasId
        );
        runFirestoreWrite(
          persistCaseToFirestore(updatedItem, true, false, relatedPkm)
        );
      }
    },
    [currentUser, firebaseSession, runFirestoreWrite]
  );

  const persistChangedParentsToFirestore = useCallback(
    (
      prevKec: Kecamatan[],
      nextKec: Kecamatan[],
      prevKab: KabupatenKota[],
      nextKab: KabupatenKota[]
    ) => {
      if (!firebaseSession?.isAdmin) return;
      nextKec.forEach((kec) => {
        const old = prevKec.find((p) => p.id === kec.id);
        if (!old || old.population !== kec.population) {
          runFirestoreWrite(persistKecamatanToFirestore(kec, false));
        }
      });
      nextKab.forEach((kab) => {
        const old = prevKab.find((p) => p.id === kab.id);
        if (!old || old.population !== kab.population) {
          runFirestoreWrite(persistKabupatenToFirestore(kab, false));
        }
      });
    },
    [firebaseSession, runFirestoreWrite]
  );

  const updateKabupatenPopulation = useCallback(
    (kabupatenKotaId: string, population: number) => {
      if (!currentUser || currentUser.role !== 'dinkes') return;
      const existingKab = stateRef.current.kabupatenKota.find(
        (k) => k.id === kabupatenKotaId
      );
      if (!existingKab) return;
      const updatedKab: KabupatenKota = {
        ...existingKab,
        population: Math.max(0, Number(population) || 0),
      };
      setState((prev) => ({
        ...prev,
        kabupatenKota: prev.kabupatenKota.map((k) =>
          k.id === kabupatenKotaId ? updatedKab : k
        ),
      }));
      if (firebaseSession?.isAdmin) {
        runFirestoreWrite(persistKabupatenToFirestore(updatedKab, false));
      }
    },
    [currentUser, firebaseSession, runFirestoreWrite]
  );

  const updateKecamatanPopulation = useCallback(
    (kecamatanId: string, population: number) => {
      if (!currentUser || currentUser.role !== 'dinkes') return;
      const existingKec = stateRef.current.kecamatan.find(
        (k) => k.id === kecamatanId
      );
      if (!existingKec) return;
      const updatedKec: Kecamatan = {
        ...existingKec,
        population: Math.max(0, population),
      };
      setState((prev) => ({
        ...prev,
        kecamatan: prev.kecamatan.map((k) =>
          k.id === kecamatanId ? updatedKec : k
        ),
      }));
      if (firebaseSession?.isAdmin) {
        runFirestoreWrite(persistKecamatanToFirestore(updatedKec, false));
      }
    },
    [currentUser, firebaseSession, runFirestoreWrite]
  );

  const updateKelurahanPopulation = useCallback(
    (kelurahanId: string, population: number) => {
      if (!currentUser || currentUser.role !== 'dinkes') return;
      const existingKel = stateRef.current.kelurahan.find(
        (k) => k.id === kelurahanId
      );
      if (!existingKel) return;
      const nextPop = Math.max(0, Number(population) || 0);
      const updatedKel: Kelurahan = {
        ...existingKel,
        population: nextPop,
        sasaran: nextPop > 0 ? existingKel.sasaran ?? 0 : 0,
      };
      const prevSnapshot = stateRef.current;
      const nextKelList = prevSnapshot.kelurahan.map((k) =>
        k.id === kelurahanId ? updatedKel : k
      );
      const parents = syncParentPopulations(
        prevSnapshot.kecamatan,
        prevSnapshot.kabupatenKota,
        nextKelList
      );
      setState((prev) => ({
        ...prev,
        kelurahan: nextKelList,
        kecamatan: parents.kecamatan,
        kabupatenKota: parents.kabupatenKota,
      }));
      if (firebaseSession?.isAdmin) {
        runFirestoreWrite(persistKelurahanToFirestore(updatedKel, true, false));
        persistChangedParentsToFirestore(
          prevSnapshot.kecamatan,
          parents.kecamatan,
          prevSnapshot.kabupatenKota,
          parents.kabupatenKota
        );
      }
    },
    [currentUser, firebaseSession, runFirestoreWrite, persistChangedParentsToFirestore]
  );

  const addKecamatan = useCallback(
    (payload: {
      kabupatenKotaId: string;
      name: string;
      code?: string;
      population: number;
    }): { ok: boolean; error?: string; created?: Kecamatan } => {
      if (!currentUser || currentUser.role !== 'dinkes') {
        return { ok: false, error: 'Hanya Dinkes yang dapat menambah Kecamatan.' };
      }
      const cleanName = payload.name.trim();
      if (!cleanName) {
        return { ok: false, error: 'Nama Kecamatan wajib diisi.' };
      }
      const duplicate = state.kecamatan.some(
        (k) =>
          k.kabupatenKotaId === payload.kabupatenKotaId &&
          k.name.toLowerCase() === cleanName.toLowerCase()
      );
      if (duplicate) {
        return {
          ok: false,
          error: `Kecamatan "${cleanName}" sudah ada di Kabupaten/Kota ini.`,
        };
      }
      const kab = state.kabupatenKota.find((k) => k.id === payload.kabupatenKotaId);
      const countInKab = state.kecamatan.filter(
        (k) => k.kabupatenKotaId === payload.kabupatenKotaId
      ).length;
      const autoCode = `${kab?.code ?? '3200'}${String(countInKab + 1).padStart(2, '0')}`;
      const newKec: Kecamatan = {
        id: `kec-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        code: payload.code?.trim() || autoCode,
        name: cleanName,
        kabupatenKotaId: payload.kabupatenKotaId,
        population: Math.max(0, Number(payload.population) || 0),
      };
      setState((prev) => ({
        ...prev,
        kecamatan: [...prev.kecamatan, newKec],
      }));
      if (firebaseSession?.isAdmin) {
        runFirestoreWrite(persistKecamatanToFirestore(newKec, true));
      }
      return { ok: true, created: newKec };
    },
    [currentUser, state.kecamatan, state.kabupatenKota, firebaseSession, runFirestoreWrite]
  );

  const addKelurahan = useCallback(
    (payload: {
      kabupatenKotaId: string;
      kecamatanId: string;
      puskesmasId: string;
      name: string;
      jenis: 'Desa' | 'Kelurahan';
      code?: string;
      population: number;
      sasaran?: number;
    }): { ok: boolean; error?: string; created?: Kelurahan } => {
      if (!currentUser || currentUser.role !== 'dinkes') {
        return { ok: false, error: 'Hanya Dinkes yang dapat menambah Desa/Kelurahan.' };
      }
      const cleanName = payload.name.trim();
      if (!cleanName) {
        return { ok: false, error: 'Nama Desa/Kelurahan wajib diisi.' };
      }
      const duplicate = state.kelurahan.some(
        (k) =>
          k.kecamatanId === payload.kecamatanId &&
          k.name.toLowerCase() === cleanName.toLowerCase()
      );
      if (duplicate) {
        return {
          ok: false,
          error: `${payload.jenis} "${cleanName}" sudah ada di Kecamatan ini.`,
        };
      }
      const kec = state.kecamatan.find((k) => k.id === payload.kecamatanId);
      const countInKec = state.kelurahan.filter(
        (k) => k.kecamatanId === payload.kecamatanId
      ).length;
      const typeDigit = payload.jenis === 'Kelurahan' ? '1' : '2';
      const autoCode = `${kec?.code ?? '320500'}${typeDigit}${String(
        countInKec + 1
      ).padStart(3, '0')}`;
      const cleanPop = Math.max(0, Number(payload.population) || 0);
      const cleanSasaran =
        cleanPop > 0 ? Math.max(0, Number(payload.sasaran) || 0) : 0;
      const newKel: Kelurahan = {
        id: `kel-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        code: payload.code?.trim() || autoCode,
        name: cleanName,
        jenis: payload.jenis,
        provinsiCode: '32',
        provinsiName: 'Provinsi Jawa Barat',
        kabupatenKotaId: kec?.kabupatenKotaId || payload.kabupatenKotaId,
        kecamatanId: payload.kecamatanId,
        puskesmasId: payload.puskesmasId ?? '',
        population: cleanPop,
        sasaran: cleanSasaran,
      };
      const prevSnapshot = stateRef.current;
      const nextKelList = [...prevSnapshot.kelurahan, newKel];
      const parents = syncParentPopulations(
        prevSnapshot.kecamatan,
        prevSnapshot.kabupatenKota,
        nextKelList
      );
      setState((prev) => ({
        ...prev,
        kelurahan: nextKelList,
        kecamatan: parents.kecamatan,
        kabupatenKota: parents.kabupatenKota,
      }));
      if (firebaseSession?.isAdmin) {
        runFirestoreWrite(persistKelurahanToFirestore(newKel, true, true));
        persistChangedParentsToFirestore(
          prevSnapshot.kecamatan,
          parents.kecamatan,
          prevSnapshot.kabupatenKota,
          parents.kabupatenKota
        );
      }
      return { ok: true, created: newKel };
    },
    [
      currentUser,
      state.kelurahan,
      state.kecamatan,
      firebaseSession,
      runFirestoreWrite,
      persistChangedParentsToFirestore,
    ]
  );

  const updateKelurahan = useCallback(
    (
      kelurahanId: string,
      payload: {
        jenis?: 'Desa' | 'Kelurahan';
        name?: string;
        puskesmasId?: string;
        kecamatanId?: string;
        kabupatenKotaId?: string;
        population?: number;
        sasaran?: number;
        provinsiName?: string;
      }
    ): { ok: boolean; error?: string } => {
      if (!currentUser || currentUser.role !== 'dinkes') {
        return { ok: false, error: 'Hanya Dinkes yang dapat mengubah Master Desa/Kelurahan.' };
      }
      const existing = state.kelurahan.find((k) => k.id === kelurahanId);
      if (!existing) {
        return { ok: false, error: 'Data Desa/Kelurahan tidak ditemukan.' };
      }
      const cleanName = payload.name !== undefined ? payload.name.trim() : existing.name;
      if (!cleanName) {
        return { ok: false, error: 'Nama Desa/Kelurahan tidak boleh kosong.' };
      }
      const nextKecId = payload.kecamatanId ?? existing.kecamatanId;
      const nextKec = state.kecamatan.find((k) => k.id === nextKecId);
      const nextPop =
        payload.population !== undefined
          ? Math.max(0, Number(payload.population) || 0)
          : existing.population;
      const nextSasaran =
        nextPop > 0
          ? payload.sasaran !== undefined
            ? Math.max(0, Number(payload.sasaran) || 0)
            : existing.sasaran ?? 0
          : 0;
      const updatedKel: Kelurahan = {
        ...existing,
        jenis: payload.jenis ?? existing.jenis,
        name: cleanName,
        puskesmasId:
          payload.puskesmasId !== undefined ? payload.puskesmasId : existing.puskesmasId,
        kecamatanId: nextKecId,
        kabupatenKotaId:
          payload.kabupatenKotaId ??
          nextKec?.kabupatenKotaId ??
          existing.kabupatenKotaId,
        provinsiName: payload.provinsiName ?? existing.provinsiName ?? 'Provinsi Jawa Barat',
        provinsiCode: existing.provinsiCode ?? '32',
        population: nextPop,
        sasaran: nextSasaran,
      };
      const prevSnapshot = stateRef.current;
      const nextKelList = prevSnapshot.kelurahan.map((k) =>
        k.id === kelurahanId ? updatedKel : k
      );
      const parents = syncParentPopulations(
        prevSnapshot.kecamatan,
        prevSnapshot.kabupatenKota,
        nextKelList
      );
      setState((prev) => ({
        ...prev,
        kelurahan: nextKelList,
        kecamatan: parents.kecamatan,
        kabupatenKota: parents.kabupatenKota,
      }));
      if (firebaseSession?.isAdmin) {
        runFirestoreWrite(persistKelurahanToFirestore(updatedKel, true, false));
        persistChangedParentsToFirestore(
          prevSnapshot.kecamatan,
          parents.kecamatan,
          prevSnapshot.kabupatenKota,
          parents.kabupatenKota
        );
      }
      return { ok: true };
    },
    [
      currentUser,
      state.kelurahan,
      state.kecamatan,
      firebaseSession,
      runFirestoreWrite,
      persistChangedParentsToFirestore,
    ]
  );

  const deleteKelurahan = useCallback(
    (kelurahanId: string): { ok: boolean; error?: string } => {
      if (!currentUser || currentUser.role !== 'dinkes') {
        return { ok: false, error: 'Hanya Dinkes yang dapat menghapus Master Desa/Kelurahan.' };
      }
      const hasLinkedCases = state.cases.some((c) => c.kelurahanId === kelurahanId);
      if (hasLinkedCases) {
        return {
          ok: false,
          error:
            'Desa/Kelurahan ini memiliki riwayat laporan kasus DBD dan tidak dapat dihapus.',
        };
      }
      const prevSnapshot = stateRef.current;
      const nextKelList = prevSnapshot.kelurahan.filter((k) => k.id !== kelurahanId);
      const parents = syncParentPopulations(
        prevSnapshot.kecamatan,
        prevSnapshot.kabupatenKota,
        nextKelList
      );
      setState((prev) => ({
        ...prev,
        kelurahan: nextKelList,
        kecamatan: parents.kecamatan,
        kabupatenKota: parents.kabupatenKota,
      }));
      if (firebaseSession?.isAdmin) {
        runFirestoreWrite(deleteKelurahanFromFirestore(kelurahanId));
        persistChangedParentsToFirestore(
          prevSnapshot.kecamatan,
          parents.kecamatan,
          prevSnapshot.kabupatenKota,
          parents.kabupatenKota
        );
      }
      return { ok: true };
    },
    [
      currentUser,
      state.cases,
      firebaseSession,
      runFirestoreWrite,
      persistChangedParentsToFirestore,
    ]
  );

  const assignPuskesmasWilayah = useCallback(
    (payload: {
      masterKelurahanId?: string;
      provinsiName?: string;
      kabupatenKotaId: string;
      kecamatanId: string;
      jenis: 'Desa' | 'Kelurahan';
      name?: string;
      sasaran: number;
      population: number;
    }): { ok: boolean; error?: string; item?: Kelurahan } => {
      if (!currentUser || !currentUser.puskesmasId) {
        return { ok: false, error: 'Unit Puskesmas tidak ditemukan pada sesi ini.' };
      }
      const targetPkmId = currentUser.puskesmasId;
      const cleanPopulation = Math.max(0, Number(payload.population) || 0);
      const cleanSasaran =
        cleanPopulation > 0 ? Math.max(0, Number(payload.sasaran) || 0) : 0;
      const provName = payload.provinsiName?.trim() || 'Provinsi Jawa Barat';

      if (payload.masterKelurahanId && payload.masterKelurahanId !== '__NEW__') {
        const masterTarget = state.kelurahan.find(
          (k) => k.id === payload.masterKelurahanId
        );
        if (!masterTarget) {
          return { ok: false, error: 'Data Desa/Kelurahan master tidak ditemukan.' };
        }
        const updatedItem: Kelurahan = {
          ...masterTarget,
          jenis: payload.jenis,
          provinsiCode: masterTarget.provinsiCode || '32',
          provinsiName: provName,
          kabupatenKotaId: payload.kabupatenKotaId || masterTarget.kabupatenKotaId,
          kecamatanId: payload.kecamatanId || masterTarget.kecamatanId,
          puskesmasId: targetPkmId,
          sasaran: cleanSasaran,
          population: cleanPopulation,
        };
        setState((prev) => {
          const nextKelList = prev.kelurahan.map((k) =>
            k.id === masterTarget.id ? updatedItem : k
          );
          const parents = syncParentPopulations(
            prev.kecamatan,
            prev.kabupatenKota,
            nextKelList
          );
          return {
            ...prev,
            kelurahan: nextKelList,
            kecamatan: parents.kecamatan,
            kabupatenKota: parents.kabupatenKota,
          };
        });
        if (firebaseSession) {
          runFirestoreWrite(
            persistKelurahanToFirestore(updatedItem, firebaseSession.isAdmin, false)
          );
        }
        return { ok: true, item: updatedItem };
      }

      const cleanName = payload.name?.trim() || '';
      if (!cleanName) {
        return { ok: false, error: 'Nama Desa/Kelurahan wajib dipilih atau diisi.' };
      }
      if (!payload.kecamatanId) {
        return { ok: false, error: 'Kecamatan wajib dipilih.' };
      }

      const existingSameName = state.kelurahan.find(
        (k) =>
          k.kecamatanId === payload.kecamatanId &&
          k.name.toLowerCase() === cleanName.toLowerCase()
      );
      if (existingSameName) {
        const updatedItem: Kelurahan = {
          ...existingSameName,
          jenis: payload.jenis,
          provinsiCode: existingSameName.provinsiCode || '32',
          provinsiName: provName,
          puskesmasId: targetPkmId,
          sasaran: cleanSasaran,
          population: cleanPopulation,
        };
        setState((prev) => {
          const nextKelList = prev.kelurahan.map((k) =>
            k.id === existingSameName.id ? updatedItem : k
          );
          const parents = syncParentPopulations(
            prev.kecamatan,
            prev.kabupatenKota,
            nextKelList
          );
          return {
            ...prev,
            kelurahan: nextKelList,
            kecamatan: parents.kecamatan,
            kabupatenKota: parents.kabupatenKota,
          };
        });
        if (firebaseSession) {
          runFirestoreWrite(
            persistKelurahanToFirestore(updatedItem, firebaseSession.isAdmin, false)
          );
        }
        return { ok: true, item: updatedItem };
      }

      const kec = state.kecamatan.find((k) => k.id === payload.kecamatanId);
      const countInKec = state.kelurahan.filter(
        (k) => k.kecamatanId === payload.kecamatanId
      ).length;
      const typeDigit = payload.jenis === 'Kelurahan' ? '1' : '2';
      const autoCode = `${kec?.code ?? '320500'}${typeDigit}${String(
        countInKec + 1
      ).padStart(3, '0')}`;

      const createdItem: Kelurahan = {
        id: `kel-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        code: autoCode,
        name: cleanName,
        jenis: payload.jenis,
        provinsiCode: '32',
        provinsiName: provName,
        kabupatenKotaId: kec?.kabupatenKotaId || payload.kabupatenKotaId,
        kecamatanId: payload.kecamatanId,
        puskesmasId: targetPkmId,
        population: cleanPopulation,
        sasaran: cleanSasaran,
      };
      setState((prev) => {
        const nextKelList = [...prev.kelurahan, createdItem];
        const parents = syncParentPopulations(
          prev.kecamatan,
          prev.kabupatenKota,
          nextKelList
        );
        return {
          ...prev,
          kelurahan: nextKelList,
          kecamatan: parents.kecamatan,
          kabupatenKota: parents.kabupatenKota,
        };
      });
      if (firebaseSession) {
        runFirestoreWrite(
          persistKelurahanToFirestore(createdItem, firebaseSession.isAdmin, true)
        );
      }
      return { ok: true, item: createdItem };
    },
    [currentUser, state.kelurahan, state.kecamatan, firebaseSession, runFirestoreWrite]
  );

  const updatePuskesmasWilayah = useCallback(
    (
      kelurahanId: string,
      payload: {
        selectedMasterKelurahanId?: string;
        provinsiName?: string;
        kabupatenKotaId: string;
        kecamatanId: string;
        jenis: 'Desa' | 'Kelurahan';
        name?: string;
        sasaran: number;
        population: number;
      }
    ): { ok: boolean; error?: string } => {
      if (!currentUser || !currentUser.puskesmasId) {
        return { ok: false, error: 'Unit Puskesmas tidak ditemukan pada sesi ini.' };
      }
      const targetPkmId = currentUser.puskesmasId;
      const cleanPopulation = Math.max(0, Number(payload.population) || 0);
      const cleanSasaran =
        cleanPopulation > 0 ? Math.max(0, Number(payload.sasaran) || 0) : 0;
      const provName = payload.provinsiName?.trim() || 'Provinsi Jawa Barat';

      if (
        payload.selectedMasterKelurahanId &&
        payload.selectedMasterKelurahanId !== kelurahanId
      ) {
        const nextMaster = state.kelurahan.find(
          (k) => k.id === payload.selectedMasterKelurahanId
        );
        if (!nextMaster) {
          return { ok: false, error: 'Master Desa/Kelurahan tujuan tidak ditemukan.' };
        }
        const prevKel = state.kelurahan.find((k) => k.id === kelurahanId);
        const clearedPrev =
          prevKel && prevKel.puskesmasId === targetPkmId
            ? { ...prevKel, puskesmasId: '', population: 0, sasaran: 0 }
            : null;
        const updatedNext: Kelurahan = {
          ...nextMaster,
          jenis: payload.jenis,
          provinsiCode: nextMaster.provinsiCode || '32',
          provinsiName: provName,
          kabupatenKotaId: payload.kabupatenKotaId || nextMaster.kabupatenKotaId,
          kecamatanId: payload.kecamatanId || nextMaster.kecamatanId,
          puskesmasId: targetPkmId,
          sasaran: cleanSasaran,
          population: cleanPopulation,
        };
        setState((prev) => {
          const nextKelList = prev.kelurahan.map((k) => {
            if (clearedPrev && k.id === clearedPrev.id) return clearedPrev;
            if (k.id === updatedNext.id) return updatedNext;
            return k;
          });
          const parents = syncParentPopulations(
            prev.kecamatan,
            prev.kabupatenKota,
            nextKelList
          );
          return {
            ...prev,
            kelurahan: nextKelList,
            kecamatan: parents.kecamatan,
            kabupatenKota: parents.kabupatenKota,
          };
        });
        if (firebaseSession) {
          if (clearedPrev) {
            runFirestoreWrite(
              persistKelurahanToFirestore(clearedPrev, firebaseSession.isAdmin, false)
            );
          }
          runFirestoreWrite(
            persistKelurahanToFirestore(updatedNext, firebaseSession.isAdmin, false)
          );
        }
        return { ok: true };
      }

      const existing = state.kelurahan.find((k) => k.id === kelurahanId);
      if (!existing) {
        return { ok: false, error: 'Data wilayah tidak ditemukan.' };
      }
      const cleanName = payload.name?.trim() || existing.name;
      const kec = state.kecamatan.find((k) => k.id === payload.kecamatanId);
      const updatedKel: Kelurahan = {
        ...existing,
        jenis: payload.jenis,
        name: cleanName,
        provinsiCode: existing.provinsiCode || '32',
        provinsiName: provName,
        kabupatenKotaId:
          kec?.kabupatenKotaId || payload.kabupatenKotaId || existing.kabupatenKotaId,
        kecamatanId: payload.kecamatanId || existing.kecamatanId,
        puskesmasId: targetPkmId,
        sasaran: cleanSasaran,
        population: cleanPopulation,
      };

      setState((prev) => {
        const nextKelList = prev.kelurahan.map((k) =>
          k.id === kelurahanId ? updatedKel : k
        );
        const parents = syncParentPopulations(
          prev.kecamatan,
          prev.kabupatenKota,
          nextKelList
        );
        return {
          ...prev,
          kelurahan: nextKelList,
          kecamatan: parents.kecamatan,
          kabupatenKota: parents.kabupatenKota,
        };
      });
      if (firebaseSession) {
        runFirestoreWrite(
          persistKelurahanToFirestore(updatedKel, firebaseSession.isAdmin, false)
        );
      }
      return { ok: true };
    },
    [currentUser, state.kelurahan, state.kecamatan, firebaseSession, runFirestoreWrite]
  );

  const removePuskesmasWilayah = useCallback(
    (kelurahanIds: string[]): { ok: boolean; removedCount: number; error?: string } => {
      if (!currentUser || !currentUser.puskesmasId) {
        return {
          ok: false,
          removedCount: 0,
          error: 'Unit Puskesmas tidak ditemukan pada sesi ini.',
        };
      }
      const targetPkmId = currentUser.puskesmasId;
      const idSet = new Set(kelurahanIds);
      if (idSet.size === 0) {
        return { ok: false, removedCount: 0, error: 'Tidak ada wilayah yang dipilih.' };
      }

      const updatedTargets: Kelurahan[] = [];
      stateRef.current.kelurahan.forEach((k) => {
        if (idSet.has(k.id) && k.puskesmasId === targetPkmId) {
          updatedTargets.push({ ...k, puskesmasId: '', population: 0, sasaran: 0 });
        }
      });

      setState((prev) => {
        const nextKelList = prev.kelurahan.map((k) =>
          idSet.has(k.id) && k.puskesmasId === targetPkmId
            ? { ...k, puskesmasId: '', population: 0, sasaran: 0 }
            : k
        );
        const parents = syncParentPopulations(
          prev.kecamatan,
          prev.kabupatenKota,
          nextKelList
        );
        return {
          ...prev,
          kelurahan: nextKelList,
          kecamatan: parents.kecamatan,
          kabupatenKota: parents.kabupatenKota,
        };
      });

      if (firebaseSession) {
        updatedTargets.forEach((k) => {
          runFirestoreWrite(
            persistKelurahanToFirestore(k, firebaseSession.isAdmin, false)
          );
        });
      }

      return { ok: true, removedCount: updatedTargets.length || idSet.size };
    },
    [currentUser, firebaseSession, runFirestoreWrite]
  );

  const addOfficerAccount = useCallback(
    (account: Omit<UserAccount, 'id'>): { ok: boolean; error?: string } => {
      if (!currentUser || currentUser.role !== 'dinkes') {
        return { ok: false, error: 'Hanya Dinkes yang dapat menambah akun petugas.' };
      }
      const cleanEmail = account.email.trim().toLowerCase();
      const cleanUsername = account.username?.trim();
      const emailExists = state.accounts.some(
        (a) => a.email.toLowerCase() === cleanEmail
      );
      if (emailExists) {
        return { ok: false, error: 'Email tersebut sudah terdaftar.' };
      }
      if (cleanUsername) {
        const userExists = state.accounts.some(
          (a) => a.username?.toLowerCase() === cleanUsername.toLowerCase()
        );
        if (userExists) {
          return {
            ok: false,
            error: `Username "${cleanUsername}" sudah terdaftar.`,
          };
        }
      }
      const newAcc: UserAccount = {
        ...account,
        id: `usr-${Date.now()}`,
        username: cleanUsername || undefined,
        email: cleanEmail,
      };
      setState((prev) => ({
        ...prev,
        accounts: [...prev.accounts, newAcc],
      }));
      if (firebaseSession?.isAdmin) {
        runFirestoreWrite(
          persistOfficerAccountAndInviteToFirestore(newAcc, undefined, true)
        );
      }
      return { ok: true };
    },
    [currentUser, state.accounts, firebaseSession, runFirestoreWrite]
  );

  const updateOfficerAccount = useCallback(
    async (
      accountId: string,
      payload: {
        name: string;
        username?: string;
        email: string;
        password?: string;
        role: UserRole;
        unitName?: string;
        puskesmasId?: string;
        nip: string;
        phone: string;
      }
    ): Promise<{ ok: boolean; error?: string }> => {
      if (!currentUser || currentUser.role !== 'dinkes') {
        return { ok: false, error: 'Hanya Dinkes yang dapat mengubah akun petugas.' };
      }
      const existing = stateRef.current.accounts.find((a) => a.id === accountId);
      if (!existing) {
        return { ok: false, error: 'Akun petugas tidak ditemukan.' };
      }
      const cleanName = payload.name.trim();
      const cleanEmail = payload.email.trim().toLowerCase();
      const cleanUsername =
        payload.username !== undefined ? payload.username.trim() : undefined;
      if (!cleanName || !cleanEmail) {
        return { ok: false, error: 'Nama petugas dan email login wajib diisi.' };
      }
      if (cleanUsername !== undefined) {
        if (cleanUsername.length < 3 || cleanUsername.length > 64) {
          return {
            ok: false,
            error: 'Username login harus terdiri dari 3 hingga 64 karakter.',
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
      const nextPassword = payload.password?.trim() || '';
      if (nextPassword && nextPassword.length < 6) {
        return {
          ok: false,
          error: 'Kata sandi baru minimal harus 6 karakter.',
        };
      }

      const ignoreSeedSuperAdmin = isBootstrappedAdminSession(firebaseSession);
      const otherAccounts = stateRef.current.accounts.filter(
        (a) =>
          a.id !== accountId &&
          !(ignoreSeedSuperAdmin && a.id === 'usr-super-admin')
      );

      const emailExists = otherAccounts.some(
        (a) => a.email.toLowerCase() === cleanEmail
      );
      if (emailExists) {
        return { ok: false, error: 'Email tersebut sudah terdaftar pada akun lain.' };
      }
      if (cleanUsername) {
        const userExists = otherAccounts.some(
          (a) => a.username?.toLowerCase() === cleanUsername.toLowerCase()
        );
        if (userExists) {
          return {
            ok: false,
            error: `Username "${cleanUsername}" sudah terdaftar pada akun lain.`,
          };
        }
      }

      const isFacilityRole =
        payload.role === 'puskesmas' || payload.role === 'rumah_sakit';
      const selectedFacility = isFacilityRole
        ? stateRef.current.puskesmas.find((p) => p.id === payload.puskesmasId)
        : undefined;

      if (payload.role === 'puskesmas' && !selectedFacility) {
        return { ok: false, error: 'Pilih unit Puskesmas untuk akun Puskesmas.' };
      }
      if (payload.role === 'rumah_sakit' && !selectedFacility) {
        return { ok: false, error: 'Pilih unit Rumah Sakit untuk akun Rumah Sakit.' };
      }

      const nextUnitName = isFacilityRole
        ? selectedFacility!.name
        : payload.unitName?.trim() || 'Dinas Kesehatan Kabupaten Garut';
      const nextNip = payload.nip.trim() || '-';
      const nextPhone = payload.phone.trim() || '-';
      const isEditingSelfFirebaseAccount =
        Boolean(firebaseSession) && accountId === firebaseSession?.firebaseUser.uid;

      if (isEditingSelfFirebaseAccount && firebaseSession) {
        const profRes = await persistUserProfileToFirestore({
          displayName: cleanName,
          ...(cleanUsername !== undefined
            ? { username: cleanUsername, prevUsername: existing.username }
            : {}),
          unitName: nextUnitName,
          email: cleanEmail,
          nip: nextNip,
          phone: nextPhone,
        });
        if (!profRes.ok) {
          return {
            ok: false,
            error:
              profRes.error ||
              'Gagal memperbarui data akun administrator ke Cloud Firestore.',
          };
        }

        if (nextPassword) {
          const pwRes = await changeFirebasePasswordForCurrentUser({
            currentPassword: '',
            newPassword: nextPassword,
            skipCurrentPasswordIfUnset: true,
          });
          if (!pwRes.ok) {
            return {
              ok: false,
              error:
                pwRes.error ||
                'Data profil tersimpan, tetapi gagal memperbarui kata sandi Firebase Auth.',
            };
          }
          setHasPasswordProvider(true);
        }

        const isRealEmail = !cleanEmail.endsWith('@sismonev-dbd.internal');
        setFirebaseSession((prev) =>
          prev
            ? {
                ...prev,
                profile: {
                  ...prev.profile,
                  displayName: cleanName,
                  unitName: nextUnitName,
                  ...(cleanUsername ? { username: cleanUsername } : {}),
                  ...(isRealEmail ? { email: cleanEmail, hasLinkedEmail: true } : {}),
                },
                privateInfo: {
                  ...prev.privateInfo,
                  ...(cleanUsername ? { username: cleanUsername } : {}),
                  email: cleanEmail,
                  hasLinkedEmail: isRealEmail,
                  nip: nextNip,
                  phone: nextPhone,
                },
              }
            : prev
        );
      }

      const updated: UserAccount = {
        ...existing,
        name: cleanName,
        username: cleanUsername || existing.username,
        email: cleanEmail,
        password: nextPassword ? nextPassword : existing.password,
        role: payload.role,
        unitName: nextUnitName,
        puskesmasId: isFacilityRole ? selectedFacility!.id : undefined,
        kecamatanId: isFacilityRole ? selectedFacility!.kecamatanId : undefined,
        kabupatenKotaId: isFacilityRole
          ? selectedFacility!.kabupatenKotaId
          : existing.kabupatenKotaId,
        nip: nextNip,
        phone: nextPhone,
      };

      setState((prev) => ({
        ...prev,
        accounts: prev.accounts.map((a) => (a.id === accountId ? updated : a)),
      }));
      if (firebaseSession?.isAdmin && !isEditingSelfFirebaseAccount) {
        runFirestoreWrite(
          persistOfficerAccountAndInviteToFirestore(updated, existing.email, false)
        );
      }
      return { ok: true };
    },
    [currentUser, firebaseSession, runFirestoreWrite]
  );

  const deleteOfficerAccounts = useCallback(
    (
      accountIds: string[]
    ): { ok: boolean; deletedCount: number; error?: string } => {
      if (!currentUser || currentUser.role !== 'dinkes') {
        return {
          ok: false,
          deletedCount: 0,
          error: 'Hanya Dinkes yang dapat menghapus akun petugas.',
        };
      }
      const activeAccountId = rawUser?.id;
      const targetIds = new Set(
        accountIds.filter((id) => id && id !== activeAccountId)
      );
      if (targetIds.size === 0) {
        const triedSelf = activeAccountId ? accountIds.includes(activeAccountId) : false;
        return {
          ok: false,
          deletedCount: 0,
          error: triedSelf
            ? 'Akun yang sedang aktif digunakan tidak dapat dihapus.'
            : 'Pilih minimal satu akun untuk dihapus.',
        };
      }
      const accountsToDelete = stateRef.current.accounts.filter((a) =>
        targetIds.has(a.id)
      );
      if (accountsToDelete.length === 0) {
        return {
          ok: false,
          deletedCount: 0,
          error: 'Akun yang dipilih tidak ditemukan.',
        };
      }
      setState((prev) => ({
        ...prev,
        accounts: prev.accounts.filter((a) => !targetIds.has(a.id)),
      }));
      if (firebaseSession?.isAdmin) {
        runFirestoreWrite(deleteOfficerAccountAndInviteFromFirestore(accountsToDelete));
      }
      return { ok: true, deletedCount: accountsToDelete.length };
    },
    [currentUser, rawUser?.id, firebaseSession, runFirestoreWrite]
  );

  const addPuskesmas = useCallback(
    (payload: {
      name: string;
      code?: string;
      kodeKemenkes?: string;
      kategori?: string;
      kabupatenKotaId?: string;
      kecamatanId: string;
      address?: string;
      kepalaPuskesmas?: string;
      nipKepalaPuskesmas?: string;
      facilityType?: 'puskesmas' | 'rs_klinik';
    }): { ok: boolean; error?: string; created?: Puskesmas } => {
      if (!currentUser) {
        return { ok: false, error: 'Sesi pengguna tidak valid.' };
      }
      if (currentUser.role !== 'dinkes' && payload.facilityType !== 'rs_klinik') {
        return { ok: false, error: 'Hanya Dinkes yang dapat menambah daftar Puskesmas.' };
      }
      const cleanName = payload.name.trim();
      if (!cleanName) {
        return { ok: false, error: 'Nama fasilitas kesehatan wajib diisi.' };
      }
      const duplicate = state.puskesmas.some(
        (p) =>
          p.name.toLowerCase() === cleanName.toLowerCase() &&
          p.kabupatenKotaId === (payload.kabupatenKotaId || p.kabupatenKotaId)
      );
      if (duplicate) {
        return { ok: false, error: `Fasilitas "${cleanName}" sudah ada di dalam daftar.` };
      }
      const kec = state.kecamatan.find((k) => k.id === payload.kecamatanId);
      const kabId = payload.kabupatenKotaId || kec?.kabupatenKotaId || 'kab-3205';
      const nextNum = state.puskesmas.length + 1;
      const cleanKemenkes = payload.kodeKemenkes?.trim() || payload.code?.trim() || '';
      const isRs =
        payload.facilityType === 'rs_klinik' ||
        payload.kategori?.toLowerCase().includes('rs') ||
        payload.kategori?.toLowerCase().includes('klinik') ||
        payload.kategori?.toLowerCase().includes('rumah sakit');
      const autoCode = isRs
        ? `RS-${String(nextNum).padStart(3, '0')}`
        : `PKM-${String(nextNum).padStart(3, '0')}`;
      const cleanCode = cleanKemenkes || autoCode;
      const newPkm: Puskesmas = {
        id: `pkm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        code: cleanCode,
        kodeKemenkes: cleanKemenkes || undefined,
        kategori: payload.kategori?.trim() || (isRs ? 'Rumah Sakit Umum' : 'Non Rawat Inap'),
        name: cleanName,
        kabupatenKotaId: kabId,
        kecamatanId: payload.kecamatanId,
        address: payload.address?.trim() || '-',
        kepalaPuskesmas: payload.kepalaPuskesmas?.trim() || '-',
        nipKepalaPuskesmas: payload.nipKepalaPuskesmas?.trim() || '-',
        facilityType: payload.facilityType || (isRs ? 'rs_klinik' : 'puskesmas'),
      };
      setState((prev) => ({
        ...prev,
        puskesmas: [...prev.puskesmas, newPkm],
      }));
      if (firebaseSession && (firebaseSession.isAdmin || newPkm.facilityType === 'rs_klinik')) {
        runFirestoreWrite(persistPuskesmasToFirestore(newPkm, true));
      }
      return { ok: true, created: newPkm };
    },
    [currentUser, state.puskesmas, state.kecamatan, firebaseSession, runFirestoreWrite]
  );

  const addPuskesmasBatch = useCallback(
    (
      names: string[],
      kecamatanId: string,
      kabupatenKotaId?: string
    ): { ok: boolean; addedCount: number; skippedNames: string[]; error?: string } => {
      if (!currentUser || currentUser.role !== 'dinkes') {
        return {
          ok: false,
          addedCount: 0,
          skippedNames: [],
          error: 'Hanya Dinkes yang dapat menambah daftar Puskesmas.',
        };
      }
      const cleaned = names.map((n) => n.trim()).filter(Boolean);
      if (cleaned.length === 0) {
        return {
          ok: false,
          addedCount: 0,
          skippedNames: [],
          error: 'Masukkan minimal satu nama Puskesmas.',
        };
      }

      const kec = state.kecamatan.find((k) => k.id === kecamatanId);
      const kabId = kabupatenKotaId || kec?.kabupatenKotaId || 'kab-3205';

      const existingNames = new Set(
        state.puskesmas
          .filter((p) => p.kabupatenKotaId === kabId)
          .map((p) => p.name.toLowerCase())
      );
      const toAdd: Puskesmas[] = [];
      const skippedNames: string[] = [];
      let indexOffset = state.puskesmas.length + 1;

      cleaned.forEach((rawLine, idx) => {
        const parts = rawLine.split('|').map((s) => s.trim());
        const hasExplicitCode = parts.length >= 2 && parts[0].length > 0 && parts[1].length > 0;
        const explicitCode = hasExplicitCode ? parts[0] : '';
        const rawName = hasExplicitCode ? parts[1] : rawLine;

        const key = rawName.toLowerCase();
        if (existingNames.has(key)) {
          skippedNames.push(rawName);
          return;
        }
        existingNames.add(key);
        const autoCode = `PKM-${String(indexOffset++).padStart(3, '0')}`;
        toAdd.push({
          id: `pkm-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
          code: explicitCode || autoCode,
          kodeKemenkes: explicitCode || undefined,
          kategori: 'Non Rawat Inap',
          name: rawName,
          kabupatenKotaId: kabId,
          kecamatanId,
          address: '-',
          kepalaPuskesmas: '-',
        });
      });

      if (toAdd.length === 0) {
        return {
          ok: false,
          addedCount: 0,
          skippedNames,
          error: 'Semua nama Puskesmas yang dimasukkan sudah terdaftar.',
        };
      }

      setState((prev) => ({
        ...prev,
        puskesmas: [...prev.puskesmas, ...toAdd],
      }));
      if (firebaseSession?.isAdmin) {
        toAdd.forEach((pkm) => {
          runFirestoreWrite(persistPuskesmasToFirestore(pkm, true));
        });
      }

      return { ok: true, addedCount: toAdd.length, skippedNames };
    },
    [currentUser, state.puskesmas, state.kecamatan, firebaseSession, runFirestoreWrite]
  );

  const updatePuskesmas = useCallback(
    (
      id: string,
      payload: Partial<Omit<Puskesmas, 'id'>>
    ): { ok: boolean; error?: string } => {
      if (!currentUser || currentUser.role !== 'dinkes') {
        return { ok: false, error: 'Hanya Dinkes yang dapat mengubah data Puskesmas.' };
      }
      if (payload.name !== undefined && !payload.name.trim()) {
        return { ok: false, error: 'Nama Puskesmas tidak boleh kosong.' };
      }
      const existingPkm = stateRef.current.puskesmas.find((p) => p.id === id);
      if (!existingPkm) {
        return { ok: false, error: 'Puskesmas tidak ditemukan.' };
      }
      const nextKec = payload.kecamatanId
        ? state.kecamatan.find((k) => k.id === payload.kecamatanId)
        : undefined;
      const trimmedName = payload.name !== undefined ? payload.name.trim() : undefined;
      const updatedPkm: Puskesmas = {
        ...existingPkm,
        ...payload,
        kabupatenKotaId:
          payload.kabupatenKotaId ||
          nextKec?.kabupatenKotaId ||
          existingPkm.kabupatenKotaId,
        name: trimmedName ?? existingPkm.name,
        code:
          payload.kodeKemenkes !== undefined
            ? payload.kodeKemenkes.trim() || existingPkm.code
            : payload.code !== undefined
              ? payload.code.trim()
              : existingPkm.code,
        kodeKemenkes:
          payload.kodeKemenkes !== undefined
            ? payload.kodeKemenkes.trim() || undefined
            : existingPkm.kodeKemenkes,
        address:
          payload.address !== undefined ? payload.address.trim() : existingPkm.address,
        kepalaPuskesmas:
          payload.kepalaPuskesmas !== undefined
            ? payload.kepalaPuskesmas.trim()
            : existingPkm.kepalaPuskesmas,
        nipKepalaPuskesmas:
          payload.nipKepalaPuskesmas !== undefined
            ? payload.nipKepalaPuskesmas.trim()
            : existingPkm.nipKepalaPuskesmas,
        phone: payload.phone !== undefined ? payload.phone.trim() : existingPkm.phone,
        emailUnit:
          payload.emailUnit !== undefined
            ? payload.emailUnit.trim()
            : existingPkm.emailUnit,
      };
      setState((prev) => ({
        ...prev,
        puskesmas: prev.puskesmas.map((p) => (p.id === id ? updatedPkm : p)),
        accounts: prev.accounts.map((acc) =>
          acc.puskesmasId === id
            ? {
                ...acc,
                unitName: trimmedName ?? acc.unitName,
                kecamatanId: payload.kecamatanId ?? acc.kecamatanId,
              }
            : acc
        ),
      }));
      if (firebaseSession?.isAdmin) {
        runFirestoreWrite(persistPuskesmasToFirestore(updatedPkm, false));
      }
      return { ok: true };
    },
    [currentUser, state.kecamatan, firebaseSession, runFirestoreWrite]
  );

  const updateOwnPuskesmasProfile = useCallback(
    (payload: {
      name: string;
      kategori: string;
      kepalaPuskesmas: string;
      nipKepalaPuskesmas: string;
      address: string;
      phone: string;
      emailUnit: string;
      kecamatanId: string;
    }): { ok: boolean; error?: string } => {
      if (!currentUser || !currentUser.puskesmasId) {
        return { ok: false, error: 'Unit Puskesmas tidak ditemukan pada sesi ini.' };
      }
      const cleanName = payload.name.trim();
      if (!cleanName) {
        return { ok: false, error: 'Nama Unit Puskesmas wajib diisi.' };
      }
      const targetId = currentUser.puskesmasId;
      const duplicate = state.puskesmas.some(
        (p) =>
          p.id !== targetId && p.name.toLowerCase() === cleanName.toLowerCase()
      );
      if (duplicate) {
        return {
          ok: false,
          error: `Nama "${cleanName}" sudah digunakan oleh Puskesmas lain.`,
        };
      }
      const existingPkm = state.puskesmas.find((p) => p.id === targetId);
      if (!existingPkm) {
        return { ok: false, error: 'Data unit Puskesmas tidak ditemukan.' };
      }
      const nextKec = state.kecamatan.find((k) => k.id === payload.kecamatanId);
      const updatedPkm: Puskesmas = {
        ...existingPkm,
        name: cleanName,
        kategori: payload.kategori.trim() || existingPkm.kategori || 'Non Rawat Inap',
        kepalaPuskesmas: payload.kepalaPuskesmas.trim() || '-',
        nipKepalaPuskesmas: payload.nipKepalaPuskesmas.trim() || '-',
        address: payload.address.trim() || '-',
        phone: payload.phone.trim() || '-',
        emailUnit: payload.emailUnit.trim() || '-',
        kecamatanId: payload.kecamatanId || existingPkm.kecamatanId,
        kabupatenKotaId: nextKec?.kabupatenKotaId || existingPkm.kabupatenKotaId,
      };

      setState((prev) => ({
        ...prev,
        puskesmas: prev.puskesmas.map((p) => (p.id === targetId ? updatedPkm : p)),
        accounts: prev.accounts.map((acc) =>
          acc.puskesmasId === targetId
            ? {
                ...acc,
                unitName: cleanName,
                kecamatanId: payload.kecamatanId || acc.kecamatanId,
              }
            : acc
        ),
      }));
      if (firebaseSession) {
        runFirestoreWrite(persistPuskesmasToFirestore(updatedPkm, false));
      }
      return { ok: true };
    },
    [currentUser, state.puskesmas, state.kecamatan, firebaseSession, runFirestoreWrite]
  );

  const deletePuskesmas = useCallback(
    (id: string): { ok: boolean; error?: string } => {
      if (!currentUser || currentUser.role !== 'dinkes') {
        return { ok: false, error: 'Hanya Dinkes yang dapat menghapus Puskesmas.' };
      }
      const hasLinkedCases = state.cases.some((c) => c.puskesmasId === id);
      if (hasLinkedCases) {
        return {
          ok: false,
          error:
            'Puskesmas ini memiliki riwayat laporan kasus DBD dan tidak dapat dihapus.',
        };
      }
      setState((prev) => ({
        ...prev,
        puskesmas: prev.puskesmas.filter((p) => p.id !== id),
      }));
      if (firebaseSession?.isAdmin) {
        runFirestoreWrite(deletePuskesmasFromFirestore(id));
      }
      return { ok: true };
    },
    [currentUser, state.cases, firebaseSession, runFirestoreWrite]
  );

  const addMediaItem = useCallback(
    (item: Omit<MediaContentItem, 'id'>) => {
      const created: MediaContentItem = {
        ...item,
        id: `media-${Date.now()}`,
      };
      setState((prev) => ({
        ...prev,
        mediaItems: [created, ...prev.mediaItems],
      }));
      if (firebaseSession?.isAdmin) {
        runFirestoreWrite(persistMediaToFirestore(created, true));
      }
      return created;
    },
    [firebaseSession, runFirestoreWrite]
  );

  const updateMediaItemImage = useCallback(
    (id: string, imageUrl: string) => {
      const existingMedia = stateRef.current.mediaItems.find((m) => m.id === id);
      setState((prev) => ({
        ...prev,
        mediaItems: prev.mediaItems.map((m) =>
          m.id === id ? { ...m, imageUrl } : m
        ),
      }));
      if (firebaseSession?.isAdmin && existingMedia) {
        runFirestoreWrite(
          persistMediaToFirestore({ ...existingMedia, imageUrl }, false)
        );
      }
    },
    [firebaseSession, runFirestoreWrite]
  );

  const deleteMediaItem = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        mediaItems: prev.mediaItems.filter((m) => m.id !== id),
      }));
      if (firebaseSession?.isAdmin) {
        runFirestoreWrite(deleteMediaFromFirestore(id));
      }
    },
    [firebaseSession, runFirestoreWrite]
  );

  const updatePortalLogo = useCallback(
    (scopeKey: string, imageUrl: string) => {
      setState((prev) => ({
        ...prev,
        portalLogos: {
          ...prev.portalLogos,
          [scopeKey]: imageUrl,
        },
      }));
      if (firebaseSession?.isAdmin) {
        runFirestoreWrite(persistPortalLogoToFirestore(scopeKey, imageUrl));
      }
    },
    [firebaseSession, runFirestoreWrite]
  );

  const removePortalLogo = useCallback(
    (scopeKey: string) => {
      setState((prev) => {
        const next = { ...prev.portalLogos };
        delete next[scopeKey];
        return {
          ...prev,
          portalLogos: next,
        };
      });
      if (firebaseSession?.isAdmin) {
        runFirestoreWrite(deletePortalLogoFromFirestore(scopeKey));
      }
    },
    [firebaseSession, runFirestoreWrite]
  );

  const applyLogoToAllPuskesmas = useCallback(
    (imageUrl: string) => {
      const prevLogos = stateRef.current.portalLogos;
      const pkmOnlyIds = new Set(
        stateRef.current.puskesmas
          .filter((p) => p.facilityType !== 'rs_klinik')
          .map((p) => p.id)
      );
      setState((prev) => {
        const nextLogos: Record<string, string> = {};
        Object.entries(prev.portalLogos).forEach(([k, v]) => {
          if (k !== 'puskesmas-default' && !pkmOnlyIds.has(k) && v) {
            nextLogos[k] = v;
          }
        });
        if (imageUrl) {
          nextLogos['puskesmas-default'] = imageUrl;
        }
        return {
          ...prev,
          portalLogos: nextLogos,
        };
      });
      if (firebaseSession?.isAdmin) {
        Object.keys(prevLogos).forEach((k) => {
          if (pkmOnlyIds.has(k)) {
            runFirestoreWrite(deletePortalLogoFromFirestore(k));
          }
        });
        runFirestoreWrite(
          imageUrl
            ? persistPortalLogoToFirestore('puskesmas-default', imageUrl)
            : deletePortalLogoFromFirestore('puskesmas-default')
        );
      }
    },
    [firebaseSession, runFirestoreWrite]
  );

  const applyLogoToAllRs = useCallback(
    (imageUrl: string) => {
      const prevLogos = stateRef.current.portalLogos;
      const rsOnlyIds = new Set(
        stateRef.current.puskesmas
          .filter((p) => p.facilityType === 'rs_klinik')
          .map((p) => p.id)
      );
      setState((prev) => {
        const nextLogos: Record<string, string> = {};
        Object.entries(prev.portalLogos).forEach(([k, v]) => {
          if (k !== 'rs-default' && !rsOnlyIds.has(k) && v) {
            nextLogos[k] = v;
          }
        });
        if (imageUrl) {
          nextLogos['rs-default'] = imageUrl;
        }
        return {
          ...prev,
          portalLogos: nextLogos,
        };
      });
      if (firebaseSession?.isAdmin) {
        Object.keys(prevLogos).forEach((k) => {
          if (rsOnlyIds.has(k)) {
            runFirestoreWrite(deletePortalLogoFromFirestore(k));
          }
        });
        runFirestoreWrite(
          imageUrl
            ? persistPortalLogoToFirestore('rs-default', imageUrl)
            : deletePortalLogoFromFirestore('rs-default')
        );
      }
    },
    [firebaseSession, runFirestoreWrite]
  );

  const replacePortalLogos = useCallback(
    (nextLogos: Record<string, string>) => {
      const prevKeys = Object.keys(stateRef.current.portalLogos);
      setState((prev) => ({
        ...prev,
        portalLogos: nextLogos,
      }));
      if (firebaseSession?.isAdmin) {
        Object.entries(nextLogos).forEach(([k, url]) => {
          if (url) {
            runFirestoreWrite(persistPortalLogoToFirestore(k, url));
          }
        });
        prevKeys.forEach((k) => {
          if (!nextLogos[k]) {
            runFirestoreWrite(deletePortalLogoFromFirestore(k));
          }
        });
      }
    },
    [firebaseSession, runFirestoreWrite]
  );

  const commitSystemSettings = useCallback(
    (updater: (current: SystemSettings) => SystemSettings) => {
      const next = updater(stateRef.current.systemSettings);
      setState((prev) => ({
        ...prev,
        systemSettings: updater(prev.systemSettings),
      }));
      if (firebaseSession?.isAdmin) {
        runFirestoreWrite(persistAppSettingsNow(next));
      }
    },
    [firebaseSession, runFirestoreWrite]
  );

  const updateThemePreset = useCallback(
    (themePresetId: ThemePresetId) => {
      commitSystemSettings((s) => ({ ...s, themePresetId }));
    },
    [commitSystemSettings]
  );

  const updateTypographyPreset = useCallback(
    (typographyPresetId: TypographyPresetId) => {
      commitSystemSettings((s) => ({
        ...s,
        typographyPresetId,
        typographySettings: {
          ...s.typographySettings,
          presetId: typographyPresetId,
        },
      }));
    },
    [commitSystemSettings]
  );

  const updateTypographySettings = useCallback(
    (typographySettings: TypographySettings) => {
      commitSystemSettings((s) => ({
        ...s,
        typographyPresetId: typographySettings.presetId,
        typographySettings,
      }));
    },
    [commitSystemSettings]
  );

  const updateHomeSettings = useCallback(
    (patch: Partial<HomeLandingSettings>) => {
      commitSystemSettings((s) => ({
        ...s,
        homeSettings: {
          ...s.homeSettings,
          ...patch,
        },
      }));
    },
    [commitSystemSettings]
  );

  const resetHomeSettings = useCallback(() => {
    commitSystemSettings((s) => ({
      ...s,
      homeSettings: DEFAULT_HOME_SETTINGS,
    }));
  }, [commitSystemSettings]);

  const updateTopHeaderSettings = useCallback(
    (patch: Partial<TopHeaderSettings>) => {
      commitSystemSettings((s) => ({
        ...s,
        topHeaderSettings: {
          ...s.topHeaderSettings,
          ...patch,
        },
      }));
    },
    [commitSystemSettings]
  );

  const resetTopHeaderSettings = useCallback(() => {
    commitSystemSettings((s) => ({
      ...s,
      topHeaderSettings: DEFAULT_TOP_HEADER_SETTINGS,
    }));
  }, [commitSystemSettings]);

  const updateLoginFormSettings = useCallback(
    (patch: Partial<LoginFormSettings>) => {
      commitSystemSettings((s) => ({
        ...s,
        loginFormSettings: {
          ...s.loginFormSettings,
          ...patch,
        },
      }));
    },
    [commitSystemSettings]
  );

  const resetLoginFormSettings = useCallback(() => {
    commitSystemSettings((s) => ({
      ...s,
      loginFormSettings: DEFAULT_LOGIN_FORM_SETTINGS,
    }));
  }, [commitSystemSettings]);

  const updateDinkesPageSettings = useCallback(
    (patch: Partial<DinkesPageSettings>) => {
      commitSystemSettings((s) => ({
        ...s,
        dinkesPageSettings: {
          ...s.dinkesPageSettings,
          ...patch,
        },
      }));
    },
    [commitSystemSettings]
  );

  const resetDinkesPageSettings = useCallback(() => {
    commitSystemSettings((s) => ({
      ...s,
      dinkesPageSettings: DEFAULT_DINKES_PAGE_SETTINGS,
    }));
  }, [commitSystemSettings]);

  const updatePuskesmasPageSettings = useCallback(
    (patch: Partial<PuskesmasPageSettings>) => {
      commitSystemSettings((s) => ({
        ...s,
        puskesmasPageSettings: {
          ...s.puskesmasPageSettings,
          ...patch,
        },
      }));
    },
    [commitSystemSettings]
  );

  const resetPuskesmasPageSettings = useCallback(() => {
    commitSystemSettings((s) => ({
      ...s,
      puskesmasPageSettings: DEFAULT_PUSKESMAS_PAGE_SETTINGS,
    }));
  }, [commitSystemSettings]);

  const updateRsPageSettings = useCallback(
    (patch: Partial<RsPageSettings>) => {
      commitSystemSettings((s) => ({
        ...s,
        rsPageSettings: {
          ...s.rsPageSettings,
          ...patch,
        },
      }));
    },
    [commitSystemSettings]
  );

  const resetRsPageSettings = useCallback(() => {
    commitSystemSettings((s) => ({
      ...s,
      rsPageSettings: DEFAULT_RS_PAGE_SETTINGS,
    }));
  }, [commitSystemSettings]);

  const resetDemoData = useCallback(() => {
    const snap = stateRef.current;
    setState((prev) => ({
      cases: INITIAL_CASES,
      kabupatenKota: INITIAL_KABUPATEN_KOTA,
      kecamatan: INITIAL_KECAMATAN,
      puskesmas: INITIAL_PUSKESMAS,
      kelurahan: INITIAL_KELURAHAN,
      accounts: INITIAL_ACCOUNTS,
      mediaItems: INITIAL_MEDIA_CONTENT,
      portalLogos: prev.portalLogos,
      systemSettings: prev.systemSettings,
      currentUserId: prev.currentUserId,
      adminPortalRole: 'dinkes',
      adminPuskesmasId: DEFAULT_ADMIN_PUSKESMAS_ID,
      cloudAuthoritative: prev.cloudAuthoritative,
    }));
    if (firebaseSession?.isAdmin) {
      runFirestoreWrite(
        seedInitialFirestoreIfNeeded(
          firebaseSession,
          {
            cases: INITIAL_CASES,
            kabupatenKota: INITIAL_KABUPATEN_KOTA,
            kecamatan: INITIAL_KECAMATAN,
            puskesmas: INITIAL_PUSKESMAS,
            kelurahan: INITIAL_KELURAHAN,
            accounts: INITIAL_ACCOUNTS,
            mediaItems: INITIAL_MEDIA_CONTENT,
            portalLogos: snap.portalLogos,
            systemSettings: snap.systemSettings,
          },
          true
        ).then(() => undefined)
      );
    }
  }, [firebaseSession, runFirestoreWrite]);

  return {
    currentUser,
    rawAccount: rawUser,
    accounts: state.accounts,
    cases: state.cases,
    kabupatenKotaList: state.kabupatenKota,
    kecamatanList: state.kecamatan,
    puskesmasList: state.puskesmas,
    kelurahanList: state.kelurahan,
    mediaItems: state.mediaItems,
    portalLogos: state.portalLogos,
    systemSettings: state.systemSettings,
    firebaseConnected: Boolean(firebaseSession),
    isFirebaseAdmin: Boolean(firebaseSession?.isAdmin),
    firebaseAuthEmail: firebaseSession?.firebaseUser.email || null,
    hasPasswordProvider,
    hasLinkedEmail: Boolean(
      firebaseSession?.privateInfo.hasLinkedEmail ||
        firebaseSession?.profile.hasLinkedEmail ||
        (rawUser?.email && !rawUser.email.endsWith('@sismonev-dbd.internal'))
    ),
    cloudSynced,
    authReady,
    hasMoreCases: Boolean(casesCursor?.hasMore),
    loadingMoreCases,
    totalCloudCasesCount: casesCursor?.totalCount ?? null,
    loadMoreCases,
    syncError,
    clearSyncError,
    retryCloudSync,
    login,
    signUp,
    loginWithGoogle,
    linkUserEmail,
    switchAdminPortal,
    loginAsAccount,
    logout,
    updateAccountProfile,
    changeAccountPassword,
    resetAccountPasswordById,
    updateOwnPuskesmasProfile,
    addCase,
    updateCase,
    deleteCase,
    deleteCasesBatch,
    approveBackdate,
    rejectBackdate,
    addMonitoringEntry,
    updateMonitoringOutcome,
    verifyCase,
    updateKabupatenPopulation,
    updateKecamatanPopulation,
    updateKelurahanPopulation,
    addKecamatan,
    addKelurahan,
    updateKelurahan,
    deleteKelurahan,
    assignPuskesmasWilayah,
    updatePuskesmasWilayah,
    removePuskesmasWilayah,
    addOfficerAccount,
    updateOfficerAccount,
    deleteOfficerAccounts,
    addPuskesmas,
    addPuskesmasBatch,
    updatePuskesmas,
    deletePuskesmas,
    addMediaItem,
    updateMediaItemImage,
    deleteMediaItem,
    updatePortalLogo,
    removePortalLogo,
    applyLogoToAllPuskesmas,
    applyLogoToAllRs,
    replacePortalLogos,
    updateThemePreset,
    updateTypographyPreset,
    updateTypographySettings,
    updateHomeSettings,
    resetHomeSettings,
    updateTopHeaderSettings,
    resetTopHeaderSettings,
    updateLoginFormSettings,
    resetLoginFormSettings,
    updateDinkesPageSettings,
    resetDinkesPageSettings,
    updatePuskesmasPageSettings,
    resetPuskesmasPageSettings,
    updateRsPageSettings,
    resetRsPageSettings,
    resetDemoData,
  };
}
