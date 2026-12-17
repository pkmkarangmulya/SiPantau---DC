import { useMemo, useState } from 'react';
import { Download, FileSpreadsheet, Home, Printer, Eye } from 'lucide-react';
import { ExportPreviewModal } from './ExportPreviewModal';
import {
  DbdCase,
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
  computeRegionalRecap,
  formatDecimalId,
} from '../utils/epidemiology';
import { exportDbdWorkbook } from '../utils/excelExport';
import {
  exportDbdPdfReport,
  formatTitimangsaDate,
  PdfPageOrientation,
  PdfTitimangsa,
} from '../utils/pdfExport';
import {
  DEFAULT_DINKES_PAGE_SETTINGS,
  DEFAULT_PUSKESMAS_PAGE_SETTINGS,
  DEFAULT_RS_PAGE_SETTINGS,
} from '../utils/themeRegistry';

interface ExportCenterViewProps {
  currentUser: UserAccount;
  rawAccount?: UserAccount | null;
  scopedCases: DbdCase[];
  kabupatenKotaList: KabupatenKota[];
  kecamatanList: Kecamatan[];
  puskesmasList: Puskesmas[];
  kelurahanList: Kelurahan[];
  dinkesSettings?: DinkesPageSettings;
  puskesmasSettings?: PuskesmasPageSettings;
  rsSettings?: RsPageSettings;
  onBackToDinkes?: () => void;
}

const DEFAULT_EXPORT_TITLE =
  'Laporan Program Pengendalian Demam Berdarah Dengue (DBD)';

