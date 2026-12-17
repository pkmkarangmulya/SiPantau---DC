import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CaseDetailModal } from './components/CaseDetailModal';
import { CaseFormModal } from './components/CaseFormModal';
import { CasesView } from './components/CasesView';
import { DashboardView } from './components/DashboardView';
import { ExportCenterView } from './components/ExportCenterView';
import { ExportPreviewModal } from './components/ExportPreviewModal';
import { MasterDataView } from './components/MasterDataView';
import { MonitoringCasesView } from './components/MonitoringCasesView';
import { PublicPortalView } from './components/PublicPortalView';
import { PuskesmasListView } from './components/PuskesmasListView';
import { PuskesmasProfileView } from './components/PuskesmasProfileView';
import { DinkesProfileView } from './components/DinkesProfileView';
import { RecapView } from './components/RecapView';
import { RoomPuskesmasView } from './components/RoomPuskesmasView';
import {
  SettingsSystemView,
  SettingsSubMenu,
  HomeSettingSection,
} from './components/SettingsSystemView';
import { Sidebar } from './components/Sidebar';
import { TopHeaderBar } from './components/TopHeaderBar';
import { VectorControlView } from './components/VectorControlView';
import {
  AjaxNavPayload,
  MASTER_SUB_MENU_TITLES,
  SETTINGS_SUB_MENU_TITLES,
  getInitialMasterSubMenuFromUrl,
  getInitialSettingsSubMenuFromUrl,
  getInitialTabFromUrl,
  navigateModuleAjax,
} from './services/ajaxNavigator';
import { CaseInputPayload, useDbdStore } from './store/useDbdStore';
import { ActiveTab, DbdCase, MasterSubMenu, Puskesmas, UserRole } from './types/dbd';
import { computeRegionalRecap } from './utils/epidemiology';
import { exportDbdWorkbook } from './utils/excelExport';
import {
  exportDbdPdfReport,
  exportSingleCasePdfReport,
  PdfPageOrientation,
  PdfTitimangsa,
} from './utils/pdfExport';

const TAB_TITLES: Record<ActiveTab, string> = {
  dashboard: 'Ringkasan Program',
  room_puskesmas: 'Room Puskesmas',
  cases: 'Data Kasus & Input',
  monitoring: 'Monitoring Kasus',
  recap: 'Rekapitulasi Wilayah',
  vector: 'PE & Kontrol Vektor',
  export: 'Ekspor Laporan (Excel & PDF)',
  puskesmas_list: 'Daftar Nama Puskesmas',
  dinkes_profile: 'Profil Dinkes',
  cms_program: 'Program & Kegiatan',
  cms_berita: 'Berita & Informasi',
  master: 'Master Wilayah & Akun',
  settings_system: 'Settings System',
};

