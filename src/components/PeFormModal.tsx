import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ClipboardCheck,
  Home,
  Lock,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  AgeGroup,
  CaseCategory,
  CategoryDiagnoses,
  PeHouseInspection,
  PeSuspectContact,
  PeVectorData,
} from '../types/dbd';
import {
  calculateAbj,
  calculateAgeYears,
  formatDateId,
  getAgeGroup,
} from '../utils/epidemiology';

export interface PePatientHeaderSummary {
  noRegister: string;
  namaPasien: string;
  nik: string;
  nikBelumDiketahui?: boolean;
  tanggalLahir?: string;
  umur: number;
  kelompokUsia?: string;
  jenisKelamin: 'L' | 'P';
  alamat: string;
  rtRw: string;
  wilayahLabel: string;
  tanggalLapor: string;
  tanggalSakit: string;
  tanggalMasukFaskes: string;
  caseCategories: CaseCategory[];
  categoryDiagnoses: CategoryDiagnoses;
  statusPerawatan: 'Rawat Jalan' | 'Rawat Inap';
  faskesPerawat: string;
  puskesmasPelapor: string;
}

export interface PeModalSavePayload {
  statusPe: 'Sudah PE';
  tanggalPe: string;
  rumahDiperiksa: number;
  rumahPositifJentik: number;
  abj: number;
  kepalaKeluarga: string;
  noKk: string;
  noKkBelumDiketahui: boolean;
  petugasPe: string;
  jumlahPenderitaDemam: number;
  jumlahSuspekTambahan: number;
  kontainerDiperiksa: number;
  kontainerPositif: number;
  hi: number;
  ci: number;
  bi: number;
  jenisTpaPositif: string[];
  daftarSuspek: PeSuspectContact[];
  daftarRumah: PeHouseInspection[];
  kesimpulanPe: string;
}

interface PeFormModalProps {
  open: boolean;
  readOnly?: boolean;
  patientSummary: PePatientHeaderSummary | null;
  initialPe: PeVectorData;
  defaultPetugasName: string;
  onClose: () => void;
  onSavePe: (payload: PeModalSavePayload) => void;
}

const TPA_TYPES = [
  'Bak Mandi / WC',
  'Tempayan / Gentong',
  'Drum / Toren Air',
  'Barang Bekas / Ban',
  'Vas / Pot Tanaman',
  'Penampungan Dispenser / Kulkas',
  'Talang Air / Lainnya',
];

const HUBUNGAN_OPTIONS = [
  'Keluarga Serumah',
  'Tetangga Sebelah Rumah',
  'Tetangga Radius 100m',
  'Rekan Sekolah / Kerja',
  'Lainnya',
];

function roundOneDecimal(value: number): number {
  return Math.round(value * 10) / 10;
}