export function ExportCenterView({
  currentUser,
  rawAccount,
  scopedCases,
  kabupatenKotaList,
  kecamatanList,
  puskesmasList,
  kelurahanList,
  dinkesSettings = DEFAULT_DINKES_PAGE_SETTINGS,
  puskesmasSettings = DEFAULT_PUSKESMAS_PAGE_SETTINGS,
  rsSettings = DEFAULT_RS_PAGE_SETTINGS,
  onBackToDinkes,
}: ExportCenterViewProps) {
  const isDinkes = currentUser.role === 'dinkes';
  const isPkm = currentUser.role === 'puskesmas';
  const isRs = currentUser.role === 'rumah_sakit';
  const unitCfg = isRs ? rsSettings : puskesmasSettings;
  const cfg = isDinkes ? dinkesSettings : unitCfg;
  const rsKabId = currentUser.kabupatenKotaId || 'kab-3205';

  const [reportTitle, setReportTitle] = useState<string>(DEFAULT_EXPORT_TITLE);
  const [pdfOrientation, setPdfOrientation] =
    useState<PdfPageOrientation>('landscape');
  const [selectedMonth, setSelectedMonth] = useState<number>(0);
  const [selectedKab, setSelectedKab] = useState<string>('all');
  const [selectedKec, setSelectedKec] = useState<string>('all');
  const [selectedVerif, setSelectedVerif] = useState<'all' | VerificationStatus>(
    'all'
  );
  const [includeRecapKab, setIncludeRecapKab] = useState(isDinkes);
  const [includeRecapKec, setIncludeRecapKec] = useState(isDinkes || isRs);
  const [includeRecapPkm, setIncludeRecapPkm] = useState(true);
  const [includeRecapKel, setIncludeRecapKel] = useState(true);
  const [includeCases, setIncludeCases] = useState(true);
  const [includePe, setIncludePe] = useState(true);
  const [includeBulanan, setIncludeBulanan] = useState(true);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [exportMessage, setExportMessage] = useState<string | null>(null);

  const availableKecamatan = useMemo(() => {
    if (isRs) {
      return kecamatanList.filter((k) => k.kabupatenKotaId === rsKabId);
    }
    if (selectedKab === 'all') return kecamatanList;
    return kecamatanList.filter((k) => k.kabupatenKotaId === selectedKab);
  }, [kecamatanList, selectedKab, isRs, rsKabId]);

  const filteredCases = useMemo(() => {
    return scopedCases.filter((c) => {
      if (selectedMonth !== 0) {
        const m = Number(c.tanggalSakit.slice(5, 7));
        if (m !== selectedMonth) return false;
      }
      if (selectedKab !== 'all' && c.kabupatenKotaId !== selectedKab) return false;
      if (selectedKec !== 'all' && c.kecamatanId !== selectedKec) return false;
      if (selectedVerif !== 'all' && c.verificationStatus !== selectedVerif)
        return false;
      return true;
    });
  }, [scopedCases, selectedMonth, selectedKab, selectedKec, selectedVerif]);

  const scopedKabupaten = useMemo(() => {
    if ((isPkm || isRs) && (currentUser.kabupatenKotaId || isRs)) {
      const targetKab = currentUser.kabupatenKotaId || rsKabId;
      return kabupatenKotaList.filter((k) => k.id === targetKab);
    }
    if (selectedKab !== 'all') {
      return kabupatenKotaList.filter((k) => k.id === selectedKab);
    }
    return kabupatenKotaList;
  }, [currentUser.kabupatenKotaId, isPkm, isRs, rsKabId, kabupatenKotaList, selectedKab]);

  const scopedKecamatan = useMemo(() => {
    if (isPkm && currentUser.kecamatanId) {
      return kecamatanList.filter((k) => k.id === currentUser.kecamatanId);
    }
    if (isRs) {
      if (selectedKec !== 'all') {
        return kecamatanList.filter((k) => k.id === selectedKec);
      }
      return kecamatanList.filter((k) => k.kabupatenKotaId === rsKabId);
    }
    if (selectedKec !== 'all') {
      return kecamatanList.filter((k) => k.id === selectedKec);
    }
    if (selectedKab !== 'all') {
      return kecamatanList.filter((k) => k.kabupatenKotaId === selectedKab);
    }
    return kecamatanList;
  }, [currentUser.kecamatanId, isPkm, isRs, rsKabId, kecamatanList, selectedKab, selectedKec]);

  const scopedPuskesmas = useMemo(() => {
    if (isPkm && currentUser.puskesmasId) {
      return puskesmasList.filter((p) => p.id === currentUser.puskesmasId);
    }
    if (isRs) {
      const base = puskesmasList.filter(
        (p) => p.kabupatenKotaId === rsKabId && p.facilityType !== 'rs_klinik'
      );
      if (selectedKec !== 'all') {
        return base.filter((p) => p.kecamatanId === selectedKec);
      }
      return base;
    }
    if (selectedKec !== 'all') {
      return puskesmasList.filter((p) => p.kecamatanId === selectedKec);
    }
    if (selectedKab !== 'all') {
      return puskesmasList.filter((p) => p.kabupatenKotaId === selectedKab);
    }
    return puskesmasList;
  }, [currentUser.puskesmasId, isPkm, isRs, rsKabId, puskesmasList, selectedKab, selectedKec]);

  const scopedKelurahan = useMemo(() => {
    if (isPkm && currentUser.puskesmasId) {
      return kelurahanList.filter((k) => k.puskesmasId === currentUser.puskesmasId);
    }
    if (isRs) {
      if (selectedKec !== 'all') {
        return kelurahanList.filter((k) => k.kecamatanId === selectedKec);
      }
      return kelurahanList.filter((k) => k.kabupatenKotaId === rsKabId);
    }
    if (selectedKec !== 'all') {
      return kelurahanList.filter((k) => k.kecamatanId === selectedKec);
    }
    if (selectedKab !== 'all') {
      return kelurahanList.filter((k) => k.kabupatenKotaId === selectedKab);
    }
    return kelurahanList;
  }, [currentUser.puskesmasId, isPkm, isRs, rsKabId, kelurahanList, selectedKab, selectedKec]);

  const recapKab = useMemo(
    () =>
      computeRegionalRecap(
        filteredCases,
        'kabupaten',
        scopedKecamatan,
        scopedPuskesmas,
        scopedKelurahan,
        scopedKabupaten
      ),
    [filteredCases, scopedKecamatan, scopedPuskesmas, scopedKelurahan, scopedKabupaten]
  );

  const recapKec = useMemo(
    () =>
      computeRegionalRecap(
        filteredCases,
        'kecamatan',
        scopedKecamatan,
        scopedPuskesmas,
        scopedKelurahan,
        scopedKabupaten
      ),
    [filteredCases, scopedKecamatan, scopedPuskesmas, scopedKelurahan, scopedKabupaten]
  );

  const recapPkm = useMemo(
    () =>
      computeRegionalRecap(
        filteredCases,
        'puskesmas',
        scopedKecamatan,
        scopedPuskesmas,
        scopedKelurahan,
        scopedKabupaten
      ),
    [filteredCases, scopedKecamatan, scopedPuskesmas, scopedKelurahan, scopedKabupaten]
  );

  const recapKel = useMemo(
    () =>
      computeRegionalRecap(
        filteredCases,
        'kelurahan',
        scopedKecamatan,
        scopedPuskesmas,
        scopedKelurahan,
        scopedKabupaten
      ),
    [filteredCases, scopedKecamatan, scopedPuskesmas, scopedKelurahan, scopedKabupaten]
  );

  const monthLabel =
    BULAN_OPTIONS.find((b) => b.value === selectedMonth)?.label || 'Semua Bulan';

  const myPuskesmas = useMemo(
    () => puskesmasList.find((p) => p.id === currentUser.puskesmasId) ?? null,
    [puskesmasList, currentUser.puskesmasId]
  );

  const scopeLabel = useMemo(() => {
    return isPkm || isRs
      ? myPuskesmas?.name || currentUser.unitName
      : selectedKec !== 'all'
        ? `Kecamatan ${kecamatanList.find((k) => k.id === selectedKec)?.name ?? ''}`
        : selectedKab !== 'all'
          ? kabupatenKotaList.find((k) => k.id === selectedKab)?.name ?? 'Jawa Barat'
          : `Seluruh Provinsi Jawa Barat (${kabupatenKotaList.length} Kab/Kota)`;
  }, [isPkm, isRs, myPuskesmas, currentUser.unitName, selectedKec, kecamatanList, selectedKab, kabupatenKotaList]);

  const handleDownload = (customTitle?: string) => {
    if (
      !includeRecapKab &&
      !includeRecapKec &&
      !includeRecapPkm &&
      !includeRecapKel &&
      !includeCases &&
      !includePe &&
      !includeBulanan
    ) {
      setExportMessage('Pilih minimal satu worksheet untuk diekspor.');
      return;
    }

    const effectiveTitle =
      (customTitle ?? reportTitle).trim() || DEFAULT_EXPORT_TITLE;

    const slug =
      isPkm || isRs
        ? currentUser.unitName.toLowerCase().replace(/\s+/g, '_')
        : 'dinkes_jabar';

    exportDbdWorkbook(
      {
        cases: filteredCases,
        recapKabupaten: recapKab,
        recapKecamatan: recapKec,
        recapPuskesmas: recapPkm,
        recapKelurahan: recapKel,
        kabupatenKotaList,
        kecamatanList,
        puskesmasList,
        kelurahanList,
      },
      {
        filename: `Laporan_DBD_${slug}_${new Date().toISOString().slice(0, 10)}.xlsx`,
        reportTitle: effectiveTitle,
        includeRecapKabupaten: includeRecapKab,
        includeRecapKecamatan: includeRecapKec,
        includeRecapPuskesmas: includeRecapPkm,
        includeRecapKelurahan: includeRecapKel,
        includeCaseDetails: includeCases,
        includePeVector: includePe,
        includeLaporanBulananGolonganUmur: includeBulanan,
        periodLabel: `${monthLabel} 2026`,
        scopeLabel,
        exportedBy: `${currentUser.name} (${currentUser.unitName})`,
      }
    );

    setExportMessage(
      `File Excel "${effectiveTitle}" berhasil dibuat dengan ${filteredCases.length} baris data kasus dan rekap wilayah.`
    );
  };

  const accountSource = rawAccount ?? currentUser;
  const titimangsa: PdfTitimangsa = useMemo(
    () => ({
      lokasiDefault: 'Garut',
      tanggalCetak: new Date(),
      namaProgramer: accountSource.name,
      nipProgramer: accountSource.nip || '-',
      namaKepalaPuskesmas: myPuskesmas?.kepalaPuskesmas || '-',
      nipKepalaPuskesmas: myPuskesmas?.nipKepalaPuskesmas || '-',
      kepalaLabel: isRs ? 'Direktur / Pimpinan RS' : 'Kepala Puskesmas',
    }),
    [accountSource.name, accountSource.nip, myPuskesmas, isRs]
  );

  const handleDownloadPdf = (
    customTitle?: string,
    customOrientation?: PdfPageOrientation
  ) => {
    if (
      !includeRecapKab &&
      !includeRecapKec &&
      !includeRecapPkm &&
      !includeRecapKel &&
      !includeCases &&
      !includePe &&
      !includeBulanan
    ) {
      setExportMessage('Pilih minimal satu bagian laporan untuk dicetak ke PDF.');
      return;
    }

    const effectiveTitle =
      (customTitle ?? reportTitle).trim() || DEFAULT_EXPORT_TITLE;
    const effectiveOrientation = customOrientation ?? pdfOrientation;

    const slug =
      isPkm || isRs
        ? (myPuskesmas?.name || currentUser.unitName)
            .toLowerCase()
            .replace(/\s+/g, '_')
        : 'dinkes_jabar';

    exportDbdPdfReport(
      {
        cases: filteredCases,
        recapKabupaten: recapKab,
        recapKecamatan: recapKec,
        recapPuskesmas: recapPkm,
        recapKelurahan: recapKel,
        kabupatenKotaList,
        kecamatanList,
        puskesmasList,
        kelurahanList,
      },
      {
        filename: `Laporan_DBD_${slug}_${new Date().toISOString().slice(0, 10)}.pdf`,
        title: effectiveTitle,
        orientation: effectiveOrientation,
        periodLabel: `${monthLabel} 2026`,
        scopeLabel,
        unitAddress: myPuskesmas?.address,
        includeRecapKabupaten: includeRecapKab,
        includeRecapKecamatan: includeRecapKec,
        includeRecapPuskesmas: includeRecapPkm,
        includeRecapKelurahan: includeRecapKel,
        includeCaseDetails: includeCases,
        includePeVector: includePe,
        includeLaporanBulananGolonganUmur: includeBulanan,
        titimangsa,
      }
    );

    setExportMessage(
      `Laporan PDF (${effectiveOrientation === 'portrait' ? 'Portrait' : 'Landscape'}, ${filteredCases.length} data kasus) berhasil dicetak/diunduh.`
    );
  };

  return (
    <div className="space-y-6">
      <div className="glass-panel rounded-2xl p-5 lg:p-6 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-kemenkes-950 tracking-tight">
            {cfg.exportTitle}
          </h1>
          {cfg.exportSubtitle.trim() && (
            <p className="mt-1 text-xs text-slate-600 max-w-3xl">
              {cfg.exportSubtitle}
            </p>
          )}
        </div>

        {onBackToDinkes && (
          <button
            type="button"
            onClick={onBackToDinkes}
            title="Kembali cepat ke Halaman Dinkes"
            className="self-start px-4 py-2 text-sm font-semibold bg-kemenkes-50 hover:bg-kemenkes-100 border border-kemenkes-200 text-kemenkes-900 rounded-xl transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 shadow-xs"
          >
            <Home className="w-4 h-4 text-kemenkes-700" />
            <span>{unitCfg.homeButtonLabel}</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 glass-panel rounded-2xl p-6 space-y-5">
          <div>
            <h2 className="font-display text-base font-bold text-kemenkes-950">
              {cfg.exportConfigTitle}
            </h2>
            {cfg.exportConfigSubtitle.trim() && (
              <p className="mt-0.5 text-xs text-slate-600">
                {cfg.exportConfigSubtitle}
              </p>
            )}
          </div>

          <div className="space-y-3.5">
            <div>
              <label
                htmlFor="export-report-title"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Judul Laporan
              </label>
              <input
                id="export-report-title"
                type="text"
                value={reportTitle}
                onChange={(e) => setReportTitle(e.target.value)}
                placeholder={DEFAULT_EXPORT_TITLE}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
              />
            </div>

            <div>
              <div className="block text-xs font-medium text-slate-700 mb-1">
                Orientasi Halaman PDF
              </div>
              <div className="grid grid-cols-2 gap-1 p-1 bg-kemenkes-100/75 rounded-xl border border-kemenkes-200">
                <button
                  type="button"
                  onClick={() => setPdfOrientation('landscape')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                    pdfOrientation === 'landscape'
                      ? 'bg-white text-kemenkes-950 shadow-xs'
                      : 'text-slate-600 hover:text-kemenkes-900'
                  }`}
                >
                  Landscape (Melebar)
                </button>
                <button
                  type="button"
                  onClick={() => setPdfOrientation('portrait')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                    pdfOrientation === 'portrait'
                      ? 'bg-white text-kemenkes-950 shadow-xs'
                      : 'text-slate-600 hover:text-kemenkes-900'
                  }`}
                >
                  Portrait (Tegak)
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Periode Bulan Onset Kasus
              </label>
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
              >
                {BULAN_OPTIONS.map((b) => (
                  <option key={b.value} value={b.value}>
                    {b.label} 2026
                  </option>
                ))}
              </select>
            </div>

            {(isDinkes || isRs) && (
              <>
                {isDinkes && (
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Cakupan Kabupaten / Kota (Jawa Barat)
                    </label>
                    <select
                      value={selectedKab}
                      onChange={(e) => {
                        setSelectedKab(e.target.value);
                        setSelectedKec('all');
                      }}
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                    >
                      <option value="all">
                        Seluruh Provinsi Jawa Barat ({kabupatenKotaList.length} Kab/Kota)
                      </option>
                      {kabupatenKotaList.map((kab) => (
                        <option key={kab.id} value={kab.id}>
                          {kab.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Cakupan Kecamatan
                  </label>
                  <select
                    value={selectedKec}
                    onChange={(e) => setSelectedKec(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                  >
                    <option value="all">Semua Kecamatan</option>
                    {availableKecamatan.map((k) => (
                      <option key={k.id} value={k.id}>
                        Kec. {k.name}
                      </option>
                    ))}
                  </select>
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Filter Status Verifikasi Dinkes
              </label>
              <select
                value={selectedVerif}
                onChange={(e) =>
                  setSelectedVerif(e.target.value as 'all' | VerificationStatus)
                }
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
              >
                <option value="all">Semua Status Verifikasi</option>
                <option value="Terverifikasi">Hanya Terverifikasi Dinkes</option>
                <option value="Menunggu Verifikasi">Menunggu Verifikasi</option>
                <option value="Perlu Revisi">Perlu Revisi</option>
              </select>
            </div>
          </div>

          <div className="pt-4 border-t border-kemenkes-900/10 space-y-2.5">
            <div className="text-xs font-semibold text-kemenkes-900">
              Lembar Kerja (Worksheets) yang Disertakan:
            </div>

            {isDinkes && (
              <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeRecapKab}
                  onChange={(e) => setIncludeRecapKab(e.target.checked)}
                  className="w-4 h-4 accent-kemenkes-700 rounded"
                />
                <span>Rekap_Kabupaten_Kota ({recapKab.length} Kab/Kota)</span>
              </label>
            )}

            {(isDinkes || isRs) && (
              <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeRecapKec}
                  onChange={(e) => setIncludeRecapKec(e.target.checked)}
                  className="w-4 h-4 accent-kemenkes-700 rounded"
                />
                <span>Rekap_Kecamatan ({recapKec.length} kecamatan)</span>
              </label>
            )}

            <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={includeRecapPkm}
                onChange={(e) => setIncludeRecapPkm(e.target.checked)}
                className="w-4 h-4 accent-kemenkes-700 rounded"
              />
              <span>Rekap_Puskesmas ({recapPkm.length} unit)</span>
            </label>

            <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={includeRecapKel}
                onChange={(e) => setIncludeRecapKel(e.target.checked)}
                className="w-4 h-4 accent-kemenkes-700 rounded"
              />
              <span>Rekap_Desa_Kelurahan ({recapKel.length} desa/kel.)</span>
            </label>

            <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={includeCases}
                onChange={(e) => setIncludeCases(e.target.checked)}
                className="w-4 h-4 accent-kemenkes-700 rounded"
              />
              <span>Detail_Kasus_DBD ({filteredCases.length} baris pasien)</span>
            </label>

            <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={includePe}
                onChange={(e) => setIncludePe(e.target.checked)}
                className="w-4 h-4 accent-kemenkes-700 rounded"
              />
              <span>Monitoring_PE_Vektor ({filteredCases.length} baris PE)</span>
            </label>

            <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer font-semibold text-kemenkes-900">
              <input
                type="checkbox"
                checked={includeBulanan}
                onChange={(e) => setIncludeBulanan(e.target.checked)}
                className="w-4 h-4 accent-kemenkes-700 rounded"
              />
              <span>Laporan_Bulanan_Golongan_Umur (Format Resmi Kemenkes)</span>
            </label>
          </div>

          {exportMessage && (
            <div className="p-3 rounded-xl bg-kemenkes-50 border border-kemenkes-200 text-xs text-kemenkes-900 font-medium">
              {exportMessage}
            </div>
          )}

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => setIsPreviewOpen(true)}
              className="w-full py-2.5 px-4 bg-emerald-800 hover:bg-emerald-900 text-white text-sm font-semibold rounded-xl transition-colors flex items-center justify-center gap-2 shadow-xs"
            >
              <Eye className="w-4 h-4" />
              <span>Pratinjau Dokumen Lengkap (Preview)</span>
            </button>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleDownload()}
                className="w-full py-2.5 px-4 bg-kemenkes-700 hover:bg-kemenkes-800 text-white text-sm font-semibold rounded-xl transition-colors flex items-center justify-center gap-2 shadow-xs"
              >
                <Download className="w-4 h-4" />
                <span>Unduh Excel (.xlsx)</span>
              </button>

              <button
                type="button"
                onClick={() => handleDownloadPdf()}
                className="w-full py-2.5 px-4 bg-kemenkes-950 hover:bg-kemenkes-900 text-white text-sm font-semibold rounded-xl transition-colors flex items-center justify-center gap-2 shadow-xs"
              >
                <Printer className="w-4 h-4" />
                <span>Cetak PDF (.pdf)</span>
              </button>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-6">
          <div className="glass-panel rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-kemenkes-900/10 flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5 min-w-0">
                <FileSpreadsheet className="w-5 h-5 text-kemenkes-700 shrink-0" />
                <div className="min-w-0">
                  <h2 className="font-display text-base font-bold text-kemenkes-950 truncate">
                    {reportTitle.trim() || cfg.exportPreviewTitle}
                  </h2>
                  <p className="text-xs text-slate-600 tabular-nums">
                    {monthLabel} 2026 · {filteredCases.length} total kasus · PDF{' '}
                    {pdfOrientation === 'portrait' ? 'Portrait' : 'Landscape'}
                  </p>
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-kemenkes-900/15 bg-kemenkes-50 text-xs font-semibold text-kemenkes-950">
                    <th className="py-2.5 px-4">
                      {isDinkes
                        ? 'Kabupaten / Kota'
                        : isRs
                          ? 'Kecamatan'
                          : 'Desa / Kelurahan'}
                    </th>
                    <th className="py-2.5 px-3 text-right">Kasus</th>
                    <th className="py-2.5 px-3 text-right">DBD / SSD</th>
                    <th className="py-2.5 px-3 text-right">Meninggal</th>
                    <th className="py-2.5 px-3 text-right">IR / 100rb</th>
                    <th className="py-2.5 px-4 text-right">PE (%)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-kemenkes-900/8 text-xs sm:text-sm">
                  {(isDinkes ? recapKab : isRs ? recapKec : recapKel).map((row) => (
                    <tr
                      key={row.regionId}
                      className="hover:bg-kemenkes-50/40 transition-colors"
                    >
                      <td className="py-2.5 px-4 font-medium text-kemenkes-950">
                        {row.regionName}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-kemenkes-950">
                        {row.totalKasus}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                        {row.dbdCount + row.ssdCount}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                        {row.meninggalCount}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                        {formatDecimalId(row.irPer100k, 2)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700">
                        {formatDecimalId(row.pePercent, 0)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pratinjau Titimangsa Halaman Cetak PDF */}
          <div className="glass-panel rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-kemenkes-900/10">
              <div>
                <h3 className="font-display text-sm font-bold text-kemenkes-950">
                  {cfg.exportTitimangsaTitle}
                </h3>
                {cfg.exportTitimangsaSubtitle.trim() && (
                  <p className="text-xs text-slate-600 mt-0.5">
                    {cfg.exportTitimangsaSubtitle}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-1 text-xs text-slate-800 bg-white border border-kemenkes-200 rounded-xl p-5">
              <div className="space-y-1">
                <div>Mengetahui,</div>
                <div>{titimangsa.kepalaLabel || 'Kepala Puskesmas'}</div>
                <div className="h-10" aria-hidden="true" />
                <div className="font-bold text-kemenkes-950">
                  {titimangsa.namaKepalaPuskesmas}
                </div>
                <div className="font-mono text-[11px] text-slate-600">
                  NIP. {titimangsa.nipKepalaPuskesmas}
                </div>
              </div>

              <div className="space-y-1 sm:pl-6">
                <div>Garut, {formatTitimangsaDate(new Date())}</div>
                <div>Programer DBD</div>
                <div className="h-10" aria-hidden="true" />
                <div className="font-bold text-kemenkes-950">
                  {titimangsa.namaProgramer}
                </div>
                <div className="font-mono text-[11px] text-slate-600">
                  NIP. {titimangsa.nipProgramer}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <ExportPreviewModal
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        cases={filteredCases}
        recapKab={recapKab}
        recapKec={recapKec}
        recapPkm={recapPkm}
        recapKel={recapKel}
        kecamatanList={kecamatanList}
        puskesmasList={puskesmasList}
        kelurahanList={kelurahanList}
        monthLabel={monthLabel}
        scopeLabel={scopeLabel}
        titimangsa={titimangsa}
        reportTitle={reportTitle}
        onChangeReportTitle={setReportTitle}
        orientation={pdfOrientation}
        onChangeOrientation={setPdfOrientation}
        onDownloadPdf={(title, orient) => handleDownloadPdf(title, orient)}
        onDownloadExcel={(title) => handleDownload(title)}
      />
    </div>
  );
}
