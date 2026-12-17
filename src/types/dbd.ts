export type UserRole = 'dinkes' | 'puskesmas' | 'rumah_sakit';

export interface UserAccount {
  id: string;
  username?: string;
  name: string;
  email: string;
  password: string;
  role: UserRole;
  canSwitchPortal?: boolean;
  unitName: string;
  puskesmasId?: string;
  kecamatanId?: string;
  kabupatenKotaId?: string;
  nip: string;
  phone: string;
  hasLinkedEmail?: boolean;
}

export interface MediaContentItem {
  id: string;
  type: 'program' | 'berita';
  title: string;
  subtitle: string;
  description: string;
  imageUrl: string;
  date: string;
  author: string;
}

export interface KabupatenKota {
  id: string;
  code: string;
  name: string;
  type: 'Kabupaten' | 'Kota';
  population: number;
}

export interface Kecamatan {
  id: string;
  code: string;
  name: string;
  kabupatenKotaId: string;
  population: number;
}

export interface Puskesmas {
  id: string;
  code: string;
  kodeKemenkes?: string;
  name: string;
  kabupatenKotaId: string;
  kecamatanId: string;
  address: string;
  kepalaPuskesmas: string;
  nipKepalaPuskesmas?: string;
  kategori?: string;
  phone?: string;
  emailUnit?: string;
  facilityType?: 'puskesmas' | 'rs_klinik';
}

export interface Kelurahan {
  id: string;
  code: string;
  name: string;
  jenis: 'Desa' | 'Kelurahan';
  provinsiCode?: string;
  provinsiName?: string;
  kabupatenKotaId: string;
  kecamatanId: string;
  puskesmasId: string;
  population: number;
  sasaran?: number;
}

export type CaseCategory = 'Dengue' | 'Chikungunya' | 'Malaria';
export type DiagnosisType = 'DD' | 'DBD' | 'SSD' | 'Suspek';
export type ChikungunyaDiagnosisType =
  | 'Suspek Chikungunya'
  | 'Probable Chikungunya'
  | 'Konfirmasi Chikungunya';
export type MalariaDiagnosisType =
  | 'Suspek Malaria'
  | 'Malaria Falsiparum'
  | 'Malaria Vivax'
  | 'Malaria Ovale'
  | 'Malaria Malariae'
  | 'Malaria Knowlesi';
export type MalariaMicroscopyStatus =
  | 'Belum Diperiksa'
  | 'Negatif'
  | 'Positif P. falciparum'
  | 'Positif P. vivax'
  | 'Positif Mix';

export interface CategoryDiagnoses {
  dengue?: DiagnosisType;
  chikungunya?: ChikungunyaDiagnosisType;
  malaria?: MalariaDiagnosisType;
}

export interface DailyMonitoringEntry {
  id: string;
  tanggalPantau: string;
  hariKe: number;
  suhuTubuh: number;
  trombosit?: number;
  kondisiKlinis: 'Membaik' | 'Stabil' | 'Perlu Perhatian' | 'Kritis';
  catatan?: string;
  petugasNama: string;
  createdAt: string;
}

export type OutcomeStatus = 'Dirawat' | 'Sembuh' | 'Meninggal';
export type VerificationStatus = 'Menunggu Verifikasi' | 'Terverifikasi' | 'Perlu Revisi';
export type LabTestStatus = 'Positif' | 'Negatif' | 'Belum Diperiksa';
export type TindakLanjutType = 'PSN 3M Plus' | 'Larvasidasi' | 'Fogging Fokus' | 'Penyuluhan';
export type AgeGroup =
  | '< 1 Tahun'
  | '1 - 4 Tahun'
  | '5 - 14 Tahun'
  | '15 - 44 Tahun'
  | '> 44 Tahun';

export interface LabResult {
  trombosit: number;
  hematokrit: number;
  ns1: LabTestStatus;
  igmIgg: LabTestStatus;
  chikungunyaIgm?: LabTestStatus;
  chikungunyaPcr?: LabTestStatus;
  malariaRdt?: LabTestStatus;
  malariaMikroskopis?: MalariaMicroscopyStatus;
}

