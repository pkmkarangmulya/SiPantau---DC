import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Building2,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  Edit3,
  Eye,
  Lock,
  Plus,
  Save,
  X,
} from 'lucide-react';
import { CaseInputPayload } from '../store/useDbdStore';
import {
  CaseCategory,
  ChikungunyaDiagnosisType,
  DbdCase,
  DiagnosisType,
  KabupatenKota,
  Kecamatan,
  Kelurahan,
  LabTestStatus,
  MalariaDiagnosisType,
  MalariaMicroscopyStatus,
  PeVectorData,
  Puskesmas,
  TindakLanjutType,
  UserAccount,
} from '../types/dbd';
import {
  calculateAbj,
  calculateAgeYears,
  getAgeGroup,
} from '../utils/epidemiology';
import {
  PeFormModal,
  PeModalSavePayload,
  PePatientHeaderSummary,
} from './PeFormModal';

interface CaseFormModalProps {
  open: boolean;
  onClose: () => void;
  currentUser: UserAccount;
  kabupatenKotaList: KabupatenKota[];
  kecamatanList: Kecamatan[];
  puskesmasList: Puskesmas[];
  kelurahanList: Kelurahan[];
  initialCase?: DbdCase | null;
  onSubmit: (
    payload: CaseInputPayload,
    existingCaseId?: string,
    toastMessage?: string
  ) => DbdCase | null;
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

const CASE_CATEGORIES: CaseCategory[] = ['Dengue', 'Chikungunya', 'Malaria'];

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

  const resolvedPuskesmasId =
    currentUser.puskesmasId ||
    initialCase?.puskesmasId ||
    puskesmasList[0]?.id ||
    '';

  const resolvedPuskesmasName = useMemo(() => {
    const found = puskesmasList.find((p) => p.id === resolvedPuskesmasId);
    if (found) return found.name;
    if (
      (currentUser.role === 'puskesmas' || currentUser.role === 'rumah_sakit') &&
      currentUser.unitName
    ) {
      return currentUser.unitName.replace(/\s*\(Mode Admin\)\s*$/i, '');
    }
    return currentUser.name;
  }, [currentUser, puskesmasList, resolvedPuskesmasId]);

  // Bagian 1: Identitas Pasien & Wilayah
  const [namaPasien, setNamaPasien] = useState('');
  const [nik, setNik] = useState('');
  const [nikBelumDiketahui, setNikBelumDiketahui] = useState(false);
  const [tanggalLahir, setTanggalLahir] = useState('');
  const [jenisKelamin, setJenisKelamin] = useState<'L' | 'P'>('L');
  const [alamat, setAlamat] = useState('');
  const [rt, setRt] = useState('');
  const [rw, setRw] = useState('');
  const [noTelepon, setNoTelepon] = useState('');

  const [kabupatenKotaId, setKabupatenKotaId] = useState('');
  const [kecamatanId, setKecamatanId] = useState('');
  const [kelurahanId, setKelurahanId] = useState('');
  const [puskesmasId, setPuskesmasId] = useState(resolvedPuskesmasId);

  // Tanggal Pencatatan & Backdate
  const [tanggalLapor, setTanggalLapor] = useState(today);
  const [isBackdate, setIsBackdate] = useState(false);
  const [backdateProposedDate, setBackdateProposedDate] = useState(yesterday);
  const [backdateReason, setBackdateReason] = useState(BACKDATE_REASONS[0]);
  const [backdateCustomReason, setBackdateCustomReason] = useState('');
  const [showBackdatePanel, setShowBackdatePanel] = useState(false);

  // Bagian 2: Kategori Kasus, Klinis, Waktu Epi & Lab
  const [caseCategories, setCaseCategories] = useState<CaseCategory[]>([]);
  const [tanggalSakit, setTanggalSakit] = useState(today);
  const [tanggalMasukFaskes, setTanggalMasukFaskes] = useState(today);

  // Diagnosa per kategori (Show-If)
  const [dengueDiagnosis, setDengueDiagnosis] = useState<DiagnosisType>('DBD');
  const [chikungunyaDiagnosis, setChikungunyaDiagnosis] =
    useState<ChikungunyaDiagnosisType>('Suspek Chikungunya');
  const [malariaDiagnosis, setMalariaDiagnosis] =
    useState<MalariaDiagnosisType>('Suspek Malaria');

  // Pemeriksaan Lab per kategori (Show-If)
  const [trombosit, setTrombosit] = useState<string>('65000');
  const [hematokrit, setHematokrit] = useState<string>('44');
  const [ns1, setNs1] = useState<LabTestStatus>('Belum Diperiksa');
  const [igmIgg, setIgmIgg] = useState<LabTestStatus>('Belum Diperiksa');
  const [chikungunyaIgm, setChikungunyaIgm] =
    useState<LabTestStatus>('Belum Diperiksa');
  const [chikungunyaPcr, setChikungunyaPcr] =
    useState<LabTestStatus>('Belum Diperiksa');
  const [malariaRdt, setMalariaRdt] =
    useState<LabTestStatus>('Belum Diperiksa');
  const [malariaMikroskopis, setMalariaMikroskopis] =
    useState<MalariaMicroscopyStatus>('Belum Diperiksa');

  // Perawatan & Faskes / RS Perawatan
  const [statusPerawatan, setStatusPerawatan] = useState<'Rawat Jalan' | 'Rawat Inap'>('Rawat Inap');
  const [tipeFaskesPerawat, setTipeFaskesPerawat] = useState<'Puskesmas DTP' | 'Rumah Sakit'>('Rumah Sakit');
  const [faskesPerawat, setFaskesPerawat] = useState('');

  // Saved case context & PE attachment states
  const [savedCase, setSavedCase] = useState<DbdCase | null>(null);
  const [caseSavedFlash, setCaseSavedFlash] = useState(false);
  const [peModalMode, setPeModalMode] = useState<'edit' | 'view' | null>(null);
  const [isPart3Editing, setIsPart3Editing] = useState(false);
  const [part3SavedFlash, setPart3SavedFlash] = useState(false);

