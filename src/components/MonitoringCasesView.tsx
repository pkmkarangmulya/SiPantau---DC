import { useMemo, useState } from 'react';
import {
  Activity,
  Bell,
  Building2,
  CheckCircle2,
  Clock,
  Eye,
  Home,
  Search,
  Stethoscope,
  Thermometer,
  X,
} from 'lucide-react';
import {
  CaseCategory,
  DailyMonitoringEntry,
  DbdCase,
  DiagnosisType,
  DinkesPageSettings,
  OutcomeStatus,
  Puskesmas,
  PuskesmasPageSettings,
  RsPageSettings,
  UserAccount,
} from '../types/dbd';
import { formatDateId, formatNumberId } from '../utils/epidemiology';
import {
  DEFAULT_DINKES_PAGE_SETTINGS,
  DEFAULT_PUSKESMAS_PAGE_SETTINGS,
  DEFAULT_RS_PAGE_SETTINGS,
} from '../utils/themeRegistry';

interface MonitoringCasesViewProps {
  currentUser: UserAccount;
  monitoringCases: DbdCase[];
  puskesmasList: Puskesmas[];
  dinkesSettings?: DinkesPageSettings;
  puskesmasSettings?: PuskesmasPageSettings;
  rsSettings?: RsPageSettings;
  onSelectCase: (dbdCase: DbdCase) => void;
  onAddMonitoringEntry: (
    caseId: string,
    entry: Omit<DailyMonitoringEntry, 'id' | 'hariKe' | 'petugasNama' | 'createdAt'>,
    extraPayload?: {
      newDiagnosis?: DiagnosisType;
      referralType?: 'none' | 'Puskesmas DTP' | 'Rumah Sakit';
      targetFacilityName?: string;
      targetFacilityId?: string;
    }
  ) => { ok: boolean; error?: string };
  onUpdateMonitoringOutcome: (
    caseId: string,
    payload: {
      statusAkhir: OutcomeStatus;
      tanggalAkhirPemantauan?: string;
    }
  ) => { ok: boolean; error?: string };
  onBackToDinkes?: () => void;
}

function getCategorySummary(c: DbdCase): string {
  const cats =
    c.caseCategories && c.caseCategories.length > 0
      ? c.caseCategories
      : (['Dengue'] as CaseCategory[]);
  return cats.join(', ');
}

function getDiagnosisSummary(c: DbdCase): string {
  const parts: string[] = [];
  if (c.categoryDiagnoses?.dengue) parts.push(`Dengue: ${c.categoryDiagnoses.dengue}`);
  if (c.categoryDiagnoses?.chikungunya) parts.push(c.categoryDiagnoses.chikungunya);
  if (c.categoryDiagnoses?.malaria) parts.push(c.categoryDiagnoses.malaria);
  if (parts.length > 0) return parts.join(' · ');
  return c.diagnosis;
}