export default function App() {
  const {
    currentUser,
    rawAccount,
    accounts,
    cases,
    kabupatenKotaList,
    kecamatanList,
    puskesmasList,
    kelurahanList,
    mediaItems,
    portalLogos,
    systemSettings,
    firebaseConnected,
    isFirebaseAdmin,
    firebaseAuthEmail,
    hasPasswordProvider,
    hasLinkedEmail,
    cloudSynced,
    authReady,
    syncError,
    clearSyncError,
    retryCloudSync,
    login,
    signUp,
    loginWithGoogle,
    linkUserEmail,
    switchAdminPortal,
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
    replacePortalLogos,
    updateThemePreset,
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
    hasMoreCases,
    loadingMoreCases,
    totalCloudCasesCount,
    loadMoreCases,
  } = useDbdStore();

  const [resetToken, setResetToken] = useState<string | null>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('resetToken');
  });

  const clearResetToken = useCallback(() => {
    setResetToken(null);
    const url = new URL(window.location.href);
    if (url.searchParams.has('resetToken')) {
      url.searchParams.delete('resetToken');
      const next =
        url.pathname +
        (url.searchParams.toString() ? `?${url.searchParams.toString()}` : '') +
        url.hash;
      window.history.replaceState(null, '', next);
    }
  }, []);

  useEffect(() => {
    const host =
      typeof window !== 'undefined' ? window.location.hostname : '';
    const isLocalServer = host === 'localhost' || host === '127.0.0.1';
    if (!isLocalServer) return;

    const syncPayload = accounts.map((a) => ({
      id: a.id,
      name: a.name,
      email: a.email,
    }));
    void fetch('/api/auth/sync-accounts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ accounts: syncPayload }),
    }).catch(() => {
      // Ignore transient network errors when syncing accounts
    });
  }, [accounts]);

  const [activeTab, setActiveTab] = useState<ActiveTab>(() =>
    getInitialTabFromUrl()
  );
  const [activeSettingsSubMenu, setActiveSettingsSubMenu] =
    useState<SettingsSubMenu>(() => getInitialSettingsSubMenuFromUrl());
  const [activeMasterSubMenu, setActiveMasterSubMenu] =
    useState<MasterSubMenu>(() => getInitialMasterSubMenuFromUrl());
  const [activePuskesmasSubMenu, setActivePuskesmasSubMenu] =
    useState<'puskesmas' | 'rs_klinik'>('puskesmas');
  const [navigatingTab, setNavigatingTab] = useState<ActiveTab | null>(null);
  const [navigatingSubMenu, setNavigatingSubMenu] =
    useState<SettingsSubMenu | null>(null);
  const [navigatingMasterSubMenu, setNavigatingMasterSubMenu] =
    useState<MasterSubMenu | null>(null);
  const [navigatingPuskesmasSubMenu, setNavigatingPuskesmasSubMenu] =
    useState<'puskesmas' | 'rs_klinik' | null>(null);

  const handleSelectPuskesmasSubMenu = async (sub: 'puskesmas' | 'rs_klinik') => {
    setNavigatingPuskesmasSubMenu(sub);
    await navigateViaAjax('puskesmas_list', true, currentUser?.role);
    setActivePuskesmasSubMenu(sub);
    setNavigatingPuskesmasSubMenu(null);
  };
  const [navMeta, setNavMeta] = useState<AjaxNavPayload | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingCase, setEditingCase] = useState<DbdCase | null>(null);
  const [detailCaseId, setDetailCaseId] = useState<string | null>(null);
  const [exportPreview, setExportPreview] = useState<{
    source: 'dashboard' | 'cases' | 'recap';
    cases: DbdCase[];
    periodLabel: string;
    groupBy?: 'kabupaten' | 'kecamatan' | 'puskesmas' | 'kelurahan';
    kabupatenKotaId?: string;
    title: string;
    orientation: PdfPageOrientation;
    initialTab: 'bulanan' | 'rekap';
  } | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const navAbortRef = useRef<AbortController | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((cur) => (cur === msg ? null : cur));
    }, 3500);
  };

  const navigateViaAjax = useCallback(
    async (
      tab: ActiveTab,
      pushHistory = true,
      roleOverride?: UserRole,
      subMenuOverride?: SettingsSubMenu | MasterSubMenu
    ) => {
      if (!currentUser) {
        setActiveTab(tab);
        if (subMenuOverride) {
          if (tab === 'master') {
            setActiveMasterSubMenu(subMenuOverride as MasterSubMenu);
          } else {
            setActiveSettingsSubMenu(subMenuOverride as SettingsSubMenu);
          }
        }
        return;
      }

      const effectiveRole = roleOverride ?? currentUser.role;

      // Guard Dinkes-only routes
      const resolvedTab: ActiveTab =
        (tab === 'cms_program' ||
          tab === 'cms_berita' ||
          tab === 'puskesmas_list' ||
          tab === 'dinkes_profile' ||
          tab === 'room_puskesmas' ||
          tab === 'settings_system') &&
        effectiveRole !== 'dinkes'
          ? 'dashboard'
          : tab;

      const isMasterDinkes =
        resolvedTab === 'master' && effectiveRole === 'dinkes';
      const resolvedSettingsSub: SettingsSubMenu =
        resolvedTab === 'cms_program' || resolvedTab === 'cms_berita'
          ? 'home'
          : resolvedTab === 'settings_system' && subMenuOverride
            ? (subMenuOverride as SettingsSubMenu)
            : activeSettingsSubMenu;
      const resolvedMasterSub: MasterSubMenu =
        isMasterDinkes && subMenuOverride
          ? (subMenuOverride as MasterSubMenu)
          : activeMasterSubMenu;
      const resolvedSubArg =
        resolvedTab === 'settings_system'
          ? resolvedSettingsSub
          : isMasterDinkes
            ? resolvedMasterSub
            : undefined;

      if (navAbortRef.current) {
        navAbortRef.current.abort();
      }
      const controller = new AbortController();
      navAbortRef.current = controller;
      setNavigatingTab(resolvedTab);
      setNavigatingSubMenu(
        resolvedTab === 'settings_system' ? resolvedSettingsSub : null
      );
      setNavigatingMasterSubMenu(isMasterDinkes ? resolvedMasterSub : null);

      try {
        const payload = await navigateModuleAjax(
          resolvedTab,
          effectiveRole,
          controller.signal,
          resolvedSubArg
        );
        if (controller.signal.aborted) return;

        setNavMeta(payload);
        setActiveTab(resolvedTab);
        if (
          resolvedTab === 'settings_system' ||
          resolvedTab === 'cms_program' ||
          resolvedTab === 'cms_berita'
        ) {
          setActiveSettingsSubMenu(resolvedSettingsSub);
        }
        if (isMasterDinkes) {
          setActiveMasterSubMenu(resolvedMasterSub);
        }

        if (pushHistory) {
          const nextUrl = resolvedSubArg
            ? `${window.location.pathname}?modul=${encodeURIComponent(resolvedTab)}&sub=${encodeURIComponent(resolvedSubArg)}`
            : `${window.location.pathname}?modul=${encodeURIComponent(resolvedTab)}`;
          window.history.pushState(
            { tab: resolvedTab, subMenu: resolvedSubArg },
            '',
            nextUrl
          );
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setActiveTab(resolvedTab);
        if (resolvedTab === 'settings_system') {
          setActiveSettingsSubMenu(resolvedSettingsSub);
        }
        if (isMasterDinkes) {
          setActiveMasterSubMenu(resolvedMasterSub);
        }
      } finally {
        if (!controller.signal.aborted) {
          setNavigatingTab(null);
          setNavigatingSubMenu(null);
          setNavigatingMasterSubMenu(null);
        }
      }
    },
    [currentUser, activeSettingsSubMenu, activeMasterSubMenu]
  );

  useEffect(() => {
    const onPopState = (event: PopStateEvent) => {
      if (!currentUser) return;
      const state = event.state as {
        tab?: ActiveTab;
        subMenu?: SettingsSubMenu | MasterSubMenu;
      } | null;
      const target = state?.tab || getInitialTabFromUrl();
      const targetSub =
        state?.subMenu ||
        (target === 'master'
          ? getInitialMasterSubMenuFromUrl()
          : getInitialSettingsSubMenuFromUrl());
      void navigateViaAjax(target, false, undefined, targetSub);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [currentUser, navigateViaAjax]);

  useEffect(() => {
    if (!currentUser) return;
    const initialSub =
      activeTab === 'master' && currentUser.role === 'dinkes'
        ? activeMasterSubMenu
        : activeSettingsSubMenu;
    void navigateViaAjax(activeTab, false, undefined, initialSub);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser?.id, currentUser?.role]);

  const activePuskesmas = useMemo(
    () =>
      currentUser?.puskesmasId
        ? puskesmasList.find((p) => p.id === currentUser.puskesmasId) ?? null
        : null,
    [currentUser?.puskesmasId, puskesmasList]
  );

  const scopedCases = useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.role === 'dinkes') return cases;
    if (currentUser.role === 'rumah_sakit') {
      const unitClean = (activePuskesmas?.name || currentUser.unitName || '')
        .replace(/\s*\(Mode Admin\)\s*$/i, '')
        .trim()
        .toLowerCase();
      return cases.filter(
        (c) =>
          c.puskesmasId === currentUser.puskesmasId ||
          c.reportedByUserId === currentUser.id ||
          (Boolean(unitClean) &&
            (c.faskesPerawat || '').trim().toLowerCase() === unitClean)
      );
    }
    return cases.filter((c) => c.puskesmasId === currentUser.puskesmasId);
  }, [cases, currentUser, activePuskesmas]);

  const dashboardRecapRows = useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.role === 'dinkes') {
      return computeRegionalRecap(
        scopedCases,
        'kabupaten',
        kecamatanList,
        puskesmasList,
        kelurahanList,
        kabupatenKotaList
      );
    }
    if (currentUser.role === 'rumah_sakit') {
      const rsKabId = currentUser.kabupatenKotaId || 'kab-3205';
      const rsKec = kecamatanList.filter((k) => k.kabupatenKotaId === rsKabId);
      const rsKel = kelurahanList.filter((k) => k.kabupatenKotaId === rsKabId);
      const rsKab = kabupatenKotaList.filter((k) => k.id === rsKabId);
      return computeRegionalRecap(
        scopedCases,
        'kecamatan',
        rsKec,
        puskesmasList,
        rsKel,
        rsKab
      );
    }
    const myKelurahan = kelurahanList.filter(
      (k) => k.puskesmasId === currentUser.puskesmasId
    );
    return computeRegionalRecap(
      scopedCases,
      'kelurahan',
      kecamatanList,
      puskesmasList,
      myKelurahan,
      kabupatenKotaList
    );
  }, [
    currentUser,
    scopedCases,
    kabupatenKotaList,
    kecamatanList,
    puskesmasList,
    kelurahanList,
  ]);

  const monitoringScopedCases = useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.role === 'dinkes') return cases;
    const unitClean = (activePuskesmas?.name || currentUser.unitName || '')
      .replace(/\s*\(Mode Admin\)\s*$/i, '')
      .trim()
      .toLowerCase();
    const myId = currentUser.puskesmasId || '';

    if (currentUser.role === 'puskesmas') {
      return cases.filter((c) => {
        const careType =
          c.statusPerawatan ||
          (c.statusAkhir === 'Dirawat' ? 'Rawat Inap' : 'Rawat Jalan');
        if (careType === 'Rawat Jalan') {
          return Boolean(myId) && c.puskesmasId === myId;
        }
        return (
          (Boolean(myId) && c.faskesPerawatId === myId) ||
          (Boolean(unitClean) &&
            (c.faskesPerawat || '').trim().toLowerCase() === unitClean)
        );
      });
    }

    return cases.filter((c) => {
      const careType = c.statusPerawatan || 'Rawat Inap';
      if (careType === 'Rawat Jalan') {
        return (
          c.reportedByUserId === currentUser.id ||
          (Boolean(myId) &&
            (c.puskesmasId === myId || c.faskesPerawatId === myId))
        );
      }
      return (
        (Boolean(myId) && c.faskesPerawatId === myId) ||
        (Boolean(unitClean) &&
          (c.faskesPerawat || '').trim().toLowerCase() === unitClean)
      );
    });
  }, [cases, currentUser, activePuskesmas]);

  const detailCase = useMemo(
    () =>
      scopedCases.find((c) => c.id === detailCaseId) ??
      monitoringScopedCases.find((c) => c.id === detailCaseId) ??
      null,
    [scopedCases, monitoringScopedCases, detailCaseId]
  );

  const pendingVerifyCount = useMemo(
    () =>
      scopedCases.filter((c) => c.verificationStatus === 'Menunggu Verifikasi')
        .length,
    [scopedCases]
  );

  const pendingPeCount = useMemo(
    () => scopedCases.filter((c) => c.pe.statusPe === 'Belum PE').length,
    [scopedCases]
  );

  const pendingMonitoringCount = useMemo(
    () =>
      monitoringScopedCases.filter(
        (c) =>
          c.statusAkhir === 'Dirawat' || c.monitoringStatus === 'Aktif Dipantau'
      ).length,
    [monitoringScopedCases]
  );

  const activeTitimangsa: PdfTitimangsa = useMemo(() => {
    const accountSource = rawAccount ?? currentUser;
    return {
      lokasiDefault: 'Garut',
      tanggalCetak: new Date(),
      namaProgramer: accountSource?.name || '-',
      nipProgramer: accountSource?.nip || '-',
      kepalaLabel:
        currentUser?.role === 'rumah_sakit'
          ? 'Direktur / Pimpinan RS'
          : 'Kepala Puskesmas',
      namaKepalaPuskesmas: activePuskesmas?.kepalaPuskesmas || '-',
      nipKepalaPuskesmas: activePuskesmas?.nipKepalaPuskesmas || '-',
    };
  }, [rawAccount, currentUser, activePuskesmas]);

  const activeUnitAddress = activePuskesmas?.address;

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-kemenkes-950 p-6">
        <div className="glass-panel rounded-2xl px-6 py-5 text-center space-y-2 max-w-sm w-full">
          <div className="w-8 h-8 rounded-full border-2 border-kemenkes-600 border-t-transparent animate-spin mx-auto" />
          <div className="font-display text-sm font-bold text-kemenkes-950">
            Menyiapkan Sesi Autentikasi & Cloud...
          </div>
          <p className="text-xs text-slate-500">
            Memeriksa status login Firebase dan koneksi database.
          </p>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <PublicPortalView
        cases={cases}
        kabupatenKotaList={kabupatenKotaList}
        kecamatanList={kecamatanList}
        puskesmasList={puskesmasList}
        kelurahanList={kelurahanList}
        mediaItems={mediaItems}
        homeSettings={systemSettings.homeSettings}
        loginSettings={systemSettings.loginFormSettings}
        initialResetToken={resetToken}
        onClearResetToken={clearResetToken}
        onResetPasswordById={resetAccountPasswordById}
        onAddMedia={(item) => {
          addMediaItem(item);
        }}
        onUpdateMediaImage={(id, url) => {
          updateMediaItemImage(id, url);
        }}
        onLogin={async (identifier, pass, portalChoice, pkmChoice) => {
          const res = await login(identifier, pass, portalChoice, pkmChoice);
          if (res.ok) {
            setActiveTab('dashboard');
          }
          return res;
        }}
        onSignUp={async (username, pass, extras) => {
          const res = await signUp(username, pass, extras);
          if (res.ok) {
            setActiveTab('dashboard');
          }
          return res;
        }}
        onLoginWithGoogle={async (portalChoice, pkmChoice) => {
          const res = await loginWithGoogle(portalChoice, pkmChoice);
          if (res.ok) {
            setActiveTab('dashboard');
          }
          return res;
        }}
      />
    );
  }

  const handleOpenNewCase = () => {
    setEditingCase(null);
    setFormModalOpen(true);
  };

  const handleOpenEditCase = (dbdCase: DbdCase) => {
    setEditingCase(dbdCase);
    setFormModalOpen(true);
  };

  const handleSubmitForm = (
    payload: CaseInputPayload,
    existingCaseId?: string,
    toastMessage?: string
  ): DbdCase | null => {
    const targetId = existingCaseId || editingCase?.id;
    if (targetId) {
      const updated = updateCase(targetId, payload);
      if (updated) {
        setEditingCase(updated);
      }
      showToast(
        toastMessage ||
          `Data kasus ${updated?.noRegister || editingCase?.noRegister || ''} berhasil diperbarui.`
      );
      return updated;
    }
    const created = addCase(payload);
    if (created) {
      setEditingCase(created);
    }
    const targetLabel =
      payload.statusPerawatan === 'Rawat Jalan'
        ? 'Monitoring Kasus Puskesmas Pelapor'
        : `Monitoring Kasus ${payload.faskesPerawat}`;
    showToast(
      toastMessage || `Laporan kasus disimpan dan dikirim ke ${targetLabel}.`
    );
    return created;
  };

  const handleQuickExportAll = (
    targetCases: DbdCase[] = scopedCases,
    periodLabel = 'Tahun 2026',
    customTitle?: string
  ) => {
    const isPkm = currentUser.role === 'puskesmas';
    const isRs = currentUser.role === 'rumah_sakit';
    const rsKabId = currentUser.kabupatenKotaId || 'kab-3205';
    const kabScope = isPkm && currentUser.kabupatenKotaId
      ? kabupatenKotaList.filter((k) => k.id === currentUser.kabupatenKotaId)
      : isRs
        ? kabupatenKotaList.filter((k) => k.id === rsKabId)
        : kabupatenKotaList;
    const kecScope = isPkm && currentUser.kecamatanId
      ? kecamatanList.filter((k) => k.id === currentUser.kecamatanId)
      : isRs
        ? kecamatanList.filter((k) => k.kabupatenKotaId === rsKabId)
        : kecamatanList;
    const pkmScope = isPkm && currentUser.puskesmasId
      ? puskesmasList.filter((p) => p.id === currentUser.puskesmasId)
      : isRs
        ? puskesmasList.filter((p) => p.kabupatenKotaId === rsKabId)
        : puskesmasList;
    const kelScope = isPkm && currentUser.puskesmasId
      ? kelurahanList.filter((k) => k.puskesmasId === currentUser.puskesmasId)
      : isRs
        ? kelurahanList.filter((k) => k.kabupatenKotaId === rsKabId)
        : kelurahanList;
    const unitScopeName = (activePuskesmas?.name || currentUser.unitName).replace(
      /\s*\(Mode Admin\)\s*$/i,
      ''
    );

    exportDbdWorkbook(
      {
        cases: targetCases,
        recapKabupaten: computeRegionalRecap(
          targetCases,
          'kabupaten',
          kecScope,
          pkmScope,
          kelScope,
          kabScope
        ),
        recapKecamatan: computeRegionalRecap(
          targetCases,
          'kecamatan',
          kecScope,
          pkmScope,
          kelScope,
          kabScope
        ),
        recapPuskesmas: computeRegionalRecap(
          targetCases,
          'puskesmas',
          kecScope,
          pkmScope,
          kelScope,
          kabScope
        ),
        recapKelurahan: computeRegionalRecap(
          targetCases,
          'kelurahan',
          kecScope,
          pkmScope,
          kelScope,
          kabScope
        ),
        kabupatenKotaList,
        kecamatanList,
        puskesmasList,
        kelurahanList,
      },
      {
        reportTitle:
          customTitle?.trim() ||
          'Laporan Program Pengendalian Demam Berdarah Dengue (DBD)',
        includeRecapKabupaten: !isPkm && !isRs,
        includeRecapKecamatan: !isPkm,
        includeRecapPuskesmas: true,
        includeRecapKelurahan: true,
        includeCaseDetails: true,
        includePeVector: true,
        includeLaporanBulananGolonganUmur: true,
        periodLabel,
        scopeLabel: isPkm || isRs
          ? unitScopeName
          : 'Provinsi Jawa Barat (27 Kab/Kota)',
        exportedBy: `${currentUser.name} (${unitScopeName})`,
      }
    );
    showToast(`File Excel (${targetCases.length} kasus) berhasil diunduh.`);
  };

  const handleExportRecap = ({
    cases: targetCases,
    groupBy,
    periodLabel,
    kabupatenKotaId,
    customTitle,
  }: {
    cases: DbdCase[];
    groupBy: 'kabupaten' | 'kecamatan' | 'puskesmas' | 'kelurahan';
    periodLabel: string;
    kabupatenKotaId?: string;
    customTitle?: string;
  }) => {
    const isPkm = currentUser.role === 'puskesmas';
    const isRs = currentUser.role === 'rumah_sakit';
    const rsKabId = kabupatenKotaId || currentUser.kabupatenKotaId || 'kab-3205';
    const kabScope = isPkm && currentUser.kabupatenKotaId
      ? kabupatenKotaList.filter((k) => k.id === currentUser.kabupatenKotaId)
      : isRs
        ? kabupatenKotaList.filter((k) => k.id === rsKabId)
        : kabupatenKotaId
          ? kabupatenKotaList.filter((k) => k.id === kabupatenKotaId)
          : kabupatenKotaList;
    const kecScope = isPkm && currentUser.kecamatanId
      ? kecamatanList.filter((k) => k.id === currentUser.kecamatanId)
      : isRs
        ? kecamatanList.filter((k) => k.kabupatenKotaId === rsKabId)
        : kabupatenKotaId
          ? kecamatanList.filter((k) => k.kabupatenKotaId === kabupatenKotaId)
          : kecamatanList;
    const pkmScope = isPkm && currentUser.puskesmasId
      ? puskesmasList.filter((p) => p.id === currentUser.puskesmasId)
      : isRs
        ? puskesmasList.filter((p) => p.kabupatenKotaId === rsKabId)
        : kabupatenKotaId
          ? puskesmasList.filter((p) => p.kabupatenKotaId === kabupatenKotaId)
          : puskesmasList;
    const kelScope = isPkm && currentUser.puskesmasId
      ? kelurahanList.filter((k) => k.puskesmasId === currentUser.puskesmasId)
      : isRs
        ? kelurahanList.filter((k) => k.kabupatenKotaId === rsKabId)
        : kabupatenKotaId
          ? kelurahanList.filter((k) => k.kabupatenKotaId === kabupatenKotaId)
          : kelurahanList;

    const selectedKabName = kabupatenKotaId
      ? kabupatenKotaList.find((k) => k.id === kabupatenKotaId)?.name
      : undefined;
    const unitScopeName = (activePuskesmas?.name || currentUser.unitName).replace(
      /\s*\(Mode Admin\)\s*$/i,
      ''
    );

    exportDbdWorkbook(
      {
        cases: targetCases,
        recapKabupaten: computeRegionalRecap(
          targetCases,
          'kabupaten',
          kecScope,
          pkmScope,
          kelScope,
          kabScope
        ),
        recapKecamatan: computeRegionalRecap(
          targetCases,
          'kecamatan',
          kecScope,
          pkmScope,
          kelScope,
          kabScope
        ),
        recapPuskesmas: computeRegionalRecap(
          targetCases,
          'puskesmas',
          kecScope,
          pkmScope,
          kelScope,
          kabScope
        ),
        recapKelurahan: computeRegionalRecap(
          targetCases,
          'kelurahan',
          kecScope,
          pkmScope,
          kelScope,
          kabScope
        ),
        kabupatenKotaList,
        kecamatanList,
        puskesmasList,
        kelurahanList,
      },
      {
        filename: `Rekapitulasi_DBD_Jabar_${groupBy}_${new Date().toISOString().slice(0, 10)}.xlsx`,
        reportTitle:
          customTitle?.trim() ||
          `Rekapitulasi Wilayah Program DBD (${groupBy.toUpperCase()})`,
        includeRecapKabupaten: groupBy === 'kabupaten' || (!isPkm && !isRs),
        includeRecapKecamatan: groupBy === 'kecamatan' || !isPkm,
        includeRecapPuskesmas: true,
        includeRecapKelurahan: true,
        includeCaseDetails: true,
        includePeVector: false,
        includeLaporanBulananGolonganUmur: true,
        periodLabel,
        scopeLabel: isPkm || isRs
          ? unitScopeName
          : selectedKabName || 'Provinsi Jawa Barat (27 Kab/Kota)',
        exportedBy: `${currentUser.name} (${unitScopeName})`,
      }
    );
    showToast('File rekapitulasi wilayah (.xlsx) berhasil diunduh.');
  };

  const handleQuickExportPdf = (
    targetCases: DbdCase[] = scopedCases,
    periodLabel = 'Tahun 2026',
    customTitle?: string,
    orientation: PdfPageOrientation = 'landscape'
  ) => {
    const isPkm = currentUser.role === 'puskesmas';
    const isRs = currentUser.role === 'rumah_sakit';
    const rsKabId = currentUser.kabupatenKotaId || 'kab-3205';
    const kabScope = isPkm && currentUser.kabupatenKotaId
      ? kabupatenKotaList.filter((k) => k.id === currentUser.kabupatenKotaId)
      : isRs
        ? kabupatenKotaList.filter((k) => k.id === rsKabId)
        : kabupatenKotaList;
    const kecScope = isPkm && currentUser.kecamatanId
      ? kecamatanList.filter((k) => k.id === currentUser.kecamatanId)
      : isRs
        ? kecamatanList.filter((k) => k.kabupatenKotaId === rsKabId)
        : kecamatanList;
    const pkmScope = isPkm && currentUser.puskesmasId
      ? puskesmasList.filter((p) => p.id === currentUser.puskesmasId)
      : isRs
        ? puskesmasList.filter((p) => p.kabupatenKotaId === rsKabId)
        : puskesmasList;
    const kelScope = isPkm && currentUser.puskesmasId
      ? kelurahanList.filter((k) => k.puskesmasId === currentUser.puskesmasId)
      : isRs
        ? kelurahanList.filter((k) => k.kabupatenKotaId === rsKabId)
        : kelurahanList;

    const unitScopeName = (activePuskesmas?.name || currentUser.unitName).replace(
      /\s*\(Mode Admin\)\s*$/i,
      ''
    );
    const slug = isPkm || isRs
      ? unitScopeName.toLowerCase().replace(/\s+/g, '_')
      : 'dinkes_jabar';

    exportDbdPdfReport(
      {
        cases: targetCases,
        recapKabupaten: computeRegionalRecap(
          targetCases,
          'kabupaten',
          kecScope,
          pkmScope,
          kelScope,
          kabScope
        ),
        recapKecamatan: computeRegionalRecap(
          targetCases,
          'kecamatan',
          kecScope,
          pkmScope,
          kelScope,
          kabScope
        ),
        recapPuskesmas: computeRegionalRecap(
          targetCases,
          'puskesmas',
          kecScope,
          pkmScope,
          kelScope,
          kabScope
        ),
        recapKelurahan: computeRegionalRecap(
          targetCases,
          'kelurahan',
          kecScope,
          pkmScope,
          kelScope,
          kabScope
        ),
        kabupatenKotaList,
        kecamatanList,
        puskesmasList,
        kelurahanList,
      },
      {
        filename: `Laporan_DBD_${slug}_${new Date().toISOString().slice(0, 10)}.pdf`,
        title:
          customTitle?.trim() ||
          'Laporan Program Pengendalian Demam Berdarah Dengue (DBD)',
        orientation,
        periodLabel,
        scopeLabel: isPkm || isRs
          ? unitScopeName
          : 'Provinsi Jawa Barat (27 Kab/Kota)',
        unitAddress: activeUnitAddress,
        includeRecapKabupaten: !isPkm && !isRs,
        includeRecapKecamatan: !isPkm,
        includeRecapPuskesmas: true,
        includeRecapKelurahan: true,
        includeCaseDetails: true,
        includePeVector: true,
        includeLaporanBulananGolonganUmur: true,
        titimangsa: activeTitimangsa,
      }
    );
    showToast(`Laporan PDF (${targetCases.length} kasus, ${orientation}) berhasil dicetak/diunduh.`);
  };

  const handleExportRecapPdf = ({
    cases: targetCases,
    groupBy,
    periodLabel,
    kabupatenKotaId,
    customTitle,
    orientation = 'landscape',
  }: {
    cases: DbdCase[];
    groupBy: 'kabupaten' | 'kecamatan' | 'puskesmas' | 'kelurahan';
    periodLabel: string;
    kabupatenKotaId?: string;
    customTitle?: string;
    orientation?: PdfPageOrientation;
  }) => {
    const isPkm = currentUser.role === 'puskesmas';
    const isRs = currentUser.role === 'rumah_sakit';
    const rsKabId = kabupatenKotaId || currentUser.kabupatenKotaId || 'kab-3205';
    const kabScope = isPkm && currentUser.kabupatenKotaId
      ? kabupatenKotaList.filter((k) => k.id === currentUser.kabupatenKotaId)
      : isRs
        ? kabupatenKotaList.filter((k) => k.id === rsKabId)
        : kabupatenKotaId
          ? kabupatenKotaList.filter((k) => k.id === kabupatenKotaId)
          : kabupatenKotaList;
    const kecScope = isPkm && currentUser.kecamatanId
      ? kecamatanList.filter((k) => k.id === currentUser.kecamatanId)
      : isRs
        ? kecamatanList.filter((k) => k.kabupatenKotaId === rsKabId)
        : kabupatenKotaId
          ? kecamatanList.filter((k) => k.kabupatenKotaId === kabupatenKotaId)
          : kecamatanList;
    const pkmScope = isPkm && currentUser.puskesmasId
      ? puskesmasList.filter((p) => p.id === currentUser.puskesmasId)
      : isRs
        ? puskesmasList.filter((p) => p.kabupatenKotaId === rsKabId)
        : kabupatenKotaId
          ? puskesmasList.filter((p) => p.kabupatenKotaId === kabupatenKotaId)
          : puskesmasList;
    const kelScope = isPkm && currentUser.puskesmasId
      ? kelurahanList.filter((k) => k.puskesmasId === currentUser.puskesmasId)
      : isRs
        ? kelurahanList.filter((k) => k.kabupatenKotaId === rsKabId)
        : kabupatenKotaId
          ? kelurahanList.filter((k) => k.kabupatenKotaId === kabupatenKotaId)
          : kelurahanList;

    const selectedKabName = kabupatenKotaId
      ? kabupatenKotaList.find((k) => k.id === kabupatenKotaId)?.name
      : undefined;
    const unitScopeName = (activePuskesmas?.name || currentUser.unitName).replace(
      /\s*\(Mode Admin\)\s*$/i,
      ''
    );

    exportDbdPdfReport(
      {
        cases: targetCases,
        recapKabupaten: computeRegionalRecap(
          targetCases,
          'kabupaten',
          kecScope,
          pkmScope,
          kelScope,
          kabScope
        ),
        recapKecamatan: computeRegionalRecap(
          targetCases,
          'kecamatan',
          kecScope,
          pkmScope,
          kelScope,
          kabScope
        ),
        recapPuskesmas: computeRegionalRecap(
          targetCases,
          'puskesmas',
          kecScope,
          pkmScope,
          kelScope,
          kabScope
        ),
        recapKelurahan: computeRegionalRecap(
          targetCases,
          'kelurahan',
          kecScope,
          pkmScope,
          kelScope,
          kabScope
        ),
        kabupatenKotaList,
        kecamatanList,
        puskesmasList,
        kelurahanList,
      },
      {
        filename: `Rekapitulasi_DBD_Jabar_${groupBy}_${new Date().toISOString().slice(0, 10)}.pdf`,
        title:
          customTitle?.trim() ||
          `Rekapitulasi Wilayah Program DBD (${groupBy.toUpperCase()})`,
        orientation,
        periodLabel,
        scopeLabel: isPkm || isRs
          ? unitScopeName
          : selectedKabName || 'Provinsi Jawa Barat (27 Kab/Kota)',
        unitAddress: activeUnitAddress,
        includeRecapKabupaten: groupBy === 'kabupaten' || (!isPkm && !isRs),
        includeRecapKecamatan: groupBy === 'kecamatan' || !isPkm,
        includeRecapPuskesmas: true,
        includeRecapKelurahan: true,
        includeCaseDetails: true,
        includePeVector: false,
        titimangsa: activeTitimangsa,
      }
    );
    showToast(`Laporan rekapitulasi wilayah (${orientation}) berhasil dicetak/diunduh.`);
  };

  const handleEnterPuskesmas = (pkm: Puskesmas) => {
    const targetRole: UserRole =
      pkm.facilityType === 'rs_klinik' ? 'rumah_sakit' : 'puskesmas';
    switchAdminPortal(targetRole, pkm.id);
    setActiveTab('dashboard');
    void navigateViaAjax('dashboard', true, targetRole);
    showToast(`Masuk ke Halaman ${pkm.name}.`);
  };

  const handleBackToDinkes = () => {
    switchAdminPortal('dinkes');
    setActiveTab('dashboard');
    void navigateViaAjax('dashboard', true, 'dinkes');
    showToast('Kembali ke Halaman Dinas Kesehatan.');
  };

  const backToDinkesHandler =
    (currentUser.role === 'puskesmas' || currentUser.role === 'rumah_sakit') &&
    currentUser.canSwitchPortal
      ? handleBackToDinkes
      : undefined;

  const isRsRole = currentUser.role === 'rumah_sakit';
  const defaultUnitLogoKey = isRsRole ? 'rs-default' : 'puskesmas-default';
  const logoScopeKey =
    currentUser.role === 'dinkes'
      ? 'dinkes'
      : currentUser.puskesmasId || defaultUnitLogoKey;

  const dinkesPageCfg = systemSettings.dinkesPageSettings;
  const puskesmasPageCfg = systemSettings.puskesmasPageSettings;
  const rsPageCfg = systemSettings.rsPageSettings;

  const resolvedTitleMap: Record<ActiveTab, string> =
    currentUser.role === 'dinkes'
      ? {
          ...TAB_TITLES,
          dashboard: dinkesPageCfg.navDashboard,
          room_puskesmas: dinkesPageCfg.navRoomPuskesmas,
          cases: dinkesPageCfg.navCases,
          monitoring: dinkesPageCfg.navMonitoring || 'Monitoring Kasus',
          recap: dinkesPageCfg.navRecap,
          vector: dinkesPageCfg.navVector,
          export: dinkesPageCfg.navExport,
          puskesmas_list: dinkesPageCfg.navPuskesmasList,
          dinkes_profile: dinkesPageCfg.navDinkesProfile || 'Profil Dinkes',
          master: dinkesPageCfg.navMaster,
          settings_system: dinkesPageCfg.navSettings,
        }
      : currentUser.role === 'rumah_sakit'
        ? {
            ...TAB_TITLES,
            dashboard: rsPageCfg.navDashboard,
            cases: rsPageCfg.navCases,
            monitoring: rsPageCfg.navMonitoring || 'Monitoring Kasus',
            recap: rsPageCfg.navRecap,
            vector: rsPageCfg.navVector,
            export: rsPageCfg.navExport,
            master: rsPageCfg.navProfile,
          }
        : {
            ...TAB_TITLES,
            dashboard: puskesmasPageCfg.navDashboard,
            cases: puskesmasPageCfg.navCases,
            monitoring: puskesmasPageCfg.navMonitoring || 'Monitoring Kasus',
            recap: puskesmasPageCfg.navRecap,
            vector: puskesmasPageCfg.navVector,
            export: puskesmasPageCfg.navExport,
            master: puskesmasPageCfg.navProfile,
          };

  const activeTitle =
    activeTab === 'settings_system'
      ? `${resolvedTitleMap.settings_system} · ${SETTINGS_SUB_MENU_TITLES[activeSettingsSubMenu]}`
      : activeTab === 'master' && currentUser.role === 'dinkes'
        ? `${resolvedTitleMap.master} · ${MASTER_SUB_MENU_TITLES[activeMasterSubMenu]}`
        : resolvedTitleMap[activeTab] ||
          (navMeta?.id === activeTab ? navMeta.title : TAB_TITLES[activeTab]);

  return (
    <div className="min-h-screen flex text-kemenkes-950">
      <Sidebar
        currentUser={currentUser}
        activeTab={activeTab}
        navigatingTab={navigatingTab}
        activeSettingsSubMenu={activeSettingsSubMenu}
        navigatingSubMenu={navigatingSubMenu}
        activeMasterSubMenu={activeMasterSubMenu}
        navigatingMasterSubMenu={navigatingMasterSubMenu}
        activePuskesmasSubMenu={activePuskesmasSubMenu}
        navigatingPuskesmasSubMenu={navigatingPuskesmasSubMenu}
        onSelectTab={(tab) => void navigateViaAjax(tab, true)}
        onSelectSettingsSubMenu={(subMenu) =>
          void navigateViaAjax('settings_system', true, undefined, subMenu)
        }
        onSelectMasterSubMenu={(subMenu) =>
          void navigateViaAjax('master', true, undefined, subMenu)
        }
        onSelectPuskesmasSubMenu={handleSelectPuskesmasSubMenu}
        pendingVerifyCount={pendingVerifyCount}
        pendingPeCount={pendingPeCount}
        pendingMonitoringCount={pendingMonitoringCount}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        puskesmasList={puskesmasList}
        dinkesSettings={dinkesPageCfg}
        puskesmasSettings={puskesmasPageCfg}
        rsSettings={rsPageCfg}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <TopHeaderBar
          currentUser={currentUser}
          activePuskesmas={activePuskesmas}
          activeTitle={activeTitle}
          navigatingTab={navigatingTab}
          logoUrl={
            currentUser.role === 'dinkes'
              ? portalLogos['dinkes']
              : portalLogos[logoScopeKey] || portalLogos[defaultUnitLogoKey]
          }
          headerSettings={systemSettings.topHeaderSettings}
          dinkesSettings={dinkesPageCfg}
          puskesmasSettings={puskesmasPageCfg}
          rsSettings={rsPageCfg}
          firebaseConnected={firebaseConnected}
          cloudSynced={cloudSynced}
          onUploadLogo={(dataUrl) => {
            updatePortalLogo(logoScopeKey, dataUrl);
            showToast('Logo instansi berhasil diunggah.');
          }}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onLogout={() => {
            logout();
            setActiveTab('dashboard');
            window.history.replaceState(null, '', window.location.pathname);
          }}
        />

        <main className="flex-1 p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {syncError && (
            <div
              role="alert"
              className="mb-5 px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-red-900 text-xs flex flex-wrap items-center justify-between gap-3"
            >
              <span className="font-medium">{syncError}</span>
              <div className="flex items-center gap-2 shrink-0">
                {isFirebaseAdmin && firebaseConnected && (
                  <button
                    type="button"
                    onClick={() => void retryCloudSync()}
                    className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white font-semibold transition-colors"
                  >
                    Coba Sinkronkan Ulang
                  </button>
                )}
                {!isFirebaseAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      void loginWithGoogle('dinkes').then((res) => {
                        if (res.ok) {
                          showToast('Login Google Admin berhasil. Otoritas Cloud Firestore aktif.');
                        } else if (res.error) {
                          showToast(res.error);
                        }
                      });
                    }}
                    className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white font-semibold transition-colors"
                  >
                    Masuk Google Admin
                  </button>
                )}
                <button
                  type="button"
                  onClick={clearSyncError}
                  className="px-2.5 py-1.5 rounded-lg border border-red-300 text-red-800 hover:bg-red-100 font-semibold transition-colors"
                >
                  Tutup
                </button>
              </div>
            </div>
          )}

          {!firebaseConnected && (
            <div className="mb-5 px-4 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-xs flex flex-wrap items-center justify-between gap-3">
              <span className="font-medium">
                Mode lokal aktif — masuk dengan akun Firebase atau hubungkan Google agar perubahan tersimpan permanen ke Cloud Firestore.
              </span>
              <button
                type="button"
                onClick={() => {
                  void loginWithGoogle(
                    currentUser.role,
                    currentUser.puskesmasId
                  ).then((res) => {
                    if (res.ok) {
                      showToast('Terhubung ke Cloud Firestore. Semua perubahan tersimpan permanen.');
                    } else if (res.error) {
                      showToast(res.error);
                    }
                  });
                }}
                className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-semibold transition-colors shrink-0"
              >
                Hubungkan Google
              </button>
            </div>
          )}

          {toast && (
            <div
              role="status"
              className="mb-5 px-4 py-3 rounded-xl bg-kemenkes-950 text-white text-xs font-medium flex items-center justify-between gap-4 shadow-md"
            >
              <span>{toast}</span>
              <button
                type="button"
                onClick={() => setToast(null)}
                className="text-kemenkes-200 hover:text-white underline"
              >
                Tutup
              </button>
            </div>
          )}

          <div
            key={`${activeTab}:${
              activeTab === 'settings_system'
                ? activeSettingsSubMenu
                : activeTab === 'master' && currentUser.role === 'dinkes'
                  ? activeMasterSubMenu
                  : ''
            }`}
            className={`ajax-view-enter transition-opacity duration-200 ${
              navigatingTab ? 'opacity-90' : 'opacity-100'
            }`}
          >
            {activeTab === 'dashboard' && (
              <DashboardView
                currentUser={currentUser}
                scopedCases={scopedCases}
                recapRows={dashboardRecapRows}
                kabupatenKotaList={kabupatenKotaList}
                kecamatanList={kecamatanList}
                puskesmasList={puskesmasList}
                kelurahanList={kelurahanList}
                dinkesSettings={dinkesPageCfg}
                puskesmasSettings={puskesmasPageCfg}
                rsSettings={rsPageCfg}
                onNavigate={(tab) => void navigateViaAjax(tab, true)}
                onOpenNewCase={handleOpenNewCase}
                onQuickExport={(targetCases, periodLabel) =>
                  setExportPreview({
                    source: 'dashboard',
                    cases: targetCases,
                    periodLabel,
                    title: 'Laporan Program Pengendalian Demam Berdarah Dengue (DBD)',
                    orientation: 'landscape',
                    initialTab: 'bulanan',
                  })
                }
                onQuickExportPdf={(targetCases, periodLabel) =>
                  setExportPreview({
                    source: 'dashboard',
                    cases: targetCases,
                    periodLabel,
                    title: 'Laporan Program Pengendalian Demam Berdarah Dengue (DBD)',
                    orientation: 'landscape',
                    initialTab: 'bulanan',
                  })
                }
                onPreviewReport={(targetCases, periodLabel) =>
                  setExportPreview({
                    source: 'dashboard',
                    cases: targetCases,
                    periodLabel,
                    title: 'Laporan Program Pengendalian Demam Berdarah Dengue (DBD)',
                    orientation: 'landscape',
                    initialTab: 'bulanan',
                  })
                }
                onSelectCase={(c) => setDetailCaseId(c.id)}
                onBackToDinkes={backToDinkesHandler}
              />
            )}

            {activeTab === 'room_puskesmas' && currentUser.role === 'dinkes' && (
              <RoomPuskesmasView
                puskesmasList={puskesmasList}
                kecamatanList={kecamatanList}
                cases={cases}
                dinkesSettings={dinkesPageCfg}
                onEnterPuskesmas={handleEnterPuskesmas}
              />
            )}

            {activeTab === 'cases' && (
              <CasesView
                currentUser={currentUser}
                scopedCases={scopedCases}
                kabupatenKotaList={kabupatenKotaList}
                kecamatanList={kecamatanList}
                puskesmasList={puskesmasList}
                kelurahanList={kelurahanList}
                dinkesSettings={dinkesPageCfg}
                puskesmasSettings={puskesmasPageCfg}
                rsSettings={rsPageCfg}
                onOpenNewCase={handleOpenNewCase}
                onSelectCase={(c) => setDetailCaseId(c.id)}
                onEditCase={handleOpenEditCase}
                onDeleteCase={(id) => {
                  deleteCase(id);
                  showToast('Data laporan kasus berhasil dihapus.');
                }}
                onDeleteCasesBatch={(ids) => {
                  deleteCasesBatch(ids);
                  showToast(`${ids.length} data laporan kasus berhasil dihapus.`);
                }}
                onApproveBackdate={(id) => {
                  const res = approveBackdate(id);
                  if (res.ok && res.updatedCase) {
                    showToast(
                      `Tanggal pelaporan kasus ${res.updatedCase.noRegister} berhasil disetujui menjadi ${res.updatedCase.tanggalLapor}.`
                    );
                  }
                }}
                onRejectBackdate={(id) => {
                  const res = rejectBackdate(id);
                  if (res.ok) {
                    showToast('Pengajuan backdate tanggal pelaporan ditolak.');
                  }
                }}
                onExportFiltered={(filtered, periodLabel) =>
                  setExportPreview({
                    source: 'cases',
                    cases: filtered,
                    periodLabel,
                    title: 'Laporan Data Kasus Program DBD',
                    orientation: 'landscape',
                    initialTab: 'rekap',
                  })
                }
                onExportFilteredPdf={(filtered, periodLabel) =>
                  setExportPreview({
                    source: 'cases',
                    cases: filtered,
                    periodLabel,
                    title: 'Laporan Data Kasus Program DBD',
                    orientation: 'landscape',
                    initialTab: 'rekap',
                  })
                }
                onPreviewFiltered={(filtered, periodLabel) =>
                  setExportPreview({
                    source: 'cases',
                    cases: filtered,
                    periodLabel,
                    title: 'Laporan Data Kasus Program DBD',
                    orientation: 'landscape',
                    initialTab: 'rekap',
                  })
                }
                onQuickVerify={(id) => {
                  verifyCase(id, 'Terverifikasi');
                  showToast('Laporan kasus berhasil diverifikasi.');
                }}
                onBackToDinkes={backToDinkesHandler}
                hasMoreCases={hasMoreCases}
                loadingMoreCases={loadingMoreCases}
                totalCloudCasesCount={totalCloudCasesCount}
                onLoadMoreCases={loadMoreCases}
              />
            )}

            {activeTab === 'monitoring' && (
              <MonitoringCasesView
                currentUser={currentUser}
                monitoringCases={monitoringScopedCases}
                puskesmasList={puskesmasList}
                dinkesSettings={dinkesPageCfg}
                puskesmasSettings={puskesmasPageCfg}
                rsSettings={rsPageCfg}
                onSelectCase={(c) => setDetailCaseId(c.id)}
                onAddMonitoringEntry={(caseId, entry, extraPayload) => {
                  const res = addMonitoringEntry(caseId, entry, extraPayload);
                  if (res.ok) {
                    showToast('Catatan pemantauan harian dan rujukan berhasil diperbarui.');
                  }
                  return res;
                }}
                onUpdateMonitoringOutcome={(caseId, payload) => {
                  const res = updateMonitoringOutcome(caseId, payload);
                  if (res.ok) {
                    showToast(`Status akhir pasien diperbarui menjadi ${payload.statusAkhir}.`);
                  }
                  return res;
                }}
                onBackToDinkes={backToDinkesHandler}
              />
            )}

            {activeTab === 'recap' && (
              <RecapView
                currentUser={currentUser}
                scopedCases={scopedCases}
                kabupatenKotaList={kabupatenKotaList}
                kecamatanList={kecamatanList}
                puskesmasList={puskesmasList}
                kelurahanList={kelurahanList}
                dinkesSettings={dinkesPageCfg}
                puskesmasSettings={puskesmasPageCfg}
                rsSettings={rsPageCfg}
                onExportRecap={(params) =>
                  setExportPreview({
                    source: 'recap',
                    cases: params.cases,
                    periodLabel: params.periodLabel,
                    groupBy: params.groupBy,
                    kabupatenKotaId: params.kabupatenKotaId,
                    title: `Rekapitulasi Wilayah Program DBD (${params.groupBy.toUpperCase()})`,
                    orientation: 'landscape',
                    initialTab: 'rekap',
                  })
                }
                onExportRecapPdf={(params) =>
                  setExportPreview({
                    source: 'recap',
                    cases: params.cases,
                    periodLabel: params.periodLabel,
                    groupBy: params.groupBy,
                    kabupatenKotaId: params.kabupatenKotaId,
                    title: `Rekapitulasi Wilayah Program DBD (${params.groupBy.toUpperCase()})`,
                    orientation: 'landscape',
                    initialTab: 'rekap',
                  })
                }
                onPreviewRecap={(params) =>
                  setExportPreview({
                    source: 'recap',
                    cases: params.cases,
                    periodLabel: params.periodLabel,
                    groupBy: params.groupBy,
                    kabupatenKotaId: params.kabupatenKotaId,
                    title: `Rekapitulasi Wilayah Program DBD (${params.groupBy.toUpperCase()})`,
                    orientation: 'landscape',
                    initialTab: 'rekap',
                  })
                }
                onBackToDinkes={backToDinkesHandler}
              />
            )}

            {activeTab === 'vector' && (
              <VectorControlView
                userRole={currentUser.role}
                scopedCases={scopedCases}
                kabupatenKotaList={kabupatenKotaList}
                kecamatanList={kecamatanList}
                puskesmasList={puskesmasList}
                kelurahanList={kelurahanList}
                dinkesSettings={dinkesPageCfg}
                puskesmasSettings={puskesmasPageCfg}
                rsSettings={rsPageCfg}
                onEditCase={handleOpenEditCase}
                onBackToDinkes={backToDinkesHandler}
              />
            )}

            {activeTab === 'export' && (
              <ExportCenterView
                currentUser={currentUser}
                rawAccount={rawAccount}
                scopedCases={scopedCases}
                kabupatenKotaList={kabupatenKotaList}
                kecamatanList={kecamatanList}
                puskesmasList={puskesmasList}
                kelurahanList={kelurahanList}
                dinkesSettings={dinkesPageCfg}
                puskesmasSettings={puskesmasPageCfg}
                rsSettings={rsPageCfg}
                onBackToDinkes={backToDinkesHandler}
              />
            )}

            {activeTab === 'puskesmas_list' && currentUser.role === 'dinkes' && (
              <PuskesmasListView
                puskesmasList={puskesmasList}
                kabupatenKotaList={kabupatenKotaList}
                kecamatanList={kecamatanList}
                kelurahanList={kelurahanList}
                cases={cases}
                dinkesSettings={dinkesPageCfg}
                activeSubMenu={activePuskesmasSubMenu}
                onChangeSubMenu={setActivePuskesmasSubMenu}
                onAddPuskesmas={(payload) => {
                  const res = addPuskesmas(payload);
                  if (res.ok && res.created) {
                    const label = res.created.facilityType === 'rs_klinik' ? 'RS/Klinik' : 'Puskesmas';
                    showToast(`Data ${label} "${res.created.name}" berhasil ditambahkan.`);
                  }
                  return res;
                }}

                onUpdatePuskesmas={(id, payload) => {
                  const res = updatePuskesmas(id, payload);
                  if (res.ok) {
                    showToast('Data fasilitas kesehatan berhasil diperbarui.');
                  }
                  return res;
                }}
                onDeletePuskesmas={(id) => {
                  const res = deletePuskesmas(id);
                  if (res.ok) {
                    showToast('Data fasilitas kesehatan berhasil dihapus.');
                  }
                  return res;
                }}
              />
            )}

            {(activeTab === 'settings_system' ||
              activeTab === 'cms_program' ||
              activeTab === 'cms_berita') &&
              currentUser.role === 'dinkes' && (() => {
                const subMenu: SettingsSubMenu =
                  activeTab === 'cms_program' || activeTab === 'cms_berita'
                    ? 'home'
                    : activeSettingsSubMenu;
                const homeSec: HomeSettingSection =
                  activeTab === 'cms_program'
                    ? 'program'
                    : activeTab === 'cms_berita'
                      ? 'berita'
                      : 'hero';
                return (
                  <SettingsSystemView
                    systemSettings={systemSettings}
                    puskesmasList={puskesmasList}
                    portalLogos={portalLogos}
                    mediaItems={mediaItems}
                    authorName={currentUser.name}
                    initialSubMenu={subMenu}
                    initialHomeSection={homeSec}
                    onUpdateThemePreset={updateThemePreset}
                    onUpdateTypographySettings={updateTypographySettings}
                    onUpdateHomeSettings={updateHomeSettings}
                    onResetHomeSettings={resetHomeSettings}
                    onUpdateTopHeaderSettings={updateTopHeaderSettings}
                    onResetTopHeaderSettings={resetTopHeaderSettings}
                    onUpdateLoginFormSettings={updateLoginFormSettings}
                    onResetLoginFormSettings={resetLoginFormSettings}
                    onUpdateDinkesPageSettings={updateDinkesPageSettings}
                    onResetDinkesPageSettings={resetDinkesPageSettings}
                    onUpdatePuskesmasPageSettings={updatePuskesmasPageSettings}
                    onResetPuskesmasPageSettings={resetPuskesmasPageSettings}
                    onUpdateRsPageSettings={updateRsPageSettings}
                    onResetRsPageSettings={resetRsPageSettings}
                    onReplacePortalLogos={replacePortalLogos}
                    onAddMediaItem={addMediaItem}
                    onUpdateMediaImage={updateMediaItemImage}
                    onDeleteMediaItem={deleteMediaItem}
                    onNotify={showToast}
                  />
                );
              })()}

            {activeTab === 'master' &&
              (currentUser.role === 'puskesmas' || currentUser.role === 'rumah_sakit') && (
              <PuskesmasProfileView
                currentUser={currentUser}
                rawAccount={rawAccount}
                kabupatenKotaList={kabupatenKotaList}
                kecamatanList={kecamatanList}
                puskesmasList={puskesmasList}
                kelurahanList={kelurahanList}
                puskesmasSettings={puskesmasPageCfg}
                rsSettings={rsPageCfg}
                onUpdateUnitProfile={(payload) => {
                  const res = updateOwnPuskesmasProfile(payload);
                  if (res.ok) {
                    showToast(
                      currentUser.role === 'rumah_sakit'
                        ? 'Profil Unit Rumah Sakit berhasil diperbarui.'
                        : 'Profil Unit Puskesmas berhasil diperbarui.'
                    );
                  }
                  return res;
                }}
                onUpdateAccountProfile={async (payload) => {
                  const res = await updateAccountProfile(payload);
                  if (res.ok) {
                    showToast('Profil akun petugas berhasil diperbarui.');
                  }
                  return res;
                }}
                onChangePassword={async (payload) => {
                  const res = await changeAccountPassword(payload);
                  if (res.ok) {
                    showToast('Kata sandi berhasil diperbarui.');
                  }
                  return res;
                }}
                firebaseConnected={firebaseConnected}
                firebaseAuthEmail={firebaseAuthEmail}
                hasPasswordProvider={hasPasswordProvider}
                hasLinkedEmail={hasLinkedEmail}
                onLinkEmail={async (email) => {
                  const res = await linkUserEmail(email);
                  if (res.ok) {
                    showToast(res.message || 'Email berhasil ditautkan ke akun Anda.');
                  }
                  return res;
                }}
                onAssignWilayah={(payload) => {
                  const res = assignPuskesmasWilayah(payload);
                  if (res.ok && res.item) {
                    showToast(
                      `${res.item.jenis} "${res.item.name}" ditambahkan ke wilayah kerja & disinkronkan ke Dinkes.`
                    );
                  }
                  return res;
                }}
                onUpdateWilayah={(id, payload) => {
                  const res = updatePuskesmasWilayah(id, payload);
                  if (res.ok) {
                    showToast(
                      'Wilayah kerja, sasaran & jumlah penduduk disinkronkan ke Data Wilayah Dinkes.'
                    );
                  }
                  return res;
                }}
                onRemoveWilayah={(ids) => {
                  const res = removePuskesmasWilayah(ids);
                  if (res.ok) {
                    showToast(
                      `${res.removedCount} wilayah kerja dihapus & disinkronkan ke Dinkes.`
                    );
                  }
                  return res;
                }}
                onBackToDinkes={backToDinkesHandler}
              />
            )}

            {activeTab === 'dinkes_profile' && currentUser.role === 'dinkes' && (
              <DinkesProfileView
                dinkesSettings={dinkesPageCfg}
                onUpdateDinkesSettings={updateDinkesPageSettings}
                onSaved={() =>
                  showToast('Profil Dinas Kesehatan berhasil diperbarui.')
                }
              />
            )}

            {activeTab === 'master' && currentUser.role === 'dinkes' && (
              <MasterDataView
                activeSubMenu={activeMasterSubMenu}
                currentAccountId={rawAccount?.id ?? currentUser.id}
                currentUser={currentUser}
                rawAccount={rawAccount}
                firebaseConnected={firebaseConnected}
                isFirebaseAdmin={isFirebaseAdmin}
                firebaseAuthEmail={firebaseAuthEmail}
                cloudSynced={cloudSynced}
                syncError={syncError}
                hasLinkedEmail={hasLinkedEmail}
                hasPasswordProvider={hasPasswordProvider}
                onConnectGoogleAdmin={() => loginWithGoogle('dinkes')}
                onRetryCloudSync={retryCloudSync}
                onLinkEmail={async (email) => {
                  const res = await linkUserEmail(email);
                  if (res.ok) {
                    showToast(res.message || 'Email berhasil ditautkan ke akun Anda.');
                  }
                  return res;
                }}
                onUpdateOwnAccountProfile={async (payload) => {
                  const res = await updateAccountProfile(payload);
                  if (res.ok) {
                    showToast('Profil akun administrator berhasil diperbarui.');
                  }
                  return res;
                }}
                onChangeOwnPassword={async (payload) => {
                  const res = await changeAccountPassword(payload);
                  if (res.ok) {
                    showToast('Kata sandi berhasil diperbarui.');
                  }
                  return res;
                }}
                accounts={accounts}
                kabupatenKotaList={kabupatenKotaList}
                kecamatanList={kecamatanList}
                puskesmasList={puskesmasList}
                kelurahanList={kelurahanList}
                dinkesSettings={dinkesPageCfg}
                onChangeSubMenu={(subMenu) =>
                  void navigateViaAjax('master', true, undefined, subMenu)
                }
                onUpdateKabupatenPopulation={(id, pop) => {
                  updateKabupatenPopulation(id, pop);
                  showToast('Data jumlah penduduk Kabupaten/Kota berhasil diperbarui.');
                }}
                onUpdatePopulation={(id, pop) => {
                  updateKecamatanPopulation(id, pop);
                  showToast('Data jumlah penduduk kecamatan berhasil diperbarui.');
                }}
                onUpdateKelurahanPopulation={(id, pop) => {
                  updateKelurahanPopulation(id, pop);
                  showToast('Data jumlah penduduk Desa/Kelurahan berhasil diperbarui.');
                }}
                onUpdateKelurahan={(id, payload) => {
                  const res = updateKelurahan(id, payload);
                  if (res.ok) {
                    showToast(
                      'Data Desa/Kelurahan, sasaran & jumlah penduduk berhasil diperbarui.'
                    );
                  }
                  return res;
                }}
                onDeleteKelurahan={(id) => {
                  const res = deleteKelurahan(id);
                  if (res.ok) {
                    showToast('Desa/Kelurahan berhasil dihapus dari Master Wilayah.');
                  }
                  return res;
                }}
                onAddKecamatan={(payload) => {
                  const res = addKecamatan(payload);
                  if (res.ok && res.created) {
                    showToast(`Kecamatan "${res.created.name}" berhasil ditambahkan.`);
                  }
                  return res;
                }}
                onAddKelurahan={(payload) => {
                  const res = addKelurahan(payload);
                  if (res.ok && res.created) {
                    showToast(
                      `${res.created.jenis} "${res.created.name}" berhasil ditambahkan.`
                    );
                  }
                  return res;
                }}
                onAddAccount={addOfficerAccount}
                onUpdateAccount={async (id, payload) => {
                  const res = await updateOfficerAccount(id, payload);
                  if (res.ok) {
                    showToast('Data akun petugas berhasil diperbarui.');
                  }
                  return res;
                }}
                onDeleteAccounts={(ids) => {
                  const res = deleteOfficerAccounts(ids);
                  if (res.ok) {
                    showToast(`${res.deletedCount} akun petugas berhasil dihapus.`);
                  }
                  return res;
                }}
                onResetDemoData={() => {
                  resetDemoData();
                  showToast('Data simulasi berhasil dikembalikan ke kondisi awal.');
                }}
              />
            )}
          </div>
        </main>
      </div>

      <CaseFormModal
        open={formModalOpen}
        onClose={() => {
          setFormModalOpen(false);
          setEditingCase(null);
        }}
        currentUser={currentUser}
        kabupatenKotaList={kabupatenKotaList}
        kecamatanList={kecamatanList}
        puskesmasList={puskesmasList}
        kelurahanList={kelurahanList}
        initialCase={editingCase}
        onSubmit={handleSubmitForm}
        onAddPuskesmas={addPuskesmas}
      />

      <CaseDetailModal
        dbdCase={detailCase}
        onClose={() => setDetailCaseId(null)}
        currentUser={currentUser}
        kabupatenKotaList={kabupatenKotaList}
        kecamatanList={kecamatanList}
        puskesmasList={puskesmasList}
        kelurahanList={kelurahanList}
        onEdit={handleOpenEditCase}
        onExportPdf={(dbdCase, opts) => {
          const pkm = puskesmasList.find((p) => p.id === dbdCase.puskesmasId);
          const accountSource = rawAccount ?? currentUser;
          exportSingleCasePdfReport(dbdCase, {
            title: opts?.title,
            orientation: opts?.orientation,
            kabupatenName:
              kabupatenKotaList.find((k) => k.id === dbdCase.kabupatenKotaId)?.name ??
              '-',
            kecamatanName:
              kecamatanList.find((k) => k.id === dbdCase.kecamatanId)?.name ?? '-',
            kelurahanName:
              kelurahanList.find((k) => k.id === dbdCase.kelurahanId)?.name ?? '-',
            puskesmasName: pkm?.name ?? '-',
            unitAddress: pkm?.address,
            titimangsa: {
              lokasiDefault: 'Garut',
              tanggalCetak: new Date(),
              namaProgramer: accountSource.name,
              nipProgramer: accountSource.nip || '-',
              kepalaLabel:
                pkm?.facilityType === 'rs_klinik' ||
                currentUser.role === 'rumah_sakit'
                  ? 'Direktur / Pimpinan RS'
                  : 'Kepala Puskesmas',
              namaKepalaPuskesmas:
                pkm?.kepalaPuskesmas || activeTitimangsa.namaKepalaPuskesmas,
              nipKepalaPuskesmas:
                pkm?.nipKepalaPuskesmas || activeTitimangsa.nipKepalaPuskesmas,
            },
          });
          showToast(
            `Laporan kasus ${dbdCase.noRegister} (${opts?.orientation === 'landscape' ? 'Landscape' : 'Portrait'}) berhasil dicetak.`
          );
        }}
        onDelete={(id) => {
          deleteCase(id);
          showToast('Data kasus berhasil dihapus.');
        }}
        onVerify={(id, status, note, klb) => {
          verifyCase(id, status, note, klb);
          showToast(`Status kasus diubah menjadi ${status}.`);
        }}
      />

      {exportPreview && (() => {
        const isPkm = currentUser.role === 'puskesmas';
        const isRs = currentUser.role === 'rumah_sakit';
        const kabFilter = exportPreview.kabupatenKotaId;
        const rsKabId = kabFilter || currentUser.kabupatenKotaId || 'kab-3205';
        const kabScope = isPkm && currentUser.kabupatenKotaId
          ? kabupatenKotaList.filter((k) => k.id === currentUser.kabupatenKotaId)
          : isRs
            ? kabupatenKotaList.filter((k) => k.id === rsKabId)
            : kabFilter
              ? kabupatenKotaList.filter((k) => k.id === kabFilter)
              : kabupatenKotaList;
        const kecScope = isPkm && currentUser.kecamatanId
          ? kecamatanList.filter((k) => k.id === currentUser.kecamatanId)
          : isRs
            ? kecamatanList.filter((k) => k.kabupatenKotaId === rsKabId)
            : kabFilter
              ? kecamatanList.filter((k) => k.kabupatenKotaId === kabFilter)
              : kecamatanList;
        const pkmScope = isPkm && currentUser.puskesmasId
          ? puskesmasList.filter((p) => p.id === currentUser.puskesmasId)
          : isRs
            ? puskesmasList.filter((p) => p.kabupatenKotaId === rsKabId)
            : kabFilter
              ? puskesmasList.filter((p) => p.kabupatenKotaId === kabFilter)
              : puskesmasList;
        const kelScope = isPkm && currentUser.puskesmasId
          ? kelurahanList.filter((k) => k.puskesmasId === currentUser.puskesmasId)
          : isRs
            ? kelurahanList.filter((k) => k.kabupatenKotaId === rsKabId)
            : kabFilter
              ? kelurahanList.filter((k) => k.kabupatenKotaId === kabFilter)
              : kelurahanList;

        const unitScopeName = (activePuskesmas?.name || currentUser.unitName).replace(
          /\s*\(Mode Admin\)\s*$/i,
          ''
        );
        const selectedKabName = kabFilter
          ? kabupatenKotaList.find((k) => k.id === kabFilter)?.name
          : undefined;
        const previewScopeLabel =
          isPkm || isRs
            ? unitScopeName
            : selectedKabName || 'Provinsi Jawa Barat (27 Kab/Kota)';

        return (
          <ExportPreviewModal
            isOpen
            onClose={() => setExportPreview(null)}
            cases={exportPreview.cases}
            recapKab={
              !isPkm && !isRs
                ? computeRegionalRecap(
                    exportPreview.cases,
                    'kabupaten',
                    kecScope,
                    pkmScope,
                    kelScope,
                    kabScope
                  )
                : []
            }
            recapKec={computeRegionalRecap(
              exportPreview.cases,
              'kecamatan',
              kecScope,
              pkmScope,
              kelScope,
              kabScope
            )}
            recapPkm={computeRegionalRecap(
              exportPreview.cases,
              'puskesmas',
              kecScope,
              pkmScope,
              kelScope,
              kabScope
            )}
            recapKel={computeRegionalRecap(
              exportPreview.cases,
              'kelurahan',
              kecScope,
              pkmScope,
              kelScope,
              kabScope
            )}
            kecamatanList={kecScope}
            puskesmasList={pkmScope}
            kelurahanList={kelScope}
            monthLabel={exportPreview.periodLabel}
            scopeLabel={previewScopeLabel}
            titimangsa={activeTitimangsa}
            reportTitle={exportPreview.title}
            onChangeReportTitle={(title) =>
              setExportPreview((prev) => (prev ? { ...prev, title } : prev))
            }
            orientation={exportPreview.orientation}
            onChangeOrientation={(orientation) =>
              setExportPreview((prev) =>
                prev ? { ...prev, orientation } : prev
              )
            }
            initialTab={exportPreview.initialTab}
            onDownloadExcel={(title) => {
              if (exportPreview.source === 'recap' && exportPreview.groupBy) {
                handleExportRecap({
                  cases: exportPreview.cases,
                  groupBy: exportPreview.groupBy,
                  periodLabel: exportPreview.periodLabel,
                  kabupatenKotaId: exportPreview.kabupatenKotaId,
                  customTitle: title,
                });
              } else {
                handleQuickExportAll(
                  exportPreview.cases,
                  exportPreview.periodLabel,
                  title
                );
              }
            }}
            onDownloadPdf={(title, orientation) => {
              if (exportPreview.source === 'recap' && exportPreview.groupBy) {
                handleExportRecapPdf({
                  cases: exportPreview.cases,
                  groupBy: exportPreview.groupBy,
                  periodLabel: exportPreview.periodLabel,
                  kabupatenKotaId: exportPreview.kabupatenKotaId,
                  customTitle: title,
                  orientation,
                });
              } else {
                handleQuickExportPdf(
                  exportPreview.cases,
                  exportPreview.periodLabel,
                  title,
                  orientation
                );
              }
            }}
          />
        );
      })()}
    </div>
  );
}
