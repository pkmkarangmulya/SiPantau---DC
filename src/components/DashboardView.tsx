import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Eye,
  FileSpreadsheet,
  Home,
  Plus,
  Printer,
} from 'lucide-react';
import {
  ActiveTab,
  DbdCase,
  DinkesPageSettings,
  KabupatenKota,
  Kecamatan,
  Kelurahan,
  Puskesmas,
  PuskesmasPageSettings,
  RegionalRecapRow,
  RsPageSettings,
  UserAccount,
} from '../types/dbd';
import {
  BULAN_OPTIONS,
  formatDateId,
  formatDecimalId,
  formatNumberId,
} from '../utils/epidemiology';
import {
  DEFAULT_DINKES_PAGE_SETTINGS,
  DEFAULT_PUSKESMAS_PAGE_SETTINGS,
  DEFAULT_RS_PAGE_SETTINGS,
} from '../utils/themeRegistry';

interface DashboardViewProps {
  currentUser: UserAccount;
  scopedCases: DbdCase[];
  recapRows: RegionalRecapRow[];
  kabupatenKotaList: KabupatenKota[];
  kecamatanList: Kecamatan[];
  puskesmasList: Puskesmas[];
  kelurahanList: Kelurahan[];
  dinkesSettings?: DinkesPageSettings;
  puskesmasSettings?: PuskesmasPageSettings;
  rsSettings?: RsPageSettings;
  onNavigate: (tab: ActiveTab) => void;
  onOpenNewCase: () => void;
  onQuickExport: (cases: DbdCase[], periodLabel: string) => void;
  onQuickExportPdf: (cases: DbdCase[], periodLabel: string) => void;
  onPreviewReport?: (cases: DbdCase[], periodLabel: string) => void;
  onSelectCase: (dbdCase: DbdCase) => void;
  onBackToDinkes?: () => void;
}

