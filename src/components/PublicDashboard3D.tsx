import { useMemo, useState } from 'react';
import {
  BarChart3,
  Building2,
  Crosshair,
  Layers,
  MapPin,
  PieChart,
  Search,
  TrendingUp,
} from 'lucide-react';
import {
  DbdCase,
  KabupatenKota,
  Kecamatan,
  Kelurahan,
  Puskesmas,
} from '../types/dbd';
import { formatDecimalId, formatNumberId } from '../utils/epidemiology';
import { lonLatToWorldXZ, resolvePuskesmasCoord } from '../data/garutGeoMap';
import { GarutGeoMap3D, GarutPuskesmasMapItem } from './GarutGeoMap3D';

interface PublicDashboard3DProps {
  cases: DbdCase[];
  kabupatenKotaList: KabupatenKota[];
  kecamatanList: Kecamatan[];
  puskesmasList: Puskesmas[];
  kelurahanList: Kelurahan[];
}

type VisualMode = 'all' | 'map' | 'diagram' | 'chart' | 'pie';
type PkmFilterMode = 'all' | 'with_cases' | 'alert';

function polarToCartesian(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  angleDeg: number
) {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: cx + rx * Math.cos(rad),
    y: cy + ry * Math.sin(rad),
  };
}

function createEllipticalSectorPath(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  startAngle: number,
  endAngle: number
) {
  const start = polarToCartesian(cx, cy, rx, ry, startAngle);
  const end = polarToCartesian(cx, cy, rx, ry, endAngle);
  const largeArc = endAngle - startAngle > 180 ? 1 : 0;
  return `M ${cx} ${cy} L ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${rx} ${ry} 0 ${largeArc} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)} Z`;
}

function createExtrudedSidePath(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  depth: number,
  startAngle: number,
  endAngle: number
) {
  const sTop = polarToCartesian(cx, cy, rx, ry, startAngle);
  const eTop = polarToCartesian(cx, cy, rx, ry, endAngle);
  const sBot = { x: sTop.x, y: sTop.y + depth };
  const eBot = { x: eTop.x, y: eTop.y + depth };
  const largeArc = endAngle - startAngle > 180 ? 1 : 0;
  return `M ${sTop.x.toFixed(2)} ${sTop.y.toFixed(2)} A ${rx} ${ry} 0 ${largeArc} 1 ${eTop.x.toFixed(2)} ${eTop.y.toFixed(2)} L ${eBot.x.toFixed(2)} ${eBot.y.toFixed(2)} A ${rx} ${ry} 0 ${largeArc} 0 ${sBot.x.toFixed(2)} ${sBot.y.toFixed(2)} Z`;
}

