import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  Edit3,
  Eye,
  FileSpreadsheet,
  Home,
  Plus,
  Printer,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  DbdCase,
  DiagnosisType,
  DinkesPageSettings,
  KabupatenKota,
  Kecamatan,
  Kelurahan,
  Puskesmas,
  PuskesmasPageSettings,
  RsPageSettings,
  UserAccount,
  VerificationStatus,
} from '../types/dbd';
import {
  BULAN_OPTIONS,
  formatDateId,
  formatDecimalId,
  formatNumberId,
  getAgeGroup,
} from '../utils/epidemiology';
import {
  DEFAULT_DINKES_PAGE_SETTINGS,
  DEFAULT_PUSKESMAS_PAGE_SETTINGS,
  DEFAULT_RS_PAGE_SETTINGS,
} from '../utils/themeRegistry';

interface CasesViewProps {
  currentUser: UserAccount;
  scopedCases: DbdCase[];
  kabupatenKotaList: KabupatenKota[];
  kecamatanList: Kecamatan[];
  puskesmasList: Puskesmas[];
  kelurahanList: Kelurahan[];
  dinkesSettings?: DinkesPageSettings;
  puskesmasSettings?: PuskesmasPageSettings;
  rsSettings?: RsPageSettings;
  onOpenNewCase: () => void;
  onSelectCase: (dbdCase: DbdCase) => void;
  onEditCase: (dbdCase: DbdCase) => void;
  onDeleteCase: (caseId: string) => void;
  onDeleteCasesBatch?: (caseIds: string[]) => void;
  onApproveBackdate?: (caseId: string) => void;
  onRejectBackdate?: (caseId: string) => void;
  onExportFiltered: (filtered: DbdCase[], periodLabel: string) => void;
  onExportFilteredPdf: (filtered: DbdCase[], periodLabel: string) => void;
  onPreviewFiltered?: (filtered: DbdCase[], periodLabel: string) => void;
  onQuickVerify: (caseId: string) => void;
  onBackToDinkes?: () => void;
  hasMoreCases?: boolean;
  loadingMoreCases?: boolean;
  totalCloudCasesCount?: number | null;
  onLoadMoreCases?: () => void;
}

