import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CaseDetailModal } from './components/CaseDetailModal';
import { CaseFormModal } from './components/CaseFormModal';
import { CasesView } from './components/CasesView';
import { DashboardView } from './components/DashboardView';
import { ExportCenterView } from './components/ExportCenterView';
import { MasterDataView } from './components/MasterDataView';
import { PublicPortalView } from './components/PublicPortalView';
import { PuskesmasListView } from './components/PuskesmasListView';
import { PuskesmasProfileView } from './components/PuskesmasProfileView';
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
  PdfTitimangsa,
} from './utils/pdfExport';

const TAB_TITLES: Record<ActiveTab, string> = {
  dashboard: 'Ringkasan Program',
  room_puskesmas: 'Room Puskesmas',
  cases: 'Data Kasus & Input',
  recap: 'Rekapitulasi Wilayah',
  vector: 'PE & Kontrol Vektor',
  export: 'Ekspor Laporan (Excel & PDF)',
  puskesmas_list: 'Daftar Nama Puskesmas',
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
    login,
    loginWithGoogle,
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
    resetDemoData,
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

  const scopedCases = useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.role === 'dinkes') return cases;
    return cases.filter((c) => c.puskesmasId === currentUser.puskesmasId);
  }, [cases, currentUser]);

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

  const detailCase = useMemo(
    () => scopedCases.find((c) => c.id === detailCaseId) ?? null,
    [scopedCases, detailCaseId]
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

  const activePuskesmas = useMemo(
    () =>
      currentUser?.puskesmasId
        ? puskesmasList.find((p) => p.id === currentUser.puskesmasId) ?? null
        : null,
    [currentUser?.puskesmasId, puskesmasList]
  );

  const activeTitimangsa: PdfTitimangsa = useMemo(() => {
    const accountSource = rawAccount ?? currentUser;
    return {
      lokasiDefault: 'Garut',
      tanggalCetak: new Date(),
      namaProgramer: accountSource?.name || '-',
      nipProgramer: accountSource?.nip || '-',
      namaKepalaPuskesmas: activePuskesmas?.kepalaPuskesmas || '-',
      nipKepalaPuskesmas: activePuskesmas?.nipKepalaPuskesmas || '-',
    };
  }, [rawAccount, currentUser, activePuskesmas]);

  const activeUnitAddress = activePuskesmas?.address;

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
        onLogin={(identifier, pass, portalChoice, pkmChoice) => {
          const res = login(identifier, pass, portalChoice, pkmChoice);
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

  const handleSubmitForm = (payload: CaseInputPayload) => {
    if (editingCase) {
      updateCase(editingCase.id, payload);
      showToast(`Data kasus ${editingCase.noRegister} berhasil diperbarui.`);
    } else {
      addCase(payload);
      showToast('Laporan kasus DBD baru berhasil disimpan.');
    }
  };

  const handleQuickExportAll = (
    targetCases: DbdCase[] = scopedCases,
    periodLabel = 'Tahun 2026'
  ) => {
    const isPkm = currentUser.role === 'puskesmas';
    const kabScope =
      isPkm && currentUser.kabupatenKotaId
        ? kabupatenKotaList.filter((k) => k.id === currentUser.kabupatenKotaId)
        : kabupatenKotaList;
    const kecScope =
      isPkm && currentUser.kecamatanId
        ? kecamatanList.filter((k) => k.id === currentUser.kecamatanId)
        : kecamatanList;
    const pkmScope =
      isPkm && currentUser.puskesmasId
        ? puskesmasList.filter((p) => p.id === currentUser.puskesmasId)
        : puskesmasList;
    const kelScope =
      isPkm && currentUser.puskesmasId
        ? kelurahanList.filter((k) => k.puskesmasId === currentUser.puskesmasId)
        : kelurahanList;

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
        includeRecapKabupaten: !isPkm,
        includeRecapKecamatan: !isPkm,
        includeRecapPuskesmas: true,
        includeRecapKelurahan: true,
        includeCaseDetails: true,
        includePeVector: true,
        periodLabel,
        scopeLabel: isPkm
          ? currentUser.unitName
          : 'Provinsi Jawa Barat (27 Kab/Kota)',
        exportedBy: `${currentUser.name} (${currentUser.unitName})`,
      }
    );
    showToast(`File Excel (${targetCases.length} kasus) berhasil diunduh.`);
  };

  const handleExportRecap = ({
    cases: targetCases,
    groupBy,
    periodLabel,
    kabupatenKotaId,
  }: {
    cases: DbdCase[];
    groupBy: 'kabupaten' | 'kecamatan' | 'puskesmas' | 'kelurahan';
    periodLabel: string;
    kabupatenKotaId?: string;
  }) => {
    const isPkm = currentUser.role === 'puskesmas';
    const kabScope = isPkm && currentUser.kabupatenKotaId
      ? kabupatenKotaList.filter((k) => k.id === currentUser.kabupatenKotaId)
      : kabupatenKotaId
        ? kabupatenKotaList.filter((k) => k.id === kabupatenKotaId)
        : kabupatenKotaList;
    const kecScope =
      isPkm && currentUser.kecamatanId
        ? kecamatanList.filter((k) => k.id === currentUser.kecamatanId)
        : kabupatenKotaId
          ? kecamatanList.filter((k) => k.kabupatenKotaId === kabupatenKotaId)
          : kecamatanList;
    const pkmScope =
      isPkm && currentUser.puskesmasId
        ? puskesmasList.filter((p) => p.id === currentUser.puskesmasId)
        : kabupatenKotaId
          ? puskesmasList.filter((p) => p.kabupatenKotaId === kabupatenKotaId)
          : puskesmasList;
    const kelScope =
      isPkm && currentUser.puskesmasId
        ? kelurahanList.filter((k) => k.puskesmasId === currentUser.puskesmasId)
        : kabupatenKotaId
          ? kelurahanList.filter((k) => k.kabupatenKotaId === kabupatenKotaId)
          : kelurahanList;

    const selectedKabName = kabupatenKotaId
      ? kabupatenKotaList.find((k) => k.id === kabupatenKotaId)?.name
      : undefined;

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
        includeRecapKabupaten: groupBy === 'kabupaten' || !isPkm,
        includeRecapKecamatan: groupBy === 'kecamatan' || !isPkm,
        includeRecapPuskesmas: groupBy === 'puskesmas' || true,
        includeRecapKelurahan: groupBy === 'kelurahan' || true,
        includeCaseDetails: true,
        includePeVector: false,
        periodLabel,
        scopeLabel: isPkm
          ? currentUser.unitName
          : selectedKabName || 'Provinsi Jawa Barat (27 Kab/Kota)',
        exportedBy: `${currentUser.name} (${currentUser.unitName})`,
      }
    );
    showToast('File rekapitulasi wilayah (.xlsx) berhasil diunduh.');
  };

  const handleQuickExportPdf = (
    targetCases: DbdCase[] = scopedCases,
    periodLabel = 'Tahun 2026'
  ) => {
    const isPkm = currentUser.role === 'puskesmas';
    const kabScope =
      isPkm && currentUser.kabupatenKotaId
        ? kabupatenKotaList.filter((k) => k.id === currentUser.kabupatenKotaId)
        : kabupatenKotaList;
    const kecScope =
      isPkm && currentUser.kecamatanId
        ? kecamatanList.filter((k) => k.id === currentUser.kecamatanId)
        : kecamatanList;
    const pkmScope =
      isPkm && currentUser.puskesmasId
        ? puskesmasList.filter((p) => p.id === currentUser.puskesmasId)
        : puskesmasList;
    const kelScope =
      isPkm && currentUser.puskesmasId
        ? kelurahanList.filter((k) => k.puskesmasId === currentUser.puskesmasId)
        : kelurahanList;

    const unitScopeName = activePuskesmas?.name || currentUser.unitName;
    const slug = isPkm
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
        title: 'Laporan Program Pengendalian Demam Berdarah Dengue (DBD)',
        periodLabel,
        scopeLabel: isPkm
          ? unitScopeName
          : 'Provinsi Jawa Barat (27 Kab/Kota)',
        unitAddress: activeUnitAddress,
        includeRecapKabupaten: !isPkm,
        includeRecapKecamatan: !isPkm,
        includeRecapPuskesmas: true,
        includeRecapKelurahan: true,
        includeCaseDetails: true,
        includePeVector: true,
        titimangsa: activeTitimangsa,
      }
    );
    showToast(`Laporan PDF (${targetCases.length} kasus) berhasil dicetak/diunduh.`);
  };

  const handleExportRecapPdf = ({
    cases: targetCases,
    groupBy,
    periodLabel,
    kabupatenKotaId,
  }: {
    cases: DbdCase[];
    groupBy: 'kabupaten' | 'kecamatan' | 'puskesmas' | 'kelurahan';
    periodLabel: string;
    kabupatenKotaId?: string;
  }) => {
    const isPkm = currentUser.role === 'puskesmas';
    const kabScope = isPkm && currentUser.kabupatenKotaId
      ? kabupatenKotaList.filter((k) => k.id === currentUser.kabupatenKotaId)
      : kabupatenKotaId
        ? kabupatenKotaList.filter((k) => k.id === kabupatenKotaId)
        : kabupatenKotaList;
    const kecScope =
      isPkm && currentUser.kecamatanId
        ? kecamatanList.filter((k) => k.id === currentUser.kecamatanId)
        : kabupatenKotaId
          ? kecamatanList.filter((k) => k.kabupatenKotaId === kabupatenKotaId)
          : kecamatanList;
    const pkmScope =
      isPkm && currentUser.puskesmasId
        ? puskesmasList.filter((p) => p.id === currentUser.puskesmasId)
        : kabupatenKotaId
          ? puskesmasList.filter((p) => p.kabupatenKotaId === kabupatenKotaId)
          : puskesmasList;
    const kelScope =
      isPkm && currentUser.puskesmasId
        ? kelurahanList.filter((k) => k.puskesmasId === currentUser.puskesmasId)
        : kabupatenKotaId
          ? kelurahanList.filter((k) => k.kabupatenKotaId === kabupatenKotaId)
          : kelurahanList;

    const selectedKabName = kabupatenKotaId
      ? kabupatenKotaList.find((k) => k.id === kabupatenKotaId)?.name
      : undefined;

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
        title: `Rekapitulasi Wilayah Program DBD (${groupBy.toUpperCase()})`,
        periodLabel,
        scopeLabel: isPkm
          ? activePuskesmas?.name || currentUser.unitName
          : selectedKabName || 'Provinsi Jawa Barat (27 Kab/Kota)',
        unitAddress: activeUnitAddress,
        includeRecapKabupaten: groupBy === 'kabupaten' || !isPkm,
        includeRecapKecamatan: groupBy === 'kecamatan' || !isPkm,
        includeRecapPuskesmas: true,
        includeRecapKelurahan: true,
        includeCaseDetails: true,
        includePeVector: false,
        titimangsa: activeTitimangsa,
      }
    );
    showToast('Laporan rekapitulasi wilayah (.pdf) berhasil dicetak/diunduh.');
  };

  const handleEnterPuskesmas = (pkm: Puskesmas) => {
    switchAdminPortal('puskesmas', pkm.id);
    setActiveTab('dashboard');
    void navigateViaAjax('dashboard', true, 'puskesmas');
    showToast(`Masuk ke Halaman ${pkm.name}.`);
  };

  const handleBackToDinkes = () => {
    switchAdminPortal('dinkes');
    setActiveTab('dashboard');
    void navigateViaAjax('dashboard', true, 'dinkes');
    showToast('Kembali ke Halaman Dinas Kesehatan.');
  };

  const backToDinkesHandler =
    currentUser.role === 'puskesmas' && currentUser.canSwitchPortal
      ? handleBackToDinkes
      : undefined;

  const logoScopeKey =
    currentUser.role === 'dinkes'
      ? 'dinkes'
      : currentUser.puskesmasId || 'puskesmas-default';

  const dinkesPageCfg = systemSettings.dinkesPageSettings;
  const puskesmasPageCfg = systemSettings.puskesmasPageSettings;

  const resolvedTitleMap: Record<ActiveTab, string> =
    currentUser.role === 'dinkes'
      ? {
          ...TAB_TITLES,
          dashboard: dinkesPageCfg.navDashboard,
          room_puskesmas: dinkesPageCfg.navRoomPuskesmas,
          cases: dinkesPageCfg.navCases,
          recap: dinkesPageCfg.navRecap,
          vector: dinkesPageCfg.navVector,
          export: dinkesPageCfg.navExport,
          puskesmas_list: dinkesPageCfg.navPuskesmasList,
          master: dinkesPageCfg.navMaster,
          settings_system: dinkesPageCfg.navSettings,
        }
      : {
          ...TAB_TITLES,
          dashboard: puskesmasPageCfg.navDashboard,
          cases: puskesmasPageCfg.navCases,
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
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        puskesmasList={puskesmasList}
        dinkesSettings={dinkesPageCfg}
        puskesmasSettings={puskesmasPageCfg}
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
              : portalLogos[logoScopeKey] || portalLogos['puskesmas-default']
          }
          headerSettings={systemSettings.topHeaderSettings}
          dinkesSettings={dinkesPageCfg}
          puskesmasSettings={puskesmasPageCfg}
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
                onNavigate={(tab) => void navigateViaAjax(tab, true)}
                onOpenNewCase={handleOpenNewCase}
                onQuickExport={() => handleQuickExportAll(scopedCases, 'Tahun 2026')}
                onQuickExportPdf={() => handleQuickExportPdf(scopedCases, 'Tahun 2026')}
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
                  handleQuickExportAll(filtered, periodLabel)
                }
                onExportFilteredPdf={(filtered, periodLabel) =>
                  handleQuickExportPdf(filtered, periodLabel)
                }
                onQuickVerify={(id) => {
                  verifyCase(id, 'Terverifikasi');
                  showToast('Laporan kasus berhasil diverifikasi.');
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
                onExportRecap={handleExportRecap}
                onExportRecapPdf={handleExportRecapPdf}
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
                    onReplacePortalLogos={replacePortalLogos}
                    onAddMediaItem={addMediaItem}
                    onUpdateMediaImage={updateMediaItemImage}
                    onDeleteMediaItem={deleteMediaItem}
                    onNotify={showToast}
                  />
                );
              })()}

            {activeTab === 'master' && currentUser.role === 'puskesmas' && (
              <PuskesmasProfileView
                currentUser={currentUser}
                rawAccount={rawAccount}
                kabupatenKotaList={kabupatenKotaList}
                kecamatanList={kecamatanList}
                puskesmasList={puskesmasList}
                kelurahanList={kelurahanList}
                puskesmasSettings={puskesmasPageCfg}
                onUpdateUnitProfile={(payload) => {
                  const res = updateOwnPuskesmasProfile(payload);
                  if (res.ok) {
                    showToast('Profil Unit Puskesmas berhasil diperbarui.');
                  }
                  return res;
                }}
                onUpdateAccountProfile={(payload) => {
                  const res = updateAccountProfile(payload);
                  if (res.ok) {
                    showToast('Profil akun petugas berhasil diperbarui.');
                  }
                  return res;
                }}
                onChangePassword={(payload) => {
                  const res = changeAccountPassword(payload);
                  if (res.ok) {
                    showToast('Kata sandi berhasil diperbarui.');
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

            {activeTab === 'master' && currentUser.role === 'dinkes' && (
              <MasterDataView
                activeSubMenu={activeMasterSubMenu}
                currentAccountId={rawAccount?.id ?? currentUser.id}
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
                onUpdateAccount={(id, payload) => {
                  const res = updateOfficerAccount(id, payload);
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
        onExportPdf={(dbdCase) => {
          const pkm = puskesmasList.find((p) => p.id === dbdCase.puskesmasId);
          const accountSource = rawAccount ?? currentUser;
          exportSingleCasePdfReport(dbdCase, {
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
              namaKepalaPuskesmas:
                pkm?.kepalaPuskesmas || activeTitimangsa.namaKepalaPuskesmas,
              nipKepalaPuskesmas:
                pkm?.nipKepalaPuskesmas || activeTitimangsa.nipKepalaPuskesmas,
            },
          });
          showToast(`Laporan kasus ${dbdCase.noRegister} (PDF) berhasil dicetak.`);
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
    </div>
  );
}
