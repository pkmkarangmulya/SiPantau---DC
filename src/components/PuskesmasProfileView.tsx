import { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Check,
  CheckCircle2,
  Cloud,
  Eye,
  EyeOff,
  Home,
  KeyRound,
  Mail,
  MapPin,
  Pencil,
  Plus,
  Save,
  Search,
  Trash2,
  UserCog,
  X,
} from 'lucide-react';
import { PROVINSI_JABAR } from '../data/jabarWilayah';
import {
  KabupatenKota,
  Kecamatan,
  Kelurahan,
  Puskesmas,
  PuskesmasPageSettings,
  RsPageSettings,
  UserAccount,
} from '../types/dbd';
import { formatNumberId } from '../utils/epidemiology';
import {
  DEFAULT_PUSKESMAS_PAGE_SETTINGS,
  DEFAULT_RS_PAGE_SETTINGS,
} from '../utils/themeRegistry';

type ProfilePageId = 'unit' | 'account' | 'wilayah';

const PROVINSI_OPTIONS = [
  { code: PROVINSI_JABAR.code, name: PROVINSI_JABAR.name },
];

interface PuskesmasProfileViewProps {
  currentUser: UserAccount;
  rawAccount: UserAccount | null;
  kabupatenKotaList: KabupatenKota[];
  kecamatanList: Kecamatan[];
  puskesmasList: Puskesmas[];
  kelurahanList: Kelurahan[];
  puskesmasSettings?: PuskesmasPageSettings;
  rsSettings?: RsPageSettings;
  onUpdateUnitProfile: (payload: {
    name: string;
    kategori: string;
    kepalaPuskesmas: string;
    nipKepalaPuskesmas: string;
    address: string;
    phone: string;
    emailUnit: string;
    kecamatanId: string;
  }) => { ok: boolean; error?: string };
  onUpdateAccountProfile: (payload: {
    name: string;
    username?: string;
    email: string;
    nip: string;
    phone: string;
  }) => Promise<{ ok: boolean; error?: string }> | { ok: boolean; error?: string };
  onChangePassword: (payload: {
    currentPassword: string;
    newPassword: string;
  }) => Promise<{ ok: boolean; error?: string }> | { ok: boolean; error?: string };
  firebaseConnected?: boolean;
  firebaseAuthEmail?: string | null;
  hasPasswordProvider?: boolean;
  hasLinkedEmail?: boolean;
  onLinkEmail?: (
    email: string
  ) => Promise<{ ok: boolean; message?: string; error?: string }>;
  onAssignWilayah: (payload: {
    masterKelurahanId?: string;
    provinsiName?: string;
    kabupatenKotaId: string;
    kecamatanId: string;
    jenis: 'Desa' | 'Kelurahan';
    name?: string;
    sasaran: number;
    population: number;
  }) => { ok: boolean; error?: string; item?: Kelurahan };
  onUpdateWilayah: (
    kelurahanId: string,
    payload: {
      selectedMasterKelurahanId?: string;
      provinsiName?: string;
      kabupatenKotaId: string;
      kecamatanId: string;
      jenis: 'Desa' | 'Kelurahan';
      name?: string;
      sasaran: number;
      population: number;
    }
  ) => { ok: boolean; error?: string };
  onRemoveWilayah: (kelurahanIds: string[]) => {
    ok: boolean;
    removedCount: number;
    error?: string;
  };
  onBackToDinkes?: () => void;
}