export function CasesView({
  currentUser,
  scopedCases,
  kabupatenKotaList,
  kecamatanList,
  puskesmasList,
  kelurahanList,
  dinkesSettings = DEFAULT_DINKES_PAGE_SETTINGS,
  puskesmasSettings = DEFAULT_PUSKESMAS_PAGE_SETTINGS,
  rsSettings = DEFAULT_RS_PAGE_SETTINGS,
  onOpenNewCase,
  onSelectCase,
  onEditCase,
  onDeleteCase,
  onDeleteCasesBatch,
  onApproveBackdate,
  onRejectBackdate,
  onExportFiltered,
  onExportFilteredPdf,
  onPreviewFiltered,
  onQuickVerify,
  onBackToDinkes,
  hasMoreCases,
  loadingMoreCases,
  totalCloudCasesCount,
  onLoadMoreCases,
}: CasesViewProps) {
  const isDinkes = currentUser.role === 'dinkes';
  const isRs = currentUser.role === 'rumah_sakit';
  const unitCfg = isRs ? rsSettings : puskesmasSettings;
  const cfg = isDinkes ? dinkesSettings : unitCfg;

  // Filter State
  const [search, setSearch] = useState('');
  const [selectedKab, setSelectedKab] = useState('all');
  const [selectedKec, setSelectedKec] = useState('all');
  const [selectedKel, setSelectedKel] = useState('all');
  const [selectedMonth, setSelectedMonth] = useState(0);
  const [selectedDiag, setSelectedDiag] = useState<'all' | DiagnosisType>('all');
  const [selectedVerif, setSelectedVerif] = useState<'all' | VerificationStatus>(
    'all'
  );

  // Checkbox State for Selected Cases
  const [selectedCaseIds, setSelectedCaseIds] = useState<string[]>([]);

  // Backdate Notification Modal State (for Dinkes)
  const [showBackdateModal, setShowBackdateModal] = useState(false);

  // Single & Batch Delete Confirmation Dialog State
  const [caseToDelete, setCaseToDelete] = useState<DbdCase | null>(null);
  const [showBatchDeleteModal, setShowBatchDeleteModal] = useState(false);

  // Reference Maps
  const kabMap = useMemo(
    () => new Map(kabupatenKotaList.map((k) => [k.id, k.name])),
    [kabupatenKotaList]
  );
  const kecMap = useMemo(
    () => new Map(kecamatanList.map((k) => [k.id, k.name])),
    [kecamatanList]
  );
  const pkmMap = useMemo(
    () => new Map(puskesmasList.map((p) => [p.id, p.name])),
    [puskesmasList]
  );
  const kelMap = useMemo(
    () => new Map(kelurahanList.map((k) => [k.id, k])),
    [kelurahanList]
  );

  // Pending Backdate Cases for Dinkes
  const pendingBackdates = useMemo(() => {
    return scopedCases.filter(
      (c) => c.isBackdate && c.backdateStatus === 'Menunggu Persetujuan Dinkes'
    );
  }, [scopedCases]);

  const filterKecOptions = useMemo(() => {
    if (isRs) {
      const kabId = currentUser.kabupatenKotaId || 'kab-3205';
      return kecamatanList.filter((k) => k.kabupatenKotaId === kabId);
    }
    if (selectedKab === 'all') return kecamatanList;
    return kecamatanList.filter((k) => k.kabupatenKotaId === selectedKab);
  }, [kecamatanList, selectedKab, isRs, currentUser.kabupatenKotaId]);

  const filterKelOptions = useMemo(() => {
    if (currentUser.role === 'puskesmas' && currentUser.puskesmasId) {
      return kelurahanList.filter((k) => k.puskesmasId === currentUser.puskesmasId);
    }
    if (selectedKec !== 'all') {
      return kelurahanList.filter((k) => k.kecamatanId === selectedKec);
    }
    if (selectedKab !== 'all') {
      return kelurahanList.filter((k) => k.kabupatenKotaId === selectedKab);
    }
    return [];
  }, [currentUser, kelurahanList, selectedKec, selectedKab]);

  const filteredCases = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedCases.filter((c) => {
      if (selectedKab !== 'all' && c.kabupatenKotaId !== selectedKab) return false;
      if (selectedKec !== 'all' && c.kecamatanId !== selectedKec) return false;
      if (selectedKel !== 'all' && c.kelurahanId !== selectedKel) return false;
      if (selectedMonth !== 0) {
        const m = Number(c.tanggalSakit.slice(5, 7));
        if (m !== selectedMonth) return false;
      }
      if (selectedDiag !== 'all' && c.diagnosis !== selectedDiag) return false;
      if (selectedVerif !== 'all' && c.verificationStatus !== selectedVerif)
        return false;
      if (q) {
        const kelName = (kelMap.get(c.kelurahanId)?.name ?? '').toLowerCase();
        const kabName = (kabMap.get(c.kabupatenKotaId) ?? '').toLowerCase();
        const kecName = (kecMap.get(c.kecamatanId) ?? '').toLowerCase();
        const hay =
          `${c.namaPasien} ${c.nik} ${c.noRegister} ${c.faskesPerawat} ${kelName} ${kecName} ${kabName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    scopedCases,
    search,
    selectedKab,
    selectedKec,
    selectedKel,
    selectedMonth,
    selectedDiag,
    selectedVerif,
    kelMap,
    kabMap,
    kecMap,
  ]);

  // Checkbox Handlers
  const allFilteredSelected =
    filteredCases.length > 0 &&
    filteredCases.every((c) => selectedCaseIds.includes(c.id));

  const handleToggleSelectAll = () => {
    if (allFilteredSelected) {
      const filteredIdSet = new Set(filteredCases.map((c) => c.id));
      setSelectedCaseIds((prev) => prev.filter((id) => !filteredIdSet.has(id)));
    } else {
      const newIds = new Set([
        ...selectedCaseIds,
        ...filteredCases.map((c) => c.id),
      ]);
      setSelectedCaseIds(Array.from(newIds));
    }
  };

  const handleToggleRow = (caseId: string) => {
    setSelectedCaseIds((prev) =>
      prev.includes(caseId) ? prev.filter((id) => id !== caseId) : [...prev, caseId]
    );
  };

  const handleConfirmSingleDelete = () => {
    if (caseToDelete) {
      onDeleteCase(caseToDelete.id);
      setSelectedCaseIds((prev) => prev.filter((id) => id !== caseToDelete.id));
      setCaseToDelete(null);
    }
  };

  const handleConfirmBatchDelete = () => {
    if (onDeleteCasesBatch && selectedCaseIds.length > 0) {
      onDeleteCasesBatch(selectedCaseIds);
      setSelectedCaseIds([]);
      setShowBatchDeleteModal(false);
    }
  };

  const monthLabel =
    BULAN_OPTIONS.find((b) => b.value === selectedMonth)?.label || 'Semua Bulan';

  return (
    <div className="space-y-6">
      {/* ========================================================= */}
      {/* BANNER CARD MENU (Top Header with Notification Bell)     */}
      {/* ========================================================= */}
      <div className="glass-panel rounded-2xl p-5 lg:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="font-display text-2xl font-bold text-kemenkes-950 tracking-tight">
                {cfg.casesTitle}
              </h1>

              {/* Lonceng Notifikasi Persetujuan Backdate (Halaman Dinkes) */}
              {currentUser.role === 'dinkes' && (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setShowBackdateModal(true)}
                    title="Permintaan Persetujuan Backdate Tanggal Pelaporan"
                    className="relative p-2 rounded-xl bg-white hover:bg-amber-50 border border-slate-300 hover:border-amber-400 text-slate-700 hover:text-amber-900 transition-all shadow-2xs flex items-center gap-1.5"
                  >
                    <Bell className="w-4 h-4 text-amber-700" />
                    {pendingBackdates.length > 0 && (
                      <span className="flex items-center justify-center min-w-[20px] h-5 px-1 text-[11px] font-bold text-white bg-red-600 rounded-full animate-pulse">
                        {pendingBackdates.length}
                      </span>
                    )}
                  </button>
                </div>
              )}
            </div>

            {cfg.casesSubtitle.trim() && (
              <p className="mt-1 text-xs text-slate-600 max-w-3xl">
                {cfg.casesSubtitle}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2 self-start">
            {/* Quick Home button for Puskesmas / Rumah Sakit */}
            {onBackToDinkes && (
              <button
                type="button"
                onClick={onBackToDinkes}
                title="Kembali cepat ke Halaman Dinkes"
                className="px-4 py-2 text-sm font-semibold bg-kemenkes-50 hover:bg-kemenkes-100 border border-kemenkes-200 text-kemenkes-900 rounded-xl transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 shadow-xs"
              >
                <Home className="w-4 h-4 text-kemenkes-700" />
                <span>{unitCfg.homeButtonLabel}</span>
              </button>
            )}
          </div>
        </div>

        {/* Action Buttons in Banner */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-kemenkes-900/10">
          <div className="flex items-center gap-2">
            {currentUser.role === 'dinkes' && pendingBackdates.length > 0 && (
              <button
                type="button"
                onClick={() => setShowBackdateModal(true)}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-300 text-amber-900 text-xs font-semibold hover:bg-amber-100 transition-colors"
              >
                <Clock className="w-3.5 h-3.5 text-amber-700" />
                <span>
                  {pendingBackdates.length} Permintaan Persetujuan Backdate Menunggu
                </span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {onPreviewFiltered && (
              <button
                type="button"
                onClick={() => onPreviewFiltered(filteredCases, `${monthLabel} 2026`)}
                className="px-4 py-2 text-sm font-medium bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <Eye className="w-4 h-4" />
                <span>Pratinjau ({filteredCases.length})</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onExportFiltered(filteredCases, `${monthLabel} 2026`)}
              className="px-4 py-2 text-sm font-medium bg-white border border-kemenkes-200 text-kemenkes-900 hover:bg-kemenkes-50 rounded-xl transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <FileSpreadsheet className="w-4 h-4 text-kemenkes-700" />
              <span>
                {cfg.casesBtnExcel} ({filteredCases.length})
              </span>
            </button>

            <button
              type="button"
              onClick={() => onExportFilteredPdf(filteredCases, `${monthLabel} 2026`)}
              className="px-4 py-2 text-sm font-medium bg-kemenkes-950 hover:bg-kemenkes-900 text-white rounded-xl transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 shadow-xs"
            >
              <Printer className="w-4 h-4" />
              <span>
                {cfg.casesBtnPdf} ({filteredCases.length})
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenNewCase}
              className="px-4 py-2 text-sm font-semibold bg-kemenkes-700 hover:bg-kemenkes-800 text-white rounded-xl transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 shadow-xs"
            >
              <Plus className="w-4 h-4" />
              <span>{cfg.casesBtnAdd}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Glass Filter Bar */}
      <div className="glass-panel rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6 gap-3">
        <div className="relative sm:col-span-2 lg:col-span-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={cfg.casesSearchPlaceholder}
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
          />
        </div>

        {isDinkes && (
          <select
            aria-label="Filter Kabupaten/Kota"
            value={selectedKab}
            onChange={(e) => {
              setSelectedKab(e.target.value);
              setSelectedKec('all');
              setSelectedKel('all');
            }}
            className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
          >
            <option value="all">Semua Kab/Kota (Jabar)</option>
            {kabupatenKotaList.map((kab) => (
              <option key={kab.id} value={kab.id}>
                {kab.name}
              </option>
            ))}
          </select>
        )}

        {(isDinkes || isRs) && (
          <select
            aria-label="Filter Kecamatan"
            value={selectedKec}
            onChange={(e) => {
              setSelectedKec(e.target.value);
              setSelectedKel('all');
            }}
            className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
          >
            <option value="all">Semua Kecamatan</option>
            {filterKecOptions.map((k) => (
              <option key={k.id} value={k.id}>
                Kec. {k.name}
              </option>
            ))}
          </select>
        )}

        {(currentUser.role === 'puskesmas' || filterKelOptions.length > 0) && (
          <select
            aria-label="Filter Desa/Kelurahan"
            value={selectedKel}
            onChange={(e) => setSelectedKel(e.target.value)}
            className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
          >
            <option value="all">Semua Desa/Kelurahan</option>
            {filterKelOptions.map((kel) => (
              <option key={kel.id} value={kel.id}>
                {kel.jenis === 'Desa' ? 'Desa' : 'Kel.'} {kel.name}
              </option>
            ))}
          </select>
        )}

        <select
          aria-label="Filter Bulan"
          value={selectedMonth}
          onChange={(e) => setSelectedMonth(Number(e.target.value))}
          className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
        >
          {BULAN_OPTIONS.map((b) => (
            <option key={b.value} value={b.value}>
              {b.label} 2026
            </option>
          ))}
        </select>

        <select
          aria-label="Filter Diagnosis"
          value={selectedDiag}
          onChange={(e) =>
            setSelectedDiag(e.target.value as 'all' | DiagnosisType)
          }
          className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
        >
          <option value="all">Semua Diagnosis</option>
          <option value="DD">DD (Demam Dengue)</option>
          <option value="DBD">DBD</option>
          <option value="SSD">SSD (Syok)</option>
          <option value="Suspek">Suspek DBD</option>
        </select>

        <select
          aria-label="Filter Status Verifikasi"
          value={selectedVerif}
          onChange={(e) =>
            setSelectedVerif(e.target.value as 'all' | VerificationStatus)
          }
          className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
        >
          <option value="all">Semua Status Verifikasi</option>
          <option value="Menunggu Verifikasi">Menunggu Verifikasi</option>
          <option value="Terverifikasi">Terverifikasi</option>
          <option value="Perlu Revisi">Perlu Revisi</option>
        </select>
      </div>

      {/* Bulk Action Bar (when rows are selected) */}
      {selectedCaseIds.length > 0 && (
        <div className="p-3 bg-teal-50 border border-teal-200 rounded-xl flex items-center justify-between gap-4 animate-in fade-in duration-150">
          <div className="text-xs font-semibold text-teal-950 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-teal-600" />
            <span>{selectedCaseIds.length} data kasus dipilih</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedCaseIds([])}
              className="px-3 py-1.5 text-xs font-medium border border-teal-300 bg-white text-teal-900 hover:bg-teal-100 rounded-lg transition-colors"
            >
              Batalkan Pilihan
            </button>
            {onDeleteCasesBatch && (
              <button
                type="button"
                onClick={() => setShowBatchDeleteModal(true)}
                className="px-3.5 py-1.5 text-xs font-semibold bg-red-600 hover:bg-red-700 text-white rounded-lg flex items-center gap-1.5 transition-colors shadow-2xs"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Hapus Kasus Terpilih ({selectedCaseIds.length})</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* DATA TABLE (With Checkbox, No. Urt, Tgl Lapor, Edit, Hapus) */}
      {/* ========================================================= */}
      <div className="glass-panel rounded-2xl overflow-hidden shadow-xs border border-kemenkes-900/10">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-kemenkes-900/15 bg-kemenkes-50 text-xs font-semibold text-kemenkes-950">
                {/* 1. Checkbox Header */}
                <th className="py-3 px-3 w-10 text-center">
                  <input
                    type="checkbox"
                    aria-label="Pilih semua baris"
                    checked={allFilteredSelected}
                    onChange={handleToggleSelectAll}
                    className="w-4 h-4 accent-teal-700 rounded cursor-pointer"
                  />
                </th>

                {/* 2. No. Urut */}
                <th className="py-3 px-2 w-12 text-center">No. Urt</th>

                {/* 3. No. Registrasi (Tersendiri) */}
                <th className="py-3 px-3 whitespace-nowrap">No. Registrasi</th>

                {/* 4. Nama Pasien & NIK (Bergabung) */}
                <th className="py-3 px-3">Nama Pasien & NIK</th>

                {/* 5. Tanggal Lahir, Usia & Kelompok Usia (Bergabung) */}
                <th className="py-3 px-3 whitespace-nowrap">Tgl Lahir & Usia</th>

                {/* 6. Tanggal Pencatatan */}
                <th className="py-3 px-3 whitespace-nowrap">Tanggal Pencatatan</th>

                {/* 7. Data Puskesmas / Klinik / RS Pelapor & Wilayah */}
                <th className="py-3 px-3">Faskes Pelapor & Wilayah</th>

                {/* 8. Tgl Sakit / Epi */}
                <th className="py-3 px-3 whitespace-nowrap">Tgl Sakit / Epi</th>

                {/* 9. Diag. & Lab */}
                <th className="py-3 px-3 whitespace-nowrap">Diag. & Lab</th>

                {/* 10. PE & ABJ */}
                <th className="py-3 px-3 whitespace-nowrap">PE & ABJ</th>

                {/* 11. Status Perawatan */}
                <th className="py-3 px-3 whitespace-nowrap">
                  Status Perawatan
                </th>

                {/* 12. Status Monitoring & Tanggal Monitoring */}
                <th className="py-3 px-3 whitespace-nowrap">
                  <span className="block">Status Monitoring</span>
                  <span className="block">& Tanggal Monitoring</span>
                </th>

                {/* 13. Status Akhir & Tanggal (Otomatis dari Monitoring Kasus) */}
                <th className="py-3 px-3 whitespace-nowrap">
                  <span className="block">Status Akhir</span>
                  <span className="block">& Tanggal</span>
                </th>

                {/* 14. Verifikasi */}
                <th className="py-3 px-3 whitespace-nowrap">Verifikasi</th>

                {/* 15. Tombol Aksi (Edit & Hapus) */}
                <th className="py-3 px-3 text-center whitespace-nowrap">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-kemenkes-900/8 text-sm">
              {filteredCases.map((c, index) => {
                const isSelected = selectedCaseIds.includes(c.id);
                return (
                  <tr
                    key={c.id}
                    onClick={() => onSelectCase(c)}
                    className={`hover:bg-teal-50/40 cursor-pointer transition-colors ${
                      isSelected ? 'bg-teal-50/70' : ''
                    }`}
                  >
                    {/* 1. Checkbox Row */}
                    <td
                      className="py-3 px-3 text-center"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <input
                        type="checkbox"
                        aria-label={`Pilih baris ${c.namaPasien}`}
                        checked={isSelected}
                        onChange={() => handleToggleRow(c.id)}
                        className="w-4 h-4 accent-teal-700 rounded cursor-pointer"
                      />
                    </td>

                    {/* 2. No. Urut */}
                    <td className="py-3 px-2 text-center">
                      <span className="text-xs font-mono font-semibold text-slate-500 tabular-nums">
                        {index + 1}
                      </span>
                    </td>

                    {/* 3. No. Registrasi (Kolom Tersendiri) */}
                    <td className="py-3 px-3 whitespace-nowrap">
                      <div className="font-mono font-bold text-xs text-kemenkes-950 tabular-nums">
                        {c.noRegister}
                      </div>
                    </td>

                    {/* 4. Nama Pasien & NIK (Bergabung) */}
                    <td className="py-3 px-3">
                      <div className="font-bold text-kemenkes-950 uppercase tracking-tight">
                        {c.namaPasien}
                        {c.isKlbFlag && (
                          <span className="ml-2 text-[10px] font-bold px-1.5 py-0.5 rounded bg-red-100 text-red-800 border border-red-300">
                            KLB
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-600 font-mono tabular-nums mt-0.5">
                        {c.nikBelumDiketahui || c.nik === '0000000000000000'
                          ? 'NIK: Belum Diketahui'
                          : `NIK: ${c.nik}`}
                      </div>
                    </td>

                    {/* 5. Tanggal Lahir, Usia & Kelompok Usia (Bergabung) */}
                    <td className="py-3 px-3 whitespace-nowrap">
                      <div className="text-xs font-mono font-semibold text-slate-900 tabular-nums">
                        {c.tanggalLahir ? formatDateId(c.tanggalLahir) : '-'}
                      </div>
                      <div className="text-xs text-slate-600 font-mono tabular-nums mt-0.5">
                        {c.umur} th ({c.kelompokUsia || getAgeGroup(c.umur)}) ·{' '}
                        <span className="font-sans font-semibold">
                          {c.jenisKelamin === 'L' ? 'L' : 'P'}
                        </span>
                      </div>
                    </td>

                    {/* 6. Tanggal Laporan */}
                    <td className="py-3 px-3 whitespace-nowrap">
                      <div className="text-xs font-mono font-semibold text-slate-900 tabular-nums">
                        {formatDateId(c.tanggalLapor)}
                      </div>
                      {c.isBackdate && (
                        <div className="mt-0.5">
                          {c.backdateStatus === 'Disetujui' && (
                            <span className="inline-block text-[10px] font-semibold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-300">
                              Backdate Disetujui
                            </span>
                          )}
                          {c.backdateStatus === 'Menunggu Persetujuan Dinkes' && (
                            <span className="inline-block text-[10px] font-semibold px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300">
                              Usulan Backdate
                            </span>
                          )}
                          {c.backdateStatus === 'Ditolak' && (
                            <span className="inline-block text-[10px] font-semibold px-1.5 py-0.5 rounded bg-red-100 text-red-800 border border-red-300">
                              Backdate Ditolak
                            </span>
                          )}
                        </div>
                      )}
                    </td>

                    {/* 7. Data Puskesmas / RS Pelapor & Wilayah */}
                    <td className="py-3 px-3">
                      <div className="text-xs font-bold text-kemenkes-950 flex items-center gap-1.5">
                        <Building2 className="w-3.5 h-3.5 text-teal-700 shrink-0" />
                        <span>
                          {pkmMap.get(c.puskesmasId) ?? c.reportedByName ?? c.puskesmasId}
                        </span>
                      </div>
                      <div className="text-xs text-slate-600 mt-0.5">
                        {(() => {
                          const kelObj = kelMap.get(c.kelurahanId);
                          const prefix = kelObj?.jenis === 'Desa' ? 'Desa' : 'Kel.';
                          return `${prefix} ${kelObj?.name ?? '-'}, Kec. ${
                            kecMap.get(c.kecamatanId) ?? '-'
                          }`;
                        })()}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        Faskes/RS Perawat: {c.faskesPerawat || '-'}
                      </div>
                    </td>

                    {/* 8. Tgl Sakit / Epi */}
                    <td className="py-3 px-3 whitespace-nowrap">
                      <div className="text-xs font-mono tabular-nums text-slate-900">
                        {formatDateId(c.tanggalSakit)}
                      </div>
                      <div className="text-xs font-mono tabular-nums text-slate-600 mt-0.5">
                        Minggu ke-{c.mingguEpidemiologi}
                      </div>
                    </td>

                    {/* 9. Diag. & Lab */}
                    <td className="py-3 px-3 whitespace-nowrap">
                      <div className="text-xs font-bold text-kemenkes-950">
                        {(() => {
                          const cats =
                            c.caseCategories && c.caseCategories.length > 0
                              ? c.caseCategories
                              : ['Dengue'];
                          const diagParts: string[] = [];
                          if (c.categoryDiagnoses?.dengue) {
                            diagParts.push(c.categoryDiagnoses.dengue);
                          }
                          if (c.categoryDiagnoses?.chikungunya) {
                            diagParts.push(c.categoryDiagnoses.chikungunya);
                          }
                          if (c.categoryDiagnoses?.malaria) {
                            diagParts.push(c.categoryDiagnoses.malaria);
                          }
                          return diagParts.length > 0
                            ? `${cats.join(', ')} (${diagParts.join(' · ')})`
                            : c.diagnosis;
                        })()}
                      </div>
                      <div className="text-xs font-mono tabular-nums text-slate-600 mt-0.5">
                        {(!c.caseCategories || c.caseCategories.includes('Dengue')) && (
                          <span>
                            NS1 {c.lab.ns1} · Tr {formatNumberId(c.lab.trombosit)} /uL
                          </span>
                        )}
                        {c.caseCategories?.includes('Chikungunya') && (
                          <span>
                            {!c.caseCategories.includes('Dengue') ? '' : ' · '}IgM Chik{' '}
                            {c.lab.chikungunyaIgm || 'Belum Diperiksa'}
                          </span>
                        )}
                        {c.caseCategories?.includes('Malaria') && (
                          <span>
                            {!c.caseCategories.includes('Dengue') &&
                            !c.caseCategories.includes('Chikungunya')
                              ? ''
                              : ' · '}
                            RDT Mal {c.lab.malariaRdt || 'Belum Diperiksa'}
                          </span>
                        )}
                      </div>
                    </td>

                    {/* 10. PE & ABJ */}
                    <td className="py-3 px-3 whitespace-nowrap">
                      <div
                        className={`text-xs font-semibold ${
                          c.pe.statusPe === 'Sudah PE'
                            ? 'text-teal-700'
                            : 'text-amber-700'
                        }`}
                      >
                        {c.pe.statusPe}
                      </div>
                      <div className="text-xs font-mono tabular-nums text-slate-600 mt-0.5">
                        {c.pe.statusPe === 'Sudah PE'
                          ? `ABJ ${formatDecimalId(c.pe.abj, 1)}%`
                          : 'Menunggu PE'}
                      </div>
                    </td>

                    {/* 11. Status Perawatan & Tanggal Masuk Faskes */}
                    <td className="py-3 px-3 whitespace-nowrap">
                      {c.statusPerawatan === 'Rawat Jalan' ? (
                        <span className="inline-block text-xs font-semibold px-2.5 py-0.5 rounded-md bg-sky-100 text-sky-800 border border-sky-200">
                          Rawat Jalan
                        </span>
                      ) : (
                        <span className="inline-block text-xs font-semibold px-2.5 py-0.5 rounded-md bg-indigo-100 text-indigo-800 border border-indigo-200">
                          Rawat Inap
                        </span>
                      )}
                      <div className="text-[11px] font-mono tabular-nums text-slate-600 mt-1">
                        Masuk:{' '}
                        <span className="font-semibold text-slate-800">
                          {c.tanggalMasukFaskes
                            ? formatDateId(c.tanggalMasukFaskes)
                            : '-'}
                        </span>
                      </div>
                    </td>

                    {/* 12. Status Monitoring & Tanggal Monitoring */}
                    <td className="py-3 px-3 max-w-[240px]">
                      {(() => {
                        const isFinalized = c.statusAkhir === 'Sembuh' || c.statusAkhir === 'Meninggal';
                        const statusLabel = isFinalized
                          ? 'Selesai Perawatan'
                          : c.statusPerawatan === 'Rawat Jalan'
                            ? 'Aktif Dipantau'
                            : 'Dalam Perawatan';
                        const logs = c.monitoringLogs || [];
                        return (
                          <div className="space-y-1.5 py-0.5">
                            <div>
                              <span
                                className={`inline-block text-xs font-semibold px-2 py-0.5 rounded-md border ${
                                  isFinalized
                                    ? 'bg-teal-100 text-teal-800 border-teal-200'
                                    : c.statusPerawatan === 'Rawat Jalan'
                                      ? 'bg-sky-50 text-sky-800 border-sky-200'
                                      : 'bg-indigo-50 text-indigo-800 border-indigo-200'
                                }`}
                              >
                                {statusLabel}
                              </span>
                            </div>

                            <div className="text-[11px] font-medium text-slate-800 flex items-center gap-1">
                              <Building2 className="w-3 h-3 text-teal-700 shrink-0" />
                              <span className="truncate">{c.faskesPerawat || '-'}</span>
                            </div>

                            {/* Histori Log Pemantauan Harian */}
                            {logs.length > 0 ? (
                              <div className="space-y-1 mt-1 max-h-36 overflow-y-auto pr-1">
                                {logs.map((log) => (
                                  <div
                                    key={log.id}
                                    className="p-1.5 rounded bg-slate-50 border border-slate-200 text-[11px] font-mono tabular-nums space-y-0.5"
                                  >
                                    <div className="flex items-center justify-between font-bold text-slate-900">
                                      <span>
                                        {formatDateId(log.tanggalPantau)} (H-{log.hariKe})
                                      </span>
                                      <span
                                        className={
                                          log.kondisiKlinis === 'Kritis'
                                            ? 'text-red-700'
                                            : log.kondisiKlinis === 'Perlu Perhatian'
                                              ? 'text-amber-700'
                                              : 'text-emerald-700'
                                        }
                                      >
                                        {log.kondisiKlinis}
                                      </span>
                                    </div>
                                    <div className="text-slate-600">
                                      Suhu {log.suhuTubuh}°C
                                      {log.trombosit ? ` · Tr ${formatNumberId(log.trombosit)}` : ''}
                                    </div>
                                    {log.catatan && (
                                      <div className="text-slate-500 font-sans italic truncate">
                                        {log.catatan}
                                      </div>
                                    )}
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <div className="text-[11px] text-slate-500 italic">
                                Belum ada riwayat pantau harian
                              </div>
                            )}
                          </div>
                        );
                      })()}
                    </td>

                    {/* 13. Status Akhir & Tanggal (Otomatis dari Monitoring Kasus) */}
                    <td className="py-3 px-3 whitespace-nowrap">
                      {c.statusAkhir === 'Sembuh' ||
                      c.statusAkhir === 'Meninggal' ? (
                        <>
                          <span
                            className={`inline-block text-xs font-semibold px-2 py-0.5 rounded-md border ${
                              c.statusAkhir === 'Meninggal'
                                ? 'bg-red-100 text-red-700 border-red-200'
                                : 'bg-emerald-100 text-emerald-800 border-emerald-200'
                            }`}
                          >
                            {c.statusAkhir}
                          </span>
                          <div className="text-[11px] font-mono tabular-nums text-slate-600 mt-1">
                            <span className="font-semibold text-slate-800">
                              {formatDateId(
                                c.tanggalAkhirPemantauan ||
                                  c.updatedAt.slice(0, 10)
                              )}
                            </span>
                          </div>
                        </>
                      ) : (
                        <span className="text-xs font-mono text-slate-400">-</span>
                      )}
                    </td>

                    {/* 13. Verifikasi */}
                    <td
                      className="py-3 px-3 whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span
                          className={`text-xs font-semibold ${
                            c.verificationStatus === 'Terverifikasi'
                              ? 'text-teal-700'
                              : c.verificationStatus === 'Perlu Revisi'
                                ? 'text-red-700'
                                : 'text-amber-700'
                          }`}
                        >
                          {c.verificationStatus}
                        </span>
                        {currentUser.role === 'dinkes' &&
                          c.verificationStatus === 'Menunggu Verifikasi' && (
                            <button
                              type="button"
                              onClick={() => onQuickVerify(c.id)}
                              title="Verifikasi Cepat"
                              className="p-1 text-teal-700 hover:bg-teal-50 rounded-lg border border-teal-200 transition-colors"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                      </div>
                    </td>

                    {/* 14. Tombol Aksi (Edit & Hapus) */}
                    <td
                      className="py-3 px-3 text-center whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center justify-center gap-1.5">
                        {/* Tombol Edit */}
                        <button
                          type="button"
                          onClick={() => onEditCase(c)}
                          title="Edit Laporan Kasus"
                          className="p-1.5 rounded-lg border border-blue-200 bg-white hover:bg-blue-50 text-blue-700 hover:text-blue-900 transition-colors shadow-2xs"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>

                        {/* Tombol Hapus */}
                        <button
                          type="button"
                          onClick={() => setCaseToDelete(c)}
                          title="Hapus Laporan Kasus"
                          className="p-1.5 rounded-lg border border-red-200 bg-white hover:bg-red-50 text-red-700 hover:text-red-900 transition-colors shadow-2xs"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredCases.length === 0 && (
                <tr>
                  <td colSpan={15} className="py-12 text-center">
                    <p className="text-sm font-medium text-slate-700">
                      Tidak ditemukan data kasus sesuai filter saat ini.
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      Ubah kata kunci pencarian atau tambahkan laporan kasus baru.
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination / Load More Footer */}
      {(hasMoreCases || totalCloudCasesCount !== null) && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 bg-white border border-slate-200 rounded-2xl shadow-2xs">
          <div className="text-xs text-slate-600">
            Menampilkan <span className="font-semibold text-slate-900">{scopedCases.length}</span> kasus dimuat
            {totalCloudCasesCount !== null && (
              <span> (Total cloud: <span className="font-semibold text-slate-900">{totalCloudCasesCount}</span>)</span>
            )}
          </div>
          {hasMoreCases && (
            <button
              type="button"
              onClick={onLoadMoreCases}
              disabled={loadingMoreCases}
              className="px-4 py-2 text-xs font-bold text-kemenkes-900 bg-kemenkes-50 hover:bg-kemenkes-100 border border-kemenkes-200 rounded-xl transition-colors shadow-2xs flex items-center gap-2 disabled:opacity-50"
            >
              {loadingMoreCases ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-kemenkes-900 border-t-transparent rounded-full animate-spin" />
                  <span>Memuat Kasus Lainnya...</span>
                </>
              ) : (
                <span>Muat Kasus Lainnya (50 berikutnya)</span>
              )}
            </button>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL / DRAWER: Persetujuan Backdate Tanggal Lapor (Dinkes) */}
      {/* ========================================================= */}
      {showBackdateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-xs">
          <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
            <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-amber-50">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-amber-100 text-amber-800 rounded-xl">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-amber-950">
                    Permintaan Persetujuan Backdate Tanggal Pelaporan
                  </h3>
                  <p className="text-xs text-amber-800">
                    Persetujuan perubahan tanggal lapor kasus DBD dari unit Puskesmas / Rumah Sakit
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowBackdateModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4">
              {pendingBackdates.length === 0 ? (
                <div className="text-center py-10 space-y-2">
                  <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <h4 className="text-sm font-bold text-slate-800">
                    Tidak Ada Permintaan Backdate Menunggu
                  </h4>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto">
                    Seluruh permohonan tanggal pelaporan backdate dari faskes telah selesai ditindaklanjuti.
                  </p>
                </div>
              ) : (
                pendingBackdates.map((item) => (
                  <div
                    key={item.id}
                    className="p-4 rounded-xl border border-amber-200 bg-amber-50/50 hover:bg-amber-50 space-y-3 transition-colors shadow-2xs"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-amber-200/60 pb-2.5">
                      <div>
                        <div className="font-bold text-sm text-slate-900 uppercase">
                          {item.namaPasien}
                        </div>
                        <div className="text-xs font-mono text-slate-600">
                          {item.noRegister} · Unit:{' '}
                          <span className="font-semibold text-slate-800">
                            {pkmMap.get(item.puskesmasId) ?? item.puskesmasId}
                          </span>
                        </div>
                      </div>

                      <div className="text-xs text-right">
                        <span className="px-2 py-0.5 rounded-md font-semibold bg-amber-100 text-amber-900 border border-amber-300">
                          Menunggu Persetujuan
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div className="p-2.5 rounded-lg bg-white border border-slate-200">
                        <div className="text-slate-500 font-medium">Tanggal Pencatatan Tercatat:</div>
                        <div className="text-slate-900 font-bold font-mono text-sm mt-0.5">
                          {formatDateId(item.tanggalLapor)}
                        </div>
                      </div>

                      <div className="p-2.5 rounded-lg bg-white border border-amber-300">
                        <div className="text-amber-800 font-medium">
                          Usulan Tanggal Backdate:
                        </div>
                        <div className="text-amber-950 font-bold font-mono text-sm mt-0.5">
                          {item.backdateProposedDate
                            ? formatDateId(item.backdateProposedDate)
                            : '-'}
                        </div>
                      </div>
                    </div>

                    <div className="text-xs bg-white p-2.5 rounded-lg border border-slate-200">
                      <span className="font-semibold text-slate-700">Alasan Backdate: </span>
                      <span className="text-slate-900">{item.backdateReason || '-'}</span>
                    </div>

                    {/* Action Buttons: Setujui vs Tolak */}
                    <div className="flex items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          if (onRejectBackdate) {
                            onRejectBackdate(item.id);
                          }
                        }}
                        className="px-3 py-1.5 text-xs font-semibold text-red-700 bg-white hover:bg-red-50 border border-red-300 rounded-xl transition-colors flex items-center gap-1.5"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Tolak Pengajuan</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          if (onApproveBackdate) {
                            onApproveBackdate(item.id);
                          }
                        }}
                        className="px-4 py-1.5 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl transition-colors shadow-2xs flex items-center gap-1.5"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Setujui Tanggal Backdate</span>
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="p-4 border-t border-slate-200 bg-slate-50 flex justify-end">
              <button
                type="button"
                onClick={() => setShowBackdateModal(false)}
                className="px-4 py-2 text-xs font-semibold border border-slate-300 text-slate-700 hover:bg-slate-100 rounded-xl"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL: Konfirmasi Hapus Data Kasus Tunggal                 */}
      {/* ========================================================= */}
      {caseToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-xs">
          <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl border border-slate-200 p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3 text-red-600">
              <div className="p-2.5 rounded-full bg-red-100">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Hapus Laporan Kasus
                </h3>
                <p className="text-xs text-slate-500">
                  Tindakan ini tidak dapat dibatalkan.
                </p>
              </div>
            </div>

            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs space-y-1">
              <div>
                <span className="text-slate-500">Pasien:</span>{' '}
                <span className="font-bold text-slate-900">{caseToDelete.namaPasien}</span>
              </div>
              <div>
                <span className="text-slate-500">No. Register:</span>{' '}
                <span className="font-mono text-slate-800">{caseToDelete.noRegister}</span>
              </div>
              <div>
                <span className="text-slate-500">Tanggal Lapor:</span>{' '}
                <span className="font-mono text-slate-800">
                  {formatDateId(caseToDelete.tanggalLapor)}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setCaseToDelete(null)}
                className="px-4 py-2 text-xs font-semibold border border-slate-300 text-slate-700 hover:bg-slate-100 rounded-xl"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmSingleDelete}
                className="px-4 py-2 text-xs font-bold bg-red-600 hover:bg-red-700 text-white rounded-xl shadow-xs"
              >
                Ya, Hapus Kasus
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL: Konfirmasi Hapus Kasus Terpilih (Batch)             */}
      {/* ========================================================= */}
      {showBatchDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-xs">
          <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl border border-slate-200 p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3 text-red-600">
              <div className="p-2.5 rounded-full bg-red-100">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Hapus {selectedCaseIds.length} Kasus Terpilih
                </h3>
                <p className="text-xs text-slate-500">
                  Seluruh data laporan kasus terpilih akan dihapus dari sistem.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowBatchDeleteModal(false)}
                className="px-4 py-2 text-xs font-semibold border border-slate-300 text-slate-700 hover:bg-slate-100 rounded-xl"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmBatchDelete}
                className="px-4 py-2 text-xs font-bold bg-red-600 hover:bg-red-700 text-white rounded-xl shadow-xs"
              >
                Ya, Hapus Semua Terpilih
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
