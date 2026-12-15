import { useState } from 'react';
import {
  Activity,
  Building2,
  ClipboardList,
  DoorOpen,
  Eye,
  FileSpreadsheet,
  Hospital,
  LayoutDashboard,
  MapPin,
  PanelTop,
  RotateCcw,
  Save,
} from 'lucide-react';
import { DinkesPageSettings } from '../types/dbd';
import { DEFAULT_DINKES_PAGE_SETTINGS } from '../utils/themeRegistry';

type DinkesSectionId =
  | 'header_sidebar'
  | 'dashboard'
  | 'room'
  | 'cases'
  | 'recap'
  | 'vector'
  | 'export'
  | 'puskesmas_list'
  | 'master';

interface DinkesPageSettingsPanelProps {
  draft: DinkesPageSettings;
  saved: DinkesPageSettings;
  onChangeDraft: (next: DinkesPageSettings) => void;
  onSave: () => void;
  onResetToDefault: () => void;
  onCancel: () => void;
}

const SECTIONS: {
  id: DinkesSectionId;
  label: string;
  icon: typeof LayoutDashboard;
}[] = [
  { id: 'header_sidebar', label: 'Header & Sidebar', icon: PanelTop },
  { id: 'dashboard', label: 'Ringkasan Program', icon: LayoutDashboard },
  { id: 'room', label: 'Room Puskesmas', icon: DoorOpen },
  { id: 'cases', label: 'Data Kasus & Input', icon: ClipboardList },
  { id: 'recap', label: 'Rekapitulasi Wilayah', icon: MapPin },
  { id: 'vector', label: 'PE & Kontrol Vektor', icon: Activity },
  { id: 'export', label: 'Ekspor Laporan', icon: FileSpreadsheet },
  { id: 'puskesmas_list', label: 'Daftar Puskesmas', icon: Hospital },
  { id: 'master', label: 'Master Wilayah & Akun', icon: Building2 },
];

function FieldInput({
  label,
  value,
  onChange,
  placeholder,
  multiline = false,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  multiline?: boolean;
}) {
  return (
    <div>
      <label className="block text-xs font-semibold text-slate-700 mb-1">
        {label}
      </label>
      {multiline ? (
        <textarea
          rows={2}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600 resize-y"
        />
      ) : (
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
        />
      )}
    </div>
  );
}

