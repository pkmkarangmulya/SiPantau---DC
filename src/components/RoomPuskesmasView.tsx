import { useMemo, useState } from 'react';
import { ArrowRight, Building2, DoorOpen, Hospital, Search } from 'lucide-react';
import { DbdCase, DinkesPageSettings, Kecamatan, Puskesmas } from '../types/dbd';
import { DEFAULT_DINKES_PAGE_SETTINGS } from '../utils/themeRegistry';

const GARUT_KAB_ID = 'kab-3205';

interface RoomPuskesmasViewProps {
  puskesmasList: Puskesmas[];
  kecamatanList: Kecamatan[];
  cases: DbdCase[];
  dinkesSettings?: DinkesPageSettings;
  onEnterPuskesmas: (puskesmas: Puskesmas) => void;
}

export function RoomPuskesmasView({
  puskesmasList,
  kecamatanList,
  cases,
  dinkesSettings = DEFAULT_DINKES_PAGE_SETTINGS,
  onEnterPuskesmas,
}: RoomPuskesmasViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedKecId, setSelectedKecId] = useState<string>('ALL');
  const [facilityFilter, setFacilityFilter] = useState<'all' | 'puskesmas' | 'rs_klinik'>('all');

  const kecamatanMap = useMemo(
    () => new Map(kecamatanList.map((k) => [k.id, k.name])),
    [kecamatanList]
  );

  const garutKecamatanOptions = useMemo(
    () =>
      kecamatanList
        .filter((k) => k.kabupatenKotaId === GARUT_KAB_ID)
        .sort((a, b) => a.name.localeCompare(b.name, 'id')),
    [kecamatanList]
  );

  const caseCountByFacility = useMemo(() => {
    const map = new Map<string, number>();
    puskesmasList.forEach((fac) => {
      const facClean = fac.name.trim().toLowerCase();
      if (fac.facilityType === 'rs_klinik') {
        const count = cases.filter(
          (c) =>
            c.puskesmasId === fac.id ||
            (c.faskesPerawat || '').trim().toLowerCase() === facClean
        ).length;
        map.set(fac.id, count);
      } else {
        const count = cases.filter((c) => c.puskesmasId === fac.id).length;
        map.set(fac.id, count);
      }
    });
    return map;
  }, [cases, puskesmasList]);

  const pkmCount = useMemo(
    () => puskesmasList.filter((p) => p.facilityType !== 'rs_klinik').length,
    [puskesmasList]
  );
  const rsCount = useMemo(
    () => puskesmasList.filter((p) => p.facilityType === 'rs_klinik').length,
    [puskesmasList]
  );

  const filteredFacilities = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return puskesmasList
      .filter((p) => {
        const isRs = p.facilityType === 'rs_klinik';
        if (facilityFilter === 'puskesmas' && isRs) return false;
        if (facilityFilter === 'rs_klinik' && !isRs) return false;
        if (selectedKecId !== 'ALL' && p.kecamatanId !== selectedKecId) {
          return false;
        }
        if (!q) return true;
        const kecName = (kecamatanMap.get(p.kecamatanId) || '').toLowerCase();
        const code = (p.kodeKemenkes || p.code).toLowerCase();
        return (
          p.name.toLowerCase().includes(q) ||
          code.includes(q) ||
          kecName.includes(q)
        );
      })
      .sort((a, b) => a.name.localeCompare(b.name, 'id'));
  }, [puskesmasList, facilityFilter, selectedKecId, searchQuery, kecamatanMap]);

  return (
    <div className="space-y-6">
      {/* Banner Header */}
      <div className="rounded-2xl bg-gradient-to-r from-kemenkes-900 via-kemenkes-800 to-kemenkes-700 p-6 lg:p-7 text-white border border-kemenkes-600/30 shadow-md relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-14 -top-14 w-56 h-56 rounded-full bg-kemenkes-400/20 blur-3xl"
        />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl lg:text-3xl font-bold text-white tracking-tight text-balance">
              {dinkesSettings.roomTitle}
            </h1>
            {dinkesSettings.roomSubtitle.trim() && (
              <p className="mt-1.5 text-sm text-kemenkes-100/95 max-w-3xl">
                {dinkesSettings.roomSubtitle}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2 text-xs font-semibold text-white bg-white/15 border border-white/30 rounded-xl px-4 py-2.5 whitespace-nowrap shrink-0">
            <DoorOpen className="w-4 h-4 text-kemenkes-200" />
            <span className="font-mono tabular-nums">
              {puskesmasList.length} {dinkesSettings.roomBadgeSuffix}
            </span>
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="glass-panel rounded-2xl p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={dinkesSettings.roomSearchPlaceholder}
                className="w-full pl-10 pr-3.5 py-2 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
              />
            </div>

            <select
              aria-label="Filter kecamatan Kabupaten Garut"
              value={selectedKecId}
              onChange={(e) => setSelectedKecId(e.target.value)}
              className="px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
            >
              <option value="ALL">
                Semua Kecamatan ({garutKecamatanOptions.length})
              </option>
              {garutKecamatanOptions.map((kec) => (
                <option key={kec.id} value={kec.id}>
                  Kec. {kec.name}
                </option>
              ))}
            </select>
          </div>

          <div className="text-xs text-slate-600 tabular-nums shrink-0">
            Menampilkan{' '}
            <strong className="text-kemenkes-950 font-mono">
              {filteredFacilities.length}
            </strong>{' '}
            dari {puskesmasList.length} Fasilitas Kesehatan
          </div>
        </div>

        <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-kemenkes-100/70 rounded-xl border border-kemenkes-200">
          <button
            type="button"
            onClick={() => setFacilityFilter('all')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              facilityFilter === 'all'
                ? 'bg-white text-kemenkes-950 shadow-xs'
                : 'text-slate-600 hover:text-kemenkes-900'
            }`}
          >
            Semua Faskes ({puskesmasList.length})
          </button>
          <button
            type="button"
            onClick={() => setFacilityFilter('puskesmas')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              facilityFilter === 'puskesmas'
                ? 'bg-white text-kemenkes-950 shadow-xs'
                : 'text-slate-600 hover:text-kemenkes-900'
            }`}
          >
            Puskesmas ({pkmCount})
          </button>
          <button
            type="button"
            onClick={() => setFacilityFilter('rs_klinik')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              facilityFilter === 'rs_klinik'
                ? 'bg-white text-kemenkes-950 shadow-xs'
                : 'text-slate-600 hover:text-kemenkes-900'
            }`}
          >
            Rumah Sakit ({rsCount})
          </button>
        </div>
      </div>

      {/* Interactive Facility Card Grid */}
      {filteredFacilities.length === 0 ? (
        <div className="glass-panel rounded-2xl p-10 text-center">
          <p className="text-sm font-semibold text-kemenkes-950">
            Nama Puskesmas / Rumah Sakit tidak ditemukan
          </p>
          <p className="mt-1 text-xs text-slate-600">
            Ubah kata kunci pencarian atau pilih filter kecamatan lain.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
          {filteredFacilities.map((pkm) => {
            const isRs = pkm.facilityType === 'rs_klinik';
            const kecName = kecamatanMap.get(pkm.kecamatanId) || '-';
            const code = pkm.kodeKemenkes || pkm.code;
            const totalCases = caseCountByFacility.get(pkm.id) ?? 0;

            return (
              <button
                key={pkm.id}
                type="button"
                onClick={() => onEnterPuskesmas(pkm)}
                className="group glass-panel rounded-2xl p-4 text-left hover:border-kemenkes-600 hover:bg-white/95 transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-kemenkes-600 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-kemenkes-50 group-hover:bg-kemenkes-700 border border-kemenkes-200 group-hover:border-kemenkes-700 flex items-center justify-center text-kemenkes-700 group-hover:text-white transition-colors shrink-0">
                    {isRs ? (
                      <Building2 className="w-4 h-4" />
                    ) : (
                      <Hospital className="w-4 h-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="font-display text-sm font-bold text-kemenkes-950 group-hover:text-kemenkes-800 truncate">
                      {pkm.name}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-600 font-mono tabular-nums truncate">
                      {isRs ? 'Rumah Sakit · ' : ''}
                      {code} · Kec. {kecName} · {totalCases} kasus
                    </div>
                  </div>
                </div>

                <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-kemenkes-700 group-hover:translate-x-0.5 transition-all shrink-0" />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