export function DashboardView({
  currentUser,
  scopedCases,
  recapRows,
  kabupatenKotaList,
  kecamatanList,
  puskesmasList,
  kelurahanList,
  dinkesSettings = DEFAULT_DINKES_PAGE_SETTINGS,
  puskesmasSettings = DEFAULT_PUSKESMAS_PAGE_SETTINGS,
  rsSettings = DEFAULT_RS_PAGE_SETTINGS,
  onNavigate,
  onOpenNewCase,
  onQuickExport,
  onQuickExportPdf,
  onPreviewReport,
  onSelectCase,
  onBackToDinkes,
}: DashboardViewProps) {
  const isDinkes = currentUser.role === 'dinkes';
  const isRs = currentUser.role === 'rumah_sakit';
  const unitCfg = isRs ? rsSettings : puskesmasSettings;
  const cfg = isDinkes ? dinkesSettings : unitCfg;
  const [selectedMonth, setSelectedMonth] = useState<number>(0);

  const filteredCases = useMemo(() => {
    if (selectedMonth === 0) return scopedCases;
    return scopedCases.filter((c) => {
      const month = Number(c.tanggalSakit.slice(5, 7));
      return month === selectedMonth;
    });
  }, [scopedCases, selectedMonth]);

  const totalPopulation = useMemo(() => {
    if (currentUser.role === 'puskesmas' && currentUser.puskesmasId) {
      return kelurahanList
        .filter((k) => k.puskesmasId === currentUser.puskesmasId)
        .reduce((s, k) => s + k.population, 0);
    }
    if (isRs) {
      const kabId = currentUser.kabupatenKotaId || 'kab-3205';
      const scopedKabs = kabupatenKotaList.filter((k) => k.id === kabId);
      if (scopedKabs.length > 0) {
        return scopedKabs.reduce((s, k) => s + k.population, 0);
      }
    }
    return kabupatenKotaList.reduce((s, k) => s + k.population, 0);
  }, [currentUser, isRs, kabupatenKotaList, kelurahanList]);

  const stats = useMemo(() => {
    const total = filteredCases.length;
    const deaths = filteredCases.filter((c) => c.statusAkhir === 'Meninggal').length;
    const activeHospital = filteredCases.filter((c) => c.statusAkhir === 'Dirawat').length;
    const recovered = filteredCases.filter((c) => c.statusAkhir === 'Sembuh').length;
    const peDone = filteredCases.filter((c) => c.pe.statusPe === 'Sudah PE').length;
    const abjDone = filteredCases.filter(
      (c) => c.pe.statusPe === 'Sudah PE' && c.pe.rumahDiperiksa > 0
    );
    const avgAbj =
      abjDone.length > 0
        ? abjDone.reduce((s, c) => s + c.pe.abj, 0) / abjDone.length
        : 0;
    const ir = totalPopulation > 0 ? (total / totalPopulation) * 100000 : 0;
    const cfr = total > 0 ? (deaths / total) * 100 : 0;
    const pePct = total > 0 ? (peDone / total) * 100 : 0;
    const pendingVerify = filteredCases.filter(
      (c) => c.verificationStatus === 'Menunggu Verifikasi'
    ).length;
    const revisionCount = filteredCases.filter(
      (c) => c.verificationStatus === 'Perlu Revisi'
    ).length;

    return {
      total,
      deaths,
      activeHospital,
      recovered,
      peDone,
      pePct,
      avgAbj,
      ir,
      cfr,
      pendingVerify,
      revisionCount,
    };
  }, [filteredCases, totalPopulation]);

  const monthlySeries = useMemo(() => {
    const labels = [
      'Jan',
      'Feb',
      'Mar',
      'Apr',
      'Mei',
      'Jun',
      'Jul',
      'Agu',
      'Sep',
      'Okt',
      'Nov',
      'Des',
    ];
    return labels.map((label, idx) => {
      const m = idx + 1;
      const inMonth = scopedCases.filter(
        (c) => Number(c.tanggalSakit.slice(5, 7)) === m
      );
      return {
        monthIndex: m,
        label,
        total: inMonth.length,
        dbdSsd: inMonth.filter((c) => c.diagnosis === 'DBD' || c.diagnosis === 'SSD')
          .length,
        meninggal: inMonth.filter((c) => c.statusAkhir === 'Meninggal').length,
      };
    });
  }, [scopedCases]);

  const maxMonthly = Math.max(4, ...monthlySeries.map((m) => m.total));

  const diagnosisCounts = useMemo(() => {
    const total = Math.max(1, filteredCases.length);
    const list = [
      {
        label: 'DBD (Demam Berdarah Dengue)',
        count: filteredCases.filter((c) => c.diagnosis === 'DBD').length,
        barColor: 'bg-kemenkes-600',
      },
      {
        label: 'DD (Demam Dengue)',
        count: filteredCases.filter((c) => c.diagnosis === 'DD').length,
        barColor: 'bg-kemenkes-400',
      },
      {
        label: 'SSD (Sindrom Syok Dengue)',
        count: filteredCases.filter((c) => c.diagnosis === 'SSD').length,
        barColor: 'bg-red-600',
      },
      {
        label: 'Suspek DBD',
        count: filteredCases.filter((c) => c.diagnosis === 'Suspek').length,
        barColor: 'bg-amber-500',
      },
    ];
    return list.map((item) => ({
      ...item,
      pct: Math.round((item.count / total) * 100),
    }));
  }, [filteredCases]);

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

  const recentCases = filteredCases.slice(0, 6);
  const topRegions = recapRows.slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Kemenkes Green Glass Hero Header */}
      <div className="rounded-2xl bg-gradient-to-r from-kemenkes-900 via-kemenkes-800 to-kemenkes-700 p-6 lg:p-7 text-white border border-kemenkes-600/30 shadow-md relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 w-64 h-64 rounded-full bg-kemenkes-400/20 blur-3xl"
        />
        <div className="relative z-10 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div>
              <h1 className="font-display text-2xl lg:text-3xl font-bold text-white tracking-tight text-balance">
                {isDinkes
                  ? dinkesSettings.dashBannerTitle
                  : `${unitCfg.dashBannerTitlePrefix} · ${currentUser.unitName}`}
              </h1>
              {cfg.dashBannerSubtitle.trim() && (
                <p className="mt-1.5 text-sm text-kemenkes-100/95 max-w-3xl">
                  {cfg.dashBannerSubtitle}
                </p>
              )}
            </div>

            {onBackToDinkes && (
              <button
                type="button"
                onClick={onBackToDinkes}
                title="Kembali cepat ke Halaman Dinkes"
                className="self-start px-4 py-2 text-sm font-semibold bg-white hover:bg-kemenkes-50 text-kemenkes-900 rounded-xl transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 shadow-xs"
              >
                <Home className="w-4 h-4 text-kemenkes-700" />
                <span>{unitCfg.homeButtonLabel}</span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5">
            <select
              aria-label="Filter bulan laporan"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(Number(e.target.value))}
              className="px-3.5 py-2 text-sm bg-white/20 border border-white/35 rounded-xl text-white font-semibold focus:outline-none focus:ring-2 focus:ring-kemenkes-300 [&>option]:text-slate-900"
            >
              {BULAN_OPTIONS.map((b) => (
                <option key={b.value} value={b.value}>
                  {b.label} 2026
                </option>
              ))}
            </select>

            {onPreviewReport && (
              <button
                type="button"
                onClick={() => {
                  const mLabel =
                    BULAN_OPTIONS.find((b) => b.value === selectedMonth)?.label ||
                    'Semua Bulan';
                  onPreviewReport(
                    filteredCases,
                    selectedMonth === 0 ? 'Tahun 2026' : `${mLabel} 2026`
                  );
                }}
                className="px-4 py-2 text-sm font-semibold bg-white/18 hover:bg-white/28 border border-white/35 text-white rounded-xl transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <Eye className="w-4 h-4 text-kemenkes-200" />
                <span>Pratinjau</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                const mLabel =
                  BULAN_OPTIONS.find((b) => b.value === selectedMonth)?.label ||
                  'Semua Bulan';
                onQuickExport(
                  filteredCases,
                  selectedMonth === 0 ? 'Tahun 2026' : `${mLabel} 2026`
                );
              }}
              className="px-4 py-2 text-sm font-semibold bg-white/18 hover:bg-white/28 border border-white/35 text-white rounded-xl transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <FileSpreadsheet className="w-4 h-4 text-kemenkes-200" />
              <span>{cfg.dashBtnExcel}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const mLabel =
                  BULAN_OPTIONS.find((b) => b.value === selectedMonth)?.label ||
                  'Semua Bulan';
                onQuickExportPdf(
                  filteredCases,
                  selectedMonth === 0 ? 'Tahun 2026' : `${mLabel} 2026`
                );
              }}
              className="px-4 py-2 text-sm font-semibold bg-white/18 hover:bg-white/28 border border-white/35 text-white rounded-xl transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <Printer className="w-4 h-4 text-kemenkes-200" />
              <span>{cfg.dashBtnPdf}</span>
            </button>

            <button
              type="button"
              onClick={onOpenNewCase}
              className="px-4 py-2 text-sm font-semibold bg-white hover:bg-kemenkes-50 text-kemenkes-900 rounded-xl transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 shadow-xs"
            >
              <Plus className="w-4 h-4 text-kemenkes-700" />
              <span>{cfg.dashBtnNewCase}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Role-specific actionable alert strip */}
      {((isDinkes && stats.pendingVerify > 0) ||
        (!isDinkes && stats.revisionCount > 0)) && (
        <div className="glass-panel rounded-xl px-5 py-3.5 bg-amber-50/90 border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-sm text-amber-950">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
            <span>
              {isDinkes ? (
                <>
                  {dinkesSettings.dashAlertPrefix}{' '}
                  <strong className="font-mono tabular-nums">{stats.pendingVerify}</strong>{' '}
                  {dinkesSettings.dashAlertSuffix}
                </>
              ) : (
                <>
                  {unitCfg.dashAlertPrefix}{' '}
                  <strong className="font-mono tabular-nums">{stats.revisionCount}</strong>{' '}
                  {unitCfg.dashAlertSuffix}
                </>
              )}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('cases')}
            className="text-xs font-semibold text-amber-950 hover:text-kemenkes-900 underline underline-offset-4 whitespace-nowrap shrink-0 flex items-center gap-1"
          >
            <span>{cfg.dashAlertAction}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* 4-Column Glass KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="glass-panel rounded-2xl p-5">
          <div className="text-xs font-semibold text-kemenkes-800">
            {cfg.dashKpi1Title}
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="font-mono tabular-nums text-3xl font-bold text-kemenkes-950">
              {formatNumberId(stats.total)}
            </span>
            <span className="text-xs font-medium text-slate-600 tabular-nums">
              {stats.activeHospital} dirawat · {stats.recovered} sembuh
            </span>
          </div>
          <div className="mt-3 pt-3 border-t border-kemenkes-900/10 text-xs text-slate-600 tabular-nums">
            {cfg.dashKpi1Caption} {formatNumberId(totalPopulation)} jiwa
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-5">
          <div className="text-xs font-semibold text-kemenkes-800">
            {cfg.dashKpi2Title}
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="font-mono tabular-nums text-3xl font-bold text-kemenkes-950">
              {formatDecimalId(stats.ir, 2)}
            </span>
            <span
              className={`text-xs font-semibold ${
                stats.ir >= 49
                  ? 'text-red-700'
                  : stats.ir >= 25
                    ? 'text-amber-700'
                    : 'text-kemenkes-700'
              }`}
            >
              {stats.ir >= 49 ? 'Di atas ambang 49' : 'Terkendali (<49)'}
            </span>
          </div>
          <div className="mt-3 pt-3 border-t border-kemenkes-900/10 text-xs text-slate-600">
            {cfg.dashKpi2Caption}
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-5">
          <div className="text-xs font-semibold text-kemenkes-800">
            {cfg.dashKpi3Title}
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="font-mono tabular-nums text-3xl font-bold text-kemenkes-950">
              {formatDecimalId(stats.cfr, 2)}%
            </span>
            <span
              className={`text-xs font-semibold tabular-nums ${
                stats.deaths > 0 ? 'text-red-700' : 'text-kemenkes-700'
              }`}
            >
              {stats.deaths} meninggal
            </span>
          </div>
          <div className="mt-3 pt-3 border-t border-kemenkes-900/10 text-xs text-slate-600">
            {cfg.dashKpi3Caption}
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-5">
          <div className="text-xs font-semibold text-kemenkes-800">
            {cfg.dashKpi4Title}
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="font-mono tabular-nums text-3xl font-bold text-kemenkes-950">
              {formatDecimalId(stats.pePct, 1)}%
            </span>
            <span
              className={`text-xs font-semibold tabular-nums ${
                stats.avgAbj >= 95 ? 'text-kemenkes-700' : 'text-amber-700'
              }`}
            >
              ABJ {formatDecimalId(stats.avgAbj, 1)}%
            </span>
          </div>
          <div className="mt-3 pt-3 border-t border-kemenkes-900/10 text-xs text-slate-600 tabular-nums">
            {stats.peDone} dari {stats.total} {cfg.dashKpi4CaptionSuffix}
          </div>
        </div>
      </div>

      {/* Main Analytics Split */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        <div className="xl:col-span-8 glass-panel rounded-2xl p-6 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-bold text-kemenkes-950">
                {cfg.dashTrendTitle}
              </h2>
              {cfg.dashTrendSubtitle.trim() && (
                <p className="text-xs text-slate-600 mt-0.5">
                  {cfg.dashTrendSubtitle}
                </p>
              )}
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-700">
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-xs bg-kemenkes-700 inline-block" />
                DBD / SSD
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-xs bg-kemenkes-200 inline-block" />
                DD / Suspek
              </span>
            </div>
          </div>

          <div className="mt-6">
            <div className="h-52 flex items-end gap-2 sm:gap-3 pt-6 border-b border-kemenkes-900/10 pb-2">
              {monthlySeries.map((m) => {
                const totalHeightPct = Math.round((m.total / maxMonthly) * 100);
                const dbdHeightPct =
                  m.total > 0 ? Math.round((m.dbdSsd / m.total) * 100) : 0;
                const isSelected = selectedMonth === m.monthIndex;

                return (
                  <button
                    key={m.label}
                    type="button"
                    onClick={() =>
                      setSelectedMonth((prev) =>
                        prev === m.monthIndex ? 0 : m.monthIndex
                      )
                    }
                    title={`${m.label} 2026: ${m.total} kasus (${m.dbdSsd} DBD/SSD)`}
                    className="flex-1 h-full flex flex-col items-center justify-end group focus:outline-none"
                  >
                    <span className="text-[11px] font-mono tabular-nums text-slate-700 mb-1.5 group-hover:text-kemenkes-800 font-semibold">
                      {m.total > 0 ? m.total : ''}
                    </span>
                    <div
                      className={`w-full max-w-[34px] rounded-t-sm overflow-hidden flex flex-col justify-end transition-opacity ${
                        selectedMonth !== 0 && !isSelected ? 'opacity-40' : 'opacity-100'
                      }`}
                      style={{ height: `${Math.max(m.total > 0 ? 12 : 4, totalHeightPct)}%` }}
                    >
                      {m.total > 0 ? (
                        <>
                          <div
                            className="w-full bg-kemenkes-200"
                            style={{ height: `${100 - dbdHeightPct}%` }}
                          />
                          <div
                            className="w-full bg-kemenkes-700 group-hover:bg-kemenkes-800 transition-colors"
                            style={{ height: `${dbdHeightPct}%` }}
                          />
                        </>
                      ) : (
                        <div className="w-full h-full bg-kemenkes-100/60" />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
            <div className="flex items-center gap-2 sm:gap-3 pt-2">
              {monthlySeries.map((m) => (
                <div
                  key={m.label}
                  className={`flex-1 text-center text-xs font-medium ${
                    selectedMonth === m.monthIndex
                      ? 'text-kemenkes-800 font-bold'
                      : 'text-slate-600'
                  }`}
                >
                  {m.label}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="xl:col-span-4 glass-panel rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <h2 className="font-display text-base font-bold text-kemenkes-950">
              {cfg.dashDiagTitle}
            </h2>
            {cfg.dashDiagSubtitle.trim() && (
              <p className="text-xs text-slate-600 mt-0.5">
                {cfg.dashDiagSubtitle}
              </p>
            )}

            <div className="mt-6 space-y-4">
              {diagnosisCounts.map((item) => (
                <div key={item.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700">{item.label}</span>
                    <span className="font-mono tabular-nums font-semibold text-kemenkes-950">
                      {item.count} ({item.pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full bg-kemenkes-100/80 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${item.barColor} rounded-full transition-all duration-300`}
                      style={{ width: `${item.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-kemenkes-900/10 flex items-center justify-between text-xs text-slate-700">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-kemenkes-600" />
              <span>{cfg.dashVerifiedLabel}</span>
            </span>
            <span className="font-mono tabular-nums font-semibold text-kemenkes-950">
              {filteredCases.filter((c) => c.verificationStatus === 'Terverifikasi').length} /{' '}
              {filteredCases.length}
            </span>
          </div>
        </div>
      </div>

      {/* Bottom Split */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-5 glass-panel rounded-2xl overflow-hidden flex flex-col">
          <div className="px-6 py-4 border-b border-kemenkes-900/10 flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-bold text-kemenkes-950">
                {cfg.dashRecapTitle}
              </h2>
              {cfg.dashRecapSubtitle.trim() && (
                <p className="text-xs text-slate-600 mt-0.5">
                  {cfg.dashRecapSubtitle}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onNavigate('recap')}
              className="text-xs font-semibold text-kemenkes-700 hover:text-kemenkes-900 whitespace-nowrap shrink-0 flex items-center gap-1"
            >
              <span>{cfg.dashRecapAction}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-kemenkes-900/10 bg-kemenkes-50/70 text-xs font-semibold text-kemenkes-900">
                  <th className="py-2.5 px-4">Wilayah</th>
                  <th className="py-2.5 px-3 text-right">Kasus</th>
                  <th className="py-2.5 px-3 text-right">IR / 100rb</th>
                  <th className="py-2.5 px-4 text-right">ABJ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-kemenkes-900/8 text-sm">
                {topRegions.map((row) => (
                  <tr
                    key={row.regionId}
                    className="hover:bg-kemenkes-50/50 transition-colors"
                  >
                    <td className="py-2.5 px-4">
                      <div className="font-medium text-kemenkes-950">
                        {row.regionName}
                      </div>
                      <div className="text-xs text-slate-500">{row.parentName}</div>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-kemenkes-950">
                      {row.totalKasus}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                      {formatDecimalId(row.irPer100k, 1)}
                    </td>
                    <td
                      className={`py-2.5 px-4 text-right font-mono tabular-nums font-medium ${
                        row.peDoneCount === 0
                          ? 'text-slate-400'
                          : row.avgAbj >= 95
                            ? 'text-kemenkes-700'
                            : 'text-amber-700'
                      }`}
                    >
                      {row.peDoneCount > 0 ? `${formatDecimalId(row.avgAbj, 1)}%` : '-'}
                    </td>
                  </tr>
                ))}
                {topRegions.length === 0 && (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-sm text-slate-500">
                      Belum ada data wilayah.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="xl:col-span-7 glass-panel rounded-2xl overflow-hidden flex flex-col">
          <div className="px-6 py-4 border-b border-kemenkes-900/10 flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-bold text-kemenkes-950">
                {cfg.dashRecentTitle}
              </h2>
              {cfg.dashRecentSubtitle.trim() && (
                <p className="text-xs text-slate-600 mt-0.5">
                  {cfg.dashRecentSubtitle}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onNavigate('cases')}
              className="text-xs font-semibold text-kemenkes-700 hover:text-kemenkes-900 whitespace-nowrap shrink-0 flex items-center gap-1"
            >
              <span>{cfg.dashRecentAction}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-kemenkes-900/10 bg-kemenkes-50/70 text-xs font-semibold text-kemenkes-900">
                  <th className="py-2.5 px-4">No. Reg / Pasien</th>
                  <th className="py-2.5 px-3">Wilayah</th>
                  <th className="py-2.5 px-3">Diag.</th>
                  <th className="py-2.5 px-3">Tgl Sakit</th>
                  <th className="py-2.5 px-4">Verifikasi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-kemenkes-900/8 text-sm">
                {recentCases.map((c) => (
                  <tr
                    key={c.id}
                    onClick={() => onSelectCase(c)}
                    className="hover:bg-kemenkes-50/50 cursor-pointer transition-colors"
                  >
                    <td className="py-2.5 px-4">
                      <div className="font-medium text-kemenkes-950">
                        {c.namaPasien}
                      </div>
                      <div className="text-xs text-slate-500 font-mono tabular-nums">
                        {c.noRegister} · {c.umur} th ({c.jenisKelamin})
                      </div>
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="text-slate-800 text-xs font-medium">
                        {(() => {
                          const kel = kelMap.get(c.kelurahanId);
                          if (!kel) return '-';
                          return `${kel.jenis === 'Desa' ? 'Desa' : 'Kel.'} ${kel.name}`;
                        })()}
                      </div>
                      <div className="text-slate-500 text-xs">
                        {currentUser.role === 'dinkes'
                          ? `${pkmMap.get(c.puskesmasId) ?? '-'} · ${kabMap.get(c.kabupatenKotaId) ?? ''}`
                          : currentUser.role === 'rumah_sakit'
                            ? `${pkmMap.get(c.puskesmasId) ?? '-'} · Kec. ${kecMap.get(c.kecamatanId) ?? '-'}`
                            : `Kec. ${kecMap.get(c.kecamatanId) ?? '-'}`}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 font-mono text-xs font-semibold text-kemenkes-900">
                      {c.diagnosis}
                    </td>
                    <td className="py-2.5 px-3 text-xs font-mono tabular-nums text-slate-600 whitespace-nowrap">
                      {formatDateId(c.tanggalSakit)}
                    </td>
                    <td className="py-2.5 px-4 text-xs font-medium whitespace-nowrap">
                      <span
                        className={
                          c.verificationStatus === 'Terverifikasi'
                            ? 'text-kemenkes-700 font-semibold'
                            : c.verificationStatus === 'Perlu Revisi'
                              ? 'text-red-700 font-semibold'
                              : 'text-amber-700 font-semibold'
                        }
                      >
                        {c.verificationStatus}
                      </span>
                    </td>
                  </tr>
                ))}
                {recentCases.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-sm text-slate-500">
                      Belum ada kasus tercatat pada periode ini.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
