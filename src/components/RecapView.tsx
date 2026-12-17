import { useMemo, useState } from 'react';
import { Eye, FileSpreadsheet, Home, Printer } from 'lucide-react';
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
} from '../types/dbd';
import {
  BULAN_OPTIONS,
  computeRegionalRecap,
  formatDecimalId,
  formatNumberId,
} from '../utils/epidemiology';
import {
  DEFAULT_DINKES_PAGE_SETTINGS,
  DEFAULT_PUSKESMAS_PAGE_SETTINGS,
  DEFAULT_RS_PAGE_SETTINGS,
} from '../utils/themeRegistry';

interface RecapViewProps {
  currentUser: UserAccount;
  scopedCases: DbdCase[];
  kabupatenKotaList: KabupatenKota[];
  kecamatanList: Kecamatan[];
  puskesmasList: Puskesmas[];
  kelurahanList: Kelurahan[];
  dinkesSettings?: DinkesPageSettings;
  puskesmasSettings?: PuskesmasPageSettings;
  rsSettings?: RsPageSettings;
  onExportRecap: (params: {
    cases: DbdCase[];
    groupBy: 'kabupaten' | 'kecamatan' | 'puskesmas' | 'kelurahan';
    periodLabel: string;
    kabupatenKotaId?: string;
  }) => void;
  onExportRecapPdf: (params: {
    cases: DbdCase[];
    groupBy: 'kabupaten' | 'kecamatan' | 'puskesmas' | 'kelurahan';
    periodLabel: string;
    kabupatenKotaId?: string;
  }) => void;
  onPreviewRecap?: (params: {
    cases: DbdCase[];
    groupBy: 'kabupaten' | 'kecamatan' | 'puskesmas' | 'kelurahan';
    periodLabel: string;
    kabupatenKotaId?: string;
  }) => void;
  onBackToDinkes?: () => void;
}