export interface PeSuspectContact {
  id: string;
  nama: string;
  nik?: string;
  nikBelumDiketahui?: boolean;
  tanggalLahir?: string;
  umur: number;
  kelompokUsia?: AgeGroup;
  jenisKelamin: 'L' | 'P';
  hubunganAlamat: string;
  gejala: string;
  statusUji: 'Demam' | 'Suspek' | 'Positif NS1/IgM' | 'Negatif';
  locked?: boolean;
}

export interface PeHouseInspection {
  id: string;
  namaKk: string;
  noKk: string;
  noKkBelumDiketahui?: boolean;
  kontainerDiperiksa: number;
  kontainerPositif: number;
  jenisTpaPositif: string[];
  statusJentik: 'Positif Jentik' | 'Negatif Jentik';
  isRumahIndeks?: boolean;
}

export interface PeVectorData {
  statusPe: 'Sudah PE' | 'Belum PE';
  tanggalPe?: string;
  rumahDiperiksa: number;
  rumahPositifJentik: number;
  abj: number;
  tindakLanjut: TindakLanjutType[];
  kepalaKeluarga?: string;
  noKk?: string;
  noKkBelumDiketahui?: boolean;
  petugasPe?: string;
  jumlahPenderitaDemam?: number;
  jumlahSuspekTambahan?: number;
  kontainerDiperiksa?: number;
  kontainerPositif?: number;
  hi?: number;
  ci?: number;
  bi?: number;
  jenisTpaPositif?: string[];
  daftarSuspek?: PeSuspectContact[];
  daftarRumah?: PeHouseInspection[];
  kesimpulanPe?: string;
}

export interface DbdCase {
  id: string;
  noRegister: string;
  nik: string;
  nikBelumDiketahui?: boolean;
  namaPasien: string;
  tanggalLahir?: string;
  umur: number;
  kelompokUsia?: AgeGroup;
  jenisKelamin: 'L' | 'P';
  alamat: string;
  rt?: string;
  rw?: string;
  rtRw: string;
  noTelepon?: string;
  kabupatenKotaId: string;
  kecamatanId: string;
  kelurahanId: string;
  puskesmasId: string;
  statusPerawatan?: 'Rawat Jalan' | 'Rawat Inap';
  tipeFaskesPerawat?: 'Puskesmas DTP' | 'Rumah Sakit';
  faskesPerawatId?: string;
  faskesPerawat: string;
  tanggalSakit: string;
  tanggalMasukFaskes: string;
  tanggalLapor: string;
  isBackdate?: boolean;
  backdateProposedDate?: string;
  backdateReason?: string;
  backdateStatus?: 'Menunggu Persetujuan Dinkes' | 'Disetujui' | 'Ditolak';
  mingguEpidemiologi: number;
  tahun: number;
  caseCategories?: CaseCategory[];
  categoryDiagnoses?: CategoryDiagnoses;
  diagnosis: DiagnosisType;
  lab: LabResult;
  statusAkhir: OutcomeStatus;
  tanggalAkhirPemantauan?: string;
  monitoringStatus?: 'Aktif Dipantau' | 'Selesai Pemantauan' | 'Selesai Perawatan' | 'Dalam Perawatan';
  monitoringLogs?: DailyMonitoringEntry[];
  pe: PeVectorData;
  verificationStatus: VerificationStatus;
  verificationNote?: string;
  verifiedBy?: string;
  verifiedAt?: string;
  isKlbFlag: boolean;
  reportedByUserId: string;
  reportedByName: string;
  catatan?: string;
  createdAt: string;
  updatedAt: string;
}

export interface RegionalRecapRow {
  regionId: string;
  regionCode: string;
  regionName: string;
  parentName: string;
  population: number;
  totalKasus: number;
  ddCount: number;
  dbdCount: number;
  ssdCount: number;
  suspekCount: number;
  dirawatCount: number;
  sembuhCount: number;
  meninggalCount: number;
  irPer100k: number;
  cfrPercent: number;
  peDoneCount: number;
  pePercent: number;
  avgAbj: number;
  foggingCount: number;
  verifiedCount: number;
  pendingCount: number;
  revisionCount: number;
  alertLevel: 'Normal' | 'Waspada' | 'Prioritas Tinggi';
}

