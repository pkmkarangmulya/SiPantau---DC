import { useState } from 'react';
import {
  Activity,
  Building2,
  ClipboardList,
  Eye,
  FileSpreadsheet,
  LayoutDashboard,
  MapPin,
  PanelTop,
  RotateCcw,
  Save,
} from 'lucide-react';
import { PuskesmasPageSettings } from '../types/dbd';
import { DEFAULT_PUSKESMAS_PAGE_SETTINGS } from '../utils/themeRegistry';

type PuskesmasSectionId =
  | 'header_sidebar'
  | 'dashboard'
  | 'cases'
  | 'recap'
  | 'vector'
  | 'export'
  | 'profile';

interface PuskesmasPageSettingsPanelProps {
  draft: PuskesmasPageSettings;
  saved: PuskesmasPageSettings;
  onChangeDraft: (next: PuskesmasPageSettings) => void;
  onSave: () => void;
  onResetToDefault: () => void;
  onCancel: () => void;
}

const SECTIONS: {
  id: PuskesmasSectionId;
  label: string;
  icon: typeof LayoutDashboard;
}[] = [
  { id: 'header_sidebar', label: 'Header & Sidebar', icon: PanelTop },
  { id: 'dashboard', label: 'Ringkasan Program', icon: LayoutDashboard },
  { id: 'cases', label: 'Data Kasus & Input', icon: ClipboardList },
  { id: 'recap', label: 'Rekapitulasi Wilayah', icon: MapPin },
  { id: 'vector', label: 'PE & Kontrol Vektor', icon: Activity },
  { id: 'export', label: 'Ekspor Laporan', icon: FileSpreadsheet },
  { id: 'profile', label: 'Profil Unit & Wilayah', icon: Building2 },
];

function FieldInput({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
}) {
  return (
    <div>
      <label className="block text-xs font-semibold text-slate-700 mb-1">
        {label}
      </label>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
      />
    </div>
  );
}

