import { useRef, useState } from 'react';
import {
  Building2,
  Camera,
  Cloud,
  CloudOff,
  Hospital,
  LogOut,
  Menu,
  ShieldCheck,
} from 'lucide-react';
import {
  ActiveTab,
  DinkesPageSettings,
  Puskesmas,
  PuskesmasPageSettings,
  RsPageSettings,
  TopHeaderSettings,
  UserAccount,
} from '../types/dbd';
import { processLogoUpload } from '../utils/logoProcessor';
import {
  DEFAULT_DINKES_PAGE_SETTINGS,
  DEFAULT_PUSKESMAS_PAGE_SETTINGS,
  DEFAULT_RS_PAGE_SETTINGS,
  getHeaderContrastTheme,
} from '../utils/themeRegistry';

interface TopHeaderBarProps {
  currentUser: UserAccount;
  activePuskesmas: Puskesmas | null;
  activeTitle: string;
  navigatingTab: ActiveTab | null;
  logoUrl?: string;
  headerSettings: TopHeaderSettings;
  dinkesSettings?: DinkesPageSettings;
  puskesmasSettings?: PuskesmasPageSettings;
  rsSettings?: RsPageSettings;
  firebaseConnected?: boolean;
  cloudSynced?: boolean;
  onUploadLogo: (dataUrl: string) => void;
  onOpenMobileMenu: () => void;
  onLogout: () => void;
}