export type ActiveTab =
  | 'dashboard'
  | 'room_puskesmas'
  | 'cases'
  | 'monitoring'
  | 'recap'
  | 'vector'
  | 'export'
  | 'puskesmas_list'
  | 'dinkes_profile'
  | 'cms_program'
  | 'cms_berita'
  | 'master'
  | 'settings_system';

export type PublicSection = 'dasboard' | 'standar' | 'program' | 'berita';

export type ThemePresetId =
  | 'kemenkes-emerald'
  | 'epus-infokes'
  | 'serene-teal'
  | 'soft-sage'
  | 'ocean-med'
  | 'calm-lavender'
  | 'warm-coral-health';

export type TypographyPresetId =
  | 'jakarta-dm'
  | 'epus-infokes'
  | 'manrope-public'
  | 'outfit-jakarta'
  | 'nunito-clean'
  | 'source-clinical';

export type TypographyDensityMode = 'epus-compact' | 'standard' | 'relaxed';
export type TypographyHeadingScale = 'compact' | 'standard' | 'large';
export type TypographyWeightMode = 'normal' | 'medium';

export interface TypographySettings {
  presetId: TypographyPresetId;
  baseFontSizePx: number;
  headingScale: TypographyHeadingScale;
  densityMode: TypographyDensityMode;
  fontWeightMode: TypographyWeightMode;
}

export interface RadialNodeTextConfig {
  label: string;
  sublabel: string;
}

export interface StandarCardConfig {
  title: string;
  metric: string;
  description: string;
}

export interface PartnerLogoItem {
  id: string;
  name: string;
  imageUrl: string;
}

export interface HomeHeaderLogoStyleConfig {
  boxWidthPx: number;
  boxHeightPx: number;
  logoHeightPx: number;
  boxBgColor: string;
  boxBgTransparent: boolean;
  showBorder: boolean;
  borderColor: string;
  borderRadiusPx: number;
}

export interface HomeLandingSettings {
  brandName: string;
  brandLogoUrl: string;
  brandLogoStyle: HomeHeaderLogoStyleConfig;
  headerHeightPx: number;
  partnerLogoStyle: HomeHeaderLogoStyleConfig;
  navDasboardLabel: string;
  navStandarLabel: string;
  navProgramLabel: string;
  navBeritaLabel: string;
  navLoginLabel: string;
  partnerLogos: PartnerLogoItem[];
  heroKicker: string;
  heroTitle: string;
  heroDescription: string;
  heroPrimaryCta: string;
  heroSecondaryCta: string;
  heroStatusPrefix: string;
  heroStatusSuffix: string;
  radialHubTitle: string;
  radialNodes: {
    login: RadialNodeTextConfig;
    standar: RadialNodeTextConfig;
    dasboard: RadialNodeTextConfig;
    program: RadialNodeTextConfig;
    berita: RadialNodeTextConfig;
  };
  standarTitle: string;
  standarSubtitle: string;
  standarCards: StandarCardConfig[];
  footerLeft: string;
  footerRight: string;
}

export interface TopHeaderSettings {
  logoSizePx: number;
  profileFontSizePx: number;
  headerHeightPx: number;
  accountFontSizePx: number;
  logoutFontSizePx: number;
  logoWhiteBg: boolean;
  bgColor: string;
  bgPresetId: string;
  autoRemoveBgOnUpload: boolean;
  bgRemovalTolerance: number;
}

export interface LoginFormSettings {
  modalTitle: string;
  modalSubtitle: string;
  usernameLabel: string;
  usernamePlaceholder: string;
  passwordLabel: string;
  passwordPlaceholder: string;
  portalChoiceLabel: string;
  portalDinkesLabel: string;
  portalPuskesmasLabel: string;
  portalRsLabel: string;
  submitButtonLabel: string;
  forgotPasswordLinkLabel: string;
  forgotPasswordTitle: string;
  forgotPasswordEmailLabel: string;
  forgotPasswordEmailPlaceholder: string;
  forgotPasswordSubmitLabel: string;
  backToLoginLabel: string;
}