  // Bagian 3: PE & Pengendalian Vektor (Hidden until PE modal saves)
  const [statusPe, setStatusPe] = useState<'Sudah PE' | 'Belum PE'>('Belum PE');
  const [tanggalPe, setTanggalPe] = useState('');
  const [rumahDiperiksa, setRumahDiperiksa] = useState<string>('0');
  const [rumahPositifJentik, setRumahPositifJentik] = useState<string>('0');
  const [peAttachmentExtra, setPeAttachmentExtra] = useState<
    Omit<
      PeVectorData,
      | 'statusPe'
      | 'tanggalPe'
      | 'rumahDiperiksa'
      | 'rumahPositifJentik'
      | 'abj'
      | 'tindakLanjut'
    >
  >({});
  const [tindakLanjut, setTindakLanjut] = useState<TindakLanjutType[]>([
    'PSN 3M Plus',
  ]);
  const [isKlbFlag, setIsKlbFlag] = useState(false);
  const [catatan, setCatatan] = useState('');

  // Mini Modal Tambah RS/Klinik
  const [showAddRsModal, setShowAddRsModal] = useState(false);
  const [newRsName, setNewRsName] = useState('');
  const [newRsKecamatanId, setNewRsKecamatanId] = useState('');
  const [newRsAddress, setNewRsAddress] = useState('');
  const [rsModalError, setRsModalError] = useState<string | null>(null);

  const [formError, setFormError] = useState<string | null>(null);

  // Filter STRICTLY Puskesmas DTP only (no fallback to Non-DTP)
  const puskesmasDtpList = useMemo(() => {
    return puskesmasList.filter(
      (p) =>
        p.facilityType !== 'rs_klinik' &&
        (p.kategori?.toUpperCase().includes('DTP') ||
          p.name.toUpperCase().includes('DTP'))
    );
  }, [puskesmasList]);

  // Filter RS & Klinik (gunakan facilityType dan batas kata agar nama seperti Puskesmas Kersamenak tidak ikut masuk)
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