export function PublicDashboard3D({
  cases,
  kabupatenKotaList,
  kecamatanList,
  puskesmasList,
  kelurahanList,
}: PublicDashboard3DProps) {
  const [visualMode, setVisualMode] = useState<VisualMode>('all');
  const [selectedPkmId, setSelectedPkmId] = useState<string>('pkm-garut-1030644');
  const [focusTrigger, setFocusTrigger] = useState<number>(0);
  const [pkmQuery, setPkmQuery] = useState<string>('');
  const [pkmFilterMode, setPkmFilterMode] = useState<PkmFilterMode>('all');
  const [hoveredSlice, setHoveredSlice] = useState<string | null>(null);

  const kecMap = useMemo(
    () => new Map(kecamatanList.map((k) => [k.id, k])),
    [kecamatanList]
  );

  // Filter strictly Kabupaten Garut Puskesmas & cases for the Garut Geographic Map
  const garutPuskesmasItems: GarutPuskesmasMapItem[] = useMemo(() => {
    const garutList = puskesmasList.filter((p) => p.kabupatenKotaId === 'kab-3205');
    return garutList.map((pkm, idx) => {
      const pkmCases = cases.filter((c) => c.puskesmasId === pkm.id);
      const totalKasus = pkmCases.length;
      const dbdCount = pkmCases.filter((c) => c.diagnosis === 'DBD').length;
      const ddCount = pkmCases.filter((c) => c.diagnosis === 'DD').length;
      const ssdCount = pkmCases.filter((c) => c.diagnosis === 'SSD').length;
      const suspekCount = pkmCases.filter((c) => c.diagnosis === 'Suspek').length;
      const dirawatCount = pkmCases.filter((c) => c.statusAkhir === 'Dirawat').length;
      const sembuhCount = pkmCases.filter((c) => c.statusAkhir === 'Sembuh').length;
      const meninggalCount = pkmCases.filter((c) => c.statusAkhir === 'Meninggal').length;
      const peCases = pkmCases.filter((c) => c.pe.statusPe === 'Sudah PE');
      const peAbjCases = peCases.filter((c) => c.pe.rumahDiperiksa > 0);
      const avgAbj =
        peAbjCases.length > 0
          ? peAbjCases.reduce((s, c) => s + c.pe.abj, 0) / peAbjCases.length
          : 0;
      const klbCount = pkmCases.filter((c) => c.isKlbFlag).length;

      let alertLevel: 'Aman' | 'Waspada' | 'Prioritas Tinggi' = 'Aman';
      if (meninggalCount > 0 || klbCount > 0 || totalKasus >= 3) {
        alertLevel = 'Prioritas Tinggi';
      } else if (
        dirawatCount > 0 ||
        (peAbjCases.length > 0 && avgAbj < 95) ||
        totalKasus > 0
      ) {
        alertLevel = 'Waspada';
      }

      const coord = resolvePuskesmasCoord(pkm.id, pkm.kecamatanId, idx);
      const [worldX, worldZ] = lonLatToWorldXZ(coord.lon, coord.lat);
      const kecName = kecMap.get(pkm.kecamatanId)?.name || 'Garut';
      const kelurahanCount = kelurahanList.filter(
        (k) => k.puskesmasId === pkm.id || k.kecamatanId === pkm.kecamatanId
      ).length;

      return {
        id: pkm.id,
        kodeKemenkes: pkm.kodeKemenkes || pkm.code,
        name: pkm.name,
        kecamatanId: pkm.kecamatanId,
        kecamatanName: kecName,
        kategori: pkm.kategori || 'Non Rawat Inap',
        address: pkm.address,
        kelurahanCount,
        lon: coord.lon,
        lat: coord.lat,
        worldX,
        worldZ,
        totalKasus,
        dbdCount,
        ddCount,
        ssdCount,
        suspekCount,
        dirawatCount,
        sembuhCount,
        meninggalCount,
        peDoneCount: peCases.length,
        avgAbj,
        klbCount,
        alertLevel,
        cases: pkmCases,
      };
    });
  }, [puskesmasList, cases, kecMap, kelurahanList]);

  const filteredMapItems = useMemo(() => {
    const q = pkmQuery.trim().toLowerCase();
    return garutPuskesmasItems.filter((item) => {
      if (pkmFilterMode === 'with_cases' && item.totalKasus === 0) return false;
      if (
        pkmFilterMode === 'alert' &&
        item.alertLevel !== 'Prioritas Tinggi' &&
        item.alertLevel !== 'Waspada'
      ) {
        return false;
      }
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.kecamatanName.toLowerCase().includes(q) ||
        item.kodeKemenkes.toLowerCase().includes(q)
      );
    });
  }, [garutPuskesmasItems, pkmFilterMode, pkmQuery]);

  const garutSummary = useMemo(() => {
    const garutKab = kabupatenKotaList.find((k) => k.id === 'kab-3205');
    const totalPop = garutKab?.population || 2636000;
    const garutCases = cases.filter((c) => c.kabupatenKotaId === 'kab-3205');
    const activePkmCount = garutPuskesmasItems.filter(
      (i) => i.totalKasus > 0
    ).length;
    const highAlertCount = garutPuskesmasItems.filter(
      (i) => i.alertLevel === 'Prioritas Tinggi'
    ).length;
    return {
      totalPop,
      totalCases: garutCases.length,
      activePkmCount,
      highAlertCount,
    };
  }, [kabupatenKotaList, cases, garutPuskesmasItems]);

  const activePkmItem = useMemo(
    () =>
      garutPuskesmasItems.find((p) => p.id === selectedPkmId) ??
      garutPuskesmasItems[0] ??
      null,
    [garutPuskesmasItems, selectedPkmId]
  );

  const quickPuskesmasList = useMemo(() => {
    return [...filteredMapItems].sort(
      (a, b) => b.totalKasus - a.totalKasus || a.name.localeCompare(b.name)
    );
  }, [filteredMapItems]);

  const programStats = useMemo(() => {
    const totalPop = kabupatenKotaList.reduce((s, k) => s + k.population, 0);
    const total = cases.length;
    const deaths = cases.filter((c) => c.statusAkhir === 'Meninggal').length;
    const peDone = cases.filter((c) => c.pe.statusPe === 'Sudah PE').length;
    const verified = cases.filter((c) => c.verificationStatus === 'Terverifikasi').length;
    const abjCases = cases.filter(
      (c) => c.pe.statusPe === 'Sudah PE' && c.pe.rumahDiperiksa > 0
    );
    const avgAbj =
      abjCases.length > 0
        ? abjCases.reduce((s, c) => s + c.pe.abj, 0) / abjCases.length
        : 0;

    const ir = totalPop > 0 ? (total / totalPop) * 100000 : 0;
    const cfr = total > 0 ? (deaths / total) * 100 : 0;
    const pePct = total > 0 ? (peDone / total) * 100 : 0;
    const verifPct = total > 0 ? (verified / total) * 100 : 0;

    return {
      totalPop,
      total,
      deaths,
      peDone,
      pePct,
      avgAbj,
      ir,
      cfr,
      verifPct,
    };
  }, [cases, kabupatenKotaList]);

  const targetVsCapaian = useMemo(
    () => [
      {
        label: 'Cakupan PE',
        target: 100,
        actual: Number(programStats.pePct.toFixed(1)),
      },
      {
        label: 'Capaian ABJ',
        target: 95,
        actual: Number(programStats.avgAbj.toFixed(1)),
      },
      {
        label: 'Verifikasi',
        target: 100,
        actual: Number(programStats.verifPct.toFixed(1)),
      },
      {
        label: 'Kesembuhan',
        target: 99,
        actual:
          programStats.total > 0
            ? Number(
                (
                  ((programStats.total - programStats.deaths) /
                    programStats.total) *
                  100
                ).toFixed(1)
              )
            : 100,
      },
    ],
    [programStats]
  );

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
      const inMonth = cases.filter(
        (c) => Number(c.tanggalSakit.slice(5, 7)) === m
      );
      return {
        label,
        total: inMonth.length,
      };
    });
  }, [cases]);

  const pieSlices = useMemo(() => {
    const raw = [
      {
        id: 'DBD',
        label: 'DBD',
        count: cases.filter((c) => c.diagnosis === 'DBD').length,
        topColor: '#009e54',
        sideColor: '#066338',
      },
      {
        id: 'DD',
        label: 'DD',
        count: cases.filter((c) => c.diagnosis === 'DD').length,
        topColor: '#44de8a',
        sideColor: '#1bc469',
      },
      {
        id: 'SSD',
        label: 'SSD',
        count: cases.filter((c) => c.diagnosis === 'SSD').length,
        topColor: '#dc2626',
        sideColor: '#991b1b',
      },
      {
        id: 'Suspek',
        label: 'Suspek',
        count: cases.filter((c) => c.diagnosis === 'Suspek').length,
        topColor: '#f59e0b',
        sideColor: '#b45309',
      },
    ].filter((s) => s.count > 0);

    const sum = Math.max(
      1,
      raw.reduce((acc, s) => acc + s.count, 0)
    );
    let currentAngle = -90;
    return raw.map((slice) => {
      const span = (slice.count / sum) * 360;
      const startAngle = currentAngle;
      const endAngle = currentAngle + span;
      currentAngle = endAngle;
      return {
        ...slice,
        pct: Number(((slice.count / sum) * 100).toFixed(1)),
        startAngle,
        endAngle,
      };
    });
  }, [cases]);

  const maxMonthCases = Math.max(1, ...monthlySeries.map((m) => m.total));

  const handleSelectAndZoomPkm = (id: string) => {
    setSelectedPkmId(id);
    setFocusTrigger((n) => n + 1);
  };

  return (
    <div className="space-y-6">
      {/* Header + Mode Pilihan */}
      <div className="glass-panel rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div>
          <h2 className="font-display text-2xl font-bold text-kemenkes-950 tracking-tight">
            Peta Sebaran Kasus DBD/Chikungunya di Kabupaten Garut
          </h2>
        </div>

        <div
          className="inline-flex flex-wrap items-center gap-1 p-1.5 bg-kemenkes-100/80 rounded-xl border border-kemenkes-200 shrink-0"
          role="tablist"
          aria-label="Mode tampilan visualisasi"
        >
          {[
            { id: 'all' as VisualMode, label: 'Semua Tampilan', icon: Layers },
            { id: 'map' as VisualMode, label: 'Peta Garut', icon: MapPin },
            { id: 'diagram' as VisualMode, label: 'Diagram', icon: BarChart3 },
            { id: 'chart' as VisualMode, label: 'Chart', icon: TrendingUp },
            { id: 'pie' as VisualMode, label: 'Pie', icon: PieChart },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = visualMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setVisualMode(tab.id)}
                className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-all flex items-center gap-1.5 whitespace-nowrap ${
                  active
                    ? 'bg-kemenkes-700 text-white shadow-sm'
                    : 'text-kemenkes-900 hover:bg-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Ringkasan Statistik Target & Capaian */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="glass-panel rounded-2xl p-5">
          <div className="text-xs font-semibold text-kemenkes-800">
            Total Kasus &amp; IR / 100rb
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="font-mono tabular-nums text-3xl font-bold text-kemenkes-950">
              {formatNumberId(programStats.total)}
            </span>
            <span className="font-mono tabular-nums text-xs font-semibold text-kemenkes-700">
              IR {formatDecimalId(programStats.ir, 2)}
            </span>
          </div>
          <div className="mt-2 text-xs text-slate-600">
            Target Kemenkes: IR &lt; 49,00 per 100.000 jiwa
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-5">
          <div className="text-xs font-semibold text-kemenkes-800">
            Capaian Penyelidikan (PE)
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="font-mono tabular-nums text-3xl font-bold text-kemenkes-950">
              {formatDecimalId(programStats.pePct, 1)}%
            </span>
            <span className="text-xs font-semibold text-kemenkes-700">
              Target 100%
            </span>
          </div>
          <div className="mt-2 text-xs text-slate-600 tabular-nums">
            {programStats.peDone} dari {programStats.total} kasus telah di-PE
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-5">
          <div className="text-xs font-semibold text-kemenkes-800">
            Angka Bebas Jentik (ABJ)
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="font-mono tabular-nums text-3xl font-bold text-kemenkes-950">
              {formatDecimalId(programStats.avgAbj, 1)}%
            </span>
            <span className="text-xs font-semibold text-amber-700">
              Target &ge; 95%
            </span>
          </div>
          <div className="mt-2 text-xs text-slate-600">
            Rata-rata hasil pemeriksaan jentik lapangan
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-5">
          <div className="text-xs font-semibold text-kemenkes-800">
            Case Fatality Rate (CFR)
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="font-mono tabular-nums text-3xl font-bold text-kemenkes-950">
              {formatDecimalId(programStats.cfr, 2)}%
            </span>
            <span className="text-xs font-semibold text-kemenkes-700">
              Target &lt; 1,0%
            </span>
          </div>
          <div className="mt-2 text-xs text-slate-600 tabular-nums">
            {programStats.deaths} kematian tercatat
          </div>
        </div>
      </div>

      {/* PETA GEOGRAFIS KABUPATEN GARUT + TITIK SEBARAN PUSKESMAS */}
      {(visualMode === 'all' || visualMode === 'map') && (
        <div className="glass-panel rounded-2xl p-6 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-lg font-bold text-kemenkes-950 flex items-center gap-2">
                <MapPin className="w-5 h-5 text-kemenkes-700 shrink-0" />
                <span>Peta Sebaran Kasus DBD/Chikungunya di Kabupaten Garut</span>
              </h3>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                <span>{garutPuskesmasItems.length} Puskesmas</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums font-semibold text-kemenkes-900">
                  {garutSummary.totalCases} Kasus Garut
                </span>
                <span aria-hidden="true">·</span>
                <span>{garutSummary.activePkmCount} Unit Terdampak</span>
                {garutSummary.highAlertCount > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-red-700">
                      {garutSummary.highAlertCount} Prioritas Tinggi
                    </span>
                  </>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1 p-1 bg-kemenkes-50 border border-kemenkes-200 rounded-xl">
                {(
                  [
                    { id: 'all', label: `Semua (${garutPuskesmasItems.length})` },
                    { id: 'with_cases', label: 'Ada Kasus' },
                    { id: 'alert', label: 'Waspada / KLB' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setPkmFilterMode(f.id)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                      pkmFilterMode === f.id
                        ? 'bg-kemenkes-700 text-white shadow-xs'
                        : 'text-kemenkes-900 hover:bg-white'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            {/* Viewport Peta Geografis Kab. Garut */}
            <div className="xl:col-span-8">
              <GarutGeoMap3D
                items={filteredMapItems}
                selectedId={selectedPkmId}
                focusTrigger={focusTrigger}
                onSelect={(id) => {
                  setSelectedPkmId(id);
                }}
              />
            </div>

            {/* Panel Detail Puskesmas Terpilih + Pemilih Cepat Titik Puskesmas */}
            <div className="xl:col-span-4 space-y-4">
              {activePkmItem && (
                <div className="p-4 rounded-xl bg-kemenkes-50/90 border border-kemenkes-200 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-display text-base font-bold text-slate-950">
                        {activePkmItem.name}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-700 flex flex-wrap items-center gap-1.5">
                        <span className="font-mono font-bold text-kemenkes-800">
                          {activePkmItem.kodeKemenkes}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>Kec. {activePkmItem.kecamatanName}</span>
                        <span aria-hidden="true">·</span>
                        <span>{activePkmItem.kategori}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSelectAndZoomPkm(activePkmItem.id)}
                      title="Zoom peta ke Puskesmas ini"
                      className="px-2.5 py-1.5 text-[11px] font-semibold bg-kemenkes-700 hover:bg-kemenkes-800 text-white rounded-lg transition-colors flex items-center gap-1 shrink-0"
                    >
                      <Crosshair className="w-3.5 h-3.5" />
                      <span>Zoom</span>
                    </button>
                  </div>

                  <div className="text-[11px] text-slate-600 leading-relaxed">
                    {activePkmItem.address}
                  </div>

                  {/* Ringkasan Statistik Puskesmas */}
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="p-2.5 rounded-lg bg-white border border-kemenkes-200/80">
                      <div className="text-[11px] text-slate-500">Total Kasus</div>
                      <div className="mt-0.5 font-mono tabular-nums text-lg font-bold text-kemenkes-950">
                        {activePkmItem.totalKasus} Kasus
                      </div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-white border border-kemenkes-200/80">
                      <div className="text-[11px] text-slate-500">Status Wilayah</div>
                      <div
                        className={`mt-0.5 text-xs font-bold ${
                          activePkmItem.alertLevel === 'Prioritas Tinggi'
                            ? 'text-red-700'
                            : activePkmItem.alertLevel === 'Waspada'
                              ? 'text-amber-700'
                              : 'text-emerald-700'
                        }`}
                      >
                        {activePkmItem.alertLevel}
                      </div>
                    </div>
                  </div>

                  {/* Klasifikasi dalam bentuk Card/Pil per Kategori tanpa separator "/" */}
                  <div className="pt-2 border-t border-kemenkes-200 space-y-2">
                    <div className="text-[11px] font-bold text-kemenkes-900">
                      Klasifikasi Kasus
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                      {[
                        {
                          label: 'DBD',
                          count: activePkmItem.dbdCount,
                          cardCls: 'bg-white border-emerald-200 text-emerald-950',
                          badgeCls: 'text-emerald-700',
                        },
                        {
                          label: 'SSD',
                          count: activePkmItem.ssdCount,
                          cardCls: 'bg-white border-red-200 text-red-950',
                          badgeCls: 'text-red-700',
                        },
                        {
                          label: 'DD',
                          count: activePkmItem.ddCount,
                          cardCls: 'bg-white border-sky-200 text-sky-950',
                          badgeCls: 'text-sky-700',
                        },
                        {
                          label: 'Suspek',
                          count: activePkmItem.suspekCount,
                          cardCls: 'bg-white border-amber-200 text-amber-950',
                          badgeCls: 'text-amber-700',
                        },
                      ].map((cls) => (
                        <div
                          key={cls.label}
                          className={`px-2.5 py-2 rounded-xl border text-center shadow-2xs ${cls.cardCls}`}
                        >
                          <div className={`text-[10px] font-bold ${cls.badgeCls}`}>
                            {cls.label}
                          </div>
                          <div className="mt-0.5 font-mono tabular-nums text-sm font-bold">
                            {cls.count}
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="space-y-1.5 text-xs pt-1">
                      <div className="flex justify-between">
                        <span className="text-slate-600">
                          PE Selesai &amp; Rata-rata ABJ
                        </span>
                        <span className="font-mono tabular-nums font-semibold text-kemenkes-950">
                          {activePkmItem.peDoneCount} dari {activePkmItem.totalKasus} (
                          {activePkmItem.avgAbj > 0
                            ? `${formatDecimalId(activePkmItem.avgAbj, 1)}%`
                            : '-'}
                          )
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-600">Koordinat Geografis</span>
                        <span className="font-mono tabular-nums text-[11px] text-slate-700">
                          {activePkmItem.lat.toFixed(3)}°, {activePkmItem.lon.toFixed(3)}°
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Ringkasan Rincian Kasus DBD Tercatat (Tanpa Identitas Pasien) */}
                  <div className="pt-2 border-t border-kemenkes-200 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-kemenkes-900">
                        Rincian Kasus DBD Tercatat
                      </span>
                      <span className="px-2 py-0.5 rounded-lg bg-kemenkes-800 text-white font-mono tabular-nums text-[11px] font-bold">
                        {activePkmItem.cases.length} Tercatat
                      </span>
                    </div>

                    {activePkmItem.cases.length > 0 ? (
                      (() => {
                        const verifiedCount = activePkmItem.cases.filter(
                          (c) => c.verificationStatus === 'Terverifikasi'
                        ).length;
                        const pendingCount = activePkmItem.cases.filter(
                          (c) => c.verificationStatus === 'Menunggu Verifikasi'
                        ).length;
                        const revisionCount = activePkmItem.cases.filter(
                          (c) => c.verificationStatus === 'Perlu Revisi'
                        ).length;
                        return (
                          <div className="space-y-2">
                            <div className="grid grid-cols-3 gap-1.5">
                              <div className="px-2.5 py-2 rounded-xl bg-white border border-amber-200 text-center">
                                <div className="text-[10px] font-bold text-amber-800">
                                  Dirawat
                                </div>
                                <div className="mt-0.5 font-mono tabular-nums text-sm font-bold text-slate-950">
                                  {activePkmItem.dirawatCount}
                                </div>
                              </div>
                              <div className="px-2.5 py-2 rounded-xl bg-white border border-emerald-200 text-center">
                                <div className="text-[10px] font-bold text-emerald-800">
                                  Sembuh
                                </div>
                                <div className="mt-0.5 font-mono tabular-nums text-sm font-bold text-slate-950">
                                  {activePkmItem.sembuhCount}
                                </div>
                              </div>
                              <div className="px-2.5 py-2 rounded-xl bg-white border border-red-200 text-center">
                                <div className="text-[10px] font-bold text-red-700">
                                  Meninggal
                                </div>
                                <div className="mt-0.5 font-mono tabular-nums text-sm font-bold text-red-700">
                                  {activePkmItem.meninggalCount}
                                </div>
                              </div>
                            </div>

                            <div className="p-2.5 rounded-xl bg-white border border-kemenkes-200/80 space-y-1.5 text-[11px]">
                              <div className="flex items-center justify-between">
                                <span className="text-slate-600">Terverifikasi</span>
                                <span className="font-mono tabular-nums font-bold text-emerald-700">
                                  {verifiedCount} Kasus
                                </span>
                              </div>
                              <div className="flex items-center justify-between">
                                <span className="text-slate-600">Menunggu Verifikasi</span>
                                <span className="font-mono tabular-nums font-bold text-amber-700">
                                  {pendingCount} Kasus
                                </span>
                              </div>
                              {revisionCount > 0 && (
                                <div className="flex items-center justify-between">
                                  <span className="text-slate-600">Perlu Revisi</span>
                                  <span className="font-mono tabular-nums font-bold text-red-700">
                                    {revisionCount} Kasus
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })()
                    ) : (
                      <div className="p-2.5 rounded-lg bg-white border border-kemenkes-200 text-[11px] text-slate-700">
                        Belum ada laporan kasus DBD pada wilayah kerja Puskesmas ini.
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Daftar Cepat & Cari Puskesmas untuk Klik & Zoom */}
              <div className="p-3.5 rounded-xl bg-white border border-kemenkes-200 space-y-2.5">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={pkmQuery}
                    onChange={(e) => setPkmQuery(e.target.value)}
                    placeholder="Cari nama Puskesmas / Kecamatan..."
                    className="w-full pl-8 pr-3 py-1.5 text-xs bg-kemenkes-50/60 border border-kemenkes-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-kemenkes-500"
                  />
                </div>
                <div className="max-h-44 overflow-y-auto space-y-1 pr-1">
                  {quickPuskesmasList.map((pkm) => {
                    const isActive = pkm.id === selectedPkmId;
                    return (
                      <button
                        key={pkm.id}
                        type="button"
                        onClick={() => handleSelectAndZoomPkm(pkm.id)}
                        className={`w-full text-left px-2.5 py-2 rounded-lg border text-xs transition-colors flex items-center justify-between gap-2 ${
                          isActive
                            ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                            : 'bg-white hover:bg-kemenkes-50 text-slate-950 border-kemenkes-200/80'
                        }`}
                      >
                        <div className="min-w-0 flex items-center gap-2">
                          <Building2
                            className={`w-3.5 h-3.5 shrink-0 ${
                              isActive ? 'text-emerald-300' : 'text-kemenkes-700'
                            }`}
                          />
                          <div className="truncate">
                            <span
                              className={`font-bold ${
                                isActive ? 'text-white' : 'text-slate-950'
                              }`}
                            >
                              {pkm.name}
                            </span>
                            <span
                              className={`ml-1.5 text-[10px] font-medium ${
                                isActive ? 'text-slate-200' : 'text-slate-700'
                              }`}
                            >
                              · {pkm.kecamatanName}
                            </span>
                          </div>
                        </div>
                        <span
                          className={`font-mono tabular-nums font-bold text-[11px] shrink-0 ${
                            isActive
                              ? 'text-white'
                              : pkm.alertLevel === 'Prioritas Tinggi'
                                ? 'text-red-700'
                                : pkm.totalKasus > 0
                                  ? 'text-kemenkes-800'
                                  : 'text-slate-600'
                          }`}
                        >
                          {pkm.totalKasus} kss
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Secondary Visualizations Grid */}
      {(visualMode === 'all' ||
        visualMode === 'diagram' ||
        visualMode === 'chart' ||
        visualMode === 'pie') && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* DIAGRAM: Target vs Capaian Program */}
          {(visualMode === 'all' || visualMode === 'diagram') && (
            <div
              className={`${
                visualMode === 'diagram' ? 'xl:col-span-12' : 'xl:col-span-6'
              } glass-panel rounded-2xl p-6`}
            >
              <div className="flex items-center justify-between gap-4">
                <h3 className="font-display text-base font-bold text-kemenkes-950">
                  Diagram: Target vs Capaian Program
                </h3>
                <div className="flex items-center gap-3 text-xs text-slate-600">
                  <span className="flex items-center gap-1.5">
                    <span className="w-3 h-3 bg-kemenkes-300 inline-block rounded-xs" />
                    Target
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-3 h-3 bg-kemenkes-700 inline-block rounded-xs" />
                    Capaian
                  </span>
                </div>
              </div>

              <div className="mt-6 overflow-x-auto">
                <svg
                  viewBox="0 0 540 250"
                  className="w-full min-w-[440px] h-60"
                  role="img"
                  aria-label="Diagram Target dan Capaian Program DBD"
                >
                  <polygon
                    points="32,208 66,184 520,184 494,208"
                    fill="#dbfce9"
                    stroke="#b8f7d3"
                  />
                  {[25, 50, 75, 100].map((val) => {
                    const y = 196 - val * 1.45;
                    return (
                      <g key={val}>
                        <line
                          x1="56"
                          y1={y}
                          x2="510"
                          y2={y}
                          stroke="rgba(0, 125, 67, 0.12)"
                          strokeDasharray="4 4"
                        />
                        <text
                          x="22"
                          y={y + 4}
                          fontSize="10"
                          fill="#475569"
                          fontFamily="JetBrains Mono, monospace"
                        >
                          {val}%
                        </text>
                      </g>
                    );
                  })}

                  {targetVsCapaian.map((item, idx) => {
                    const baseX = 80 + idx * 110;
                    const baseY = 196;
                    const tH = item.target * 1.45;
                    const aH = item.actual * 1.45;

                    return (
                      <g key={item.label}>
                        <g>
                          <rect
                            x={baseX}
                            y={baseY - tH}
                            width="26"
                            height={tH}
                            fill="#82efb2"
                          />
                          <polygon
                            points={`${baseX},${baseY - tH} ${baseX + 10},${baseY - tH - 8} ${baseX + 36},${baseY - tH - 8} ${baseX + 26},${baseY - tH}`}
                            fill="#b8f7d3"
                          />
                          <polygon
                            points={`${baseX + 26},${baseY - tH} ${baseX + 36},${baseY - tH - 8} ${baseX + 36},${baseY - 8} ${baseX + 26},${baseY}`}
                            fill="#44de8a"
                          />
                          <text
                            x={baseX + 13}
                            y={baseY - tH - 13}
                            textAnchor="middle"
                            fontSize="10"
                            fontWeight="600"
                            fill="#07512f"
                            fontFamily="JetBrains Mono, monospace"
                          >
                            {item.target}%
                          </text>
                        </g>

                        <g>
                          <rect
                            x={baseX + 36}
                            y={baseY - aH}
                            width="26"
                            height={aH}
                            fill="#007d43"
                          />
                          <polygon
                            points={`${baseX + 36},${baseY - aH} ${baseX + 46},${baseY - aH - 8} ${baseX + 72},${baseY - aH - 8} ${baseX + 62},${baseY - aH}`}
                            fill="#1bc469"
                          />
                          <polygon
                            points={`${baseX + 62},${baseY - aH} ${baseX + 72},${baseY - aH - 8} ${baseX + 72},${baseY - 8} ${baseX + 62},${baseY}`}
                            fill="#022d1a"
                          />
                          <text
                            x={baseX + 52}
                            y={baseY - aH - 13}
                            textAnchor="middle"
                            fontSize="10"
                            fontWeight="700"
                            fill="#022d1a"
                            fontFamily="JetBrains Mono, monospace"
                          >
                            {item.actual}%
                          </text>
                        </g>

                        <text
                          x={baseX + 34}
                          y="228"
                          textAnchor="middle"
                          fontSize="11"
                          fontWeight="600"
                          fill="#062819"
                        >
                          {item.label}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>
          )}

          {/* PIE CHART: Komposisi Diagnosis Kasus */}
          {(visualMode === 'all' || visualMode === 'pie') && (
            <div
              className={`${
                visualMode === 'pie' ? 'xl:col-span-12' : 'xl:col-span-6'
              } glass-panel rounded-2xl p-6 flex flex-col justify-between`}
            >
              <div>
                <h3 className="font-display text-base font-bold text-kemenkes-950">
                  Pie: Klasifikasi Klinis DBD
                </h3>
              </div>

              <div className="mt-4 grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                <div className="sm:col-span-7 flex justify-center">
                  <svg
                    viewBox="0 0 320 230"
                    className="w-full max-w-[320px] h-56"
                    role="img"
                    aria-label="Grafik Pie Distribusi Diagnosis DBD"
                  >
                    <ellipse
                      cx="160"
                      cy="142"
                      rx="116"
                      ry="64"
                      fill="rgba(2, 45, 26, 0.14)"
                    />

                    {[16, 12, 8, 4].map((layerOffset) => (
                      <g key={layerOffset}>
                        {pieSlices.map((slice) => (
                          <path
                            key={`${slice.id}-${layerOffset}`}
                            d={createExtrudedSidePath(
                              160,
                              104,
                              112,
                              62,
                              layerOffset,
                              slice.startAngle,
                              slice.endAngle
                            )}
                            fill={slice.sideColor}
                          />
                        ))}
                      </g>
                    ))}

                    {pieSlices.map((slice) => {
                      const isHovered = hoveredSlice === slice.id;
                      const midAngle = (slice.startAngle + slice.endAngle) / 2;
                      const offsetRad = (midAngle * Math.PI) / 180;
                      const dx = isHovered ? Math.cos(offsetRad) * 8 : 0;
                      const dy = isHovered ? Math.sin(offsetRad) * 5 - 3 : 0;

                      return (
                        <g
                          key={slice.id}
                          transform={`translate(${dx}, ${dy})`}
                          onMouseEnter={() => setHoveredSlice(slice.id)}
                          onMouseLeave={() => setHoveredSlice(null)}
                          className="cursor-pointer transition-transform duration-150"
                        >
                          <path
                            d={createExtrudedSidePath(
                              160,
                              104,
                              112,
                              62,
                              18,
                              slice.startAngle,
                              slice.endAngle
                            )}
                            fill={slice.sideColor}
                          />
                          <path
                            d={createEllipticalSectorPath(
                              160,
                              104,
                              112,
                              62,
                              slice.startAngle,
                              slice.endAngle
                            )}
                            fill={slice.topColor}
                            stroke="#ffffff"
                            strokeWidth="1.5"
                          />
                        </g>
                      );
                    })}
                  </svg>
                </div>

                <div className="sm:col-span-5 space-y-2.5">
                  {pieSlices.map((slice) => (
                    <div
                      key={slice.id}
                      onMouseEnter={() => setHoveredSlice(slice.id)}
                      onMouseLeave={() => setHoveredSlice(null)}
                      className={`p-2.5 rounded-xl border transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                        hoveredSlice === slice.id
                          ? 'bg-kemenkes-50 border-kemenkes-400'
                          : 'bg-white border-kemenkes-900/12'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="w-3 h-3 rounded-xs shrink-0"
                          style={{ backgroundColor: slice.topColor }}
                        />
                        <span className="text-xs font-bold text-kemenkes-950">
                          {slice.label}
                        </span>
                      </div>
                      <span className="text-xs font-mono tabular-nums font-semibold text-slate-700">
                        {slice.count} ({slice.pct}%)
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* CHART: Tren Kasus Bulanan */}
          {(visualMode === 'all' || visualMode === 'chart') && (
            <div className="xl:col-span-12 glass-panel rounded-2xl p-6">
              <div>
                <h3 className="font-display text-base font-bold text-kemenkes-950">
                  Chart: Tren Kasus Bulanan 2026
                </h3>
              </div>

              <div className="mt-5 overflow-x-auto">
                <svg
                  viewBox="0 0 580 230"
                  className="w-full min-w-[460px] h-56"
                  role="img"
                  aria-label="Chart Tren Kasus Bulanan"
                >
                  <polygon
                    points="30,192 52,172 560,172 544,192"
                    fill="#f0fdf6"
                    stroke="#b8f7d3"
                  />

                  {monthlySeries.map((m, idx) => {
                    const x = 44 + idx * 42;
                    const baseY = 186;
                    const h = Math.max(6, (m.total / maxMonthCases) * 125);
                    return (
                      <g key={m.label}>
                        <rect
                          x={x}
                          y={baseY - h}
                          width="20"
                          height={h}
                          fill="#009e54"
                        />
                        <polygon
                          points={`${x},${baseY - h} ${x + 7},${baseY - h - 6} ${x + 27},${baseY - h - 6} ${x + 20},${baseY - h}`}
                          fill="#44de8a"
                        />
                        <polygon
                          points={`${x + 20},${baseY - h} ${x + 27},${baseY - h - 6} ${x + 27},${baseY - 6} ${x + 20},${baseY}`}
                          fill="#066338"
                        />
                        {m.total > 0 && (
                          <text
                            x={x + 12}
                            y={baseY - h - 10}
                            textAnchor="middle"
                            fontSize="10"
                            fontWeight="700"
                            fill="#022d1a"
                            fontFamily="JetBrains Mono, monospace"
                          >
                            {m.total}
                          </text>
                        )}
                        <text
                          x={x + 10}
                          y="210"
                          textAnchor="middle"
                          fontSize="10"
                          fontWeight="600"
                          fill="#334155"
                        >
                          {m.label}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
