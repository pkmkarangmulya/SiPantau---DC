import {
  DinkesPageSettings,
  HomeHeaderLogoStyleConfig,
  HomeLandingSettings,
  LoginFormSettings,
  PuskesmasPageSettings,
  RsPageSettings,
  SystemSettings,
  ThemePresetId,
  TopHeaderSettings,
  TypographyPresetId,
  TypographySettings,
} from '../types/dbd';

export interface ThemePreset {
  id: ThemePresetId;
  name: string;
  tagline: string;
  swatch: [string, string, string];
  scale: Record<
    '50' | '100' | '200' | '300' | '400' | '500' | '600' | '700' | '800' | '900' | '950',
    string
  >;
  surfaceVars: {
    bgBase: string;
    glow1: string;
    glow2: string;
    textBase: string;
    sidebarTop: string;
    sidebarMid: string;
    sidebarBot: string;
    sidebarBorder: string;
    panelBorder: string;
    headerBorder: string;
    modalBorder: string;
    shadowRgb: string;
  };
}

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'kemenkes-emerald',
    name: 'Hijau Kemenkes (Standar)',
    tagline: 'Nuansa hijau kesehatan institusional segar & bersih.',
    swatch: ['#f0fdf6', '#009e54', '#022d1a'],
    scale: {
      '50': '#f0fdf6',
      '100': '#dbfce9',
      '200': '#b8f7d3',
      '300': '#82efb2',
      '400': '#44de8a',
      '500': '#1bc469',
      '600': '#009e54',
      '700': '#007d43',
      '800': '#066338',
      '900': '#07512f',
      '950': '#022d1a',
    },
    surfaceVars: {
      bgBase: '#f3faf6',
      glow1: 'rgba(0, 158, 84, 0.11)',
      glow2: 'rgba(6, 99, 56, 0.08)',
      textBase: '#062819',
      sidebarTop: '#022d1a',
      sidebarMid: '#053e25',
      sidebarBot: '#065130',
      sidebarBorder: 'rgba(130, 239, 178, 0.14)',
      panelBorder: 'rgba(0, 125, 67, 0.14)',
      headerBorder: 'rgba(0, 125, 67, 0.12)',
      modalBorder: 'rgba(0, 125, 67, 0.18)',
      shadowRgb: '2, 45, 26',
    },
  },
  {
    id: 'epus-infokes',
    name: 'Hijau e-Pus (Infokes)',
    tagline: 'Palet hijau khas sistem layanan Puskesmas e-Pus Infokes.',
    swatch: ['#ecf8f1', '#00a65a', '#0b2e1f'],
    scale: {
      '50': '#f1fbf5',
      '100': '#dcf6e6',
      '200': '#b9edd0',
      '300': '#82dfb0',
      '400': '#42c987',
      '500': '#16b368',
      '600': '#00a65a',
      '700': '#008d4c',
      '800': '#066f3f',
      '900': '#075833',
      '950': '#043620',
    },
    surfaceVars: {
      bgBase: '#f4f8f6',
      glow1: 'rgba(0, 166, 90, 0.10)',
      glow2: 'rgba(0, 141, 76, 0.08)',
      textBase: '#092c1c',
      sidebarTop: '#0b2e1f',
      sidebarMid: '#103c29',
      sidebarBot: '#144d34',
      sidebarBorder: 'rgba(130, 223, 176, 0.18)',
      panelBorder: 'rgba(0, 141, 76, 0.15)',
      headerBorder: 'rgba(0, 141, 76, 0.14)',
      modalBorder: 'rgba(0, 141, 76, 0.2)',
      shadowRgb: '11, 46, 31',
    },
  },
  {
    id: 'serene-teal',
    name: 'Teal Klinis Lembut',
    tagline: 'Warna teal medis menenangkan untuk fokus surveilans.',
    swatch: ['#f0fdfa', '#0d9488', '#042f2e'],
    scale: {
      '50': '#f0fdfa',
      '100': '#ccfbf1',
      '200': '#99f6e4',
      '300': '#5eead4',
      '400': '#2dd4bf',
      '500': '#14b8a6',
      '600': '#0d9488',
      '700': '#0f766e',
      '800': '#115e59',
      '900': '#134e4a',
      '950': '#042f2e',
    },
    surfaceVars: {
      bgBase: '#f2fbf9',
      glow1: 'rgba(13, 148, 136, 0.11)',
      glow2: 'rgba(15, 118, 110, 0.08)',
      textBase: '#042f2e',
      sidebarTop: '#042f2e',
      sidebarMid: '#0a3f3d',
      sidebarBot: '#115e59',
      sidebarBorder: 'rgba(94, 234, 212, 0.16)',
      panelBorder: 'rgba(15, 118, 110, 0.14)',
      headerBorder: 'rgba(15, 118, 110, 0.12)',
      modalBorder: 'rgba(15, 118, 110, 0.18)',
      shadowRgb: '4, 47, 46',
    },
  },
  {
    id: 'soft-sage',
    name: 'Sage Preventif & PSN',
    tagline: 'Palet hijau daun lembut terinspirasi pengendalian vektor alami.',
    swatch: ['#f4f9f4', '#3b7a57', '#163020'],
    scale: {
      '50': '#f4f9f4',
      '100': '#e2f1e4',
      '200': '#c5e2ca',
      '300': '#99cba3',
      '400': '#68ad78',
      '500': '#468f59',
      '600': '#357446',
      '700': '#2b5d39',
      '800': '#244b2f',
      '900': '#1d3d27',
      '950': '#102417',
    },
    surfaceVars: {
      bgBase: '#f5f8f5',
      glow1: 'rgba(70, 143, 89, 0.12)',
      glow2: 'rgba(43, 93, 57, 0.08)',
      textBase: '#163020',
      sidebarTop: '#102417',
      sidebarMid: '#183623',
      sidebarBot: '#244b2f',
      sidebarBorder: 'rgba(153, 203, 163, 0.18)',
      panelBorder: 'rgba(53, 116, 70, 0.15)',
      headerBorder: 'rgba(53, 116, 70, 0.12)',
      modalBorder: 'rgba(53, 116, 70, 0.2)',
      shadowRgb: '16, 36, 23',
    },
  },
  {
    id: 'ocean-med',
    name: 'Biru Medis Sehat',
    tagline: 'Tema biru higienis & lembut ala rekam medis modern.',
    swatch: ['#f0f8ff', '#0284c7', '#082f49'],
    scale: {
      '50': '#f0f8ff',
      '100': '#e0f2fe',
      '200': '#bae6fd',
      '300': '#7dd3fc',
      '400': '#38bdf8',
      '500': '#0ea5e9',
      '600': '#0284c7',
      '700': '#0369a1',
      '800': '#075985',
      '900': '#0c4a6e',
      '950': '#082f49',
    },
    surfaceVars: {
      bgBase: '#f3f9fe',
      glow1: 'rgba(2, 132, 199, 0.11)',
      glow2: 'rgba(3, 105, 161, 0.08)',
      textBase: '#082f49',
      sidebarTop: '#082f49',
      sidebarMid: '#0b3d5d',
      sidebarBot: '#075985',
      sidebarBorder: 'rgba(125, 211, 252, 0.16)',
      panelBorder: 'rgba(3, 105, 161, 0.14)',
      headerBorder: 'rgba(3, 105, 161, 0.12)',
      modalBorder: 'rgba(3, 105, 161, 0.18)',
      shadowRgb: '8, 47, 73',
    },
  },
  {
    id: 'calm-lavender',
    name: 'Indigo Klinis Lembut',
    tagline: 'Nuansa indigo lembut yang nyaman untuk pemantauan data lama.',
    swatch: ['#f5f7ff', '#4f46e5', '#1e1b4b'],
    scale: {
      '50': '#f5f7ff',
      '100': '#e8ecfe',
      '200': '#d2dafd',
      '300': '#adbdfb',
      '400': '#8197f7',
      '500': '#5d71f0',
      '600': '#4856e2',
      '700': '#3c45c8',
      '800': '#333aa1',
      '900': '#2d3480',
      '950': '#1b1e4d',
    },
    surfaceVars: {
      bgBase: '#f6f7fe',
      glow1: 'rgba(72, 86, 226, 0.1)',
      glow2: 'rgba(60, 69, 200, 0.07)',
      textBase: '#1b1e4d',
      sidebarTop: '#1b1e4d',
      sidebarMid: '#262b68',
      sidebarBot: '#333aa1',
      sidebarBorder: 'rgba(173, 189, 251, 0.16)',
      panelBorder: 'rgba(60, 69, 200, 0.14)',
      headerBorder: 'rgba(60, 69, 200, 0.12)',
      modalBorder: 'rgba(60, 69, 200, 0.18)',
      shadowRgb: '27, 30, 77',
    },
  },
  {
    id: 'warm-coral-health',
    name: 'Rose & Coral Edukasi DBD',
    tagline: 'Sentuhan rose-terakota lembut relevan untuk kampanye waspada DBD.',
    swatch: ['#fff5f6', '#d9485f', '#4a121b'],
    scale: {
      '50': '#fff5f6',
      '100': '#ffe4e8',
      '200': '#fecdd6',
      '300': '#fda4b4',
      '400': '#f77189',
      '500': '#e94f6c',
      '600': '#d13554',
      '700': '#af2542',
      '800': '#91213a',
      '900': '#7a1e34',
      '950': '#460c1a',
    },
    surfaceVars: {
      bgBase: '#fef6f7',
      glow1: 'rgba(209, 53, 84, 0.09)',
      glow2: 'rgba(175, 37, 66, 0.07)',
      textBase: '#460c1a',
      sidebarTop: '#460c1a',
      sidebarMid: '#5e1426',
      sidebarBot: '#7a1e34',
      sidebarBorder: 'rgba(253, 164, 180, 0.16)',
      panelBorder: 'rgba(175, 37, 66, 0.14)',
      headerBorder: 'rgba(175, 37, 66, 0.12)',
      modalBorder: 'rgba(175, 37, 66, 0.18)',
      shadowRgb: '70, 12, 26',
    },
  },
];