  useEffect(() => {
    if (!open) return;
    setFormError(null);
    setShowBackdatePanel(false);
    setShowAddRsModal(false);
    setRsModalError(null);
    setPeModalMode(null);
    setCaseSavedFlash(false);
    setIsPart3Editing(false);
    setPart3SavedFlash(false);

    if (initialCase) {
      setSavedCase(initialCase);
      setNamaPasien(initialCase.namaPasien || '');
      setNik(
        initialCase.nik === '0000000000000000' || initialCase.nikBelumDiketahui
          ? ''
          : initialCase.nik
      );
      setNikBelumDiketahui(
        Boolean(
          initialCase.nikBelumDiketahui ||
            initialCase.nik === '0000000000000000'
        )
      );

      const refYear = Number(today.slice(0, 4)) || 2026;
      const estimatedDob =
        initialCase.umur === 0
          ? `${refYear}-06-01`
          : `${Math.max(1900, refYear - initialCase.umur)}-01-01`;
      setTanggalLahir(initialCase.tanggalLahir || estimatedDob);
      setJenisKelamin(initialCase.jenisKelamin || 'L');
      setAlamat(initialCase.alamat || '');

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

      setTanggalLapor(initialCase.tanggalLapor || today);
      setIsBackdate(Boolean(initialCase.isBackdate));
      setBackdateProposedDate(initialCase.backdateProposedDate || yesterday);
      setBackdateReason(initialCase.backdateReason || BACKDATE_REASONS[0]);
      if (initialCase.isBackdate) {
        setShowBackdatePanel(true);
      }

      const initCategories: CaseCategory[] =
        initialCase.caseCategories && initialCase.caseCategories.length > 0
          ? initialCase.caseCategories
          : ['Dengue'];
      setCaseCategories(initCategories);

      setTanggalSakit(initialCase.tanggalSakit || today);
      setTanggalMasukFaskes(initialCase.tanggalMasukFaskes || today);

      setDengueDiagnosis(
        initialCase.categoryDiagnoses?.dengue || initialCase.diagnosis || 'DBD'
      );
      setChikungunyaDiagnosis(
        initialCase.categoryDiagnoses?.chikungunya || 'Suspek Chikungunya'
      );
      setMalariaDiagnosis(
        initialCase.categoryDiagnoses?.malaria || 'Suspek Malaria'
      );

      setTrombosit(String(initialCase.lab?.trombosit ?? 65000));
      setHematokrit(String(initialCase.lab?.hematokrit ?? 44));
      setNs1(initialCase.lab?.ns1 || 'Belum Diperiksa');
      setIgmIgg(initialCase.lab?.igmIgg || 'Belum Diperiksa');
      setChikungunyaIgm(initialCase.lab?.chikungunyaIgm || 'Belum Diperiksa');
      setChikungunyaPcr(initialCase.lab?.chikungunyaPcr || 'Belum Diperiksa');
      setMalariaRdt(initialCase.lab?.malariaRdt || 'Belum Diperiksa');
      setMalariaMikroskopis(
        initialCase.lab?.malariaMikroskopis || 'Belum Diperiksa'
      );

      const resolvedStatusPerawatan =
        initialCase.statusPerawatan ||
        (initialCase.statusAkhir === 'Dirawat' ? 'Rawat Inap' : 'Rawat Jalan');
      setStatusPerawatan(resolvedStatusPerawatan);
      setTipeFaskesPerawat(initialCase.tipeFaskesPerawat || 'Rumah Sakit');
      setFaskesPerawat(initialCase.faskesPerawat || '');

      setStatusPe(initialCase.pe?.statusPe || 'Belum PE');
      setTanggalPe(initialCase.pe?.tanggalPe || '');
      setRumahDiperiksa(String(initialCase.pe?.rumahDiperiksa ?? 0));
      setRumahPositifJentik(String(initialCase.pe?.rumahPositifJentik ?? 0));
      setPeAttachmentExtra({
        kepalaKeluarga: initialCase.pe?.kepalaKeluarga,
        noKk: initialCase.pe?.noKk,
        noKkBelumDiketahui: initialCase.pe?.noKkBelumDiketahui,
        petugasPe: initialCase.pe?.petugasPe,
        jumlahPenderitaDemam: initialCase.pe?.jumlahPenderitaDemam,
        jumlahSuspekTambahan: initialCase.pe?.jumlahSuspekTambahan,
        kontainerDiperiksa: initialCase.pe?.kontainerDiperiksa,
        kontainerPositif: initialCase.pe?.kontainerPositif,
        hi: initialCase.pe?.hi,
        ci: initialCase.pe?.ci,
        bi: initialCase.pe?.bi,
        jenisTpaPositif: initialCase.pe?.jenisTpaPositif,
        daftarSuspek: initialCase.pe?.daftarSuspek,
        daftarRumah: initialCase.pe?.daftarRumah,
        kesimpulanPe: initialCase.pe?.kesimpulanPe,
      });
      setTindakLanjut(initialCase.pe?.tindakLanjut || ['PSN 3M Plus']);
      setIsKlbFlag(Boolean(initialCase.isKlbFlag));
      setCatatan(initialCase.catatan || '');
    } else {
      setSavedCase(null);
      const isRsUser = currentUser.role === 'rumah_sakit';
      const targetPkmId = resolvedPuskesmasId;
      const targetPkm = puskesmasList.find((p) => p.id === targetPkmId);
      const targetKecId = targetPkm?.kecamatanId || kecamatanList[0]?.id || '';
      const targetKabId =
        targetPkm?.kabupatenKotaId ||
        kecamatanList.find((k) => k.id === targetKecId)?.kabupatenKotaId ||
        kabupatenKotaList[0]?.id ||
        '';
      const firstKel =
        (isRsUser
          ? kelurahanList.find((k) => k.kecamatanId === targetKecId) ||
            kelurahanList[0]
          : kelurahanList.find((k) => k.puskesmasId === targetPkmId) ||
            kelurahanList.find((k) => k.kecamatanId === targetKecId)) ||
        kelurahanList[0];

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
      setPuskesmasId(
        isRsUser ? firstKel?.puskesmasId || targetPkmId : targetPkmId
      );
      setKecamatanId(targetKecId);
      setKelurahanId(firstKel?.id || '');

      setTanggalLapor(today);
      setIsBackdate(false);
      setBackdateProposedDate(yesterday);
      setBackdateReason(BACKDATE_REASONS[0]);
      setBackdateCustomReason('');
      setShowBackdatePanel(false);

      // Initially NO Kategori Kasus selected -> Diagnosa Klinis & Pemeriksaan hidden
      setCaseCategories([]);
      setTanggalSakit(today);
      setTanggalMasukFaskes(today);
      setDengueDiagnosis('DBD');
      setChikungunyaDiagnosis('Suspek Chikungunya');
      setMalariaDiagnosis('Suspek Malaria');

      setTrombosit('0');
      setHematokrit('0');
      setNs1('Belum Diperiksa');
      setIgmIgg('Belum Diperiksa');
      setChikungunyaIgm('Belum Diperiksa');
      setChikungunyaPcr('Belum Diperiksa');
      setMalariaRdt('Belum Diperiksa');
      setMalariaMikroskopis('Belum Diperiksa');

      setStatusPerawatan('Rawat Inap');
      setTipeFaskesPerawat('Rumah Sakit');
      const defaultRs =
        isRsUser && targetPkm
          ? targetPkm.name
          : rumahSakitList[0]?.name || 'RSUD dr. Slamet Garut';
      setFaskesPerawat(defaultRs);

      // Part 3 hidden by default until PE is saved via PE modal
      setStatusPe('Belum PE');
      setTanggalPe('');
      setRumahDiperiksa('0');
      setRumahPositifJentik('0');
      setPeAttachmentExtra({});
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
    rumahSakitList,
  ]);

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

  const hasDengue = caseCategories.includes('Dengue');
  const hasChikungunya = caseCategories.includes('Chikungunya');
  const hasMalaria = caseCategories.includes('Malaria');

  const toggleCaseCategory = (category: CaseCategory) => {
    setCaseCategories((prev) =>
      prev.includes(category)
        ? prev.filter((item) => item !== category)
        : [...prev, category]
    );
  };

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

  const pePatientSummary: PePatientHeaderSummary | null = useMemo(() => {
    const sourceCase = savedCase;
    if (!sourceCase) return null;
    const kelObj = kelurahanList.find((k) => k.id === sourceCase.kelurahanId);
    const kecObj = kecamatanList.find((k) => k.id === sourceCase.kecamatanId);
    const kabObj = kabupatenKotaList.find(
      (k) => k.id === sourceCase.kabupatenKotaId
    );
    const wilayahParts = [
      kelObj ? `${kelObj.jenis === 'Desa' ? 'Desa' : 'Kel.'} ${kelObj.name}` : '',
      kecObj ? `Kec. ${kecObj.name}` : '',
      kabObj ? kabObj.name : '',
    ].filter(Boolean);
    const pkmPelapor =
      puskesmasList.find((p) => p.id === sourceCase.puskesmasId)?.name ||
      resolvedPuskesmasName;

    return {
      noRegister: sourceCase.noRegister,
      namaPasien: sourceCase.namaPasien,
      nik: sourceCase.nik,
      nikBelumDiketahui: sourceCase.nikBelumDiketahui,
      tanggalLahir: sourceCase.tanggalLahir,
      umur: sourceCase.umur,
      kelompokUsia: sourceCase.kelompokUsia,
      jenisKelamin: sourceCase.jenisKelamin,
      alamat: sourceCase.alamat,
      rtRw: sourceCase.rtRw,
      wilayahLabel: wilayahParts.join(', '),
      tanggalLapor: sourceCase.tanggalLapor,
      tanggalSakit: sourceCase.tanggalSakit,
      tanggalMasukFaskes: sourceCase.tanggalMasukFaskes,
      caseCategories:
        sourceCase.caseCategories && sourceCase.caseCategories.length > 0
          ? sourceCase.caseCategories
          : ['Dengue'],
      categoryDiagnoses: sourceCase.categoryDiagnoses ?? {
        dengue: sourceCase.diagnosis,
      },
      statusPerawatan: sourceCase.statusPerawatan || 'Rawat Inap',
      faskesPerawat: sourceCase.faskesPerawat,
      puskesmasPelapor: pkmPelapor,
    };
  }, [
    savedCase,
    kelurahanList,
    kecamatanList,
    kabupatenKotaList,
    puskesmasList,
    resolvedPuskesmasName,
  ]);

  if (!open) return null;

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

  const buildCasePayload = (peOverride?: PeVectorData): CaseInputPayload | null => {
    setFormError(null);

    if (!namaPasien.trim()) {
      setFormError('Nama lengkap pasien wajib diisi.');
      return null;
    }

    if (!nikBelumDiketahui) {
      if (!/^\d{16}$/.test(nik.trim())) {
        setFormError('NIK pasien harus terdiri dari 16 digit angka.');
        return null;
      }
    }

    if (!tanggalLahir) {
      setFormError('Tanggal lahir pasien wajib diisi.');
      return null;
    }
    if (tanggalLahir > today) {
      setFormError('Tanggal lahir tidak boleh melebihi tanggal hari ini.');
      return null;
    }
    if (calculatedAge === null || !calculatedAgeGroup) {
      setFormError('Format tanggal lahir tidak valid.');
      return null;
    }

    if (!kelurahanId || !kecamatanId) {
      setFormError('Wilayah Kecamatan dan Desa/Kelurahan wajib dipilih.');
      return null;
    }

    if (caseCategories.length === 0) {
      setFormError('Pilih minimal satu Kategori Kasus.');
      return null;
    }

    if (statusPerawatan === 'Rawat Inap' && !faskesPerawat.trim()) {
      setFormError('Faskes / RS Perawatan wajib dipilih.');
      return null;
    }

    const effectiveRt = rt.trim() ? rt.trim().padStart(3, '0').slice(-3) : '001';
    const effectiveRw = rw.trim() ? rw.trim().padStart(3, '0').slice(-3) : '001';
    const combinedRtRw = `${effectiveRt}/${effectiveRw}`;
    const effectiveNik = nikBelumDiketahui ? '0000000000000000' : nik.trim();

    const effectiveBackdateReason = isBackdate
      ? backdateReason === 'Alasan Lainnya' && backdateCustomReason.trim()
        ? `Alasan Lainnya: ${backdateCustomReason.trim()}`
        : backdateReason
      : undefined;

    const selectedKelObj = kelurahanList.find((k) => k.id === kelurahanId);
    const effectivePuskesmasId =
      currentUser.role === 'puskesmas'
        ? puskesmasId || resolvedPuskesmasId
        : selectedKelObj?.puskesmasId || puskesmasId || resolvedPuskesmasId;

    const targetFacilityObj =
      statusPerawatan === 'Rawat Inap'
        ? (tipeFaskesPerawat === 'Puskesmas DTP'
            ? puskesmasDtpList
            : rumahSakitList
          ).find((p) => p.name === faskesPerawat.trim())
        : puskesmasList.find((p) => p.id === effectivePuskesmasId);

    const effectiveFaskesPerawat =
      statusPerawatan === 'Rawat Inap'
        ? faskesPerawat.trim()
        : targetFacilityObj?.name || resolvedPuskesmasName || 'Rawat Jalan (Puskesmas)';

    const effectiveFaskesPerawatId =
      statusPerawatan === 'Rawat Inap'
        ? targetFacilityObj?.id || ''
        : effectivePuskesmasId;

    const primaryDiagnosis: DiagnosisType = hasDengue
      ? dengueDiagnosis
      : 'Suspek';

    const diperiksa = Number(rumahDiperiksa) || 0;
    const positif = Number(rumahPositifJentik) || 0;
    const basePe: PeVectorData = peOverride ?? {
      statusPe,
      tanggalPe: statusPe === 'Sudah PE' ? tanggalPe : undefined,
      rumahDiperiksa: statusPe === 'Sudah PE' ? diperiksa : 0,
      rumahPositifJentik: statusPe === 'Sudah PE' ? positif : 0,
      abj: previewAbj,
      tindakLanjut,
      ...peAttachmentExtra,
    };

    const existingSource = savedCase || initialCase;

    return {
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
      puskesmasId: effectivePuskesmasId,
      statusPerawatan,
      tipeFaskesPerawat:
        statusPerawatan === 'Rawat Inap' ? tipeFaskesPerawat : undefined,
      faskesPerawatId: effectiveFaskesPerawatId || undefined,
      faskesPerawat: effectiveFaskesPerawat,
      tanggalSakit,
      tanggalMasukFaskes,
      tanggalLapor: existingSource ? tanggalLapor : today,
      isBackdate,
      backdateProposedDate: isBackdate ? backdateProposedDate : undefined,
      backdateReason: effectiveBackdateReason,
      backdateStatus: isBackdate ? 'Menunggu Persetujuan Dinkes' : undefined,
      caseCategories,
      categoryDiagnoses: {
        ...(hasDengue ? { dengue: dengueDiagnosis } : {}),
        ...(hasChikungunya ? { chikungunya: chikungunyaDiagnosis } : {}),
        ...(hasMalaria ? { malaria: malariaDiagnosis } : {}),
      },
      diagnosis: primaryDiagnosis,
      lab: {
        trombosit: hasDengue ? Math.max(0, Number(trombosit) || 0) : 0,
        hematokrit: hasDengue ? Math.max(0, Number(hematokrit) || 0) : 0,
        ns1: hasDengue ? ns1 : 'Belum Diperiksa',
        igmIgg: hasDengue ? igmIgg : 'Belum Diperiksa',
        chikungunyaIgm: hasChikungunya ? chikungunyaIgm : undefined,
        chikungunyaPcr: hasChikungunya ? chikungunyaPcr : undefined,
        malariaRdt: hasMalaria ? malariaRdt : undefined,
        malariaMikroskopis: hasMalaria ? malariaMikroskopis : undefined,
      },
      statusAkhir: existingSource ? existingSource.statusAkhir : 'Dirawat',
      tanggalAkhirPemantauan: existingSource?.tanggalAkhirPemantauan,
      monitoringStatus: existingSource?.monitoringStatus || 'Aktif Dipantau',
      monitoringLogs: existingSource?.monitoringLogs || [],
      pe: basePe,
      isKlbFlag,
      catatan: catatan.trim() || undefined,
    };
  };

  const handleSavePart1And2 = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = buildCasePayload();
    if (!payload) return;
    const result = onSubmit(payload, savedCase?.id);
    if (result) {
      setSavedCase(result);
    }
    setCaseSavedFlash(true);
    window.setTimeout(() => setCaseSavedFlash(false), 3000);
  };