export function PuskesmasPageSettingsPanel({
  draft,
  saved,
  onChangeDraft,
  onSave,
  onResetToDefault,
  onCancel,
}: PuskesmasPageSettingsPanelProps) {
  const [activeSection, setActiveSection] =
    useState<PuskesmasSectionId>('header_sidebar');

  const isDirty = JSON.stringify(draft) !== JSON.stringify(saved);

  const setField = <K extends keyof PuskesmasPageSettings>(
    key: K,
    val: PuskesmasPageSettings[K]
  ) => {
    onChangeDraft({ ...draft, [key]: val });
  };

  return (
    <div className="space-y-5">
      {/* Action & Save Bar */}
      <div className="glass-panel rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h2 className="font-display text-lg font-bold text-kemenkes-950">
            Setting Halaman Puskesmas
          </h2>
          {isDirty && (
            <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-semibold">
              Belum Disimpan
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              onChangeDraft(DEFAULT_PUSKESMAS_PAGE_SETTINGS);
              onResetToDefault();
            }}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Standar</span>
          </button>
          {isDirty && (
            <button
              type="button"
              onClick={onCancel}
              className="px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
            >
              Batalkan
            </button>
          )}
          <button
            type="button"
            onClick={onSave}
            className="px-4 py-2 rounded-xl bg-kemenkes-700 hover:bg-kemenkes-800 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Simpan Halaman Puskesmas</span>
          </button>
        </div>
      </div>

      {/* Section Filter Pills */}
      <div className="glass-panel rounded-2xl p-3 flex flex-wrap items-center gap-2">
        {SECTIONS.map((sec) => {
          const Icon = sec.icon;
          const active = activeSection === sec.id;
          return (
            <button
              key={sec.id}
              type="button"
              onClick={() => setActiveSection(sec.id)}
              className={`px-3 py-2 rounded-xl border text-xs font-semibold transition-all flex items-center gap-1.5 whitespace-nowrap ${
                active
                  ? 'bg-kemenkes-700 text-white border-kemenkes-700 shadow-xs'
                  : 'bg-white hover:bg-kemenkes-50 border-slate-200 text-slate-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{sec.label}</span>
            </button>
          );
        })}
      </div>

      <div key={activeSection} className="ajax-view-enter space-y-5">
      {/* SECTION 1: HEADER & SIDEBAR */}
      {activeSection === 'header_sidebar' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          <div className="xl:col-span-5 glass-panel rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-1.5 text-xs font-bold text-kemenkes-900">
              <Eye className="w-4 h-4 text-kemenkes-700" />
              <span>Pratinjau Header &amp; Navigasi Puskesmas</span>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2 bg-slate-50">
                <div className="min-w-0">
                  <div className="font-display text-sm font-bold text-kemenkes-950 truncate">
                    {draft.headerProfileTitleOverride.trim() || 'PUSKESMAS GARUT'}
                  </div>
                  <div className="text-[11px] text-slate-600 truncate">
                    {draft.headerSubtitlePrefix}1030644 · {draft.navDashboard}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[11px] text-slate-600">
                    {draft.headerRoleLabel}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-[11px] font-semibold text-slate-800">
                    {draft.logoutButtonLabel}
                  </span>
                </div>
              </div>

              <div className="bg-kemenkes-950 text-kemenkes-100 p-3.5 space-y-2">
                <div className="font-display text-xs font-bold text-white pb-2 border-b border-kemenkes-800">
                  {draft.sidebarBrandTitle || '-'}
                </div>
                <div className="grid grid-cols-2 gap-1 text-[11px]">
                  {[
                    draft.navDashboard,
                    draft.navCases,
                    draft.navRecap,
                    draft.navVector,
                    draft.navExport,
                    draft.navProfile,
                  ].map((item, i) => (
                    <div
                      key={i}
                      className={`px-2 py-1 rounded truncate ${
                        i === 0
                          ? 'bg-white/20 text-white font-semibold'
                          : 'text-kemenkes-100/80'
                      }`}
                    >
                      {item || '-'}
                    </div>
                  ))}
                </div>
                <div className="pt-2 border-t border-kemenkes-800 text-[10px] text-kemenkes-200">
                  {draft.sidebarFooterText || '-'}
                </div>
              </div>
            </div>
          </div>

          <div className="xl:col-span-7 space-y-5">
            <div className="glass-panel rounded-2xl p-6 space-y-4">
              <h3 className="font-display text-sm font-bold text-kemenkes-950">
                Top Header &amp; Identitas Sidebar Puskesmas
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FieldInput
                  label="Judul Brand Sidebar"
                  value={draft.sidebarBrandTitle}
                  onChange={(v) => setField('sidebarBrandTitle', v)}
                />
                <FieldInput
                  label="Teks Footer Sidebar"
                  value={draft.sidebarFooterText}
                  onChange={(v) => setField('sidebarFooterText', v)}
                />
                <FieldInput
                  label="Judul Profil Header Override (Opsional)"
                  value={draft.headerProfileTitleOverride}
                  onChange={(v) => setField('headerProfileTitleOverride', v)}
                  placeholder="Kosongkan agar otomatis memakai nama Puskesmas"
                />
                <FieldInput
                  label="Prefix Kode Kemenkes Header"
                  value={draft.headerSubtitlePrefix}
                  onChange={(v) => setField('headerSubtitlePrefix', v)}
                />
                <FieldInput
                  label="Label Peran (Kanan Header)"
                  value={draft.headerRoleLabel}
                  onChange={(v) => setField('headerRoleLabel', v)}
                />
                <FieldInput
                  label="Teks Tombol Keluar"
                  value={draft.logoutButtonLabel}
                  onChange={(v) => setField('logoutButtonLabel', v)}
                />
                <FieldInput
                  label="Teks Tombol Home (Kembali ke Dinkes)"
                  value={draft.homeButtonLabel}
                  onChange={(v) => setField('homeButtonLabel', v)}
                />
              </div>
            </div>

            <div className="glass-panel rounded-2xl p-6 space-y-4">
              <h3 className="font-display text-sm font-bold text-kemenkes-950">
                Label Menu Navigasi Sidebar Puskesmas
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <FieldInput
                  label="Menu Ringkasan Program"
                  value={draft.navDashboard}
                  onChange={(v) => setField('navDashboard', v)}
                />
                <FieldInput
                  label="Menu Data Kasus"
                  value={draft.navCases}
                  onChange={(v) => setField('navCases', v)}
                />
                <FieldInput
                  label="Menu Monitoring Kasus"
                  value={draft.navMonitoring || 'Monitoring Kasus'}
                  onChange={(v) => setField('navMonitoring', v)}
                />
                <FieldInput
                  label="Menu Rekapitulasi"
                  value={draft.navRecap}
                  onChange={(v) => setField('navRecap', v)}
                />
                <FieldInput
                  label="Menu PE & Vektor"
                  value={draft.navVector}
                  onChange={(v) => setField('navVector', v)}
                />
                <FieldInput
                  label="Menu Ekspor Laporan"
                  value={draft.navExport}
                  onChange={(v) => setField('navExport', v)}
                />
                <FieldInput
                  label="Menu Profil Unit & Sandi"
                  value={draft.navProfile}
                  onChange={(v) => setField('navProfile', v)}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 2: DASHBOARD PUSKESMAS */}
      {activeSection === 'dashboard' && (
        <div className="space-y-5">
          <div className="glass-panel rounded-2xl p-6 space-y-4">
            <h3 className="font-display text-sm font-bold text-kemenkes-950">
              Banner Utama &amp; Tombol Aksi
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FieldInput
                label="Prefix Judul Banner (diikuti nama Puskesmas)"
                value={draft.dashBannerTitlePrefix}
                onChange={(v) => setField('dashBannerTitlePrefix', v)}
              />
              <FieldInput
                label="Subjudul / Deskripsi Banner (Opsional)"
                value={draft.dashBannerSubtitle}
                onChange={(v) => setField('dashBannerSubtitle', v)}
                placeholder="Kosongkan jika hanya menampilkan judul"
              />
              <FieldInput
                label="Tombol Ekspor Excel"
                value={draft.dashBtnExcel}
                onChange={(v) => setField('dashBtnExcel', v)}
              />
              <FieldInput
                label="Tombol Cetak PDF"
                value={draft.dashBtnPdf}
                onChange={(v) => setField('dashBtnPdf', v)}
              />
              <FieldInput
                label="Tombol Catat Kasus Baru"
                value={draft.dashBtnNewCase}
                onChange={(v) => setField('dashBtnNewCase', v)}
              />
            </div>
          </div>

          <div className="glass-panel rounded-2xl p-6 space-y-4">
            <h3 className="font-display text-sm font-bold text-kemenkes-950">
              Bar Notifikasi Revisi &amp; 4 Kartu KPI
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <FieldInput
                label="Prefix Notifikasi Revisi"
                value={draft.dashAlertPrefix}
                onChange={(v) => setField('dashAlertPrefix', v)}
              />
              <FieldInput
                label="Teks Lanjutan Notifikasi"
                value={draft.dashAlertSuffix}
                onChange={(v) => setField('dashAlertSuffix', v)}
              />
              <FieldInput
                label="Tombol Aksi Notifikasi"
                value={draft.dashAlertAction}
                onChange={(v) => setField('dashAlertAction', v)}
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-kemenkes-900/10">
              <FieldInput
                label="Judul Kartu KPI 1 (Total Kasus)"
                value={draft.dashKpi1Title}
                onChange={(v) => setField('dashKpi1Title', v)}
              />
              <FieldInput
                label="Keterangan Kartu KPI 1"
                value={draft.dashKpi1Caption}
                onChange={(v) => setField('dashKpi1Caption', v)}
              />
              <FieldInput
                label="Judul Kartu KPI 2 (Incidence Rate)"
                value={draft.dashKpi2Title}
                onChange={(v) => setField('dashKpi2Title', v)}
              />
              <FieldInput
                label="Keterangan Kartu KPI 2"
                value={draft.dashKpi2Caption}
                onChange={(v) => setField('dashKpi2Caption', v)}
              />
              <FieldInput
                label="Judul Kartu KPI 3 (CFR)"
                value={draft.dashKpi3Title}
                onChange={(v) => setField('dashKpi3Title', v)}
              />
              <FieldInput
                label="Keterangan Kartu KPI 3"
                value={draft.dashKpi3Caption}
                onChange={(v) => setField('dashKpi3Caption', v)}
              />
              <FieldInput
                label="Judul Kartu KPI 4 (PE & ABJ)"
                value={draft.dashKpi4Title}
                onChange={(v) => setField('dashKpi4Title', v)}
              />
              <FieldInput
                label="Keterangan Kartu KPI 4"
                value={draft.dashKpi4CaptionSuffix}
                onChange={(v) => setField('dashKpi4CaptionSuffix', v)}
              />
            </div>
          </div>

          <div className="glass-panel rounded-2xl p-6 space-y-4">
            <h3 className="font-display text-sm font-bold text-kemenkes-950">
              Kartu Grafik &amp; Tabel Ringkasan
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FieldInput
                label="Judul Grafik Tren Bulanan"
                value={draft.dashTrendTitle}
                onChange={(v) => setField('dashTrendTitle', v)}
              />
              <FieldInput
                label="Subjudul Grafik Tren Bulanan"
                value={draft.dashTrendSubtitle}
                onChange={(v) => setField('dashTrendSubtitle', v)}
              />
              <FieldInput
                label="Judul Kartu Diagnosis Klinis"
                value={draft.dashDiagTitle}
                onChange={(v) => setField('dashDiagTitle', v)}
              />
              <FieldInput
                label="Subjudul Kartu Diagnosis Klinis"
                value={draft.dashDiagSubtitle}
                onChange={(v) => setField('dashDiagSubtitle', v)}
              />
              <FieldInput
                label="Label Status Terverifikasi"
                value={draft.dashVerifiedLabel}
                onChange={(v) => setField('dashVerifiedLabel', v)}
              />
              <div />
              <FieldInput
                label="Judul Tabel Rekap Desa Binaan"
                value={draft.dashRecapTitle}
                onChange={(v) => setField('dashRecapTitle', v)}
              />
              <FieldInput
                label="Subjudul Tabel Rekap Desa Binaan"
                value={draft.dashRecapSubtitle}
                onChange={(v) => setField('dashRecapSubtitle', v)}
              />
              <FieldInput
                label="Tombol Aksi Rekap Desa"
                value={draft.dashRecapAction}
                onChange={(v) => setField('dashRecapAction', v)}
              />
              <div />
              <FieldInput
                label="Judul Tabel Kasus Terbaru"
                value={draft.dashRecentTitle}
                onChange={(v) => setField('dashRecentTitle', v)}
              />
              <FieldInput
                label="Subjudul Tabel Kasus Terbaru"
                value={draft.dashRecentSubtitle}
                onChange={(v) => setField('dashRecentSubtitle', v)}
              />
              <FieldInput
                label="Tombol Aksi Kasus Terbaru"
                value={draft.dashRecentAction}
                onChange={(v) => setField('dashRecentAction', v)}
              />
            </div>
          </div>
        </div>
      )}

      {/* SECTION 3: DATA KASUS */}
      {activeSection === 'cases' && (
        <div className="glass-panel rounded-2xl p-6 space-y-4">
          <h3 className="font-display text-sm font-bold text-kemenkes-950">
            Halaman Data Kasus &amp; Input
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FieldInput
              label="Judul Halaman Data Kasus"
              value={draft.casesTitle}
              onChange={(v) => setField('casesTitle', v)}
            />
            <FieldInput
              label="Subjudul / Deskripsi Halaman (Opsional)"
              value={draft.casesSubtitle}
              onChange={(v) => setField('casesSubtitle', v)}
            />
            <FieldInput
              label="Teks Tombol Ekspor Excel"
              value={draft.casesBtnExcel}
              onChange={(v) => setField('casesBtnExcel', v)}
            />
            <FieldInput
              label="Teks Tombol Cetak PDF"
              value={draft.casesBtnPdf}
              onChange={(v) => setField('casesBtnPdf', v)}
            />
            <FieldInput
              label="Teks Tombol Tambah Kasus"
              value={draft.casesBtnAdd}
              onChange={(v) => setField('casesBtnAdd', v)}
            />
            <FieldInput
              label="Placeholder Pencarian Kasus"
              value={draft.casesSearchPlaceholder}
              onChange={(v) => setField('casesSearchPlaceholder', v)}
            />
          </div>
        </div>
      )}

      {/* SECTION 4: REKAPITULASI WILAYAH */}
      {activeSection === 'recap' && (
        <div className="glass-panel rounded-2xl p-6 space-y-4">
          <h3 className="font-display text-sm font-bold text-kemenkes-950">
            Halaman Rekapitulasi Wilayah
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FieldInput
              label="Judul Halaman Rekapitulasi"
              value={draft.recapTitle}
              onChange={(v) => setField('recapTitle', v)}
            />
            <FieldInput
              label="Subjudul / Deskripsi Halaman (Opsional)"
              value={draft.recapSubtitle}
              onChange={(v) => setField('recapSubtitle', v)}
            />
            <FieldInput
              label="Teks Tombol Ekspor Excel"
              value={draft.recapBtnExcel}
              onChange={(v) => setField('recapBtnExcel', v)}
            />
            <FieldInput
              label="Teks Tombol Cetak PDF"
              value={draft.recapBtnPdf}
              onChange={(v) => setField('recapBtnPdf', v)}
            />
            <FieldInput
              label="Judul Kartu Grafik Perbandingan"
              value={draft.recapChartTitle}
              onChange={(v) => setField('recapChartTitle', v)}
            />
            <FieldInput
              label="Subjudul Kartu Grafik Perbandingan"
              value={draft.recapChartSubtitle}
              onChange={(v) => setField('recapChartSubtitle', v)}
            />
          </div>
        </div>
      )}

      {/* SECTION 5: PE & KONTROL VEKTOR */}
      {activeSection === 'vector' && (
        <div className="glass-panel rounded-2xl p-6 space-y-4">
          <h3 className="font-display text-sm font-bold text-kemenkes-950">
            Halaman PE &amp; Kontrol Vektor
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FieldInput
              label="Judul Halaman PE & Vektor"
              value={draft.vectorTitle}
              onChange={(v) => setField('vectorTitle', v)}
            />
            <FieldInput
              label="Subjudul / Deskripsi Halaman (Opsional)"
              value={draft.vectorSubtitle}
              onChange={(v) => setField('vectorSubtitle', v)}
            />
            <FieldInput
              label="Judul Kartu KPI 1 (Belum PE)"
              value={draft.vectorKpi1Title}
              onChange={(v) => setField('vectorKpi1Title', v)}
            />
            <FieldInput
              label="Keterangan Kartu KPI 1"
              value={draft.vectorKpi1Caption}
              onChange={(v) => setField('vectorKpi1Caption', v)}
            />
            <FieldInput
              label="Judul Kartu KPI 2 (ABJ)"
              value={draft.vectorKpi2Title}
              onChange={(v) => setField('vectorKpi2Title', v)}
            />
            <FieldInput
              label="Keterangan Kartu KPI 2"
              value={draft.vectorKpi2Caption}
              onChange={(v) => setField('vectorKpi2Caption', v)}
            />
            <FieldInput
              label="Judul Kartu KPI 3 (Fogging)"
              value={draft.vectorKpi3Title}
              onChange={(v) => setField('vectorKpi3Title', v)}
            />
            <FieldInput
              label="Keterangan Kartu KPI 3"
              value={draft.vectorKpi3Caption}
              onChange={(v) => setField('vectorKpi3Caption', v)}
            />
            <FieldInput
              label="Judul Kartu KPI 4 (Larvasidasi)"
              value={draft.vectorKpi4Title}
              onChange={(v) => setField('vectorKpi4Title', v)}
            />
            <FieldInput
              label="Keterangan Kartu KPI 4"
              value={draft.vectorKpi4Caption}
              onChange={(v) => setField('vectorKpi4Caption', v)}
            />
          </div>
        </div>
      )}

      {/* SECTION 6: EKSPOR LAPORAN */}
      {activeSection === 'export' && (
        <div className="glass-panel rounded-2xl p-6 space-y-4">
          <h3 className="font-display text-sm font-bold text-kemenkes-950">
            Halaman Ekspor Laporan
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FieldInput
              label="Judul Halaman Ekspor"
              value={draft.exportTitle}
              onChange={(v) => setField('exportTitle', v)}
            />
            <FieldInput
              label="Subjudul / Deskripsi Halaman (Opsional)"
              value={draft.exportSubtitle}
              onChange={(v) => setField('exportSubtitle', v)}
            />
            <FieldInput
              label="Judul Kartu Konfigurasi Ekspor"
              value={draft.exportConfigTitle}
              onChange={(v) => setField('exportConfigTitle', v)}
            />
            <FieldInput
              label="Subjudul Kartu Konfigurasi (Opsional)"
              value={draft.exportConfigSubtitle}
              onChange={(v) => setField('exportConfigSubtitle', v)}
            />
            <FieldInput
              label="Judul Kartu Pratinjau Rekapitulasi"
              value={draft.exportPreviewTitle}
              onChange={(v) => setField('exportPreviewTitle', v)}
            />
            <div />
            <FieldInput
              label="Judul Kartu Pratinjau Titimangsa PDF"
              value={draft.exportTitimangsaTitle}
              onChange={(v) => setField('exportTitimangsaTitle', v)}
            />
            <FieldInput
              label="Subjudul Kartu Pratinjau Titimangsa"
              value={draft.exportTitimangsaSubtitle}
              onChange={(v) => setField('exportTitimangsaSubtitle', v)}
            />
          </div>
        </div>
      )}

      {/* SECTION 7: PROFIL UNIT, AKUN & WILAYAH */}
      {activeSection === 'profile' && (
        <div className="space-y-5">
          <div className="glass-panel rounded-2xl p-6 space-y-4">
            <h3 className="font-display text-sm font-bold text-kemenkes-950">
              Header &amp; Tab Navigasi Profil Puskesmas
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FieldInput
                label="Judul Halaman Profil Unit"
                value={draft.profileTitle}
                onChange={(v) => setField('profileTitle', v)}
              />
              <FieldInput
                label="Subjudul / Deskripsi Halaman (Opsional)"
                value={draft.profileSubtitle}
                onChange={(v) => setField('profileSubtitle', v)}
              />
              <FieldInput
                label="Judul Tab 1 (Profil Unit)"
                value={draft.tabUnitTitle}
                onChange={(v) => setField('tabUnitTitle', v)}
              />
              <FieldInput
                label="Subjudul Tab 1"
                value={draft.tabUnitSubtitle}
                onChange={(v) => setField('tabUnitSubtitle', v)}
              />
              <FieldInput
                label="Judul Tab 2 (Akun Petugas)"
                value={draft.tabAccountTitle}
                onChange={(v) => setField('tabAccountTitle', v)}
              />
              <FieldInput
                label="Subjudul Tab 2"
                value={draft.tabAccountSubtitle}
                onChange={(v) => setField('tabAccountSubtitle', v)}
              />
              <FieldInput
                label="Judul Tab 3 (Wilayah Kerja)"
                value={draft.tabWilayahTitle}
                onChange={(v) => setField('tabWilayahTitle', v)}
              />
              <FieldInput
                label="Subjudul Tab 3"
                value={draft.tabWilayahSubtitle}
                onChange={(v) => setField('tabWilayahSubtitle', v)}
              />
            </div>
          </div>

          <div className="glass-panel rounded-2xl p-6 space-y-4">
            <h3 className="font-display text-sm font-bold text-kemenkes-950">
              Judul Kartu, Keterangan &amp; Tombol Halaman Profil
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FieldInput
                label="Judul Kartu Profil Puskesmas"
                value={draft.cardUnitTitle}
                onChange={(v) => setField('cardUnitTitle', v)}
              />
              <FieldInput
                label="Subjudul Kartu Profil (Opsional)"
                value={draft.cardUnitSubtitle}
                onChange={(v) => setField('cardUnitSubtitle', v)}
              />
              <FieldInput
                label="Teks Tombol Simpan Profil"
                value={draft.btnSaveUnit}
                onChange={(v) => setField('btnSaveUnit', v)}
              />
              <div />
              <FieldInput
                label="Judul Kartu Akun Petugas"
                value={draft.cardAccountTitle}
                onChange={(v) => setField('cardAccountTitle', v)}
              />
              <FieldInput
                label="Subjudul Kartu Akun (Opsional)"
                value={draft.cardAccountSubtitle}
                onChange={(v) => setField('cardAccountSubtitle', v)}
              />
              <FieldInput
                label="Teks Tombol Simpan Akun"
                value={draft.btnSaveAccount}
                onChange={(v) => setField('btnSaveAccount', v)}
              />
              <div />
              <FieldInput
                label="Judul Kartu Ubah Kata Sandi"
                value={draft.cardPasswordTitle}
                onChange={(v) => setField('cardPasswordTitle', v)}
              />
              <FieldInput
                label="Subjudul Kartu Kata Sandi (Opsional)"
                value={draft.cardPasswordSubtitle}
                onChange={(v) => setField('cardPasswordSubtitle', v)}
              />
              <FieldInput
                label="Teks Tombol Perbarui Sandi"
                value={draft.btnUpdatePassword}
                onChange={(v) => setField('btnUpdatePassword', v)}
              />
              <div />
              <FieldInput
                label="Judul Kartu Daftar Wilayah Kerja"
                value={draft.cardWilayahTitle}
                onChange={(v) => setField('cardWilayahTitle', v)}
              />
              <FieldInput
                label="Subjudul Kartu Wilayah Kerja (Opsional)"
                value={draft.cardWilayahSubtitle}
                onChange={(v) => setField('cardWilayahSubtitle', v)}
              />
              <FieldInput
                label="Teks Tombol Tambah Wilayah"
                value={draft.btnAddWilayah}
                onChange={(v) => setField('btnAddWilayah', v)}
              />
              <FieldInput
                label="Judul Form Tambah Wilayah Kerja"
                value={draft.cardAddWilayahTitle}
                onChange={(v) => setField('cardAddWilayahTitle', v)}
              />
            </div>
          </div>
        </div>
      )}
      </div>
    </div>
  );
}