export interface TypographyPreset {
  id: TypographyPresetId;
  name: string;
  tagline: string;
  displayFont: string;
  sansFont: string;
  previewFontFamily: string;
}

export const TYPOGRAPHY_PRESETS: TypographyPreset[] = [
  {
    id: 'jakarta-dm',
    name: 'Plus Jakarta Sans + DM Sans',
    tagline: 'Standar institusional modern dengan keterbacaan angka tinggi.',
    displayFont: '"Plus Jakarta Sans", system-ui, -apple-system, sans-serif',
    sansFont: '"DM Sans", system-ui, -apple-system, sans-serif',
    previewFontFamily: '"Plus Jakarta Sans", sans-serif',
  },
  {
    id: 'epus-infokes',
    name: 'e-Puskesmas Infokes (Inter + Roboto)',
    tagline: 'Gaya tipografi klinis ringkas & padat ala e-Pus Infokes.',
    displayFont: '"Inter", system-ui, -apple-system, sans-serif',
    sansFont: '"Roboto", "Inter", system-ui, -apple-system, sans-serif',
    previewFontFamily: '"Inter", sans-serif',
  },
  {
    id: 'manrope-public',
    name: 'Manrope + Public Sans',
    tagline: 'Gaya geometris bersih khusus portal data pemerintahan & kesehatan.',
    displayFont: '"Manrope", system-ui, -apple-system, sans-serif',
    sansFont: '"Public Sans", system-ui, -apple-system, sans-serif',
    previewFontFamily: '"Manrope", sans-serif',
  },
  {
    id: 'outfit-jakarta',
    name: 'Outfit + Plus Jakarta Sans',
    tagline: 'Judul modern tegas dipadukan dengan teks formulir & tabel yang rapi.',
    displayFont: '"Outfit", system-ui, -apple-system, sans-serif',
    sansFont: '"Plus Jakarta Sans", system-ui, -apple-system, sans-serif',
    previewFontFamily: '"Outfit", sans-serif',
  },
  {
    id: 'nunito-clean',
    name: 'Nunito Sans (Ramah & Lembut)',
    tagline: 'Sudut huruf membulat lembut untuk kenyamanan baca panjang.',
    displayFont: '"Nunito Sans", system-ui, -apple-system, sans-serif',
    sansFont: '"Nunito Sans", system-ui, -apple-system, sans-serif',
    previewFontFamily: '"Nunito Sans", sans-serif',
  },
  {
    id: 'source-clinical',
    name: 'Source Sans 3 (Klinis Klasik)',
    tagline: 'Tipografi laporan epidemiologi dan dokumentasi resmi yang padat.',
    displayFont: '"Source Sans 3", system-ui, -apple-system, sans-serif',
    sansFont: '"Source Sans 3", system-ui, -apple-system, sans-serif',
    previewFontFamily: '"Source Sans 3", sans-serif',
  },
];

export interface HeaderBgPreset {
  id: string;
  label: string;
  color: string;
}

export const HEADER_BG_PRESETS: HeaderBgPreset[] = [
  { id: 'clean-white', label: 'Putih Bersih', color: '#ffffff' },
  { id: 'soft-mint', label: 'Mint Lembut', color: '#ecfdf5' },
  { id: 'soft-sky', label: 'Biru Langit Soft', color: '#f0f9ff' },
  { id: 'soft-slate', label: 'Abu Klinis', color: '#f1f5f9' },
  { id: 'emerald-deep', label: 'Hijau Kemenkes', color: '#065130' },
  { id: 'teal-deep', label: 'Teal Medis Gelap', color: '#0f766e' },
  { id: 'ocean-deep', label: 'Biru Instansi', color: '#0c4a6e' },
  { id: 'charcoal-dark', label: 'Slate Gelap', color: '#0f172a' },
];

export function applyThemePresetToDom(presetId: ThemePresetId) {
  if (typeof document === 'undefined') return;
  const preset =
    THEME_PRESETS.find((t) => t.id === presetId) ?? THEME_PRESETS[0];
  const root = document.documentElement;

  (Object.keys(preset.scale) as Array<keyof typeof preset.scale>).forEach(
    (shade) => {
      root.style.setProperty(`--color-kemenkes-${shade}`, preset.scale[shade]);
    }
  );

  root.style.setProperty('--theme-bg-base', preset.surfaceVars.bgBase);
  root.style.setProperty('--theme-glow-1', preset.surfaceVars.glow1);
  root.style.setProperty('--theme-glow-2', preset.surfaceVars.glow2);
  root.style.setProperty('--theme-text-base', preset.surfaceVars.textBase);
  root.style.setProperty('--theme-sidebar-top', preset.surfaceVars.sidebarTop);
  root.style.setProperty('--theme-sidebar-mid', preset.surfaceVars.sidebarMid);
  root.style.setProperty('--theme-sidebar-bot', preset.surfaceVars.sidebarBot);
  root.style.setProperty(
    '--theme-sidebar-border',
    preset.surfaceVars.sidebarBorder
  );
  root.style.setProperty('--theme-panel-border', preset.surfaceVars.panelBorder);
  root.style.setProperty(
    '--theme-header-border',
    preset.surfaceVars.headerBorder
  );
  root.style.setProperty('--theme-modal-border', preset.surfaceVars.modalBorder);
  root.style.setProperty('--theme-shadow-rgb', preset.surfaceVars.shadowRgb);
}