export interface DinkesPageSettings {
  sidebarBrandTitle: string;
  sidebarFooterText: string;
  navDashboard: string;
  navRoomPuskesmas: string;
  navCases: string;
  navMonitoring?: string;
  navRecap: string;
  navVector: string;
  navExport: string;
  navPuskesmasList: string;
  navMaster: string;
  navSettings: string;
  headerProfileTitle: string;
  headerSubtitlePrefix: string;
  headerRoleLabel: string;
  logoutButtonLabel: string;
  dashBannerTitle: string;
  dashBannerSubtitle: string;
  dashBtnExcel: string;
  dashBtnPdf: string;
  dashBtnNewCase: string;
  dashAlertPrefix: string;
  dashAlertSuffix: string;
  dashAlertAction: string;
  dashKpi1Title: string;
  dashKpi1Caption: string;
  dashKpi2Title: string;
  dashKpi2Caption: string;
  dashKpi3Title: string;
  dashKpi3Caption: string;
  dashKpi4Title: string;
  dashKpi4CaptionSuffix: string;
  dashTrendTitle: string;
  dashTrendSubtitle: string;
  dashDiagTitle: string;
  dashDiagSubtitle: string;
  dashVerifiedLabel: string;
  dashRecapTitle: string;
  dashRecapSubtitle: string;
  dashRecapAction: string;
  dashRecentTitle: string;
  dashRecentSubtitle: string;
  dashRecentAction: string;
  roomTitle: string;
  roomSubtitle: string;
  roomBadgeSuffix: string;
  roomSearchPlaceholder: string;
  casesTitle: string;
  casesSubtitle: string;
  casesBtnExcel: string;
  casesBtnPdf: string;
  casesBtnAdd: string;
  casesSearchPlaceholder: string;
  recapTitle: string;
  recapSubtitle: string;
  recapBtnExcel: string;
  recapBtnPdf: string;
  recapChartTitle: string;
  recapChartSubtitle: string;
  vectorTitle: string;
  vectorSubtitle: string;
  vectorKpi1Title: string;
  vectorKpi1Caption: string;
  vectorKpi2Title: string;
  vectorKpi2Caption: string;
  vectorKpi3Title: string;
  vectorKpi3Caption: string;
  vectorKpi4Title: string;
  vectorKpi4Caption: string;
  exportTitle: string;
  exportSubtitle: string;
  exportConfigTitle: string;
  exportConfigSubtitle: string;
  exportPreviewTitle: string;
  exportTitimangsaTitle: string;
  exportTitimangsaSubtitle: string;
  pkmListTitle: string;
  pkmListSubtitle: string;
  pkmListKpi1Title: string;
  pkmListKpi2Title: string;
  pkmListKpi3Title: string;
  pkmListAddTitle: string;
  pkmListTableTitle: string;
  pkmListTableSubtitle: string;
  masterTitle: string;
  masterSubtitle: string;
  masterResetBtn: string;
  masterStat1Title: string;
  masterStat2Title: string;
  masterStat3Title: string;
  masterStat4Title: string;
  masterDocTitle: string;
  masterDocSubtitle: string;
  masterRincianTitle: string;
  masterRincianSubtitle: string;
  masterKabTitle: string;
  masterKabSubtitle: string;
  masterKecAddTitle: string;
  masterKecListTitle: string;
  masterKecListSubtitle: string;
  masterKelAddTitle: string;
  masterKelListTitle: string;
  masterKelListSubtitle: string;
  masterAccAddTitle: string;
  masterAccListTitle: string;
  masterAccListSubtitle: string;
  navDinkesProfile?: string;
  instansiNama?: string;
  instansiKode?: string;
  tingkatWilayah?: string;
  kepalaDinkesNama?: string;
  kepalaDinkesNip?: string;
  kepalaDinkesPangkat?: string;
  kabidP2pNama?: string;
  kabidP2pNip?: string;
  kabidP2pJabatan?: string;
  subKoordNama?: string;
  subKoordNip?: string;
  subKoordJabatan?: string;
  programerNama?: string;
  programerNip?: string;
  programerJabatan?: string;
  programerPhone?: string;
  programerList?: DinkesProgramerEntry[];
  alamatKantor?: string;
  teleponKantor?: string;
  hotlineDbd?: string;
  emailResmi?: string;
  websiteResmi?: string;
  visiMisi?: string;
}