export function MonitoringCasesView({
  currentUser,
  monitoringCases,
  puskesmasList,
  dinkesSettings = DEFAULT_DINKES_PAGE_SETTINGS,
  puskesmasSettings = DEFAULT_PUSKESMAS_PAGE_SETTINGS,
  rsSettings = DEFAULT_RS_PAGE_SETTINGS,
  onSelectCase,
  onAddMonitoringEntry,
  onUpdateMonitoringOutcome,
  onBackToDinkes,
}: MonitoringCasesViewProps) {
  const isDinkes = currentUser.role === 'dinkes';
  const isRs = currentUser.role === 'rumah_sakit';
  const unitCfg = isRs ? rsSettings : puskesmasSettings;
  const cfg = isDinkes ? dinkesSettings : unitCfg;
  const today = new Date().toISOString().slice(0, 10);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'aktif' | 'selesai'>('all');
  const [careFilter, setCareFilter] = useState<'all' | 'Rawat Jalan' | 'Rawat Inap'>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | CaseCategory>('all');
  const [showNotifModal, setShowNotifModal] = useState(false);

  // Daily Monitoring Drawer/Modal State
  const [activeMonitoringCaseId, setActiveMonitoringCaseId] = useState<string | null>(null);
  const [tanggalPantau, setTanggalPantau] = useState(today);
  const [suhuTubuh, setSuhuTubuh] = useState('37.0');
  const [trombositPantau, setTrombositPantau] = useState('');
  const [kondisiKlinis, setKondisiKlinis] = useState<
    'Membaik' | 'Stabil' | 'Perlu Perhatian' | 'Kritis'
  >('Stabil');
  const [catatanPantau, setCatatanPantau] = useState('');
  const [newDiagnosis, setNewDiagnosis] = useState<DiagnosisType>('DBD');
  const [referralType, setReferralType] = useState<'none' | 'Puskesmas DTP' | 'Rumah Sakit'>('none');
  const [selectedTargetFacility, setSelectedTargetFacility] = useState('');
  const [outcomeInput, setOutcomeInput] = useState<OutcomeStatus>('Dirawat');
  const [tanggalAkhirInput, setTanggalAkhirInput] = useState(today);
  const [modalError, setModalError] = useState<string | null>(null);

  const pkmMap = useMemo(
    () => new Map(puskesmasList.map((p) => [p.id, p.name])),
    [puskesmasList]
  );

  const puskesmasDtpList = useMemo(() => {
    return puskesmasList.filter(
      (p) =>
        p.facilityType !== 'rs_klinik' &&
        (p.kategori?.toUpperCase().includes('DTP') ||
          p.name.toUpperCase().includes('DTP'))
    );
  }, [puskesmasList]);

  const rumahSakitList = useMemo(() => {
    return puskesmasList.filter((p) => {
      if (p.facilityType === 'rs_klinik') return true;
      if (p.facilityType === 'puskesmas') return false;
      const name = p.name.trim();
      const kat = p.kategori?.trim() || '';
      return (
        /\b(rs|rsu|rsud|rsia|rsup|rumah sakit|klinik)\b/i.test(name) ||
        /\b(rs|rsu|rsud|rsia|rsup|rumah sakit|klinik)\b/i.test(kat)
      );
    });
  }, [puskesmasList]);

  const activeMonitoringCase = useMemo(
    () => monitoringCases.find((c) => c.id === activeMonitoringCaseId) ?? null,
    [monitoringCases, activeMonitoringCaseId]
  );

  const pendingAttentionCases = useMemo(() => {
    return monitoringCases.filter(
      (c) => c.statusAkhir === 'Dirawat' || c.monitoringStatus === 'Aktif Dipantau'
    );
  }, [monitoringCases]);

  const needTodayFollowUpCount = useMemo(() => {
    return pendingAttentionCases.filter((c) => {
      const logs = c.monitoringLogs || [];
      return !logs.some((log) => log.tanggalPantau === today);
    }).length;
  }, [pendingAttentionCases, today]);

  const stats = useMemo(() => {
    const aktif = monitoringCases.filter(
      (c) => c.statusAkhir === 'Dirawat'
    ).length;
    const rawatJalan = monitoringCases.filter(
      (c) => c.statusPerawatan === 'Rawat Jalan'
    ).length;
    const rawatInap = monitoringCases.filter(
      (c) => c.statusPerawatan !== 'Rawat Jalan'
    ).length;
    const selesai = monitoringCases.filter(
      (c) => c.statusAkhir === 'Sembuh' || c.statusAkhir === 'Meninggal'
    ).length;
    return { aktif, rawatJalan, rawatInap, selesai };
  }, [monitoringCases]);

  const filteredCases = useMemo(() => {
    const q = search.trim().toLowerCase();
    return monitoringCases.filter((c) => {
      const isAktif = c.statusAkhir === 'Dirawat';
      if (statusFilter === 'aktif' && !isAktif) return false;
      if (statusFilter === 'selesai' && isAktif) return false;

      const careType = c.statusPerawatan || 'Rawat Inap';
      if (careFilter !== 'all' && careType !== careFilter) return false;

      const cats =
        c.caseCategories && c.caseCategories.length > 0
          ? c.caseCategories
          : (['Dengue'] as CaseCategory[]);
      if (categoryFilter !== 'all' && !cats.includes(categoryFilter)) return false;

      if (q) {
        const pelaporName = (pkmMap.get(c.puskesmasId) ?? '').toLowerCase();
        const hay = `${c.namaPasien} ${c.nik} ${c.noRegister} ${c.faskesPerawat} ${pelaporName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [monitoringCases, search, statusFilter, careFilter, categoryFilter, pkmMap]);

  const openMonitorModal = (c: DbdCase) => {
    setActiveMonitoringCaseId(c.id);
    setTanggalPantau(today);
    setSuhuTubuh('37.0');
    setTrombositPantau(c.lab?.trombosit ? String(c.lab.trombosit) : '');
    setKondisiKlinis('Stabil');
    setCatatanPantau('');
    setNewDiagnosis(c.diagnosis || 'DBD');
    setReferralType('none');
    setSelectedTargetFacility('');
    setOutcomeInput(c.statusAkhir);
    setTanggalAkhirInput(c.tanggalAkhirPemantauan || today);
    setModalError(null);
  };

  const handleSaveDailyLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeMonitoringCase) return;
    setModalError(null);
    const parsedTemp = Number(suhuTubuh);
    if (!Number.isFinite(parsedTemp) || parsedTemp < 30 || parsedTemp > 45) {
      setModalError('Suhu tubuh harus berada antara 30°C hingga 45°C.');
      return;
    }
    const parsedTrombo = trombositPantau.trim()
      ? Number(trombositPantau)
      : undefined;

    let targetFacName = '';
    let targetFacId = '';
    if (referralType !== 'none') {
      if (!selectedTargetFacility) {
        setModalError(`Pilih fasilitas tujuan rujukan ke ${referralType}.`);
        return;
      }
      const listToSearch = referralType === 'Puskesmas DTP' ? puskesmasDtpList : rumahSakitList;
      const foundFac = listToSearch.find((p) => p.name === selectedTargetFacility) || puskesmasList.find((p) => p.name === selectedTargetFacility);
      targetFacName = selectedTargetFacility;
      targetFacId = foundFac?.id || '';
    }

    const res = onAddMonitoringEntry(
      activeMonitoringCase.id,
      {
        tanggalPantau,
        suhuTubuh: parsedTemp,
        trombosit: parsedTrombo,
        kondisiKlinis,
        catatan: catatanPantau.trim() || undefined,
      },
      {
        newDiagnosis,
        referralType,
        targetFacilityName: targetFacName || undefined,
        targetFacilityId: targetFacId || undefined,
      }
    );
    if (!res.ok) {
      setModalError(res.error || 'Gagal menyimpan pemantauan harian.');
      return;
    }
    setCatatanPantau('');
    setReferralType('none');
    setSelectedTargetFacility('');
  };

  const handleSaveOutcome = () => {
    if (!activeMonitoringCase) return;
    setModalError(null);
    const res = onUpdateMonitoringOutcome(activeMonitoringCase.id, {
      statusAkhir: outcomeInput,
      tanggalAkhirPemantauan:
        outcomeInput === 'Dirawat' ? undefined : tanggalAkhirInput || today,
    });
    if (!res.ok) {
      setModalError(res.error || 'Gagal memperbarui status akhir.');
      return;
    }
    setActiveMonitoringCaseId(null);
  };

  return (
    <div className="space-y-6">
      {/* Banner Card Monitoring Kasus + Icon Lonceng Notifikasi */}
      <div className="glass-panel rounded-2xl p-5 lg:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <h1 className="font-display text-2xl font-bold text-kemenkes-950 tracking-tight">
              {cfg.navMonitoring || 'Monitoring Kasus'}
            </h1>

            <button
              type="button"
              onClick={() => setShowNotifModal(true)}
              aria-label="Notifikasi Kasus Monitoring"
              className="relative p-2.5 rounded-xl bg-white hover:bg-amber-50 border border-slate-300 hover:border-amber-400 text-slate-700 hover:text-amber-900 transition-all shadow-2xs flex items-center gap-1.5"
            >
              <Bell className="w-4 h-4 text-amber-700" />
              {pendingAttentionCases.length > 0 && (
                <span className="flex items-center justify-center min-w-[20px] h-5 px-1.5 text-[11px] font-bold text-white bg-red-600 rounded-full animate-pulse">
                  {pendingAttentionCases.length}
                </span>
              )}
            </button>

            {pendingAttentionCases.length > 0 && (
              <button
                type="button"
                onClick={() => setShowNotifModal(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs font-semibold hover:bg-amber-100 transition-colors"
              >
                <Clock className="w-3.5 h-3.5 text-amber-700" />
                <span>
                  {needTodayFollowUpCount > 0
                    ? `${needTodayFollowUpCount} Perlu Pantau Hari Ini`
                    : `${pendingAttentionCases.length} Kasus Aktif Dipantau`}
                </span>
              </button>
            )}
          </div>

          {onBackToDinkes && (
            <button
              type="button"
              onClick={onBackToDinkes}
              className="px-4 py-2 text-sm font-semibold bg-kemenkes-50 hover:bg-kemenkes-100 border border-kemenkes-200 text-kemenkes-900 rounded-xl transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 shadow-xs self-start sm:self-auto"
            >
              <Home className="w-4 h-4 text-kemenkes-700" />
              <span>{unitCfg.homeButtonLabel}</span>
            </button>
          )}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-panel rounded-2xl p-4 flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-slate-600">Aktif Dipantau</div>
            <div className="text-2xl font-bold font-mono tabular-nums text-amber-700 mt-1">
              {stats.aktif}
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-amber-50 text-amber-700">
            <Activity className="w-5 h-5" />
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-4 flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-slate-600">Rawat Jalan</div>
            <div className="text-2xl font-bold font-mono tabular-nums text-sky-700 mt-1">
              {stats.rawatJalan}
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-sky-50 text-sky-700">
            <Stethoscope className="w-5 h-5" />
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-4 flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-slate-600">Rawat Inap Faskes</div>
            <div className="text-2xl font-bold font-mono tabular-nums text-indigo-700 mt-1">
              {stats.rawatInap}
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-700">
            <Building2 className="w-5 h-5" />
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-4 flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-slate-600">Selesai Pemantauan</div>
            <div className="text-2xl font-bold font-mono tabular-nums text-emerald-700 mt-1">
              {stats.selesai}
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-700">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="glass-panel rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari pasien, NIK, no. register..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
          />
        </div>

        <select
          aria-label="Filter Status Pemantauan"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | 'aktif' | 'selesai')}
          className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
        >
          <option value="all">Semua Status Pemantauan</option>
          <option value="aktif">Aktif Dipantau</option>
          <option value="selesai">Selesai Pemantauan</option>
        </select>

        <select
          aria-label="Filter Jenis Perawatan"
          value={careFilter}
          onChange={(e) =>
            setCareFilter(e.target.value as 'all' | 'Rawat Jalan' | 'Rawat Inap')
          }
          className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
        >
          <option value="all">Semua Jenis Perawatan</option>
          <option value="Rawat Jalan">Rawat Jalan</option>
          <option value="Rawat Inap">Rawat Inap</option>
        </select>

        <select
          aria-label="Filter Kategori Kasus"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as 'all' | CaseCategory)}
          className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
        >
          <option value="all">Semua Kategori Kasus</option>
          <option value="Dengue">Dengue</option>
          <option value="Chikungunya">Chikungunya</option>
          <option value="Malaria">Malaria</option>
        </select>
      </div>

      {/* Monitoring Data Table */}
      <div className="glass-panel rounded-2xl overflow-hidden shadow-xs border border-kemenkes-900/10">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-kemenkes-900/15 bg-kemenkes-50 text-xs font-semibold text-kemenkes-950">
                <th className="py-3 px-3 w-12 text-center">No</th>
                <th className="py-3 px-3 whitespace-nowrap">No. Register</th>
                <th className="py-3 px-3">Pasien & NIK</th>
                <th className="py-3 px-3 whitespace-nowrap">Tgl Pencatatan</th>
                <th className="py-3 px-3">Kategori & Diagnosa</th>
                <th className="py-3 px-3">Perawatan & Faskes Tujuan</th>
                <th className="py-3 px-3">Pemantauan Harian</th>
                <th className="py-3 px-3 whitespace-nowrap">Status Akhir</th>
                <th className="py-3 px-3 text-center whitespace-nowrap">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-kemenkes-900/8 text-sm">
              {filteredCases.map((c, idx) => {
                const logs = c.monitoringLogs || [];
                const latestLog = logs[0];
                const careType = c.statusPerawatan || 'Rawat Inap';
                const hasTodayLog = logs.some((l) => l.tanggalPantau === today);
                const isAktif = c.statusAkhir === 'Dirawat';
                const pelaporName = pkmMap.get(c.puskesmasId) ?? c.reportedByName ?? '-';
                const targetFaskes =
                  careType === 'Rawat Jalan'
                    ? pelaporName
                    : c.faskesPerawat || pelaporName;

                return (
                  <tr
                    key={c.id}
                    className="hover:bg-teal-50/40 transition-colors"
                  >
                    <td className="py-3 px-3 text-center text-xs font-mono font-semibold text-slate-500 tabular-nums">
                      {idx + 1}
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap font-mono font-bold text-xs text-kemenkes-950 tabular-nums">
                      {c.noRegister}
                    </td>

                    <td className="py-3 px-3">
                      <div className="font-bold text-kemenkes-950 uppercase tracking-tight">
                        {c.namaPasien}
                      </div>
                      <div className="text-xs text-slate-600 font-mono tabular-nums mt-0.5">
                        {c.nikBelumDiketahui || c.nik === '0000000000000000'
                          ? 'NIK: Belum Diketahui'
                          : `NIK: ${c.nik}`}
                      </div>
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap text-xs font-mono tabular-nums text-slate-900">
                      <div>{formatDateId(c.tanggalLapor)}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        Onset: {formatDateId(c.tanggalSakit)}
                      </div>
                    </td>

                    <td className="py-3 px-3">
                      <div className="text-xs font-bold text-slate-900">
                        {getCategorySummary(c)}
                      </div>
                      <div className="text-xs text-slate-600 mt-0.5">
                        {getDiagnosisSummary(c)}
                      </div>
                    </td>

                    <td className="py-3 px-3">
                      <span
                        className={`inline-block text-[11px] font-semibold px-2 py-0.5 rounded-md border ${
                          careType === 'Rawat Jalan'
                            ? 'bg-sky-50 text-sky-800 border-sky-200'
                            : 'bg-indigo-50 text-indigo-800 border-indigo-200'
                        }`}
                      >
                        {careType}
                      </span>
                      <div className="text-xs font-medium text-slate-800 mt-1">
                        {targetFaskes}
                      </div>
                    </td>

                    <td className="py-3 px-3">
                      {latestLog ? (
                        <div>
                          <div className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                            <span>Hari ke-{latestLog.hariKe}</span>
                            <span aria-hidden="true">·</span>
                            <span>{latestLog.kondisiKlinis}</span>
                          </div>
                          <div className="text-[11px] font-mono text-slate-600 mt-0.5">
                            {formatDateId(latestLog.tanggalPantau)} · {latestLog.suhuTubuh}°C
                            {latestLog.trombosit
                              ? ` · Tr ${formatNumberId(latestLog.trombosit)}`
                              : ''}
                          </div>
                        </div>
                      ) : (
                        <span className="inline-block text-[11px] font-semibold px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200">
                          Belum Ada Log Pantau
                        </span>
                      )}
                      {isAktif && !hasTodayLog && (
                        <div className="text-[10px] font-semibold text-red-700 mt-0.5">
                          Perlu pantau hari ini
                        </div>
                      )}
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap">
                      <span
                        className={`inline-block text-xs font-semibold px-2.5 py-0.5 rounded-md border ${
                          c.statusAkhir === 'Meninggal'
                            ? 'bg-red-100 text-red-700 border-red-200'
                            : c.statusAkhir === 'Sembuh'
                              ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                              : 'bg-amber-100 text-amber-900 border-amber-200'
                        }`}
                      >
                        {c.statusAkhir}
                      </span>
                      {c.tanggalAkhirPemantauan && (
                        <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                          {formatDateId(c.tanggalAkhirPemantauan)}
                        </div>
                      )}
                    </td>

                    <td className="py-3 px-3 text-center whitespace-nowrap">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openMonitorModal(c)}
                          className="px-2.5 py-1.5 text-xs font-semibold bg-kemenkes-700 hover:bg-kemenkes-800 text-white rounded-lg transition-colors flex items-center gap-1 shadow-2xs"
                        >
                          <Thermometer className="w-3.5 h-3.5" />
                          <span>Pantau</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onSelectCase(c)}
                          title="Detail Kasus"
                          className="p-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {filteredCases.length === 0 && (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-sm font-medium text-slate-600">
                    Tidak ada data kasus dalam antrean monitoring.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Notification Modal triggered by Bell */}
      {showNotifModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-xs">
          <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-amber-50">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-amber-100 text-amber-800">
                  <Bell className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-amber-950">
                  Notifikasi Kasus Monitoring Harian ({pendingAttentionCases.length})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowNotifModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {pendingAttentionCases.length === 0 ? (
                <div className="py-10 text-center text-sm font-medium text-slate-600">
                  Seluruh kasus telah selesai pemantauan.
                </div>
              ) : (
                pendingAttentionCases.map((item) => {
                  const logs = item.monitoringLogs || [];
                  const doneToday = logs.some((l) => l.tanggalPantau === today);
                  const careType = item.statusPerawatan || 'Rawat Inap';
                  const facilityLabel =
                    careType === 'Rawat Jalan'
                      ? pkmMap.get(item.puskesmasId) ?? item.reportedByName
                      : item.faskesPerawat;

                  return (
                    <div
                      key={item.id}
                      className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-slate-900 uppercase">
                            {item.namaPasien}
                          </span>
                          <span className="text-xs font-mono text-slate-600">
                            {item.noRegister}
                          </span>
                        </div>
                        <div className="text-xs text-slate-700">
                          {getCategorySummary(item)} · {careType} · {facilityLabel}
                        </div>
                        <div className="text-[11px] font-semibold">
                          {doneToday ? (
                            <span className="text-emerald-700">
                              Sudah dipantau hari ini
                            </span>
                          ) : (
                            <span className="text-red-700">
                              Belum dipantau hari ini
                            </span>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setShowNotifModal(false);
                          openMonitorModal(item);
                        }}
                        className="px-3.5 py-2 text-xs font-semibold bg-kemenkes-700 hover:bg-kemenkes-800 text-white rounded-xl transition-colors shrink-0"
                      >
                        Pantau Sekarang
                      </button>
                    </div>
                  );
                })
              )}
            </div>

            <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex justify-end">
              <button
                type="button"
                onClick={() => setShowNotifModal(false)}
                className="px-4 py-2 text-xs font-semibold border border-slate-300 text-slate-700 hover:bg-slate-100 rounded-xl"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Daily Monitoring & Final Outcome Modal */}
      {activeMonitoringCase && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-xs">
          <div className="bg-white rounded-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200">
            <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div>
                <div className="text-xs font-mono font-semibold text-slate-600">
                  {activeMonitoringCase.noRegister} · {getCategorySummary(activeMonitoringCase)}
                </div>
                <h3 className="text-base font-bold text-slate-900 uppercase mt-0.5">
                  Pemantauan Harian · {activeMonitoringCase.namaPasien}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveMonitoringCaseId(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
              {modalError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
                  {modalError}
                </div>
              )}

              {/* Form Catatan Pemantauan Harian */}
              <form
                onSubmit={handleSaveDailyLog}
                className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-4"
              >
                <div className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                  Input Pemantauan Harian
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Tanggal Pantau
                    </label>
                    <input
                      type="date"
                      required
                      max={today}
                      value={tanggalPantau}
                      onChange={(e) => setTanggalPantau(e.target.value)}
                      className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Suhu Tubuh (°C)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      required
                      value={suhuTubuh}
                      onChange={(e) => setSuhuTubuh(e.target.value)}
                      className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Trombosit (/μL)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={trombositPantau}
                      onChange={(e) => setTrombositPantau(e.target.value)}
                      className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Kondisi Klinis
                    </label>
                    <select
                      value={kondisiKlinis}
                      onChange={(e) =>
                        setKondisiKlinis(
                          e.target.value as
                            | 'Membaik'
                            | 'Stabil'
                            | 'Perlu Perhatian'
                            | 'Kritis'
                        )
                      }
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                    >
                      <option value="Membaik">Membaik</option>
                      <option value="Stabil">Stabil</option>
                      <option value="Perlu Perhatian">Perlu Perhatian</option>
                      <option value="Kritis">Kritis</option>
                    </select>
                  </div>

                  <div className="sm:col-span-2 lg:col-span-4">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Catatan Klinis Harian
                    </label>
                    <input
                      type="text"
                      value={catatanPantau}
                      onChange={(e) => setCatatanPantau(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                    />
                  </div>
                </div>

                {/* Optional Diagnosis Update & Hierarchical Referral */}
                <div className="pt-3 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Ubah Diagnosa Klinis (Opsional)
                    </label>
                    <select
                      value={newDiagnosis}
                      onChange={(e) =>
                        setNewDiagnosis(e.target.value as DiagnosisType)
                      }
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600 font-semibold"
                    >
                      <option value="DD">DD (Demam Dengue)</option>
                      <option value="DBD">DBD (Demam Berdarah Dengue)</option>
                      <option value="SSD">SSD (Syok Dengue / DSS)</option>
                      <option value="Suspek">Suspek</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Rujuk Tingkat Lanjut (Hierarki Jenjang)
                    </label>
                    <select
                      value={referralType}
                      onChange={(e) => {
                        const val = e.target.value as 'none' | 'Puskesmas DTP' | 'Rumah Sakit';
                        setReferralType(val);
                        setSelectedTargetFacility('');
                      }}
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600 font-semibold text-indigo-900"
                    >
                      <option value="none">-- Tanpa Rujukan / Tetap di Faskes Asal --</option>
                      <option value="Puskesmas DTP">Rujuk ke Puskesmas DTP</option>
                      <option value="Rumah Sakit">Rujuk ke Rumah Sakit</option>
                    </select>
                  </div>

                  {referralType !== 'none' && (
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Pilih Tujuan {referralType}
                      </label>
                      <select
                        required
                        value={selectedTargetFacility}
                        onChange={(e) => setSelectedTargetFacility(e.target.value)}
                        className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600 font-bold text-slate-900"
                      >
                        <option value="">-- Pilih Nama {referralType} Tujuan --</option>
                        {referralType === 'Puskesmas DTP'
                          ? puskesmasDtpList.map((p) => (
                              <option key={p.id} value={p.name}>
                                {p.name} (DTP)
                              </option>
                            ))
                          : rumahSakitList.map((rs) => (
                              <option key={rs.id} value={rs.name}>
                                {rs.name}
                              </option>
                            ))}
                      </select>
                    </div>
                  )}
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-semibold bg-kemenkes-700 hover:bg-kemenkes-800 text-white rounded-xl transition-colors shadow-xs"
                  >
                    Simpan Pemantauan Harian & Perubahan Rujukan
                  </button>
                </div>
              </form>

              {/* Status Akhir Pemantauan */}
              <div className="p-4 rounded-xl bg-emerald-50/50 border border-emerald-200 space-y-3">
                <div className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                  Status Akhir Pemantauan
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Status Akhir Pasien
                    </label>
                    <select
                      value={outcomeInput}
                      onChange={(e) =>
                        setOutcomeInput(e.target.value as OutcomeStatus)
                      }
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
                    >
                      <option value="Dirawat">Dirawat (Aktif Dipantau)</option>
                      <option value="Sembuh">Sembuh</option>
                      <option value="Meninggal">Meninggal</option>
                    </select>
                  </div>

                  {outcomeInput !== 'Dirawat' && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Tanggal Akhir Pemantauan
                      </label>
                      <input
                        type="date"
                        max={today}
                        value={tanggalAkhirInput}
                        onChange={(e) => setTanggalAkhirInput(e.target.value)}
                        className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
                      />
                    </div>
                  )}

                  <div>
                    <button
                      type="button"
                      onClick={handleSaveOutcome}
                      className="w-full px-4 py-2 text-xs font-semibold bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl transition-colors"
                    >
                      Perbarui Status Akhir
                    </button>
                  </div>
                </div>
              </div>

              {/* Riwayat Pemantauan Harian */}
              <div className="space-y-2.5">
                <div className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                  Riwayat Pemantauan ({(activeMonitoringCase.monitoringLogs || []).length})
                </div>

                {(activeMonitoringCase.monitoringLogs || []).length === 0 ? (
                  <div className="p-4 rounded-xl border border-slate-200 text-xs text-slate-500 text-center">
                    Belum ada riwayat pemantauan harian tercatat.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {(activeMonitoringCase.monitoringLogs || []).map((log) => (
                      <div
                        key={log.id}
                        className="p-3 rounded-xl border border-slate-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                      >
                        <div>
                          <div className="font-bold text-slate-900">
                            Hari ke-{log.hariKe} · {formatDateId(log.tanggalPantau)} ·{' '}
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
                          {log.catatan && (
                            <div className="text-slate-600 mt-0.5">{log.catatan}</div>
                          )}
                        </div>
                        <div className="font-mono text-slate-700 sm:text-right shrink-0">
                          <div>
                            {log.suhuTubuh}°C
                            {log.trombosit
                              ? ` · Tr ${formatNumberId(log.trombosit)} /μL`
                              : ''}
                          </div>
                          <div className="text-[11px] font-sans text-slate-500">
                            {log.petugasNama}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex justify-end">
              <button
                type="button"
                onClick={() => setActiveMonitoringCaseId(null)}
                className="px-4 py-2 text-xs font-semibold border border-slate-300 text-slate-700 hover:bg-slate-100 rounded-xl"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