export function applyTypographyPresetToDom(presetId: TypographyPresetId) {
  if (typeof document === 'undefined') return;
  const preset =
    TYPOGRAPHY_PRESETS.find((t) => t.id === presetId) ?? TYPOGRAPHY_PRESETS[0];
  const root = document.documentElement;
  root.style.setProperty('--font-display', preset.displayFont);
  root.style.setProperty('--font-sans', preset.sansFont);
}

export function applyTypographySettingsToDom(settings: TypographySettings) {
  if (typeof document === 'undefined') return;
  applyTypographyPresetToDom(settings.presetId);
  const root = document.documentElement;
  const headingScaleBonus =
    settings.headingScale === 'large'
      ? 1
      : settings.headingScale === 'compact'
        ? -0.5
        : 0;
  const effectiveRootPx = Math.min(
    18,
    Math.max(12, settings.baseFontSizePx + headingScaleBonus * 0.5)
  );
  root.style.setProperty('--app-root-font-size', `${effectiveRootPx}px`);
  root.style.setProperty(
    '--app-line-height',
    settings.densityMode === 'epus-compact'
      ? '1.36'
      : settings.densityMode === 'relaxed'
        ? '1.65'
        : '1.5'
  );
  root.style.setProperty(
    '--app-body-weight',
    settings.fontWeightMode === 'medium' ? '500' : '400'
  );
  root.style.setProperty(
    '--app-heading-weight',
    settings.headingScale === 'compact' ? '600' : '700'
  );
}

export function getRelativeLuminance(hex: string): number {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, 'f').slice(0, 6);

  const rRaw = parseInt(full.slice(0, 2), 16) / 255;
  const gRaw = parseInt(full.slice(2, 4), 16) / 255;
  const bRaw = parseInt(full.slice(4, 6), 16) / 255;

  const toLinear = (v: number) =>
    v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);

  return (
    0.2126 * toLinear(rRaw) +
    0.7152 * toLinear(gRaw) +
    0.0722 * toLinear(bRaw)
  );
}

export function getHeaderContrastTheme(bgHex: string) {
  const lum = getRelativeLuminance(bgHex || '#ffffff');
  const isDarkBg = lum < 0.42;

  if (isDarkBg) {
    return {
      isDarkBg: true,
      textPrimary: '#ffffff',
      textSecondary: '#e2e8f0',
      borderBottom: '1px solid rgba(255, 255, 255, 0.22)',
      buttonBg: 'rgba(255, 255, 255, 0.16)',
      buttonBorder: '1px solid rgba(255, 255, 255, 0.34)',
      buttonText: '#ffffff',
      logoBoxBg: '#ffffff',
      mobileIconColor: '#ffffff',
      resetBtnColor: '#f1f5f9',
    };
  }

  return {
    isDarkBg: false,
    textPrimary: '#062819',
    textSecondary: '#334155',
    borderBottom: '1px solid rgba(15, 23, 42, 0.12)',
    buttonBg: '#ffffff',
    buttonBorder: '1px solid rgba(15, 23, 42, 0.2)',
    buttonText: '#062819',
    logoBoxBg: '#ffffff',
    mobileIconColor: '#062819',
    resetBtnColor: '#475569',
  };
}

export const DEFAULT_BRAND_LOGO_STYLE: HomeHeaderLogoStyleConfig = {
  boxWidthPx: 40,
  boxHeightPx: 40,
  logoHeightPx: 28,
  boxBgColor: '#ffffff',
  boxBgTransparent: true,
  showBorder: false,
  borderColor: '#cbd5e1',
  borderRadiusPx: 10,
};

export const DEFAULT_PARTNER_LOGO_STYLE: HomeHeaderLogoStyleConfig = {
  boxWidthPx: 92,
  boxHeightPx: 40,
  logoHeightPx: 28,
  boxBgColor: '#ffffff',
  boxBgTransparent: false,
  showBorder: true,
  borderColor: '#e2e8f0',
  borderRadiusPx: 12,
};

export const DEFAULT_HOME_SETTINGS: HomeLandingSettings = {
  brandName: 'SIPANTAU-DCM',
  brandLogoUrl: '',
  brandLogoStyle: DEFAULT_BRAND_LOGO_STYLE,
  headerHeightPx: 68,
  partnerLogoStyle: DEFAULT_PARTNER_LOGO_STYLE,
  navDasboardLabel: 'Dasboard',
  navStandarLabel: 'Standar Program',
  navProgramLabel: 'Program & Kegiatan',
  navBeritaLabel: 'Berita & Informasi',
  navLoginLabel: 'Login',
  partnerLogos: [
    { id: 'partner-1', name: 'Logo Partner 1', imageUrl: '' },
    { id: 'partner-2', name: 'Logo Partner 2', imageUrl: '' },
    { id: 'partner-3', name: 'Logo Partner 3', imageUrl: '' },
  ],
  heroKicker: 'Portal Informasi & Surveilans Program DBD',
  heroTitle: 'Sistem Pencatatan, Rekapitulasi & Pelaporan Program DBD',
  heroDescription:
    'Akses statistik target dan capaian program, peta sebaran kasus antar wilayah, serta dokumentasi kegiatan lapangan.',
  heroPrimaryCta: 'Buka Form Login Sistem',
  heroSecondaryCta: 'Lihat Dasboard',
  heroStatusPrefix: 'Menu Radial Aktif:',
  heroStatusSuffix: 'Navigasi Cepat',
  radialHubTitle: 'SIPANTAU-DCM',
  radialNodes: {
    login: { label: 'Login', sublabel: 'Masuk ke Sistem' },
    standar: { label: 'Standar Program', sublabel: 'Acuan Kemenkes' },
    dasboard: { label: 'Dasboard', sublabel: 'Statistik & Peta' },
    program: { label: 'Program & Kegiatan', sublabel: 'Galeri Lapangan' },
    berita: { label: 'Berita & Informasi', sublabel: 'Info Terkini' },
  },
  standarTitle: 'Standar Program Pengendalian DBD, Chikungunya & Malaria',
  standarSubtitle:
    'Pedoman baku indikator kinerja surveilans epidemiologi, tata laksana klinis, dan pengendalian vektor Kementerian Kesehatan RI.',
  standarCards: [
    {
      title: 'DBD · Incidence Rate (IR)',
      metric: '< 49 / 100.000',
      description:
        'Angka kesakitan tahunan per 100.000 penduduk sebagai ambang pengendalian kasus wilayah.',
    },
    {
      title: 'DBD · Case Fatality Rate (CFR)',
      metric: '< 1,0%',
      description:
        'Persentase kematian di antara kasus DBD terkonfirmasi melalui deteksi dini dan rujukan cepat.',
    },
    {
      title: 'DBD & Chikungunya · Angka Bebas Jentik (ABJ)',
      metric: '≥ 95,0%',
      description:
        'Minimal 95% rumah diperiksa bebas jentik Aedes aegypti / albopictus melalui PSN 3M Plus.',
    },
    {
      title: 'DBD & Chikungunya · Respon PE 1x24 Jam',
      metric: '100% Kasus',
      description:
        'Penyelidikan Epidemiologi radius 100 meter (minimal 20 rumah) dilaksanakan segera setelah laporan KDRS.',
    },
    {
      title: 'Chikungunya · Pemeriksaan IgM / PCR',
      metric: '100% Suspek',
      description:
        'Konfirmasi serologi IgM atau PCR pada klaster suspek demam akut disertai nyeri sendi (artralgia).',
    },
    {
      title: 'Malaria · Annual Parasite Incidence (API)',
      metric: '< 1 / 1.000',
      description:
        'Angka kesakitan tahunan malaria terkonfirmasi per 1.000 penduduk sebagai indikator eliminasi wilayah.',
    },
    {
      title: 'Malaria · Konfirmasi Lab (RDT / Mikroskopis)',
      metric: '100% Suspek',
      description:
        'Setiap suspek malaria wajib diperiksa dengan RDT atau sediaan darah mikroskopis sebelum pengobatan.',
    },
    {
      title: 'Malaria · Cakupan Pengobatan Standar (ACT)',
      metric: '100% Positif',
      description:
        'Pemberian Obat Anti Malaria standar (ACT) sesuai spesies Plasmodium dan pemantauan hingga sembuh.',
    },
  ],
  footerLeft:
    'SIPANTAU-DCM · Sistem Informasi Pencatatan & Pelaporan Program DBD, Chikungunya & Malaria',
  footerRight: 'Manajemen Kesehatan Kabupaten Garut',
};