export interface DinkesProgramerEntry {
  id: string;
  nama: string;
  nip: string;
  jabatan: string;
  phone: string;
}

export interface PuskesmasPageSettings {
  sidebarBrandTitle: string;
  sidebarFooterText: string;
  navDashboard: string;
  navCases: string;
  navMonitoring?: string;
  navRecap: string;
  navVector: string;
  navExport: string;
  navProfile: string;
  headerProfileTitleOverride: string;
  headerSubtitlePrefix: string;
  headerRoleLabel: string;
  logoutButtonLabel: string;
  homeButtonLabel: string;
  dashBannerTitlePrefix: string;
  dashBannerSubtitle: string;
  dashBtnExcel: string;
  dashBtnPdf: string;
  dashBtnNewCase: string;
  dashAlertPrefix: string;
  dashAlertSuffix: string;
  dashAlertAction: string;
  dashKpi1Title: string;
  dashKpi1Caption: string;
  dashKpi2Title: string;
  dashKpi2Caption: string;
  dashKpi3Title: string;
  dashKpi3Caption: string;
  dashKpi4Title: string;
  dashKpi4CaptionSuffix: string;
  dashTrendTitle: string;
  dashTrendSubtitle: string;
  dashDiagTitle: string;
  dashDiagSubtitle: string;
  dashVerifiedLabel: string;
  dashRecapTitle: string;
  dashRecapSubtitle: string;
  dashRecapAction: string;
  dashRecentTitle: string;
  dashRecentSubtitle: string;
  dashRecentAction: string;
  casesTitle: string;
  casesSubtitle: string;
  casesBtnExcel: string;
  casesBtnPdf: string;
  casesBtnAdd: string;
  casesSearchPlaceholder: string;
  recapTitle: string;
  recapSubtitle: string;
  recapBtnExcel: string;
  recapBtnPdf: string;
  recapChartTitle: string;
  recapChartSubtitle: string;
  vectorTitle: string;
  vectorSubtitle: string;
  vectorKpi1Title: string;
  vectorKpi1Caption: string;
  vectorKpi2Title: string;
  vectorKpi2Caption: string;
  vectorKpi3Title: string;
  vectorKpi3Caption: string;
  vectorKpi4Title: string;
  vectorKpi4Caption: string;
  exportTitle: string;
  exportSubtitle: string;
  exportConfigTitle: string;
  exportConfigSubtitle: string;
  exportPreviewTitle: string;
  exportTitimangsaTitle: string;
  exportTitimangsaSubtitle: string;
  profileTitle: string;
  profileSubtitle: string;
  tabUnitTitle: string;
  tabUnitSubtitle: string;
  tabAccountTitle: string;
  tabAccountSubtitle: string;
  tabWilayahTitle: string;
  tabWilayahSubtitle: string;
  cardUnitTitle: string;
  cardUnitSubtitle: string;
  cardAccountTitle: string;
  cardAccountSubtitle: string;
  cardPasswordTitle: string;
  cardPasswordSubtitle: string;
  cardWilayahTitle: string;
  cardWilayahSubtitle: string;
  cardAddWilayahTitle: string;
  btnSaveUnit: string;
  btnSaveAccount: string;
  btnUpdatePassword: string;
  btnAddWilayah: string;
}

export type RsPageSettings = PuskesmasPageSettings;

export interface SystemSettings {
  themePresetId: ThemePresetId;
  typographyPresetId: TypographyPresetId;
  typographySettings: TypographySettings;
  homeSettings: HomeLandingSettings;
  topHeaderSettings: TopHeaderSettings;
  loginFormSettings: LoginFormSettings;
  dinkesPageSettings: DinkesPageSettings;
  puskesmasPageSettings: PuskesmasPageSettings;
  rsPageSettings: RsPageSettings;
}

export type SettingsSubMenu =
  | 'theme'
  | 'typography'
  | 'home'
  | 'dinkes_page'
  | 'puskesmas_page'
  | 'rs_page'
  | 'login_form'
  | 'header';

export type MasterSubMenu = 'wilayah' | 'akun';
