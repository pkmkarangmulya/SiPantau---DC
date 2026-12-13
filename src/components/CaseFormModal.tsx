import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Lock,
  Plus,
  X,
} from 'lucide-react';
import { CaseInputPayload } from '../store/useDbdStore';
import {
  DbdCase,
  DiagnosisType,
  KabupatenKota,
  Kecamatan,
  Kelurahan,
  LabTestStatus,
  OutcomeStatus,
  Puskesmas,
  TindakLanjutType,
  UserAccount,
} from '../types/dbd';
import {
  calculateAbj,
  calculateAgeYears,
  getAgeGroup,
} from '../utils/epidemiology';

interface CaseFormModalProps {
  open: boolean;
  onClose: () => void;
  currentUser: UserAccount;
  kabupatenKotaList: KabupatenKota[];
  kecamatanList: Kecamatan[];
  puskesmasList: Puskesmas[];
  kelurahanList: Kelurahan[];
  initialCase?: DbdCase | null;
  onSubmit: (payload: CaseInputPayload) => void;
  onAddPuskesmas?: (payload: {
    name: string;
    code?: string;
    kodeKemenkes?: string;
    kategori?: string;
    kabupatenKotaId?: string;
    kecamatanId: string;
    address?: string;
    kepalaPuskesmas?: string;
    nipKepalaPuskesmas?: string;
    facilityType?: 'puskesmas' | 'rs_klinik';
  }) => { ok: boolean; error?: string; created?: Puskesmas };
}

const TINDAK_LANJUT_OPTIONS: TindakLanjutType[] = [
  'PSN 3M Plus',
  'Larvasidasi',
  'Fogging Fokus',
  'Penyuluhan',
];

const BACKDATE_REASONS = [
  'Sistem Error / Gangguan Aplikasi',
  'Pemberlakuan Pemadaman Listrik',
  'Kendala Jaringan / Infrastruktur',
  'Keterlambatan Konfirmasi Laboratorium',
  'Alasan Lainnya',
];