export const DEFAULT_TOP_HEADER_SETTINGS: TopHeaderSettings = {
  logoSizePx: 48,
  profileFontSizePx: 18,
  headerHeightPx: 72,
  accountFontSizePx: 12,
  logoutFontSizePx: 12,
  logoWhiteBg: false,
  bgColor: '#ffffff',
  bgPresetId: 'clean-white',
  autoRemoveBgOnUpload: true,
  bgRemovalTolerance: 38,
};

export const DEFAULT_TYPOGRAPHY_SETTINGS: TypographySettings = {
  presetId: 'jakarta-dm',
  baseFontSizePx: 16,
  headingScale: 'standard',
  densityMode: 'standard',
  fontWeightMode: 'normal',
};

export const EPUS_TYPOGRAPHY_PRESET_CONFIG: TypographySettings = {
  presetId: 'epus-infokes',
  baseFontSizePx: 14,
  headingScale: 'compact',
  densityMode: 'epus-compact',
  fontWeightMode: 'medium',
};

export const DEFAULT_LOGIN_FORM_SETTINGS: LoginFormSettings = {
  modalTitle: 'Masuk ke Sistem',
  modalSubtitle: 'SIPANTAU-DCM · Dinkes, Puskesmas & Rumah Sakit',
  usernameLabel: 'Username (Kode Faskes / Admin) atau Email',
  usernamePlaceholder: 'Masukkan username atau email',
  passwordLabel: 'Kata Sandi',
  passwordPlaceholder: 'Masukkan kata sandi',
  portalChoiceLabel: 'Pilih Portal Tujuan',
  portalDinkesLabel: 'Portal Dinkes',
  portalPuskesmasLabel: 'Portal Puskesmas',
  portalRsLabel: 'Portal Rumah Sakit',
  submitButtonLabel: 'Masuk ke Sistem',
  forgotPasswordLinkLabel: 'Lupa Password?',
  forgotPasswordTitle: 'Reset Kata Sandi',
  forgotPasswordEmailLabel: 'Alamat Email Terdaftar',
  forgotPasswordEmailPlaceholder: 'Masukkan alamat email akun',
  forgotPasswordSubmitLabel: 'Kirim Link Reset Password',
  backToLoginLabel: 'Kembali ke Login',
};

