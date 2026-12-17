import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  Eraser,
  Eye,
  Hospital,
  Image as ImageIcon,
  LayoutTemplate,
  Lock,
  LogOut,
  Mail,
  Newspaper,
  Orbit,
  PanelTop,
  Plus,
  RotateCcw,
  Save,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  DinkesPageSettings,
  HomeHeaderLogoStyleConfig,
  HomeLandingSettings,
  LoginFormSettings,
  MediaContentItem,
  Puskesmas,
  PuskesmasPageSettings,
  RsPageSettings,
  SettingsSubMenu,
  SystemSettings,
  ThemePresetId,
  TopHeaderSettings,
  TypographyDensityMode,
  TypographyHeadingScale,
  TypographySettings,
  TypographyWeightMode,
} from '../types/dbd';
import { processLogoUpload, removeBgFromDataUrl } from '../utils/logoProcessor';
import {
  DEFAULT_BRAND_LOGO_STYLE,
  DEFAULT_DINKES_PAGE_SETTINGS,
  DEFAULT_HOME_SETTINGS,
  DEFAULT_LOGIN_FORM_SETTINGS,
  DEFAULT_PARTNER_LOGO_STYLE,
  DEFAULT_PUSKESMAS_PAGE_SETTINGS,
  DEFAULT_RS_PAGE_SETTINGS,
  DEFAULT_TOP_HEADER_SETTINGS,
  DEFAULT_TYPOGRAPHY_SETTINGS,
  EPUS_TYPOGRAPHY_PRESET_CONFIG,
  HEADER_BG_PRESETS,
  THEME_PRESETS,
  TYPOGRAPHY_PRESETS,
  getHeaderContrastTheme,
} from '../utils/themeRegistry';
import { DinkesPageSettingsPanel } from './DinkesPageSettingsPanel';
import { MediaGalleryView } from './MediaGalleryView';
import { PuskesmasPageSettingsPanel } from './PuskesmasPageSettingsPanel';
import { RsPageSettingsPanel } from './RsPageSettingsPanel';

export type { SettingsSubMenu } from '../types/dbd';
export type HomeSettingSection =
  | 'hero'
  | 'partner_logos'
  | 'radial'
  | 'standar'
  | 'program'
  | 'berita';

interface SettingsSystemViewProps {
  systemSettings: SystemSettings;
  puskesmasList: Puskesmas[];
  portalLogos: Record<string, string>;
  mediaItems: MediaContentItem[];
  authorName: string;
  initialSubMenu?: SettingsSubMenu;
  initialHomeSection?: HomeSettingSection;
  onUpdateThemePreset: (id: ThemePresetId) => void;
  onUpdateTypographySettings: (settings: TypographySettings) => void;
  onUpdateHomeSettings: (patch: Partial<HomeLandingSettings>) => void;
  onResetHomeSettings: () => void;
  onUpdateTopHeaderSettings: (patch: Partial<TopHeaderSettings>) => void;
  onResetTopHeaderSettings: () => void;
  onUpdateLoginFormSettings: (patch: Partial<LoginFormSettings>) => void;
  onResetLoginFormSettings: () => void;
  onUpdateDinkesPageSettings: (patch: Partial<DinkesPageSettings>) => void;
  onResetDinkesPageSettings: () => void;
  onUpdatePuskesmasPageSettings: (patch: Partial<PuskesmasPageSettings>) => void;
  onResetPuskesmasPageSettings: () => void;
  onUpdateRsPageSettings: (patch: Partial<RsPageSettings>) => void;
  onResetRsPageSettings: () => void;
  onReplacePortalLogos: (nextLogos: Record<string, string>) => void;
  onAddMediaItem: (item: Omit<MediaContentItem, 'id'>) => void;
  onUpdateMediaImage: (id: string, imageUrl: string) => void;
  onDeleteMediaItem: (id: string) => void;
  onNotify: (message: string) => void;
}