export function TopHeaderBar({
  currentUser,
  activePuskesmas,
  activeTitle,
  navigatingTab,
  logoUrl,
  headerSettings,
  dinkesSettings = DEFAULT_DINKES_PAGE_SETTINGS,
  puskesmasSettings = DEFAULT_PUSKESMAS_PAGE_SETTINGS,
  rsSettings = DEFAULT_RS_PAGE_SETTINGS,
  firebaseConnected = false,
  cloudSynced = false,
  onUploadLogo,
  onOpenMobileMenu,
  onLogout,
}: TopHeaderBarProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [logoError, setLogoError] = useState(false);

  const isDinkes = currentUser.role === 'dinkes';
  const isRs = currentUser.role === 'rumah_sakit';
  const unitSettings = isRs ? rsSettings : puskesmasSettings;
  const defaultUnitTitle = (
    activePuskesmas?.name ||
    currentUser.unitName.replace(/\s*\(Mode Admin\)\s*$/i, '')
  ).toUpperCase();
  const profileTitle = isDinkes
    ? dinkesSettings.headerProfileTitle || 'DINKES KAB. GARUT'
    : unitSettings.headerProfileTitleOverride.trim() || defaultUnitTitle;

  const kodeKemenkes = activePuskesmas?.kodeKemenkes || activePuskesmas?.code;
  const profileMeta = isDinkes
    ? `${dinkesSettings.headerSubtitlePrefix ? `${dinkesSettings.headerSubtitlePrefix} · ` : ''}${activeTitle}`
    : `${kodeKemenkes ? `${unitSettings.headerSubtitlePrefix}${kodeKemenkes} · ` : ''}${activeTitle}`;

  const contrast = getHeaderContrastTheme(headerSettings.bgColor);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    try {
      const processed = await processLogoUpload(file, {
        removeBg: headerSettings.autoRemoveBgOnUpload,
        tolerance: headerSettings.bgRemovalTolerance,
      });
      setLogoError(false);
      onUploadLogo(processed);
    } catch {
      // ignore read failure
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <header
      style={{
        minHeight: `${headerSettings.headerHeightPx}px`,
        backgroundColor: headerSettings.bgColor,
        borderBottom: contrast.borderBottom,
      }}
      className="px-4 sm:px-6 py-2.5 flex items-center justify-between gap-4 lg:sticky lg:top-0 z-30 relative transition-colors duration-200"
    >
      {navigatingTab && (
        <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-kemenkes-100 overflow-hidden">
          <div className="h-full w-1/3 bg-kemenkes-600 ajax-progress-bar" />
        </div>
      )}

      {/* Left Zone: Mobile Menu + Uploadable Logo Box + Teks Profil */}
      <div className="flex items-center gap-3 sm:gap-3.5 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Buka menu navigasi"
          style={{ color: contrast.mobileIconColor }}
          className="lg:hidden p-2 -ml-1 hover:bg-black/10 rounded-xl shrink-0"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Box Logo Uploadable (sized dynamically from Settings System) */}
        <div className="flex items-center gap-1.5 shrink-0">
          <label
            style={{
              width: `${headerSettings.logoSizePx}px`,
              height: `${headerSettings.logoSizePx}px`,
              backgroundColor: headerSettings.logoWhiteBg
                ? '#ffffff'
                : logoUrl && !logoError
                  ? 'transparent'
                  : contrast.logoBoxBg,
            }}
            title={
              logoUrl
                ? 'Klik untuk mengganti logo instansi'
                : 'Klik untuk upload logo instansi'
            }
            className="relative rounded-xl border border-kemenkes-300/70 hover:border-kemenkes-500 transition-all cursor-pointer overflow-hidden flex items-center justify-center group shadow-xs shrink-0"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
              aria-label="Upload logo instansi"
            />

            {logoUrl && !logoError ? (
              <img
                src={logoUrl}
                alt={`Logo ${profileTitle}`}
                referrerPolicy="no-referrer"
                onError={() => setLogoError(true)}
                className="w-full h-full object-contain p-0.5"
              />
            ) : (
              <div className="flex flex-col items-center justify-center text-kemenkes-700">
                {isDinkes ? (
                  <ShieldCheck className="w-5 h-5" />
                ) : isRs ? (
                  <Building2 className="w-5 h-5" />
                ) : (
                  <Hospital className="w-5 h-5" />
                )}
              </div>
            )}

            <span
              className="absolute inset-0 bg-kemenkes-950/65 text-white opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-0.5 text-[9px] font-semibold"
              aria-hidden="true"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Logo</span>
            </span>
          </label>
        </div>

        {/* Teks Profil tepat di samping kanan logo */}
        <div className="min-w-0">
          <div
            style={{
              fontSize: `${headerSettings.profileFontSizePx}px`,
              lineHeight: 1.25,
              color: contrast.textPrimary,
            }}
            className="font-display font-bold tracking-tight truncate transition-colors"
          >
            {profileTitle}
          </div>
          <div
            style={{ color: contrast.textSecondary }}
            className="text-xs truncate transition-colors"
          >
            {profileMeta}
          </div>
        </div>
      </div>

      {/* Right Zone: Status Cloud, Informasi Akun Login & Tombol Keluar */}
      <div className="flex items-center gap-3 sm:gap-4 shrink-0">
        <span
          title={
            firebaseConnected
              ? 'Terhubung ke Firebase Auth & Cloud Firestore'
              : 'Mode offline / lokal'
          }
          className={`hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${
            firebaseConnected
              ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-700'
              : 'bg-amber-500/15 border-amber-400/40 text-amber-800'
          }`}
        >
          {firebaseConnected ? (
            <Cloud className="w-3.5 h-3.5" />
          ) : (
            <CloudOff className="w-3.5 h-3.5" />
          )}
          <span>{firebaseConnected ? (cloudSynced ? 'Cloud Sync' : 'Cloud Aktif') : 'Lokal'}</span>
        </span>

        <div className="hidden sm:block text-right min-w-0 max-w-[260px] lg:max-w-[320px]">
          <div
            style={{
              color: contrast.textPrimary,
              fontSize: `${headerSettings.accountFontSizePx}px`,
              lineHeight: 1.3,
            }}
            className="font-semibold truncate transition-all"
          >
            {currentUser.name}
          </div>
          <div
            style={{
              color: contrast.textSecondary,
              fontSize: `${Math.max(10, headerSettings.accountFontSizePx - 1)}px`,
              lineHeight: 1.3,
            }}
            className="truncate transition-all"
          >
            {isDinkes
              ? dinkesSettings.headerRoleLabel
              : unitSettings.headerRoleLabel}
            {currentUser.username ? ` · ${currentUser.username}` : ''}
          </div>
        </div>

        <button
          type="button"
          onClick={onLogout}
          style={{
            backgroundColor: contrast.buttonBg,
            border: contrast.buttonBorder,
            color: contrast.buttonText,
            fontSize: `${headerSettings.logoutFontSizePx}px`,
          }}
          className="px-3.5 py-2 rounded-xl font-semibold transition-all hover:opacity-90 flex items-center gap-2 whitespace-nowrap shrink-0 shadow-xs"
        >
          <LogOut
            style={{
              width: `${Math.max(12, headerSettings.logoutFontSizePx + 1)}px`,
              height: `${Math.max(12, headerSettings.logoutFontSizePx + 1)}px`,
            }}
          />
          <span>
            {isDinkes
              ? dinkesSettings.logoutButtonLabel
              : unitSettings.logoutButtonLabel}
          </span>
        </button>
      </div>
    </header>
  );
}
