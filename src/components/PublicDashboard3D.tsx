import { useMemo, useState } from 'react';
import {
  Activity,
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
  CaseCategory,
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

function isRsFacility(p: Puskesmas): boolean {
  if (p.facilityType === 'rs_klinik') return true;
  if (p.facilityType === 'puskesmas') return false;
  const name = p.name.trim();
  const kat = p.kategori?.trim() || '';
  return (
    /\b(rs|rsu|rsud|rsia|rsup|rumah sakit|klinik)\b/i.test(name) ||
    /\b(rs|rsu|rsud|rsia|rsup|rumah sakit|klinik)\b/i.test(kat)
  );
}

function getCaseCategories(c: DbdCase): CaseCategory[] {
  const cats = new Set<CaseCategory>();
  if (c.caseCategories && c.caseCategories.length > 0) {
    c.caseCategories.forEach((cat) => cats.add(cat));
  } else {
    if (c.categoryDiagnoses?.dengue) cats.add('Dengue');
    if (c.categoryDiagnoses?.chikungunya) cats.add('Chikungunya');
    if (c.categoryDiagnoses?.malaria) cats.add('Malaria');
    if (cats.size === 0) {
      cats.add('Dengue');
    }
  }
  return Array.from(cats);
}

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
  const [selectedPkmId, setSelectedPkmId] = useState<string | null>(null);
  const [focusTrigger, setFocusTrigger] = useState<number>(0);
  const [pkmQuery, setPkmQuery] = useState<string>('');
  const [pkmFilterMode, setPkmFilterMode] = useState<PkmFilterMode>('all');
  const [hoveredSlice, setHoveredSlice] = useState<string | null>(null);

  const kecMap = useMemo(
    () => new Map(kecamatanList.map((k) => [k.id, k])),
    [kecamatanList]
  );

  const pkmMap = useMemo(
    () => new Map(puskesmasList.map((p) => [p.id, p])),
    [puskesmasList]
  );

  const garutPuskesmasOnly = useMemo(
    () =>
      puskesmasList.filter(
        (p) => p.kabupatenKotaId === 'kab-3205' && !isRsFacility(p)
      ),
    [puskesmasList]
  );

  const garutRsOnly = useMemo(
    () =>
      puskesmasList.filter(
        (p) => p.kabupatenKotaId === 'kab-3205' && isRsFacility(p)
      ),
    [puskesmasList]
  );

  // Filter strictly Kabupaten Garut Puskesmas (67 Puskesmas, terpisah dari Rumah Sakit)
  const garutPuskesmasItems: GarutPuskesmasMapItem[] = useMemo(() => {
    return garutPuskesmasOnly.map((pkm, idx) => {
      const pkmCases = cases.filter((c) => c.puskesmasId === pkm.id);
      const totalKasus = pkmCases.length;
      const dbdCount = pkmCases.filter(
        (c) => getCaseCategories(c).includes('Dengue') && (c.categoryDiagnoses?.dengue || c.diagnosis) === 'DBD'
      ).length;
      const ddCount = pkmCases.filter(
        (c) => getCaseCategories(c).includes('Dengue') && (c.categoryDiagnoses?.dengue || c.diagnosis) === 'DD'
      ).length;
      const ssdCount = pkmCases.filter(
        (c) => getCaseCategories(c).includes('Dengue') && (c.categoryDiagnoses?.dengue || c.diagnosis) === 'SSD'
      ).length;
      const suspekCount = pkmCases.filter(
        (c) => getCaseCategories(c).includes('Dengue') && (c.categoryDiagnoses?.dengue || c.diagnosis) === 'Suspek'
      ).length;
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
  }, [garutPuskesmasOnly, cases, kecMap, kelurahanList]);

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

  const activePkmItem = useMemo(
    () =>
      selectedPkmId
        ? (garutPuskesmasItems.find((p) => p.id === selectedPkmId) ?? null)
        : null,
    [garutPuskesmasItems, selectedPkmId]
  );

  // Kasus yang ditampilkan mengikuti filter klik Puskesmas (default: seluruh wilayah)
  const scopedCases = useMemo(
    () =>
      selectedPkmId
        ? cases.filter((c) => c.puskesmasId === selectedPkmId)
        : cases,
    [cases, selectedPkmId]
  );

  const diseaseSummary = useMemo(() => {
    let dengue = 0;
    let chikungunya = 0;
    let malaria = 0;
    let dbd = 0;
    let dd = 0;
    let ssd = 0;
    let suspek = 0;
    let chikConfirm = 0;
    let malConfirm = 0;

    scopedCases.forEach((c) => {
      const cats = getCaseCategories(c);
      if (cats.includes('Dengue')) {
        dengue += 1;
        const dDiag = c.categoryDiagnoses?.dengue || c.diagnosis;
        if (dDiag === 'DBD') dbd += 1;
        else if (dDiag === 'DD') dd += 1;
        else if (dDiag === 'SSD') ssd += 1;
        else suspek += 1;
      }
      if (cats.includes('Chikungunya')) {
        chikungunya += 1;
        if (
          c.categoryDiagnoses?.chikungunya === 'Konfirmasi Chikungunya' ||
          c.lab?.chikungunyaIgm === 'Positif' ||
          c.lab?.chikungunyaPcr === 'Positif'
        ) {
          chikConfirm += 1;
        }
      }
      if (cats.includes('Malaria')) {
        malaria += 1;
        if (
          (c.categoryDiagnoses?.malaria &&
            c.categoryDiagnoses.malaria !== 'Suspek Malaria') ||
          c.lab?.malariaRdt === 'Positif' ||
          (c.lab?.malariaMikroskopis &&
            c.lab.malariaMikroskopis !== 'Belum Diperiksa' &&
            c.lab.malariaMikroskopis !== 'Negatif')
        ) {
          malConfirm += 1;
        }
      }
    });

    const dirawat = scopedCases.filter((c) => c.statusAkhir === 'Dirawat').length;
    const sembuh = scopedCases.filter((c) => c.statusAkhir === 'Sembuh').length;
    const meninggal = scopedCases.filter((c) => c.statusAkhir === 'Meninggal').length;
    const verified = scopedCases.filter(
      (c) => c.verificationStatus === 'Terverifikasi'
    ).length;
    const pending = scopedCases.filter(
      (c) => c.verificationStatus === 'Menunggu Verifikasi'
    ).length;
    const revision = scopedCases.filter(
      (c) => c.verificationStatus === 'Perlu Revisi'
    ).length;

    return {
      total: scopedCases.length,
      dengue,
      chikungunya,
      malaria,
      dbd,
      dd,
      ssd,
      suspek,
      chikConfirm,
      malConfirm,
      dirawat,
      sembuh,
      meninggal,
      verified,
      pending,
      revision,
    };
  }, [scopedCases]);

  const facilityStats = useMemo(() => {
    const pkmCaseSet = new Set(scopedCases.map((c) => c.puskesmasId));
    const affectedPuskesmas = selectedPkmId
      ? scopedCases.length > 0
        ? 1
        : 0
      : garutPuskesmasOnly.filter((p) => pkmCaseSet.has(p.id)).length;

    let activeRs = 0;
    const rsMatchedCaseIds = new Set<string>();

    garutRsOnly.forEach((rs) => {
      const rsNameLower = rs.name.trim().toLowerCase();
      const matched = scopedCases.filter(
        (c) =>
          c.puskesmasId === rs.id ||
          c.faskesPerawatId === rs.id ||
          (c.faskesPerawat || '').trim().toLowerCase() === rsNameLower
      );
      if (matched.length > 0) {
        activeRs += 1;
        matched.forEach((m) => rsMatchedCaseIds.add(m.id));
      }
    });

    scopedCases.forEach((c) => {
      if (c.tipeFaskesPerawat === 'Rumah Sakit') {
        rsMatchedCaseIds.add(c.id);
      }
    });

    return {
      totalPuskesmas: garutPuskesmasOnly.length,
      affectedPuskesmas,
      puskesmasWilayahCases: scopedCases.filter((c) =>
        garutPuskesmasOnly.some((p) => p.id === c.puskesmasId)
      ).length,
      totalRs: garutRsOnly.length,
      activeRs,
      rsCases: rsMatchedCaseIds.size,
    };
  }, [garutPuskesmasOnly, garutRsOnly, scopedCases, selectedPkmId]);

  const garutSummary = useMemo(() => {
    const garutKab = kabupatenKotaList.find((k) => k.id === 'kab-3205');
    const totalPop = garutKab?.population || 2636000;
    const garutCases = scopedCases.filter((c) => c.kabupatenKotaId === 'kab-3205');
    const activePkmCount = selectedPkmId
      ? garutCases.length > 0
        ? 1
        : 0
      : garutPuskesmasItems.filter((i) => i.totalKasus > 0).length;
    const highAlertCount = selectedPkmId
      ? activePkmItem?.alertLevel === 'Prioritas Tinggi'
        ? 1
        : 0
      : garutPuskesmasItems.filter((i) => i.alertLevel === 'Prioritas Tinggi').length;
    return {
      totalPop,
      totalCases: garutCases.length,
      activePkmCount,
      highAlertCount,
    };
  }, [
    kabupatenKotaList,
    scopedCases,
    selectedPkmId,
    garutPuskesmasItems,
    activePkmItem,
  ]);

  const quickPuskesmasList = useMemo(() => {
    return [...filteredMapItems].sort(
      (a, b) => b.totalKasus - a.totalKasus || a.name.localeCompare(b.name)
    );
  }, [filteredMapItems]);

  const programStats = useMemo(() => {
    let totalPop = kabupatenKotaList.reduce((s, k) => s + k.population, 0);
    if (selectedPkmId) {
      const pkmKelPop = kelurahanList
        .filter((k) => k.puskesmasId === selectedPkmId)
        .reduce((s, k) => s + (k.population || 0), 0);
      if (pkmKelPop > 0) {
        totalPop = pkmKelPop;
      } else {
        const pkmObj = pkmMap.get(selectedPkmId);
        const kecPop = pkmObj ? kecMap.get(pkmObj.kecamatanId)?.population : 0;
        if (kecPop && kecPop > 0) totalPop = kecPop;
      }
    }

    const total = scopedCases.length;
    const deaths = scopedCases.filter((c) => c.statusAkhir === 'Meninggal').length;
    const peDone = scopedCases.filter((c) => c.pe.statusPe === 'Sudah PE').length;
    const verified = scopedCases.filter(
      (c) => c.verificationStatus === 'Terverifikasi'
    ).length;
    const abjCases = scopedCases.filter(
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
  }, [
    scopedCases,
    kabupatenKotaList,
    selectedPkmId,
    kelurahanList,
    pkmMap,
    kecMap,
  ]);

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
      const inMonth = scopedCases.filter(
        (c) => Number(c.tanggalSakit.slice(5, 7)) === m
      );
      return {
        label,
        total: inMonth.length,
      };
    });
  }, [scopedCases]);

  const pieSlices = useMemo(() => {
    const raw = [
      {
        id: 'DBD',
        label: 'DBD',
        count: diseaseSummary.dbd,
        topColor: '#009e54',
        sideColor: '#066338',
      },
      {
        id: 'DD',
        label: 'DD',
        count: diseaseSummary.dd,
        topColor: '#44de8a',
        sideColor: '#1bc469',
      },
      {
        id: 'SSD',
        label: 'SSD',
        count: diseaseSummary.ssd,
        topColor: '#dc2626',
        sideColor: '#991b1b',
      },
      {
        id: 'Suspek',
        label: 'Suspek Dengue',
        count: diseaseSummary.suspek,
        topColor: '#f59e0b',
        sideColor: '#b45309',
      },
      {
        id: 'Chikungunya',
        label: 'Chikungunya',
        count: diseaseSummary.chikungunya,
        topColor: '#0284c7',
        sideColor: '#0369a1',
      },
      {
        id: 'Malaria',
        label: 'Malaria',
        count: diseaseSummary.malaria,
        topColor: '#7c3aed',
        sideColor: '#5b21b6',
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
  }, [diseaseSummary]);

  const maxMonthCases = Math.max(1, ...monthlySeries.map((m) => m.total));

  const handleToggleSelectPkm = (id: string) => {
    setSelectedPkmId((prev) => {
      if (prev === id) {
        return null;
      }
      setFocusTrigger((n) => n + 1);
      return id;
    });
  };

  const handleZoomActivePkm = () => {
    if (selectedPkmId) {
      setFocusTrigger((n) => n + 1);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header + Mode Pilihan */}
      <div className="glass-panel rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="font-display text-2xl font-bold text-kemenkes-950 tracking-tight">
            Peta Sebaran Kasus Dengue, Chikungunya &amp; Malaria di Kabupaten Garut
          </h2>
          {activePkmItem && (
            <button
              type="button"
              onClick={() => handleToggleSelectPkm(activePkmItem.id)}
              className="px-3 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              {activePkmItem.name}
            </button>
          )}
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

      {/* PETA SEBARAN WILAYAH KABUPATEN GARUT + TITIK SEBARAN PUSKESMAS */}
      {(visualMode === 'all' || visualMode === 'map') && (
        <div className="glass-panel rounded-2xl p-6 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-lg font-bold text-kemenkes-950 flex items-center gap-2">
                <MapPin className="w-5 h-5 text-kemenkes-700 shrink-0" />
                <span>Peta Sebaran Wilayah Kab. Garut</span>
              </h3>
              <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                <span className="font-semibold text-kemenkes-900">
                  {activePkmItem
                    ? activePkmItem.name
                    : `${facilityStats.totalPuskesmas} Puskesmas`}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-sky-800">
                  {facilityStats.totalRs} Rumah Sakit
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums font-semibold text-kemenkes-950">
                  {garutSummary.totalCases} Kasus
                </span>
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
                onSelect={handleToggleSelectPkm}
              />
            </div>

            {/* Panel Ringkasan Data Wilayah / Puskesmas Terfilter + Daftar Puskesmas */}
            <div className="xl:col-span-4 space-y-4">
              <div className="p-4 rounded-xl bg-kemenkes-50/90 border border-kemenkes-200 space-y-3">
                {/* Header Ringkasan: Seluruh Wilayah (Default) atau Puskesmas Terpilih */}
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-base font-bold text-slate-950">
                        {activePkmItem
                          ? activePkmItem.name
                          : 'Ringkasan Seluruh Wilayah'}
                      </span>
                      {activePkmItem && (
                        <button
                          type="button"
                          onClick={() => handleToggleSelectPkm(activePkmItem.id)}
                          className="px-2 py-0.5 rounded-md bg-slate-900 hover:bg-slate-800 text-white text-[10px] font-semibold cursor-pointer"
                        >
                          Terfilter
                        </button>
                      )}
                    </div>
                    {activePkmItem ? (
                      <div className="mt-0.5 text-xs text-slate-700 flex flex-wrap items-center gap-1.5">
                        <span className="font-mono font-bold text-kemenkes-800">
                          {activePkmItem.kodeKemenkes}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>Kec. {activePkmItem.kecamatanName}</span>
                        <span aria-hidden="true">·</span>
                        <span>{activePkmItem.kategori}</span>
                      </div>
                    ) : (
                      <div className="mt-0.5 text-xs text-slate-600">
                        Kabupaten Garut · Total {diseaseSummary.total} Kasus
                      </div>
                    )}
                  </div>

                  {activePkmItem && (
                    <button
                      type="button"
                      onClick={handleZoomActivePkm}
                      title="Zoom peta ke Puskesmas ini"
                      className="px-2.5 py-1.5 text-[11px] font-semibold bg-kemenkes-700 hover:bg-kemenkes-800 text-white rounded-lg transition-colors flex items-center gap-1 shrink-0"
                    >
                      <Crosshair className="w-3.5 h-3.5" />
                      <span>Zoom</span>
                    </button>
                  )}
                </div>

                {activePkmItem && (
                  <div className="text-[11px] text-slate-600 leading-relaxed">
                    {activePkmItem.address}
                  </div>
                )}

                {/* Ringkasan Kasus: Dengue, Chikungunya & Malaria */}
                <div className="space-y-1.5">
                  <div className="text-[11px] font-bold text-kemenkes-900">
                    Ringkasan Penyakit
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="p-2.5 rounded-xl bg-white border border-emerald-200 text-center">
                      <div className="text-[10px] font-bold text-emerald-800">
                        Dengue
                      </div>
                      <div className="mt-0.5 font-mono tabular-nums text-lg font-bold text-emerald-950">
                        {formatNumberId(diseaseSummary.dengue)}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-white border border-sky-200 text-center">
                      <div className="text-[10px] font-bold text-sky-800">
                        Chikungunya
                      </div>
                      <div className="mt-0.5 font-mono tabular-nums text-lg font-bold text-sky-950">
                        {formatNumberId(diseaseSummary.chikungunya)}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-white border border-violet-200 text-center">
                      <div className="text-[10px] font-bold text-violet-800">
                        Malaria
                      </div>
                      <div className="mt-0.5 font-mono tabular-nums text-lg font-bold text-violet-950">
                        {formatNumberId(diseaseSummary.malaria)}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Ringkasan Terpisah: Jumlah Puskesmas vs Jumlah Rumah Sakit */}
                <div className="space-y-1.5 pt-1 border-t border-kemenkes-200">
                  <div className="text-[11px] font-bold text-kemenkes-900">
                    Fasyankes Terpisah
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="p-2.5 rounded-lg bg-white border border-kemenkes-200">
                      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-kemenkes-800">
                        <Building2 className="w-3.5 h-3.5 text-kemenkes-700 shrink-0" />
                        <span>Jumlah Puskesmas</span>
                      </div>
                      <div className="mt-1 font-mono tabular-nums text-lg font-bold text-kemenkes-950">
                        {selectedPkmId ? 1 : facilityStats.totalPuskesmas} Unit
                      </div>
                      <div className="mt-0.5 text-[10px] text-slate-600 tabular-nums">
                        {selectedPkmId
                          ? `${facilityStats.puskesmasWilayahCases} Kasus wilayah`
                          : `${facilityStats.affectedPuskesmas} Ada kasus · ${facilityStats.puskesmasWilayahCases} Kasus`}
                      </div>
                    </div>

                    <div className="p-2.5 rounded-lg bg-white border border-sky-200">
                      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-sky-800">
                        <Activity className="w-3.5 h-3.5 text-sky-700 shrink-0" />
                        <span>Jumlah Rumah Sakit</span>
                      </div>
                      <div className="mt-1 font-mono tabular-nums text-lg font-bold text-sky-950">
                        {facilityStats.totalRs} Unit
                      </div>
                      <div className="mt-0.5 text-[10px] text-slate-600 tabular-nums">
                        {facilityStats.activeRs} Menangani · {facilityStats.rsCases} Kasus
                      </div>
                    </div>
                  </div>
                </div>

                {/* Klasifikasi Klinis Dengue & Status Akhir */}
                <div className="pt-2 border-t border-kemenkes-200 space-y-2">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-bold text-kemenkes-900">
                      Klasifikasi Dengue
                    </span>
                    {activePkmItem && (
                      <span
                        className={`font-bold ${
                          activePkmItem.alertLevel === 'Prioritas Tinggi'
                            ? 'text-red-700'
                            : activePkmItem.alertLevel === 'Waspada'
                              ? 'text-amber-700'
                              : 'text-emerald-700'
                        }`}
                      >
                        {activePkmItem.alertLevel}
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[
                      {
                        label: 'DBD',
                        count: diseaseSummary.dbd,
                        cardCls: 'bg-white border-emerald-200 text-emerald-950',
                        badgeCls: 'text-emerald-700',
                      },
                      {
                        label: 'SSD',
                        count: diseaseSummary.ssd,
                        cardCls: 'bg-white border-red-200 text-red-950',
                        badgeCls: 'text-red-700',
                      },
                      {
                        label: 'DD',
                        count: diseaseSummary.dd,
                        cardCls: 'bg-white border-sky-200 text-sky-950',
                        badgeCls: 'text-sky-700',
                      },
                      {
                        label: 'Suspek',
                        count: diseaseSummary.suspek,
                        cardCls: 'bg-white border-amber-200 text-amber-950',
                        badgeCls: 'text-amber-700',
                      },
                    ].map((cls) => (
                      <div
                        key={cls.label}
                        className={`px-2 py-1.5 rounded-xl border text-center shadow-2xs ${cls.cardCls}`}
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

                  <div className="grid grid-cols-3 gap-1.5 pt-1">
                    <div className="px-2 py-1.5 rounded-xl bg-white border border-amber-200 text-center">
                      <div className="text-[10px] font-bold text-amber-800">
                        Dirawat
                      </div>
                      <div className="mt-0.5 font-mono tabular-nums text-sm font-bold text-slate-950">
                        {diseaseSummary.dirawat}
                      </div>
                    </div>
                    <div className="px-2 py-1.5 rounded-xl bg-white border border-emerald-200 text-center">
                      <div className="text-[10px] font-bold text-emerald-800">
                        Sembuh
                      </div>
                      <div className="mt-0.5 font-mono tabular-nums text-sm font-bold text-slate-950">
                        {diseaseSummary.sembuh}
                      </div>
                    </div>
                    <div className="px-2 py-1.5 rounded-xl bg-white border border-red-200 text-center">
                      <div className="text-[10px] font-bold text-red-700">
                        Meninggal
                      </div>
                      <div className="mt-0.5 font-mono tabular-nums text-sm font-bold text-red-700">
                        {diseaseSummary.meninggal}
                      </div>
                    </div>
                  </div>

                  <div className="p-2.5 rounded-xl bg-white border border-kemenkes-200/80 space-y-1 text-[11px]">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-600">PE Selesai &amp; ABJ</span>
                      <span className="font-mono tabular-nums font-semibold text-kemenkes-950">
                        {programStats.peDone} dari {programStats.total} (
                        {programStats.avgAbj > 0
                          ? `${formatDecimalId(programStats.avgAbj, 1)}%`
                          : '-'}
                        )
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-600">Terverifikasi</span>
                      <span className="font-mono tabular-nums font-bold text-emerald-700">
                        {diseaseSummary.verified} Kasus
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-600">Menunggu Verifikasi</span>
                      <span className="font-mono tabular-nums font-bold text-amber-700">
                        {diseaseSummary.pending} Kasus
                      </span>
                    </div>
                    {diseaseSummary.revision > 0 && (
                      <div className="flex items-center justify-between">
                        <span className="text-slate-600">Perlu Revisi</span>
                        <span className="font-mono tabular-nums font-bold text-red-700">
                          {diseaseSummary.revision} Kasus
                        </span>
                      </div>
                    )}
                    {activePkmItem && (
                      <div className="flex items-center justify-between">
                        <span className="text-slate-600">Koordinat</span>
                        <span className="font-mono tabular-nums text-slate-700">
                          {activePkmItem.lat.toFixed(3)}°, {activePkmItem.lon.toFixed(3)}°
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Daftar Cepat & Cari Puskesmas (Klik untuk filter / Klik ulang untuk unklik) */}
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
                <div className="max-h-56 overflow-y-auto space-y-1 pr-1">
                  {quickPuskesmasList.map((pkm) => {
                    const isActive = pkm.id === selectedPkmId;
                    return (
                      <button
                        key={pkm.id}
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => handleToggleSelectPkm(pkm.id)}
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
                  Pie: Klasifikasi Kasus
                </h3>
              </div>

              {pieSlices.length > 0 ? (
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
              ) : (
                <div className="mt-4 p-8 rounded-xl border border-dashed border-kemenkes-200 bg-kemenkes-50/40 text-center text-xs text-slate-600">
                  Belum ada data kasus tercatat.
                </div>
              )}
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