export function SettingsSystemView({
  systemSettings,
  puskesmasList,
  portalLogos,
  mediaItems,
  authorName,
  initialSubMenu = 'theme',
  initialHomeSection = 'hero',
  onUpdateThemePreset,
  onUpdateTypographySettings,
  onUpdateHomeSettings,
  onResetHomeSettings,
  onUpdateTopHeaderSettings,
  onResetTopHeaderSettings,
  onUpdateLoginFormSettings,
  onResetLoginFormSettings,
  onUpdateDinkesPageSettings,
  onResetDinkesPageSettings,
  onUpdatePuskesmasPageSettings,
  onResetPuskesmasPageSettings,
  onUpdateRsPageSettings,
  onResetRsPageSettings,
  onReplacePortalLogos,
  onAddMediaItem,
  onUpdateMediaImage,
  onDeleteMediaItem,
  onNotify,
}: SettingsSystemViewProps) {
  const [activeSubMenu, setActiveSubMenu] =
    useState<SettingsSubMenu>(initialSubMenu);
  const [homeSection, setHomeSection] =
    useState<HomeSettingSection>(initialHomeSection);

  // Draft states for Live Preview before explicit Save
  const [draftThemeId, setDraftThemeId] = useState<ThemePresetId>(
    systemSettings.themePresetId
  );
  const [draftTypo, setDraftTypo] = useState<TypographySettings>(
    systemSettings.typographySettings
  );
  const [draftHome, setDraftHome] = useState<HomeLandingSettings>(
    systemSettings.homeSettings
  );
  const [draftHeader, setDraftHeader] = useState<TopHeaderSettings>(
    systemSettings.topHeaderSettings
  );
  const [draftLogin, setDraftLogin] = useState<LoginFormSettings>(
    systemSettings.loginFormSettings
  );
  const pkmOnlyList = useMemo(
    () => puskesmasList.filter((p) => p.facilityType !== 'rs_klinik'),
    [puskesmasList]
  );
  const rsOnlyList = useMemo(
    () => puskesmasList.filter((p) => p.facilityType === 'rs_klinik'),
    [puskesmasList]
  );

  const [draftDinkesPage, setDraftDinkesPage] = useState<DinkesPageSettings>(
    systemSettings.dinkesPageSettings
  );
  const [draftPuskesmasPage, setDraftPuskesmasPage] =
    useState<PuskesmasPageSettings>(systemSettings.puskesmasPageSettings);
  const [draftRsPage, setDraftRsPage] = useState<RsPageSettings>(
    systemSettings.rsPageSettings
  );
  const [draftLogos, setDraftLogos] =
    useState<Record<string, string>>(portalLogos);

  const [logoMenuTab, setLogoMenuTab] = useState<'dinkes' | 'puskesmas' | 'rs'>(
    'dinkes'
  );
  const [previewHeaderRole, setPreviewHeaderRole] = useState<
    'dinkes' | 'puskesmas' | 'rs'
  >('dinkes');
  const [selectedPkmId, setSelectedPkmId] = useState<string>(
    pkmOnlyList[0]?.id || ''
  );
  const [selectedRsId, setSelectedRsId] = useState<string>(
    rsOnlyList[0]?.id || ''
  );
  const [applyAllPuskesmas, setApplyAllPuskesmas] = useState(true);
  const [applyAllRs, setApplyAllRs] = useState(true);
  const [processingLogo, setProcessingLogo] = useState(false);
  const [processingPartnerId, setProcessingPartnerId] = useState<string | null>(null);
  const [processingBrandLogo, setProcessingBrandLogo] = useState(false);
  const [partnerAutoRemoveBg, setPartnerAutoRemoveBg] = useState(true);
  const [savedBanner, setSavedBanner] = useState<string | null>(null);

  const dinkesFileRef = useRef<HTMLInputElement | null>(null);
  const puskesmasFileRef = useRef<HTMLInputElement | null>(null);
  const rsFileRef = useRef<HTMLInputElement | null>(null);
  const partnerFileRef = useRef<HTMLInputElement | null>(null);
  const brandLogoFileRef = useRef<HTMLInputElement | null>(null);
  const partnerUploadTargetIdRef = useRef<string | null>(null);

  useEffect(() => {
    setActiveSubMenu(initialSubMenu);
    setSavedBanner(null);
  }, [initialSubMenu]);

  useEffect(() => {
    setHomeSection(initialHomeSection);
  }, [initialHomeSection]);

  // Sync drafts when saved props change externally
  useEffect(() => {
    setDraftThemeId(systemSettings.themePresetId);
  }, [systemSettings.themePresetId]);

  useEffect(() => {
    setDraftTypo(systemSettings.typographySettings);
  }, [systemSettings.typographySettings]);

  useEffect(() => {
    setDraftHome(systemSettings.homeSettings);
  }, [systemSettings.homeSettings]);

  useEffect(() => {
    setDraftHeader(systemSettings.topHeaderSettings);
  }, [systemSettings.topHeaderSettings]);

  useEffect(() => {
    setDraftLogin(systemSettings.loginFormSettings);
  }, [systemSettings.loginFormSettings]);

  useEffect(() => {
    setDraftDinkesPage(systemSettings.dinkesPageSettings);
  }, [systemSettings.dinkesPageSettings]);

  useEffect(() => {
    setDraftPuskesmasPage(systemSettings.puskesmasPageSettings);
  }, [systemSettings.puskesmasPageSettings]);

  useEffect(() => {
    setDraftRsPage(systemSettings.rsPageSettings);
  }, [systemSettings.rsPageSettings]);

  useEffect(() => {
    setDraftLogos(portalLogos);
  }, [portalLogos]);

  const showSavedFeedback = (msg: string) => {
    setSavedBanner(msg);
    onNotify(msg);
    window.setTimeout(() => {
      setSavedBanner((cur) => (cur === msg ? null : cur));
    }, 4000);
  };

  // Dirty checks per section
  const isThemeDirty = draftThemeId !== systemSettings.themePresetId;
  const isTypoDirty =
    JSON.stringify(draftTypo) !==
    JSON.stringify(systemSettings.typographySettings);
  const isHomeDirty =
    JSON.stringify(draftHome) !== JSON.stringify(systemSettings.homeSettings);
  const isLoginDirty =
    JSON.stringify(draftLogin) !==
    JSON.stringify(systemSettings.loginFormSettings);
  const isHeaderDirty =
    JSON.stringify(draftHeader) !==
      JSON.stringify(systemSettings.topHeaderSettings) ||
    JSON.stringify(draftLogos) !== JSON.stringify(portalLogos);

  const activePkm = useMemo(
    () => pkmOnlyList.find((p) => p.id === selectedPkmId) ?? pkmOnlyList[0],
    [pkmOnlyList, selectedPkmId]
  );

  const activeRs = useMemo(
    () => rsOnlyList.find((p) => p.id === selectedRsId) ?? rsOnlyList[0],
    [rsOnlyList, selectedRsId]
  );

  const dinkesLogo = draftLogos['dinkes'];
  const activePkmLogo = activePkm
    ? draftLogos[activePkm.id] || draftLogos['puskesmas-default']
    : draftLogos['puskesmas-default'];
  const activeRsLogo = activeRs
    ? draftLogos[activeRs.id] || draftLogos['rs-default']
    : draftLogos['rs-default'];

  const previewThemeObj =
    THEME_PRESETS.find((t) => t.id === draftThemeId) ?? THEME_PRESETS[0];
  const previewTypoObj =
    TYPOGRAPHY_PRESETS.find((t) => t.id === draftTypo.presetId) ??
    TYPOGRAPHY_PRESETS[0];
  const headerContrast = getHeaderContrastTheme(draftHeader.bgColor);

  const rsIdSet = useMemo(() => new Set(rsOnlyList.map((r) => r.id)), [rsOnlyList]);
  const pkmIdSet = useMemo(() => new Set(pkmOnlyList.map((p) => p.id)), [pkmOnlyList]);

  const clearPuskesmasIndividualKeys = (
    logos: Record<string, string>
  ): Record<string, string> => {
    const cleaned: Record<string, string> = {};
    for (const [k, v] of Object.entries(logos)) {
      if (k === 'dinkes' || k === 'rs-default' || k === 'puskesmas-default') {
        cleaned[k] = v;
        continue;
      }
      if (rsIdSet.has(k) || k.startsWith('rs-')) {
        cleaned[k] = v;
      }
    }
    return cleaned;
  };

  const clearRsIndividualKeys = (
    logos: Record<string, string>
  ): Record<string, string> => {
    const cleaned: Record<string, string> = {};
    for (const [k, v] of Object.entries(logos)) {
      if (k === 'dinkes' || k === 'puskesmas-default' || k === 'rs-default') {
        cleaned[k] = v;
        continue;
      }
      if (pkmIdSet.has(k) || (!rsIdSet.has(k) && !k.startsWith('rs-'))) {
        cleaned[k] = v;
      }
    }
    return cleaned;
  };

  const handleUploadScopedLogo = async (
    file: File,
    scope: 'dinkes' | 'puskesmas' | 'rs'
  ) => {
    if (!file.type.startsWith('image/')) return;
    setProcessingLogo(true);
    try {
      const processed = await processLogoUpload(file, {
        removeBg: draftHeader.autoRemoveBgOnUpload,
        tolerance: draftHeader.bgRemovalTolerance,
      });

      if (scope === 'dinkes') {
        setDraftLogos((prev) => ({ ...prev, dinkes: processed }));
        setPreviewHeaderRole('dinkes');
      } else if (scope === 'puskesmas') {
        if (applyAllPuskesmas) {
          setDraftLogos((prev) => ({
            ...clearPuskesmasIndividualKeys(prev),
            'puskesmas-default': processed,
          }));
        } else if (activePkm) {
          setDraftLogos((prev) => ({ ...prev, [activePkm.id]: processed }));
        }
        setPreviewHeaderRole('puskesmas');
      } else {
        if (applyAllRs) {
          setDraftLogos((prev) => ({
            ...clearRsIndividualKeys(prev),
            'rs-default': processed,
          }));
        } else if (activeRs) {
          setDraftLogos((prev) => ({ ...prev, [activeRs.id]: processed }));
        }
        setPreviewHeaderRole('rs');
      }
    } finally {
      setProcessingLogo(false);
    }
  };

  const handleApplyCurrentPkmLogoToAll = () => {
    if (!activePkmLogo) return;
    setDraftLogos((prev) => ({
      ...clearPuskesmasIndividualKeys(prev),
      'puskesmas-default': activePkmLogo,
    }));
    setApplyAllPuskesmas(true);
    setPreviewHeaderRole('puskesmas');
  };

  const handleApplyCurrentRsLogoToAll = () => {
    if (!activeRsLogo) return;
    setDraftLogos((prev) => ({
      ...clearRsIndividualKeys(prev),
      'rs-default': activeRsLogo,
    }));
    setApplyAllRs(true);
    setPreviewHeaderRole('rs');
  };

  const handleReprocessBgRemoval = async (
    scopeKey: 'dinkes' | 'puskesmas' | 'rs',
    currentUrl?: string
  ) => {
    if (!currentUrl) return;
    setProcessingLogo(true);
    try {
      const stripped = await removeBgFromDataUrl(
        currentUrl,
        draftHeader.bgRemovalTolerance
      );
      if (scopeKey === 'puskesmas' && applyAllPuskesmas) {
        setDraftLogos((prev) => ({
          ...clearPuskesmasIndividualKeys(prev),
          'puskesmas-default': stripped,
        }));
      } else if (scopeKey === 'puskesmas' && activePkm) {
        setDraftLogos((prev) => ({ ...prev, [activePkm.id]: stripped }));
      } else if (scopeKey === 'rs' && applyAllRs) {
        setDraftLogos((prev) => ({
          ...clearRsIndividualKeys(prev),
          'rs-default': stripped,
        }));
      } else if (scopeKey === 'rs' && activeRs) {
        setDraftLogos((prev) => ({ ...prev, [activeRs.id]: stripped }));
      } else {
        setDraftLogos((prev) => ({ ...prev, dinkes: stripped }));
      }
    } finally {
      setProcessingLogo(false);
    }
  };

  const handleRemoveScopedLogo = (scope: 'dinkes' | 'puskesmas' | 'rs') => {
    setDraftLogos((prev) => {
      if (scope === 'dinkes') {
        const next = { ...prev };
        delete next['dinkes'];
        return next;
      }
      if (scope === 'puskesmas') {
        if (applyAllPuskesmas) {
          const next = clearPuskesmasIndividualKeys(prev);
          delete next['puskesmas-default'];
          return next;
        }
        const next = { ...prev };
        if (activePkm) delete next[activePkm.id];
        return next;
      }
      if (applyAllRs) {
        const next = clearRsIndividualKeys(prev);
        delete next['rs-default'];
        return next;
      }
      const next = { ...prev };
      if (activeRs) delete next[activeRs.id];
      return next;
    });
  };

  const handleAddPartnerLogoBox = () => {
    setDraftHome((prev) => {
      const current = Array.isArray(prev.partnerLogos) ? prev.partnerLogos : [];
      return {
        ...prev,
        partnerLogos: [
          ...current,
          {
            id: `partner-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            name: `Logo Partner ${current.length + 1}`,
            imageUrl: '',
          },
        ],
      };
    });
  };

  const handleUploadPartnerLogo = async (boxId: string, file: File) => {
    if (!file.type.startsWith('image/')) return;
    setProcessingPartnerId(boxId);
    try {
      const processed = await processLogoUpload(file, {
        removeBg: partnerAutoRemoveBg,
        tolerance: 38,
      });
      setDraftHome((prev) => ({
        ...prev,
        partnerLogos: (prev.partnerLogos || []).map((item) =>
          item.id === boxId ? { ...item, imageUrl: processed } : item
        ),
      }));
    } finally {
      setProcessingPartnerId(null);
    }
  };

  const handleMovePartnerLogo = (index: number, direction: -1 | 1) => {
    setDraftHome((prev) => {
      const list = [...(prev.partnerLogos || [])];
      const target = index + direction;
      if (target < 0 || target >= list.length) return prev;
      const [moved] = list.splice(index, 1);
      list.splice(target, 0, moved);
      return { ...prev, partnerLogos: list };
    });
  };

  const handleClearPartnerLogoImage = (boxId: string) => {
    setDraftHome((prev) => ({
      ...prev,
      partnerLogos: (prev.partnerLogos || []).map((item) =>
        item.id === boxId ? { ...item, imageUrl: '' } : item
      ),
    }));
  };

  const handleDeletePartnerLogoBox = (boxId: string) => {
    setDraftHome((prev) => ({
      ...prev,
      partnerLogos: (prev.partnerLogos || []).filter((item) => item.id !== boxId),
    }));
  };

  const handleUploadBrandLogo = async (file: File) => {
    if (!file.type.startsWith('image/')) return;
    setProcessingBrandLogo(true);
    try {
      const processed = await processLogoUpload(file, {
        removeBg: partnerAutoRemoveBg,
        tolerance: 38,
      });
      setDraftHome((prev) => ({ ...prev, brandLogoUrl: processed }));
    } finally {
      setProcessingBrandLogo(false);
    }
  };

  const handleRemoveBrandLogoBg = async () => {
    if (!draftHome.brandLogoUrl) return;
    setProcessingBrandLogo(true);
    try {
      const stripped = await removeBgFromDataUrl(draftHome.brandLogoUrl, 38);
      setDraftHome((prev) => ({ ...prev, brandLogoUrl: stripped }));
    } finally {
      setProcessingBrandLogo(false);
    }
  };

  const updateBrandLogoStyle = (patch: Partial<HomeHeaderLogoStyleConfig>) => {
    setDraftHome((prev) => ({
      ...prev,
      brandLogoStyle: {
        ...DEFAULT_BRAND_LOGO_STYLE,
        ...(prev.brandLogoStyle || {}),
        ...patch,
      },
    }));
  };

  const updatePartnerLogoStyle = (patch: Partial<HomeHeaderLogoStyleConfig>) => {
    setDraftHome((prev) => ({
      ...prev,
      partnerLogoStyle: {
        ...DEFAULT_PARTNER_LOGO_STYLE,
        ...(prev.partnerLogoStyle || {}),
        ...patch,
      },
    }));
  };

  const homeSubCards: {
    id: HomeSettingSection;
    label: string;
    icon: typeof LayoutTemplate;
  }[] = [
    { id: 'hero', label: 'Banner Hero', icon: LayoutTemplate },
    { id: 'partner_logos', label: 'Setting Logo Partner', icon: ImageIcon },
    { id: 'radial', label: 'Box Radial', icon: Orbit },
    { id: 'standar', label: 'Standar Program', icon: Activity },
    { id: 'program', label: 'Program & Kegiatan', icon: Calendar },
    { id: 'berita', label: 'Berita & Informasi', icon: Newspaper },
  ];

  const previewLogoUrl =
    previewHeaderRole === 'dinkes'
      ? dinkesLogo
      : previewHeaderRole === 'rs'
        ? activeRsLogo
        : activePkmLogo;
  const previewProfileTitle =
    previewHeaderRole === 'dinkes'
      ? 'DINKES KAB. GARUT'
      : previewHeaderRole === 'rs'
        ? (activeRs?.name || 'RSUD DR. SLAMET GARUT').toUpperCase()
        : (activePkm?.name || 'PUSKESMAS GARUT').toUpperCase();

  return (
    <div key={activeSubMenu} className="space-y-5 ajax-view-enter">

      {/* Inline Saved Confirmation Banner */}
      {savedBanner && (
        <div
          role="status"
          className="px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-semibold flex items-center justify-between gap-3"
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{savedBanner}</span>
          </span>
          <button
            type="button"
            onClick={() => setSavedBanner(null)}
            className="text-emerald-700 hover:underline"
          >
            Tutup
          </button>
        </div>
      )}

      {/* SUB-MENU 1: SETTING TEMA WARNA APLIKASI */}
      {activeSubMenu === 'theme' && (
        <div className="space-y-5">
          {/* Action & Save Bar */}
          <div className="glass-panel rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <h2 className="font-display text-lg font-bold text-kemenkes-950">
                Setting Tema Warna Aplikasi
              </h2>
              {isThemeDirty && (
                <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-semibold">
                  Belum Disimpan
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setDraftThemeId('kemenkes-emerald')}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Standar</span>
              </button>
              {isThemeDirty && (
                <button
                  type="button"
                  onClick={() => setDraftThemeId(systemSettings.themePresetId)}
                  className="px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
                >
                  Batalkan
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  onUpdateThemePreset(draftThemeId);
                  showSavedFeedback(
                    `Tema warna "${previewThemeObj.name}" berhasil disimpan.`
                  );
                }}
                className="px-4 py-2 rounded-xl bg-kemenkes-700 hover:bg-kemenkes-800 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Simpan Tema Warna</span>
              </button>
            </div>
          </div>

          {/* Live Preview Tema Warna */}
          <div className="glass-panel rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-2 text-xs font-bold text-kemenkes-900">
              <span className="flex items-center gap-1.5">
                <Eye className="w-4 h-4 text-kemenkes-700" />
                <span>Live Preview: {previewThemeObj.name}</span>
              </span>
              <span className="font-mono text-[11px] text-slate-500">
                {previewThemeObj.scale['600']}
              </span>
            </div>

            <div
              style={{
                backgroundColor: previewThemeObj.surfaceVars.bgBase,
                borderColor: previewThemeObj.surfaceVars.panelBorder,
              }}
              className="rounded-2xl border overflow-hidden grid grid-cols-1 md:grid-cols-12"
            >
              {/* Preview Sidebar */}
              <div
                style={{
                  background: `linear-gradient(180deg, ${previewThemeObj.surfaceVars.sidebarTop} 0%, ${previewThemeObj.surfaceVars.sidebarBot} 100%)`,
                }}
                className="md:col-span-4 p-4 text-white space-y-2.5"
              >
                <div className="flex items-center gap-2 text-xs font-bold">
                  <ShieldCheck
                    style={{ color: previewThemeObj.scale['300'] }}
                    className="w-4 h-4"
                  />
                  <span>SIPANTAU-DCM</span>
                </div>
                <div
                  style={{
                    backgroundColor: 'rgba(255,255,255,0.14)',
                    borderColor: previewThemeObj.scale['300'],
                  }}
                  className="px-2.5 py-1.5 rounded-lg border text-xs font-semibold"
                >
                  Ringkasan Program
                </div>
                <div className="px-2.5 py-1 text-xs opacity-75">
                  Data Kasus DBD
                </div>
              </div>

              {/* Preview Workspace Card */}
              <div className="md:col-span-8 p-4 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div
                      style={{ color: previewThemeObj.scale['950'] }}
                      className="font-display text-sm font-bold"
                    >
                      Portal Kesehatan Kab. Garut
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Pratinjau tombol, badge, dan kartu sebelum disimpan
                    </div>
                  </div>
                  <span
                    style={{ backgroundColor: previewThemeObj.scale['700'] }}
                    className="px-3 py-1.5 rounded-lg text-white text-xs font-semibold"
                  >
                    Tambah Kasus
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div
                    style={{
                      backgroundColor: previewThemeObj.scale['50'],
                      borderColor: previewThemeObj.scale['200'],
                    }}
                    className="p-2.5 rounded-xl border"
                  >
                    <div
                      style={{ color: previewThemeObj.scale['800'] }}
                      className="text-[11px] font-semibold"
                    >
                      Total Kasus
                    </div>
                    <div
                      style={{ color: previewThemeObj.scale['950'] }}
                      className="font-mono text-base font-bold"
                    >
                      142
                    </div>
                  </div>
                  <div
                    style={{
                      backgroundColor: previewThemeObj.scale['50'],
                      borderColor: previewThemeObj.scale['200'],
                    }}
                    className="p-2.5 rounded-xl border"
                  >
                    <div
                      style={{ color: previewThemeObj.scale['800'] }}
                      className="text-[11px] font-semibold"
                    >
                      ABJ (%)
                    </div>
                    <div
                      style={{ color: previewThemeObj.scale['950'] }}
                      className="font-mono text-base font-bold"
                    >
                      96,2%
                    </div>
                  </div>
                  <div
                    style={{
                      backgroundColor: previewThemeObj.scale['50'],
                      borderColor: previewThemeObj.scale['200'],
                    }}
                    className="p-2.5 rounded-xl border"
                  >
                    <div
                      style={{ color: previewThemeObj.scale['800'] }}
                      className="text-[11px] font-semibold"
                    >
                      PE &lt; 24 Jam
                    </div>
                    <div
                      style={{ color: previewThemeObj.scale['950'] }}
                      className="font-mono text-base font-bold"
                    >
                      100%
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Theme Palette Grid (including Hijau e-Pus Infokes) */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {THEME_PRESETS.map((preset) => {
              const isSelected = draftThemeId === preset.id;
              const isSaved = systemSettings.themePresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setDraftThemeId(preset.id)}
                  className={`p-4 rounded-2xl border text-left transition-all flex flex-col justify-between gap-3 ${
                    isSelected
                      ? 'bg-kemenkes-50/90 border-kemenkes-600 ring-2 ring-kemenkes-500/30 shadow-sm'
                      : 'bg-white border-slate-200 hover:border-kemenkes-400'
                  }`}
                >
                  <div className="space-y-2.5 w-full">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        {preset.swatch.map((hex, i) => (
                          <span
                            key={i}
                            style={{ backgroundColor: hex }}
                            className="w-6 h-6 rounded-lg border border-black/10"
                          />
                        ))}
                      </div>
                      <div className="flex items-center gap-1.5">
                        {isSaved && (
                          <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-semibold">
                            Tersimpan
                          </span>
                        )}
                        {isSelected && (
                          <span className="px-2 py-0.5 rounded-full bg-kemenkes-700 text-white text-[10px] font-semibold flex items-center gap-1">
                            <Check className="w-3 h-3" />
                            <span>Dipilih</span>
                          </span>
                        )}
                      </div>
                    </div>

                    <div>
                      <div className="font-display text-sm font-bold text-kemenkes-950">
                        {preset.name}
                      </div>
                      <p className="text-xs text-slate-600 mt-0.5">
                        {preset.tagline}
                      </p>
                    </div>
                  </div>

                  <div className="w-full h-2.5 rounded-full overflow-hidden flex border border-black/5">
                    <span
                      style={{ backgroundColor: preset.scale['100'] }}
                      className="flex-1"
                    />
                    <span
                      style={{ backgroundColor: preset.scale['500'] }}
                      className="flex-1"
                    />
                    <span
                      style={{ backgroundColor: preset.scale['700'] }}
                      className="flex-1"
                    />
                    <span
                      style={{ backgroundColor: preset.scale['950'] }}
                      className="flex-1"
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* SUB-MENU 2: SETTING TYPOGRAFI (SISTEM E-PUS INFOKES) */}
      {activeSubMenu === 'typography' && (
        <div className="space-y-5">
          {/* Save Bar */}
          <div className="glass-panel rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <h2 className="font-display text-lg font-bold text-kemenkes-950">
                Setting Typografi &amp; Skala Teks (Sistem e-Pus Infokes)
              </h2>
              {isTypoDirty && (
                <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-semibold">
                  Belum Disimpan
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setDraftTypo(EPUS_TYPOGRAPHY_PRESET_CONFIG)}
                className="px-3 py-2 rounded-xl border border-kemenkes-300 bg-kemenkes-50 hover:bg-kemenkes-100 text-xs font-semibold text-kemenkes-900"
              >
                Gaya e-Pus Infokes
              </button>
              <button
                type="button"
                onClick={() => setDraftTypo(DEFAULT_TYPOGRAPHY_SETTINGS)}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Standar</span>
              </button>
              {isTypoDirty && (
                <button
                  type="button"
                  onClick={() => setDraftTypo(systemSettings.typographySettings)}
                  className="px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
                >
                  Batalkan
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  onUpdateTypographySettings(draftTypo);
                  showSavedFeedback(
                    `Pengaturan typografi "${previewTypoObj.name}" (${draftTypo.baseFontSizePx}px) berhasil disimpan.`
                  );
                }}
                className="px-4 py-2 rounded-xl bg-kemenkes-700 hover:bg-kemenkes-800 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Simpan Typografi</span>
              </button>
            </div>
          </div>

          {/* Live Preview e-Puskesmas Typography & Text Scale */}
          <div className="glass-panel rounded-2xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-kemenkes-900">
              <span className="flex items-center gap-1.5">
                <Eye className="w-4 h-4 text-kemenkes-700" />
                <span>Live Preview Tampilan &amp; Form Modal</span>
              </span>
              <span className="font-mono text-[11px] text-slate-600 tabular-nums">
                {previewTypoObj.name} · {draftTypo.baseFontSizePx}px ·{' '}
                {draftTypo.densityMode}
              </span>
            </div>

            <div
              style={{
                fontFamily: previewTypoObj.sansFont,
                fontSize: `${draftTypo.baseFontSizePx}px`,
                lineHeight:
                  draftTypo.densityMode === 'epus-compact'
                    ? 1.35
                    : draftTypo.densityMode === 'relaxed'
                      ? 1.65
                      : 1.5,
                fontWeight: draftTypo.fontWeightMode === 'medium' ? 500 : 400,
              }}
              className="p-4 rounded-2xl bg-white border border-slate-200 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-2.5">
                <div>
                  <div
                    style={{
                      fontFamily: previewTypoObj.displayFont,
                      fontWeight: draftTypo.headingScale === 'compact' ? 600 : 700,
                      fontSize:
                        draftTypo.headingScale === 'large'
                          ? '1.25em'
                          : draftTypo.headingScale === 'compact'
                            ? '1.05em'
                            : '1.15em',
                    }}
                    className="text-kemenkes-950"
                  >
                    Form &amp; Tabel Klinis SIPANTAU-DCM / e-Pus
                  </div>
                  <div className="text-[0.8em] text-slate-500">
                    Contoh tampilan input form modal dan daftar kasus pasien
                  </div>
                </div>
                <span className="px-3 py-1 rounded-lg bg-kemenkes-700 text-white text-[0.75em] font-semibold">
                  + Tambah Laporan
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[0.75em] font-semibold text-slate-600">
                    Nama Pasien
                  </div>
                  <div className="mt-0.5 text-[0.9em] text-slate-900">
                    An. Siti Rahmawati
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[0.75em] font-semibold text-slate-600">
                    NIK / Tgl Lahir
                  </div>
                  <div className="mt-0.5 font-mono text-[0.85em] text-slate-900">
                    320501 · 12-05-2016 (10 Thn)
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[0.75em] font-semibold text-slate-600">
                    Kelompok Usia
                  </div>
                  <div className="mt-0.5 text-[0.9em] text-kemenkes-800 font-semibold">
                    5 - 14 Tahun
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            {/* e-Pus Infokes Text Size & Density Controls */}
            <div className="xl:col-span-5 glass-panel rounded-2xl p-5 space-y-5">
              <h3 className="font-display text-sm font-bold text-kemenkes-950">
                Pengaturan Teks &amp; Ukuran Instans (Gaya e-Pus)
              </h3>

              {/* Base Font Size Scale (like e-Pus zoom/size presets + slider) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                  <span>Ukuran Teks Global Aplikasi</span>
                  <span className="font-mono tabular-nums text-kemenkes-800">
                    {draftTypo.baseFontSizePx} px
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {[
                    { label: 'Kecil', px: 13 },
                    { label: 'e-Pus', px: 14 },
                    { label: 'Normal', px: 16 },
                    { label: 'Besar', px: 17 },
                  ].map((opt) => (
                    <button
                      key={opt.px}
                      type="button"
                      onClick={() =>
                        setDraftTypo((p) => ({ ...p, baseFontSizePx: opt.px }))
                      }
                      className={`py-1.5 px-2 rounded-lg border text-xs font-semibold transition-colors ${
                        draftTypo.baseFontSizePx === opt.px
                          ? 'bg-kemenkes-700 text-white border-kemenkes-700'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-kemenkes-50'
                      }`}
                    >
                      {opt.label} ({opt.px})
                    </button>
                  ))}
                </div>
                <input
                  type="range"
                  min={12}
                  max={18}
                  value={draftTypo.baseFontSizePx}
                  onChange={(e) =>
                    setDraftTypo((p) => ({
                      ...p,
                      baseFontSizePx: Number(e.target.value),
                    }))
                  }
                  className="w-full accent-kemenkes-700"
                />
              </div>

              {/* Skala Judul */}
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-700">
                  Skala Ukuran Judul
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'compact', label: 'Kompak' },
                      { id: 'standard', label: 'Standar' },
                      { id: 'large', label: 'Tegas' },
                    ] as { id: TypographyHeadingScale; label: string }[]
                  ).map((h) => (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() =>
                        setDraftTypo((p) => ({ ...p, headingScale: h.id }))
                      }
                      className={`py-1.5 px-2 rounded-lg border text-xs font-semibold ${
                        draftTypo.headingScale === h.id
                          ? 'bg-kemenkes-700 text-white border-kemenkes-700'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-kemenkes-50'
                      }`}
                    >
                      {h.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Kerapatan Baris */}
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-700">
                  Kerapatan Baris (Spasi Teks)
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'epus-compact', label: 'Padat e-Pus' },
                      { id: 'standard', label: 'Standar' },
                      { id: 'relaxed', label: 'Lega' },
                    ] as { id: TypographyDensityMode; label: string }[]
                  ).map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() =>
                        setDraftTypo((p) => ({ ...p, densityMode: d.id }))
                      }
                      className={`py-1.5 px-2 rounded-lg border text-xs font-semibold ${
                        draftTypo.densityMode === d.id
                          ? 'bg-kemenkes-700 text-white border-kemenkes-700'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-kemenkes-50'
                      }`}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Ketebalan Teks */}
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-700">
                  Ketebalan Teks Dasar
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      { id: 'normal', label: 'Reguler (400)' },
                      { id: 'medium', label: 'Medium (500)' },
                    ] as { id: TypographyWeightMode; label: string }[]
                  ).map((w) => (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() =>
                        setDraftTypo((p) => ({ ...p, fontWeightMode: w.id }))
                      }
                      className={`py-1.5 px-2 rounded-lg border text-xs font-semibold ${
                        draftTypo.fontWeightMode === w.id
                          ? 'bg-kemenkes-700 text-white border-kemenkes-700'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-kemenkes-50'
                      }`}
                    >
                      {w.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Font Family Cards */}
            <div className="xl:col-span-7 grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {TYPOGRAPHY_PRESETS.map((font) => {
                const isSelected = draftTypo.presetId === font.id;
                const isSaved =
                  systemSettings.typographySettings.presetId === font.id;
                return (
                  <button
                    key={font.id}
                    type="button"
                    onClick={() =>
                      setDraftTypo((p) => ({ ...p, presetId: font.id }))
                    }
                    style={{ fontFamily: font.sansFont }}
                    className={`p-4 rounded-2xl border text-left transition-all space-y-2.5 ${
                      isSelected
                        ? 'bg-kemenkes-50/90 border-kemenkes-600 ring-2 ring-kemenkes-500/30 shadow-sm'
                        : 'bg-white border-slate-200 hover:border-kemenkes-400'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div
                          style={{ fontFamily: font.displayFont }}
                          className="text-sm font-bold text-kemenkes-950"
                        >
                          {font.name}
                        </div>
                        <p className="text-xs text-slate-600 mt-0.5">
                          {font.tagline}
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-1 shrink-0">
                        {isSelected && (
                          <span className="px-2 py-0.5 rounded-full bg-kemenkes-700 text-white text-[10px] font-semibold flex items-center gap-1">
                            <Check className="w-3 h-3" />
                            <span>Dipilih</span>
                          </span>
                        )}
                        {isSaved && !isSelected && (
                          <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-semibold">
                            Tersimpan
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-white border border-slate-200/80">
                      <div
                        style={{ fontFamily: font.displayFont }}
                        className="text-sm font-bold text-kemenkes-900"
                      >
                        Aa Bb Cc · SIPANTAU-DCM 2026
                      </div>
                      <div className="text-[11px] text-slate-600 mt-0.5">
                        NIK · Tanggal Lahir · Rekapitulasi Garut
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* SUB-MENU 3: SETTING HALAMAN BERANDA */}
      {activeSubMenu === 'home' && (
        <div className="space-y-5">
          {/* Pil Sub-Menu Selector + Save Controls */}
          <div className="glass-panel rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <h2 className="font-display text-lg font-bold text-kemenkes-950">
                  Setting Halaman Beranda
                </h2>
                {isHomeDirty &&
                  (homeSection === 'hero' ||
                    homeSection === 'partner_logos' ||
                    homeSection === 'radial' ||
                    homeSection === 'standar') && (
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-semibold">
                      Belum Disimpan
                    </span>
                  )}
              </div>

              {(homeSection === 'hero' ||
                homeSection === 'partner_logos' ||
                homeSection === 'radial' ||
                homeSection === 'standar') && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setDraftHome(DEFAULT_HOME_SETTINGS)}
                    className="px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Standar</span>
                  </button>
                  {isHomeDirty && (
                    <button
                      type="button"
                      onClick={() => setDraftHome(systemSettings.homeSettings)}
                      className="px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
                    >
                      Batalkan
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      if (
                        JSON.stringify(draftHome) ===
                        JSON.stringify(DEFAULT_HOME_SETTINGS)
                      ) {
                        onResetHomeSettings();
                      } else {
                        onUpdateHomeSettings(draftHome);
                      }
                      showSavedFeedback(
                        'Pengaturan Halaman Beranda berhasil disimpan.'
                      );
                    }}
                    className="px-4 py-2 rounded-xl bg-kemenkes-700 hover:bg-kemenkes-800 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Simpan Halaman Beranda</span>
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              {homeSubCards.map((card) => {
                const Icon = card.icon;
                const active = homeSection === card.id;
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => setHomeSection(card.id)}
                    className={`px-3.5 py-2.5 rounded-xl border text-left transition-all flex items-center gap-2.5 ${
                      active
                        ? 'bg-kemenkes-700 text-white border-kemenkes-700 shadow-sm'
                        : 'bg-white hover:bg-kemenkes-50 border-kemenkes-200 text-kemenkes-950'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        active ? 'text-kemenkes-200' : 'text-kemenkes-700'
                      }`}
                    />
                    <span className="text-xs font-bold truncate">
                      {card.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div key={homeSection} className="ajax-view-enter space-y-5">
          {/* 3A: Banner Hero + Live Preview */}
          {homeSection === 'hero' && (
            <div className="space-y-5">
              <div className="glass-panel rounded-2xl p-5 space-y-3">
                <div className="flex items-center gap-1.5 text-xs font-bold text-kemenkes-900">
                  <Eye className="w-4 h-4 text-kemenkes-700" />
                  <span>Live Preview Banner Hero &amp; Header Beranda</span>
                </div>
                <div className="rounded-2xl overflow-hidden border border-kemenkes-700/30">
                  {(() => {
                    const bStyle = {
                      ...DEFAULT_BRAND_LOGO_STYLE,
                      ...(draftHome.brandLogoStyle || {}),
                    };
                    const pStyle = {
                      ...DEFAULT_PARTNER_LOGO_STYLE,
                      ...(draftHome.partnerLogoStyle || {}),
                    };
                    return (
                      <div
                        style={{ minHeight: `${draftHome.headerHeightPx || 68}px` }}
                        className="bg-white px-4 py-2 flex items-center justify-between gap-4 border-b border-slate-200"
                      >
                        <div className="flex items-center gap-2 shrink-0">
                          <div
                            style={{
                              width: `${bStyle.boxWidthPx}px`,
                              height: `${bStyle.boxHeightPx}px`,
                              backgroundColor: bStyle.boxBgTransparent
                                ? 'transparent'
                                : bStyle.boxBgColor,
                              border: bStyle.showBorder
                                ? `1px solid ${bStyle.borderColor}`
                                : 'none',
                              borderRadius: `${bStyle.borderRadiusPx}px`,
                            }}
                            className="flex items-center justify-center overflow-hidden px-1 shrink-0"
                          >
                            {draftHome.brandLogoUrl ? (
                              <img
                                src={draftHome.brandLogoUrl}
                                alt={draftHome.brandName}
                                style={{ height: `${bStyle.logoHeightPx}px` }}
                                className="w-auto max-w-full object-contain"
                              />
                            ) : (
                              <ShieldCheck
                                style={{
                                  width: `${Math.min(bStyle.logoHeightPx, 24)}px`,
                                  height: `${Math.min(bStyle.logoHeightPx, 24)}px`,
                                }}
                                className="text-kemenkes-700"
                              />
                            )}
                          </div>
                          <span className="font-display text-xs font-bold text-kemenkes-950 whitespace-nowrap">
                            {draftHome.brandName}
                          </span>
                        </div>
                        <div className="flex-1 flex items-center justify-center gap-2 overflow-x-auto">
                          {(draftHome.partnerLogos || []).map((logo) => (
                            <div
                              key={logo.id}
                              style={{
                                minWidth: `${pStyle.boxWidthPx}px`,
                                height: `${pStyle.boxHeightPx}px`,
                                backgroundColor: pStyle.boxBgTransparent
                                  ? 'transparent'
                                  : pStyle.boxBgColor,
                                border: pStyle.showBorder
                                  ? `1px solid ${pStyle.borderColor}`
                                  : 'none',
                                borderRadius: `${pStyle.borderRadiusPx}px`,
                              }}
                              className="px-2 flex items-center justify-center shrink-0"
                            >
                              {logo.imageUrl ? (
                                <img
                                  src={logo.imageUrl}
                                  alt={logo.name}
                                  style={{ height: `${pStyle.logoHeightPx}px` }}
                                  className="w-auto max-w-[130px] object-contain"
                                />
                              ) : (
                                <span className="text-[10px] text-slate-500 truncate">
                                  {logo.name || 'Logo'}
                                </span>
                              )}
                            </div>
                          ))}
                        </div>
                        <span className="px-2.5 py-1 rounded-lg bg-kemenkes-700 text-white text-[11px] font-semibold shrink-0">
                          {draftHome.navLoginLabel}
                        </span>
                      </div>
                    );
                  })()}
                  <div className="bg-gradient-to-br from-kemenkes-950 via-kemenkes-900 to-kemenkes-800 p-5 text-white space-y-2.5">
                    <div className="text-[11px] font-semibold text-kemenkes-300">
                      {draftHome.heroKicker}
                    </div>
                    <div className="font-display text-lg font-bold leading-snug">
                      {draftHome.heroTitle}
                    </div>
                    <p className="text-xs text-kemenkes-100/90 max-w-2xl">
                      {draftHome.heroDescription}
                    </p>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <span className="px-3 py-1.5 rounded-lg bg-white text-kemenkes-950 text-xs font-semibold">
                        {draftHome.heroPrimaryCta}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="glass-panel rounded-2xl p-6 space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Nama Brand Header Beranda (SIPANTAU-DCM)
                    </label>
                    <input
                      type="text"
                      value={draftHome.brandName}
                      onChange={(e) =>
                        setDraftHome((p) => ({
                          ...p,
                          brandName: e.target.value,
                        }))
                      }
                      className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Teks Tombol Pusat Lingkaran Radial (SIPANTAU-DCM)
                    </label>
                    <input
                      type="text"
                      value={draftHome.radialHubTitle}
                      onChange={(e) =>
                        setDraftHome((p) => ({
                          ...p,
                          radialHubTitle: e.target.value,
                        }))
                      }
                      className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Label Kecil Atas Hero
                    </label>
                    <input
                      type="text"
                      value={draftHome.heroKicker}
                      onChange={(e) =>
                        setDraftHome((p) => ({
                          ...p,
                          heroKicker: e.target.value,
                        }))
                      }
                      className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Tombol Login Header
                    </label>
                    <input
                      type="text"
                      value={draftHome.navLoginLabel}
                      onChange={(e) =>
                        setDraftHome((p) => ({
                          ...p,
                          navLoginLabel: e.target.value,
                        }))
                      }
                      className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Judul Utama Banner Hero
                    </label>
                    <input
                      type="text"
                      value={draftHome.heroTitle}
                      onChange={(e) =>
                        setDraftHome((p) => ({
                          ...p,
                          heroTitle: e.target.value,
                        }))
                      }
                      className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Deskripsi Banner Hero
                    </label>
                    <textarea
                      rows={2}
                      value={draftHome.heroDescription}
                      onChange={(e) =>
                        setDraftHome((p) => ({
                          ...p,
                          heroDescription: e.target.value,
                        }))
                      }
                      className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Tombol Buka Form Login Sistem
                    </label>
                    <input
                      type="text"
                      value={draftHome.heroPrimaryCta}
                      onChange={(e) =>
                        setDraftHome((p) => ({
                          ...p,
                          heroPrimaryCta: e.target.value,
                        }))
                      }
                      className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                    />
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-200 grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Teks Footer Kiri Beranda
                    </label>
                    <input
                      type="text"
                      value={draftHome.footerLeft}
                      onChange={(e) =>
                        setDraftHome((p) => ({
                          ...p,
                          footerLeft: e.target.value,
                        }))
                      }
                      className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Teks Footer Kanan Beranda
                    </label>
                    <input
                      type="text"
                      value={draftHome.footerRight}
                      onChange={(e) =>
                        setDraftHome((p) => ({
                          ...p,
                          footerRight: e.target.value,
                        }))
                      }
                      className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 3A-2: Setting Logo Brand & Setting Logo Partner (Top Header Halaman Beranda) */}
          {homeSection === 'partner_logos' &&
            (() => {
              const bStyle = {
                ...DEFAULT_BRAND_LOGO_STYLE,
                ...(draftHome.brandLogoStyle || {}),
              };
              const pStyle = {
                ...DEFAULT_PARTNER_LOGO_STYLE,
                ...(draftHome.partnerLogoStyle || {}),
              };
              const headerH = draftHome.headerHeightPx || 68;
              return (
                <div className="space-y-5">
                  <input
                    ref={brandLogoFileRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) void handleUploadBrandLogo(file);
                      if (brandLogoFileRef.current) {
                        brandLogoFileRef.current.value = '';
                      }
                    }}
                  />
                  <input
                    ref={partnerFileRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      const targetId = partnerUploadTargetIdRef.current;
                      if (file && targetId) {
                        void handleUploadPartnerLogo(targetId, file);
                      }
                      if (partnerFileRef.current) {
                        partnerFileRef.current.value = '';
                      }
                    }}
                  />

                  {/* Live Preview Top Header Halaman Beranda */}
                  <div className="glass-panel rounded-2xl p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-xs font-bold text-kemenkes-900">
                        <Eye className="w-4 h-4 text-kemenkes-700" />
                        <span>
                          Live Preview Top Header Halaman Beranda (Tinggi {headerH}px ·{' '}
                          {(draftHome.partnerLogos || []).length} Box Partner)
                        </span>
                      </span>
                    </div>

                    <div
                      style={{ minHeight: `${headerH}px` }}
                      className="rounded-2xl overflow-hidden border border-slate-200 bg-white px-4 py-2 flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-2.5 shrink-0">
                        <div
                          style={{
                            width: `${bStyle.boxWidthPx}px`,
                            height: `${bStyle.boxHeightPx}px`,
                            backgroundColor: bStyle.boxBgTransparent
                              ? 'transparent'
                              : bStyle.boxBgColor,
                            border: bStyle.showBorder
                              ? `1px solid ${bStyle.borderColor}`
                              : 'none',
                            borderRadius: `${bStyle.borderRadiusPx}px`,
                          }}
                          className="flex items-center justify-center overflow-hidden px-1 shrink-0"
                        >
                          {draftHome.brandLogoUrl ? (
                            <img
                              src={draftHome.brandLogoUrl}
                              alt={draftHome.brandName}
                              style={{ height: `${bStyle.logoHeightPx}px` }}
                              className="w-auto max-w-full object-contain"
                            />
                          ) : (
                            <ShieldCheck
                              style={{
                                width: `${Math.min(bStyle.logoHeightPx, 28)}px`,
                                height: `${Math.min(bStyle.logoHeightPx, 28)}px`,
                              }}
                              className="text-kemenkes-700"
                            />
                          )}
                        </div>
                        <span className="font-display text-base font-bold text-kemenkes-950 whitespace-nowrap">
                          {draftHome.brandName}
                        </span>
                      </div>

                      <div className="flex-1 flex items-center justify-center gap-2.5 overflow-x-auto py-0.5">
                        {(draftHome.partnerLogos || []).map((logo) => (
                          <div
                            key={logo.id}
                            style={{
                              minWidth: `${pStyle.boxWidthPx}px`,
                              height: `${pStyle.boxHeightPx}px`,
                              backgroundColor: pStyle.boxBgTransparent
                                ? 'transparent'
                                : pStyle.boxBgColor,
                              border: pStyle.showBorder
                                ? `1px solid ${pStyle.borderColor}`
                                : 'none',
                              borderRadius: `${pStyle.borderRadiusPx}px`,
                            }}
                            className="px-2.5 py-1 flex items-center justify-center gap-1.5 shrink-0"
                          >
                            {logo.imageUrl ? (
                              <img
                                src={logo.imageUrl}
                                alt={logo.name}
                                style={{ height: `${pStyle.logoHeightPx}px` }}
                                className="w-auto max-w-[160px] object-contain"
                              />
                            ) : (
                              <div className="flex items-center gap-1 text-slate-400">
                                <ImageIcon className="w-3.5 h-3.5 shrink-0" />
                                <span className="text-[11px] font-medium text-slate-500 truncate max-w-[78px]">
                                  {logo.name || 'Logo'}
                                </span>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>

                      <span className="px-3 py-1.5 rounded-xl bg-kemenkes-700 text-white text-xs font-semibold shrink-0">
                        {draftHome.navLoginLabel}
                      </span>
                    </div>
                  </div>

                  {/* PENGATURAN UKURAN / TINGGI TOP HEADER BERANDA */}
                  <div className="glass-panel rounded-2xl p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <PanelTop className="w-4 h-4 text-kemenkes-700" />
                        <h3 className="font-display text-sm font-bold text-kemenkes-950">
                          Ukuran / Tinggi Top Header Halaman Beranda
                        </h3>
                      </div>
                      <label className="flex items-center gap-2 text-xs font-semibold text-kemenkes-950 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={partnerAutoRemoveBg}
                          onChange={(e) => setPartnerAutoRemoveBg(e.target.checked)}
                          className="w-4 h-4 rounded border-slate-300 accent-kemenkes-700 cursor-pointer"
                        />
                        <span>Hapus Background Putih Otomatis saat Upload Logo</span>
                      </label>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                      <div className="md:col-span-8 space-y-1.5">
                        <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                          <span>Tinggi Top Header Halaman Beranda (px)</span>
                          <span className="font-mono tabular-nums text-kemenkes-800">
                            {headerH} px
                          </span>
                        </div>
                        <input
                          type="range"
                          min={52}
                          max={120}
                          value={headerH}
                          onChange={(e) =>
                            setDraftHome((p) => ({
                              ...p,
                              headerHeightPx: Number(e.target.value),
                            }))
                          }
                          className="w-full accent-kemenkes-700"
                        />
                      </div>
                      <div className="md:col-span-4 flex flex-wrap gap-1.5 justify-end">
                        {[
                          { label: 'Ringkas', px: 56 },
                          { label: 'Standar', px: 68 },
                          { label: 'Sedang', px: 82 },
                          { label: 'Tinggi', px: 98 },
                        ].map((opt) => (
                          <button
                            key={opt.px}
                            type="button"
                            onClick={() =>
                              setDraftHome((p) => ({ ...p, headerHeightPx: opt.px }))
                            }
                            className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors ${
                              headerH === opt.px
                                ? 'bg-kemenkes-700 text-white border-kemenkes-700'
                                : 'bg-white text-slate-700 border-slate-200 hover:bg-kemenkes-50'
                            }`}
                          >
                            {opt.label} ({opt.px})
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* PENANDA KHUSUS 1: SETTING LOGO BRAND (SAMPING KIRI SIPANTAU-DCM) */}
                  <div className="glass-panel rounded-2xl p-6 space-y-5 border-2 border-kemenkes-300">
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-kemenkes-200">
                      <div className="flex items-center gap-2.5">
                        <span className="px-2.5 py-1 rounded-lg bg-kemenkes-800 text-white text-[11px] font-bold tracking-wide uppercase">
                          Setting Logo Brand
                        </span>
                        <h3 className="font-display text-base font-bold text-kemenkes-950">
                          Logo Brand Samping Kiri {draftHome.brandName}
                        </h3>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                      {/* Upload & Pratinjau Logo Brand */}
                      <div className="lg:col-span-5 p-4 rounded-2xl bg-kemenkes-50/70 border border-kemenkes-200 space-y-3">
                        <div
                          style={{
                            backgroundImage:
                              'repeating-conic-gradient(#e2e8f0 0% 25%, #ffffff 0% 50%)',
                            backgroundSize: '14px 14px',
                          }}
                          className="h-28 rounded-xl border border-slate-300 flex items-center justify-center p-3 overflow-hidden"
                        >
                          <div
                            style={{
                              width: `${bStyle.boxWidthPx}px`,
                              height: `${bStyle.boxHeightPx}px`,
                              backgroundColor: bStyle.boxBgTransparent
                                ? 'transparent'
                                : bStyle.boxBgColor,
                              border: bStyle.showBorder
                                ? `1px solid ${bStyle.borderColor}`
                                : 'none',
                              borderRadius: `${bStyle.borderRadiusPx}px`,
                            }}
                            className="flex items-center justify-center overflow-hidden px-1"
                          >
                            {draftHome.brandLogoUrl ? (
                              <img
                                src={draftHome.brandLogoUrl}
                                alt="Logo Brand"
                                style={{ height: `${bStyle.logoHeightPx}px` }}
                                className="w-auto max-w-full object-contain"
                              />
                            ) : (
                              <ShieldCheck
                                style={{
                                  width: `${Math.min(bStyle.logoHeightPx, 28)}px`,
                                  height: `${Math.min(bStyle.logoHeightPx, 28)}px`,
                                }}
                                className="text-kemenkes-700"
                              />
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={processingBrandLogo}
                            onClick={() => brandLogoFileRef.current?.click()}
                            className="flex-1 py-2 px-3 rounded-xl bg-kemenkes-700 hover:bg-kemenkes-800 text-white text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-60"
                          >
                            <Upload className="w-3.5 h-3.5" />
                            <span>
                              {processingBrandLogo
                                ? 'Memproses...'
                                : draftHome.brandLogoUrl
                                  ? 'Ganti Logo Brand'
                                  : 'Upload Logo Brand'}
                            </span>
                          </button>

                          {draftHome.brandLogoUrl && (
                            <>
                              <button
                                type="button"
                                disabled={processingBrandLogo}
                                onClick={() => void handleRemoveBrandLogoBg()}
                                className="py-2 px-3 rounded-xl border border-kemenkes-300 bg-white hover:bg-kemenkes-50 text-kemenkes-900 text-xs font-semibold flex items-center gap-1"
                              >
                                <Eraser className="w-3.5 h-3.5" />
                                <span>Hapus BG</span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setDraftHome((p) => ({ ...p, brandLogoUrl: '' }))
                                }
                                className="py-2 px-3 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold"
                              >
                                Reset Ikon
                              </button>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Ukuran Box, Ukuran Logo, Background & Garis Box Brand */}
                      <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <div className="flex justify-between text-xs font-semibold text-slate-700">
                            <span>Lebar Box Brand (px)</span>
                            <span className="font-mono text-kemenkes-800">
                              {bStyle.boxWidthPx} px
                            </span>
                          </div>
                          <input
                            type="range"
                            min={28}
                            max={160}
                            value={bStyle.boxWidthPx}
                            onChange={(e) =>
                              updateBrandLogoStyle({ boxWidthPx: Number(e.target.value) })
                            }
                            className="w-full accent-kemenkes-700"
                          />
                        </div>

                        <div className="space-y-1">
                          <div className="flex justify-between text-xs font-semibold text-slate-700">
                            <span>Tinggi Box Brand (px)</span>
                            <span className="font-mono text-kemenkes-800">
                              {bStyle.boxHeightPx} px
                            </span>
                          </div>
                          <input
                            type="range"
                            min={28}
                            max={96}
                            value={bStyle.boxHeightPx}
                            onChange={(e) =>
                              updateBrandLogoStyle({ boxHeightPx: Number(e.target.value) })
                            }
                            className="w-full accent-kemenkes-700"
                          />
                        </div>

                        <div className="space-y-1">
                          <div className="flex justify-between text-xs font-semibold text-slate-700">
                            <span>Ukuran Logo Brand (px)</span>
                            <span className="font-mono text-kemenkes-800">
                              {bStyle.logoHeightPx} px
                            </span>
                          </div>
                          <input
                            type="range"
                            min={18}
                            max={84}
                            value={bStyle.logoHeightPx}
                            onChange={(e) =>
                              updateBrandLogoStyle({ logoHeightPx: Number(e.target.value) })
                            }
                            className="w-full accent-kemenkes-700"
                          />
                        </div>

                        <div className="space-y-1">
                          <div className="flex justify-between text-xs font-semibold text-slate-700">
                            <span>Sudut Lengkung Box (px)</span>
                            <span className="font-mono text-kemenkes-800">
                              {bStyle.borderRadiusPx} px
                            </span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={32}
                            value={bStyle.borderRadiusPx}
                            onChange={(e) =>
                              updateBrandLogoStyle({ borderRadiusPx: Number(e.target.value) })
                            }
                            className="w-full accent-kemenkes-700"
                          />
                        </div>

                        {/* Background Box Brand */}
                        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                          <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={bStyle.boxBgTransparent}
                              onChange={(e) =>
                                updateBrandLogoStyle({ boxBgTransparent: e.target.checked })
                              }
                              className="w-4 h-4 rounded accent-kemenkes-700"
                            />
                            <span>Background Box Transparan</span>
                          </label>
                          {!bStyle.boxBgTransparent && (
                            <div className="flex items-center justify-between gap-2 pt-1">
                              <span className="text-[11px] font-medium text-slate-600">
                                Warna Background:
                              </span>
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="color"
                                  value={bStyle.boxBgColor}
                                  onChange={(e) =>
                                    updateBrandLogoStyle({ boxBgColor: e.target.value })
                                  }
                                  className="w-7 h-7 rounded border border-slate-300 bg-white p-0.5 cursor-pointer"
                                />
                                <span className="font-mono text-[11px] text-slate-700 uppercase">
                                  {bStyle.boxBgColor}
                                </span>
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Tampilkan / Hilangkan Garis Box Brand */}
                        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                          <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={bStyle.showBorder}
                              onChange={(e) =>
                                updateBrandLogoStyle({ showBorder: e.target.checked })
                              }
                              className="w-4 h-4 rounded accent-kemenkes-700"
                            />
                            <span>Tampilkan Garis Box Brand</span>
                          </label>
                          {bStyle.showBorder && (
                            <div className="flex items-center justify-between gap-2 pt-1">
                              <span className="text-[11px] font-medium text-slate-600">
                                Warna Garis Box:
                              </span>
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="color"
                                  value={bStyle.borderColor}
                                  onChange={(e) =>
                                    updateBrandLogoStyle({ borderColor: e.target.value })
                                  }
                                  className="w-7 h-7 rounded border border-slate-300 bg-white p-0.5 cursor-pointer"
                                />
                                <span className="font-mono text-[11px] text-slate-700 uppercase">
                                  {bStyle.borderColor}
                                </span>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* PENANDA KHUSUS 2: SETTING LOGO PARTNER */}
                  <div className="glass-panel rounded-2xl p-6 space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
                      <div className="flex items-center gap-2.5">
                        <span className="px-2.5 py-1 rounded-lg bg-slate-800 text-white text-[11px] font-bold tracking-wide uppercase">
                          Setting Logo Partner
                        </span>
                        <h3 className="font-display text-base font-bold text-kemenkes-950">
                          Daftar Box Logo Partner Horizontal
                        </h3>
                      </div>

                      <button
                        type="button"
                        onClick={handleAddPartnerLogoBox}
                        className="px-4 py-2 rounded-xl bg-kemenkes-700 hover:bg-kemenkes-800 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Tambah Box Logo Partner</span>
                      </button>
                    </div>

                    {/* Pengaturan Gaya Box & Logo Partner */}
                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
                      <div className="text-xs font-bold text-kemenkes-950">
                        Pengaturan Ukuran Box, Logo, Background &amp; Garis Box Partner
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className="space-y-1">
                          <div className="flex justify-between text-xs font-semibold text-slate-700">
                            <span>Lebar Min Box (px)</span>
                            <span className="font-mono text-kemenkes-800">
                              {pStyle.boxWidthPx} px
                            </span>
                          </div>
                          <input
                            type="range"
                            min={44}
                            max={180}
                            value={pStyle.boxWidthPx}
                            onChange={(e) =>
                              updatePartnerLogoStyle({ boxWidthPx: Number(e.target.value) })
                            }
                            className="w-full accent-kemenkes-700"
                          />
                        </div>

                        <div className="space-y-1">
                          <div className="flex justify-between text-xs font-semibold text-slate-700">
                            <span>Tinggi Box (px)</span>
                            <span className="font-mono text-kemenkes-800">
                              {pStyle.boxHeightPx} px
                            </span>
                          </div>
                          <input
                            type="range"
                            min={28}
                            max={96}
                            value={pStyle.boxHeightPx}
                            onChange={(e) =>
                              updatePartnerLogoStyle({ boxHeightPx: Number(e.target.value) })
                            }
                            className="w-full accent-kemenkes-700"
                          />
                        </div>

                        <div className="space-y-1">
                          <div className="flex justify-between text-xs font-semibold text-slate-700">
                            <span>Ukuran Logo Partner (px)</span>
                            <span className="font-mono text-kemenkes-800">
                              {pStyle.logoHeightPx} px
                            </span>
                          </div>
                          <input
                            type="range"
                            min={18}
                            max={84}
                            value={pStyle.logoHeightPx}
                            onChange={(e) =>
                              updatePartnerLogoStyle({ logoHeightPx: Number(e.target.value) })
                            }
                            className="w-full accent-kemenkes-700"
                          />
                        </div>

                        <div className="space-y-1">
                          <div className="flex justify-between text-xs font-semibold text-slate-700">
                            <span>Sudut Box (px)</span>
                            <span className="font-mono text-kemenkes-800">
                              {pStyle.borderRadiusPx} px
                            </span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={32}
                            value={pStyle.borderRadiusPx}
                            onChange={(e) =>
                              updatePartnerLogoStyle({
                                borderRadiusPx: Number(e.target.value),
                              })
                            }
                            className="w-full accent-kemenkes-700"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-200">
                        <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-white border border-slate-200">
                          <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={pStyle.boxBgTransparent}
                              onChange={(e) =>
                                updatePartnerLogoStyle({
                                  boxBgTransparent: e.target.checked,
                                })
                              }
                              className="w-4 h-4 rounded accent-kemenkes-700"
                            />
                            <span>Background Box Transparan</span>
                          </label>
                          {!pStyle.boxBgTransparent && (
                            <div className="flex items-center gap-1.5">
                              <input
                                type="color"
                                value={pStyle.boxBgColor}
                                onChange={(e) =>
                                  updatePartnerLogoStyle({ boxBgColor: e.target.value })
                                }
                                className="w-7 h-7 rounded border border-slate-300 bg-white p-0.5 cursor-pointer"
                              />
                              <span className="font-mono text-[11px] text-slate-700 uppercase">
                                {pStyle.boxBgColor}
                              </span>
                            </div>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-white border border-slate-200">
                          <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={pStyle.showBorder}
                              onChange={(e) =>
                                updatePartnerLogoStyle({ showBorder: e.target.checked })
                              }
                              className="w-4 h-4 rounded accent-kemenkes-700"
                            />
                            <span>Tampilkan Garis Box Partner</span>
                          </label>
                          {pStyle.showBorder && (
                            <div className="flex items-center gap-1.5">
                              <input
                                type="color"
                                value={pStyle.borderColor}
                                onChange={(e) =>
                                  updatePartnerLogoStyle({ borderColor: e.target.value })
                                }
                                className="w-7 h-7 rounded border border-slate-300 bg-white p-0.5 cursor-pointer"
                              />
                              <span className="font-mono text-[11px] text-slate-700 uppercase">
                                {pStyle.borderColor}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {(draftHome.partnerLogos || []).length === 0 ? (
                      <div className="p-8 rounded-2xl border border-dashed border-slate-300 text-center space-y-2">
                        <p className="text-sm font-semibold text-slate-700">
                          Belum ada box Logo Partner pada Top Header.
                        </p>
                        <button
                          type="button"
                          onClick={handleAddPartnerLogoBox}
                          className="px-4 py-2 rounded-xl bg-kemenkes-700 hover:bg-kemenkes-800 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                        >
                          <Plus className="w-4 h-4" />
                          <span>Tambah Box Pertama</span>
                        </button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                        {(draftHome.partnerLogos || []).map((logo, idx, arr) => (
                          <div
                            key={logo.id}
                            className="p-4 rounded-2xl bg-kemenkes-50/70 border border-kemenkes-200 space-y-3"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-kemenkes-950">
                                Box Logo #{idx + 1}
                              </span>
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  disabled={idx === 0}
                                  onClick={() => handleMovePartnerLogo(idx, -1)}
                                  title="Geser ke Kiri"
                                  className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                                >
                                  <ArrowLeft className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  disabled={idx === arr.length - 1}
                                  onClick={() => handleMovePartnerLogo(idx, 1)}
                                  title="Geser ke Kanan"
                                  className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                                >
                                  <ArrowRight className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeletePartnerLogoBox(logo.id)}
                                  title="Hapus Box Logo"
                                  className="p-1.5 rounded-lg bg-white border border-red-200 text-red-600 hover:bg-red-50"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            <div
                              style={{
                                backgroundImage:
                                  'repeating-conic-gradient(#e2e8f0 0% 25%, #ffffff 0% 50%)',
                                backgroundSize: '14px 14px',
                              }}
                              className="h-24 rounded-xl border border-slate-300 flex items-center justify-center p-2 overflow-hidden"
                            >
                              {logo.imageUrl ? (
                                <img
                                  src={logo.imageUrl}
                                  alt={logo.name}
                                  className="max-h-full max-w-full object-contain"
                                />
                              ) : (
                                <div className="text-center text-slate-500 flex flex-col items-center gap-1">
                                  <ImageIcon className="w-6 h-6 text-slate-400" />
                                  <span className="text-[11px] font-medium">
                                    Belum ada gambar
                                  </span>
                                </div>
                              )}
                            </div>

                            <div>
                              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                                Nama / Label Instansi Partner
                              </label>
                              <input
                                type="text"
                                value={logo.name}
                                onChange={(e) => {
                                  const nextName = e.target.value;
                                  setDraftHome((prev) => ({
                                    ...prev,
                                    partnerLogos: (prev.partnerLogos || []).map((item) =>
                                      item.id === logo.id
                                        ? { ...item, name: nextName }
                                        : item
                                    ),
                                  }));
                                }}
                                placeholder="Contoh: Kemenkes RI / Pemkab Garut"
                                className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                              />
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                disabled={processingPartnerId === logo.id}
                                onClick={() => {
                                  partnerUploadTargetIdRef.current = logo.id;
                                  partnerFileRef.current?.click();
                                }}
                                className="flex-1 py-2 px-3 rounded-xl bg-kemenkes-700 hover:bg-kemenkes-800 text-white text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-60"
                              >
                                <Upload className="w-3.5 h-3.5" />
                                <span>
                                  {processingPartnerId === logo.id
                                    ? 'Memproses...'
                                    : logo.imageUrl
                                      ? 'Ganti Gambar'
                                      : 'Upload Gambar'}
                                </span>
                              </button>

                              {logo.imageUrl && (
                                <button
                                  type="button"
                                  onClick={() => handleClearPartnerLogoImage(logo.id)}
                                  className="py-2 px-3 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold"
                                >
                                  Kosongkan
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}

          {/* 3B: Setting Box Radial + Live Preview */}
          {homeSection === 'radial' && (
            <div className="space-y-5">
              <div className="glass-panel rounded-2xl p-5 space-y-3">
                <div className="flex items-center gap-1.5 text-xs font-bold text-kemenkes-900">
                  <Eye className="w-4 h-4 text-kemenkes-700" />
                  <span>Live Preview Box Radial Art Menu (Tombol Shield Pusat)</span>
                </div>
                <div className="rounded-2xl bg-gradient-to-br from-kemenkes-950 via-kemenkes-900 to-kemenkes-800 p-5 text-white">
                  <div className="flex flex-wrap items-center justify-center gap-3">
                    <div className="px-4 py-3 rounded-full bg-kemenkes-950 border-2 border-kemenkes-300 text-center">
                      <div className="text-xs font-bold">
                        {draftHome.radialHubTitle}
                      </div>
                      <div className="text-[10px] text-kemenkes-200">
                        Tombol Shield Menu
                      </div>
                    </div>
                    {(
                      ['standar', 'dasboard', 'program', 'berita'] as const
                    ).map((k) => (
                      <div
                        key={k}
                        className="px-3.5 py-2 rounded-xl border bg-white/10 border-white/25 text-left"
                      >
                        <div className="text-xs font-bold">
                          {draftHome.radialNodes[k].label}
                        </div>
                        <div className="text-[10px] text-kemenkes-200">
                          {draftHome.radialNodes[k].sublabel}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="glass-panel rounded-2xl p-6 space-y-4">
                <div className="max-w-md">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Teks Tombol Pusat Lingkaran Radial (SIPANTAU-DCM)
                  </label>
                  <input
                    type="text"
                    value={draftHome.radialHubTitle}
                    onChange={(e) =>
                      setDraftHome((p) => ({
                        ...p,
                        radialHubTitle: e.target.value,
                      }))
                    }
                    className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                  {(
                    [
                      { key: 'standar', title: 'Menu Radial 1 (Standar Program)' },
                      { key: 'dasboard', title: 'Menu Radial 2 (Dasboard)' },
                      { key: 'program', title: 'Menu Radial 3 (Program)' },
                      { key: 'berita', title: 'Menu Radial 4 (Berita)' },
                    ] as const
                  ).map(({ key, title }) => (
                    <div
                      key={key}
                      className="p-4 rounded-2xl bg-kemenkes-50/70 border border-kemenkes-200 space-y-2.5"
                    >
                      <div className="text-xs font-bold text-kemenkes-900">
                        {title}
                      </div>
                      <input
                        type="text"
                        value={draftHome.radialNodes[key].label}
                        onChange={(e) =>
                          setDraftHome((p) => ({
                            ...p,
                            radialNodes: {
                              ...p.radialNodes,
                              [key]: {
                                ...p.radialNodes[key],
                                label: e.target.value,
                              },
                            },
                          }))
                        }
                        placeholder="Label"
                        className="w-full px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                      />
                      <input
                        type="text"
                        value={draftHome.radialNodes[key].sublabel}
                        onChange={(e) =>
                          setDraftHome((p) => ({
                            ...p,
                            radialNodes: {
                              ...p.radialNodes,
                              [key]: {
                                ...p.radialNodes[key],
                                sublabel: e.target.value,
                              },
                            },
                          }))
                        }
                        placeholder="Sublabel"
                        className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 3C: Setting Standar Program + Live Preview */}
          {homeSection === 'standar' && (
            <div className="space-y-5">
              <div className="glass-panel rounded-2xl p-5 space-y-3">
                <div className="flex items-center gap-1.5 text-xs font-bold text-kemenkes-900">
                  <Eye className="w-4 h-4 text-kemenkes-700" />
                  <span>Live Preview Bagian Standar Program</span>
                </div>
                <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-3">
                  <div>
                    <div className="font-display text-base font-bold text-kemenkes-950">
                      {draftHome.standarTitle}
                    </div>
                    <div className="text-xs text-slate-600 mt-0.5">
                      {draftHome.standarSubtitle}
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
                    {draftHome.standarCards.map((c, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded-xl bg-kemenkes-50/80 border border-kemenkes-200"
                      >
                        <div className="text-[11px] font-semibold text-kemenkes-800">
                          {c.title}
                        </div>
                        <div className="font-mono text-base font-bold text-kemenkes-950 mt-0.5">
                          {c.metric}
                        </div>
                        <div className="text-[11px] text-slate-600 mt-1 line-clamp-2">
                          {c.description}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="glass-panel rounded-2xl p-6 space-y-4">
                <div className="grid grid-cols-1 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Judul Bagian Standar Program
                    </label>
                    <input
                      type="text"
                      value={draftHome.standarTitle}
                      onChange={(e) =>
                        setDraftHome((p) => ({
                          ...p,
                          standarTitle: e.target.value,
                        }))
                      }
                      className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Subjudul Deskripsi Standar Program
                    </label>
                    <textarea
                      rows={2}
                      value={draftHome.standarSubtitle}
                      onChange={(e) =>
                        setDraftHome((p) => ({
                          ...p,
                          standarSubtitle: e.target.value,
                        }))
                      }
                      className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {draftHome.standarCards.map((card, idx) => (
                    <div
                      key={idx}
                      className="p-4 rounded-2xl bg-kemenkes-50/70 border border-kemenkes-200 space-y-2.5"
                    >
                      <div className="text-xs font-bold text-kemenkes-900">
                        Kartu Indikator #{idx + 1}
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <input
                          type="text"
                          value={card.title}
                          onChange={(e) => {
                            const nextCards = draftHome.standarCards.map(
                              (c, i) =>
                                i === idx ? { ...c, title: e.target.value } : c
                            );
                            setDraftHome((p) => ({
                              ...p,
                              standarCards: nextCards,
                            }));
                          }}
                          className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                        />
                        <input
                          type="text"
                          value={card.metric}
                          onChange={(e) => {
                            const nextCards = draftHome.standarCards.map(
                              (c, i) =>
                                i === idx ? { ...c, metric: e.target.value } : c
                            );
                            setDraftHome((p) => ({
                              ...p,
                              standarCards: nextCards,
                            }));
                          }}
                          className="w-full px-3 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                        />
                      </div>
                      <textarea
                        rows={2}
                        value={card.description}
                        onChange={(e) => {
                          const nextCards = draftHome.standarCards.map(
                            (c, i) =>
                              i === idx
                                ? { ...c, description: e.target.value }
                                : c
                          );
                          setDraftHome((p) => ({
                            ...p,
                            standarCards: nextCards,
                          }));
                        }}
                        className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 3D: Program & Kegiatan */}
          {homeSection === 'program' && (
            <MediaGalleryView
              type="program"
              title="Program & Kegiatan"
              subtitle="Kelola dokumentasi gambar Program & Kegiatan."
              items={mediaItems}
              isAdminManager={true}
              onAddItem={(item) => {
                onAddMediaItem(item);
                showSavedFeedback(
                  'Konten Program & Kegiatan berhasil disimpan.'
                );
              }}
              onUpdateImage={(id, url) => {
                onUpdateMediaImage(id, url);
                showSavedFeedback(
                  'Gambar Program & Kegiatan berhasil disimpan.'
                );
              }}
              onDeleteItem={(id) => {
                onDeleteMediaItem(id);
                showSavedFeedback('Konten Program & Kegiatan dihapus.');
              }}
              authorName={authorName}
            />
          )}

          {/* 3E: Berita & Informasi */}
          {homeSection === 'berita' && (
            <MediaGalleryView
              type="berita"
              title="Berita & Informasi"
              subtitle="Kelola publikasi Berita & Informasi."
              items={mediaItems}
              isAdminManager={true}
              onAddItem={(item) => {
                onAddMediaItem(item);
                showSavedFeedback(
                  'Berita & Informasi baru berhasil disimpan.'
                );
              }}
              onUpdateImage={(id, url) => {
                onUpdateMediaImage(id, url);
                showSavedFeedback(
                  'Gambar Berita & Informasi berhasil disimpan.'
                );
              }}
              onDeleteItem={(id) => {
                onDeleteMediaItem(id);
                showSavedFeedback('Konten Berita & Informasi dihapus.');
              }}
              authorName={authorName}
            />
          )}
          </div>
        </div>
      )}

      {/* SUB-MENU 4: SETTING TOP HEADER BAR */}
      {activeSubMenu === 'header' && (
        <div className="space-y-5">
          {/* Action & Save Bar */}
          <div className="glass-panel rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <h2 className="font-display text-lg font-bold text-kemenkes-950">
                Setting Top Header Bar &amp; Logo
              </h2>
              {isHeaderDirty && (
                <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-semibold">
                  Belum Disimpan
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setDraftHeader(DEFAULT_TOP_HEADER_SETTINGS)}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Standar</span>
              </button>
              {isHeaderDirty && (
                <button
                  type="button"
                  onClick={() => {
                    setDraftHeader(systemSettings.topHeaderSettings);
                    setDraftLogos(portalLogos);
                  }}
                  className="px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
                >
                  Batalkan
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  onUpdateTopHeaderSettings(draftHeader);
                  onReplacePortalLogos(draftLogos);
                  showSavedFeedback(
                    'Pengaturan Top Header Bar & Logo berhasil disimpan.'
                  );
                }}
                className="px-4 py-2 rounded-xl bg-kemenkes-700 hover:bg-kemenkes-800 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Simpan Top Header</span>
              </button>
            </div>
          </div>

          {/* Live Header Preview Bar */}
          <div className="glass-panel rounded-2xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="flex items-center gap-1.5 text-xs font-bold text-kemenkes-900">
                <Eye className="w-4 h-4 text-kemenkes-700" />
                <span>Live Preview Top Header Bar</span>
              </span>

              <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-slate-100 border border-slate-200">
                <button
                  type="button"
                  onClick={() => setPreviewHeaderRole('dinkes')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                    previewHeaderRole === 'dinkes'
                      ? 'bg-kemenkes-700 text-white'
                      : 'text-slate-700 hover:bg-white'
                  }`}
                >
                  Portal Dinkes
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewHeaderRole('puskesmas')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                    previewHeaderRole === 'puskesmas'
                      ? 'bg-kemenkes-700 text-white'
                      : 'text-slate-700 hover:bg-white'
                  }`}
                >
                  Portal Puskesmas
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewHeaderRole('rs')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                    previewHeaderRole === 'rs'
                      ? 'bg-kemenkes-700 text-white'
                      : 'text-slate-700 hover:bg-white'
                  }`}
                >
                  Portal Rumah Sakit
                </button>
              </div>
            </div>

            <div className="rounded-2xl overflow-hidden border border-slate-200 shadow-sm">
              <div
                style={{
                  minHeight: `${draftHeader.headerHeightPx}px`,
                  backgroundColor: draftHeader.bgColor,
                  borderBottom: headerContrast.borderBottom,
                }}
                className="px-5 py-2.5 flex items-center justify-between gap-4 transition-all"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div
                    style={{
                      width: `${draftHeader.logoSizePx}px`,
                      height: `${draftHeader.logoSizePx}px`,
                      backgroundColor: draftHeader.logoWhiteBg
                        ? '#ffffff'
                        : previewLogoUrl
                          ? 'transparent'
                          : headerContrast.logoBoxBg,
                    }}
                    className="rounded-xl border border-kemenkes-300/70 flex items-center justify-center overflow-hidden shrink-0"
                  >
                    {previewLogoUrl ? (
                      <img
                        src={previewLogoUrl}
                        alt="Preview Logo"
                        className="w-full h-full object-contain p-0.5"
                      />
                    ) : previewHeaderRole === 'dinkes' ? (
                      <ShieldCheck className="w-5 h-5 text-kemenkes-700" />
                    ) : (
                      <Hospital className="w-5 h-5 text-kemenkes-700" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div
                      style={{
                        fontSize: `${draftHeader.profileFontSizePx}px`,
                        lineHeight: 1.25,
                        color: headerContrast.textPrimary,
                      }}
                      className="font-display font-bold truncate"
                    >
                      {previewProfileTitle}
                    </div>
                    <div
                      style={{ color: headerContrast.textSecondary }}
                      className="text-xs truncate"
                    >
                      Program DBD · Ringkasan Program
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <div className="hidden sm:block text-right">
                    <div
                      style={{
                        color: headerContrast.textPrimary,
                        fontSize: `${draftHeader.accountFontSizePx}px`,
                        lineHeight: 1.3,
                      }}
                      className="font-semibold"
                    >
                      {authorName}
                    </div>
                    <div
                      style={{
                        color: headerContrast.textSecondary,
                        fontSize: `${Math.max(10, draftHeader.accountFontSizePx - 1)}px`,
                        lineHeight: 1.3,
                      }}
                    >
                      {previewHeaderRole === 'dinkes'
                        ? 'Dinas Kesehatan · Admin'
                        : previewHeaderRole === 'rs'
                          ? `Unit Rumah Sakit · ${activeRs?.kodeKemenkes || activeRs?.code || ''}`
                          : `Unit Puskesmas · ${activePkm?.kodeKemenkes || ''}`}
                    </div>
                  </div>
                  <span
                    style={{
                      backgroundColor: headerContrast.buttonBg,
                      border: headerContrast.buttonBorder,
                      color: headerContrast.buttonText,
                      fontSize: `${draftHeader.logoutFontSizePx}px`,
                    }}
                    className="px-3.5 py-2 rounded-xl font-semibold flex items-center gap-1.5"
                  >
                    <LogOut
                      style={{
                        width: `${Math.max(12, draftHeader.logoutFontSizePx + 1)}px`,
                        height: `${Math.max(12, draftHeader.logoutFontSizePx + 1)}px`,
                      }}
                    />
                    <span>Keluar</span>
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            {/* Left Column: 2 Separate Logo Upload Menus (Dinkes & Puskesmas) */}
            <div className="glass-panel rounded-2xl p-6 space-y-5">
              <h3 className="font-display text-base font-bold text-kemenkes-950">
                Upload Logo Instansi
              </h3>

              {/* Auto Background Removal & White Box Background Check */}
              <div className="p-4 rounded-2xl bg-kemenkes-50/80 border border-kemenkes-200 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-kemenkes-700 shrink-0" />
                    <span className="text-xs font-bold text-kemenkes-950">
                      Hapus Background Otomatis Saat Upload
                    </span>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={draftHeader.autoRemoveBgOnUpload}
                    onClick={() =>
                      setDraftHeader((p) => ({
                        ...p,
                        autoRemoveBgOnUpload: !p.autoRemoveBgOnUpload,
                      }))
                    }
                    className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ${
                      draftHeader.autoRemoveBgOnUpload
                        ? 'bg-kemenkes-600'
                        : 'bg-slate-300'
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                        draftHeader.autoRemoveBgOnUpload
                          ? 'translate-x-5'
                          : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {draftHeader.autoRemoveBgOnUpload && (
                  <div className="pt-2 border-t border-kemenkes-200/70">
                    <div className="flex items-center justify-between text-[11px] font-medium text-kemenkes-900 mb-1">
                      <span>Sensitivitas Hapus Background</span>
                      <span className="font-mono tabular-nums">
                        {draftHeader.bgRemovalTolerance}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={15}
                      max={80}
                      value={draftHeader.bgRemovalTolerance}
                      onChange={(e) =>
                        setDraftHeader((p) => ({
                          ...p,
                          bgRemovalTolerance: Number(e.target.value),
                        }))
                      }
                      className="w-full accent-kemenkes-700"
                    />
                  </div>
                )}

                <label className="pt-2.5 border-t border-kemenkes-200/70 flex items-center gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={draftHeader.logoWhiteBg}
                    onChange={(e) =>
                      setDraftHeader((p) => ({
                        ...p,
                        logoWhiteBg: e.target.checked,
                      }))
                    }
                    className="w-4 h-4 rounded border-kemenkes-400 accent-kemenkes-700 cursor-pointer shrink-0"
                  />
                  <span className="text-xs font-bold text-kemenkes-950">
                    Background Warna Putih Box Logo
                  </span>
                </label>
              </div>

              {/* 3 Distinct Menus: Logo Dinkes vs Logo Puskesmas vs Logo Rumah Sakit */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-1 rounded-xl bg-slate-100 border border-slate-200">
                <button
                  type="button"
                  onClick={() => {
                    setLogoMenuTab('dinkes');
                    setPreviewHeaderRole('dinkes');
                  }}
                  className={`py-2 px-2.5 rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-1.5 ${
                    logoMenuTab === 'dinkes'
                      ? 'bg-kemenkes-700 text-white shadow-xs'
                      : 'text-slate-700 hover:bg-white'
                  }`}
                >
                  <Building2 className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">Logo Halaman Dinkes</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLogoMenuTab('puskesmas');
                    setPreviewHeaderRole('puskesmas');
                  }}
                  className={`py-2 px-2.5 rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-1.5 ${
                    logoMenuTab === 'puskesmas'
                      ? 'bg-kemenkes-700 text-white shadow-xs'
                      : 'text-slate-700 hover:bg-white'
                  }`}
                >
                  <Hospital className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">Logo Halaman Puskesmas</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLogoMenuTab('rs');
                    setPreviewHeaderRole('rs');
                  }}
                  className={`py-2 px-2.5 rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-1.5 ${
                    logoMenuTab === 'rs'
                      ? 'bg-kemenkes-700 text-white shadow-xs'
                      : 'text-slate-700 hover:bg-white'
                  }`}
                >
                  <Stethoscope className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">Logo Halaman Rumah Sakit</span>
                </button>
              </div>

              {/* Menu A: Logo Halaman Dinkes */}
              {logoMenuTab === 'dinkes' && (
                <div className="p-4 rounded-2xl border border-slate-200 bg-white space-y-4">
                  <div className="flex items-center gap-4">
                    <div
                      style={
                        draftHeader.logoWhiteBg
                          ? { backgroundColor: '#ffffff' }
                          : {
                              backgroundImage:
                                'repeating-conic-gradient(#e2e8f0 0% 25%, #ffffff 0% 50%)',
                              backgroundSize: '14px 14px',
                            }
                      }
                      className="w-24 h-24 rounded-2xl border border-slate-300 flex items-center justify-center overflow-hidden shrink-0"
                    >
                      {dinkesLogo ? (
                        <img
                          src={dinkesLogo}
                          alt="Logo Halaman Dinkes"
                          className="w-full h-full object-contain p-1.5"
                        />
                      ) : (
                        <ImageIcon className="w-7 h-7 text-slate-400" />
                      )}
                    </div>

                    <div className="space-y-2.5 min-w-0">
                      <div className="text-sm font-bold text-kemenkes-950">
                        Logo Portal Dinkes Kab. Garut
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <input
                          ref={dinkesFileRef}
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) void handleUploadScopedLogo(f, 'dinkes');
                            if (dinkesFileRef.current)
                              dinkesFileRef.current.value = '';
                          }}
                        />
                        <button
                          type="button"
                          disabled={processingLogo}
                          onClick={() => dinkesFileRef.current?.click()}
                          className="px-3.5 py-2 rounded-xl bg-kemenkes-700 hover:bg-kemenkes-800 text-white text-xs font-semibold flex items-center gap-1.5 disabled:opacity-60"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>
                            {processingLogo
                              ? 'Memproses...'
                              : 'Upload Logo Dinkes'}
                          </span>
                        </button>
                        {dinkesLogo && (
                          <>
                            <button
                              type="button"
                              disabled={processingLogo}
                              onClick={() =>
                                void handleReprocessBgRemoval(
                                  'dinkes',
                                  dinkesLogo
                                )
                              }
                              className="px-3 py-2 rounded-xl border border-kemenkes-300 bg-kemenkes-50 hover:bg-kemenkes-100 text-kemenkes-900 text-xs font-semibold flex items-center gap-1.5"
                            >
                              <Eraser className="w-3.5 h-3.5" />
                              <span>Hapus Background</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveScopedLogo('dinkes')}
                              className="px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold"
                            >
                              Hapus
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Menu B: Logo Halaman Puskesmas (Massal & Per Unit) */}
              {logoMenuTab === 'puskesmas' && (
                <div className="p-4 rounded-2xl border border-slate-200 bg-white space-y-4">
                  <div className="space-y-2.5">
                    <label className="flex items-center gap-2 text-xs font-bold text-kemenkes-950 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={applyAllPuskesmas}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setApplyAllPuskesmas(checked);
                          if (checked && activePkmLogo) {
                            setDraftLogos((prev) => ({
                              ...clearPuskesmasIndividualKeys(prev),
                              'puskesmas-default': activePkmLogo,
                            }));
                          }
                        }}
                        className="w-4 h-4 rounded border-slate-300 accent-kemenkes-700"
                      />
                      <span>
                        Terapkan ke Semua Puskesmas ({pkmOnlyList.length}{' '}
                        Unit)
                      </span>
                    </label>

                    {!applyAllPuskesmas && (
                      <select
                        value={activePkm?.id || ''}
                        onChange={(e) => setSelectedPkmId(e.target.value)}
                        className="w-full px-3.5 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                      >
                        {pkmOnlyList.map((p) => (
                          <option key={p.id} value={p.id}>
                            [{p.kodeKemenkes || p.code}] {p.name}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>

                  <div className="flex items-center gap-4 pt-2 border-t border-slate-100">
                    <div
                      style={
                        draftHeader.logoWhiteBg
                          ? { backgroundColor: '#ffffff' }
                          : {
                              backgroundImage:
                                'repeating-conic-gradient(#e2e8f0 0% 25%, #ffffff 0% 50%)',
                              backgroundSize: '14px 14px',
                            }
                      }
                      className="w-24 h-24 rounded-2xl border border-slate-300 flex items-center justify-center overflow-hidden shrink-0"
                    >
                      {activePkmLogo ? (
                        <img
                          src={activePkmLogo}
                          alt="Logo Halaman Puskesmas"
                          className="w-full h-full object-contain p-1.5"
                        />
                      ) : (
                        <ImageIcon className="w-7 h-7 text-slate-400" />
                      )}
                    </div>

                    <div className="space-y-2.5 min-w-0">
                      <div className="text-sm font-bold text-kemenkes-950 truncate">
                        {applyAllPuskesmas
                          ? `Semua Puskesmas Kab. Garut (${pkmOnlyList.length})`
                          : activePkm?.name || 'Puskesmas'}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <input
                          ref={puskesmasFileRef}
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) void handleUploadScopedLogo(f, 'puskesmas');
                            if (puskesmasFileRef.current)
                              puskesmasFileRef.current.value = '';
                          }}
                        />
                        <button
                          type="button"
                          disabled={processingLogo}
                          onClick={() => puskesmasFileRef.current?.click()}
                          className="px-3.5 py-2 rounded-xl bg-kemenkes-700 hover:bg-kemenkes-800 text-white text-xs font-semibold flex items-center gap-1.5 disabled:opacity-60"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>
                            {processingLogo
                              ? 'Memproses...'
                              : 'Upload Logo Puskesmas'}
                          </span>
                        </button>
                        {activePkmLogo && (
                          <>
                            <button
                              type="button"
                              disabled={processingLogo}
                              onClick={() =>
                                void handleReprocessBgRemoval(
                                  'puskesmas',
                                  activePkmLogo
                                )
                              }
                              className="px-3 py-2 rounded-xl border border-kemenkes-300 bg-kemenkes-50 hover:bg-kemenkes-100 text-kemenkes-900 text-xs font-semibold flex items-center gap-1.5"
                            >
                              <Eraser className="w-3.5 h-3.5" />
                              <span>Hapus Background</span>
                            </button>
                            {!applyAllPuskesmas && (
                              <button
                                type="button"
                                onClick={handleApplyCurrentPkmLogoToAll}
                                className="px-3 py-2 rounded-xl border border-kemenkes-300 bg-white hover:bg-kemenkes-50 text-kemenkes-900 text-xs font-semibold"
                              >
                                Terapkan ke Semua
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleRemoveScopedLogo('puskesmas')}
                              className="px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold"
                            >
                              Hapus
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Menu C: Logo Halaman Rumah Sakit (Massal & Per RS) */}
              {logoMenuTab === 'rs' && (
                <div className="p-4 rounded-2xl border border-slate-200 bg-white space-y-4">
                  <div className="space-y-2.5">
                    <label className="flex items-center gap-2 text-xs font-bold text-kemenkes-950 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={applyAllRs}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setApplyAllRs(checked);
                          if (checked && activeRsLogo) {
                            setDraftLogos((prev) => ({
                              ...clearRsIndividualKeys(prev),
                              'rs-default': activeRsLogo,
                            }));
                          }
                        }}
                        className="w-4 h-4 rounded border-slate-300 accent-kemenkes-700"
                      />
                      <span>
                        Terapkan ke Semua Rumah Sakit ({rsOnlyList.length}{' '}
                        Unit)
                      </span>
                    </label>

                    {!applyAllRs && (
                      <select
                        value={activeRs?.id || ''}
                        onChange={(e) => setSelectedRsId(e.target.value)}
                        className="w-full px-3.5 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                      >
                        {rsOnlyList.map((r) => (
                          <option key={r.id} value={r.id}>
                            [{r.kodeKemenkes || r.code}] {r.name}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>

                  <div className="flex items-center gap-4 pt-2 border-t border-slate-100">
                    <div
                      style={
                        draftHeader.logoWhiteBg
                          ? { backgroundColor: '#ffffff' }
                          : {
                              backgroundImage:
                                'repeating-conic-gradient(#e2e8f0 0% 25%, #ffffff 0% 50%)',
                              backgroundSize: '14px 14px',
                            }
                      }
                      className="w-24 h-24 rounded-2xl border border-slate-300 flex items-center justify-center overflow-hidden shrink-0"
                    >
                      {activeRsLogo ? (
                        <img
                          src={activeRsLogo}
                          alt="Logo Halaman Rumah Sakit"
                          className="w-full h-full object-contain p-1.5"
                        />
                      ) : (
                        <ImageIcon className="w-7 h-7 text-slate-400" />
                      )}
                    </div>

                    <div className="space-y-2.5 min-w-0">
                      <div className="text-sm font-bold text-kemenkes-950 truncate">
                        {applyAllRs
                          ? `Semua Rumah Sakit Kab. Garut (${rsOnlyList.length})`
                          : activeRs?.name || 'Rumah Sakit'}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <input
                          ref={rsFileRef}
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) void handleUploadScopedLogo(f, 'rs');
                            if (rsFileRef.current) rsFileRef.current.value = '';
                          }}
                        />
                        <button
                          type="button"
                          disabled={processingLogo}
                          onClick={() => rsFileRef.current?.click()}
                          className="px-3.5 py-2 rounded-xl bg-kemenkes-700 hover:bg-kemenkes-800 text-white text-xs font-semibold flex items-center gap-1.5 disabled:opacity-60"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>
                            {processingLogo
                              ? 'Memproses...'
                              : 'Upload Logo Rumah Sakit'}
                          </span>
                        </button>
                        {activeRsLogo && (
                          <>
                            <button
                              type="button"
                              disabled={processingLogo}
                              onClick={() =>
                                void handleReprocessBgRemoval('rs', activeRsLogo)
                              }
                              className="px-3 py-2 rounded-xl border border-kemenkes-300 bg-kemenkes-50 hover:bg-kemenkes-100 text-kemenkes-900 text-xs font-semibold flex items-center gap-1.5"
                            >
                              <Eraser className="w-3.5 h-3.5" />
                              <span>Hapus Background</span>
                            </button>
                            {!applyAllRs && (
                              <button
                                type="button"
                                onClick={handleApplyCurrentRsLogoToAll}
                                className="px-3 py-2 rounded-xl border border-kemenkes-300 bg-white hover:bg-kemenkes-50 text-kemenkes-900 text-xs font-semibold"
                              >
                                Terapkan ke Semua
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleRemoveScopedLogo('rs')}
                              className="px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold"
                            >
                              Hapus
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Right Column: Sizes (px) + Background Theme + Auto Text Contrast */}
            <div className="glass-panel rounded-2xl p-6 space-y-5">
              <h3 className="font-display text-base font-bold text-kemenkes-950">
                Ukuran &amp; Warna Background Top Header
              </h3>

              <div className="space-y-3.5">
                <div>
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-1">
                    <span>Ukuran Logo (px)</span>
                    <span className="font-mono tabular-nums text-kemenkes-800">
                      {draftHeader.logoSizePx} px
                    </span>
                  </div>
                  <input
                    type="range"
                    min={32}
                    max={76}
                    value={draftHeader.logoSizePx}
                    onChange={(e) =>
                      setDraftHeader((p) => ({
                        ...p,
                        logoSizePx: Number(e.target.value),
                      }))
                    }
                    className="w-full accent-kemenkes-700"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-1">
                    <span>Ukuran Teks Profil (px)</span>
                    <span className="font-mono tabular-nums text-kemenkes-800">
                      {draftHeader.profileFontSizePx} px
                    </span>
                  </div>
                  <input
                    type="range"
                    min={13}
                    max={28}
                    value={draftHeader.profileFontSizePx}
                    onChange={(e) =>
                      setDraftHeader((p) => ({
                        ...p,
                        profileFontSizePx: Number(e.target.value),
                      }))
                    }
                    className="w-full accent-kemenkes-700"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-1">
                    <span>Tinggi Top Header Bar (px)</span>
                    <span className="font-mono tabular-nums text-kemenkes-800">
                      {draftHeader.headerHeightPx} px
                    </span>
                  </div>
                  <input
                    type="range"
                    min={56}
                    max={112}
                    value={draftHeader.headerHeightPx}
                    onChange={(e) =>
                      setDraftHeader((p) => ({
                        ...p,
                        headerHeightPx: Number(e.target.value),
                      }))
                    }
                    className="w-full accent-kemenkes-700"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-1">
                    <span>Ukuran Teks Informasi Akun Login (px)</span>
                    <span className="font-mono tabular-nums text-kemenkes-800">
                      {draftHeader.accountFontSizePx} px
                    </span>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={20}
                    value={draftHeader.accountFontSizePx}
                    onChange={(e) =>
                      setDraftHeader((p) => ({
                        ...p,
                        accountFontSizePx: Number(e.target.value),
                      }))
                    }
                    className="w-full accent-kemenkes-700"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-1">
                    <span>Ukuran Teks &amp; Tombol Keluar (px)</span>
                    <span className="font-mono tabular-nums text-kemenkes-800">
                      {draftHeader.logoutFontSizePx} px
                    </span>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={20}
                    value={draftHeader.logoutFontSizePx}
                    onChange={(e) =>
                      setDraftHeader((p) => ({
                        ...p,
                        logoutFontSizePx: Number(e.target.value),
                      }))
                    }
                    className="w-full accent-kemenkes-700"
                  />
                </div>
              </div>

              {/* Background Color Quick Choices + Auto Text Color */}
              <div className="pt-4 border-t border-slate-200 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-kemenkes-950">
                    Pilihan Cepat Background Top Header
                  </span>
                  <span className="text-[11px] font-medium text-kemenkes-800">
                    Teks Otomatis:{' '}
                    <strong>
                      {headerContrast.isDarkBg ? 'Putih' : 'Gelap'}
                    </strong>
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {HEADER_BG_PRESETS.map((preset) => {
                    const selected =
                      draftHeader.bgColor.toLowerCase() ===
                      preset.color.toLowerCase();
                    const previewContrast = getHeaderContrastTheme(
                      preset.color
                    );
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() =>
                          setDraftHeader((p) => ({
                            ...p,
                            bgPresetId: preset.id,
                            bgColor: preset.color,
                          }))
                        }
                        style={{
                          backgroundColor: preset.color,
                          color: previewContrast.textPrimary,
                        }}
                        className={`px-3 py-2 rounded-xl border text-left text-xs font-semibold transition-all flex items-center justify-between gap-1.5 ${
                          selected
                            ? 'ring-2 ring-kemenkes-600 border-kemenkes-600 shadow-xs'
                            : 'border-slate-300/80 hover:border-kemenkes-500'
                        }`}
                      >
                        <span className="truncate">{preset.label}</span>
                        {selected && <Check className="w-3.5 h-3.5 shrink-0" />}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between gap-3 pt-1">
                  <label className="text-xs font-medium text-slate-600">
                    Warna Kustom:
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={draftHeader.bgColor}
                      onChange={(e) =>
                        setDraftHeader((p) => ({
                          ...p,
                          bgPresetId: 'custom',
                          bgColor: e.target.value,
                        }))
                      }
                      aria-label="Pilih warna background Top Header"
                      className="w-9 h-8 rounded-lg border border-slate-300 cursor-pointer bg-white p-0.5"
                    />
                    <span className="font-mono text-xs text-slate-700 uppercase">
                      {draftHeader.bgColor}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUB-MENU 5: SETTING FORM MODAL LOGIN */}
      {activeSubMenu === 'login_form' && (
        <div className="space-y-5">
          {/* Action & Save Bar */}
          <div className="glass-panel rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <h2 className="font-display text-lg font-bold text-kemenkes-950">
                Setting Form Modal Login
              </h2>
              {isLoginDirty && (
                <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-semibold">
                  Belum Disimpan
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setDraftLogin(DEFAULT_LOGIN_FORM_SETTINGS)}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Standar</span>
              </button>
              {isLoginDirty && (
                <button
                  type="button"
                  onClick={() => setDraftLogin(systemSettings.loginFormSettings)}
                  className="px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
                >
                  Batalkan
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  if (
                    JSON.stringify(draftLogin) ===
                    JSON.stringify(DEFAULT_LOGIN_FORM_SETTINGS)
                  ) {
                    onResetLoginFormSettings();
                  } else {
                    onUpdateLoginFormSettings(draftLogin);
                  }
                  showSavedFeedback(
                    'Pengaturan teks Form Modal Login berhasil disimpan.'
                  );
                }}
                className="px-4 py-2 rounded-xl bg-kemenkes-700 hover:bg-kemenkes-800 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Simpan Form Login</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            {/* Live Preview Form Modal Login */}
            <div className="xl:col-span-5 glass-panel rounded-2xl p-5 space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-bold text-kemenkes-900">
                <Eye className="w-4 h-4 text-kemenkes-700" />
                <span>Live Preview Form Modal Login</span>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm">
                <div className="bg-gradient-to-r from-kemenkes-900 via-kemenkes-800 to-kemenkes-700 px-5 py-4 text-white flex items-center gap-2.5">
                  <ShieldCheck className="w-5 h-5 text-kemenkes-200 shrink-0" />
                  <div className="min-w-0">
                    <div className="font-display text-sm font-bold text-white truncate">
                      {draftLogin.modalTitle || '-'}
                    </div>
                    {draftLogin.modalSubtitle?.trim() && (
                      <div className="text-[11px] text-kemenkes-100 truncate">
                        {draftLogin.modalSubtitle}
                      </div>
                    )}
                  </div>
                </div>

                <div className="p-5 space-y-3.5">
                  <div>
                    <div className="text-xs font-semibold text-slate-800 mb-1">
                      {draftLogin.usernameLabel}
                    </div>
                    <div className="px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-xl text-slate-500">
                      {draftLogin.usernamePlaceholder}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-xs font-semibold text-slate-700">
                        {draftLogin.passwordLabel}
                      </span>
                      <span className="text-xs font-semibold text-kemenkes-700">
                        {draftLogin.forgotPasswordLinkLabel}
                      </span>
                    </div>
                    <div className="px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-xl text-slate-500">
                      {draftLogin.passwordPlaceholder}
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-kemenkes-50/90 border border-kemenkes-200 space-y-2">
                    <div className="text-[11px] font-semibold text-kemenkes-900">
                      {draftLogin.portalChoiceLabel}
                    </div>
                    <div className="grid grid-cols-3 gap-1.5 p-1 bg-white rounded-lg border border-kemenkes-200">
                      <div className="py-1.5 px-1.5 text-[10px] font-semibold rounded-md bg-kemenkes-700 text-white flex items-center justify-center gap-1">
                        <Building2 className="w-3 h-3 shrink-0" />
                        <span className="truncate">
                          {draftLogin.portalDinkesLabel}
                        </span>
                      </div>
                      <div className="py-1.5 px-1.5 text-[10px] font-semibold rounded-md text-slate-700 flex items-center justify-center gap-1">
                        <Stethoscope className="w-3 h-3 shrink-0" />
                        <span className="truncate">
                          {draftLogin.portalPuskesmasLabel}
                        </span>
                      </div>
                      <div className="py-1.5 px-1.5 text-[10px] font-semibold rounded-md text-slate-700 flex items-center justify-center gap-1">
                        <Hospital className="w-3 h-3 shrink-0" />
                        <span className="truncate">
                          {draftLogin.portalRsLabel}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="w-full py-2.5 px-4 bg-kemenkes-700 text-white text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5">
                    <Lock className="w-3.5 h-3.5" />
                    <span>{draftLogin.submitButtonLabel}</span>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm">
                <div className="bg-slate-800 px-5 py-3 text-white text-xs font-bold flex items-center gap-2">
                  <Mail className="w-4 h-4 text-kemenkes-300 shrink-0" />
                  <span className="truncate">
                    {draftLogin.forgotPasswordTitle}
                  </span>
                </div>
                <div className="p-4 space-y-2.5">
                  <div className="text-xs font-semibold text-slate-800">
                    {draftLogin.forgotPasswordEmailLabel}
                  </div>
                  <div className="px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-xl text-slate-500">
                    {draftLogin.forgotPasswordEmailPlaceholder}
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <div className="py-2 px-3 bg-kemenkes-700 text-white text-[11px] font-semibold rounded-lg text-center truncate">
                      {draftLogin.forgotPasswordSubmitLabel}
                    </div>
                    <div className="py-2 px-3 border border-slate-300 text-slate-700 text-[11px] font-semibold rounded-lg text-center truncate">
                      {draftLogin.backToLoginLabel}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Editable Fields */}
            <div className="xl:col-span-7 space-y-5">
              {/* Header & Input Login */}
              <div className="glass-panel rounded-2xl p-6 space-y-4">
                <h3 className="font-display text-sm font-bold text-kemenkes-950">
                  Teks Header &amp; Input Form Login
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Judul Modal Login
                    </label>
                    <input
                      type="text"
                      value={draftLogin.modalTitle}
                      onChange={(e) =>
                        setDraftLogin((p) => ({
                          ...p,
                          modalTitle: e.target.value,
                        }))
                      }
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Subjudul Modal Login
                    </label>
                    <input
                      type="text"
                      value={draftLogin.modalSubtitle}
                      onChange={(e) =>
                        setDraftLogin((p) => ({
                          ...p,
                          modalSubtitle: e.target.value,
                        }))
                      }
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Label Username / Email
                    </label>
                    <input
                      type="text"
                      value={draftLogin.usernameLabel}
                      onChange={(e) =>
                        setDraftLogin((p) => ({
                          ...p,
                          usernameLabel: e.target.value,
                        }))
                      }
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Placeholder Username / Email
                    </label>
                    <input
                      type="text"
                      value={draftLogin.usernamePlaceholder}
                      onChange={(e) =>
                        setDraftLogin((p) => ({
                          ...p,
                          usernamePlaceholder: e.target.value,
                        }))
                      }
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Label Kata Sandi
                    </label>
                    <input
                      type="text"
                      value={draftLogin.passwordLabel}
                      onChange={(e) =>
                        setDraftLogin((p) => ({
                          ...p,
                          passwordLabel: e.target.value,
                        }))
                      }
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Placeholder Kata Sandi
                    </label>
                    <input
                      type="text"
                      value={draftLogin.passwordPlaceholder}
                      onChange={(e) =>
                        setDraftLogin((p) => ({
                          ...p,
                          passwordPlaceholder: e.target.value,
                        }))
                      }
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Teks Tombol Masuk Sistem
                    </label>
                    <input
                      type="text"
                      value={draftLogin.submitButtonLabel}
                      onChange={(e) =>
                        setDraftLogin((p) => ({
                          ...p,
                          submitButtonLabel: e.target.value,
                        }))
                      }
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                    />
                  </div>
                </div>
              </div>

              {/* Pilihan Portal */}
              <div className="glass-panel rounded-2xl p-6 space-y-4">
                <h3 className="font-display text-sm font-bold text-kemenkes-950">
                  Teks Pilihan Halaman Admin
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="md:col-span-3">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Label Pilihan Halaman Admin
                    </label>
                    <input
                      type="text"
                      value={draftLogin.portalChoiceLabel}
                      onChange={(e) =>
                        setDraftLogin((p) => ({
                          ...p,
                          portalChoiceLabel: e.target.value,
                        }))
                      }
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Label Portal Dinkes
                    </label>
                    <input
                      type="text"
                      value={draftLogin.portalDinkesLabel}
                      onChange={(e) =>
                        setDraftLogin((p) => ({
                          ...p,
                          portalDinkesLabel: e.target.value,
                        }))
                      }
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Label Portal Puskesmas
                    </label>
                    <input
                      type="text"
                      value={draftLogin.portalPuskesmasLabel}
                      onChange={(e) =>
                        setDraftLogin((p) => ({
                          ...p,
                          portalPuskesmasLabel: e.target.value,
                        }))
                      }
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Label Portal Rumah Sakit
                    </label>
                    <input
                      type="text"
                      value={draftLogin.portalRsLabel}
                      onChange={(e) =>
                        setDraftLogin((p) => ({
                          ...p,
                          portalRsLabel: e.target.value,
                        }))
                      }
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                    />
                  </div>
                </div>
              </div>

              {/* Teks Lupa Password */}
              <div className="glass-panel rounded-2xl p-6 space-y-4">
                <h3 className="font-display text-sm font-bold text-kemenkes-950">
                  Teks Menu Lupa Password
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Teks Link Lupa Password
                    </label>
                    <input
                      type="text"
                      value={draftLogin.forgotPasswordLinkLabel}
                      onChange={(e) =>
                        setDraftLogin((p) => ({
                          ...p,
                          forgotPasswordLinkLabel: e.target.value,
                        }))
                      }
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Judul Form Lupa Password
                    </label>
                    <input
                      type="text"
                      value={draftLogin.forgotPasswordTitle}
                      onChange={(e) =>
                        setDraftLogin((p) => ({
                          ...p,
                          forgotPasswordTitle: e.target.value,
                        }))
                      }
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Label Input Email Reset
                    </label>
                    <input
                      type="text"
                      value={draftLogin.forgotPasswordEmailLabel}
                      onChange={(e) =>
                        setDraftLogin((p) => ({
                          ...p,
                          forgotPasswordEmailLabel: e.target.value,
                        }))
                      }
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Placeholder Email Reset
                    </label>
                    <input
                      type="text"
                      value={draftLogin.forgotPasswordEmailPlaceholder}
                      onChange={(e) =>
                        setDraftLogin((p) => ({
                          ...p,
                          forgotPasswordEmailPlaceholder: e.target.value,
                        }))
                      }
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Teks Tombol Kirim Link Reset
                    </label>
                    <input
                      type="text"
                      value={draftLogin.forgotPasswordSubmitLabel}
                      onChange={(e) =>
                        setDraftLogin((p) => ({
                          ...p,
                          forgotPasswordSubmitLabel: e.target.value,
                        }))
                      }
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Teks Tombol Kembali ke Login
                    </label>
                    <input
                      type="text"
                      value={draftLogin.backToLoginLabel}
                      onChange={(e) =>
                        setDraftLogin((p) => ({
                          ...p,
                          backToLoginLabel: e.target.value,
                        }))
                      }
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUB-MENU 6: SETTING HALAMAN DINKES */}
      {activeSubMenu === 'dinkes_page' && (
        <DinkesPageSettingsPanel
          draft={draftDinkesPage}
          saved={systemSettings.dinkesPageSettings}
          onChangeDraft={setDraftDinkesPage}
          onResetToDefault={() => {
            onResetDinkesPageSettings();
            showSavedFeedback('Pengaturan Halaman Dinkes dikembalikan ke standar.');
          }}
          onCancel={() => setDraftDinkesPage(systemSettings.dinkesPageSettings)}
          onSave={() => {
            if (
              JSON.stringify(draftDinkesPage) ===
              JSON.stringify(DEFAULT_DINKES_PAGE_SETTINGS)
            ) {
              onResetDinkesPageSettings();
            } else {
              onUpdateDinkesPageSettings(draftDinkesPage);
            }
            showSavedFeedback('Pengaturan teks Halaman Dinkes berhasil disimpan.');
          }}
        />
      )}

      {/* SUB-MENU 7: SETTING HALAMAN PUSKESMAS */}
      {activeSubMenu === 'puskesmas_page' && (
        <PuskesmasPageSettingsPanel
          draft={draftPuskesmasPage}
          saved={systemSettings.puskesmasPageSettings}
          onChangeDraft={setDraftPuskesmasPage}
          onResetToDefault={() => {
            onResetPuskesmasPageSettings();
            showSavedFeedback(
              'Pengaturan Halaman Puskesmas dikembalikan ke standar.'
            );
          }}
          onCancel={() =>
            setDraftPuskesmasPage(systemSettings.puskesmasPageSettings)
          }
          onSave={() => {
            if (
              JSON.stringify(draftPuskesmasPage) ===
              JSON.stringify(DEFAULT_PUSKESMAS_PAGE_SETTINGS)
            ) {
              onResetPuskesmasPageSettings();
            } else {
              onUpdatePuskesmasPageSettings(draftPuskesmasPage);
            }
            showSavedFeedback(
              'Pengaturan teks Halaman Puskesmas berhasil disimpan.'
            );
          }}
        />
      )}

      {/* SUB-MENU 8: SETTING HALAMAN RS */}
      {activeSubMenu === 'rs_page' && (
        <RsPageSettingsPanel
          draft={draftRsPage}
          saved={systemSettings.rsPageSettings}
          onChangeDraft={setDraftRsPage}
          onResetToDefault={() => {
            onResetRsPageSettings();
            showSavedFeedback('Pengaturan Halaman RS dikembalikan ke standar.');
          }}
          onCancel={() => setDraftRsPage(systemSettings.rsPageSettings)}
          onSave={() => {
            if (
              JSON.stringify(draftRsPage) ===
              JSON.stringify(DEFAULT_RS_PAGE_SETTINGS)
            ) {
              onResetRsPageSettings();
            } else {
              onUpdateRsPageSettings(draftRsPage);
            }
            showSavedFeedback('Pengaturan teks Halaman RS berhasil disimpan.');
          }}
        />
      )}
    </div>
  );
}