export function PuskesmasProfileView({
  currentUser,
  rawAccount,
  kabupatenKotaList,
  kecamatanList,
  puskesmasList,
  kelurahanList,
  puskesmasSettings = DEFAULT_PUSKESMAS_PAGE_SETTINGS,
  rsSettings = DEFAULT_RS_PAGE_SETTINGS,
  onUpdateUnitProfile,
  onUpdateAccountProfile,
  onChangePassword,
  firebaseConnected = false,
  firebaseAuthEmail = null,
  hasPasswordProvider = true,
  hasLinkedEmail = false,
  onLinkEmail,
  onAssignWilayah,
  onUpdateWilayah,
  onRemoveWilayah,
  onBackToDinkes,
}: PuskesmasProfileViewProps) {
  const isRs = currentUser.role === 'rumah_sakit';
  const cfg = isRs ? rsSettings : puskesmasSettings;

  const profilePages: {
    id: ProfilePageId;
    title: string;
    subtitle: string;
  }[] = [
    {
      id: 'unit',
      title: cfg.tabUnitTitle,
      subtitle: cfg.tabUnitSubtitle,
    },
    {
      id: 'account',
      title: cfg.tabAccountTitle,
      subtitle: cfg.tabAccountSubtitle,
    },
    {
      id: 'wilayah',
      title: cfg.tabWilayahTitle,
      subtitle: cfg.tabWilayahSubtitle,
    },
  ];
  const [activePage, setActivePage] = useState<ProfilePageId>('unit');

  const myPkm = useMemo(
    () => puskesmasList.find((p) => p.id === currentUser.puskesmasId) ?? null,
    [puskesmasList, currentUser.puskesmasId]
  );

  const myKab = useMemo(() => {
    const kabId = myPkm?.kabupatenKotaId || currentUser.kabupatenKotaId || 'kab-3205';
    return kabupatenKotaList.find((k) => k.id === kabId) ?? null;
  }, [kabupatenKotaList, myPkm, currentUser.kabupatenKotaId]);

  const garutKecamatanOptions = useMemo(() => {
    const targetKabId = myPkm?.kabupatenKotaId || 'kab-3205';
    return kecamatanList.filter((k) => k.kabupatenKotaId === targetKabId);
  }, [kecamatanList, myPkm]);

  const kabMap = useMemo(
    () => new Map(kabupatenKotaList.map((k) => [k.id, k])),
    [kabupatenKotaList]
  );
  const kecMap = useMemo(
    () => new Map(kecamatanList.map((k) => [k.id, k])),
    [kecamatanList]
  );
  const pkmMap = useMemo(
    () => new Map(puskesmasList.map((p) => [p.id, p])),
    [puskesmasList]
  );

  const myKelurahan = useMemo(
    () =>
      kelurahanList.filter((k) => k.puskesmasId === currentUser.puskesmasId),
    [kelurahanList, currentUser.puskesmasId]
  );

  const totalSasaran = useMemo(
    () => myKelurahan.reduce((sum, k) => sum + (k.sasaran ?? 0), 0),
    [myKelurahan]
  );
  const totalPenduduk = useMemo(
    () => myKelurahan.reduce((sum, k) => sum + (k.population || 0), 0),
    [myKelurahan]
  );

  // Unit Puskesmas form state (Page 1)
  const [unitName, setUnitName] = useState('');
  const [unitKategori, setUnitKategori] = useState('Non Rawat Inap');
  const [unitKecId, setUnitKecId] = useState('');
  const [unitKepala, setUnitKepala] = useState('');
  const [unitNipKepala, setUnitNipKepala] = useState('');
  const [unitPhone, setUnitPhone] = useState('');
  const [unitEmail, setUnitEmail] = useState('');
  const [unitAddress, setUnitAddress] = useState('');
  const [unitMsg, setUnitMsg] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  // Account Profile form state (Page 2)
  const accountSource = rawAccount ?? currentUser;
  const [accUsername, setAccUsername] = useState('');
  const [accName, setAccName] = useState('');
  const [accEmail, setAccEmail] = useState('');
  const [accNip, setAccNip] = useState('');
  const [accPhone, setAccPhone] = useState('');
  const [accLoading, setAccLoading] = useState(false);
  const [accMsg, setAccMsg] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  // Password change form state (Page 2)
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [pwLoading, setPwLoading] = useState(false);
  const [pwMsg, setPwMsg] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  // Email linking state (Page 2)
  const [linkEmailInput, setLinkEmailInput] = useState(accountSource.email || '');
  const [linkLoading, setLinkLoading] = useState(false);
  const [linkMsg, setLinkMsg] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  // Wilayah Kerja state (Page 3)
  const [wilayahSearch, setWilayahSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [wilayahMsg, setWilayahMsg] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  // Add Wilayah form state
  const [showAddWilayah, setShowAddWilayah] = useState(false);
  const defaultAddKabId = myPkm?.kabupatenKotaId || kabupatenKotaList[0]?.id || 'kab-3205';
  const defaultAddKecId =
    myPkm?.kecamatanId ||
    kecamatanList.find((k) => k.kabupatenKotaId === defaultAddKabId)?.id ||
    '';

  const [addProvinsi, setAddProvinsi] = useState(PROVINSI_JABAR.name);
  const [addKabId, setAddKabId] = useState(defaultAddKabId);
  const [addKecId, setAddKecId] = useState(defaultAddKecId);
  const [addJenis, setAddJenis] = useState<'Desa' | 'Kelurahan'>('Desa');
  const [addMasterKelId, setAddMasterKelId] = useState('');
  const [addCustomName, setAddCustomName] = useState('');
  const [addSasaran, setAddSasaran] = useState('0');
  const [addPopulation, setAddPopulation] = useState('0');

  // Inline Edit Wilayah row state
  const [editingRowId, setEditingRowId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<{
    provinsiName: string;
    kabupatenKotaId: string;
    kecamatanId: string;
    jenis: 'Desa' | 'Kelurahan';
    selectedMasterKelurahanId: string;
    sasaran: string;
    population: string;
  }>({
    provinsiName: PROVINSI_JABAR.name,
    kabupatenKotaId: defaultAddKabId,
    kecamatanId: defaultAddKecId,
    jenis: 'Desa',
    selectedMasterKelurahanId: '',
    sasaran: '0',
    population: '0',
  });

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);

  useEffect(() => {
    if (myPkm) {
      setUnitName(myPkm.name);
      setUnitKategori(myPkm.kategori || (isRs ? 'Rumah Sakit Umum' : 'Non Rawat Inap'));
      setUnitKecId(myPkm.kecamatanId);
      setUnitKepala(myPkm.kepalaPuskesmas === '-' ? '' : myPkm.kepalaPuskesmas);
      setUnitNipKepala(
        myPkm.nipKepalaPuskesmas && myPkm.nipKepalaPuskesmas !== '-'
          ? myPkm.nipKepalaPuskesmas
          : ''
      );
      setUnitPhone(myPkm.phone && myPkm.phone !== '-' ? myPkm.phone : '');
      setUnitEmail(
        myPkm.emailUnit && myPkm.emailUnit !== '-' ? myPkm.emailUnit : ''
      );
      setUnitAddress(myPkm.address === '-' ? '' : myPkm.address);
      setUnitMsg(null);
      setAddKabId(myPkm.kabupatenKotaId || 'kab-3205');
      setAddKecId(myPkm.kecamatanId || '');
    }
  }, [myPkm, isRs]);

  useEffect(() => {
    setAccUsername(accountSource.username || '');
    setAccName(accountSource.name || '');
    setAccEmail(accountSource.email || '');
    setAccNip(accountSource.nip === '-' ? '' : accountSource.nip || '');
    setAccPhone(accountSource.phone === '-' ? '' : accountSource.phone || '');
    setAccMsg(null);
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setPwMsg(null);
  }, [
    accountSource.id,
    accountSource.username,
    accountSource.name,
    accountSource.email,
    accountSource.nip,
    accountSource.phone,
  ]);

  useEffect(() => {
    const validSet = new Set(myKelurahan.map((k) => k.id));
    setSelectedIds((prev) => prev.filter((id) => validSet.has(id)));
  }, [myKelurahan]);

  const addMasterOptions = useMemo(() => {
    return kelurahanList.filter((k) => {
      if (addKabId && k.kabupatenKotaId !== addKabId) return false;
      if (addKecId && k.kecamatanId !== addKecId) return false;
      if (addJenis && k.jenis !== addJenis) return false;
      return true;
    });
  }, [kelurahanList, addKabId, addKecId, addJenis]);

  useEffect(() => {
    if (!showAddWilayah) return;
    if (addMasterKelId === '__NEW__') return;
    const stillValid = addMasterOptions.some((k) => k.id === addMasterKelId);
    if (!stillValid) {
      const first = addMasterOptions[0];
      if (first) {
        setAddMasterKelId(first.id);
        setAddJenis(first.jenis);
        setAddPopulation(String(first.population ?? 0));
        setAddSasaran(String(first.sasaran ?? 0));
      } else {
        setAddMasterKelId('__NEW__');
      }
    }
  }, [showAddWilayah, addMasterOptions, addMasterKelId]);

  const filteredMyKelurahan = useMemo(() => {
    const q = wilayahSearch.trim().toLowerCase();
    if (!q) return myKelurahan;
    return myKelurahan.filter((kel) => {
      const kecName = kecMap.get(kel.kecamatanId)?.name.toLowerCase() ?? '';
      const kabName = kabMap.get(kel.kabupatenKotaId)?.name.toLowerCase() ?? '';
      return (
        kel.name.toLowerCase().includes(q) ||
        kel.code.toLowerCase().includes(q) ||
        kel.jenis.toLowerCase().includes(q) ||
        kecName.includes(q) ||
        kabName.includes(q)
      );
    });
  }, [myKelurahan, wilayahSearch, kecMap, kabMap]);

  const allFilteredSelected =
    filteredMyKelurahan.length > 0 &&
    filteredMyKelurahan.every((k) => selectedIds.includes(k.id));

  const toggleSelectAll = () => {
    if (allFilteredSelected) {
      const filteredSet = new Set(filteredMyKelurahan.map((k) => k.id));
      setSelectedIds((prev) => prev.filter((id) => !filteredSet.has(id)));
    } else {
      const merged = new Set([
        ...selectedIds,
        ...filteredMyKelurahan.map((k) => k.id),
      ]);
      setSelectedIds(Array.from(merged));
    }
  };

  const toggleSelectRow = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSaveUnit = (e: React.FormEvent) => {
    e.preventDefault();
    setUnitMsg(null);
    const res = onUpdateUnitProfile({
      name: unitName,
      kategori: unitKategori,
      kepalaPuskesmas: unitKepala,
      nipKepalaPuskesmas: unitNipKepala,
      address: unitAddress,
      phone: unitPhone,
      emailUnit: unitEmail,
      kecamatanId: unitKecId,
    });
    if (res.ok) {
      setUnitMsg({
        type: 'ok',
        text: isRs
          ? 'Profil Unit Rumah Sakit berhasil diperbarui.'
          : 'Profil Unit Puskesmas berhasil diperbarui.',
      });
    } else {
      setUnitMsg({
        type: 'err',
        text:
          res.error ||
          (isRs
            ? 'Gagal memperbarui Profil Unit Rumah Sakit.'
            : 'Gagal memperbarui Profil Unit Puskesmas.'),
      });
    }
  };

  const handleSaveAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setAccMsg(null);
    setAccLoading(true);
    try {
      const res = await onUpdateAccountProfile({
        name: accName,
        username: accUsername,
        email: accEmail,
        nip: accNip,
        phone: accPhone,
      });
      if (res.ok) {
        setAccMsg({
          type: 'ok',
          text: 'Profil akun petugas berhasil disimpan.',
        });
      } else {
        setAccMsg({
          type: 'err',
          text: res.error || 'Gagal menyimpan profil akun.',
        });
      }
    } finally {
      setAccLoading(false);
    }
  };

  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMsg(null);
    if (newPassword !== confirmPassword) {
      setPwMsg({
        type: 'err',
        text: 'Konfirmasi kata sandi baru tidak cocok.',
      });
      return;
    }
    setPwLoading(true);
    try {
      const res = await onChangePassword({
        currentPassword,
        newPassword,
      });
      if (res.ok) {
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        setPwMsg({
          type: 'ok',
          text: 'Kata sandi akun berhasil diperbarui. Gunakan kata sandi baru saat masuk kembali.',
        });
      } else {
        setPwMsg({
          type: 'err',
          text: res.error || 'Gagal memperbarui kata sandi.',
        });
      }
    } finally {
      setPwLoading(false);
    }
  };

  const handleLinkEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onLinkEmail) return;
    setLinkMsg(null);
    setLinkLoading(true);
    try {
      const res = await onLinkEmail(linkEmailInput);
      if (res.ok) {
        setAccEmail(linkEmailInput.trim().toLowerCase());
        setLinkMsg({
          type: 'ok',
          text:
            res.message ||
            'Alamat email berhasil ditautkan ke profil akun Anda.',
        });
      } else {
        setLinkMsg({
          type: 'err',
          text: res.error || 'Gagal menautkan alamat email.',
        });
      }
    } finally {
      setLinkLoading(false);
    }
  };

  const handleOpenAddWilayah = () => {
    setWilayahMsg(null);
    const kabId = myPkm?.kabupatenKotaId || kabupatenKotaList[0]?.id || 'kab-3205';
    const kecId =
      myPkm?.kecamatanId ||
      kecamatanList.find((k) => k.kabupatenKotaId === kabId)?.id ||
      '';
    setAddProvinsi(PROVINSI_JABAR.name);
    setAddKabId(kabId);
    setAddKecId(kecId);
    const candidates = kelurahanList.filter(
      (k) => k.kabupatenKotaId === kabId && k.kecamatanId === kecId
    );
    const firstPreferred =
      candidates.find((c) => c.puskesmasId !== currentUser.puskesmasId) ??
      candidates[0];
    if (firstPreferred) {
      setAddJenis(firstPreferred.jenis);
      setAddMasterKelId(firstPreferred.id);
      setAddPopulation(String(firstPreferred.population ?? 0));
      setAddSasaran(String(firstPreferred.sasaran ?? 0));
    } else {
      setAddJenis('Desa');
      setAddMasterKelId('__NEW__');
      setAddPopulation('0');
      setAddSasaran('0');
    }
    setAddCustomName('');
    setShowAddWilayah(true);
  };

  const handleSubmitAddWilayah = (e: React.FormEvent) => {
    e.preventDefault();
    setWilayahMsg(null);
    const res = onAssignWilayah({
      masterKelurahanId: addMasterKelId,
      provinsiName: addProvinsi,
      kabupatenKotaId: addKabId,
      kecamatanId: addKecId,
      jenis: addJenis,
      name: addMasterKelId === '__NEW__' ? addCustomName : undefined,
      sasaran: Number(addSasaran) || 0,
      population: Number(addPopulation) || 0,
    });
    if (res.ok && res.item) {
      setWilayahMsg({
        type: 'ok',
        text: `${res.item.jenis} "${res.item.name}" berhasil ditambahkan ke Wilayah Kerja & tersinkronisasi ke Data Wilayah Dinkes.`,
      });
      setShowAddWilayah(false);
      setAddCustomName('');
    } else {
      setWilayahMsg({
        type: 'err',
        text: res.error || 'Gagal menambahkan wilayah kerja.',
      });
    }
  };

  const handleStartEditRow = (kel: Kelurahan) => {
    setWilayahMsg(null);
    setConfirmDeleteId(null);
    setEditingRowId(kel.id);
    setEditDraft({
      provinsiName: kel.provinsiName || PROVINSI_JABAR.name,
      kabupatenKotaId: kel.kabupatenKotaId,
      kecamatanId: kel.kecamatanId,
      jenis: kel.jenis,
      selectedMasterKelurahanId: kel.id,
      sasaran: String(kel.sasaran ?? 0),
      population: String(kel.population ?? 0),
    });
  };

  const handleSaveEditRow = (originalId: string) => {
    setWilayahMsg(null);
    const res = onUpdateWilayah(originalId, {
      selectedMasterKelurahanId: editDraft.selectedMasterKelurahanId,
      provinsiName: editDraft.provinsiName,
      kabupatenKotaId: editDraft.kabupatenKotaId,
      kecamatanId: editDraft.kecamatanId,
      jenis: editDraft.jenis,
      sasaran: Number(editDraft.sasaran) || 0,
      population: Number(editDraft.population) || 0,
    });
    if (res.ok) {
      setEditingRowId(null);
      setWilayahMsg({
        type: 'ok',
        text: 'Perubahan wilayah kerja, sasaran & jumlah penduduk tersinkronisasi dengan Data Wilayah Dinkes.',
      });
    } else {
      setWilayahMsg({
        type: 'err',
        text: res.error || 'Gagal memperbarui wilayah kerja.',
      });
    }
  };

  const handleConfirmDeleteRow = (kel: Kelurahan) => {
    const res = onRemoveWilayah([kel.id]);
    setConfirmDeleteId(null);
    if (res.ok) {
      setWilayahMsg({
        type: 'ok',
        text: `${kel.jenis} "${kel.name}" dihapus dari wilayah kerja Puskesmas & disinkronkan dengan Dinkes.`,
      });
    } else {
      setWilayahMsg({
        type: 'err',
        text: res.error || 'Gagal menghapus wilayah kerja.',
      });
    }
  };

  const handleConfirmBulkDelete = () => {
    if (selectedIds.length === 0) return;
    const res = onRemoveWilayah(selectedIds);
    setConfirmBulkDelete(false);
    if (res.ok) {
      setSelectedIds([]);
      setWilayahMsg({
        type: 'ok',
        text: `${res.removedCount} wilayah kerja berhasil dihapus dan disinkronkan dengan Data Wilayah Dinkes.`,
      });
    } else {
      setWilayahMsg({
        type: 'err',
        text: res.error || 'Gagal menghapus wilayah terpilih.',
      });
    }
  };

  return (
    <div className="space-y-5">
      {/* Top Identity Header */}
      <div className="glass-panel rounded-2xl p-5 lg:p-6 space-y-4 relative z-30">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-kemenkes-950 tracking-tight">
              {cfg.profileTitle}
            </h1>
            {cfg.profileSubtitle.trim() && (
              <p className="mt-1 text-xs text-slate-600 max-w-3xl">
                {cfg.profileSubtitle}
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
              <span>{cfg.homeButtonLabel}</span>
            </button>
          )}
        </div>

        {myPkm && (
          <div className="pt-3 border-t border-kemenkes-900/10 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
            <div>
              <span className="text-slate-500">Kode Resmi Kemenkes RI: </span>
              <span className="font-mono tabular-nums font-bold text-kemenkes-800">
                {myPkm.kodeKemenkes || myPkm.code}
              </span>
            </div>
            <span className="text-slate-300" aria-hidden="true">
              ·
            </span>
            <div>
              <span className="text-slate-500">User Login: </span>
              <span className="font-mono font-semibold text-kemenkes-950">
                {accountSource.username || accountSource.email}
              </span>
            </div>
            <span className="text-slate-300" aria-hidden="true">
              ·
            </span>
            <div>
              <span className="text-slate-500">Wilayah Kerja: </span>
              <span className="font-mono tabular-nums font-semibold text-kemenkes-900">
                {myKelurahan.length} Desa/Kelurahan
              </span>
            </div>
            <span className="text-slate-300" aria-hidden="true">
              ·
            </span>
            <div>
              <span className="text-slate-500">Total Sasaran: </span>
              <span className="font-mono tabular-nums font-semibold text-kemenkes-900">
                {formatNumberId(totalSasaran)}
              </span>
            </div>
            <span className="text-slate-300" aria-hidden="true">
              ·
            </span>
            <div>
              <span className="text-slate-500">Total Penduduk: </span>
              <span className="font-mono tabular-nums font-semibold text-kemenkes-900">
                {formatNumberId(totalPenduduk)} Jiwa
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Horizontal Page-Side Navigation Bar (strict order 1 -> 2 -> 3) */}
      <nav
        aria-label="Navigasi Halaman Profil Puskesmas"
        className="glass-panel rounded-2xl p-2 relative z-30"
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
          {profilePages.map((page) => {
            const isActive = activePage === page.id;
            const Icon =
              page.id === 'unit'
                ? Building2
                : page.id === 'account'
                  ? UserCog
                  : MapPin;
            return (
              <button
                key={page.id}
                type="button"
                onClick={() => setActivePage(page.id)}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-left transition-all border ${
                  isActive
                    ? 'bg-kemenkes-700 text-white border-kemenkes-800 shadow-sm'
                    : 'bg-white/70 hover:bg-kemenkes-50/90 text-kemenkes-950 border-kemenkes-900/10'
                }`}
              >
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 font-mono text-xs font-bold ${
                    isActive
                      ? 'bg-white/15 text-white border border-white/25'
                      : 'bg-kemenkes-50 text-kemenkes-700 border border-kemenkes-200'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    {page.id === 'wilayah' && (
                      <span
                        className={`text-[10px] font-mono tabular-nums px-1.5 py-0.5 rounded ${
                          isActive
                            ? 'bg-white/20 text-white'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {myKelurahan.length}
                      </span>
                    )}
                  </div>
                  <div
                    className={`font-display text-sm font-bold leading-snug mt-0.5 truncate ${
                      isActive ? 'text-white' : 'text-kemenkes-950'
                    }`}
                  >
                    {page.title}
                  </div>
                  <div
                    className={`text-[11px] truncate ${
                      isActive ? 'text-kemenkes-100' : 'text-slate-500'
                    }`}
                  >
                    {page.subtitle}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </nav>

      {/* PAGE 1: PROFIL PUSKESMAS / RUMAH SAKIT */}
      {activePage === 'unit' && (
        <section
          aria-label={isRs ? 'Halaman Profil Rumah Sakit' : 'Halaman Profil Puskesmas'}
          className="glass-panel rounded-2xl p-6 lg:p-7 space-y-5 relative z-30"
        >
          <div className="flex items-center justify-between gap-3 pb-4 border-b border-kemenkes-900/10">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-kemenkes-50 border border-kemenkes-200 flex items-center justify-center text-kemenkes-700 shrink-0">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display text-lg font-bold text-kemenkes-950">
                  {cfg.cardUnitTitle}
                </h2>
                {cfg.cardUnitSubtitle.trim() && (
                  <p className="text-xs text-slate-600 mt-0.5">
                    {cfg.cardUnitSubtitle}
                  </p>
                )}
              </div>
            </div>
            <button
              type="submit"
              form="unit-profile-form"
              className="px-4 py-2 bg-kemenkes-700 hover:bg-kemenkes-800 text-white text-xs font-semibold rounded-xl transition-colors flex items-center gap-1.5 shadow-xs shrink-0"
            >
              <Save className="w-4 h-4" />
              <span>{cfg.btnSaveUnit}</span>
            </button>
          </div>

          <form id="unit-profile-form" onSubmit={handleSaveUnit} className="space-y-4 pt-1">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Kode Resmi Kemenkes RI
                </label>
                <input
                  type="text"
                  readOnly
                  value={myPkm?.kodeKemenkes || myPkm?.code || '-'}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-slate-100 border border-slate-200 rounded-xl text-slate-600 cursor-not-allowed"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Provinsi
                </label>
                <input
                  type="text"
                  readOnly
                  value={PROVINSI_JABAR.name}
                  className="w-full px-3 py-2 text-sm bg-slate-100 border border-slate-200 rounded-xl text-slate-600 cursor-not-allowed"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Kabupaten / Kota
                </label>
                <input
                  type="text"
                  readOnly
                  value={myKab?.name || 'Kabupaten Garut'}
                  className="w-full px-3 py-2 text-sm bg-slate-100 border border-slate-200 rounded-xl text-slate-600 cursor-not-allowed"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isRs ? 'Nama Unit Rumah Sakit' : 'Nama Unit Puskesmas'}{' '}
                  <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={unitName}
                  onChange={(e) => setUnitName(e.target.value)}
                  placeholder={isRs ? 'Contoh: RSUD dr. Slamet Garut' : 'Contoh: Puskesmas Siliwangi'}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Kategori Layanan
                </label>
                <select
                  value={unitKategori}
                  onChange={(e) => setUnitKategori(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                >
                  {isRs ? (
                    <>
                      <option value="Rumah Sakit Umum">Rumah Sakit Umum</option>
                      <option value="Rumah Sakit Khusus">Rumah Sakit Khusus</option>
                      <option value="RSIA / RSKIA">RSIA / RSKIA</option>
                      <option value="Klinik Utama">Klinik Utama</option>
                    </>
                  ) : (
                    <>
                      <option value="Non Rawat Inap">Non Rawat Inap</option>
                      <option value="Rawat Inap (DTP)">Rawat Inap (DTP)</option>
                    </>
                  )}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Kecamatan Induk
                </label>
                <select
                  value={unitKecId}
                  onChange={(e) => setUnitKecId(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                >
                  {garutKecamatanOptions.map((k) => (
                    <option key={k.id} value={k.id}>
                      Kec. {k.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isRs ? 'Direktur / Pimpinan RS' : 'Kepala Puskesmas'}
                </label>
                <input
                  type="text"
                  value={unitKepala}
                  onChange={(e) => setUnitKepala(e.target.value)}
                  placeholder="Contoh: dr. H. Ahmad Fauzi, M.Kes"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isRs ? 'NIP Pimpinan RS' : 'NIP Kepala Puskesmas'}
                </label>
                <input
                  type="text"
                  value={unitNipKepala}
                  onChange={(e) => setUnitNipKepala(e.target.value)}
                  placeholder="Contoh: 19780412 200604 1 009"
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isRs ? 'Telepon Rumah Sakit' : 'Telepon Unit Puskesmas'}
                </label>
                <input
                  type="text"
                  value={unitPhone}
                  onChange={(e) => setUnitPhone(e.target.value)}
                  placeholder="Contoh: (0262) 23xxxx"
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Email Resmi Unit
                </label>
                <input
                  type="email"
                  value={unitEmail}
                  onChange={(e) => setUnitEmail(e.target.value)}
                  placeholder={isRs ? 'rs.kode@garutkab.go.id' : 'pkm.kode@garutkab.go.id'}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {isRs ? 'Alamat Lengkap Rumah Sakit' : 'Alamat Lengkap Unit Puskesmas'}
              </label>
              <textarea
                rows={2}
                value={unitAddress}
                onChange={(e) => setUnitAddress(e.target.value)}
                placeholder="Jl. Raya Kecamatan, Kabupaten Garut..."
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600 resize-none"
              />
            </div>

            {unitMsg && (
              <div
                role="status"
                className={`p-3 rounded-xl text-xs font-medium ${
                  unitMsg.type === 'ok'
                    ? 'bg-kemenkes-50 border border-kemenkes-200 text-kemenkes-900'
                    : 'bg-red-50 border border-red-200 text-red-700'
                }`}
              >
                {unitMsg.text}
              </div>
            )}
          </form>
        </section>
      )}

      {/* PAGE 2: AKUN PETUGAS */}
      {activePage === 'account' && (
        <section
          aria-label="Halaman Akun Petugas"
          className="space-y-6 relative z-30"
        >
          {/* Status & Penautan Email Setelah Login */}
          {onLinkEmail && (
            <div className="glass-panel rounded-2xl p-6 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-kemenkes-50 border border-kemenkes-200 flex items-center justify-center text-kemenkes-700 shrink-0">
                    <Mail className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="font-display text-base font-bold text-kemenkes-950">
                      Penautan Email Akun (Cloud Firestore)
                    </h2>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Tambahkan atau perbarui email akun Anda tanpa mengubah login username.
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`px-3 py-1 rounded-xl text-xs font-semibold border inline-flex items-center gap-1.5 ${
                      hasLinkedEmail && accountSource.email
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : 'bg-slate-100 border-slate-200 text-slate-700'
                    }`}
                  >
                    {hasLinkedEmail && accountSource.email ? (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    ) : (
                      <Cloud className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {hasLinkedEmail && accountSource.email
                        ? `Email Tertaut: ${accountSource.email}`
                        : 'Belum Menautkan Email'}
                    </span>
                  </span>
                </div>
              </div>

              <form
                onSubmit={(e) => void handleLinkEmail(e)}
                className="flex flex-col sm:flex-row gap-2.5 pt-1"
              >
                <input
                  type="email"
                  required
                  value={linkEmailInput}
                  onChange={(e) => setLinkEmailInput(e.target.value)}
                  placeholder="nama.petugas@garutkab.go.id"
                  className="flex-1 px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                />
                <button
                  type="submit"
                  disabled={linkLoading || !firebaseConnected}
                  className="px-4 py-2 bg-kemenkes-700 hover:bg-kemenkes-800 text-white text-xs font-semibold rounded-xl transition-colors flex items-center justify-center gap-1.5 shrink-0 disabled:opacity-50"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>
                    {linkLoading
                      ? 'Menyimpan...'
                      : hasLinkedEmail
                        ? 'Perbarui Email Tertaut'
                        : 'Tautkan Email'}
                  </span>
                </button>
              </form>

              {linkMsg && (
                <div
                  role="status"
                  className={`p-3 rounded-xl text-xs font-medium ${
                    linkMsg.type === 'ok'
                      ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                      : 'bg-red-50 border border-red-200 text-red-700'
                  }`}
                >
                  {linkMsg.text}
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* Profil Akun Petugas */}
          <div className="glass-panel rounded-2xl p-6 lg:p-7 space-y-4">
            <div className="flex items-center justify-between gap-3 pb-3.5 border-b border-kemenkes-900/10">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-kemenkes-50 border border-kemenkes-200 flex items-center justify-center text-kemenkes-700 shrink-0">
                  <UserCog className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-display text-base font-bold text-kemenkes-950">
                    {cfg.cardAccountTitle}
                  </h2>
                  {cfg.cardAccountSubtitle.trim() && (
                    <p className="text-xs text-slate-600 mt-0.5">
                      {cfg.cardAccountSubtitle}
                    </p>
                  )}
                </div>
              </div>
              <button
                type="submit"
                form="account-profile-form"
                disabled={accLoading}
                className="px-4 py-2 bg-kemenkes-700 hover:bg-kemenkes-800 text-white text-xs font-semibold rounded-xl transition-colors flex items-center gap-1.5 shadow-xs shrink-0 disabled:opacity-60"
              >
                <Save className="w-4 h-4" />
                <span>{accLoading ? 'Menyimpan...' : cfg.btnSaveAccount}</span>
              </button>
            </div>

            <form
              id="account-profile-form"
              onSubmit={(e) => void handleSaveAccount(e)}
              className="space-y-4 pt-1"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {isRs ? 'Username Login (Kode RS)' : 'Username Login (Kode Puskesmas)'}
                  </label>
                  <input
                    type="text"
                    required
                    value={accUsername}
                    onChange={(e) => setAccUsername(e.target.value)}
                    placeholder={isRs ? 'rs_slamet' : '1030607'}
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Email Kedinasan
                  </label>
                  <input
                    type="email"
                    value={accEmail}
                    onChange={(e) => setAccEmail(e.target.value)}
                    placeholder={isRs ? 'rs.slamet@garutkab.go.id' : 'pkm.1030607@garutkab.go.id'}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Lengkap Petugas <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={accName}
                  onChange={(e) => setAccName(e.target.value)}
                  placeholder="Nama Pengelola Program DBD"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    NIP Petugas
                  </label>
                  <input
                    type="text"
                    value={accNip}
                    onChange={(e) => setAccNip(e.target.value)}
                    placeholder="1990xxxxxxxxxxxxxx"
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    No. HP / WhatsApp Petugas
                  </label>
                  <input
                    type="text"
                    value={accPhone}
                    onChange={(e) => setAccPhone(e.target.value)}
                    placeholder="0812-xxxx-xxxx"
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                  />
                </div>
              </div>

              {accMsg && (
                <div
                  role="status"
                  className={`p-3 rounded-xl text-xs font-medium ${
                    accMsg.type === 'ok'
                      ? 'bg-kemenkes-50 border border-kemenkes-200 text-kemenkes-900'
                      : 'bg-red-50 border border-red-200 text-red-700'
                  }`}
                >
                  {accMsg.text}
                </div>
              )}
            </form>
          </div>

          {/* Ubah Kata Sandi */}
          <div className="glass-panel rounded-2xl p-6 lg:p-7 space-y-4">
            <div className="flex items-center justify-between gap-3 pb-3.5 border-b border-kemenkes-900/10">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-kemenkes-50 border border-kemenkes-200 flex items-center justify-center text-kemenkes-700 shrink-0">
                  <KeyRound className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-display text-base font-bold text-kemenkes-950">
                    {cfg.cardPasswordTitle}
                  </h2>
                  {cfg.cardPasswordSubtitle.trim() && (
                    <p className="text-xs text-slate-600 mt-0.5">
                      {cfg.cardPasswordSubtitle}
                    </p>
                  )}
                </div>
              </div>
              <button
                type="submit"
                form="password-change-form"
                disabled={pwLoading}
                className="px-4 py-2 bg-kemenkes-900 hover:bg-kemenkes-950 text-white text-xs font-semibold rounded-xl transition-colors flex items-center gap-1.5 shadow-xs shrink-0 disabled:opacity-60"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>{pwLoading ? 'Menyimpan...' : cfg.btnUpdatePassword}</span>
              </button>
            </div>

            <form
              id="password-change-form"
              onSubmit={(e) => void handleSavePassword(e)}
              className="space-y-4 pt-1"
            >
              {firebaseConnected && !hasPasswordProvider ? (
                <div className="p-3 rounded-xl bg-kemenkes-50/80 border border-kemenkes-200 text-xs text-kemenkes-900 leading-relaxed">
                  Akun Google Anda (<strong>{firebaseAuthEmail || accountSource.email}</strong>) belum memiliki kata sandi lokal. Buat kata sandi baru di bawah untuk mengaktifkan login menggunakan email/username &amp; kata sandi.
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Kata Sandi Saat Ini <span className="text-red-600">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type={showCurrentPw ? 'text' : 'password'}
                      required
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="Masukkan kata sandi saat ini"
                      className="w-full px-3 py-2 pr-10 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrentPw((v) => !v)}
                      aria-label="Tampilkan atau sembunyikan kata sandi saat ini"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-kemenkes-800"
                    >
                      {showCurrentPw ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Kata Sandi Baru <span className="text-red-600">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type={showNewPw ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Minimal 6 karakter"
                      className="w-full px-3 py-2 pr-10 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPw((v) => !v)}
                      aria-label="Tampilkan atau sembunyikan kata sandi baru"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-kemenkes-800"
                    >
                      {showNewPw ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Konfirmasi Sandi Baru <span className="text-red-600">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type={showConfirmPw ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Ulangi kata sandi baru"
                      className="w-full px-3 py-2 pr-10 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPw((v) => !v)}
                      aria-label="Tampilkan atau sembunyikan konfirmasi kata sandi"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-kemenkes-800"
                    >
                      {showConfirmPw ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {pwMsg && (
                <div
                  role="status"
                  className={`p-3 rounded-xl text-xs font-medium ${
                    pwMsg.type === 'ok'
                      ? 'bg-kemenkes-50 border border-kemenkes-200 text-kemenkes-900'
                      : 'bg-red-50 border border-red-200 text-red-700'
                  }`}
                >
                  {pwMsg.text}
                </div>
              )}
            </form>
          </div>
          </div>
        </section>
      )}

      {/* PAGE 3: WILAYAH KERJA */}
      {activePage === 'wilayah' && (
        <section
          aria-label="Halaman Wilayah Kerja"
          className="glass-panel rounded-2xl overflow-hidden relative z-30"
        >
          {/* Toolbar Header */}
            <div className="px-6 py-4 border-b border-kemenkes-900/10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-kemenkes-50 border border-kemenkes-200 flex items-center justify-center text-kemenkes-700 shrink-0">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-bold text-kemenkes-950">
                    {cfg.cardWilayahTitle} ({myKelurahan.length})
                  </h2>
                  {cfg.cardWilayahSubtitle.trim() && (
                    <p className="text-xs text-slate-600 mt-0.5">
                      {cfg.cardWilayahSubtitle}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={wilayahSearch}
                    onChange={(e) => setWilayahSearch(e.target.value)}
                    placeholder="Cari desa / kecamatan..."
                    className="pl-8 pr-3 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600 w-52"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleOpenAddWilayah}
                  className="px-4 py-2 bg-kemenkes-700 hover:bg-kemenkes-800 text-white text-xs font-semibold rounded-xl transition-colors flex items-center gap-1.5 shadow-xs whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  <span>{cfg.btnAddWilayah}</span>
                </button>
              </div>
            </div>

            {/* Bulk Selection Bar */}
            {selectedIds.length > 0 && (
              <div className="px-6 py-2.5 bg-kemenkes-50/90 border-b border-kemenkes-200 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs font-semibold text-kemenkes-900">
                  {selectedIds.length} wilayah dipilih
                </span>
                <div className="flex items-center gap-2">
                  {confirmBulkDelete ? (
                    <>
                      <span className="text-xs text-red-700 font-medium">
                        Hapus {selectedIds.length} wilayah dari daftar kerja?
                      </span>
                      <button
                        type="button"
                        onClick={handleConfirmBulkDelete}
                        className="px-3 py-1 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold rounded-lg"
                      >
                        Ya, Hapus
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmBulkDelete(false)}
                        className="px-3 py-1 bg-white border border-slate-300 text-slate-700 text-xs font-medium rounded-lg"
                      >
                        Batal
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => setConfirmBulkDelete(true)}
                        className="px-3 py-1 bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 text-xs font-semibold rounded-lg flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Hapus Terpilih</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedIds([])}
                        className="px-3 py-1 bg-white border border-slate-300 text-slate-600 text-xs font-medium rounded-lg"
                      >
                        Batal Pilih
                      </button>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* Add Wilayah Breakdown Form Panel */}
            {showAddWilayah && (
              <form
                onSubmit={handleSubmitAddWilayah}
                className="px-6 py-5 bg-kemenkes-50/60 border-b border-kemenkes-200 space-y-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-kemenkes-950">
                    {cfg.cardAddWilayahTitle}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowAddWilayah(false)}
                    aria-label="Tutup form tambah wilayah"
                    className="p-1.5 text-slate-500 hover:text-slate-800 rounded-lg hover:bg-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {/* 1. Provinsi */}
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Provinsi
                    </label>
                    <select
                      value={addProvinsi}
                      onChange={(e) => setAddProvinsi(e.target.value)}
                      className="w-full px-2.5 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                    >
                      {PROVINSI_OPTIONS.map((p) => (
                        <option key={p.code} value={p.name}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* 2. Kabupaten */}
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Kabupaten / Kota
                    </label>
                    <select
                      value={addKabId}
                      onChange={(e) => {
                        const nextKab = e.target.value;
                        setAddKabId(nextKab);
                        const firstKec = kecamatanList.find(
                          (k) => k.kabupatenKotaId === nextKab
                        );
                        setAddKecId(firstKec?.id ?? '');
                        setAddMasterKelId('');
                      }}
                      className="w-full px-2.5 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                    >
                      {kabupatenKotaList.map((k) => (
                        <option key={k.id} value={k.id}>
                          {k.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* 3. Kecamatan */}
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Kecamatan
                    </label>
                    <select
                      value={addKecId}
                      onChange={(e) => {
                        setAddKecId(e.target.value);
                        setAddMasterKelId('');
                      }}
                      className="w-full px-2.5 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                    >
                      {kecamatanList
                        .filter((k) => !addKabId || k.kabupatenKotaId === addKabId)
                        .map((k) => (
                          <option key={k.id} value={k.id}>
                            Kec. {k.name}
                          </option>
                        ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 items-end">
                  {/* 4. Nama Desa/Kelurahan (Select dari Data Master Wilayah - Jenis terkunci otomatis) */}
                  <div className="lg:col-span-2">
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Nama Desa / Kelurahan
                    </label>
                    <select
                      value={addMasterKelId}
                      onChange={(e) => {
                        const val = e.target.value;
                        setAddMasterKelId(val);
                        if (val !== '__NEW__') {
                          const found = kelurahanList.find((k) => k.id === val);
                          if (found) {
                            setAddJenis(found.jenis);
                            setAddPopulation(String(found.population ?? 0));
                            setAddSasaran(String(found.sasaran ?? 0));
                          }
                        }
                      }}
                      className="w-full px-2.5 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                    >
                      {kelurahanList
                        .filter(
                          (k) =>
                            (!addKabId || k.kabupatenKotaId === addKabId) &&
                            (!addKecId || k.kecamatanId === addKecId)
                        )
                        .map((kel) => (
                          <option key={kel.id} value={kel.id}>
                            {kel.code} - {kel.jenis} {kel.name}
                          </option>
                        ))}
                    </select>
                  </div>

                  {/* 5. Jenis (Locked / Read-Only Display conforming to official data) */}
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Jenis
                    </label>
                    <input
                      type="text"
                      readOnly
                      value={addJenis}
                      className="w-full px-2.5 py-2 text-xs font-semibold bg-slate-100 border border-slate-300 rounded-xl text-kemenkes-900 cursor-not-allowed"
                    />
                  </div>

                  {/* 6. Jumlah Penduduk */}
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Jumlah Penduduk (Jiwa)
                    </label>
                    <input
                      type="number"
                      min={0}
                      required
                      value={addPopulation}
                      onChange={(e) => setAddPopulation(e.target.value)}
                      className="w-full px-2.5 py-2 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowAddWilayah(false)}
                    className="px-4 py-2 text-xs font-medium bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 rounded-xl"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-semibold bg-kemenkes-700 hover:bg-kemenkes-800 text-white rounded-xl flex items-center gap-1.5 shadow-xs"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Simpan Wilayah Kerja</span>
                  </button>
                </div>
              </form>
            )}

            {/* Status Feedback */}
            {wilayahMsg && (
              <div
                role="status"
                className={`mx-6 mt-4 p-3 rounded-xl text-xs font-medium ${
                  wilayahMsg.type === 'ok'
                    ? 'bg-kemenkes-50 border border-kemenkes-200 text-kemenkes-900'
                    : 'bg-red-50 border border-red-200 text-red-700'
                }`}
              >
                {wilayahMsg.text}
              </div>
            )}

            {/* Table List Daftar Wilayah (Jenis placed right after Kode BPS, Sasaran column removed) */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-kemenkes-900/10 bg-kemenkes-50/80 text-xs font-semibold text-kemenkes-900">
                    <th className="py-3 pl-5 pr-2 w-10">
                      <input
                        type="checkbox"
                        checked={allFilteredSelected}
                        onChange={toggleSelectAll}
                        aria-label="Pilih semua wilayah"
                        className="w-4 h-4 rounded border-slate-300 text-kemenkes-700 focus:ring-kemenkes-600 cursor-pointer"
                      />
                    </th>
                    <th className="py-3 px-3 whitespace-nowrap">Kode BPS</th>
                    <th className="py-3 px-3 whitespace-nowrap">Jenis</th>
                    <th className="py-3 px-3 whitespace-nowrap">
                      Nama Desa / Kelurahan
                    </th>
                    <th className="py-3 px-3 whitespace-nowrap">Kecamatan</th>
                    <th className="py-3 px-3 whitespace-nowrap">Kabupaten</th>
                    <th className="py-3 px-3 whitespace-nowrap">Provinsi</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">
                      Penduduk (Jiwa)
                    </th>
                    <th className="py-3 px-3 text-center whitespace-nowrap w-20">
                      Edit
                    </th>
                    <th className="py-3 pl-3 pr-5 text-center whitespace-nowrap w-20">
                      Delete
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-kemenkes-900/8 text-xs sm:text-sm">
                  {filteredMyKelurahan.length === 0 ? (
                    <tr>
                      <td
                        colSpan={10}
                        className="py-10 px-4 text-center text-xs text-slate-500"
                      >
                        {myKelurahan.length === 0
                          ? `Belum ada Desa/Kelurahan terdaftar untuk ${isRs ? 'Rumah Sakit' : 'Puskesmas'} ini. Klik tombol "Tambah Wilayah" untuk memilih dari Data Master Wilayah.`
                          : 'Tidak ada Desa/Kelurahan yang cocok dengan pencarian Anda.'}
                      </td>
                    </tr>
                  ) : (
                    filteredMyKelurahan.map((kel) => {
                      const isChecked = selectedIds.includes(kel.id);
                      const isEditing = editingRowId === kel.id;
                      const isConfirmDelete = confirmDeleteId === kel.id;

                      const kabName =
                        kabMap.get(kel.kabupatenKotaId)?.name ?? 'Kabupaten Garut';
                      const kecName = kecMap.get(kel.kecamatanId)?.name ?? '-';
                      const provName = kel.provinsiName || PROVINSI_JABAR.name;

                      const editKecOptions = kecamatanList.filter(
                        (k) =>
                          !editDraft.kabupatenKotaId ||
                          k.kabupatenKotaId === editDraft.kabupatenKotaId
                      );
                      const editMasterKelOptions = kelurahanList.filter(
                        (k) =>
                          (!editDraft.kabupatenKotaId ||
                            k.kabupatenKotaId === editDraft.kabupatenKotaId) &&
                          (!editDraft.kecamatanId ||
                            k.kecamatanId === editDraft.kecamatanId)
                      );
                      const editMasterListWithCurrent = editMasterKelOptions.some(
                        (k) => k.id === kel.id
                      )
                        ? editMasterKelOptions
                        : editDraft.kecamatanId === kel.kecamatanId
                          ? [kel, ...editMasterKelOptions]
                          : editMasterKelOptions;

                      return (
                        <tr
                          key={kel.id}
                          className={`${
                            isChecked
                              ? 'bg-kemenkes-50/70'
                              : 'hover:bg-kemenkes-50/40'
                          } transition-colors`}
                        >
                          {/* 1. Check box */}
                          <td className="py-2.5 pl-5 pr-2">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => toggleSelectRow(kel.id)}
                              aria-label={`Pilih ${kel.jenis} ${kel.name}`}
                              className="w-4 h-4 rounded border-slate-300 text-kemenkes-700 focus:ring-kemenkes-600 cursor-pointer"
                            />
                          </td>

                          {/* 2. Kode BPS */}
                          <td className="py-2.5 px-3 font-mono text-xs text-slate-500 whitespace-nowrap">
                            {kel.code}
                          </td>

                          {/* 3. Jenis */}
                          <td className="py-2.5 px-3 whitespace-nowrap">
                            {isEditing ? (
                              <span className="inline-block px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 text-slate-800 border border-slate-300">
                                {editDraft.jenis} (Terkunci)
                              </span>
                            ) : (
                              <span
                                className={`inline-block px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                                  kel.jenis === 'Kelurahan'
                                    ? 'bg-sky-50 text-sky-800 border border-sky-200'
                                    : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                }`}
                              >
                                {kel.jenis}
                              </span>
                            )}
                          </td>

                          {/* 4. Nama Desa/Kelurahan (Hanya nama saja, contoh: Karangmulya, Jatisari) */}
                          <td className="py-2.5 px-3 font-medium text-kemenkes-950 whitespace-nowrap">
                            {isEditing ? (
                              <select
                                aria-label="Pilih Nama Desa atau Kelurahan"
                                value={editDraft.selectedMasterKelurahanId}
                                onChange={(e) => {
                                  const nextMasterId = e.target.value;
                                  const found = kelurahanList.find(
                                    (k) => k.id === nextMasterId
                                  );
                                  setEditDraft((d) => ({
                                    ...d,
                                    selectedMasterKelurahanId: nextMasterId,
                                    jenis: found ? found.jenis : d.jenis,
                                    sasaran:
                                      found !== undefined
                                        ? String(found.sasaran ?? 0)
                                        : d.sasaran,
                                    population:
                                      found !== undefined
                                        ? String(found.population ?? 0)
                                        : d.population,
                                  }));
                                }}
                                className="px-2 py-1 text-xs bg-white border border-kemenkes-500 rounded-lg focus:outline-none min-w-[150px]"
                              >
                                {editMasterListWithCurrent.length === 0 ? (
                                  <option value={kel.id}>
                                    {kel.name}
                                  </option>
                                ) : (
                                  editMasterListWithCurrent.map((m) => (
                                    <option key={m.id} value={m.id}>
                                      {m.name}
                                    </option>
                                  ))
                                )}
                              </select>
                            ) : (
                              <span className="font-semibold text-kemenkes-950">
                                {kel.name}
                              </span>
                            )}
                          </td>

                          {/* 5. Kecamatan */}
                          <td className="py-2.5 px-3 text-xs text-slate-700 whitespace-nowrap">
                            {isEditing ? (
                              <select
                                aria-label="Pilih Kecamatan"
                                value={editDraft.kecamatanId}
                                onChange={(e) => {
                                  const nextKecId = e.target.value;
                                  const firstKel = kelurahanList.find(
                                    (k) => k.kecamatanId === nextKecId
                                  );
                                  setEditDraft((d) => ({
                                    ...d,
                                    kecamatanId: nextKecId,
                                    selectedMasterKelurahanId:
                                      firstKel?.id ?? d.selectedMasterKelurahanId,
                                    jenis: firstKel ? firstKel.jenis : d.jenis,
                                    sasaran:
                                      firstKel !== undefined
                                        ? String(firstKel.sasaran ?? 0)
                                        : d.sasaran,
                                    population:
                                      firstKel !== undefined
                                        ? String(firstKel.population ?? 0)
                                        : d.population,
                                  }));
                                }}
                                className="px-2 py-1 text-xs bg-white border border-kemenkes-500 rounded-lg focus:outline-none"
                              >
                                {editKecOptions.map((kec) => (
                                  <option key={kec.id} value={kec.id}>
                                    Kec. {kec.name}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              `Kec. ${kecName}`
                            )}
                          </td>

                          {/* 6. Kabupaten */}
                          <td className="py-2.5 px-3 text-xs text-slate-700 whitespace-nowrap">
                            {isEditing ? (
                              <select
                                aria-label="Pilih Kabupaten"
                                value={editDraft.kabupatenKotaId}
                                onChange={(e) => {
                                  const nextKabId = e.target.value;
                                  const firstKec = kecamatanList.find(
                                    (k) => k.kabupatenKotaId === nextKabId
                                  );
                                  const nextKecId = firstKec?.id ?? '';
                                  const firstKel = kelurahanList.find(
                                    (k) =>
                                      k.kabupatenKotaId === nextKabId &&
                                      k.kecamatanId === nextKecId
                                  );
                                  setEditDraft((d) => ({
                                    ...d,
                                    kabupatenKotaId: nextKabId,
                                    kecamatanId: nextKecId,
                                    selectedMasterKelurahanId:
                                      firstKel?.id ?? d.selectedMasterKelurahanId,
                                    jenis: firstKel ? firstKel.jenis : d.jenis,
                                    sasaran:
                                      firstKel !== undefined
                                        ? String(firstKel.sasaran ?? 0)
                                        : d.sasaran,
                                    population:
                                      firstKel !== undefined
                                        ? String(firstKel.population ?? 0)
                                        : d.population,
                                  }));
                                }}
                                className="px-2 py-1 text-xs bg-white border border-kemenkes-500 rounded-lg focus:outline-none"
                              >
                                {kabupatenKotaList.map((kab) => (
                                  <option key={kab.id} value={kab.id}>
                                    {kab.name}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              kabName
                            )}
                          </td>

                          {/* 7. Provinsi */}
                          <td className="py-2.5 px-3 text-xs text-slate-700 whitespace-nowrap">
                            {isEditing ? (
                              <select
                                aria-label="Pilih Provinsi"
                                value={editDraft.provinsiName}
                                onChange={(e) =>
                                  setEditDraft((d) => ({
                                    ...d,
                                    provinsiName: e.target.value,
                                  }))
                                }
                                className="px-2 py-1 text-xs bg-white border border-kemenkes-500 rounded-lg focus:outline-none"
                              >
                                {PROVINSI_OPTIONS.map((p) => (
                                  <option key={p.code} value={p.name}>
                                    {p.name}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              provName
                            )}
                          </td>

                          {/* 8. Penduduk (Jiwa) */}
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                            {isEditing ? (
                              <input
                                type="number"
                                min={0}
                                aria-label="Jumlah Penduduk"
                                value={editDraft.population}
                                onChange={(e) =>
                                  setEditDraft((d) => ({
                                    ...d,
                                    population: e.target.value,
                                  }))
                                }
                                className="w-28 px-2 py-1 text-right text-xs bg-white border border-kemenkes-500 rounded-lg focus:outline-none"
                              />
                            ) : (
                              formatNumberId(kel.population)
                            )}
                          </td>

                          {/* 9. Tombol Edit */}
                          <td className="py-2.5 px-3 text-center whitespace-nowrap">
                            {isEditing ? (
                              <button
                                type="button"
                                onClick={() => handleSaveEditRow(kel.id)}
                                className="px-2.5 py-1 bg-kemenkes-700 hover:bg-kemenkes-800 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1 shadow-xs"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>Simpan</span>
                              </button>
                            ) : isConfirmDelete ? (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium rounded-lg"
                              >
                                Batal
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleStartEditRow(kel)}
                                title="Edit Wilayah Kerja"
                                className="px-2.5 py-1 bg-kemenkes-50 hover:bg-kemenkes-100 border border-kemenkes-200 text-kemenkes-800 text-xs font-medium rounded-lg inline-flex items-center gap-1 transition-colors"
                              >
                                <Pencil className="w-3 h-3" />
                                <span>Edit</span>
                              </button>
                            )}
                          </td>

                          {/* 10. Tombol Delete */}
                          <td className="py-2.5 pl-3 pr-5 text-center whitespace-nowrap">
                            {isEditing ? (
                              <button
                                type="button"
                                onClick={() => setEditingRowId(null)}
                                className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium rounded-lg inline-flex items-center gap-1"
                              >
                                <X className="w-3.5 h-3.5" />
                                <span>Batal</span>
                              </button>
                            ) : isConfirmDelete ? (
                              <button
                                type="button"
                                onClick={() => handleConfirmDeleteRow(kel)}
                                className="px-2.5 py-1 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold rounded-lg shadow-xs"
                              >
                                Hapus
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingRowId(null);
                                  setConfirmDeleteId(kel.id);
                                }}
                                title="Hapus dari Wilayah Kerja"
                                className="px-2.5 py-1 bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 text-xs font-medium rounded-lg inline-flex items-center gap-1 transition-colors"
                              >
                                <Trash2 className="w-3 h-3" />
                                <span>Delete</span>
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
        </section>
      )}
    </div>
  );
}
