import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Activity,
  BarChart3,
  BookOpen,
  Calendar,
  Image as ImageIcon,
  LogIn,
  Newspaper,
  Shield,
  ShieldCheck,
} from 'lucide-react';
import {
  getInitialPublicSectionFromUrl,
  navigatePublicSectionAjax,
} from '../services/ajaxNavigator';
import {
  DbdCase,
  HomeLandingSettings,
  KabupatenKota,
  Kecamatan,
  Kelurahan,
  LoginFormSettings,
  MediaContentItem,
  PublicSection,
  Puskesmas,
  UserRole,
} from '../types/dbd';
import {
  DEFAULT_BRAND_LOGO_STYLE,
  DEFAULT_HOME_SETTINGS,
  DEFAULT_LOGIN_FORM_SETTINGS,
  DEFAULT_PARTNER_LOGO_STYLE,
} from '../utils/themeRegistry';
import { LoginModal } from './LoginModal';
import { MediaGalleryView } from './MediaGalleryView';
import { PublicDashboard3D } from './PublicDashboard3D';

interface PublicPortalViewProps {
  cases: DbdCase[];
  kabupatenKotaList: KabupatenKota[];
  kecamatanList: Kecamatan[];
  puskesmasList: Puskesmas[];
  kelurahanList: Kelurahan[];
  mediaItems: MediaContentItem[];
  homeSettings?: HomeLandingSettings;
  loginSettings?: LoginFormSettings;
  initialResetToken?: string | null;
  onClearResetToken?: () => void;
  onResetPasswordById?: (
    accountId: string,
    newPassword: string
  ) => { ok: boolean; error?: string };
  onAddMedia: (item: Omit<MediaContentItem, 'id'>) => void;
  onUpdateMediaImage: (id: string, imageUrl: string) => void;
  onLogin: (
    identifier: string,
    password: string,
    portalChoice?: UserRole,
    puskesmasIdChoice?: string
  ) => Promise<{ ok: boolean; error?: string }> | { ok: boolean; error?: string };
  onSignUp?: (
    username: string,
    password: string,
    extras?: {
      name?: string;
      role?: UserRole;
      unitName?: string;
      puskesmasId?: string;
      kecamatanId?: string;
      kabupatenKotaId?: string;
    }
  ) => Promise<{ ok: boolean; error?: string }>;
  onLoginWithGoogle?: (
    portalChoice?: UserRole,
    puskesmasIdChoice?: string
  ) => Promise<{ ok: boolean; error?: string }>;
}

interface RadialMenuNode {
  id: PublicSection;
  label: string;
  sublabel: string;
  angleDeg: number;
  icon: typeof Activity;
}

