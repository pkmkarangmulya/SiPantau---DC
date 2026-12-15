import { useMemo, useState } from 'react';
import { Home } from 'lucide-react';
import {
  DbdCase,
  DinkesPageSettings,
  KabupatenKota,
  Kecamatan,
  Kelurahan,
  Puskesmas,
  PuskesmasPageSettings,
  RsPageSettings,
  UserRole,
} from '../types/dbd';
import { formatDateId, formatDecimalId } from '../utils/epidemiology';
import {
  DEFAULT_DINKES_PAGE_SETTINGS,
  DEFAULT_PUSKESMAS_PAGE_SETTINGS,
  DEFAULT_RS_PAGE_SETTINGS,
} from '../utils/themeRegistry';

interface VectorControlViewProps {
  userRole?: UserRole;
  scopedCases: DbdCase[];
  kabupatenKotaList: KabupatenKota[];
  kecamatanList: Kecamatan[];
  puskesmasList: Puskesmas[];
  kelurahanList: Kelurahan[];
  dinkesSettings?: DinkesPageSettings;
  puskesmasSettings?: PuskesmasPageSettings;
  rsSettings?: RsPageSettings;
  onEditCase: (dbdCase: DbdCase) => void;
  onBackToDinkes?: () => void;
}

export function VectorControlView({
  userRole = 'dinkes',
  scopedCases,
  kabupatenKotaList,
  kecamatanList,
  puskesmasList,
  kelurahanList,
  dinkesSettings = DEFAULT_DINKES_PAGE_SETTINGS,
  puskesmasSettings = DEFAULT_PUSKESMAS_PAGE_SETTINGS,
  rsSettings = DEFAULT_RS_PAGE_SETTINGS,
  onEditCase,
  onBackToDinkes,
}: VectorControlViewProps) {
  const unitCfg = userRole === 'rumah_sakit' ? rsSettings : puskesmasSettings;
  const cfg = userRole === 'dinkes' ? dinkesSettings : unitCfg;
  const [filterPe, setFilterPe] = useState<'all' | 'Belum PE' | 'abj-low'>('all');
  const [filterKab, setFilterKab] = useState<string>('all');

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

  const summary = useMemo(() => {
    const total = scopedCases.length;
    const sudahPe = scopedCases.filter((c) => c.pe.statusPe === 'Sudah PE');
    const belumPe = scopedCases.filter((c) => c.pe.statusPe === 'Belum PE');
    const totalRumah = sudahPe.reduce((s, c) => s + c.pe.rumahDiperiksa, 0);
    const totalPositif = sudahPe.reduce((s, c) => s + c.pe.rumahPositifJentik, 0);
    const abjKeseluruhan =
      totalRumah > 0 ? ((totalRumah - totalPositif) / totalRumah) * 100 : 0;
    const fogging = scopedCases.filter((c) =>
      c.pe.tindakLanjut.includes('Fogging Fokus')
    ).length;
    const larvasidasi = scopedCases.filter((c) =>
      c.pe.tindakLanjut.includes('Larvasidasi')
    ).length;

    return {
      total,
      sudahPeCount: sudahPe.length,
      belumPeCount: belumPe.length,
      totalRumah,
      totalPositif,
      abjKeseluruhan,
      fogging,
      larvasidasi,
    };
  }, [scopedCases]);

  const rows = useMemo(() => {
    return scopedCases.filter((c) => {
      if (filterKab !== 'all' && c.kabupatenKotaId !== filterKab) return false;
      if (filterPe === 'Belum PE') return c.pe.statusPe === 'Belum PE';
      if (filterPe === 'abj-low')
        return c.pe.statusPe === 'Sudah PE' && c.pe.abj < 95;
      return true;
    });
  }, [scopedCases, filterPe, filterKab]);

  return (
    <div className="space-y-6">
      <div className="glass-panel rounded-2xl p-5 lg:p-6 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-kemenkes-950 tracking-tight">
            {cfg.vectorTitle}
          </h1>
          {cfg.vectorSubtitle.trim() && (
            <p className="mt-1 text-xs text-slate-600 max-w-3xl">
              {cfg.vectorSubtitle}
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

      {/* KPI Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-panel rounded-2xl p-5">
          <div className="text-xs font-semibold text-kemenkes-800">
            {cfg.vectorKpi1Title}
          </div>
          <div className="mt-2 font-mono tabular-nums text-3xl font-bold text-amber-700">
            {summary.belumPeCount}
          </div>
          <div className="mt-2 text-xs text-slate-600 tabular-nums">
            Dari total {summary.total} {cfg.vectorKpi1Caption}
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-5">
          <div className="text-xs font-semibold text-kemenkes-800">
            {cfg.vectorKpi2Title}
          </div>
          <div
            className={`mt-2 font-mono tabular-nums text-3xl font-bold ${
              summary.abjKeseluruhan >= 95 ? 'text-kemenkes-700' : 'text-red-700'
            }`}
          >
            {formatDecimalId(summary.abjKeseluruhan, 1)}%
          </div>
          <div className="mt-2 text-xs text-slate-600 tabular-nums">
            {summary.totalPositif} positif dari {summary.totalRumah} {cfg.vectorKpi2Caption}
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-5">
          <div className="text-xs font-semibold text-kemenkes-800">
            {cfg.vectorKpi3Title}
          </div>
          <div className="mt-2 font-mono tabular-nums text-3xl font-bold text-kemenkes-950">
            {summary.fogging}
          </div>
          <div className="mt-2 text-xs text-slate-600">
            {cfg.vectorKpi3Caption}
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-5">
          <div className="text-xs font-semibold text-kemenkes-800">
            {cfg.vectorKpi4Title}
          </div>
          <div className="mt-2 font-mono tabular-nums text-3xl font-bold text-kemenkes-950">
            {summary.larvasidasi}
          </div>
          <div className="mt-2 text-xs text-slate-600">
            {cfg.vectorKpi4Caption}
          </div>
        </div>
      </div>

      {/* Filter Tabs & Kab/Kota selector */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-kemenkes-100/70 rounded-xl border border-kemenkes-200">
          <button
            type="button"
            onClick={() => setFilterPe('all')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              filterPe === 'all'
                ? 'bg-white text-kemenkes-950 shadow-xs'
                : 'text-slate-600 hover:text-kemenkes-900'
            }`}
          >
            Semua Kasus ({scopedCases.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterPe('Belum PE')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              filterPe === 'Belum PE'
                ? 'bg-white text-kemenkes-950 shadow-xs'
                : 'text-slate-600 hover:text-kemenkes-900'
            }`}
          >
            Belum PE ({summary.belumPeCount})
          </button>
          <button
            type="button"
            onClick={() => setFilterPe('abj-low')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              filterPe === 'abj-low'
                ? 'bg-white text-kemenkes-950 shadow-xs'
                : 'text-slate-600 hover:text-kemenkes-900'
            }`}
          >
            ABJ &lt; 95% (Rawan Penularan)
          </button>
        </div>

        <select
          aria-label="Filter Kabupaten/Kota"
          value={filterKab}
          onChange={(e) => setFilterKab(e.target.value)}
          className="px-3 py-2 text-xs font-medium bg-white border border-slate-300 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
        >
          <option value="all">Semua Kab/Kota Jawa Barat</option>
          {kabupatenKotaList.map((k) => (
            <option key={k.id} value={k.id}>
              {k.name}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="glass-panel rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-kemenkes-900/15 bg-kemenkes-50 text-xs font-semibold text-kemenkes-950">
                <th className="py-3 px-4">No. Reg & Lokasi</th>
                <th className="py-3 px-3">Puskesmas</th>
                <th className="py-3 px-3">Status & Tgl PE</th>
                <th className="py-3 px-3 text-right">Diperiksa</th>
                <th className="py-3 px-3 text-right">Positif Jentik</th>
                <th className="py-3 px-3 text-right">ABJ (%)</th>
                <th className="py-3 px-3">Tindak Lanjut</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-kemenkes-900/8 text-xs sm:text-sm">
              {rows.map((c) => (
                <tr
                  key={c.id}
                  className="hover:bg-kemenkes-50/50 transition-colors"
                >
                  <td className="py-3 px-4">
                    <div className="font-semibold text-kemenkes-950">
                      {c.namaPasien} ·{' '}
                      <span className="font-mono text-xs text-slate-600">
                        {c.noRegister}
                      </span>
                    </div>
                    <div className="text-xs text-slate-600">
                      {(() => {
                        const kelObj = kelMap.get(c.kelurahanId);
                        const prefix = kelObj?.jenis === 'Desa' ? 'Desa' : 'Kel.';
                        return `${prefix} ${kelObj?.name ?? '-'}, Kec. ${
                          kecMap.get(c.kecamatanId) ?? '-'
                        } · ${kabMap.get(c.kabupatenKotaId) ?? '-'} (RT/RW ${c.rtRw})`;
                      })()}
                    </div>
                  </td>
                  <td className="py-3 px-3 text-xs text-slate-700">
                    {pkmMap.get(c.puskesmasId) ?? '-'}
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap">
                    <div
                      className={`text-xs font-semibold ${
                        c.pe.statusPe === 'Sudah PE'
                          ? 'text-kemenkes-700'
                          : 'text-amber-700'
                      }`}
                    >
                      {c.pe.statusPe}
                    </div>
                    <div className="text-xs font-mono tabular-nums text-slate-600">
                      {c.pe.tanggalPe ? formatDateId(c.pe.tanggalPe) : '-'}
                    </div>
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700">
                    {c.pe.rumahDiperiksa}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700">
                    {c.pe.rumahPositifJentik}
                  </td>
                  <td
                    className={`py-3 px-3 text-right font-mono tabular-nums font-semibold ${
                      c.pe.statusPe === 'Belum PE'
                        ? 'text-slate-500'
                        : c.pe.abj >= 95
                          ? 'text-kemenkes-700'
                          : 'text-red-700'
                    }`}
                  >
                    {c.pe.statusPe === 'Sudah PE'
                      ? `${formatDecimalId(c.pe.abj, 1)}%`
                      : '-'}
                  </td>
                  <td className="py-3 px-3 text-xs text-slate-700">
                    {c.pe.tindakLanjut.join(', ') || 'Belum ada tindakan'}
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onEditCase(c)}
                      className="px-3 py-1.5 text-xs font-semibold bg-white border border-kemenkes-200 text-kemenkes-900 hover:border-kemenkes-700 hover:bg-kemenkes-50 rounded-lg transition-colors"
                    >
                      Update PE
                    </button>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-sm text-slate-500">
                    Tidak ada kasus pada kategori filter ini.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