export function RecapView({
  currentUser,
  scopedCases,
  kabupatenKotaList,
  kecamatanList,
  puskesmasList,
  kelurahanList,
  dinkesSettings = DEFAULT_DINKES_PAGE_SETTINGS,
  puskesmasSettings = DEFAULT_PUSKESMAS_PAGE_SETTINGS,
  rsSettings = DEFAULT_RS_PAGE_SETTINGS,
  onExportRecap,
  onExportRecapPdf,
  onPreviewRecap,
  onBackToDinkes,
}: RecapViewProps) {
  const isDinkes = currentUser.role === 'dinkes';
  const isPkm = currentUser.role === 'puskesmas';
  const isRs = currentUser.role === 'rumah_sakit';
  const unitCfg = isRs ? rsSettings : puskesmasSettings;
  const cfg = isDinkes ? dinkesSettings : unitCfg;
  const [groupBy, setGroupBy] = useState<
    'kabupaten' | 'kecamatan' | 'puskesmas' | 'kelurahan'
  >(isPkm ? 'kelurahan' : isRs ? 'kecamatan' : 'kabupaten');
  const [selectedMonth, setSelectedMonth] = useState<number>(0);
  const [selectedKabId, setSelectedKabId] = useState<string>('ALL');

  const rsKabId = currentUser.kabupatenKotaId || 'kab-3205';

  const periodCases = useMemo(() => {
    return scopedCases.filter((c) => {
      if (selectedMonth !== 0 && Number(c.tanggalSakit.slice(5, 7)) !== selectedMonth) {
        return false;
      }
      if (
        isDinkes &&
        groupBy !== 'kabupaten' &&
        selectedKabId !== 'ALL' &&
        c.kabupatenKotaId !== selectedKabId
      ) {
        return false;
      }
      return true;
    });
  }, [scopedCases, selectedMonth, isDinkes, groupBy, selectedKabId]);

  const scopedKabupaten = useMemo(() => {
    if ((isPkm || isRs) && (currentUser.kabupatenKotaId || isRs)) {
      const targetKab = currentUser.kabupatenKotaId || rsKabId;
      return kabupatenKotaList.filter((k) => k.id === targetKab);
    }
    return kabupatenKotaList;
  }, [currentUser.kabupatenKotaId, isPkm, isRs, rsKabId, kabupatenKotaList]);

  const scopedKecamatan = useMemo(() => {
    if (isPkm && currentUser.kecamatanId) {
      return kecamatanList.filter((k) => k.id === currentUser.kecamatanId);
    }
    if (isRs) {
      return kecamatanList.filter((k) => k.kabupatenKotaId === rsKabId);
    }
    if (groupBy !== 'kabupaten' && selectedKabId !== 'ALL') {
      return kecamatanList.filter((k) => k.kabupatenKotaId === selectedKabId);
    }
    return kecamatanList;
  }, [currentUser.kecamatanId, isPkm, isRs, rsKabId, kecamatanList, groupBy, selectedKabId]);

  const scopedPuskesmas = useMemo(() => {
    if (isPkm && currentUser.puskesmasId) {
      return puskesmasList.filter((p) => p.id === currentUser.puskesmasId);
    }
    if (isRs) {
      return puskesmasList.filter(
        (p) => p.kabupatenKotaId === rsKabId && p.facilityType !== 'rs_klinik'
      );
    }
    if (groupBy !== 'kabupaten' && selectedKabId !== 'ALL') {
      return puskesmasList.filter((p) => p.kabupatenKotaId === selectedKabId);
    }
    return puskesmasList;
  }, [currentUser.puskesmasId, isPkm, isRs, rsKabId, puskesmasList, groupBy, selectedKabId]);

  const scopedKelurahan = useMemo(() => {
    if (isPkm && currentUser.puskesmasId) {
      return kelurahanList.filter((k) => k.puskesmasId === currentUser.puskesmasId);
    }
    if (isRs) {
      return kelurahanList.filter((k) => k.kabupatenKotaId === rsKabId);
    }
    if (groupBy !== 'kabupaten' && selectedKabId !== 'ALL') {
      return kelurahanList.filter((k) => k.kabupatenKotaId === selectedKabId);
    }
    return kelurahanList;
  }, [currentUser.puskesmasId, isPkm, isRs, rsKabId, kelurahanList, groupBy, selectedKabId]);

  const recapRows = useMemo(
    () =>
      computeRegionalRecap(
        periodCases,
        groupBy,
        scopedKecamatan,
        scopedPuskesmas,
        scopedKelurahan,
        scopedKabupaten
      ),
    [
      periodCases,
      groupBy,
      scopedKecamatan,
      scopedPuskesmas,
      scopedKelurahan,
      scopedKabupaten,
    ]
  );

  const totals = useMemo(() => {
    const population = recapRows.reduce((s, r) => s + r.population, 0);
    const totalKasus = recapRows.reduce((s, r) => s + r.totalKasus, 0);
    const ddCount = recapRows.reduce((s, r) => s + r.ddCount, 0);
    const dbdCount = recapRows.reduce((s, r) => s + r.dbdCount, 0);
    const ssdCount = recapRows.reduce((s, r) => s + r.ssdCount, 0);
    const suspekCount = recapRows.reduce((s, r) => s + r.suspekCount, 0);
    const dirawatCount = recapRows.reduce((s, r) => s + r.dirawatCount, 0);
    const sembuhCount = recapRows.reduce((s, r) => s + r.sembuhCount, 0);
    const meninggalCount = recapRows.reduce((s, r) => s + r.meninggalCount, 0);
    const peDoneCount = recapRows.reduce((s, r) => s + r.peDoneCount, 0);
    const foggingCount = recapRows.reduce((s, r) => s + r.foggingCount, 0);
    const verifiedCount = recapRows.reduce((s, r) => s + r.verifiedCount, 0);
    const abjRows = recapRows.filter((r) => r.peDoneCount > 0);
    const avgAbj =
      abjRows.length > 0
        ? abjRows.reduce((s, r) => s + r.avgAbj, 0) / abjRows.length
        : 0;

    return {
      population,
      totalKasus,
      ddCount,
      dbdCount,
      ssdCount,
      suspekCount,
      dirawatCount,
      sembuhCount,
      meninggalCount,
      irPer100k: population > 0 ? (totalKasus / population) * 100000 : 0,
      cfrPercent: totalKasus > 0 ? (meninggalCount / totalKasus) * 100 : 0,
      peDoneCount,
      pePercent: totalKasus > 0 ? (peDoneCount / totalKasus) * 100 : 0,
      avgAbj,
      foggingCount,
      verifiedCount,
    };
  }, [recapRows]);

  const maxKasus = Math.max(1, ...recapRows.map((r) => r.totalKasus));
  const monthLabel =
    BULAN_OPTIONS.find((b) => b.value === selectedMonth)?.label || 'Semua Bulan';

  return (
    <div className="space-y-6">
      <div className="glass-panel rounded-2xl p-5 lg:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-kemenkes-950 tracking-tight">
              {cfg.recapTitle}
            </h1>
            {cfg.recapSubtitle.trim() && (
              <p className="mt-1 text-xs text-slate-600 max-w-3xl">
                {cfg.recapSubtitle}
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

        <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
          {currentUser.role === 'dinkes' && groupBy !== 'kabupaten' && (
            <select
              aria-label="Filter kabupaten atau kota"
              value={selectedKabId}
              onChange={(e) => setSelectedKabId(e.target.value)}
              className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
            >
              <option value="ALL">Semua Kab/Kota (27)</option>
              {kabupatenKotaList.map((kab) => (
                <option key={kab.id} value={kab.id}>
                  {kab.name}
                </option>
              ))}
            </select>
          )}

          <select
            aria-label="Filter bulan rekapitulasi"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(Number(e.target.value))}
            className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
          >
            {BULAN_OPTIONS.map((b) => (
              <option key={b.value} value={b.value}>
                {b.label} 2026
              </option>
            ))}
          </select>

          {onPreviewRecap && (
            <button
              type="button"
              onClick={() =>
                onPreviewRecap({
                  cases: periodCases,
                  groupBy,
                  periodLabel: `${monthLabel} 2026`,
                  kabupatenKotaId:
                    groupBy !== 'kabupaten' && selectedKabId !== 'ALL'
                      ? selectedKabId
                      : undefined,
                })
              }
              className="px-4 py-2 text-sm font-semibold bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 shadow-xs"
            >
              <Eye className="w-4 h-4" />
              <span>Pratinjau</span>
            </button>
          )}

          <button
            type="button"
            onClick={() =>
              onExportRecap({
                cases: periodCases,
                groupBy,
                periodLabel: `${monthLabel} 2026`,
                kabupatenKotaId:
                  groupBy !== 'kabupaten' && selectedKabId !== 'ALL'
                    ? selectedKabId
                    : undefined,
              })
            }
            className="px-4 py-2 text-sm font-semibold bg-kemenkes-700 hover:bg-kemenkes-800 text-white rounded-xl transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 shadow-xs"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>{cfg.recapBtnExcel}</span>
          </button>

          <button
            type="button"
            onClick={() =>
              onExportRecapPdf({
                cases: periodCases,
                groupBy,
                periodLabel: `${monthLabel} 2026`,
                kabupatenKotaId:
                  groupBy !== 'kabupaten' && selectedKabId !== 'ALL'
                    ? selectedKabId
                    : undefined,
              })
            }
            className="px-4 py-2 text-sm font-semibold bg-kemenkes-950 hover:bg-kemenkes-900 text-white rounded-xl transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 shadow-xs"
          >
            <Printer className="w-4 h-4" />
            <span>{cfg.recapBtnPdf}</span>
          </button>
        </div>
      </div>

      {/* Level Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-kemenkes-100/70 rounded-xl border border-kemenkes-200">
          {currentUser.role === 'dinkes' && (
            <button
              type="button"
              onClick={() => setGroupBy('kabupaten')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                groupBy === 'kabupaten'
                  ? 'bg-white text-kemenkes-950 shadow-xs'
                  : 'text-slate-600 hover:text-kemenkes-900'
              }`}
            >
              Per Kab / Kota ({kabupatenKotaList.length})
            </button>
          )}
          <button
            type="button"
            onClick={() => setGroupBy('kecamatan')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              groupBy === 'kecamatan'
                ? 'bg-white text-kemenkes-950 shadow-xs'
                : 'text-slate-600 hover:text-kemenkes-900'
            }`}
          >
            Per Kecamatan
          </button>
          <button
            type="button"
            onClick={() => setGroupBy('puskesmas')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              groupBy === 'puskesmas'
                ? 'bg-white text-kemenkes-950 shadow-xs'
                : 'text-slate-600 hover:text-kemenkes-900'
            }`}
          >
            Per Puskesmas
          </button>
          <button
            type="button"
            onClick={() => setGroupBy('kelurahan')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              groupBy === 'kelurahan'
                ? 'bg-white text-kemenkes-950 shadow-xs'
                : 'text-slate-600 hover:text-kemenkes-900'
            }`}
          >
            Per Desa / Kelurahan
          </button>
        </div>

        <div className="text-xs text-slate-600 tabular-nums">
          Menampilkan <strong className="text-kemenkes-950">{recapRows.length}</strong>{' '}
          unit wilayah · Total{' '}
          <strong className="text-kemenkes-950">{totals.totalKasus}</strong> kasus
        </div>
      </div>

      {/* Visual Regional Comparison Bars */}
      <div className="glass-panel rounded-2xl p-6">
        <h2 className="font-display text-base font-bold text-kemenkes-950">
          {cfg.recapChartTitle}
        </h2>
        {cfg.recapChartSubtitle.trim() && (
          <p className="text-xs text-slate-600 mt-0.5">
            {cfg.recapChartSubtitle}
          </p>
        )}

        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-3.5">
          {recapRows.slice(0, 8).map((r) => {
            const pct = Math.round((r.totalKasus / maxKasus) * 100);
            return (
              <div key={r.regionId} className="space-y-1">
                <div className="flex items-center justify-between text-xs gap-2">
                  <span className="font-semibold text-kemenkes-950 truncate">
                    {r.regionName}
                  </span>
                  <span className="font-mono tabular-nums text-slate-600 shrink-0">
                    {r.totalKasus} kasus · IR {formatDecimalId(r.irPer100k, 1)}
                  </span>
                </div>
                <div className="h-2.5 w-full bg-kemenkes-100/80 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      r.alertLevel === 'Prioritas Tinggi'
                        ? 'bg-red-600'
                        : r.alertLevel === 'Waspada'
                          ? 'bg-amber-500'
                          : 'bg-kemenkes-600'
                    }`}
                    style={{ width: `${Math.max(r.totalKasus > 0 ? 6 : 0, pct)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Complete Recapitulation Table */}
      <div className="glass-panel rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-kemenkes-900/15 bg-kemenkes-50 text-xs font-semibold text-kemenkes-950">
                <th className="py-3 px-4">Wilayah</th>
                <th className="py-3 px-3 text-right">Penduduk</th>
                <th className="py-3 px-3 text-right">Total</th>
                <th className="py-3 px-2.5 text-right">DD</th>
                <th className="py-3 px-2.5 text-right">DBD</th>
                <th className="py-3 px-2.5 text-right">SSD</th>
                <th className="py-3 px-2.5 text-right">Meninggal</th>
                <th className="py-3 px-3 text-right">IR / 100rb</th>
                <th className="py-3 px-3 text-right">CFR (%)</th>
                <th className="py-3 px-3 text-right">PE (%)</th>
                <th className="py-3 px-3 text-right">ABJ (%)</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-kemenkes-900/8 text-xs sm:text-sm">
              {recapRows.map((row) => (
                <tr
                  key={row.regionId}
                  className="hover:bg-kemenkes-50/50 transition-colors"
                >
                  <td className="py-2.5 px-4">
                    <div className="font-semibold text-kemenkes-950">
                      {row.regionName}
                    </div>
                    <div className="text-xs text-slate-600">
                      {row.regionCode} · {row.parentName}
                    </div>
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                    {formatNumberId(row.population)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-kemenkes-950">
                    {row.totalKasus}
                  </td>
                  <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-slate-700">
                    {row.ddCount}
                  </td>
                  <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-slate-700">
                    {row.dbdCount}
                  </td>
                  <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-slate-700">
                    {row.ssdCount}
                  </td>
                  <td
                    className={`py-2.5 px-2.5 text-right font-mono tabular-nums font-semibold ${
                      row.meninggalCount > 0 ? 'text-red-700' : 'text-slate-600'
                    }`}
                  >
                    {row.meninggalCount}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-800">
                    {formatDecimalId(row.irPer100k, 2)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-800">
                    {formatDecimalId(row.cfrPercent, 1)}%
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-800">
                    {formatDecimalId(row.pePercent, 0)}%
                  </td>
                  <td
                    className={`py-2.5 px-3 text-right font-mono tabular-nums font-medium ${
                      row.peDoneCount === 0
                        ? 'text-slate-500'
                        : row.avgAbj >= 95
                          ? 'text-kemenkes-700'
                          : 'text-amber-700'
                    }`}
                  >
                    {row.peDoneCount > 0 ? `${formatDecimalId(row.avgAbj, 1)}%` : '-'}
                  </td>
                  <td className="py-2.5 px-4 whitespace-nowrap text-xs font-semibold">
                    <span
                      className={
                        row.alertLevel === 'Prioritas Tinggi'
                          ? 'text-red-700'
                          : row.alertLevel === 'Waspada'
                            ? 'text-amber-700'
                            : 'text-kemenkes-700'
                      }
                    >
                      {row.alertLevel}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-kemenkes-700/20 bg-kemenkes-50/90 text-xs sm:text-sm font-bold text-kemenkes-950">
                <td className="py-3 px-4">TOTAL KESELURUHAN</td>
                <td className="py-3 px-3 text-right font-mono tabular-nums">
                  {formatNumberId(totals.population)}
                </td>
                <td className="py-3 px-3 text-right font-mono tabular-nums">
                  {totals.totalKasus}
                </td>
                <td className="py-3 px-2.5 text-right font-mono tabular-nums">
                  {totals.ddCount}
                </td>
                <td className="py-3 px-2.5 text-right font-mono tabular-nums">
                  {totals.dbdCount}
                </td>
                <td className="py-3 px-2.5 text-right font-mono tabular-nums">
                  {totals.ssdCount}
                </td>
                <td className="py-3 px-2.5 text-right font-mono tabular-nums text-red-700">
                  {totals.meninggalCount}
                </td>
                <td className="py-3 px-3 text-right font-mono tabular-nums">
                  {formatDecimalId(totals.irPer100k, 2)}
                </td>
                <td className="py-3 px-3 text-right font-mono tabular-nums">
                  {formatDecimalId(totals.cfrPercent, 1)}%
                </td>
                <td className="py-3 px-3 text-right font-mono tabular-nums">
                  {formatDecimalId(totals.pePercent, 0)}%
                </td>
                <td className="py-3 px-3 text-right font-mono tabular-nums">
                  {formatDecimalId(totals.avgAbj, 1)}%
                </td>
                <td className="py-3 px-4 text-xs text-slate-600 font-normal">
                  {totals.foggingCount} fogging
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
}