  const handleSavePeAttachment = (peResult: PeModalSavePayload) => {
    setStatusPe('Sudah PE');
    setTanggalPe(peResult.tanggalPe);
    setRumahDiperiksa(String(peResult.rumahDiperiksa));
    setRumahPositifJentik(String(peResult.rumahPositifJentik));
    const extraFields: Omit<
      PeVectorData,
      | 'statusPe'
      | 'tanggalPe'
      | 'rumahDiperiksa'
      | 'rumahPositifJentik'
      | 'abj'
      | 'tindakLanjut'
    > = {
      kepalaKeluarga: peResult.kepalaKeluarga,
      noKk: peResult.noKk,
      noKkBelumDiketahui: peResult.noKkBelumDiketahui,
      petugasPe: peResult.petugasPe,
      jumlahPenderitaDemam: peResult.jumlahPenderitaDemam,
      jumlahSuspekTambahan: peResult.jumlahSuspekTambahan,
      kontainerDiperiksa: peResult.kontainerDiperiksa,
      kontainerPositif: peResult.kontainerPositif,
      hi: peResult.hi,
      ci: peResult.ci,
      bi: peResult.bi,
      jenisTpaPositif: peResult.jenisTpaPositif,
      daftarSuspek: peResult.daftarSuspek,
      daftarRumah: peResult.daftarRumah,
      kesimpulanPe: peResult.kesimpulanPe,
    };
    setPeAttachmentExtra(extraFields);

    if (savedCase) {
      const nextPe: PeVectorData = {
        statusPe: 'Sudah PE',
        tanggalPe: peResult.tanggalPe,
        rumahDiperiksa: peResult.rumahDiperiksa,
        rumahPositifJentik: peResult.rumahPositifJentik,
        abj: peResult.abj,
        tindakLanjut,
        ...extraFields,
      };
      const payload = buildCasePayload(nextPe);
      if (payload) {
        const updated = onSubmit(
          payload,
          savedCase.id,
          `Hasil Penyelidikan Epidemiologi (PE) kasus ${savedCase.noRegister} berhasil disimpan.`
        );
        if (updated) {
          setSavedCase(updated);
        }
      }
    }
    setIsPart3Editing(false);
    setPeModalMode(null);
  };