export const DEFAULT_DINKES_PAGE_SETTINGS: DinkesPageSettings = {
  sidebarBrandTitle: 'SIPANTAU-DCM',
  sidebarFooterText: 'Surveilans DBD · Kab. Garut',
  navDashboard: 'Ringkasan Program',
  navRoomPuskesmas: 'Room Puskesmas',
  navCases: 'Data Kasus & Input',
  navMonitoring: 'Monitoring Kasus',
  navRecap: 'Rekapitulasi Wilayah',
  navVector: 'PE & Kontrol Vektor',
  navExport: 'Ekspor Laporan (Excel & PDF)',
  navPuskesmasList: 'Daftar Nama Puskesmas',
  navDinkesProfile: 'Profil Dinkes',
  navMaster: 'Master Wilayah & Akun',
  navSettings: 'Settings System',
  headerProfileTitle: 'DINKES KAB. GARUT',
  headerSubtitlePrefix: 'Program DBD',
  headerRoleLabel: 'Dinas Kesehatan',
  logoutButtonLabel: 'Keluar',
  dashBannerTitle: 'Ringkasan Surveilans DBD Jawa Barat',
  dashBannerSubtitle: '',
  dashBtnExcel: 'Ekspor Excel',
  dashBtnPdf: 'Cetak PDF',
  dashBtnNewCase: 'Catat Kasus Baru',
  dashAlertPrefix: 'Terdapat',
  dashAlertSuffix:
    'laporan kasus baru dari Puskesmas yang menunggu verifikasi Dinkes.',
  dashAlertAction: 'Tinjau di Daftar Kasus',
  dashKpi1Title: 'Total Kasus Tercatat',
  dashKpi1Caption: 'Populasi cakupan:',
  dashKpi2Title: 'Incidence Rate (IR per 100.000)',
  dashKpi2Caption: 'Standar Kemenkes: < 49 per 100.000 penduduk',
  dashKpi3Title: 'Case Fatality Rate (CFR)',
  dashKpi3Caption: 'Target program nasional: CFR < 1,0%',
  dashKpi4Title: 'Cakupan PE & Rata-rata ABJ',
  dashKpi4CaptionSuffix: 'kasus telah dilakukan PE',
  dashTrendTitle: 'Tren Kasus Bulanan Tahun 2026',
  dashTrendSubtitle:
    'Distribusi berdasarkan tanggal mulai sakit (onset) pasien',
  dashDiagTitle: 'Komposisi Diagnosis Klinis',
  dashDiagSubtitle:
    'Klasifikasi klinis pasien tercatat pada periode aktif',
  dashVerifiedLabel: 'Terverifikasi Dinkes',
  dashRecapTitle: 'Rekap Kasus Tertinggi per Kab/Kota',
  dashRecapSubtitle: 'Urutan berdasarkan jumlah kasus dan Incidence Rate',
  dashRecapAction: 'Lihat Semua',
  dashRecentTitle: 'Laporan Kasus Terbaru',
  dashRecentSubtitle:
    'Klik baris untuk melihat detail klinis dan status verifikasi',
  dashRecentAction: 'Kelola Data Kasus',
  roomTitle: 'Room Puskesmas Kab. Garut',
  roomSubtitle: '',
  roomBadgeSuffix: 'Puskesmas Garut',
  roomSearchPlaceholder:
    'Cari nama Puskesmas, kode Kemenkes, atau kecamatan...',
  casesTitle: 'Data Pencatatan Kasus DBD',
  casesSubtitle: '',
  casesBtnExcel: 'Ekspor Excel',
  casesBtnPdf: 'Cetak PDF',
  casesBtnAdd: 'Tambah Kasus DBD',
  casesSearchPlaceholder: 'Cari pasien, NIK, desa...',
  recapTitle: 'Rekapitulasi Kasus DBD Jawa Barat',
  recapSubtitle: '',
  recapBtnExcel: 'Ekspor Excel',
  recapBtnPdf: 'Cetak PDF',
  recapChartTitle: 'Perbandingan Beban Kasus & Incidence Rate Wilayah',
  recapChartSubtitle:
    'Menampilkan proporsi jumlah kasus terhadap wilayah dengan kasus tertinggi',
  vectorTitle: 'Penyelidikan Epidemiologi (PE) & Kontrol Vektor',
  vectorSubtitle: '',
  vectorKpi1Title: 'Belum Dilakukan PE',
  vectorKpi1Caption: 'kasus tercatat',
  vectorKpi2Title: 'ABJ Gabungan Lapangan',
  vectorKpi2Caption: 'rumah diperiksa',
  vectorKpi3Title: 'Intervensi Fogging Fokus',
  vectorKpi3Caption: 'Lokasi kasus ditindaklanjuti',
  vectorKpi4Title: 'Larvasidasi & PSN 3M Plus',
  vectorKpi4Caption: 'Titik abatisasi dan pemberdayaan kader',
  exportTitle: 'Ekspor Laporan Program DBD',
  exportSubtitle: '',
  exportConfigTitle: 'Konfigurasi Ekspor Workbook',
  exportConfigSubtitle: '',
  exportPreviewTitle: 'Pratinjau Data Rekapitulasi Ekspor',
  exportTitimangsaTitle: 'Pratinjau Titimangsa Cetak Laporan PDF',
  exportTitimangsaSubtitle:
    'Otomatis terisi dari Profil Unit Puskesmas & Profil Akun Petugas',
  pkmListTitle: 'Daftar Puskesmas Kab. Garut & Kode Kemenkes RI',
  pkmListSubtitle: '',
  pkmListKpi1Title: 'Puskesmas Terdaftar',
  pkmListKpi2Title: 'Kecamatan Terjangkau',
  pkmListKpi3Title: 'Berkode Resmi Kemenkes RI',
  pkmListAddTitle: 'Tambah Daftar Puskesmas',
  pkmListTableTitle: 'List Nama Puskesmas Terdaftar',
  pkmListTableSubtitle:
    'lengkap dengan Kode Registrasi Resmi Kemenkes RI.',
  masterTitle: 'Master Wilayah Jawa Barat & Akun',
  masterSubtitle: '',
  masterResetBtn: 'Reset ke Data Awal',
  masterStat1Title: 'Provinsi Induk',
  masterStat2Title: 'Kabupaten / Kota',
  masterStat3Title: 'Kecamatan Terdaftar',
  masterStat4Title: 'Desa & Kelurahan',
  masterDocTitle: 'Dokumen & Modul Master Wilayah Kabupaten Garut',
  masterDocSubtitle:
    'Hierarki resmi wilayah administrasi berjenjang Provinsi Jawa Barat → Kabupaten Garut → Kecamatan → Desa/Kelurahan yang terintegrasi secara nasional.',
  masterRincianTitle:
    'Daftar Rincian Wilayah Administrasi Kabupaten Garut (Per Kecamatan)',
  masterRincianSubtitle:
    'Update resmi Kemendagri & Disdukcapil: 42 Kecamatan · 21 Kelurahan · 421 Desa (Total 442 Wilayah Administrasi).',
  masterKabTitle: 'Daftar Kabupaten / Kota',
  masterKabSubtitle:
    'Klik Ubah untuk memperbarui proyeksi jumlah penduduk tingkat Kabupaten/Kota',
  masterKecAddTitle: 'Tambah Kecamatan Jawa Barat',
  masterKecListTitle: 'Data Kecamatan',
  masterKecListSubtitle:
    'Breakdown Kecamatan per Kabupaten/Kota untuk pemetaan IR',
  masterKelAddTitle: 'Tambah Desa / Kelurahan',
  masterKelListTitle: 'Breakdown Desa & Kelurahan Kabupaten Garut',
  masterKelListSubtitle:
    'Tersinkronisasi langsung dengan Halaman Wilayah Kerja Puskesmas (Jenis, Puskesmas Pembina, Sasaran & Jumlah Penduduk)',
  masterAccAddTitle: 'Tambah Akun Petugas Puskesmas Garut',
  masterAccListTitle: 'Daftar Akun Terdaftar',
  masterAccListSubtitle:
    'Akun Puskesmas Garut memakai Username = Kode Puskesmas & Sandi standar: Puskesmas2026',
  instansiNama: 'Dinas Kesehatan Kabupaten Garut',
  instansiKode: '3205',
  tingkatWilayah: 'Kabupaten Garut, Jawa Barat',
  kepalaDinkesNama: 'dr. Hj. Leli Yuliani, MM',
  kepalaDinkesNip: '19760815 200501 2 008',
  kepalaDinkesPangkat: 'Pembina Utama Muda (IV/c)',
  kabidP2pNama: 'Asep Surachman, SKM., M.KM',
  kabidP2pNip: '19780512 200312 1 004',
  kabidP2pJabatan: 'Kepala Bidang Pencegahan & Pengendalian Penyakit (P2P)',
  subKoordNama: 'dr. Hendra Wijaya, M.Epid',
  subKoordNip: '19820419 201001 1 007',
  subKoordJabatan: 'Sub-Koordinator P2PM & Penyakit Tular Vektor',
  programerNama: 'Rizky Nurul Hakim, SKM',
  programerNip: '19910722 201903 1 005',
  programerJabatan: 'Programer Pengelola DBD, Chikungunya & Malaria',
  programerPhone: '0812-2345-3205',
  programerList: [
    {
      id: 'prog-1',
      nama: 'Rizky Nurul Hakim, SKM',
      nip: '19910722 201903 1 005',
      jabatan: 'Programer Pengelola DBD, Chikungunya & Malaria',
      phone: '0812-2345-3205',
    },
  ],
  alamatKantor: 'Jl. Proklamasi No. 11, Jayaraga, Kec. Tarogong Kidul, Kabupaten Garut, Jawa Barat 44151',
  teleponKantor: '(0262) 233174',
  hotlineDbd: '0811-2002-3205',
  emailResmi: 'dinkes@garutkab.go.id',
  websiteResmi: 'https://dinkes.garutkab.go.id',
  visiMisi: 'Mewujudkan Garut Sehat, Mandiri, dan Tanggap terhadap Pengendalian Penyakit Menular Arbovirosis melalui Penguatan Surveilans Terintegrasi dan Pemberdayaan Masyarakat.',
};