export function DinkesPageSettingsPanel({
  draft,
  saved,
  onChangeDraft,
  onSave,
  onResetToDefault,
  onCancel,
}: DinkesPageSettingsPanelProps) {
  const [activeSection, setActiveSection] =
    useState<DinkesSectionId>('header_sidebar');

  const isDirty = JSON.stringify(draft) !== JSON.stringify(saved);

  const setField = <K extends keyof DinkesPageSettings>(
    key: K,
    val: DinkesPageSettings[K]
  ) => {
    onChangeDraft({ ...draft, [key]: val });
  };

  return (
    <div className="space-y-5">
      {/* Action & Save Bar */}
      <div className="glass-panel rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h2 className="font-display text-lg font-bold text-kemenkes-950">
            Setting Halaman Dinkes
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
              onChangeDraft(DEFAULT_DINKES_PAGE_SETTINGS);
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
            <span>Simpan Halaman Dinkes</span>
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
              <span>Pratinjau Header &amp; Navigasi Dinkes</span>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2 bg-slate-50">
                <div className="min-w-0">
                  <div className="font-display text-sm font-bold text-kemenkes-950 truncate">
                    {draft.headerProfileTitle || '-'}
                  </div>
                  <div className="text-[11px] text-slate-600 truncate">
                    {draft.headerSubtitlePrefix ? `${draft.headerSubtitlePrefix} · ` : ''}
                    {draft.navDashboard}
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
                    draft.navRoomPuskesmas,
                    draft.navCases,
                    draft.navRecap,
                    draft.navVector,
                    draft.navExport,
                    draft.navPuskesmasList,
                    draft.navDinkesProfile || 'Profil Dinkes',
                    draft.navMaster,
                    draft.navSettings,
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
                Top Header &amp; Identitas Sidebar Dinkes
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
                  label="Judul Profil Top Header"
                  value={draft.headerProfileTitle}
                  onChange={(v) => setField('headerProfileTitle', v)}
                />
                <FieldInput
                  label="Prefix Subjudul Top Header"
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
              </div>
            </div>

            <div className="glass-panel rounded-2xl p-6 space-y-4">
              <h3 className="font-display text-sm font-bold text-kemenkes-950">
                Label Menu Navigasi Sidebar Dinkes
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <FieldInput
                  label="Menu Ringkasan Program"
                  value={draft.navDashboard}
                  onChange={(v) => setField('navDashboard', v)}
                />
                <FieldInput
                  label="Menu Room Puskesmas"
                  value={draft.navRoomPuskesmas}
                  onChange={(v) => setField('navRoomPuskesmas', v)}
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
                  label="Menu Daftar Puskesmas"
                  value={draft.navPuskesmasList}
                  onChange={(v) => setField('navPuskesmasList', v)}
                />
                <FieldInput
                  label="Menu Profil Dinkes"
                  value={draft.navDinkesProfile || 'Profil Dinkes'}
                  onChange={(v) => setField('navDinkesProfile', v)}
                />
                <FieldInput
                  label="Menu Master Wilayah"
                  value={draft.navMaster}
                  onChange={(v) => setField('navMaster', v)}
                />
                <FieldInput
                  label="Menu Settings System"
                  value={draft.navSettings}
                  onChange={(v) => setField('navSettings', v)}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 2: DASHBOARD DINKES */}
      {activeSection === 'dashboard' && (
        <div className="space-y-5">
          <div className="glass-panel rounded-2xl p-6 space-y-4">
            <h3 className="font-display text-sm font-bold text-kemenkes-950">
              Banner Utama &amp; Tombol Aksi
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FieldInput
                label="Judul Banner Ringkasan Program"
                value={draft.dashBannerTitle}
                onChange={(v) => setField('dashBannerTitle', v)}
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
              Bar Notifikasi Verifikasi &amp; 4 Kartu KPI
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <FieldInput
                label="Prefix Notifikasi Verifikasi"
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
                label="Judul Tabel Rekap Wilayah"
                value={draft.dashRecapTitle}
                onChange={(v) => setField('dashRecapTitle', v)}
              />
              <FieldInput
                label="Subjudul Tabel Rekap Wilayah"
                value={draft.dashRecapSubtitle}
                onChange={(v) => setField('dashRecapSubtitle', v)}
              />
              <FieldInput
                label="Tombol Aksi Rekap Wilayah"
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

      {/* SECTION 3: ROOM PUSKESMAS */}
      {activeSection === 'room' && (
        <div className="glass-panel rounded-2xl p-6 space-y-4">
          <h3 className="font-display text-sm font-bold text-kemenkes-950">
            Halaman Room Puskesmas
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FieldInput
              label="Judul Banner Room Puskesmas"
              value={draft.roomTitle}
              onChange={(v) => setField('roomTitle', v)}
            />
            <FieldInput
              label="Subjudul / Deskripsi Banner (Opsional)"
              value={draft.roomSubtitle}
              onChange={(v) => setField('roomSubtitle', v)}
            />
            <FieldInput
              label="Teks Lanjutan Badge Jumlah Unit"
              value={draft.roomBadgeSuffix}
              onChange={(v) => setField('roomBadgeSuffix', v)}
            />
            <FieldInput
              label="Placeholder Pencarian Puskesmas"
              value={draft.roomSearchPlaceholder}
              onChange={(v) => setField('roomSearchPlaceholder', v)}
            />
          </div>
        </div>
      )}

      {/* SECTION 4: DATA KASUS & INPUT */}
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

      {/* SECTION 5: REKAPITULASI WILAYAH */}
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

      {/* SECTION 6: PE & KONTROL VEKTOR */}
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

      {/* SECTION 7: EKSPOR LAPORAN */}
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

      {/* SECTION 8: DAFTAR NAMA PUSKESMAS */}
      {activeSection === 'puskesmas_list' && (
        <div className="glass-panel rounded-2xl p-6 space-y-4">
          <h3 className="font-display text-sm font-bold text-kemenkes-950">
            Halaman Daftar Nama Puskesmas
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FieldInput
              label="Judul Halaman Daftar Puskesmas"
              value={draft.pkmListTitle}
              onChange={(v) => setField('pkmListTitle', v)}
            />
            <FieldInput
              label="Subjudul / Deskripsi Halaman (Opsional)"
              value={draft.pkmListSubtitle}
              onChange={(v) => setField('pkmListSubtitle', v)}
            />
            <FieldInput
              label="Judul KPI 1 (Puskesmas Terdaftar)"
              value={draft.pkmListKpi1Title}
              onChange={(v) => setField('pkmListKpi1Title', v)}
            />
            <FieldInput
              label="Judul KPI 2 (Kecamatan Terjangkau)"
              value={draft.pkmListKpi2Title}
              onChange={(v) => setField('pkmListKpi2Title', v)}
            />
            <FieldInput
              label="Judul KPI 3 (Berkode Kemenkes RI)"
              value={draft.pkmListKpi3Title}
              onChange={(v) => setField('pkmListKpi3Title', v)}
            />
            <FieldInput
              label="Judul Form Tambah Puskesmas"
              value={draft.pkmListAddTitle}
              onChange={(v) => setField('pkmListAddTitle', v)}
            />
            <FieldInput
              label="Judul Tabel Daftar Puskesmas"
              value={draft.pkmListTableTitle}
              onChange={(v) => setField('pkmListTableTitle', v)}
            />
            <FieldInput
              label="Keterangan Tabel Daftar Puskesmas"
              value={draft.pkmListTableSubtitle}
              onChange={(v) => setField('pkmListTableSubtitle', v)}
            />
          </div>
        </div>
      )}

      {/* SECTION 9: MASTER WILAYAH & AKUN */}
      {activeSection === 'master' && (
        <div className="space-y-5">
          <div className="glass-panel rounded-2xl p-6 space-y-4">
            <h3 className="font-display text-sm font-bold text-kemenkes-950">
              Header &amp; Kartu Statistik Master Wilayah
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FieldInput
                label="Judul Halaman Master Wilayah"
                value={draft.masterTitle}
                onChange={(v) => setField('masterTitle', v)}
              />
              <FieldInput
                label="Subjudul / Deskripsi Halaman (Opsional)"
                value={draft.masterSubtitle}
                onChange={(v) => setField('masterSubtitle', v)}
              />
              <FieldInput
                label="Teks Tombol Reset Data"
                value={draft.masterResetBtn}
                onChange={(v) => setField('masterResetBtn', v)}
              />
              <FieldInput
                label="Judul Kartu Statistik 1 (Provinsi)"
                value={draft.masterStat1Title}
                onChange={(v) => setField('masterStat1Title', v)}
              />
              <FieldInput
                label="Judul Kartu Statistik 2 (Kab/Kota)"
                value={draft.masterStat2Title}
                onChange={(v) => setField('masterStat2Title', v)}
              />
              <FieldInput
                label="Judul Kartu Statistik 3 (Kecamatan)"
                value={draft.masterStat3Title}
                onChange={(v) => setField('masterStat3Title', v)}
              />
              <FieldInput
                label="Judul Kartu Statistik 4 (Desa/Kel)"
                value={draft.masterStat4Title}
                onChange={(v) => setField('masterStat4Title', v)}
              />
            </div>
          </div>

          <div className="glass-panel rounded-2xl p-6 space-y-4">
            <h3 className="font-display text-sm font-bold text-kemenkes-950">
              Judul &amp; Keterangan Tab Master Wilayah &amp; Akun
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FieldInput
                label="Judul Kartu Dokumen Wilayah Garut"
                value={draft.masterDocTitle}
                onChange={(v) => setField('masterDocTitle', v)}
              />
              <FieldInput
                label="Subjudul Kartu Dokumen Wilayah Garut"
                value={draft.masterDocSubtitle}
                onChange={(v) => setField('masterDocSubtitle', v)}
                multiline
              />
              <FieldInput
                label="Judul Tabel Rincian Wilayah Administrasi"
                value={draft.masterRincianTitle}
                onChange={(v) => setField('masterRincianTitle', v)}
              />
              <FieldInput
                label="Subjudul Tabel Rincian Wilayah Administrasi"
                value={draft.masterRincianSubtitle}
                onChange={(v) => setField('masterRincianSubtitle', v)}
                multiline
              />
              <FieldInput
                label="Judul Daftar Kabupaten / Kota"
                value={draft.masterKabTitle}
                onChange={(v) => setField('masterKabTitle', v)}
              />
              <FieldInput
                label="Subjudul Daftar Kabupaten / Kota"
                value={draft.masterKabSubtitle}
                onChange={(v) => setField('masterKabSubtitle', v)}
              />
              <FieldInput
                label="Judul Form Tambah Kecamatan"
                value={draft.masterKecAddTitle}
                onChange={(v) => setField('masterKecAddTitle', v)}
              />
              <FieldInput
                label="Judul Tabel Data Kecamatan"
                value={draft.masterKecListTitle}
                onChange={(v) => setField('masterKecListTitle', v)}
              />
              <FieldInput
                label="Subjudul Tabel Data Kecamatan"
                value={draft.masterKecListSubtitle}
                onChange={(v) => setField('masterKecListSubtitle', v)}
              />
              <FieldInput
                label="Judul Form Tambah Desa / Kelurahan"
                value={draft.masterKelAddTitle}
                onChange={(v) => setField('masterKelAddTitle', v)}
              />
              <FieldInput
                label="Judul Tabel Breakdown Desa / Kelurahan"
                value={draft.masterKelListTitle}
                onChange={(v) => setField('masterKelListTitle', v)}
              />
              <FieldInput
                label="Subjudul Tabel Breakdown Desa / Kelurahan"
                value={draft.masterKelListSubtitle}
                onChange={(v) => setField('masterKelListSubtitle', v)}
                multiline
              />
              <FieldInput
                label="Judul Form Tambah Akun Petugas"
                value={draft.masterAccAddTitle}
                onChange={(v) => setField('masterAccAddTitle', v)}
              />
              <FieldInput
                label="Judul Tabel Daftar Akun"
                value={draft.masterAccListTitle}
                onChange={(v) => setField('masterAccListTitle', v)}
              />
              <FieldInput
                label="Subjudul Tabel Daftar Akun"
                value={draft.masterAccListSubtitle}
                onChange={(v) => setField('masterAccListSubtitle', v)}
                multiline
              />
            </div>
          </div>
        </div>
      )}
      </div>
    </div>
  );
}