  const handleSavePart3Only = () => {
    if (!savedCase) return;
    const payload: CaseInputPayload = {
      nik: savedCase.nik,
      nikBelumDiketahui: savedCase.nikBelumDiketahui,
      namaPasien: savedCase.namaPasien,
      tanggalLahir: savedCase.tanggalLahir,
      umur: savedCase.umur,
      kelompokUsia: savedCase.kelompokUsia,
      jenisKelamin: savedCase.jenisKelamin,
      alamat: savedCase.alamat,
      rt: savedCase.rt,
      rw: savedCase.rw,
      rtRw: savedCase.rtRw,
      noTelepon: savedCase.noTelepon,
      kabupatenKotaId: savedCase.kabupatenKotaId,
      kecamatanId: savedCase.kecamatanId,
      kelurahanId: savedCase.kelurahanId,
      puskesmasId: savedCase.puskesmasId,
      statusPerawatan: savedCase.statusPerawatan,
      tipeFaskesPerawat: savedCase.tipeFaskesPerawat,
      faskesPerawatId: savedCase.faskesPerawatId,
      faskesPerawat: savedCase.faskesPerawat,
      tanggalSakit: savedCase.tanggalSakit,
      tanggalMasukFaskes: savedCase.tanggalMasukFaskes,
      tanggalLapor: savedCase.tanggalLapor,
      isBackdate: savedCase.isBackdate,
      backdateProposedDate: savedCase.backdateProposedDate,
      backdateReason: savedCase.backdateReason,
      backdateStatus: savedCase.backdateStatus,
      caseCategories: savedCase.caseCategories,
      categoryDiagnoses: savedCase.categoryDiagnoses,
      diagnosis: savedCase.diagnosis,
      lab: savedCase.lab,
      statusAkhir: savedCase.statusAkhir,
      tanggalAkhirPemantauan: savedCase.tanggalAkhirPemantauan,
      monitoringStatus: savedCase.monitoringStatus,
      monitoringLogs: savedCase.monitoringLogs,
      pe: {
        ...savedCase.pe,
        tindakLanjut,
      },
      isKlbFlag,
      catatan: catatan.trim() || undefined,
    };
    const updated = onSubmit(
      payload,
      savedCase.id,
      `Tindak lanjut & catatan PE kasus ${savedCase.noRegister} berhasil disimpan.`
    );
    if (updated) {
      setSavedCase(updated);
    }
    setIsPart3Editing(false);
    setPart3SavedFlash(true);
    window.setTimeout(() => setPart3SavedFlash(false), 3000);
  };