export const DEFAULT_PUSKESMAS_PAGE_SETTINGS: PuskesmasPageSettings = {
  sidebarBrandTitle: 'SIPANTAU-DCM',
  sidebarFooterText: 'Surveilans DBD · Kab. Garut',
  navDashboard: 'Ringkasan Program',
  navCases: 'Data Kasus & Input',
  navMonitoring: 'Monitoring Kasus',
  navRecap: 'Rekapitulasi Wilayah',
  navVector: 'PE & Kontrol Vektor',
  navExport: 'Ekspor Laporan (Excel & PDF)',
  navProfile: 'Profil Unit, Akun & Sandi',
  headerProfileTitleOverride: '',
  headerSubtitlePrefix: 'Kode ',
  headerRoleLabel: 'Unit Puskesmas',
  logoutButtonLabel: 'Keluar',
  homeButtonLabel: 'Home',
  dashBannerTitlePrefix: 'Monitoring Kasus & PE',
  dashBannerSubtitle: '',
  dashBtnExcel: 'Ekspor Excel',
  dashBtnPdf: 'Cetak PDF',
  dashBtnNewCase: 'Catat Kasus Baru',
  dashAlertPrefix: 'Ada',
  dashAlertSuffix:
    'laporan kasus yang memerlukan perbaikan data sesuai catatan Dinkes.',
  dashAlertAction: 'Tinjau di Daftar Kasus',
  dashKpi1Title: 'Total Kasus Tercatat',
  dashKpi1Caption: 'Populasi cakupan:',
  dashKpi2Title: 'Incidence Rate (IR per 100.000)',
  dashKpi2Caption: 'Standar Kemenkes: < 49 per 100.000 penduduk',
  dashKpi3Title: 'Case Fatality Rate (CFR)',
  dashKpi3Caption: 'Target program nasional: CFR < 1,0%',
  dashKpi4Title: 'Cakupan PE & Rata-rata ABJ',
  dashKpi4CaptionSuffix: 'kasus telah dilakukan PE',
  dashTrendTitle: 'Tren Kasus Bulanan Tahun 2026',
  dashTrendSubtitle:
    'Distribusi berdasarkan tanggal mulai sakit (onset) pasien',
  dashDiagTitle: 'Komposisi Diagnosis Klinis',
  dashDiagSubtitle:
    'Klasifikasi klinis pasien tercatat pada periode aktif',
  dashVerifiedLabel: 'Terverifikasi Dinkes',
  dashRecapTitle: 'Rekap Kasus per Desa / Kelurahan Binaan',
  dashRecapSubtitle: 'Urutan berdasarkan jumlah kasus dan Incidence Rate',
  dashRecapAction: 'Lihat Semua',
  dashRecentTitle: 'Laporan Kasus Terbaru',
  dashRecentSubtitle:
    'Klik baris untuk melihat detail klinis dan status verifikasi',
  dashRecentAction: 'Kelola Data Kasus',
  casesTitle: 'Data Pencatatan Kasus DBD',
  casesSubtitle: '',
  casesBtnExcel: 'Ekspor Excel',
  casesBtnPdf: 'Cetak PDF',
  casesBtnAdd: 'Tambah Kasus DBD',
  casesSearchPlaceholder: 'Cari pasien, NIK, desa...',
  recapTitle: 'Rekapitulasi Kasus DBD Jawa Barat',
  recapSubtitle: '',
  recapBtnExcel: 'Ekspor Excel',
  recapBtnPdf: 'Cetak PDF',
  recapChartTitle: 'Perbandingan Beban Kasus & Incidence Rate Wilayah',
  recapChartSubtitle:
    'Menampilkan proporsi jumlah kasus terhadap wilayah dengan kasus tertinggi',
  vectorTitle: 'Penyelidikan Epidemiologi (PE) & Kontrol Vektor',
  vectorSubtitle: '',
  vectorKpi1Title: 'Belum Dilakukan PE',
  vectorKpi1Caption: 'kasus tercatat',
  vectorKpi2Title: 'ABJ Gabungan Lapangan',
  vectorKpi2Caption: 'rumah diperiksa',
  vectorKpi3Title: 'Intervensi Fogging Fokus',
  vectorKpi3Caption: 'Lokasi kasus ditindaklanjuti',
  vectorKpi4Title: 'Larvasidasi & PSN 3M Plus',
  vectorKpi4Caption: 'Titik abatisasi dan pemberdayaan kader',
  exportTitle: 'Ekspor Laporan Program DBD',
  exportSubtitle: '',
  exportConfigTitle: 'Konfigurasi Ekspor Workbook',
  exportConfigSubtitle: '',
  exportPreviewTitle: 'Pratinjau Data Rekapitulasi Ekspor',
  exportTitimangsaTitle: 'Pratinjau Titimangsa Cetak Laporan PDF',
  exportTitimangsaSubtitle:
    'Otomatis terisi dari Profil Unit Puskesmas & Profil Akun Petugas',
  profileTitle: 'Profil Unit Puskesmas & Akun',
  profileSubtitle: '',
  tabUnitTitle: 'Profil Puskesmas',
  tabUnitSubtitle: 'Identitas unit kerja & pimpinan',
  tabAccountTitle: 'Akun Petugas',
  tabAccountSubtitle: 'Pengaturan akun login & keamanan sandi',
  tabWilayahTitle: 'Wilayah Kerja',
  tabWilayahSubtitle: 'Daftar wilayah binaan & penduduk',
  cardUnitTitle: 'Profil Puskesmas',
  cardUnitSubtitle: '',
  cardAccountTitle: 'Akun Petugas',
  cardAccountSubtitle: '',
  cardPasswordTitle: 'Ubah Kata Sandi',
  cardPasswordSubtitle: '',
  cardWilayahTitle: 'Desa / Kelurahan Wilayah Kerja',
  cardWilayahSubtitle: '',
  cardAddWilayahTitle: 'Tambah Wilayah Kerja',
  btnSaveUnit: 'Simpan',
  btnSaveAccount: 'Simpan',
  btnUpdatePassword: 'Perbarui Sandi',
  btnAddWilayah: 'Tambah Wilayah',
};