export function PeFormModal({
  open,
  readOnly = false,
  patientSummary,
  initialPe,
  defaultPetugasName,
  onClose,
  onSavePe,
}: PeFormModalProps) {
  const today = new Date().toISOString().slice(0, 10);

  // Section A: Index House & Execution
  const [tanggalPe, setTanggalPe] = useState(today);
  const [kepalaKeluarga, setKepalaKeluarga] = useState('');
  const [noKk, setNoKk] = useState('');
  const [noKkBelumDiketahui, setNoKkBelumDiketahui] = useState(false);
  const [petugasPe, setPetugasPe] = useState('');

  // Section B: Fever / Suspect Contact Search
  const [daftarSuspek, setDaftarSuspek] = useState<PeSuspectContact[]>([]);
  const [suspekNama, setSuspekNama] = useState('');
  const [suspekNik, setSuspekNik] = useState('');
  const [suspekNikBelumDiketahui, setSuspekNikBelumDiketahui] = useState(false);
  const [suspekTanggalLahir, setSuspekTanggalLahir] = useState('');
  const [suspekJk, setSuspekJk] = useState<'L' | 'P'>('L');
  const [suspekHubungan, setSuspekHubungan] = useState(HUBUNGAN_OPTIONS[0]);
  const [suspekGejala, setSuspekGejala] = useState('Demam');
  const [suspekStatus, setSuspekStatus] =
    useState<PeSuspectContact['statusUji']>('Demam');

  // Section C: House-by-House Larva Inspection
  const [daftarRumah, setDaftarRumah] = useState<PeHouseInspection[]>([]);
  const [rumahNamaKk, setRumahNamaKk] = useState('');
  const [rumahNoKk, setRumahNoKk] = useState('');
  const [rumahNoKkBelumDiketahui, setRumahNoKkBelumDiketahui] = useState(false);
  const [rumahKontainerDiperiksa, setRumahKontainerDiperiksa] = useState('2');
  const [rumahKontainerPositif, setRumahKontainerPositif] = useState('0');
  const [rumahTpaPositif, setRumahTpaPositif] = useState<string[]>([]);
  const [rumahIsIndeksPending, setRumahIsIndeksPending] = useState(false);

  // Section D: Conclusion
  const [kesimpulanPe, setKesimpulanPe] = useState('');
  const [kesimpulanManual, setKesimpulanManual] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setTanggalPe(initialPe.tanggalPe || today);
    setKepalaKeluarga(
      (initialPe.kepalaKeluarga || patientSummary?.namaPasien || '').toUpperCase()
    );
    const isUnknownKk =
      Boolean(initialPe.noKkBelumDiketahui) ||
      initialPe.noKk === '0000000000000000';
    setNoKkBelumDiketahui(isUnknownKk);
    setNoKk(
      isUnknownKk || !initialPe.noKk ? '' : initialPe.noKk
    );
    setPetugasPe(initialPe.petugasPe || defaultPetugasName || '');

    // Lock existing saved suspect entries when loaded from saved PE
    setDaftarSuspek(
      (initialPe.daftarSuspek ?? []).map((item) => ({
        ...item,
        nama: item.nama.toUpperCase(),
        locked: item.locked !== false,
      }))
    );

    setDaftarRumah(
      (initialPe.daftarRumah ?? []).map((house) => ({
        ...house,
        namaKk: house.namaKk.toUpperCase(),
      }))
    );

    setKesimpulanPe(initialPe.kesimpulanPe ?? '');
    setKesimpulanManual(Boolean(initialPe.kesimpulanPe));

    // Reset inline adders
    setSuspekNama('');
    setSuspekNik('');
    setSuspekNikBelumDiketahui(false);
    setSuspekTanggalLahir('');
    setSuspekJk('L');
    setSuspekHubungan(HUBUNGAN_OPTIONS[0]);
    setSuspekGejala('Demam');
    setSuspekStatus('Demam');

    setRumahNamaKk('');
    setRumahNoKk('');
    setRumahNoKkBelumDiketahui(false);
    setRumahKontainerDiperiksa('2');
    setRumahKontainerPositif('0');
    setRumahTpaPositif([]);
    setRumahIsIndeksPending(false);
  }, [open, initialPe, patientSummary?.namaPasien, defaultPetugasName, today]);

  const suspekCalculatedAge = useMemo(
    () => calculateAgeYears(suspekTanggalLahir, today),
    [suspekTanggalLahir, today]
  );

  const suspekCalculatedAgeGroup: AgeGroup | null = useMemo(
    () => (suspekCalculatedAge !== null ? getAgeGroup(suspekCalculatedAge) : null),
    [suspekCalculatedAge]
  );

  // Suspect / Fever counters locked and auto-calculated from recorded entries
  const suspectCounts = useMemo(() => {
    if (daftarSuspek.length === 0 && readOnly && initialPe.statusPe === 'Sudah PE') {
      return {
        demamCount: initialPe.jumlahPenderitaDemam ?? 0,
        suspekCount: initialPe.jumlahSuspekTambahan ?? 0,
      };
    }
    const demamCount = daftarSuspek.filter((s) => s.statusUji === 'Demam').length;
    const suspekCount = daftarSuspek.filter(
      (s) => s.statusUji === 'Suspek' || s.statusUji === 'Positif NS1/IgM'
    ).length;
    return { demamCount, suspekCount };
  }, [daftarSuspek, readOnly, initialPe]);

  // Entomological metrics locked and auto-calculated directly from daftarRumah
  const metrics = useMemo(() => {
    const useLegacyReadOnly =
      daftarRumah.length === 0 && readOnly && initialPe.statusPe === 'Sudah PE';

    const rDiperiksa = useLegacyReadOnly
      ? Math.max(0, initialPe.rumahDiperiksa || 0)
      : daftarRumah.length;
    const rPositif = useLegacyReadOnly
      ? Math.max(0, initialPe.rumahPositifJentik || 0)
      : daftarRumah.filter((r) => r.statusJentik === 'Positif Jentik').length;
    const kDiperiksa = useLegacyReadOnly
      ? Math.max(0, initialPe.kontainerDiperiksa || 0)
      : daftarRumah.reduce((sum, r) => sum + r.kontainerDiperiksa, 0);
    const kPositif = useLegacyReadOnly
      ? Math.max(0, initialPe.kontainerPositif || 0)
      : daftarRumah.reduce((sum, r) => sum + r.kontainerPositif, 0);

    const aggregatedTpa = useLegacyReadOnly
      ? initialPe.jenisTpaPositif ?? []
      : Array.from(
          new Set(
            daftarRumah.flatMap((r) =>
              r.statusJentik === 'Positif Jentik' ? r.jenisTpaPositif : []
            )
          )
        );

    const abj = calculateAbj(rDiperiksa, rPositif);
    const hi =
      rDiperiksa > 0 ? roundOneDecimal((rPositif / rDiperiksa) * 100) : 0;
    const ci =
      kDiperiksa > 0 ? roundOneDecimal((kPositif / kDiperiksa) * 100) : 0;
    const bi =
      rDiperiksa > 0 ? roundOneDecimal((kPositif / rDiperiksa) * 100) : 0;

    return {
      rDiperiksa,
      rPositif,
      kDiperiksa,
      kPositif,
      aggregatedTpa,
      abj,
      hi,
      ci,
      bi,
    };
  }, [daftarRumah, readOnly, initialPe]);

  const peCriteria = useMemo(() => {
    const isJentikSignifikan =
      metrics.rDiperiksa > 0 && (metrics.abj < 95 || metrics.hi > 5);
    const isPositive =
      suspectCounts.suspekCount >= 1 ||
      suspectCounts.demamCount >= 3 ||
      (metrics.rPositif > 0 && isJentikSignifikan);

    const label = isPositive
      ? 'PE Positif (Potensial Penularan — Perlu Penanggulangan Fokus)'
      : 'PE Negatif (Tidak Ditemukan Penularan Setempat — Lanjutkan PSN 3M Plus)';

    return { isPositive, label };
  }, [
    suspectCounts.demamCount,
    suspectCounts.suspekCount,
    metrics.rDiperiksa,
    metrics.abj,
    metrics.hi,
    metrics.rPositif,
  ]);

  const displayedKesimpulan = kesimpulanManual ? kesimpulanPe : peCriteria.label;

  if (!open || !patientSummary) return null;

  const diagnosaSummary = (() => {
    const list: string[] = [];
    if (patientSummary.categoryDiagnoses.dengue) {
      list.push(`Dengue: ${patientSummary.categoryDiagnoses.dengue}`);
    }
    if (patientSummary.categoryDiagnoses.chikungunya) {
      list.push(patientSummary.categoryDiagnoses.chikungunya);
    }
    if (patientSummary.categoryDiagnoses.malaria) {
      list.push(patientSummary.categoryDiagnoses.malaria);
    }
    return list.length > 0 ? list.join(' · ') : '-';
  })();

  const handleAddSuspek = () => {
    if (readOnly) return;
    setError(null);
    const cleanName = suspekNama.trim().toUpperCase();
    if (!cleanName) {
      setError('Nama penderita/suspek sekitar wajib diisi.');
      return;
    }
    if (!suspekNikBelumDiketahui && !/^\d{16}$/.test(suspekNik.trim())) {
      setError(
        'NIK penderita/suspek harus terdiri dari 16 digit angka (atau centang NIK Belum Diketahui).'
      );
      return;
    }
    if (!suspekTanggalLahir || suspekTanggalLahir > today) {
      setError('Tanggal lahir penderita/suspek wajib diisi dengan benar.');
      return;
    }
    if (suspekCalculatedAge === null || !suspekCalculatedAgeGroup) {
      setError('Format tanggal lahir penderita/suspek tidak valid.');
      return;
    }

    const newRow: PeSuspectContact = {
      id: `spk-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      nama: cleanName,
      nik: suspekNikBelumDiketahui ? '0000000000000000' : suspekNik.trim(),
      nikBelumDiketahui: suspekNikBelumDiketahui,
      tanggalLahir: suspekTanggalLahir,
      umur: suspekCalculatedAge,
      kelompokUsia: suspekCalculatedAgeGroup,
      jenisKelamin: suspekJk,
      hubunganAlamat: suspekHubungan,
      gejala: suspekGejala.trim() || 'Demam',
      statusUji: suspekStatus,
      locked: false,
    };

    setDaftarSuspek((prev) => [...prev, newRow]);
    setSuspekNama('');
    setSuspekNik('');
    setSuspekNikBelumDiketahui(false);
    setSuspekTanggalLahir('');
    setSuspekJk('L');
    setSuspekHubungan(HUBUNGAN_OPTIONS[0]);
    setSuspekGejala('Demam');
    setSuspekStatus('Demam');
  };

  const handleRemoveSuspek = (id: string) => {
    if (readOnly) return;
    setDaftarSuspek((prev) =>
      prev.filter((item) => item.id !== id || item.locked)
    );
  };

  const toggleHouseTpa = (tpa: string) => {
    if (readOnly) return;
    setRumahTpaPositif((prev) =>
      prev.includes(tpa) ? prev.filter((item) => item !== tpa) : [...prev, tpa]
    );
  };

  const handleCopyIndexHouse = () => {
    if (readOnly) return;
    setError(null);
    setRumahNamaKk(
      (kepalaKeluarga.trim() || patientSummary.namaPasien).toUpperCase()
    );
    setRumahNoKkBelumDiketahui(noKkBelumDiketahui);
    setRumahNoKk(noKkBelumDiketahui ? '' : noKk);
    setRumahIsIndeksPending(true);
  };

  const handleAddRumah = () => {
    if (readOnly) return;
    setError(null);
    const cleanName = rumahNamaKk.trim().toUpperCase();
    if (!cleanName) {
      setError('Nama Kepala Keluarga (KK) rumah yang diperiksa wajib diisi.');
      return;
    }
    if (!rumahNoKkBelumDiketahui && !/^\d{16}$/.test(rumahNoKk.trim())) {
      setError(
        'No. KK rumah yang diperiksa harus 16 digit angka (atau centang No KK Belum Diketahui).'
      );
      return;
    }
    const kDiperiksa = Math.max(0, Number(rumahKontainerDiperiksa) || 0);
    const kPositif = Math.max(0, Number(rumahKontainerPositif) || 0);
    if (kDiperiksa <= 0) {
      setError('Jumlah kontainer/TPA yang diperiksa minimal 1.');
      return;
    }
    if (kPositif > kDiperiksa) {
      setError(
        'Jumlah kontainer positif jentik tidak boleh melebihi kontainer diperiksa.'
      );
      return;
    }
    if (kPositif > 0 && rumahTpaPositif.length === 0) {
      setError(
        'Pilih minimal satu jenis TPA/kontainer yang ditemukan positif jentik.'
      );
      return;
    }

    const newHouse: PeHouseInspection = {
      id: `rmh-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      namaKk: cleanName,
      noKk: rumahNoKkBelumDiketahui ? '0000000000000000' : rumahNoKk.trim(),
      noKkBelumDiketahui: rumahNoKkBelumDiketahui,
      kontainerDiperiksa: kDiperiksa,
      kontainerPositif: kPositif,
      jenisTpaPositif: kPositif > 0 ? rumahTpaPositif : [],
      statusJentik: kPositif > 0 ? 'Positif Jentik' : 'Negatif Jentik',
      isRumahIndeks: rumahIsIndeksPending,
    };

    setDaftarRumah((prev) => [...prev, newHouse]);
    setRumahNamaKk('');
    setRumahNoKk('');
    setRumahNoKkBelumDiketahui(false);
    setRumahKontainerDiperiksa('2');
    setRumahKontainerPositif('0');
    setRumahTpaPositif([]);
    setRumahIsIndeksPending(false);
  };

  const handleRemoveRumah = (id: string) => {
    if (readOnly) return;
    setDaftarRumah((prev) => prev.filter((item) => item.id !== id));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (readOnly) {
      onClose();
      return;
    }
    setError(null);

    if (!tanggalPe) {
      setError('Tanggal pelaksanaan PE wajib diisi.');
      return;
    }
    const cleanKkName = (kepalaKeluarga.trim() || patientSummary.namaPasien).toUpperCase();
    if (!noKkBelumDiketahui && !/^\d{16}$/.test(noKk.trim())) {
      setError(
        'No. KK Rumah Indeks harus terdiri dari 16 digit angka (atau centang No KK Belum Diketahui).'
      );
      return;
    }
    if (daftarRumah.length <= 0) {
      setError(
        'Minimal 1 data rumah pemeriksaan jentik wajib ditambahkan ke daftar.'
      );
      return;
    }

    const persistedSuspek = daftarSuspek.map((item) => ({
      ...item,
      nama: item.nama.toUpperCase(),
      locked: true,
    }));

    onSavePe({
      statusPe: 'Sudah PE',
      tanggalPe,
      rumahDiperiksa: metrics.rDiperiksa,
      rumahPositifJentik: metrics.rPositif,
      abj: metrics.abj,
      kepalaKeluarga: cleanKkName,
      noKk: noKkBelumDiketahui ? '0000000000000000' : noKk.trim(),
      noKkBelumDiketahui,
      petugasPe: petugasPe.trim() || defaultPetugasName || 'Petugas Surveilans',
      jumlahPenderitaDemam: suspectCounts.demamCount,
      jumlahSuspekTambahan: suspectCounts.suspekCount,
      kontainerDiperiksa: metrics.kDiperiksa,
      kontainerPositif: metrics.kPositif,
      hi: metrics.hi,
      ci: metrics.ci,
      bi: metrics.bi,
      jenisTpaPositif: metrics.aggregatedTpa,
      daftarSuspek: persistedSuspek,
      daftarRumah,
      kesimpulanPe: displayedKesimpulan.trim() || peCriteria.label,
    });
    onClose();
  };

  const pendingKontainerPositifCount = Number(rumahKontainerPositif) || 0;
  const hasIndexHouseAdded = daftarRumah.some((r) => r.isRumahIndeks);

  return (
    <div className="fixed inset-0 z-60 flex items-center justify-center p-3 sm:p-4 bg-slate-950/75 backdrop-blur-xs">
      <div className="bg-white rounded-2xl w-full max-w-5xl max-h-[93vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200">
        {/* Top Modal Header + Saved Patient Identity Header (Part 1 & Part 2) */}
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 bg-emerald-950 text-white space-y-3">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <ClipboardCheck className="w-5 h-5 text-emerald-300 shrink-0" />
              <h2 className="text-base sm:text-lg font-bold tracking-tight">
                {readOnly
                  ? 'Detail Formulir Penyelidikan Epidemiologi (PE) · Kemenkes RI'
                  : 'Formulir Penyelidikan Epidemiologi (PE) · Standar Kemenkes RI'}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup form PE"
              className="p-1.5 text-emerald-200 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="rounded-xl bg-white/10 border border-white/15 px-4 py-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-2 text-xs">
            <div>
              <span className="text-emerald-200 block text-[11px]">
                No. Register / Pasien
              </span>
              <span className="font-bold text-white block truncate">
                {patientSummary.noRegister} · {patientSummary.namaPasien}
              </span>
            </div>
            <div>
              <span className="text-emerald-200 block text-[11px]">
                NIK / Usia / JK
              </span>
              <span className="font-semibold text-white font-mono tabular-nums block truncate">
                {patientSummary.nikBelumDiketahui
                  ? 'NIK Belum Diketahui'
                  : patientSummary.nik}{' '}
                · {patientSummary.umur} Thn ({patientSummary.jenisKelamin})
              </span>
            </div>
            <div>
              <span className="text-emerald-200 block text-[11px]">
                Alamat & Wilayah
              </span>
              <span className="font-medium text-white block truncate">
                {patientSummary.alamat} (RT/RW {patientSummary.rtRw}),{' '}
                {patientSummary.wilayahLabel}
              </span>
            </div>
            <div>
              <span className="text-emerald-200 block text-[11px]">
                Kategori & Diagnosa Klinis
              </span>
              <span className="font-semibold text-white block truncate">
                {patientSummary.caseCategories.join(', ') || 'Dengue'} ·{' '}
                {diagnosaSummary}
              </span>
            </div>
            <div>
              <span className="text-emerald-200 block text-[11px]">
                Unit Pelapor
              </span>
              <span className="font-medium text-white block truncate">
                {patientSummary.puskesmasPelapor}
              </span>
            </div>
            <div>
              <span className="text-emerald-200 block text-[11px]">
                Tanggal Pencatatan
              </span>
              <span className="font-mono text-white block">
                {formatDateId(patientSummary.tanggalLapor)}
              </span>
            </div>
            <div>
              <span className="text-emerald-200 block text-[11px]">
                Onset / Masuk Faskes
              </span>
              <span className="font-mono text-white block">
                {formatDateId(patientSummary.tanggalSakit)} ·{' '}
                {formatDateId(patientSummary.tanggalMasukFaskes)}
              </span>
            </div>
            <div>
              <span className="text-emerald-200 block text-[11px]">
                Perawatan / Faskes
              </span>
              <span className="font-medium text-white block truncate">
                {patientSummary.statusPerawatan} · {patientSummary.faskesPerawat}
              </span>
            </div>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6"
        >
          {error && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700 flex items-center gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* A. Pelaksanaan PE & Identitas Rumah Indeks */}
          <section className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wide text-emerald-900 border-b border-emerald-100 pb-1.5">
              A. Identitas Rumah Indeks & Pelaksanaan PE
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1">
                  Tanggal Pelaksanaan PE
                </label>
                <input
                  type="date"
                  required
                  disabled={readOnly}
                  max={today}
                  value={tanggalPe}
                  onChange={(e) => setTanggalPe(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white disabled:bg-slate-100 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1">
                  Nama Kepala Keluarga (Rumah Indeks)
                </label>
                <input
                  type="text"
                  required
                  disabled={readOnly}
                  value={kepalaKeluarga}
                  onChange={(e) => setKepalaKeluarga(e.target.value.toUpperCase())}
                  className="w-full px-3 py-2 text-sm uppercase bg-white disabled:bg-slate-100 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label className="block text-xs font-semibold text-slate-800">
                    No. KK (Rumah Indeks)
                  </label>
                  <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-800 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      disabled={readOnly}
                      checked={noKkBelumDiketahui}
                      onChange={(e) => {
                        setNoKkBelumDiketahui(e.target.checked);
                        if (e.target.checked) setNoKk('');
                      }}
                      className="w-3.5 h-3.5 accent-emerald-700 rounded"
                    />
                    <span>No KK Belum Diketahui</span>
                  </label>
                </div>
                <input
                  type="text"
                  maxLength={16}
                  disabled={readOnly || noKkBelumDiketahui}
                  value={noKkBelumDiketahui ? 'BELUM DIKETAHUI' : noKk}
                  onChange={(e) => setNoKk(e.target.value.replace(/\D/g, ''))}
                  placeholder={noKkBelumDiketahui ? 'Belum Diketahui' : '16 digit No. KK'}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white disabled:bg-slate-100 disabled:text-slate-500 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1">
                  Petugas Pelaksana PE
                </label>
                <input
                  type="text"
                  disabled={readOnly}
                  value={petugasPe}
                  onChange={(e) => setPetugasPe(e.target.value.toUpperCase())}
                  className="w-full px-3 py-2 text-sm uppercase bg-white disabled:bg-slate-100 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
            </div>
          </section>

          {/* B. Pencarian Penderita Demam / Suspek (Radius 100 Meter) */}
          <section className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wide text-emerald-900 border-b border-emerald-100 pb-1.5">
              B. Pencarian Penderita Demam / Suspek (Radius 100 Meter)
            </h3>

            {/* Locked auto-computed totals based on recorded contacts */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1">
                  Jumlah Penderita Demam Tanpa Sebab Jelas
                </label>
                <div className="relative">
                  <input
                    type="text"
                    readOnly
                    aria-readonly="true"
                    value={suspectCounts.demamCount}
                    className="w-full px-3 py-2 pr-8 text-sm font-mono font-bold tabular-nums bg-slate-100 border border-slate-200 rounded-xl text-slate-800 cursor-not-allowed focus:outline-none"
                  />
                  <Lock className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1">
                  Jumlah Suspek / Kasus Tambahan
                </label>
                <div className="relative">
                  <input
                    type="text"
                    readOnly
                    aria-readonly="true"
                    value={suspectCounts.suspekCount}
                    className="w-full px-3 py-2 pr-8 text-sm font-mono font-bold tabular-nums bg-slate-100 border border-slate-200 rounded-xl text-slate-800 cursor-not-allowed focus:outline-none"
                  />
                  <Lock className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>
            </div>

            {!readOnly && (
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Nama Penderita Sekitar
                    </label>
                    <input
                      type="text"
                      value={suspekNama}
                      onChange={(e) => setSuspekNama(e.target.value.toUpperCase())}
                      className="w-full px-2.5 py-1.5 text-xs uppercase bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <label className="block text-[11px] font-semibold text-slate-700">
                        NIK
                      </label>
                      <label className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-800 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={suspekNikBelumDiketahui}
                          onChange={(e) => {
                            setSuspekNikBelumDiketahui(e.target.checked);
                            if (e.target.checked) setSuspekNik('');
                          }}
                          className="w-3 h-3 accent-emerald-700 rounded"
                        />
                        <span>NIK Belum Diketahui</span>
                      </label>
                    </div>
                    <input
                      type="text"
                      maxLength={16}
                      disabled={suspekNikBelumDiketahui}
                      value={suspekNikBelumDiketahui ? 'BELUM DIKETAHUI' : suspekNik}
                      onChange={(e) =>
                        setSuspekNik(e.target.value.replace(/\D/g, ''))
                      }
                      placeholder={
                        suspekNikBelumDiketahui ? 'Belum Diketahui' : '16 digit NIK'
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums bg-white disabled:bg-slate-100 disabled:text-slate-500 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Tanggal Lahir
                    </label>
                    <input
                      type="date"
                      max={today}
                      value={suspekTanggalLahir}
                      onChange={(e) => setSuspekTanggalLahir(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Umur
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          readOnly
                          value={
                            suspekCalculatedAge !== null
                              ? `${suspekCalculatedAge} Thn`
                              : '-'
                          }
                          className="w-full px-2 py-1.5 pr-6 text-xs font-mono tabular-nums bg-slate-100 border border-slate-200 rounded-lg text-slate-700 cursor-not-allowed focus:outline-none"
                        />
                        <Lock className="w-3 h-3 text-slate-400 absolute right-1.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Kelompok Usia
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          readOnly
                          value={suspekCalculatedAgeGroup || '-'}
                          className="w-full px-2 py-1.5 pr-6 text-xs font-semibold bg-slate-100 border border-slate-200 rounded-lg text-slate-700 cursor-not-allowed focus:outline-none truncate"
                        />
                        <Lock className="w-3 h-3 text-slate-400 absolute right-1.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      JK
                    </label>
                    <select
                      value={suspekJk}
                      onChange={(e) => setSuspekJk(e.target.value as 'L' | 'P')}
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                    >
                      <option value="L">Laki-laki (L)</option>
                      <option value="P">Perempuan (P)</option>
                    </select>
                  </div>

                  <div className="sm:col-span-3">
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Hubungan
                    </label>
                    <select
                      value={suspekHubungan}
                      onChange={(e) => setSuspekHubungan(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                    >
                      {HUBUNGAN_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-3">
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Gejala
                    </label>
                    <input
                      type="text"
                      value={suspekGejala}
                      onChange={(e) => setSuspekGejala(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Status
                    </label>
                    <select
                      value={suspekStatus}
                      onChange={(e) =>
                        setSuspekStatus(
                          e.target.value as PeSuspectContact['statusUji']
                        )
                      }
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                    >
                      <option value="Demam">Demam</option>
                      <option value="Suspek">Suspek</option>
                      <option value="Positif NS1/IgM">Positif NS1/IgM</option>
                      <option value="Negatif">Negatif</option>
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <button
                      type="button"
                      onClick={handleAddSuspek}
                      className="w-full px-3 py-1.5 text-xs font-bold bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg flex items-center justify-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Tambah Suspek</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Recorded Cases/Suspects Table — Locked Index Case + Locked Persisted Suspects */}
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-100 text-slate-700 font-semibold">
                  <tr>
                    <th className="px-3 py-2">Nama</th>
                    <th className="px-3 py-2">NIK</th>
                    <th className="px-3 py-2">Tgl Lahir / Umur / Kelompok Usia</th>
                    <th className="px-3 py-2">Hubungan</th>
                    <th className="px-3 py-2">Gejala</th>
                    <th className="px-3 py-2">Status</th>
                    {!readOnly && <th className="px-3 py-2 text-right">Kunci / Aksi</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {/* Locked Registered Index Patient Row */}
                  <tr className="bg-emerald-50/70">
                    <td className="px-3 py-2 font-bold text-emerald-950">
                      {patientSummary.namaPasien}
                      <span className="ml-1.5 text-[10px] font-mono text-emerald-700">
                        ({patientSummary.noRegister})
                      </span>
                    </td>
                    <td className="px-3 py-2 font-mono tabular-nums text-slate-800">
                      {patientSummary.nikBelumDiketahui
                        ? 'Belum Diketahui'
                        : patientSummary.nik}
                    </td>
                    <td className="px-3 py-2 font-mono tabular-nums text-slate-800">
                      {patientSummary.tanggalLahir
                        ? `${formatDateId(patientSummary.tanggalLahir)} · `
                        : ''}
                      {patientSummary.umur} Thn ({patientSummary.kelompokUsia || getAgeGroup(patientSummary.umur)}) ·{' '}
                      {patientSummary.jenisKelamin}
                    </td>
                    <td className="px-3 py-2 font-semibold text-emerald-900">
                      Kasus Indeks (Teregister)
                    </td>
                    <td className="px-3 py-2">
                      Onset {formatDateId(patientSummary.tanggalSakit)}
                    </td>
                    <td className="px-3 py-2 font-bold text-emerald-800">
                      Tercatat
                    </td>
                    {!readOnly && (
                      <td className="px-3 py-2 text-right">
                        <span
                          title="Terkunci sesuai data kasus teregister"
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-800"
                        >
                          <Lock className="w-3.5 h-3.5" />
                        </span>
                      </td>
                    )}
                  </tr>

                  {daftarSuspek.map((item) => (
                    <tr key={item.id} className="bg-white">
                      <td className="px-3 py-2 font-semibold text-slate-900 uppercase">
                        {item.nama}
                      </td>
                      <td className="px-3 py-2 font-mono tabular-nums text-slate-700">
                        {item.nikBelumDiketahui || item.nik === '0000000000000000'
                          ? 'Belum Diketahui'
                          : item.nik || '-'}
                      </td>
                      <td className="px-3 py-2 font-mono tabular-nums text-slate-700">
                        {item.tanggalLahir
                          ? `${formatDateId(item.tanggalLahir)} · `
                          : ''}
                        {item.umur} Thn ({item.kelompokUsia || getAgeGroup(item.umur)}) ·{' '}
                        {item.jenisKelamin}
                      </td>
                      <td className="px-3 py-2">{item.hubunganAlamat}</td>
                      <td className="px-3 py-2">{item.gejala}</td>
                      <td className="px-3 py-2 font-semibold">
                        {item.statusUji}
                      </td>
                      {!readOnly && (
                        <td className="px-3 py-2 text-right">
                          {item.locked ? (
                            <span
                              title="Terkunci sesuai data tercatat"
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500"
                            >
                              <Lock className="w-3.5 h-3.5" />
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleRemoveSuspek(item.id)}
                              className="p-1 text-red-600 hover:bg-red-50 rounded"
                              aria-label="Hapus baris"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* C. Pemeriksaan Jentik Aedes (Per Rumah dengan Nama KK & No KK) */}
          <section className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wide text-emerald-900 border-b border-emerald-100 pb-1.5">
              C. Pemeriksaan Jentik Aedes & Tempat Penampungan Air (TPA)
            </h3>

            {!readOnly && (
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-800">
                    Input Pemeriksaan Jentik Per Rumah
                  </span>
                  {!hasIndexHouseAdded && (
                    <button
                      type="button"
                      onClick={handleCopyIndexHouse}
                      className="px-2.5 py-1 text-[11px] font-semibold bg-white hover:bg-emerald-50 text-emerald-800 border border-emerald-300 rounded-lg inline-flex items-center gap-1.5 transition-colors"
                    >
                      <Home className="w-3 h-3" />
                      <span>Salin Identitas Rumah Indeks</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
                  <div className="lg:col-span-3">
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Nama Kepala Keluarga (KK)
                    </label>
                    <input
                      type="text"
                      value={rumahNamaKk}
                      onChange={(e) => {
                        setRumahNamaKk(e.target.value.toUpperCase());
                        setRumahIsIndeksPending(false);
                      }}
                      className="w-full px-2.5 py-1.5 text-xs uppercase bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                    />
                  </div>

                  <div className="lg:col-span-3">
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <label className="block text-[11px] font-semibold text-slate-700">
                        No. KK
                      </label>
                      <label className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-800 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={rumahNoKkBelumDiketahui}
                          onChange={(e) => {
                            setRumahNoKkBelumDiketahui(e.target.checked);
                            if (e.target.checked) setRumahNoKk('');
                          }}
                          className="w-3 h-3 accent-emerald-700 rounded"
                        />
                        <span>No KK Belum Diketahui</span>
                      </label>
                    </div>
                    <input
                      type="text"
                      maxLength={16}
                      disabled={rumahNoKkBelumDiketahui}
                      value={
                        rumahNoKkBelumDiketahui ? 'BELUM DIKETAHUI' : rumahNoKk
                      }
                      onChange={(e) =>
                        setRumahNoKk(e.target.value.replace(/\D/g, ''))
                      }
                      placeholder={
                        rumahNoKkBelumDiketahui
                          ? 'Belum Diketahui'
                          : '16 digit No. KK'
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums bg-white disabled:bg-slate-100 disabled:text-slate-500 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                    />
                  </div>

                  <div className="lg:col-span-2">
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Kontainer Diperiksa
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={rumahKontainerDiperiksa}
                      onChange={(e) =>
                        setRumahKontainerDiperiksa(e.target.value)
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-lg"
                    />
                  </div>

                  <div className="lg:col-span-2">
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Kontainer Positif
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={rumahKontainerPositif}
                      onChange={(e) => {
                        setRumahKontainerPositif(e.target.value);
                        if ((Number(e.target.value) || 0) === 0) {
                          setRumahTpaPositif([]);
                        }
                      }}
                      className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-lg"
                    />
                  </div>

                  <div className="lg:col-span-2">
                    <button
                      type="button"
                      onClick={handleAddRumah}
                      className="w-full px-3 py-1.5 text-xs font-bold bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg flex items-center justify-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Tambah Rumah</span>
                    </button>
                  </div>
                </div>

                {pendingKontainerPositifCount > 0 && (
                  <div className="pt-2 border-t border-slate-200 space-y-1.5">
                    <label className="block text-[11px] font-semibold text-slate-800">
                      Jenis TPA / Kontainer Positif Jentik (Rumah Ini)
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {TPA_TYPES.map((tpa) => {
                        const active = rumahTpaPositif.includes(tpa);
                        return (
                          <label
                            key={tpa}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer select-none ${
                              active
                                ? 'bg-emerald-700 border-emerald-700 text-white'
                                : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={active}
                              onChange={() => toggleHouseTpa(tpa)}
                              className="w-3 h-3 accent-white rounded"
                            />
                            <span>{tpa}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Table List of Inspected Houses */}
            {daftarRumah.length > 0 && (
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-100 text-slate-700 font-semibold">
                    <tr>
                      <th className="px-3 py-2 w-10">No</th>
                      <th className="px-3 py-2">Nama Kepala Keluarga (KK)</th>
                      <th className="px-3 py-2">No. KK</th>
                      <th className="px-3 py-2">Ringkasan Kontainer / TPA</th>
                      <th className="px-3 py-2">Status Keberadaan Jentik</th>
                      {!readOnly && <th className="px-3 py-2 text-right">Aksi</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {daftarRumah.map((house, idx) => (
                      <tr key={house.id} className="bg-white">
                        <td className="px-3 py-2 font-mono tabular-nums text-slate-500">
                          {idx + 1}
                        </td>
                        <td className="px-3 py-2 font-semibold text-slate-900 uppercase">
                          {house.namaKk}
                          {house.isRumahIndeks && (
                            <span className="ml-1.5 text-[10px] font-semibold text-emerald-700">
                              (Rumah Indeks)
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-2 font-mono tabular-nums text-slate-700">
                          {house.noKkBelumDiketahui ||
                          house.noKk === '0000000000000000'
                            ? 'Belum Diketahui'
                            : house.noKk}
                        </td>
                        <td className="px-3 py-2">
                          <span className="font-mono font-semibold text-slate-800">
                            {house.kontainerPositif} / {house.kontainerDiperiksa}{' '}
                            kontainer positif
                          </span>
                          {house.jenisTpaPositif.length > 0 && (
                            <span className="block text-[11px] text-slate-600 mt-0.5">
                              {house.jenisTpaPositif.join(', ')}
                            </span>
                          )}
                        </td>
                        <td
                          className={`px-3 py-2 font-bold ${
                            house.statusJentik === 'Positif Jentik'
                              ? 'text-red-700'
                              : 'text-emerald-700'
                          }`}
                        >
                          {house.statusJentik}
                        </td>
                        {!readOnly && (
                          <td className="px-3 py-2 text-right">
                            <button
                              type="button"
                              onClick={() => handleRemoveRumah(house.id)}
                              className="p-1 text-red-600 hover:bg-red-50 rounded"
                              aria-label="Hapus rumah"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Auto-Calculated & LOCKED House / Container Totals */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1">
                  Jumlah Rumah Diperiksa
                </label>
                <div className="relative">
                  <input
                    type="text"
                    readOnly
                    aria-readonly="true"
                    value={metrics.rDiperiksa}
                    className="w-full px-3 py-2 pr-8 text-sm font-mono font-bold tabular-nums bg-slate-100 border border-slate-200 rounded-xl text-slate-900 cursor-not-allowed focus:outline-none"
                  />
                  <Lock className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1">
                  Rumah Positif Jentik
                </label>
                <div className="relative">
                  <input
                    type="text"
                    readOnly
                    aria-readonly="true"
                    value={metrics.rPositif}
                    className="w-full px-3 py-2 pr-8 text-sm font-mono font-bold tabular-nums bg-slate-100 border border-slate-200 rounded-xl text-slate-900 cursor-not-allowed focus:outline-none"
                  />
                  <Lock className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1">
                  Kontainer / TPA Diperiksa
                </label>
                <div className="relative">
                  <input
                    type="text"
                    readOnly
                    aria-readonly="true"
                    value={metrics.kDiperiksa}
                    className="w-full px-3 py-2 pr-8 text-sm font-mono font-bold tabular-nums bg-slate-100 border border-slate-200 rounded-xl text-slate-900 cursor-not-allowed focus:outline-none"
                  />
                  <Lock className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1">
                  Kontainer / TPA Positif Jentik
                </label>
                <div className="relative">
                  <input
                    type="text"
                    readOnly
                    aria-readonly="true"
                    value={metrics.kPositif}
                    className="w-full px-3 py-2 pr-8 text-sm font-mono font-bold tabular-nums bg-slate-100 border border-slate-200 rounded-xl text-slate-900 cursor-not-allowed focus:outline-none"
                  />
                  <Lock className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>
            </div>

            {/* Indeks Entomologi Otomatis (Locked) */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1">
                  Angka Bebas Jentik (ABJ)
                </label>
                <div className="relative">
                  <input
                    type="text"
                    readOnly
                    value={`${metrics.abj}%`}
                    className={`w-full px-3 py-2 pr-8 text-sm font-mono font-bold tabular-nums border rounded-xl cursor-not-allowed focus:outline-none ${
                      metrics.rDiperiksa > 0 && metrics.abj < 95
                        ? 'bg-red-50 border-red-200 text-red-800'
                        : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    }`}
                  />
                  <Lock className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1">
                  House Index (HI)
                </label>
                <div className="relative">
                  <input
                    type="text"
                    readOnly
                    value={`${metrics.hi}%`}
                    className="w-full px-3 py-2 pr-8 text-sm font-mono font-semibold tabular-nums bg-slate-100 border border-slate-200 rounded-xl text-slate-800 cursor-not-allowed focus:outline-none"
                  />
                  <Lock className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1">
                  Container Index (CI)
                </label>
                <div className="relative">
                  <input
                    type="text"
                    readOnly
                    value={`${metrics.ci}%`}
                    className="w-full px-3 py-2 pr-8 text-sm font-mono font-semibold tabular-nums bg-slate-100 border border-slate-200 rounded-xl text-slate-800 cursor-not-allowed focus:outline-none"
                  />
                  <Lock className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1">
                  Breteau Index (BI)
                </label>
                <div className="relative">
                  <input
                    type="text"
                    readOnly
                    value={`${metrics.bi}`}
                    className="w-full px-3 py-2 pr-8 text-sm font-mono font-semibold tabular-nums bg-slate-100 border border-slate-200 rounded-xl text-slate-800 cursor-not-allowed focus:outline-none"
                  />
                  <Lock className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>
            </div>

            {metrics.aggregatedTpa.length > 0 && (
              <div>
                <span className="block text-xs font-semibold text-slate-800 mb-1.5">
                  Rekapitulasi Jenis TPA Positif Jentik
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {metrics.aggregatedTpa.map((tpa) => (
                    <span
                      key={tpa}
                      className="px-2.5 py-1 rounded-lg bg-emerald-100 border border-emerald-200 text-xs font-semibold text-emerald-900"
                    >
                      {tpa}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* D. Kesimpulan Hasil PE */}
          <section className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wide text-emerald-900 border-b border-emerald-100 pb-1.5">
              D. Kesimpulan Hasil Penyelidikan Epidemiologi
            </h3>

            <div
              className={`p-3 rounded-xl border text-xs font-bold ${
                peCriteria.isPositive
                  ? 'bg-amber-50 border-amber-300 text-amber-950'
                  : 'bg-emerald-50 border-emerald-300 text-emerald-950'
              }`}
            >
              Kriteria Kemenkes RI:{' '}
              {peCriteria.isPositive ? 'PE POSITIF' : 'PE NEGATIF'}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-800 mb-1">
                Kesimpulan / Hasil Penyelidikan Epidemiologi
              </label>
              <input
                type="text"
                disabled={readOnly}
                value={displayedKesimpulan}
                onChange={(e) => {
                  setKesimpulanManual(true);
                  setKesimpulanPe(e.target.value);
                }}
                className="w-full px-3 py-2 text-sm bg-white disabled:bg-slate-100 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
          </section>

          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-semibold border border-slate-300 text-slate-700 hover:bg-slate-100 rounded-xl transition-colors"
            >
              {readOnly ? 'Tutup' : 'Batal'}
            </button>
            {!readOnly && (
              <button
                type="submit"
                className="px-6 py-2 text-sm font-bold bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl transition-colors shadow-xs"
              >
                Simpan
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