  const selectedDiagGridClass =
    caseCategories.length >= 3
      ? 'grid-cols-1 md:grid-cols-3'
      : caseCategories.length === 2
        ? 'grid-cols-1 md:grid-cols-2'
        : 'grid-cols-1';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-xs">
      <div className="bg-white rounded-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200">
        {/* Header Modal Bar */}
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4 bg-slate-50">
          <h2 className="text-lg font-bold text-slate-900 tracking-tight">
            {savedCase
              ? `Perbarui Laporan Kasus · ${savedCase.noRegister}`
              : 'Catat Laporan Kasus'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup formulir"
            className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-xl transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form
          onSubmit={handleSavePart1And2}
          className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6"
        >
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
          {/* TOP HEADER FORM: Unit Pelapor & Tanggal Pencatatan        */}
          {/* ========================================================= */}
          <div className="p-4 rounded-xl bg-slate-100/90 border border-slate-200/90 shadow-2xs space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  {currentUser.role === 'rumah_sakit'
                    ? 'Unit Rumah Sakit Pelapor'
                    : 'Unit Puskesmas Pelapor'}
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

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-slate-800">
                    Tanggal Pencatatan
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
                    value={initialCase ? tanggalLapor : today}
                    className="w-full px-3 py-2 pr-9 text-sm font-semibold font-mono tabular-nums bg-slate-200/80 border border-slate-300 rounded-xl text-slate-800 cursor-not-allowed focus:outline-none"
                  />
                  <Calendar
                    className="w-4 h-4 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                </div>
              </div>
            </div>

            {showBackdatePanel && (
              <div className="p-3.5 bg-amber-50/90 border border-amber-200 rounded-xl space-y-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-amber-950 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-amber-700" />
                    Pengajuan Backdate Tanggal Pencatatan
                  </span>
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
              </div>
            )}
          </div>

          {/* ========================================================= */}
          {/* BAGIAN 1: Identitas Pasien & Lokasi Wilayah               */}
          {/* ========================================================= */}
          <section className="space-y-4">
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
                    const firstKel = kelurahanList.find(
                      (k) => k.kecamatanId === nextKecId
                    );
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