export const DEFAULT_RS_PAGE_SETTINGS: RsPageSettings = {
  sidebarBrandTitle: 'SIPANTAU-DCM',
  sidebarFooterText: 'Surveilans DBD · Rumah Sakit',
  navDashboard: 'Ringkasan Program',
  navCases: 'Data Kasus & Input',
  navMonitoring: 'Monitoring Kasus',
  navRecap: 'Rekapitulasi Wilayah',
  navVector: 'PE & Kontrol Vektor',
  navExport: 'Ekspor Laporan (Excel & PDF)',
  navProfile: 'Profil RS, Akun & Sandi',
  headerProfileTitleOverride: '',
  headerSubtitlePrefix: 'Kode RS ',
  headerRoleLabel: 'Unit Rumah Sakit',
  logoutButtonLabel: 'Keluar',
  homeButtonLabel: 'Home',
  dashBannerTitlePrefix: 'Monitoring Kasus RS',
  dashBannerSubtitle: '',
  dashBtnExcel: 'Ekspor Excel',
  dashBtnPdf: 'Cetak PDF',
  dashBtnNewCase: 'Catat Kasus Baru',
  dashAlertPrefix: 'Ada',
  dashAlertSuffix:
    'laporan kasus yang memerlukan perbaikan data sesuai catatan Dinkes.',
  dashAlertAction: 'Tinjau di Daftar Kasus',
  dashKpi1Title: 'Total Kasus Tercatat',
  dashKpi1Caption: 'Populasi cakupan:',
  dashKpi2Title: 'Incidence Rate (IR per 100.000)',
  dashKpi2Caption: 'Standar Kemenkes: < 49 per 100.000 penduduk',
  dashKpi3Title: 'Case Fatality Rate (CFR)',
  dashKpi3Caption: 'Target program nasional: CFR < 1,0%',
  dashKpi4Title: 'Cakupan PE & Rata-rata ABJ',
  dashKpi4CaptionSuffix: 'kasus telah dilakukan PE',
  dashTrendTitle: 'Tren Kasus Bulanan Tahun 2026',
  dashTrendSubtitle:
    'Distribusi berdasarkan tanggal mulai sakit (onset) pasien',
  dashDiagTitle: 'Komposisi Diagnosis Klinis',
  dashDiagSubtitle:
    'Klasifikasi klinis pasien tercatat pada periode aktif',
  dashVerifiedLabel: 'Terverifikasi Dinkes',
  dashRecapTitle: 'Rekap Kasus per Kecamatan / Wilayah Pasien',
  dashRecapSubtitle: 'Urutan berdasarkan jumlah kasus dan Incidence Rate',
  dashRecapAction: 'Lihat Semua',
  dashRecentTitle: 'Laporan Kasus Terbaru',
  dashRecentSubtitle:
    'Klik baris untuk melihat detail klinis dan status verifikasi',
  dashRecentAction: 'Kelola Data Kasus',
  casesTitle: 'Data Pencatatan Kasus DBD',
  casesSubtitle: '',
  casesBtnExcel: 'Ekspor Excel',
  casesBtnPdf: 'Cetak PDF',
  casesBtnAdd: 'Tambah Kasus DBD',
  casesSearchPlaceholder: 'Cari pasien, NIK, desa...',
  recapTitle: 'Rekapitulasi Kasus DBD Jawa Barat',
  recapSubtitle: '',
  recapBtnExcel: 'Ekspor Excel',
  recapBtnPdf: 'Cetak PDF',
  recapChartTitle: 'Perbandingan Beban Kasus & Incidence Rate Wilayah',
  recapChartSubtitle:
    'Menampilkan proporsi jumlah kasus terhadap wilayah dengan kasus tertinggi',
  vectorTitle: 'Penyelidikan Epidemiologi (PE) & Kontrol Vektor',
  vectorSubtitle: '',
  vectorKpi1Title: 'Belum Dilakukan PE',
  vectorKpi1Caption: 'kasus tercatat',
  vectorKpi2Title: 'ABJ Gabungan Lapangan',
  vectorKpi2Caption: 'rumah diperiksa',
  vectorKpi3Title: 'Intervensi Fogging Fokus',
  vectorKpi3Caption: 'Lokasi kasus ditindaklanjuti',
  vectorKpi4Title: 'Larvasidasi & PSN 3M Plus',
  vectorKpi4Caption: 'Titik abatisasi dan pemberdayaan kader',
  exportTitle: 'Ekspor Laporan Program DBD',
  exportSubtitle: '',
  exportConfigTitle: 'Konfigurasi Ekspor Workbook',
  exportConfigSubtitle: '',
  exportPreviewTitle: 'Pratinjau Data Rekapitulasi Ekspor',
  exportTitimangsaTitle: 'Pratinjau Titimangsa Cetak Laporan PDF',
  exportTitimangsaSubtitle:
    'Otomatis terisi dari Profil Rumah Sakit & Profil Akun Petugas',
  profileTitle: 'Profil Rumah Sakit & Akun',
  profileSubtitle: '',
  tabUnitTitle: 'Profil Rumah Sakit',
  tabUnitSubtitle: 'Identitas rumah sakit & pimpinan',
  tabAccountTitle: 'Akun Petugas',
  tabAccountSubtitle: 'Pengaturan akun login & keamanan sandi',
  tabWilayahTitle: 'Wilayah Rujukan',
  tabWilayahSubtitle: 'Informasi wilayah layanan & populasi',
  cardUnitTitle: 'Profil Rumah Sakit',
  cardUnitSubtitle: '',
  cardAccountTitle: 'Akun Petugas',
  cardAccountSubtitle: '',
  cardPasswordTitle: 'Ubah Kata Sandi',
  cardPasswordSubtitle: '',
  cardWilayahTitle: 'Desa / Kelurahan Wilayah Rujukan',
  cardWilayahSubtitle: '',
  cardAddWilayahTitle: 'Tambah Wilayah Layanan',
  btnSaveUnit: 'Simpan',
  btnSaveAccount: 'Simpan',
  btnUpdatePassword: 'Perbarui Sandi',
  btnAddWilayah: 'Tambah Wilayah',
};

export const DEFAULT_SYSTEM_SETTINGS: SystemSettings = {
  themePresetId: 'kemenkes-emerald',
  typographyPresetId: 'jakarta-dm',
  typographySettings: DEFAULT_TYPOGRAPHY_SETTINGS,
  homeSettings: DEFAULT_HOME_SETTINGS,
  topHeaderSettings: DEFAULT_TOP_HEADER_SETTINGS,
  loginFormSettings: DEFAULT_LOGIN_FORM_SETTINGS,
  dinkesPageSettings: DEFAULT_DINKES_PAGE_SETTINGS,
  puskesmasPageSettings: DEFAULT_PUSKESMAS_PAGE_SETTINGS,
  rsPageSettings: DEFAULT_RS_PAGE_SETTINGS,
};