export function PublicPortalView({
  cases,
  kabupatenKotaList,
  kecamatanList,
  puskesmasList,
  kelurahanList,
  mediaItems,
  homeSettings = DEFAULT_HOME_SETTINGS,
  loginSettings = DEFAULT_LOGIN_FORM_SETTINGS,
  initialResetToken,
  onClearResetToken,
  onResetPasswordById,
  onAddMedia,
  onUpdateMediaImage,
  onLogin,
  onSignUp,
  onLoginWithGoogle,
}: PublicPortalViewProps) {
  const radialNodes: RadialMenuNode[] = [
    {
      id: 'standar',
      label: homeSettings.radialNodes.standar.label,
      sublabel: homeSettings.radialNodes.standar.sublabel,
      angleDeg: -90,
      icon: Activity,
    },
    {
      id: 'dasboard',
      label: homeSettings.radialNodes.dasboard.label,
      sublabel: homeSettings.radialNodes.dasboard.sublabel,
      angleDeg: 0,
      icon: BarChart3,
    },
    {
      id: 'program',
      label: homeSettings.radialNodes.program.label,
      sublabel: homeSettings.radialNodes.program.sublabel,
      angleDeg: 90,
      icon: Calendar,
    },
    {
      id: 'berita',
      label: homeSettings.radialNodes.berita.label,
      sublabel: homeSettings.radialNodes.berita.sublabel,
      angleDeg: 180,
      icon: Newspaper,
    },
  ];

  const [activeSection, setActiveSection] = useState<PublicSection>(() =>
    getInitialPublicSectionFromUrl()
  );
  const [loadingSection, setLoadingSection] = useState<PublicSection | null>(null);
  const [loginModalOpen, setLoginModalOpen] = useState(Boolean(initialResetToken));
  const [radialOpen, setRadialOpen] = useState(true);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (initialResetToken) {
      setLoginModalOpen(true);
    }
  }, [initialResetToken]);

  const navigateSectionAjax = useCallback(
    async (section: PublicSection, pushHistory = true) => {
      if (abortRef.current) abortRef.current.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setLoadingSection(section);

      try {
        await navigatePublicSectionAjax(section, controller.signal);
        if (controller.signal.aborted) return;
        setActiveSection(section);
        if (pushHistory) {
          const nextUrl = `${window.location.pathname}?menu=${encodeURIComponent(section)}`;
          window.history.pushState({ publicSection: section }, '', nextUrl);
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setActiveSection(section);
      } finally {
        if (!controller.signal.aborted) {
          setLoadingSection(null);
        }
      }
    },
    []
  );

  useEffect(() => {
    const onPop = (event: PopStateEvent) => {
      const sec = (event.state as { publicSection?: PublicSection } | null)
        ?.publicSection;
      void navigateSectionAjax(sec || getInitialPublicSectionFromUrl(), false);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [navigateSectionAjax]);

  const handleRadialClick = (id: PublicSection) => {
    void navigateSectionAjax(id, true);
  };

  const activeNode =
    radialNodes.find((n) => n.id === activeSection) ?? radialNodes[1];

  const partnerLogos =
    Array.isArray(homeSettings.partnerLogos) && homeSettings.partnerLogos.length > 0
      ? homeSettings.partnerLogos
      : DEFAULT_HOME_SETTINGS.partnerLogos;
  const brandLogoStyle = {
    ...DEFAULT_BRAND_LOGO_STYLE,
    ...(homeSettings.brandLogoStyle || {}),
  };
  const partnerLogoStyle = {
    ...DEFAULT_PARTNER_LOGO_STYLE,
    ...(homeSettings.partnerLogoStyle || {}),
  };
  const headerHeightPx =
    typeof homeSettings.headerHeightPx === 'number'
      ? homeSettings.headerHeightPx
      : DEFAULT_HOME_SETTINGS.headerHeightPx;

  return (
    <div className="min-h-screen flex flex-col justify-between">
      {/* Top Header Beranda: Brand Logo + Brand Text + Horizontal Partner Logo Boxes + Login */}
      <header
        style={{ minHeight: `${headerHeightPx}px` }}
        className="glass-header sticky top-0 z-30 px-4 sm:px-6 lg:px-10 py-2 flex items-center justify-between gap-4 lg:gap-8 relative"
      >
        {loadingSection && (
          <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-kemenkes-100 overflow-hidden">
            <div className="h-full w-1/3 bg-kemenkes-600 ajax-progress-bar" />
          </div>
        )}

        <div className="flex items-center gap-2.5 shrink-0">
          <div
            style={{
              width: `${brandLogoStyle.boxWidthPx}px`,
              height: `${brandLogoStyle.boxHeightPx}px`,
              backgroundColor: brandLogoStyle.boxBgTransparent
                ? 'transparent'
                : brandLogoStyle.boxBgColor,
              border: brandLogoStyle.showBorder
                ? `1px solid ${brandLogoStyle.borderColor}`
                : 'none',
              borderRadius: `${brandLogoStyle.borderRadiusPx}px`,
            }}
            className="flex items-center justify-center overflow-hidden shrink-0 px-1"
          >
            {homeSettings.brandLogoUrl ? (
              <img
                src={homeSettings.brandLogoUrl}
                alt={homeSettings.brandName}
                referrerPolicy="no-referrer"
                style={{ height: `${brandLogoStyle.logoHeightPx}px` }}
                className="w-auto max-w-full object-contain"
              />
            ) : (
              <ShieldCheck
                style={{
                  width: `${Math.min(brandLogoStyle.logoHeightPx, 28)}px`,
                  height: `${Math.min(brandLogoStyle.logoHeightPx, 28)}px`,
                }}
                className="text-kemenkes-700 shrink-0"
              />
            )}
          </div>
          <span className="font-display text-lg font-bold tracking-tight text-kemenkes-950 whitespace-nowrap">
            {homeSettings.brandName}
          </span>
        </div>

        {/* Horizontal Partner Logo Boxes */}
        <div
          className="flex-1 flex items-center justify-start sm:justify-center gap-2 sm:gap-2.5 overflow-x-auto py-0.5 min-w-0"
          aria-label="Logo Instansi dan Partner"
        >
          {partnerLogos.map((logo) => (
            <div
              key={logo.id}
              title={logo.name || 'Logo Partner'}
              style={{
                minWidth: `${partnerLogoStyle.boxWidthPx}px`,
                height: `${partnerLogoStyle.boxHeightPx}px`,
                backgroundColor: partnerLogoStyle.boxBgTransparent
                  ? 'transparent'
                  : partnerLogoStyle.boxBgColor,
                border: partnerLogoStyle.showBorder
                  ? `1px solid ${partnerLogoStyle.borderColor}`
                  : 'none',
                borderRadius: `${partnerLogoStyle.borderRadiusPx}px`,
              }}
              className="px-2.5 py-1 flex items-center justify-center gap-1.5 shrink-0"
            >
              {logo.imageUrl ? (
                <img
                  src={logo.imageUrl}
                  alt={logo.name || 'Logo Partner'}
                  referrerPolicy="no-referrer"
                  style={{ height: `${partnerLogoStyle.logoHeightPx}px` }}
                  className="w-auto max-w-[160px] object-contain"
                />
              ) : (
                <div className="flex items-center gap-1.5 text-slate-400">
                  <ImageIcon className="w-3.5 h-3.5 shrink-0" />
                  <span className="text-[11px] font-medium text-slate-500 whitespace-nowrap truncate max-w-[82px]">
                    {logo.name || 'Logo'}
                  </span>
                </div>
              )}
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setLoginModalOpen(true)}
          className="px-4 py-2 bg-kemenkes-700 hover:bg-kemenkes-800 text-white text-xs font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 flex items-center gap-2 shadow-xs"
        >
          <LogIn className="w-3.5 h-3.5" />
          <span>{homeSettings.navLoginLabel}</span>
        </button>
      </header>

      <main className="flex-1 px-5 py-8 lg:px-10 max-w-[1440px] w-full mx-auto space-y-8">
        {/* Radial Art Menu Hero Stage */}
        <section className="rounded-3xl bg-gradient-to-br from-kemenkes-950 via-kemenkes-900 to-kemenkes-800 border border-kemenkes-700/40 p-7 lg:p-10 text-white shadow-xl relative overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-28 -right-24 w-96 h-96 rounded-full bg-kemenkes-500/20 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-24 w-80 h-80 rounded-full bg-kemenkes-400/15 blur-3xl"
          />

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5 space-y-5">
              <div className="text-xs font-semibold text-kemenkes-300 tracking-wide">
                {homeSettings.heroKicker}
              </div>
              <h1 className="font-display text-3xl lg:text-4xl font-bold tracking-tight text-white text-balance leading-tight">
                {homeSettings.heroTitle}
              </h1>
              <p className="text-sm lg:text-base text-kemenkes-100/90 leading-relaxed">
                {homeSettings.heroDescription}
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setLoginModalOpen(true)}
                  className="px-5 py-2.5 bg-white hover:bg-kemenkes-50 text-kemenkes-950 text-sm font-semibold rounded-xl transition-colors flex items-center gap-2 shadow-sm"
                >
                  <LogIn className="w-4 h-4 text-kemenkes-700" />
                  <span>{homeSettings.heroPrimaryCta}</span>
                </button>
              </div>
            </div>

            {/* 4-Node Shield-Toggle Radial Art Menu */}
            <div className="lg:col-span-7 flex items-center justify-center">
              {/* Desktop / Tablet Orbital Shield Radial Stage */}
              <div className="hidden sm:flex relative w-full max-w-[490px] h-[440px] items-center justify-center">
                <svg
                  viewBox="0 0 460 460"
                  className="absolute inset-0 w-full h-full pointer-events-none"
                  aria-hidden="true"
                >
                  <defs>
                    <radialGradient id="publicRadialGlow" cx="50%" cy="50%" r="50%">
                      <stop offset="0%" style={{ stopColor: 'var(--color-kemenkes-400)', stopOpacity: 0.34 }} />
                      <stop offset="65%" style={{ stopColor: 'var(--color-kemenkes-600)', stopOpacity: 0.1 }} />
                      <stop offset="100%" style={{ stopColor: 'var(--color-kemenkes-950)', stopOpacity: 0 }} />
                    </radialGradient>
                  </defs>

                  <circle cx="230" cy="230" r="215" fill="url(#publicRadialGlow)" />

                  {/* Shield Orbital Rings & Spokes Group */}
                  <g
                    style={{
                      transformOrigin: '230px 230px',
                      transform: radialOpen
                        ? 'scale(1) rotate(0deg)'
                        : 'scale(0.28) rotate(-26deg)',
                      opacity: radialOpen ? 1 : 0,
                      transition:
                        'transform 320ms cubic-bezier(0.22, 1, 0.36, 1), opacity 240ms ease-out',
                    }}
                  >
                    <circle
                      cx="230"
                      cy="230"
                      r="198"
                      fill="none"
                      stroke="rgba(255, 255, 255, 0.18)"
                      strokeWidth="1.2"
                      strokeDasharray="6 6"
                    />
                    <circle
                      cx="230"
                      cy="230"
                      r="152"
                      fill="none"
                      stroke="rgba(255, 255, 255, 0.32)"
                      strokeWidth="1.5"
                    />
                    <circle
                      cx="230"
                      cy="230"
                      r="96"
                      fill="none"
                      stroke="rgba(255, 255, 255, 0.18)"
                      strokeWidth="1"
                    />

                    {/* 4 Cardinal Shield Spokes */}
                    {radialNodes.map((n) => {
                      const rad = (n.angleDeg * Math.PI) / 180;
                      const x2 = 230 + Math.cos(rad) * 152;
                      const y2 = 230 + Math.sin(rad) * 152;
                      return (
                        <line
                          key={n.id}
                          x1="230"
                          y1="230"
                          x2={x2}
                          y2={y2}
                          stroke="rgba(255, 255, 255, 0.24)"
                          strokeWidth="1.2"
                        />
                      );
                    })}

                    {/* Active Sector Shield Arc */}
                    <g
                      style={{
                        transform: `rotate(${activeNode.angleDeg + 90}deg)`,
                        transformOrigin: '230px 230px',
                        transition: 'transform 320ms cubic-bezier(0.22, 1, 0.36, 1)',
                      }}
                    >
                      <path
                        d="M 164 93 A 152 152 0 0 1 296 93"
                        fill="none"
                        style={{ stroke: 'var(--color-kemenkes-400)' }}
                        strokeWidth="4"
                        strokeLinecap="round"
                      />
                      <line
                        x1="230"
                        y1="134"
                        x2="230"
                        y2="78"
                        style={{ stroke: 'var(--color-kemenkes-300)' }}
                        strokeWidth="2.2"
                      />
                    </g>
                  </g>
                </svg>

                {/* Active Center Shield Toggle Button (SIPANTAU-DCM) */}
                <button
                  type="button"
                  onClick={() => setRadialOpen((prev) => !prev)}
                  aria-expanded={radialOpen}
                  aria-label={`${homeSettings.radialHubTitle} — Klik untuk ${radialOpen ? 'menutup' : 'membuka'} daftar menu melingkar`}
                  title={
                    radialOpen
                      ? 'Klik untuk menutup menu melingkar'
                      : 'Klik untuk membuka menu melingkar'
                  }
                  className={`relative z-30 w-36 h-36 rounded-full bg-kemenkes-950 border-2 shadow-2xl flex flex-col items-center justify-center text-center p-3 cursor-pointer transition-all duration-300 ease-out focus:outline-none focus-visible:ring-4 focus-visible:ring-kemenkes-300 active:scale-95 ${
                    radialOpen
                      ? 'border-kemenkes-300 ring-4 ring-kemenkes-400/25 hover:border-white'
                      : 'border-kemenkes-400/80 ring-8 ring-kemenkes-400/15 hover:ring-kemenkes-300/30 hover:border-white'
                  }`}
                >
                  {radialOpen ? (
                    <ShieldCheck className="w-7 h-7 text-kemenkes-300 mb-1 transition-transform duration-300" />
                  ) : (
                    <Shield className="w-7 h-7 text-kemenkes-200 mb-1 transition-transform duration-300" />
                  )}
                  <div className="font-display text-xs font-bold text-white tracking-wide">
                    {homeSettings.radialHubTitle}
                  </div>
                  <div className="text-[11px] font-medium text-kemenkes-200 mt-0.5 truncate max-w-full">
                    {radialOpen ? activeNode.label : 'Buka Menu'}
                  </div>
                </button>

                {/* 4 Circular Shield Menu Nodes */}
                {radialNodes.map((node, idx) => {
                  const Icon = node.icon;
                  const isActive = activeSection === node.id;
                  const rad = (node.angleDeg * Math.PI) / 180;
                  const radius = 152;
                  const x = Math.round(Math.cos(rad) * radius);
                  const y = Math.round(Math.sin(rad) * radius);

                  return (
                    <button
                      key={node.id}
                      type="button"
                      tabIndex={radialOpen ? 0 : -1}
                      aria-hidden={!radialOpen}
                      onClick={() => handleRadialClick(node.id)}
                      style={{
                        transform: radialOpen
                          ? `translate3d(${x}px, ${y}px, 0) scale(1)`
                          : 'translate3d(0px, 0px, 0) scale(0.35)',
                        opacity: radialOpen ? 1 : 0,
                        transitionProperty: 'transform, opacity, background-color, border-color',
                        transitionDuration: '300ms',
                        transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
                        transitionDelay: radialOpen
                          ? `${idx * 35}ms`
                          : `${(radialNodes.length - 1 - idx) * 25}ms`,
                      }}
                      className={`absolute z-20 w-36 px-3 py-2.5 rounded-xl border text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-kemenkes-300 ${
                        radialOpen ? 'pointer-events-auto' : 'pointer-events-none'
                      } ${
                        isActive
                          ? 'bg-white text-kemenkes-950 border-white ring-2 ring-kemenkes-200 shadow-[0_12px_28px_rgba(0,0,0,0.32)]'
                          : 'bg-kemenkes-900 text-white border-kemenkes-400/55 hover:bg-kemenkes-800 hover:border-kemenkes-300 shadow-lg'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            isActive ? 'text-kemenkes-700' : 'text-white'
                          }`}
                        />
                        <span className="text-xs font-bold whitespace-nowrap truncate">
                          {node.label}
                        </span>
                      </div>
                      <div
                        className={`mt-0.5 text-[11px] font-medium truncate ${
                          isActive ? 'text-kemenkes-800' : 'text-kemenkes-100'
                        }`}
                      >
                        {node.sublabel}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Compact Mobile Shield Toggle & 4-Menu Grid */}
              <div className="sm:hidden w-full space-y-3">
                <div className="flex justify-center">
                  <button
                    type="button"
                    onClick={() => setRadialOpen((prev) => !prev)}
                    aria-expanded={radialOpen}
                    className="w-32 h-32 rounded-full bg-kemenkes-950 border-2 border-kemenkes-300 shadow-xl flex flex-col items-center justify-center text-center p-3 active:scale-95 transition-transform"
                  >
                    {radialOpen ? (
                      <ShieldCheck className="w-6 h-6 text-kemenkes-300 mb-1" />
                    ) : (
                      <Shield className="w-6 h-6 text-kemenkes-200 mb-1" />
                    )}
                    <div className="font-display text-xs font-bold text-white">
                      {homeSettings.radialHubTitle}
                    </div>
                    <div className="text-[11px] font-medium text-kemenkes-200 mt-0.5">
                      {radialOpen ? 'Tutup Menu' : 'Buka Menu'}
                    </div>
                  </button>
                </div>

                <div
                  className={`grid grid-cols-2 gap-2.5 w-full transition-all duration-300 ease-out origin-top ${
                    radialOpen
                      ? 'opacity-100 scale-100 max-h-96'
                      : 'opacity-0 scale-90 max-h-0 overflow-hidden pointer-events-none'
                  }`}
                >
                  {radialNodes.map((node) => {
                    const Icon = node.icon;
                    const isActive = activeSection === node.id;
                    return (
                      <button
                        key={node.id}
                        type="button"
                        tabIndex={radialOpen ? 0 : -1}
                        onClick={() => handleRadialClick(node.id)}
                        className={`p-3 rounded-xl border text-left transition-colors ${
                          isActive
                            ? 'bg-white text-kemenkes-950 border-white'
                            : 'bg-kemenkes-900 text-white border-kemenkes-400/40'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <Icon
                            className={`w-4 h-4 shrink-0 ${
                              isActive ? 'text-kemenkes-700' : 'text-kemenkes-200'
                            }`}
                          />
                          <span className="text-xs font-bold truncate">
                            {node.label}
                          </span>
                        </div>
                        <div
                          className={`mt-0.5 text-[11px] truncate ${
                            isActive ? 'text-kemenkes-800' : 'text-kemenkes-100'
                          }`}
                        >
                          {node.sublabel}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Active Public Section Content */}
        <section
          className={`transition-opacity duration-150 ${
            loadingSection ? 'opacity-70' : 'opacity-100'
          }`}
        >
          {activeSection === 'dasboard' && (
            <PublicDashboard3D
              cases={cases}
              kabupatenKotaList={kabupatenKotaList}
              kecamatanList={kecamatanList}
              puskesmasList={puskesmasList}
              kelurahanList={kelurahanList}
            />
          )}

          {activeSection === 'standar' && (
            <div className="glass-panel rounded-2xl p-6 lg:p-8 space-y-6">
              <div className="flex items-start gap-3">
                <BookOpen className="w-6 h-6 text-kemenkes-700 mt-0.5 shrink-0" />
                <div>
                  <h2 className="font-display text-2xl font-bold text-kemenkes-950">
                    {homeSettings.standarTitle}
                  </h2>
                  <p className="mt-1 text-sm text-slate-600 max-w-3xl">
                    {homeSettings.standarSubtitle}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                {homeSettings.standarCards.map((card, idx) => (
                  <div
                    key={idx}
                    className="p-5 rounded-2xl bg-kemenkes-50 border border-kemenkes-200 space-y-2"
                  >
                    <div className="text-xs font-semibold text-kemenkes-800">
                      {card.title}
                    </div>
                    <div className="font-mono tabular-nums text-2xl font-bold text-kemenkes-950">
                      {card.metric}
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {card.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeSection === 'program' && (
            <MediaGalleryView
              type="program"
              title="Program & Kegiatan Pengendalian DBD"
              subtitle=""
              items={mediaItems}
              isAdminManager={false}
              onAddItem={onAddMedia}
              onUpdateImage={onUpdateMediaImage}
              authorName="Tim Program DBD"
            />
          )}

          {activeSection === 'berita' && (
            <MediaGalleryView
              type="berita"
              title="Berita & Informasi Program DBD"
              subtitle=""
              items={mediaItems}
              isAdminManager={false}
              onAddItem={onAddMedia}
              onUpdateImage={onUpdateMediaImage}
              authorName="Humas & P2P Dinkes"
            />
          )}
        </section>
      </main>

      <footer className="glass-header px-6 py-4 text-xs text-slate-600 flex flex-wrap items-center justify-between gap-4">
        <span>{homeSettings.footerLeft}</span>
        <span>{homeSettings.footerRight}</span>
      </footer>

      <LoginModal
        open={loginModalOpen}
        onClose={() => setLoginModalOpen(false)}
        kabupatenKotaList={kabupatenKotaList}
        puskesmasList={puskesmasList}
        loginSettings={loginSettings}
        initialResetToken={initialResetToken}
        onClearResetToken={onClearResetToken}
        onResetPasswordById={onResetPasswordById}
        onLogin={onLogin}
        onSignUp={onSignUp}
        onLoginWithGoogle={onLoginWithGoogle}
      />
    </div>
  );
}