            {/* Kategori Kasus Checkboxes (BEFORE Tanggal Mulai Sakit Onset) */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
              <label className="block text-xs font-bold text-slate-800">
                Kategori Kasus
              </label>
              <div className="flex flex-wrap items-center gap-3">
                {CASE_CATEGORIES.map((category) => {
                  const checked = caseCategories.includes(category);
                  return (
                    <label
                      key={category}
                      className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer select-none transition-colors ${
                        checked
                          ? 'bg-blue-700 border-blue-700 text-white shadow-2xs'
                          : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-100'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleCaseCategory(category)}
                        className="w-4 h-4 accent-white rounded cursor-pointer"
                      />
                      <span>{category}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Tanggal Mulai Sakit & Tanggal Masuk Faskes */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="sm:col-span-2">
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

              <div className="sm:col-span-2">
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
            </div>

            {/* Conditional Show-If: Diagnosa Klinis Side-by-Side (Hidden until Kategori Kasus checked) */}
            {caseCategories.length > 0 && (
              <div className={`grid gap-4 ${selectedDiagGridClass}`}>
                {hasDengue && (
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <label className="block text-xs font-bold text-slate-800 mb-1.5">
                      Diagnosa Klinis Dengue
                    </label>
                    <select
                      value={dengueDiagnosis}
                      onChange={(e) =>
                        setDengueDiagnosis(e.target.value as DiagnosisType)
                      }
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                    >
                      <option value="DD">DD (Demam Dengue)</option>
                      <option value="DBD">DBD (Demam Berdarah Dengue)</option>
                      <option value="SSD">SSD (Sindrom Syok Dengue)</option>
                      <option value="Suspek">Suspek DBD</option>
                    </select>
                  </div>
                )}

                {hasChikungunya && (
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <label className="block text-xs font-bold text-slate-800 mb-1.5">
                      Diagnosa Klinis Chikungunya
                    </label>
                    <select
                      value={chikungunyaDiagnosis}
                      onChange={(e) =>
                        setChikungunyaDiagnosis(
                          e.target.value as ChikungunyaDiagnosisType
                        )
                      }
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                    >
                      <option value="Suspek Chikungunya">
                        Suspek Chikungunya
                      </option>
                      <option value="Probable Chikungunya">
                        Probable Chikungunya
                      </option>
                      <option value="Konfirmasi Chikungunya">
                        Konfirmasi Chikungunya
                      </option>
                    </select>
                  </div>
                )}

                {hasMalaria && (
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <label className="block text-xs font-bold text-slate-800 mb-1.5">
                      Diagnosa Klinis Malaria
                    </label>
                    <select
                      value={malariaDiagnosis}
                      onChange={(e) =>
                        setMalariaDiagnosis(
                          e.target.value as MalariaDiagnosisType
                        )
                      }
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                    >
                      <option value="Suspek Malaria">Suspek Malaria</option>
                      <option value="Malaria Falsiparum">
                        Malaria Falsiparum
                      </option>
                      <option value="Malaria Vivax">Malaria Vivax</option>
                      <option value="Malaria Ovale">Malaria Ovale</option>
                      <option value="Malaria Malariae">Malaria Malariae</option>
                      <option value="Malaria Knowlesi">Malaria Knowlesi</option>
                    </select>
                  </div>
                )}
              </div>
            )}

            {/* Conditional Show-If: Jenis-Jenis Pemeriksaan (Lab) per Kategori Kasus */}
            {caseCategories.length > 0 && (
              <div className="space-y-3">
                {hasDengue && (
                  <div className="p-4 rounded-xl bg-blue-50/40 border border-blue-200/80 space-y-3">
                    <div className="text-xs font-bold text-slate-900">
                      Pemeriksaan Dengue
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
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

                      <div>
                        <label className="block text-xs font-semibold text-slate-800 mb-1">
                          Rapid Test NS1
                        </label>
                        <select
                          value={ns1}
                          onChange={(e) =>
                            setNs1(e.target.value as LabTestStatus)
                          }
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                        >
                          <option value="Belum Diperiksa">Belum Diperiksa</option>
                          <option value="Positif">Positif</option>
                          <option value="Negatif">Negatif</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-800 mb-1">
                          Serologi IgM / IgG Dengue
                        </label>
                        <select
                          value={igmIgg}
                          onChange={(e) =>
                            setIgmIgg(e.target.value as LabTestStatus)
                          }
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                        >
                          <option value="Belum Diperiksa">Belum Diperiksa</option>
                          <option value="Positif">Positif</option>
                          <option value="Negatif">Negatif</option>
                        </select>
                      </div>
                    </div>
                  </div>
                )}

                {hasChikungunya && (
                  <div className="p-4 rounded-xl bg-emerald-50/40 border border-emerald-200/80 space-y-3">
                    <div className="text-xs font-bold text-slate-900">
                      Pemeriksaan Chikungunya
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-800 mb-1">
                          Rapid Test IgM Chikungunya
                        </label>
                        <select
                          value={chikungunyaIgm}
                          onChange={(e) =>
                            setChikungunyaIgm(e.target.value as LabTestStatus)
                          }
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                        >
                          <option value="Belum Diperiksa">Belum Diperiksa</option>
                          <option value="Positif">Positif</option>
                          <option value="Negatif">Negatif</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-800 mb-1">
                          PCR Chikungunya
                        </label>
                        <select
                          value={chikungunyaPcr}
                          onChange={(e) =>
                            setChikungunyaPcr(e.target.value as LabTestStatus)
                          }
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                        >
                          <option value="Belum Diperiksa">Belum Diperiksa</option>
                          <option value="Positif">Positif</option>
                          <option value="Negatif">Negatif</option>
                        </select>
                      </div>
                    </div>
                  </div>
                )}

                {hasMalaria && (
                  <div className="p-4 rounded-xl bg-amber-50/40 border border-amber-200/80 space-y-3">
                    <div className="text-xs font-bold text-slate-900">
                      Pemeriksaan Malaria
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-800 mb-1">
                          Rapid Diagnostic Test (RDT) Malaria
                        </label>
                        <select
                          value={malariaRdt}
                          onChange={(e) =>
                            setMalariaRdt(e.target.value as LabTestStatus)
                          }
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-amber-600 focus:border-amber-600"
                        >
                          <option value="Belum Diperiksa">Belum Diperiksa</option>
                          <option value="Positif">Positif</option>
                          <option value="Negatif">Negatif</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-800 mb-1">
                          Mikroskopis Sediaan Darah
                        </label>
                        <select
                          value={malariaMikroskopis}
                          onChange={(e) =>
                            setMalariaMikroskopis(
                              e.target.value as MalariaMicroscopyStatus
                            )
                          }
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-amber-600 focus:border-amber-600"
                        >
                          <option value="Belum Diperiksa">Belum Diperiksa</option>
                          <option value="Negatif">Negatif</option>
                          <option value="Positif P. falciparum">
                            Positif P. falciparum
                          </option>
                          <option value="Positif P. vivax">
                            Positif P. vivax
                          </option>
                          <option value="Positif Mix">Positif Mix</option>
                        </select>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Status Perawatan & Faskes / RS Perawatan */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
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
                      setFaskesPerawat(resolvedPuskesmasName);
                    } else if (
                      !faskesPerawat ||
                      faskesPerawat === resolvedPuskesmasName ||
                      faskesPerawat.includes('Rawat Jalan')
                    ) {
                      if (tipeFaskesPerawat === 'Puskesmas DTP') {
                        setFaskesPerawat(puskesmasDtpList[0]?.name || '');
                      } else {
                        setFaskesPerawat(
                          rumahSakitList[0]?.name || 'RSUD dr. Slamet Garut'
                        );
                      }
                    }
                  }}
                  className="w-full px-3 py-2 text-sm font-medium border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                >
                  <option value="Rawat Inap">Rawat Inap</option>
                  <option value="Rawat Jalan">Rawat Jalan</option>
                </select>
              </div>

              {statusPerawatan === 'Rawat Inap' && (
                <div className="sm:col-span-4 p-4 rounded-xl bg-blue-50/60 border border-blue-200/80 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <label className="text-xs font-bold text-slate-800">
                      Faskes / RS Perawatan
                    </label>

                    <div className="flex items-center gap-4 text-xs font-semibold text-slate-800">
                      <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                        <input
                          type="radio"
                          name="tipeFaskesPerawat"
                          value="Puskesmas DTP"
                          checked={tipeFaskesPerawat === 'Puskesmas DTP'}
                          onChange={() => {
                            setTipeFaskesPerawat('Puskesmas DTP');
                            setFaskesPerawat(puskesmasDtpList[0]?.name || '');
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
                            setFaskesPerawat(
                              rumahSakitList[0]?.name || 'RSUD dr. Slamet Garut'
                            );
                          }}
                          className="w-3.5 h-3.5 accent-blue-700"
                        />
                        <span>Rumah Sakit</span>
                      </label>
                    </div>
                  </div>

                  {tipeFaskesPerawat === 'Puskesmas DTP' ? (
                    <select
                      required
                      value={faskesPerawat}
                      onChange={(e) => setFaskesPerawat(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                    >
                      {puskesmasDtpList.length === 0 && (
                        <option value="">Tidak ada Puskesmas bertipe DTP</option>
                      )}
                      {puskesmasDtpList.map((p) => (
                        <option key={p.id} value={p.name}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <div className="flex gap-2">
                      <select
                        required
                        value={faskesPerawat}
                        onChange={(e) => setFaskesPerawat(e.target.value)}
                        className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                      >
                        {rumahSakitList.length === 0 && (
                          <option value="RSUD dr. Slamet Garut">
                            RSUD dr. Slamet Garut
                          </option>
                        )}
                        {rumahSakitList.map((rs) => (
                          <option key={rs.id} value={rs.name}>
                            {rs.name}
                          </option>
                        ))}
                        {faskesPerawat &&
                          !rumahSakitList.some(
                            (rs) => rs.name === faskesPerawat
                          ) && (
                            <option value={faskesPerawat}>
                              {faskesPerawat}
                            </option>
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
                  )}
                </div>
              )}
            </div>

            {/* Action Bar Akhir Data Klinis: Simpan Data Kasus & Lakukan PE */}
            <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-semibold">
                {savedCase && (
                  <span className="inline-flex items-center gap-1.5 text-teal-800 bg-teal-50 border border-teal-200 px-3 py-1.5 rounded-lg">
                    <CheckCircle2 className="w-3.5 h-3.5 text-teal-700" />
                    <span>
                      {caseSavedFlash
                        ? `Tersimpan & Dikirim ke Monitoring (${savedCase.noRegister})`
                        : `Tersimpan · ${savedCase.noRegister}`}
                    </span>
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5 ml-auto">
                <button
                  type="submit"
                  className="px-5 py-2 text-sm font-bold bg-teal-700 hover:bg-teal-800 text-white rounded-xl transition-colors shadow-xs flex items-center gap-1.5"
                >
                  <Save className="w-4 h-4" />
                  <span>{savedCase ? 'Simpan Perubahan' : 'Simpan'}</span>
                </button>

                <button
                  type="button"
                  disabled={!savedCase}
                  onClick={() => setPeModalMode('edit')}
                  className="px-5 py-2 text-sm font-bold bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed text-white rounded-xl transition-colors shadow-xs flex items-center gap-1.5"
                >
                  <ClipboardList className="w-4 h-4" />
                  <span>Lakukan PE</span>
                </button>
              </div>
            </div>
          </section>

          {/* ========================================================= */}
          {/* BAGIAN 3: Data Penyelidikan Epidemiologi (PE)             */}
          {/* Hidden until Form Modal PE is saved                       */}
          {/* ========================================================= */}
          {statusPe === 'Sudah PE' && (
            <section className="space-y-4">
              <div className="bg-gradient-to-r from-emerald-800 to-green-700 text-white px-4 py-2.5 rounded-xl shadow-xs flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex items-center justify-center w-5 h-5 rounded-full bg-white/20 text-xs font-bold font-mono">
                    3
                  </span>
                  <h3 className="text-xs sm:text-sm font-bold tracking-wide uppercase">
                    Data Penyelidikan Epidemiologi (PE)
                  </h3>
                </div>

                {/* Only Edit, Simpan, and Icon Detail PE buttons */}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsPart3Editing(true)}
                    disabled={isPart3Editing}
                    className="px-3 py-1 text-xs font-bold bg-white/15 hover:bg-white/25 disabled:opacity-50 text-white border border-white/25 rounded-lg transition-colors flex items-center gap-1.5"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleSavePart3Only}
                    disabled={!isPart3Editing}
                    className="px-3 py-1 text-xs font-bold bg-white text-emerald-900 hover:bg-emerald-50 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors flex items-center gap-1.5"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Simpan</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPeModalMode('view')}
                    title="Detail PE"
                    aria-label="Detail PE"
                    className="p-1.5 bg-white/15 hover:bg-white/25 text-white border border-white/25 rounded-lg transition-colors"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {part3SavedFlash && (
                <div className="px-3 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                  <span>Data tindak lanjut dan catatan lapangan PE tersimpan.</span>
                </div>
              )}

              {/* Auto-populated & Locked PE Metrics */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-800 mb-1">
                    Status Pelaksanaan PE
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      readOnly
                      aria-readonly="true"
                      value={statusPe}
                      className="w-full px-3 py-2 pr-8 text-sm font-semibold bg-slate-100 border border-slate-200 rounded-xl text-emerald-800 cursor-not-allowed focus:outline-none"
                    />
                    <Lock
                      className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-800 mb-1">
                    Tanggal PE
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      readOnly
                      aria-readonly="true"
                      value={tanggalPe}
                      className="w-full px-3 py-2 pr-8 text-sm font-mono tabular-nums font-semibold bg-slate-100 border border-slate-200 rounded-xl text-slate-700 cursor-not-allowed focus:outline-none"
                    />
                    <Lock
                      className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-800 mb-1">
                    Rumah Diperiksa
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      readOnly
                      aria-readonly="true"
                      value={rumahDiperiksa}
                      className="w-full px-3 py-2 pr-8 text-sm font-mono tabular-nums font-semibold bg-slate-100 border border-slate-200 rounded-xl text-slate-700 cursor-not-allowed focus:outline-none"
                    />
                    <Lock
                      className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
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
                      value={rumahPositifJentik}
                      className="w-full px-3 py-2 pr-8 text-sm font-mono tabular-nums font-semibold bg-slate-100 border border-slate-200 rounded-xl text-slate-700 cursor-not-allowed focus:outline-none"
                    />
                    <Lock
                      className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                  </div>
                </div>

                <div>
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
              </div>

              {/* Editable via Edit + Simpan ONLY: Tindak Lanjut, Catatan Lapangan, Tandai Klaster */}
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
                        disabled={!isPart3Editing}
                        onClick={() => toggleTindakLanjut(opt)}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors disabled:opacity-75 disabled:cursor-not-allowed ${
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
                    readOnly={!isPart3Editing}
                    disabled={!isPart3Editing}
                    value={catatan}
                    onChange={(e) => setCatatan(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white disabled:bg-slate-100 disabled:text-slate-600 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                  />
                </div>

                <div className="pt-4">
                  <label
                    className={`flex items-center gap-2.5 select-none ${
                      isPart3Editing ? 'cursor-pointer' : 'cursor-not-allowed opacity-75'
                    }`}
                  >
                    <input
                      type="checkbox"
                      disabled={!isPart3Editing}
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
          )}

          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 text-sm font-semibold border border-slate-300 text-slate-700 hover:bg-slate-100 rounded-xl transition-colors"
            >
              {savedCase ? 'Tutup' : 'Batal'}
            </button>
          </div>
        </form>

        {/* Kemenkes RI Standard PE Attachment Modal */}
        <PeFormModal
          open={peModalMode !== null}
          readOnly={peModalMode === 'view'}
          patientSummary={pePatientSummary}
          initialPe={{
            statusPe,
            tanggalPe,
            rumahDiperiksa: Number(rumahDiperiksa) || 0,
            rumahPositifJentik: Number(rumahPositifJentik) || 0,
            abj: previewAbj,
            tindakLanjut,
            ...peAttachmentExtra,
          }}
          defaultPetugasName={currentUser.name}
          onClose={() => setPeModalMode(null)}
          onSavePe={handleSavePeAttachment}
        />

        {/* MINI MODAL: Tambah RS / Klinik Baru */}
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
                    Alamat Lengkap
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