export function mergeSystemSettings(
  saved?: Partial<SystemSettings> | null
): SystemSettings {
  if (!saved || typeof saved !== 'object') {
    return DEFAULT_SYSTEM_SETTINGS;
  }

  const savedHome = saved.homeSettings;
  const savedHeader = saved.topHeaderSettings;
  const savedTypo = saved.typographySettings;
  const resolvedPresetId =
    TYPOGRAPHY_PRESETS.some(
      (t) => t.id === (savedTypo?.presetId || saved.typographyPresetId)
    ) && (savedTypo?.presetId || saved.typographyPresetId)
      ? (savedTypo?.presetId || saved.typographyPresetId)!
      : DEFAULT_SYSTEM_SETTINGS.typographyPresetId;

  const migratedBrandName =
    savedHome?.brandName === 'SISMONEV DBD' ||
    savedHome?.brandName === 'SIPANTAU-DC'
      ? DEFAULT_HOME_SETTINGS.brandName
      : savedHome?.brandName || DEFAULT_HOME_SETTINGS.brandName;
  const migratedHubTitle =
    savedHome?.radialHubTitle === 'SISMONEV DBD' ||
    savedHome?.radialHubTitle === 'SIPANTAU-DC'
      ? DEFAULT_HOME_SETTINGS.radialHubTitle
      : savedHome?.radialHubTitle || DEFAULT_HOME_SETTINGS.radialHubTitle;
  const migratedFooterLeft =
    savedHome?.footerLeft &&
    (savedHome.footerLeft.startsWith('SISMONEV DBD') ||
      savedHome.footerLeft.startsWith('SIPANTAU-DC'))
      ? DEFAULT_HOME_SETTINGS.footerLeft
      : savedHome?.footerLeft || DEFAULT_HOME_SETTINGS.footerLeft;
  const migratedFooterRight =
    savedHome?.footerRight === 'Navigasi AJAX · Manajemen Kesehatan Kabupaten Garut'
      ? DEFAULT_HOME_SETTINGS.footerRight
      : savedHome?.footerRight || DEFAULT_HOME_SETTINGS.footerRight;
  const migratedHeroDescription =
    savedHome?.heroDescription && savedHome.heroDescription.includes('secara 3D')
      ? DEFAULT_HOME_SETTINGS.heroDescription
      : savedHome?.heroDescription || DEFAULT_HOME_SETTINGS.heroDescription;
  const migratedHeroSecondaryCta =
    savedHome?.heroSecondaryCta === 'Lihat Dasboard 3D'
      ? DEFAULT_HOME_SETTINGS.heroSecondaryCta
      : savedHome?.heroSecondaryCta || DEFAULT_HOME_SETTINGS.heroSecondaryCta;
  const migratedDasboardSublabel =
    savedHome?.radialNodes?.dasboard?.sublabel === 'Statistik & Peta 3D'
      ? DEFAULT_HOME_SETTINGS.radialNodes.dasboard.sublabel
      : savedHome?.radialNodes?.dasboard?.sublabel ||
        DEFAULT_HOME_SETTINGS.radialNodes.dasboard.sublabel;

  const migratedStandarNavLabel =
    !savedHome?.navStandarLabel || savedHome.navStandarLabel === 'Standar DBD'
      ? DEFAULT_HOME_SETTINGS.navStandarLabel
      : savedHome.navStandarLabel;
  const migratedStandarNodeLabel =
    !savedHome?.radialNodes?.standar?.label ||
    savedHome.radialNodes.standar.label === 'Standar DBD'
      ? DEFAULT_HOME_SETTINGS.radialNodes.standar.label
      : savedHome.radialNodes.standar.label;
  const migratedStandarTitle =
    !savedHome?.standarTitle ||
    savedHome.standarTitle ===
      'Standar Program Pengendalian DBD Kementerian Kesehatan RI'
      ? DEFAULT_HOME_SETTINGS.standarTitle
      : savedHome.standarTitle;
  const migratedStandarSubtitle =
    !savedHome?.standarSubtitle ||
    savedHome.standarSubtitle.includes('Demam Berdarah Dengue di tingkat Puskesmas')
      ? DEFAULT_HOME_SETTINGS.standarSubtitle
      : savedHome.standarSubtitle;

  return {
    themePresetId:
      THEME_PRESETS.some((t) => t.id === saved.themePresetId) &&
      saved.themePresetId
        ? saved.themePresetId
        : DEFAULT_SYSTEM_SETTINGS.themePresetId,
    typographyPresetId: resolvedPresetId,
    typographySettings: {
      ...DEFAULT_TYPOGRAPHY_SETTINGS,
      ...(savedTypo || {}),
      presetId: resolvedPresetId,
    },
    homeSettings: {
      ...DEFAULT_HOME_SETTINGS,
      ...(savedHome || {}),
      navStandarLabel: migratedStandarNavLabel,
      brandName: migratedBrandName,
      brandLogoUrl: savedHome?.brandLogoUrl ?? DEFAULT_HOME_SETTINGS.brandLogoUrl,
      brandLogoStyle: {
        ...DEFAULT_BRAND_LOGO_STYLE,
        ...(savedHome?.brandLogoStyle || {}),
      },
      headerHeightPx:
        typeof savedHome?.headerHeightPx === 'number'
          ? savedHome.headerHeightPx
          : DEFAULT_HOME_SETTINGS.headerHeightPx,
      partnerLogoStyle: {
        ...DEFAULT_PARTNER_LOGO_STYLE,
        ...(savedHome?.partnerLogoStyle || {}),
      },
      heroDescription: migratedHeroDescription,
      heroSecondaryCta: migratedHeroSecondaryCta,
      radialHubTitle: migratedHubTitle,
      standarTitle: migratedStandarTitle,
      standarSubtitle: migratedStandarSubtitle,
      footerLeft: migratedFooterLeft,
      footerRight: migratedFooterRight,
      partnerLogos: Array.isArray(savedHome?.partnerLogos)
        ? savedHome.partnerLogos
        : DEFAULT_HOME_SETTINGS.partnerLogos,
      radialNodes: {
        login: {
          ...DEFAULT_HOME_SETTINGS.radialNodes.login,
          ...(savedHome?.radialNodes?.login || {}),
        },
        standar: {
          ...DEFAULT_HOME_SETTINGS.radialNodes.standar,
          ...(savedHome?.radialNodes?.standar || {}),
          label: migratedStandarNodeLabel,
        },
        dasboard: {
          ...DEFAULT_HOME_SETTINGS.radialNodes.dasboard,
          ...(savedHome?.radialNodes?.dasboard || {}),
          sublabel: migratedDasboardSublabel,
        },
        program: {
          ...DEFAULT_HOME_SETTINGS.radialNodes.program,
          ...(savedHome?.radialNodes?.program || {}),
        },
        berita: {
          ...DEFAULT_HOME_SETTINGS.radialNodes.berita,
          ...(savedHome?.radialNodes?.berita || {}),
        },
      },
      standarCards:
        Array.isArray(savedHome?.standarCards) &&
        savedHome.standarCards.length >= 8
          ? savedHome.standarCards
          : DEFAULT_HOME_SETTINGS.standarCards,
    },
    topHeaderSettings: {
      ...DEFAULT_TOP_HEADER_SETTINGS,
      ...(savedHeader || {}),
    },
    loginFormSettings: {
      ...DEFAULT_LOGIN_FORM_SETTINGS,
      ...(saved.loginFormSettings || {}),
      modalSubtitle:
        !saved.loginFormSettings?.modalSubtitle ||
        saved.loginFormSettings.modalSubtitle.startsWith('SIPANTAU-DC ·') ||
        saved.loginFormSettings.modalSubtitle.startsWith('SISMONEV DBD')
          ? DEFAULT_LOGIN_FORM_SETTINGS.modalSubtitle
          : saved.loginFormSettings.modalSubtitle,
    },
    dinkesPageSettings: {
      ...DEFAULT_DINKES_PAGE_SETTINGS,
      ...(saved.dinkesPageSettings || {}),
      programerList:
        Array.isArray(saved.dinkesPageSettings?.programerList)
          ? saved.dinkesPageSettings.programerList
          : saved.dinkesPageSettings?.programerNama
            ? [
                {
                  id: 'prog-1',
                  nama: saved.dinkesPageSettings.programerNama,
                  nip: saved.dinkesPageSettings.programerNip || '',
                  jabatan:
                    saved.dinkesPageSettings.programerJabatan ||
                    'Programer Pengelola DBD, Chikungunya & Malaria',
                  phone: saved.dinkesPageSettings.programerPhone || '',
                },
              ]
            : DEFAULT_DINKES_PAGE_SETTINGS.programerList,
      sidebarBrandTitle:
        !saved.dinkesPageSettings?.sidebarBrandTitle ||
        saved.dinkesPageSettings.sidebarBrandTitle === 'SISMONEV DBD' ||
        saved.dinkesPageSettings.sidebarBrandTitle === 'SIPANTAU-DC'
          ? DEFAULT_DINKES_PAGE_SETTINGS.sidebarBrandTitle
          : saved.dinkesPageSettings.sidebarBrandTitle,
    },
    puskesmasPageSettings: {
      ...DEFAULT_PUSKESMAS_PAGE_SETTINGS,
      ...(saved.puskesmasPageSettings || {}),
      sidebarBrandTitle:
        !saved.puskesmasPageSettings?.sidebarBrandTitle ||
        saved.puskesmasPageSettings.sidebarBrandTitle === 'SISMONEV DBD' ||
        saved.puskesmasPageSettings.sidebarBrandTitle === 'SIPANTAU-DC'
          ? DEFAULT_PUSKESMAS_PAGE_SETTINGS.sidebarBrandTitle
          : saved.puskesmasPageSettings.sidebarBrandTitle,
    },
    rsPageSettings: {
      ...DEFAULT_RS_PAGE_SETTINGS,
      ...(saved.rsPageSettings || {}),
      sidebarBrandTitle:
        !saved.rsPageSettings?.sidebarBrandTitle ||
        saved.rsPageSettings.sidebarBrandTitle === 'SISMONEV DBD' ||
        saved.rsPageSettings.sidebarBrandTitle === 'SIPANTAU-DC'
          ? DEFAULT_RS_PAGE_SETTINGS.sidebarBrandTitle
          : saved.rsPageSettings.sidebarBrandTitle,
    },
  };
}