export function CaseFormModal({
  open,
  onClose,
  currentUser,
  kabupatenKotaList,
  kecamatanList,
  puskesmasList,
  kelurahanList,
  initialCase,
  onSubmit,
  onAddPuskesmas,
}: CaseFormModalProps) {
  const today = new Date().toISOString().slice(0, 10);
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);

  // Puskesmas pelapor locked resolution
  const resolvedPuskesmasId =
    currentUser.puskesmasId ||
    initialCase?.puskesmasId ||
    puskesmasList[0]?.id ||
    '';

  const resolvedPuskesmasName = useMemo(() => {
    if (currentUser.role === 'puskesmas' && currentUser.unitName) {
      return currentUser.unitName;
    }
    const found = puskesmasList.find((p) => p.id === resolvedPuskesmasId);
    return found ? found.name : currentUser.name;
  }, [currentUser, puskesmasList, resolvedPuskesmasId]);

  // Form State
  const [namaPasien, setNamaPasien] = useState('');
  const [nik, setNik] = useState('');
  const [nikBelumDiketahui, setNikBelumDiketahui] = useState(false);
  const [tanggalLahir, setTanggalLahir] = useState('');
  const [jenisKelamin, setJenisKelamin] = useState<'L' | 'P'>('L');
  const [alamat, setAlamat] = useState('');
  const [rt, setRt] = useState('');
  const [rw, setRw] = useState('');
  const [noTelepon, setNoTelepon] = useState('');

  // Wilayah
  const [kabupatenKotaId, setKabupatenKotaId] = useState('');
  const [kecamatanId, setKecamatanId] = useState('');
  const [kelurahanId, setKelurahanId] = useState('');
  const [puskesmasId, setPuskesmasId] = useState(resolvedPuskesmasId);

  // Tanggal & Backdate
  const [tanggalLapor, setTanggalLapor] = useState(today);
  const [isBackdate, setIsBackdate] = useState(false);
  const [backdateProposedDate, setBackdateProposedDate] = useState(yesterday);
  const [backdateReason, setBackdateReason] = useState(BACKDATE_REASONS[0]);
  const [backdateCustomReason, setBackdateCustomReason] = useState('');
  const [showBackdatePanel, setShowBackdatePanel] = useState(false);

  // Bagian 2: Klinis, Waktu Epi, Lab
  const [tanggalSakit, setTanggalSakit] = useState(today);
  const [tanggalMasukFaskes, setTanggalMasukFaskes] = useState(today);
  const [diagnosis, setDiagnosis] = useState<DiagnosisType>('DBD');
  const [trombosit, setTrombosit] = useState<string>('65000');
  const [hematokrit, setHematokrit] = useState<string>('44');
  const [ns1, setNs1] = useState<LabTestStatus>('Positif');
  const [igmIgg, setIgmIgg] = useState<LabTestStatus>('Belum Diperiksa');
  const [statusPerawatan, setStatusPerawatan] = useState<'Rawat Jalan' | 'Rawat Inap'>('Rawat Inap');
  const [tipeFaskesPerawat, setTipeFaskesPerawat] = useState<'Puskesmas DTP' | 'Rumah Sakit'>('Rumah Sakit');
  const [faskesPerawat, setFaskesPerawat] = useState('');
  const [statusAkhir, setStatusAkhir] = useState<OutcomeStatus>('Sembuh');
  const [tanggalAkhirPemantauan, setTanggalAkhirPemantauan] = useState(today);

  // Bagian 3: PE & Pengendalian Vektor
  const [statusPe, setStatusPe] = useState<'Sudah PE' | 'Belum PE'>('Sudah PE');
  const [tanggalPe, setTanggalPe] = useState(today);
  const [rumahDiperiksa, setRumahDiperiksa] = useState<string>('20');
  const [rumahPositifJentik, setRumahPositifJentik] = useState<string>('1');
  const [tindakLanjut, setTindakLanjut] = useState<TindakLanjutType[]>(['PSN 3M Plus']);
  const [isKlbFlag, setIsKlbFlag] = useState(false);
  const [catatan, setCatatan] = useState('');

  // Mini Modal Tambah RS/Klinik
  const [showAddRsModal, setShowAddRsModal] = useState(false);
  const [newRsName, setNewRsName] = useState('');
  const [newRsKecamatanId, setNewRsKecamatanId] = useState('');
  const [newRsAddress, setNewRsAddress] = useState('');
  const [rsModalError, setRsModalError] = useState<string | null>(null);

  const [formError, setFormError] = useState<string | null>(null);

  // Initialize or reset form on open / initialCase change
  useEffect(() => {
    if (!open) return;
    setFormError(null);
    setShowBackdatePanel(false);
    setShowAddRsModal(false);
    setRsModalError(null);

    if (initialCase) {
      setNamaPasien(initialCase.namaPasien || '');
      setNik(initialCase.nik === '0000000000000000' || initialCase.nikBelumDiketahui ? '' : initialCase.nik);
      setNikBelumDiketahui(Boolean(initialCase.nikBelumDiketahui || initialCase.nik === '0000000000000000'));

      const refYear = Number(today.slice(0, 4)) || 2026;
      const estimatedDob =
        initialCase.umur === 0
          ? `${refYear}-06-01`
          : `${Math.max(1900, refYear - initialCase.umur)}-01-01`;
      setTanggalLahir(initialCase.tanggalLahir || estimatedDob);
      setJenisKelamin(initialCase.jenisKelamin || 'L');
      setAlamat(initialCase.alamat || '');

      // Parse RT / RW
      if (initialCase.rt && initialCase.rw) {
        setRt(initialCase.rt);
        setRw(initialCase.rw);
      } else if (initialCase.rtRw && initialCase.rtRw.includes('/')) {
        const parts = initialCase.rtRw.split('/');
        setRt(parts[0]?.trim() || '');
        setRw(parts[1]?.trim() || '');
      } else {
        setRt('001');
        setRw('001');
      }

      setNoTelepon(initialCase.noTelepon || '');
      setKabupatenKotaId(initialCase.kabupatenKotaId || '');
      setPuskesmasId(initialCase.puskesmasId || resolvedPuskesmasId);
      setKecamatanId(initialCase.kecamatanId || '');
      setKelurahanId(initialCase.kelurahanId || '');

      // Tanggal Lapor & Backdate
      setTanggalLapor(initialCase.tanggalLapor || today);
      setIsBackdate(Boolean(initialCase.isBackdate));
      setBackdateProposedDate(initialCase.backdateProposedDate || yesterday);
      setBackdateReason(initialCase.backdateReason || BACKDATE_REASONS[0]);
      if (initialCase.isBackdate) {
        setShowBackdatePanel(true);
      }

      // Klinis & Lab
      setTanggalSakit(initialCase.tanggalSakit || today);
      setTanggalMasukFaskes(initialCase.tanggalMasukFaskes || today);
      setDiagnosis(initialCase.diagnosis || 'DBD');
      setTrombosit(String(initialCase.lab?.trombosit ?? 65000));
      setHematokrit(String(initialCase.lab?.hematokrit ?? 44));
      setNs1(initialCase.lab?.ns1 || 'Positif');
      setIgmIgg(initialCase.lab?.igmIgg || 'Belum Diperiksa');

      // Status Perawatan & Faskes Perawat
      const resolvedStatusPerawatan =
        initialCase.statusPerawatan ||
        (initialCase.statusAkhir === 'Dirawat' ? 'Rawat Inap' : 'Rawat Jalan');
      setStatusPerawatan(resolvedStatusPerawatan);
      setTipeFaskesPerawat(initialCase.tipeFaskesPerawat || 'Rumah Sakit');
      setFaskesPerawat(initialCase.faskesPerawat || 'RSUD dr. Slamet Garut');
      setStatusAkhir(initialCase.statusAkhir === 'Meninggal' ? 'Meninggal' : 'Sembuh');
      setTanggalAkhirPemantauan(initialCase.tanggalAkhirPemantauan || today);

      // PE
      setStatusPe(initialCase.pe?.statusPe || 'Sudah PE');
      setTanggalPe(initialCase.pe?.tanggalPe || today);
      setRumahDiperiksa(String(initialCase.pe?.rumahDiperiksa ?? 20));
      setRumahPositifJentik(String(initialCase.pe?.rumahPositifJentik ?? 1));
      setTindakLanjut(initialCase.pe?.tindakLanjut || ['PSN 3M Plus']);
      setIsKlbFlag(Boolean(initialCase.isKlbFlag));
      setCatatan(initialCase.catatan || '');
    } else {
      // New Case Defaults
      const targetPkmId = resolvedPuskesmasId;
      const targetPkm = puskesmasList.find((p) => p.id === targetPkmId);
      const targetKecId = targetPkm?.kecamatanId || kecamatanList[0]?.id || '';
      const targetKabId =
        targetPkm?.kabupatenKotaId ||
        kecamatanList.find((k) => k.id === targetKecId)?.kabupatenKotaId ||
        kabupatenKotaList[0]?.id ||
        '';
      const firstKel =
        kelurahanList.find((k) => k.puskesmasId === targetPkmId) ||
        kelurahanList.find((k) => k.kecamatanId === targetKecId);

      setNamaPasien('');
      setNik('');
      setNikBelumDiketahui(false);
      setTanggalLahir('');
      setJenisKelamin('L');
      setAlamat('');
      setRt('001');
      setRw('001');
      setNoTelepon('');

      setKabupatenKotaId(targetKabId);
      setPuskesmasId(targetPkmId);
      setKecamatanId(targetKecId);
      setKelurahanId(firstKel?.id || '');

      setTanggalLapor(today);
      setIsBackdate(false);
      setBackdateProposedDate(yesterday);
      setBackdateReason(BACKDATE_REASONS[0]);
      setBackdateCustomReason('');
      setShowBackdatePanel(false);

      setTanggalSakit(today);
      setTanggalMasukFaskes(today);
      setDiagnosis('DBD');
      setTrombosit('65000');
      setHematokrit('44');
      setNs1('Positif');
      setIgmIgg('Belum Diperiksa');

      setStatusPerawatan('Rawat Inap');
      setTipeFaskesPerawat('Rumah Sakit');
      setFaskesPerawat('RSUD dr. Slamet Garut');
      setStatusAkhir('Sembuh');
      setTanggalAkhirPemantauan(today);

      setStatusPe('Sudah PE');
      setTanggalPe(today);
      setRumahDiperiksa('20');
      setRumahPositifJentik('1');
      setTindakLanjut(['PSN 3M Plus']);
      setIsKlbFlag(false);
      setCatatan('');
    }
  }, [
    open,
    initialCase,
    currentUser,
    kabupatenKotaList,
    puskesmasList,
    kecamatanList,
    kelurahanList,
    today,
    yesterday,
    resolvedPuskesmasId,
  ]);

  // Dynamic Wilayah Filters
  const availableKecamatan = useMemo(() => {
    if (!kabupatenKotaId) return kecamatanList;
    return kecamatanList.filter((k) => k.kabupatenKotaId === kabupatenKotaId);
  }, [kecamatanList, kabupatenKotaId]);

  const availableKelurahan = useMemo(() => {
    if (currentUser.role === 'puskesmas') {
      const byPkm = kelurahanList.filter((k) => k.puskesmasId === puskesmasId);
      if (byPkm.length > 0) return byPkm;
    }
    const byKec = kelurahanList.filter((k) => k.kecamatanId === kecamatanId);
    return byKec.length > 0
      ? byKec
      : kelurahanList.filter((k) => k.puskesmasId === puskesmasId);
  }, [kelurahanList, kecamatanId, puskesmasId, currentUser.role]);

  // Filter Puskesmas DTP (Rawat Inap)
  const puskesmasDtpList = useMemo(() => {
    const list = puskesmasList.filter(
      (p) =>
        p.facilityType !== 'rs_klinik' &&
        (p.kategori?.includes('DTP') ||
          p.name.toUpperCase().includes('DTP') ||
          p.kategori?.toLowerCase().includes('rawat inap'))
    );
    return list.length > 0 ? list : puskesmasList.filter((p) => p.facilityType !== 'rs_klinik');
  }, [puskesmasList]);

  // Filter RS & Klinik
  const rumahSakitList = useMemo(() => {
    const list = puskesmasList.filter(
      (p) =>
        p.facilityType === 'rs_klinik' ||
        p.name.toUpperCase().includes('RS') ||
        p.name.toUpperCase().includes('RUMAH SAKIT') ||
        p.name.toUpperCase().includes('KLINIK')
    );
    return list;
  }, [puskesmasList]);

  // Auto-pad 3 digits helper for RT & RW
  const handleRtBlur = () => {
    if (!rt.trim()) return;
    const clean = rt.replace(/\D/g, '');
    if (clean) {
      setRt(clean.padStart(3, '0').slice(-3));
    }
  };

  const handleRwBlur = () => {
    if (!rw.trim()) return;
    const clean = rw.replace(/\D/g, '');
    if (clean) {
      setRw(clean.padStart(3, '0').slice(-3));
    }
  };

  const toggleTindakLanjut = (item: TindakLanjutType) => {
    setTindakLanjut((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  };

  const previewAbj = useMemo(() => {
    if (statusPe !== 'Sudah PE') return 0;
    return calculateAbj(Number(rumahDiperiksa) || 0, Number(rumahPositifJentik) || 0);
  }, [statusPe, rumahDiperiksa, rumahPositifJentik]);

  const calculatedAge = useMemo(
    () => calculateAgeYears(tanggalLahir, today),
    [tanggalLahir, today]
  );

  const calculatedAgeGroup = useMemo(
    () => (calculatedAge !== null ? getAgeGroup(calculatedAge) : null),
    [calculatedAge]
  );

  if (!open) return null;

  // Handle Quick Add RS/Klinik
  const handleSaveNewRs = (e: React.FormEvent) => {
    e.preventDefault();
    setRsModalError(null);
    const cleanName = newRsName.trim();
    if (!cleanName) {
      setRsModalError('Nama Rumah Sakit / Klinik wajib diisi.');
      return;
    }
    const targetKecId = newRsKecamatanId || kecamatanList[0]?.id || kecamatanId;
    if (onAddPuskesmas) {
      const res = onAddPuskesmas({
        name: cleanName,
        kecamatanId: targetKecId,
        kabupatenKotaId: kabupatenKotaId || 'kab-3205',
        address: newRsAddress.trim() || undefined,
        facilityType: 'rs_klinik',
      });
      if (res && !res.ok) {
        setRsModalError(res.error || 'Gagal menambahkan Rumah Sakit/Klinik.');
        return;
      }
    }
    setFaskesPerawat(cleanName);
    setTipeFaskesPerawat('Rumah Sakit');
    setShowAddRsModal(false);
    setNewRsName('');
    setNewRsAddress('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!namaPasien.trim()) {
      setFormError('Nama lengkap pasien wajib diisi.');
      return;
    }

    if (!nikBelumDiketahui) {
      if (!/^\d{16}$/.test(nik.trim())) {
        setFormError('NIK pasien harus terdiri dari 16 digit angka (atau centang "NIK belum diketahui").');
        return;
      }
    }

    if (!tanggalLahir) {
      setFormError('Tanggal lahir pasien wajib diisi.');
      return;
    }
    if (tanggalLahir > today) {
      setFormError('Tanggal lahir tidak boleh melebihi tanggal hari ini.');
      return;
    }
    if (calculatedAge === null || !calculatedAgeGroup) {
      setFormError('Format tanggal lahir tidak valid.');
      return;
    }

    if (!kelurahanId || !kecamatanId) {
      setFormError('Wilayah Kecamatan dan Desa/Kelurahan wajib dipilih.');
      return;
    }

    if (statusPerawatan === 'Rawat Inap' && !faskesPerawat.trim()) {
      setFormError('Faskes / RS Perawatan wajib dipilih atau diisi untuk pasien rawat inap.');
      return;
    }

    const diperiksa = Number(rumahDiperiksa) || 0;
    const positif = Number(rumahPositifJentik) || 0;
    if (statusPe === 'Sudah PE' && diperiksa <= 0) {
      setFormError('Jumlah rumah diperiksa harus lebih dari 0 jika status Sudah PE.');
      return;
    }
    if (statusPe === 'Sudah PE' && positif > diperiksa) {
      setFormError('Rumah positif jentik tidak boleh melebihi jumlah rumah diperiksa.');
      return;
    }

    const effectiveRt = rt.trim() ? rt.trim().padStart(3, '0').slice(-3) : '001';
    const effectiveRw = rw.trim() ? rw.trim().padStart(3, '0').slice(-3) : '001';
    const combinedRtRw = `${effectiveRt}/${effectiveRw}`;

    const effectiveNik = nikBelumDiketahui
      ? '0000000000000000'
      : nik.trim();

    const effectiveBackdateReason =
      isBackdate
        ? backdateReason === 'Alasan Lainnya' && backdateCustomReason.trim()
          ? `Alasan Lainnya: ${backdateCustomReason.trim()}`
          : backdateReason
        : undefined;

    onSubmit({
      nik: effectiveNik,
      nikBelumDiketahui,
      namaPasien: namaPasien.trim().toUpperCase(),
      tanggalLahir,
      umur: calculatedAge,
      kelompokUsia: calculatedAgeGroup,
      jenisKelamin,
      alamat: alamat.trim() || '-',
      rt: effectiveRt,
      rw: effectiveRw,
      rtRw: combinedRtRw,
      noTelepon: noTelepon.trim() || undefined,
      kabupatenKotaId:
        kabupatenKotaId ||
        kecamatanList.find((k) => k.id === kecamatanId)?.kabupatenKotaId ||
        'kab-3205',
      kecamatanId,
      kelurahanId,
      puskesmasId: puskesmasId || resolvedPuskesmasId,
      statusPerawatan,
      tipeFaskesPerawat: statusPerawatan === 'Rawat Inap' ? tipeFaskesPerawat : undefined,
      faskesPerawat: statusPerawatan === 'Rawat Inap' ? faskesPerawat.trim() : 'Rawat Jalan (Puskesmas/Mandiri)',
      tanggalSakit,
      tanggalMasukFaskes,
      tanggalLapor: today,
      isBackdate,
      backdateProposedDate: isBackdate ? backdateProposedDate : undefined,
      backdateReason: effectiveBackdateReason,
      backdateStatus: isBackdate ? 'Menunggu Persetujuan Dinkes' : undefined,
      diagnosis,
      lab: {
        trombosit: Math.max(0, Number(trombosit) || 0),
        hematokrit: Math.max(0, Number(hematokrit) || 0),
        ns1,
        igmIgg,
      },
      statusAkhir,
      tanggalAkhirPemantauan: tanggalAkhirPemantauan || today,
      pe: {
        statusPe,
        tanggalPe: statusPe === 'Sudah PE' ? tanggalPe : undefined,
        rumahDiperiksa: statusPe === 'Sudah PE' ? diperiksa : 0,
        rumahPositifJentik: statusPe === 'Sudah PE' ? positif : 0,
        abj: previewAbj,
        tindakLanjut,
      },
      isKlbFlag,
      catatan: catatan.trim() || undefined,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-xs">
      <div className="bg-white rounded-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200">
        {/* Header Modal Bar */}
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4 bg-slate-50">
          <div>
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">
              {initialCase
                ? `Perbarui Laporan Kasus · ${initialCase.noRegister}`
                : 'Catat Laporan Kasus DBD Baru'}
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Sistem Informasi Surveilans & Pengendalian Kasus Demam Berdarah Dengue
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup formulir"
            className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-xl transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
          {formError && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700 flex items-center gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {/* ========================================================= */}
          {/* TOP HEADER FORM: Unit Puskesmas Pelapor & Tanggal Lapor   */}
          {/* ========================================================= */}
          <div className="p-4 rounded-xl bg-slate-100/90 border border-slate-200/90 shadow-2xs space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Unit Puskesmas Pelapor (Locked) */}
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  Unit Puskesmas Pelapor
                </label>
                <div className="relative">
                  <input
                    type="text"
                    readOnly
                    aria-readonly="true"
                    value={resolvedPuskesmasName}
                    className="w-full px-3 py-2 pr-9 text-sm font-semibold bg-slate-200/80 border border-slate-300 rounded-xl text-slate-800 cursor-not-allowed focus:outline-none"
                  />
                  <Lock
                    className="w-4 h-4 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                </div>
              </div>

              {/* Tanggal Lapor (Otomatis Hari Ini + Menu Backdate) */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-slate-800">
                    Tanggal Lapor
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      const next = !showBackdatePanel;
                      setShowBackdatePanel(next);
                      if (next) {
                        setIsBackdate(true);
                      }
                    }}
                    className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md transition-colors ${
                      isBackdate
                        ? 'bg-amber-100 text-amber-900 border border-amber-300'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 border border-slate-300'
                    }`}
                  >
                    <Clock className="w-3 h-3 text-amber-600" />
                    <span>{isBackdate ? 'Menu Backdate Aktif' : 'Menu Backdate'}</span>
                  </button>
                </div>
                <div className="relative">
                  <input
                    type="text"
                    readOnly
                    aria-readonly="true"
                    value={today}
                    className="w-full px-3 py-2 pr-9 text-sm font-semibold font-mono tabular-nums bg-slate-200/80 border border-slate-300 rounded-xl text-slate-800 cursor-not-allowed focus:outline-none"
                  />
                  <Calendar
                    className="w-4 h-4 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                </div>
              </div>
            </div>

            {/* Backdate Expansion Panel */}
            {showBackdatePanel && (
              <div className="p-3.5 bg-amber-50/90 border border-amber-200 rounded-xl space-y-3 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-0.5">
                    <span className="font-bold text-amber-950 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-amber-700" />
                      Pengajuan Backdate Tanggal Lapor
                    </span>
                    <p className="text-[11px] text-amber-800">
                      Tanggal backdate yang diajukan akan berubah jika disetujui oleh Admin Dinkes.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setIsBackdate(false);
                      setShowBackdatePanel(false);
                    }}
                    className="text-amber-800 hover:text-amber-950 text-[11px] font-semibold underline"
                  >
                    Batalkan Backdate
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-[11px] font-semibold text-amber-950 mb-1">
                      Tanggal Backdate yang Diajukan
                    </label>
                    <input
                      type="date"
                      required={isBackdate}
                      max={yesterday}
                      value={backdateProposedDate}
                      onChange={(e) => setBackdateProposedDate(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs font-mono bg-white border border-amber-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-amber-950 mb-1">
                      Alasan Pengajuan Backdate
                    </label>
                    <select
                      value={backdateReason}
                      onChange={(e) => setBackdateReason(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs bg-white border border-amber-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                    >
                      {BACKDATE_REASONS.map((reason) => (
                        <option key={reason} value={reason}>
                          {reason}
                        </option>
                      ))}
                    </select>
                  </div>

                  {backdateReason === 'Alasan Lainnya' && (
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-semibold text-amber-950 mb-1">
                        Keterangan Alasan Lainnya
                      </label>
                      <input
                        type="text"
                        required
                        value={backdateCustomReason}
                        onChange={(e) => setBackdateCustomReason(e.target.value)}
                        className="w-full px-3 py-1.5 text-xs bg-white border border-amber-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 pt-1 text-[11px] font-medium text-amber-900">
                  <span className="inline-block w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                  <span>Status: Menunggu Persetujuan Admin Dinkes</span>
                </div>
              </div>
            )}
          </div>

          {/* ========================================================= */}
          {/* BAGIAN 1: Identitas Pasien & Lokasi Wilayah               */}
          {/* ========================================================= */}
          <section className="space-y-4">
            {/* Colored Header Banner Bar Part 1 */}
            <div className="bg-gradient-to-r from-teal-800 to-teal-700 text-white px-4 py-2.5 rounded-xl shadow-xs flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="flex items-center justify-center w-5 h-5 rounded-full bg-white/20 text-xs font-bold font-mono">
                  1
                </span>
                <h3 className="text-xs sm:text-sm font-bold tracking-wide uppercase">
                  Identitas Pasien & Lokasi Wilayah
                </h3>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Nama Lengkap Pasien (Auto Uppercase) */}
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-800 mb-1">
                  Nama Lengkap Pasien
                </label>
                <input
                  type="text"
                  required
                  value={namaPasien}
                  onChange={(e) => setNamaPasien(e.target.value.toUpperCase())}
                  className="w-full px-3 py-2 text-sm uppercase bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                />
              </div>

              {/* NIK (16 Digits) + Checkbox NIK Belum Diketahui */}
              <div className="sm:col-span-2">
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-slate-800">
                    NIK
                  </label>
                  <label className="flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={nikBelumDiketahui}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setNikBelumDiketahui(checked);
                        if (checked) {
                          setNik('');
                        }
                      }}
                      className="w-3.5 h-3.5 accent-teal-700 rounded"
                    />
                    <span>NIK belum diketahui</span>
                  </label>
                </div>
                <input
                  type="text"
                  disabled={nikBelumDiketahui}
                  required={!nikBelumDiketahui}
                  maxLength={16}
                  value={nikBelumDiketahui ? 'TIDAK DIKETAHUI' : nik}
                  onChange={(e) => setNik(e.target.value.replace(/\D/g, ''))}
                  className={`w-full px-3 py-2 text-sm font-mono tabular-nums border rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600 ${
                    nikBelumDiketahui
                      ? 'bg-slate-100 text-slate-500 border-slate-200 cursor-not-allowed font-sans'
                      : 'bg-white text-slate-800 border-slate-300'
                  }`}
                />
              </div>

              {/* Tanggal Lahir */}
              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1">
                  Tanggal Lahir
                </label>
                <input
                  type="date"
                  required
                  max={today}
                  value={tanggalLahir}
                  onChange={(e) => setTanggalLahir(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                />
              </div>

              {/* Usia (Auto-Calculated Locked) */}
              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1">
                  Usia
                </label>
                <div className="relative">
                  <input
                    type="text"
                    readOnly
                    aria-readonly="true"
                    value={calculatedAge !== null ? `${calculatedAge} Tahun` : ''}
                    className="w-full px-3 py-2 pr-8 text-sm font-mono tabular-nums bg-slate-100 border border-slate-200 rounded-xl text-slate-700 font-semibold cursor-not-allowed focus:outline-none"
                  />
                  <Lock
                    className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                </div>
              </div>

              {/* Kelompok Usia (Auto-Calculated Locked) */}
              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1">
                  Kelompok Usia
                </label>
                <div className="relative">
                  <input
                    type="text"
                    readOnly
                    aria-readonly="true"
                    value={calculatedAgeGroup ?? ''}
                    className="w-full px-3 py-2 pr-8 text-sm bg-slate-100 border border-slate-200 rounded-xl text-slate-700 font-semibold cursor-not-allowed focus:outline-none"
                  />
                  <Lock
                    className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                </div>
              </div>

              {/* Jenis Kelamin */}
              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1">
                  Jenis Kelamin
                </label>
                <select
                  value={jenisKelamin}
                  onChange={(e) => setJenisKelamin(e.target.value as 'L' | 'P')}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                >
                  <option value="L">Laki-laki</option>
                  <option value="P">Perempuan</option>
                </select>
              </div>

              {/* Wilayah: Kecamatan */}
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-800 mb-1">
                  Kecamatan
                </label>
                <select
                  value={kecamatanId}
                  disabled={currentUser.role === 'puskesmas'}
                  onChange={(e) => {
                    const nextKecId = e.target.value;
                    setKecamatanId(nextKecId);
                    const firstKel = kelurahanList.find((k) => k.kecamatanId === nextKecId);
                    setKelurahanId(firstKel?.id || '');
                  }}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white disabled:bg-slate-100 disabled:text-slate-600 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                >
                  {availableKecamatan.map((kec) => (
                    <option key={kec.id} value={kec.id}>
                      Kec. {kec.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Wilayah: Desa / Kelurahan */}
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-800 mb-1">
                  Desa / Kelurahan
                </label>
                <select
                  required
                  value={kelurahanId}
                  onChange={(e) => setKelurahanId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                >
                  {availableKelurahan.map((kel) => (
                    <option key={kel.id} value={kel.id}>
                      {kel.jenis === 'Desa' ? 'Desa' : 'Kel.'} {kel.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Alamat Domisili, RT & RW (RT & RW exactly to the right of Alamat) */}
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-800 mb-1">
                  Alamat Domisili
                </label>
                <input
                  type="text"
                  required
                  value={alamat}
                  onChange={(e) => setAlamat(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                />
              </div>

              {/* RT (1 column, auto 3 digits) */}
              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1">
                  RT
                </label>
                <input
                  type="text"
                  maxLength={3}
                  value={rt}
                  onChange={(e) => setRt(e.target.value.replace(/\D/g, ''))}
                  onBlur={handleRtBlur}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                />
              </div>

              {/* RW (1 column, auto 3 digits) */}
              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1">
                  RW
                </label>
                <input
                  type="text"
                  maxLength={3}
                  value={rw}
                  onChange={(e) => setRw(e.target.value.replace(/\D/g, ''))}
                  onBlur={handleRwBlur}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                />
              </div>

              {/* No. HP / WhatsApp (Placed after Domisili) */}
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-800 mb-1">
                  No. HP / WhatsApp
                </label>
                <input
                  type="tel"
                  value={noTelepon}
                  onChange={(e) => setNoTelepon(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                />
              </div>
            </div>
          </section>

          {/* ========================================================= */}
          {/* BAGIAN 2: Data Klinis, Waktu Epidemiologi & Lab          */}
          {/* ========================================================= */}
          <section className="space-y-4">
            {/* Colored Header Banner Bar Part 2 */}
            <div className="bg-gradient-to-r from-blue-800 to-indigo-700 text-white px-4 py-2.5 rounded-xl shadow-xs flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="flex items-center justify-center w-5 h-5 rounded-full bg-white/20 text-xs font-bold font-mono">
                  2
                </span>
                <h3 className="text-xs sm:text-sm font-bold tracking-wide uppercase">
                  Data Klinis, Riwayat Epidemiologi & Laboratorium
                </h3>
              </div>
            </div>

            {/* Strict Ordered Structure */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* 1. Tanggal Mulai Sakit (Onset) */}
              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1">
                  Tanggal Mulai Sakit (Onset)
                </label>
                <input
                  type="date"
                  required
                  value={tanggalSakit}
                  onChange={(e) => setTanggalSakit(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                />
              </div>

              {/* 2. Tanggal Masuk Faskes/Klinik/RS */}
              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1">
                  Tanggal Masuk Faskes / Klinik / RS
                </label>
                <input
                  type="date"
                  required
                  value={tanggalMasukFaskes}
                  onChange={(e) => setTanggalMasukFaskes(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                />
              </div>

              {/* 3. Diagnosa Klinis */}
              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1">
                  Diagnosa Klinis
                </label>
                <select
                  value={diagnosis}
                  onChange={(e) => setDiagnosis(e.target.value as DiagnosisType)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                >
                  <option value="DD">DD (Demam Dengue)</option>
                  <option value="DBD">DBD (Demam Berdarah Dengue)</option>
                  <option value="SSD">SSD (Sindrom Syok Dengue)</option>
                  <option value="Suspek">Suspek DBD</option>
                </select>
              </div>

              {/* 4. Trombosit */}
              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1">
                  Trombosit (/μL)
                </label>
                <input
                  type="number"
                  min={0}
                  value={trombosit}
                  onChange={(e) => setTrombosit(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                />
              </div>

              {/* 5. Hematokrit */}
              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1">
                  Hematokrit (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={80}
                  value={hematokrit}
                  onChange={(e) => setHematokrit(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                />
              </div>

              {/* 6. Rapid Test NS1 */}
              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1">
                  Rapid Test NS1
                </label>
                <select
                  value={ns1}
                  onChange={(e) => setNs1(e.target.value as LabTestStatus)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                >
                  <option value="Positif">Positif</option>
                  <option value="Negatif">Negatif</option>
                  <option value="Belum Diperiksa">Belum Diperiksa</option>
                </select>
              </div>

              {/* 7. Status Perawatan / Pengobatan (Rawat Jalan / Rawat Inap) */}
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-800 mb-1">
                  Status Perawatan / Pengobatan
                </label>
                <select
                  value={statusPerawatan}
                  onChange={(e) => {
                    const nextVal = e.target.value as 'Rawat Jalan' | 'Rawat Inap';
                    setStatusPerawatan(nextVal);
                    if (nextVal === 'Rawat Jalan') {
                      setFaskesPerawat('Rawat Jalan (Puskesmas/Mandiri)');
                    } else if (!faskesPerawat || faskesPerawat.includes('Rawat Jalan')) {
                      setFaskesPerawat('RSUD dr. Slamet Garut');
                    }
                  }}
                  className="w-full px-3 py-2 text-sm font-medium border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                >
                  <option value="Rawat Inap">Rawat Inap</option>
                  <option value="Rawat Jalan">Rawat Jalan</option>
                </select>
              </div>

              {/* 8. Faskes / RS Perawatan (HANYA TAMPIL JIKA RAWAT INAP TERPILIH) */}
              {statusPerawatan === 'Rawat Inap' && (
                <div className="sm:col-span-4 p-4 rounded-xl bg-blue-50/60 border border-blue-200/80 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <label className="text-xs font-bold text-slate-800">
                      Faskes / RS Perawatan
                    </label>

                    {/* Radio Options: Puskesmas DTP vs Rumah Sakit */}
                    <div className="flex items-center gap-4 text-xs font-semibold text-slate-800">
                      <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                        <input
                          type="radio"
                          name="tipeFaskesPerawat"
                          value="Puskesmas DTP"
                          checked={tipeFaskesPerawat === 'Puskesmas DTP'}
                          onChange={() => {
                            setTipeFaskesPerawat('Puskesmas DTP');
                            if (puskesmasDtpList.length > 0) {
                              setFaskesPerawat(puskesmasDtpList[0].name);
                            }
                          }}
                          className="w-3.5 h-3.5 accent-blue-700"
                        />
                        <span>Puskesmas DTP</span>
                      </label>

                      <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                        <input
                          type="radio"
                          name="tipeFaskesPerawat"
                          value="Rumah Sakit"
                          checked={tipeFaskesPerawat === 'Rumah Sakit'}
                          onChange={() => {
                            setTipeFaskesPerawat('Rumah Sakit');
                            if (rumahSakitList.length > 0) {
                              setFaskesPerawat(rumahSakitList[0].name);
                            }
                          }}
                          className="w-3.5 h-3.5 accent-blue-700"
                        />
                        <span>Rumah Sakit</span>
                      </label>
                    </div>
                  </div>

                  {/* If Puskesmas DTP */}
                  {tipeFaskesPerawat === 'Puskesmas DTP' ? (
                    <div>
                      <select
                        value={faskesPerawat}
                        onChange={(e) => setFaskesPerawat(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                      >
                        {puskesmasDtpList.map((p) => (
                          <option key={p.id} value={p.name}>
                            {p.name} {p.kategori ? `· ${p.kategori}` : ''}
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : (
                    /* If Rumah Sakit Selected */
                    <div className="space-y-2">
                      <div className="flex gap-2">
                        <select
                          value={faskesPerawat}
                          onChange={(e) => setFaskesPerawat(e.target.value)}
                          className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                        >
                          {rumahSakitList.length === 0 && (
                            <option value="RSUD dr. Slamet Garut">RSUD dr. Slamet Garut</option>
                          )}
                          {rumahSakitList.map((rs) => (
                            <option key={rs.id} value={rs.name}>
                              {rs.name}
                            </option>
                          ))}
                          {faskesPerawat &&
                            !rumahSakitList.some((rs) => rs.name === faskesPerawat) && (
                              <option value={faskesPerawat}>{faskesPerawat}</option>
                            )}
                        </select>

                        <button
                          type="button"
                          onClick={() => setShowAddRsModal(true)}
                          className="px-3 py-2 text-xs font-semibold bg-white border border-blue-400 text-blue-800 hover:bg-blue-50 rounded-xl flex items-center gap-1.5 transition-colors shrink-0 shadow-2xs"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Tambah RS/Klinik</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* 9. Status Akhir (Sembuh / Meninggal) */}
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-800 mb-1">
                  Status Akhir
                </label>
                <select
                  value={statusAkhir}
                  onChange={(e) => setStatusAkhir(e.target.value as OutcomeStatus)}
                  className="w-full px-3 py-2 text-sm font-medium border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                >
                  <option value="Sembuh">Sembuh</option>
                  <option value="Meninggal">Meninggal</option>
                </select>
              </div>

              {/* 10. Tanggal Akhir Pemantauan */}
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-800 mb-1">
                  Tanggal Akhir Pemantauan
                </label>
                <input
                  type="date"
                  required
                  value={tanggalAkhirPemantauan}
                  onChange={(e) => setTanggalAkhirPemantauan(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                />
              </div>
            </div>
          </section>

          {/* ========================================================= */}
          {/* BAGIAN 3: Penyelidikan Epidemiologi (PE) & Vektor        */}
          {/* ========================================================= */}
          <section className="space-y-4">
            {/* Colored Header Banner Bar Part 3 */}
            <div className="bg-gradient-to-r from-emerald-800 to-green-700 text-white px-4 py-2.5 rounded-xl shadow-xs flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="flex items-center justify-center w-5 h-5 rounded-full bg-white/20 text-xs font-bold font-mono">
                  3
                </span>
                <h3 className="text-xs sm:text-sm font-bold tracking-wide uppercase">
                  Penyelidikan Epidemiologi (PE) & Pengendalian Vektor
                </h3>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1">
                  Status Pelaksanaan PE
                </label>
                <select
                  value={statusPe}
                  onChange={(e) => setStatusPe(e.target.value as 'Sudah PE' | 'Belum PE')}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                >
                  <option value="Sudah PE">Sudah PE</option>
                  <option value="Belum PE">Belum PE</option>
                </select>
              </div>

              {statusPe === 'Sudah PE' && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-slate-800 mb-1">
                      Tanggal PE
                    </label>
                    <input
                      type="date"
                      value={tanggalPe}
                      onChange={(e) => setTanggalPe(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-800 mb-1">
                      Rumah Diperiksa
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={rumahDiperiksa}
                      onChange={(e) => setRumahDiperiksa(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-800 mb-1">
                      Rumah Positif Jentik
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={rumahPositifJentik}
                      onChange={(e) => setRumahPositifJentik(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                    />
                  </div>

                  <div className="sm:col-span-4">
                    <label className="block text-xs font-semibold text-slate-800 mb-1">
                      Angka Bebas Jentik (ABJ)
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        readOnly
                        aria-readonly="true"
                        value={`${previewAbj}%`}
                        className="w-full px-3 py-2 pr-8 text-sm font-mono font-semibold tabular-nums bg-slate-100 border border-slate-200 rounded-xl text-slate-700 cursor-not-allowed focus:outline-none"
                      />
                      <Lock
                        className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                    </div>
                  </div>
                </>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-800 mb-2">
                Tindak Lanjut Penanggulangan
              </label>
              <div className="flex flex-wrap gap-2">
                {TINDAK_LANJUT_OPTIONS.map((opt) => {
                  const active = tindakLanjut.includes(opt);
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => toggleTindakLanjut(opt)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
                        active
                          ? 'bg-emerald-700 border-emerald-700 text-white'
                          : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1">
                  Catatan Lapangan
                </label>
                <input
                  type="text"
                  value={catatan}
                  onChange={(e) => setCatatan(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                />
              </div>

              <div className="pt-4">
                <label className="flex items-center gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={isKlbFlag}
                    onChange={(e) => setIsKlbFlag(e.target.checked)}
                    className="w-4 h-4 accent-red-600 rounded"
                  />
                  <span className="text-xs font-bold text-slate-800">
                    Tandai sebagai Klaster / Kewaspadaan KLB
                  </span>
                </label>
              </div>
            </div>
          </section>

          {/* Form Actions */}
          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-semibold border border-slate-300 text-slate-700 hover:bg-slate-100 rounded-xl transition-colors"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-6 py-2 text-sm font-bold bg-teal-700 hover:bg-teal-800 text-white rounded-xl transition-colors shadow-xs"
            >
              {initialCase ? 'Simpan Perubahan Kasus' : 'Simpan Laporan Kasus'}
            </button>
          </div>
        </form>

        {/* ========================================================= */}
        {/* MINI MODAL: Tambah RS / Klinik Baru                       */}
        {/* ========================================================= */}
        {showAddRsModal && (
          <div className="fixed inset-0 z-60 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-xs">
            <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
              <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
                <div className="flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-blue-700" />
                  <h3 className="text-sm font-bold text-slate-900">
                    Tambah Data Fasilitas RS / Klinik
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddRsModal(false)}
                  className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSaveNewRs} className="p-5 space-y-4">
                {rsModalError && (
                  <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
                    {rsModalError}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-800 mb-1">
                    Nama Fasilitas RS / Klinik
                  </label>
                  <input
                    type="text"
                    required
                    value={newRsName}
                    onChange={(e) => setNewRsName(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-800 mb-1">
                    Kecamatan Wilayah
                  </label>
                  <select
                    value={newRsKecamatanId || kecamatanId}
                    onChange={(e) => setNewRsKecamatanId(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    {kecamatanList.map((kec) => (
                      <option key={kec.id} value={kec.id}>
                        Kec. {kec.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-800 mb-1">
                    Alamat Lengkap (Opsional)
                  </label>
                  <input
                    type="text"
                    value={newRsAddress}
                    onChange={(e) => setNewRsAddress(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setShowAddRsModal(false)}
                    className="px-3.5 py-2 text-xs font-semibold border border-slate-300 text-slate-700 hover:bg-slate-100 rounded-xl"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-bold bg-blue-700 hover:bg-blue-800 text-white rounded-xl shadow-xs"
                  >
                    Simpan & Pilih Faskes
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
