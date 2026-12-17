import { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Cloud,
  CloudOff,
  Eye,
  EyeOff,
  KeyRound,
  Mail,
  MapPin,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Shield,
  ShieldCheck,
  Stethoscope,
  Trash2,
  UserCog,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  DinkesPageSettings,
  KabupatenKota,
  Kecamatan,
  Kelurahan,
  MasterSubMenu,
  Puskesmas,
  UserAccount,
  UserRole,
} from '../types/dbd';
import { formatNumberId } from '../utils/epidemiology';
import { DEFAULT_DINKES_PAGE_SETTINGS } from '../utils/themeRegistry';

interface MasterDataViewProps {
  activeSubMenu: MasterSubMenu;
  currentAccountId?: string;
  currentUser?: UserAccount | null;
  rawAccount?: UserAccount | null;
  firebaseConnected?: boolean;
  isFirebaseAdmin?: boolean;
  firebaseAuthEmail?: string | null;
  cloudSynced?: boolean;
  syncError?: string | null;
  hasLinkedEmail?: boolean;
  hasPasswordProvider?: boolean;
  onConnectGoogleAdmin?: () => Promise<{ ok: boolean; error?: string }>;
  onRetryCloudSync?: () => Promise<void> | void;
  onLinkEmail?: (
    email: string
  ) => Promise<{ ok: boolean; message?: string; error?: string }>;
  onUpdateOwnAccountProfile?: (payload: {
    name: string;
    username?: string;
    email: string;
    nip: string;
    phone: string;
  }) => Promise<{ ok: boolean; error?: string }> | { ok: boolean; error?: string };
  onChangeOwnPassword?: (payload: {
    currentPassword: string;
    newPassword: string;
  }) => Promise<{ ok: boolean; error?: string }> | { ok: boolean; error?: string };
  accounts: UserAccount[];
  kabupatenKotaList: KabupatenKota[];
  kecamatanList: Kecamatan[];
  puskesmasList: Puskesmas[];
  kelurahanList: Kelurahan[];
  dinkesSettings?: DinkesPageSettings;
  onChangeSubMenu?: (subMenu: MasterSubMenu) => void;
  onUpdateKabupatenPopulation: (kabupatenKotaId: string, population: number) => void;
  onUpdatePopulation: (kecamatanId: string, population: number) => void;
  onUpdateKelurahanPopulation: (kelurahanId: string, population: number) => void;
  onUpdateKelurahan: (
    kelurahanId: string,
    payload: {
      jenis?: 'Desa' | 'Kelurahan';
      puskesmasId?: string;
      population?: number;
      sasaran?: number;
    }
  ) => { ok: boolean; error?: string };
  onDeleteKelurahan: (kelurahanId: string) => { ok: boolean; error?: string };
  onAddKecamatan: (payload: {
    kabupatenKotaId: string;
    name: string;
    code?: string;
    population: number;
  }) => { ok: boolean; error?: string; created?: Kecamatan };
  onAddKelurahan: (payload: {
    kabupatenKotaId: string;
    kecamatanId: string;
    puskesmasId: string;
    name: string;
    jenis: 'Desa' | 'Kelurahan';
    code?: string;
    population: number;
    sasaran?: number;
  }) => { ok: boolean; error?: string; created?: Kelurahan };
  onAddAccount: (account: Omit<UserAccount, 'id'>) => { ok: boolean; error?: string };
  onUpdateAccount: (
    accountId: string,
    payload: {
      name: string;
      username?: string;
      email: string;
      password?: string;
      role: UserRole;
      unitName?: string;
      puskesmasId?: string;
      nip: string;
      phone: string;
    }
  ) => Promise<{ ok: boolean; error?: string }> | { ok: boolean; error?: string };
  onDeleteAccounts: (
    accountIds: string[]
  ) => { ok: boolean; deletedCount: number; error?: string };
  onResetDemoData: () => void;
}

type WilayahTab = 'garut_doc' | 'kabupaten' | 'kecamatan' | 'kelurahan';
type AccountPageTab = 'self' | UserRole;

const ACCOUNT_ROWS_PER_PAGE = 25;

export function MasterDataView({
  activeSubMenu,
  currentAccountId,
  currentUser,
  rawAccount,
  firebaseConnected = false,
  isFirebaseAdmin = false,
  firebaseAuthEmail = null,
  cloudSynced = false,
  syncError = null,
  hasLinkedEmail = false,
  hasPasswordProvider = true,
  onConnectGoogleAdmin,
  onRetryCloudSync,
  onLinkEmail,
  onUpdateOwnAccountProfile,
  onChangeOwnPassword,
  accounts,
  kabupatenKotaList,
  kecamatanList,
  puskesmasList,
  kelurahanList,
  dinkesSettings = DEFAULT_DINKES_PAGE_SETTINGS,
  onChangeSubMenu,
  onUpdateKabupatenPopulation,
  onUpdatePopulation,
  onUpdateKelurahanPopulation,
  onUpdateKelurahan,
  onDeleteKelurahan,
  onAddKecamatan,
  onAddKelurahan,
  onAddAccount,
  onUpdateAccount,
  onDeleteAccounts,
  onResetDemoData,
}: MasterDataViewProps) {
  const [activeWilayahTab, setActiveWilayahTab] = useState<WilayahTab>('garut_doc');
  const [docSearch, setDocSearch] = useState('');
  const [expandedKecIds, setExpandedKecIds] = useState<Set<string>>(() => {
    const first = kecamatanList[0]?.id;
    return first ? new Set([first]) : new Set();
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [filterKabId, setFilterKabId] = useState<string>('ALL');
  const [filterKecId, setFilterKecId] = useState<string>('ALL');

  const [editingPopId, setEditingPopId] = useState<string | null>(null);
  const [popDraft, setPopDraft] = useState<string>('');

  // Add Kecamatan state
  const [newKecKabId, setNewKecKabId] = useState(kabupatenKotaList[0]?.id || '');
  const [newKecName, setNewKecName] = useState('');
  const [newKecPop, setNewKecPop] = useState('65000');
  const [kecMsg, setKecMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  // Add Desa/Kelurahan state
  const defaultKabId = kabupatenKotaList[0]?.id || '';
  const defaultKecId =
    kecamatanList.find((k) => k.kabupatenKotaId === defaultKabId)?.id ||
    kecamatanList[0]?.id ||
    '';
  const defaultPkmId =
    puskesmasList.find((p) => p.kecamatanId === defaultKecId)?.id ||
    puskesmasList[0]?.id ||
    '';

  const [newKelKabId, setNewKelKabId] = useState(defaultKabId);
  const [newKelKecId, setNewKelKecId] = useState(defaultKecId);
  const [newKelPkmId, setNewKelPkmId] = useState(defaultPkmId);
  const [newKelJenis, setNewKelJenis] = useState<'Desa' | 'Kelurahan'>('Desa');
  const [newKelName, setNewKelName] = useState('');
  const [newKelPop, setNewKelPop] = useState('14500');
  const [newKelSasaran, setNewKelSasaran] = useState('0');
  const [kelMsg, setKelMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  // Kelurahan inline edit & delete state
  const [editingKelId, setEditingKelId] = useState<string | null>(null);
  const [kelEditDraft, setKelEditDraft] = useState<{
    jenis: 'Desa' | 'Kelurahan';
    puskesmasId: string;
    sasaran: string;
    population: string;
  }>({
    jenis: 'Desa',
    puskesmasId: '',
    sasaran: '0',
    population: '0',
  });
  const [confirmDeleteKelId, setConfirmDeleteKelId] = useState<string | null>(null);

  // Data Akun state
  const [activeAccountPage, setActiveAccountPage] = useState<AccountPageTab>('dinkes');
  const ownAccount = useMemo(
    () =>
      rawAccount ??
      currentUser ??
      accounts.find((a) => a.id === currentAccountId) ??
      null,
    [rawAccount, currentUser, accounts, currentAccountId]
  );

  // Cloud Sync, Penautan Email & Profil Akun Aktif state
  const [linkEmailInput, setLinkEmailInput] = useState(ownAccount?.email || '');
  const [linkLoading, setLinkLoading] = useState(false);
  const [googleAuthLoading, setGoogleAuthLoading] = useState(false);
  const [retrySyncLoading, setRetrySyncLoading] = useState(false);
  const [linkMsg, setLinkMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  const [ownName, setOwnName] = useState(ownAccount?.name || '');
  const [ownUsername, setOwnUsername] = useState(ownAccount?.username || '');
  const [ownEmail, setOwnEmail] = useState(ownAccount?.email || '');
  const [ownNip, setOwnNip] = useState(ownAccount?.nip || '-');
  const [ownPhone, setOwnPhone] = useState(ownAccount?.phone || '-');
  const [ownAccLoading, setOwnAccLoading] = useState(false);
  const [ownAccMsg, setOwnAccMsg] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [pwLoading, setPwLoading] = useState(false);
  const [pwMsg, setPwMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  useEffect(() => {
    if (!ownAccount) return;
    setOwnName(ownAccount.name || '');
    setOwnUsername(ownAccount.username || '');
    setOwnEmail(ownAccount.email || '');
    setLinkEmailInput(ownAccount.email || '');
    setOwnNip(ownAccount.nip || '-');
    setOwnPhone(ownAccount.phone || '-');
  }, [
    ownAccount?.id,
    ownAccount?.name,
    ownAccount?.username,
    ownAccount?.email,
    ownAccount?.nip,
    ownAccount?.phone,
  ]);

  const [accountPageByRole, setAccountPageByRole] = useState<Record<UserRole, number>>({
    dinkes: 1,
    puskesmas: 1,
    rumah_sakit: 1,
  });
  const [accSearch, setAccSearch] = useState('');
  const [addAccountModalRole, setAddAccountModalRole] = useState<UserRole | null>(null);
  const [newRole, setNewRole] = useState<UserRole>('puskesmas');
  const [newUnitDinkes, setNewUnitDinkes] = useState('Dinas Kesehatan Kabupaten Garut');
  const [newName, setNewName] = useState('');
  const [newUsername, setNewUsername] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPasswordDraft, setNewPasswordDraft] = useState('Puskesmas2026');
  const [newNip, setNewNip] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newPkmId, setNewPkmId] = useState(puskesmasList[0]?.id || '');
  const [accountMsg, setAccountMsg] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  const pkmOnlyList = useMemo(
    () => puskesmasList.filter((p) => p.facilityType !== 'rs_klinik'),
    [puskesmasList]
  );
  const rsOnlyList = useMemo(
    () => puskesmasList.filter((p) => p.facilityType === 'rs_klinik'),
    [puskesmasList]
  );

  const openAddAccountModal = (role: UserRole) => {
    setNewRole(role);
    setAddAccountModalRole(role);
    setNewPkmId(
      role === 'rumah_sakit' ? rsOnlyList[0]?.id || '' : pkmOnlyList[0]?.id || ''
    );
    setNewPasswordDraft(
      role === 'rumah_sakit'
        ? 'RumahSakit2026'
        : role === 'puskesmas'
          ? 'Puskesmas2026'
          : 'Dinkes2026'
    );
    setAccountMsg(null);
  };

  // Checkbox selection (separated per role table)
  const [selectedDinkesIds, setSelectedDinkesIds] = useState<Set<string>>(new Set());
  const [selectedPkmIds, setSelectedPkmIds] = useState<Set<string>>(new Set());
  const [selectedRsIds, setSelectedRsIds] = useState<Set<string>>(new Set());
  const [confirmBulkTarget, setConfirmBulkTarget] = useState<UserRole | null>(null);
  const [confirmDeleteAccId, setConfirmDeleteAccId] = useState<string | null>(null);

  // Edit account modal state
  const [editingAccount, setEditingAccount] = useState<UserAccount | null>(null);
  const [editDraft, setEditDraft] = useState<{
    name: string;
    username: string;
    email: string;
    password: string;
    role: UserRole;
    unitName: string;
    puskesmasId: string;
    nip: string;
    phone: string;
  }>({
    name: '',
    username: '',
    email: '',
    password: '',
    role: 'puskesmas',
    unitName: '',
    puskesmasId: '',
    nip: '',
    phone: '',
  });
  const [editAccountErr, setEditAccountErr] = useState<string | null>(null);
  const [editAccountSaving, setEditAccountSaving] = useState(false);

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

  const kelurahanByKecMap = useMemo(() => {
    const map = new Map<string, Kelurahan[]>();
    kelurahanList.forEach((kel) => {
      const list = map.get(kel.kecamatanId) ?? [];
      list.push(kel);
      map.set(kel.kecamatanId, list);
    });
    return map;
  }, [kelurahanList]);

  const handleSavePop = (level: 'kabupaten' | 'kecamatan' | 'kelurahan', id: string) => {
    const val = Number(popDraft);
    if (!Number.isNaN(val) && val >= 500) {
      if (level === 'kabupaten') onUpdateKabupatenPopulation(id, val);
      else if (level === 'kecamatan') onUpdatePopulation(id, val);
      else onUpdateKelurahanPopulation(id, val);
    }
    setEditingPopId(null);
  };

  const handleCreateKecamatan = (e: React.FormEvent) => {
    e.preventDefault();
    setKecMsg(null);
    const res = onAddKecamatan({
      kabupatenKotaId: newKecKabId,
      name: newKecName,
      population: Number(newKecPop) || 50000,
    });
    if (res.ok && res.created) {
      setKecMsg({
        type: 'ok',
        text: `Kecamatan "${res.created.name}" (${res.created.code}) berhasil ditambahkan.`,
      });
      setNewKecName('');
    } else {
      setKecMsg({ type: 'err', text: res.error || 'Gagal menambah Kecamatan.' });
    }
  };

  const handleCreateKelurahan = (e: React.FormEvent) => {
    e.preventDefault();
    setKelMsg(null);
    const res = onAddKelurahan({
      kabupatenKotaId: newKelKabId,
      kecamatanId: newKelKecId,
      puskesmasId: newKelPkmId,
      name: newKelName,
      jenis: newKelJenis,
      population: Number(newKelPop) || 0,
      sasaran: Number(newKelSasaran) || 0,
    });
    if (res.ok && res.created) {
      setKelMsg({
        type: 'ok',
        text: `${res.created.jenis} "${res.created.name}" (${res.created.code}) berhasil ditambahkan.`,
      });
      setNewKelName('');
    } else {
      setKelMsg({ type: 'err', text: res.error || 'Gagal menambah Desa/Kelurahan.' });
    }
  };

  const handleCreateAccount = (e: React.FormEvent) => {
    e.preventDefault();
    setAccountMsg(null);

    if (newRole === 'puskesmas' || newRole === 'rumah_sakit') {
      const pkm = puskesmasList.find((p) => p.id === newPkmId);
      if (!pkm) {
        setAccountMsg({
          type: 'err',
          text:
            newRole === 'rumah_sakit'
              ? 'Pilih unit Rumah Sakit terlebih dahulu.'
              : 'Pilih unit Puskesmas terlebih dahulu.',
        });
        return;
      }
      const res = onAddAccount({
        name: newName.trim(),
        username: newUsername.trim() || undefined,
        email: newEmail.trim(),
        password: newPasswordDraft,
        role: newRole,
        unitName: pkm.name,
        puskesmasId: pkm.id,
        kecamatanId: pkm.kecamatanId,
        kabupatenKotaId: pkm.kabupatenKotaId,
        nip: newNip.trim() || '-',
        phone: newPhone.trim() || '-',
      });

      if (res.ok) {
        setAccountMsg({
          type: 'ok',
          text: `Akun petugas untuk ${pkm.name} berhasil ditambahkan.`,
        });
        setNewName('');
        setNewUsername('');
        setNewEmail('');
        setNewNip('');
        setNewPhone('');
        setAddAccountModalRole(null);
      } else {
        setAccountMsg({ type: 'err', text: res.error || 'Gagal menambah akun.' });
      }
      return;
    }

    const cleanUnit = newUnitDinkes.trim() || 'Dinas Kesehatan Kabupaten Garut';
    const res = onAddAccount({
      name: newName.trim(),
      username: newUsername.trim() || undefined,
      email: newEmail.trim(),
      password: newPasswordDraft,
      role: 'dinkes',
      unitName: cleanUnit,
      kabupatenKotaId: kabupatenKotaList[0]?.id,
      nip: newNip.trim() || '-',
      phone: newPhone.trim() || '-',
    });

    if (res.ok) {
      setAccountMsg({
        type: 'ok',
        text: `Akun Dinkes "${newName.trim()}" berhasil ditambahkan.`,
      });
      setNewName('');
      setNewUsername('');
      setNewEmail('');
      setNewNip('');
      setNewPhone('');
      setAddAccountModalRole(null);
    } else {
      setAccountMsg({ type: 'err', text: res.error || 'Gagal menambah akun.' });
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
        setOwnEmail(linkEmailInput.trim().toLowerCase());
        setLinkMsg({
          type: 'ok',
          text:
            res.message ||
            'Alamat email berhasil ditautkan ke profil Cloud Firestore.',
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

  const handleSaveOwnAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onUpdateOwnAccountProfile) return;
    setOwnAccMsg(null);
    setOwnAccLoading(true);
    try {
      const res = await onUpdateOwnAccountProfile({
        name: ownName,
        username: ownUsername,
        email: ownEmail,
        nip: ownNip,
        phone: ownPhone,
      });
      if (res.ok) {
        setOwnAccMsg({
          type: 'ok',
          text: 'Profil akun administrator berhasil diperbarui.',
        });
      } else {
        setOwnAccMsg({
          type: 'err',
          text: res.error || 'Gagal memperbarui profil akun.',
        });
      }
    } finally {
      setOwnAccLoading(false);
    }
  };

  const handleChangeOwnPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onChangeOwnPassword) return;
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
      const res = await onChangeOwnPassword({
        currentPassword,
        newPassword,
      });
      if (res.ok) {
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        setPwMsg({
          type: 'ok',
          text: 'Kata sandi akun berhasil diperbarui.',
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

  const openEditAccountModal = (acc: UserAccount) => {
    setEditAccountErr(null);
    setConfirmDeleteAccId(null);
    setEditingAccount(acc);
    setEditDraft({
      name: acc.name,
      username: acc.username || '',
      email: acc.email,
      password: '',
      role: acc.role,
      unitName: acc.unitName,
      puskesmasId: acc.puskesmasId || puskesmasList[0]?.id || '',
      nip: acc.nip === '-' ? '' : acc.nip,
      phone: acc.phone === '-' ? '' : acc.phone,
    });
  };

  const handleSaveEditAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAccount) return;
    setEditAccountErr(null);
    setEditAccountSaving(true);
    try {
      const res = await onUpdateAccount(editingAccount.id, {
        name: editDraft.name,
        username: editDraft.username,
        email: editDraft.email,
        password: editDraft.password,
        role: editDraft.role,
        unitName: editDraft.unitName,
        puskesmasId: editDraft.puskesmasId,
        nip: editDraft.nip,
        phone: editDraft.phone,
      });
      if (res.ok) {
        setEditingAccount(null);
        setActiveAccountPage(editDraft.role);
        setAccountMsg({
          type: 'ok',
          text: `Akun "${editDraft.name.trim()}" berhasil diperbarui.`,
        });
      } else {
        setEditAccountErr(res.error || 'Gagal memperbarui akun.');
      }
    } finally {
      setEditAccountSaving(false);
    }
  };

  const handleDeleteSingleAccount = (acc: UserAccount) => {
    const res = onDeleteAccounts([acc.id]);
    setConfirmDeleteAccId(null);
    if (res.ok) {
      setSelectedDinkesIds((prev) => {
        const next = new Set(prev);
        next.delete(acc.id);
        return next;
      });
      setSelectedPkmIds((prev) => {
        const next = new Set(prev);
        next.delete(acc.id);
        return next;
      });
      setSelectedRsIds((prev) => {
        const next = new Set(prev);
        next.delete(acc.id);
        return next;
      });
      setAccountMsg({
        type: 'ok',
        text: `Akun "${acc.name}" berhasil dihapus.`,
      });
    } else {
      setAccountMsg({
        type: 'err',
        text: res.error || 'Gagal menghapus akun.',
      });
    }
  };

  const handleBulkDelete = (role: UserRole) => {
    const sourceSet =
      role === 'dinkes'
        ? selectedDinkesIds
        : role === 'rumah_sakit'
          ? selectedRsIds
          : selectedPkmIds;
    const ids = Array.from(sourceSet);
    const res = onDeleteAccounts(ids);
    setConfirmBulkTarget(null);
    if (res.ok) {
      if (role === 'dinkes') setSelectedDinkesIds(new Set());
      else if (role === 'rumah_sakit') setSelectedRsIds(new Set());
      else setSelectedPkmIds(new Set());
      const roleText =
        role === 'dinkes'
          ? 'Dinkes'
          : role === 'rumah_sakit'
            ? 'Rumah Sakit'
            : 'Puskesmas';
      setAccountMsg({
        type: 'ok',
        text: `${res.deletedCount} akun ${roleText} berhasil dihapus.`,
      });
    } else {
      setAccountMsg({
        type: 'err',
        text: res.error || 'Gagal menghapus akun terpilih.',
      });
    }
  };

  // Filtered lists for Master Wilayah
  const q = searchQuery.trim().toLowerCase();

  const filteredKab = useMemo(() => {
    return kabupatenKotaList.filter((k) => {
      if (!q) return true;
      return k.name.toLowerCase().includes(q) || k.code.toLowerCase().includes(q);
    });
  }, [kabupatenKotaList, q]);

  const filteredKec = useMemo(() => {
    return kecamatanList.filter((k) => {
      if (filterKabId !== 'ALL' && k.kabupatenKotaId !== filterKabId) return false;
      if (!q) return true;
      const kabName = kabMap.get(k.kabupatenKotaId)?.name.toLowerCase() ?? '';
      return (
        k.name.toLowerCase().includes(q) ||
        k.code.toLowerCase().includes(q) ||
        kabName.includes(q)
      );
    });
  }, [kecamatanList, filterKabId, q, kabMap]);

  const filteredKel = useMemo(() => {
    return kelurahanList.filter((kel) => {
      if (filterKabId !== 'ALL' && kel.kabupatenKotaId !== filterKabId) return false;
      if (filterKecId !== 'ALL' && kel.kecamatanId !== filterKecId) return false;
      if (!q) return true;
      const kecName = kecMap.get(kel.kecamatanId)?.name.toLowerCase() ?? '';
      const kabName = kabMap.get(kel.kabupatenKotaId)?.name.toLowerCase() ?? '';
      return (
        kel.name.toLowerCase().includes(q) ||
        kel.code.toLowerCase().includes(q) ||
        kecName.includes(q) ||
        kabName.includes(q)
      );
    });
  }, [kelurahanList, filterKabId, filterKecId, q, kecMap, kabMap]);

  const docFilteredKecamatan = useMemo(() => {
    const term = docSearch.trim().toLowerCase();
    if (!term) return kecamatanList;
    return kecamatanList.filter((kec) => {
      if (
        kec.name.toLowerCase().includes(term) ||
        kec.code.toLowerCase().includes(term)
      ) {
        return true;
      }
      const villages = kelurahanByKecMap.get(kec.id) ?? [];
      return villages.some(
        (v) =>
          v.name.toLowerCase().includes(term) ||
          v.code.toLowerCase().includes(term) ||
          v.jenis.toLowerCase().includes(term)
      );
    });
  }, [kecamatanList, kelurahanByKecMap, docSearch]);

  const toggleKecAccordion = (kecId: string) => {
    setExpandedKecIds((prev) => {
      const next = new Set(prev);
      if (next.has(kecId)) next.delete(kecId);
      else next.add(kecId);
      return next;
    });
  };

  const expandAllKec = () => {
    setExpandedKecIds(new Set(docFilteredKecamatan.map((k) => k.id)));
  };

  const collapseAllKec = () => {
    setExpandedKecIds(new Set());
  };

  // Separated Accounts Lists
  const filteredDinkesAccounts = useMemo(() => {
    const aq = accSearch.trim().toLowerCase();
    return accounts.filter((acc) => {
      if (acc.role !== 'dinkes') return false;
      if (!aq) return true;
      return `${acc.name} ${acc.username || ''} ${acc.email} ${acc.unitName} ${acc.nip}`
        .toLowerCase()
        .includes(aq);
    });
  }, [accounts, accSearch]);

  const filteredPuskesmasAccounts = useMemo(() => {
    const aq = accSearch.trim().toLowerCase();
    return accounts.filter((acc) => {
      if (acc.role !== 'puskesmas') return false;
      if (!aq) return true;
      return `${acc.name} ${acc.username || ''} ${acc.email} ${acc.unitName} ${acc.nip}`
        .toLowerCase()
        .includes(aq);
    });
  }, [accounts, accSearch]);

  const filteredRsAccounts = useMemo(() => {
    const aq = accSearch.trim().toLowerCase();
    return accounts.filter((acc) => {
      if (acc.role !== 'rumah_sakit') return false;
      if (!aq) return true;
      return `${acc.name} ${acc.username || ''} ${acc.email} ${acc.unitName} ${acc.nip}`
        .toLowerCase()
        .includes(aq);
    });
  }, [accounts, accSearch]);

  const totalDinkesCount = useMemo(
    () => accounts.filter((a) => a.role === 'dinkes').length,
    [accounts]
  );
  const totalPuskesmasCount = useMemo(
    () => accounts.filter((a) => a.role === 'puskesmas').length,
    [accounts]
  );
  const totalRsCount = useMemo(
    () => accounts.filter((a) => a.role === 'rumah_sakit').length,
    [accounts]
  );

  const renderAccountTable = ({
    role,
    title,
    rows,
    selectedIds,
    onChangeSelected,
  }: {
    role: UserRole;
    title: string;
    rows: UserAccount[];
    selectedIds: Set<string>;
    onChangeSelected: (next: Set<string>) => void;
  }) => {
    const totalRows = rows.length;
    const totalPages = Math.max(1, Math.ceil(totalRows / ACCOUNT_ROWS_PER_PAGE));
    const currentPage = Math.min(Math.max(1, accountPageByRole[role] || 1), totalPages);
    const startIdx = (currentPage - 1) * ACCOUNT_ROWS_PER_PAGE;
    const pagedRows = rows.slice(startIdx, startIdx + ACCOUNT_ROWS_PER_PAGE);

    const setRolePage = (nextPage: number) => {
      const clamped = Math.min(Math.max(1, nextPage), totalPages);
      setConfirmBulkTarget(null);
      setConfirmDeleteAccId(null);
      setAccountPageByRole((prev) => ({ ...prev, [role]: clamped }));
    };

    const selectableIds = pagedRows
      .filter((r) => r.id !== currentAccountId)
      .map((r) => r.id);
    const allSelected =
      selectableIds.length > 0 && selectableIds.every((id) => selectedIds.has(id));
    const selectedCount = rows.filter((r) => selectedIds.has(r.id)).length;
    const isConfirmingBulk = confirmBulkTarget === role;

    const toggleAll = () => {
      if (allSelected) {
        const next = new Set(selectedIds);
        selectableIds.forEach((id) => next.delete(id));
        onChangeSelected(next);
      } else {
        const next = new Set(selectedIds);
        selectableIds.forEach((id) => next.add(id));
        onChangeSelected(next);
      }
    };

    const toggleOne = (id: string) => {
      if (id === currentAccountId) return;
      const next = new Set(selectedIds);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      onChangeSelected(next);
    };

    return (
      <div className="glass-panel rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-kemenkes-900/10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            {role === 'dinkes' ? (
              <Shield className="w-4 h-4 text-kemenkes-700 shrink-0" />
            ) : role === 'rumah_sakit' ? (
              <Stethoscope className="w-4 h-4 text-kemenkes-700 shrink-0" />
            ) : (
              <Building2 className="w-4 h-4 text-kemenkes-700 shrink-0" />
            )}
            <h2 className="font-display text-base font-bold text-kemenkes-950">
              {title} ({rows.length})
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => openAddAccountModal(role)}
              className="px-3.5 py-1.5 text-xs font-semibold bg-kemenkes-700 hover:bg-kemenkes-800 text-white rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow-xs"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>
                Tambah Akun{' '}
                {role === 'dinkes'
                  ? 'Dinkes'
                  : role === 'rumah_sakit'
                    ? 'Rumah Sakit'
                    : 'Puskesmas'}
              </span>
            </button>

            {selectedCount > 0 && (
              <div className="flex items-center gap-2">
                {isConfirmingBulk ? (
                  <>
                    <span className="text-xs font-semibold text-red-700">
                      Hapus {selectedCount} akun terpilih?
                    </span>
                    <button
                      type="button"
                      onClick={() => handleBulkDelete(role)}
                      className="px-3 py-1.5 text-xs font-semibold bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors whitespace-nowrap shrink-0"
                    >
                      Ya, Hapus
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmBulkTarget(null)}
                      className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
                    >
                      Batal
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmBulkTarget(role)}
                    className="px-3 py-1.5 text-xs font-semibold bg-red-50 border border-red-200 text-red-700 hover:bg-red-100 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Hapus Terpilih ({selectedCount})</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-kemenkes-50">
              <tr className="border-b border-kemenkes-900/10 text-xs font-semibold text-kemenkes-900">
                <th className="py-2.5 pl-4 pr-2 w-10">
                  <input
                    type="checkbox"
                    aria-label={`Pilih semua ${title}`}
                    checked={allSelected}
                    disabled={selectableIds.length === 0}
                    onChange={toggleAll}
                    className="w-4 h-4 rounded border-slate-300 text-kemenkes-700 focus:ring-kemenkes-600 cursor-pointer disabled:opacity-40"
                  />
                </th>
                <th className="py-2.5 px-2 w-14 text-center">No Urut</th>
                <th className="py-2.5 px-3">Username</th>
                <th className="py-2.5 px-3">Nama Petugas</th>
                <th className="py-2.5 px-3">Unit Kerja</th>
                <th className="py-2.5 px-3">Email Login</th>
                <th className="py-2.5 px-3">NIP &amp; Telepon</th>
                <th className="py-2.5 pl-3 pr-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-kemenkes-900/8 text-xs sm:text-sm">
              {pagedRows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-xs text-slate-500">
                    Tidak ada akun yang cocok.
                  </td>
                </tr>
              ) : (
                pagedRows.map((acc, idx) => {
                  const isSelf = acc.id === currentAccountId;
                  const isChecked = selectedIds.has(acc.id);
                  const isConfirmDelete = confirmDeleteAccId === acc.id;

                  return (
                    <tr
                      key={acc.id}
                      className={`hover:bg-kemenkes-50/40 ${
                        isChecked ? 'bg-kemenkes-50/70' : ''
                      }`}
                    >
                      <td className="py-2.5 pl-4 pr-2">
                        <input
                          type="checkbox"
                          aria-label={`Pilih akun ${acc.name}`}
                          checked={isChecked}
                          disabled={isSelf}
                          title={
                            isSelf
                              ? 'Akun sedang aktif digunakan'
                              : `Pilih ${acc.name}`
                          }
                          onChange={() => toggleOne(acc.id)}
                          className="w-4 h-4 rounded border-slate-300 text-kemenkes-700 focus:ring-kemenkes-600 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                        />
                      </td>
                      <td className="py-2.5 px-2 text-center font-mono tabular-nums text-xs text-slate-600 font-semibold">
                        {startIdx + idx + 1}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-xs font-bold text-kemenkes-800 whitespace-nowrap">
                        {acc.username || '-'}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="font-medium text-kemenkes-950">{acc.name}</div>
                        {isSelf && (
                          <div className="text-[11px] font-semibold text-emerald-700">
                            Sesi Aktif
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-xs text-slate-800">
                        {acc.unitName}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-xs text-slate-700">
                        {acc.email}
                      </td>
                      <td className="py-2.5 px-3 font-mono tabular-nums text-xs text-slate-600">
                        <div>{acc.nip || '-'}</div>
                        <div className="text-[11px] text-slate-500">
                          {acc.phone || '-'}
                        </div>
                      </td>
                      <td className="py-2.5 pl-3 pr-4 text-right whitespace-nowrap">
                        {isConfirmDelete ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleDeleteSingleAccount(acc)}
                              className="px-2.5 py-1 text-xs font-semibold bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors whitespace-nowrap shrink-0"
                            >
                              Hapus
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteAccId(null)}
                              className="px-2.5 py-1 text-xs font-medium bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
                            >
                              Batal
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditAccountModal(acc)}
                              className="px-2.5 py-1 text-xs font-medium bg-white border border-kemenkes-200 text-kemenkes-900 hover:bg-kemenkes-50 rounded-lg transition-colors inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                            >
                              <Pencil className="w-3 h-3" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              disabled={isSelf}
                              onClick={() => setConfirmDeleteAccId(acc.id)}
                              title={
                                isSelf
                                  ? 'Akun aktif tidak dapat dihapus'
                                  : `Hapus ${acc.name}`
                              }
                              className="px-2.5 py-1 text-xs font-medium bg-white border border-red-200 text-red-700 hover:bg-red-50 rounded-lg transition-colors inline-flex items-center gap-1 whitespace-nowrap shrink-0 disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>Hapus</span>
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="px-6 py-3.5 border-t border-kemenkes-900/10 bg-kemenkes-50/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-slate-600">
              Menampilkan{' '}
              <span className="font-mono tabular-nums font-semibold text-kemenkes-950">
                {startIdx + 1}–{Math.min(startIdx + ACCOUNT_ROWS_PER_PAGE, totalRows)}
              </span>{' '}
              dari{' '}
              <span className="font-mono tabular-nums font-semibold text-kemenkes-950">
                {totalRows}
              </span>{' '}
              akun (maks. {ACCOUNT_ROWS_PER_PAGE} baris/halaman)
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setRolePage(currentPage - 1)}
                className="px-2.5 py-1.5 text-xs font-medium bg-white border border-kemenkes-200 text-kemenkes-900 hover:bg-kemenkes-50 rounded-lg transition-colors inline-flex items-center gap-1 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Sebelumnya</span>
              </button>

              {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => {
                const isActivePage = pageNum === currentPage;
                return (
                  <button
                    key={pageNum}
                    type="button"
                    onClick={() => setRolePage(pageNum)}
                    aria-current={isActivePage ? 'page' : undefined}
                    className={`min-w-8 h-8 px-2 text-xs font-mono tabular-nums font-semibold rounded-lg transition-colors border ${
                      isActivePage
                        ? 'bg-kemenkes-700 text-white border-kemenkes-800 shadow-xs'
                        : 'bg-white border-kemenkes-200 text-kemenkes-900 hover:bg-kemenkes-50'
                    }`}
                  >
                    {pageNum}
                  </button>
                );
              })}

              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setRolePage(currentPage + 1)}
                className="px-2.5 py-1.5 text-xs font-medium bg-white border border-kemenkes-200 text-kemenkes-900 hover:bg-kemenkes-50 rounded-lg transition-colors inline-flex items-center gap-1 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <span>Berikutnya</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-kemenkes-950 tracking-tight">
            {activeSubMenu === 'wilayah' ? 'Master Wilayah' : 'Data Akun'}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {onChangeSubMenu && (
            <div className="inline-flex items-center gap-1 p-1 bg-kemenkes-100/75 rounded-xl border border-kemenkes-200">
              <button
                type="button"
                onClick={() => onChangeSubMenu('wilayah')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                  activeSubMenu === 'wilayah'
                    ? 'bg-white text-kemenkes-950 shadow-xs'
                    : 'text-slate-600 hover:text-kemenkes-900'
                }`}
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>Master Wilayah</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeSubMenu('akun')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                  activeSubMenu === 'akun'
                    ? 'bg-white text-kemenkes-950 shadow-xs'
                    : 'text-slate-600 hover:text-kemenkes-900'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Data Akun</span>
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={onResetDemoData}
            className="px-3.5 py-2 text-xs font-medium bg-white border border-kemenkes-200 text-kemenkes-900 hover:bg-kemenkes-50 rounded-xl transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{dinkesSettings.masterResetBtn}</span>
          </button>
        </div>
      </div>

      {/* =================================================================== */}
      {/* SUB-MENU 1: MASTER WILAYAH                                          */}
      {/* =================================================================== */}
      {activeSubMenu === 'wilayah' && (
        <div className="space-y-6">
          {/* Ringkasan Hierarki Wilayah */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="glass-panel rounded-2xl p-4">
              <div className="text-xs font-semibold text-slate-600">
                {dinkesSettings.masterStat1Title}
              </div>
              <div className="mt-1 font-display text-base font-bold text-kemenkes-950">
                Provinsi Jawa Barat
              </div>
              <div className="text-[11px] font-mono text-kemenkes-700 mt-0.5">
                Kode Wilayah: 32
              </div>
            </div>
            <div className="glass-panel rounded-2xl p-4">
              <div className="text-xs font-semibold text-slate-600">
                {dinkesSettings.masterStat2Title}
              </div>
              <div className="mt-1 font-mono tabular-nums text-2xl font-bold text-kemenkes-950">
                {kabupatenKotaList.length}
              </div>
              <div className="text-[11px] text-slate-600">
                {kabupatenKotaList.filter((k) => k.type === 'Kabupaten').length} Kabupaten ·{' '}
                {kabupatenKotaList.filter((k) => k.type === 'Kota').length} Kota
              </div>
            </div>
            <div className="glass-panel rounded-2xl p-4">
              <div className="text-xs font-semibold text-slate-600">
                {dinkesSettings.masterStat3Title}
              </div>
              <div className="mt-1 font-mono tabular-nums text-2xl font-bold text-kemenkes-950">
                {kecamatanList.length}
              </div>
              <div className="text-[11px] text-slate-600">
                Wilayah Kabupaten Garut
              </div>
            </div>
            <div className="glass-panel rounded-2xl p-4">
              <div className="text-xs font-semibold text-slate-600">
                {dinkesSettings.masterStat4Title}
              </div>
              <div className="mt-1 font-mono tabular-nums text-2xl font-bold text-kemenkes-700">
                {kelurahanList.length}
              </div>
              <div className="text-[11px] text-slate-600">
                {kelurahanList.filter((k) => k.jenis === 'Desa').length} Desa ·{' '}
                {kelurahanList.filter((k) => k.jenis === 'Kelurahan').length} Kelurahan
              </div>
            </div>
          </div>

          {/* Mode Switcher Wilayah + Search/Filter */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-kemenkes-100/75 rounded-xl border border-kemenkes-200">
              {[
                {
                  id: 'garut_doc' as WilayahTab,
                  label: 'Daftar Kecamatan & Desa/Kelurahan',
                },
                {
                  id: 'kabupaten' as WilayahTab,
                  label: `Kab / Kota (${kabupatenKotaList.length})`,
                },
                {
                  id: 'kecamatan' as WilayahTab,
                  label: `Kecamatan (${kecamatanList.length})`,
                },
                {
                  id: 'kelurahan' as WilayahTab,
                  label: `Desa / Kelurahan (${kelurahanList.length})`,
                },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveWilayahTab(tab.id);
                    setEditingPopId(null);
                  }}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                    activeWilayahTab === tab.id
                      ? 'bg-white text-kemenkes-950 shadow-xs'
                      : 'text-slate-600 hover:text-kemenkes-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {activeWilayahTab !== 'garut_doc' && (
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari kode / nama wilayah..."
                    className="pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600 w-48"
                  />
                </div>

                {activeWilayahTab !== 'kabupaten' && (
                  <select
                    aria-label="Filter kabupaten atau kota"
                    value={filterKabId}
                    onChange={(e) => {
                      setFilterKabId(e.target.value);
                      setFilterKecId('ALL');
                    }}
                    className="px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                  >
                    <option value="ALL">
                      Semua Kab/Kota ({kabupatenKotaList.length})
                    </option>
                    {kabupatenKotaList.map((k) => (
                      <option key={k.id} value={k.id}>
                        {k.name}
                      </option>
                    ))}
                  </select>
                )}

                {activeWilayahTab === 'kelurahan' && (
                  <select
                    aria-label="Filter kecamatan"
                    value={filterKecId}
                    onChange={(e) => setFilterKecId(e.target.value)}
                    className="px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                  >
                    <option value="ALL">Semua Kecamatan</option>
                    {(filterKabId === 'ALL'
                      ? kecamatanList
                      : kecamatanList.filter((k) => k.kabupatenKotaId === filterKabId)
                    ).map((k) => (
                      <option key={k.id} value={k.id}>
                        {k.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            )}
          </div>

          {/* TAB 0: LIST DROPDOWN KECAMATAN & DESA/KELURAHAN */}
          {activeWilayahTab === 'garut_doc' && (
            <div className="glass-panel rounded-2xl overflow-hidden">
              <div className="px-6 py-4 border-b border-kemenkes-900/10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-base font-bold text-kemenkes-950">
                    {dinkesSettings.masterRincianTitle} ({docFilteredKecamatan.length} Kecamatan)
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={docSearch}
                      onChange={(e) => setDocSearch(e.target.value)}
                      placeholder="Cari Kecamatan atau Desa/Kelurahan..."
                      className="pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600 w-full sm:w-64 shadow-xs"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={expandAllKec}
                    className="px-3 py-1.5 text-xs font-medium bg-white border border-kemenkes-200 text-kemenkes-900 hover:bg-kemenkes-50 rounded-xl transition-colors whitespace-nowrap shrink-0"
                  >
                    Buka Semua
                  </button>
                  <button
                    type="button"
                    onClick={collapseAllKec}
                    className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 rounded-xl transition-colors whitespace-nowrap shrink-0"
                  >
                    Tutup Semua
                  </button>
                </div>
              </div>

              {kelMsg && (
                <div className="px-6 pt-3">
                  <div
                    className={`p-2.5 rounded-xl text-xs font-medium flex items-center justify-between ${
                      kelMsg.type === 'ok'
                        ? 'bg-kemenkes-50 border border-kemenkes-200 text-kemenkes-900'
                        : 'bg-red-50 border border-red-200 text-red-700'
                    }`}
                  >
                    <span>{kelMsg.text}</span>
                    <button
                      type="button"
                      onClick={() => setKelMsg(null)}
                      className="text-slate-500 hover:text-slate-800 ml-3"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}

              <div className="p-4 sm:p-6 space-y-2.5 max-h-[680px] overflow-y-auto">
                {docFilteredKecamatan.length === 0 ? (
                  <div className="py-10 text-center text-xs text-slate-500">
                    Tidak ada wilayah yang cocok dengan pencarian &quot;{docSearch}&quot;.
                  </div>
                ) : (
                  docFilteredKecamatan.map((kec, kecIdx) => {
                    const allVillages = kelurahanByKecMap.get(kec.id) ?? [];
                    const term = docSearch.trim().toLowerCase();
                    const visibleVillages = term
                      ? allVillages.filter(
                          (v) =>
                            kec.name.toLowerCase().includes(term) ||
                            kec.code.toLowerCase().includes(term) ||
                            v.name.toLowerCase().includes(term) ||
                            v.code.toLowerCase().includes(term) ||
                            v.jenis.toLowerCase().includes(term)
                        )
                      : allVillages;

                    const isOpen = Boolean(term) || expandedKecIds.has(kec.id);

                    return (
                      <div
                        key={kec.id}
                        className="rounded-xl border border-kemenkes-900/12 bg-white overflow-hidden"
                      >
                        <button
                          type="button"
                          aria-expanded={isOpen}
                          onClick={() => toggleKecAccordion(kec.id)}
                          className={`w-full px-4 py-3 flex items-center justify-between gap-3 text-left transition-colors ${
                            isOpen
                              ? 'bg-kemenkes-50/85 border-b border-kemenkes-900/10'
                              : 'hover:bg-kemenkes-50/45'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="w-7 text-center font-mono tabular-nums text-xs font-semibold text-slate-500 shrink-0">
                              {kecIdx + 1}
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-kemenkes-100 text-kemenkes-900 font-mono text-xs font-semibold shrink-0">
                              {kec.code}
                            </span>
                            <span className="font-display text-sm font-bold text-kemenkes-950 truncate">
                              Kec. {kec.name}
                            </span>
                          </div>

                          <div className="flex items-center gap-3 sm:gap-5 shrink-0">
                            <span className="text-xs font-mono tabular-nums text-slate-700 hidden sm:inline">
                              {allVillages.length} Desa/Kel.
                            </span>
                            <span className="text-xs font-mono tabular-nums text-slate-600 hidden md:inline">
                              {formatNumberId(kec.population)} Jiwa
                            </span>
                            <ChevronDown
                              className={`w-4 h-4 text-kemenkes-700 transition-transform duration-200 ${
                                isOpen ? 'rotate-180' : ''
                              }`}
                            />
                          </div>
                        </button>

                        {isOpen && (
                          <div className="overflow-x-auto">
                            {visibleVillages.length === 0 ? (
                              <div className="px-6 py-4 text-xs text-slate-500">
                                Belum ada Desa/Kelurahan terdaftar pada kecamatan ini.
                              </div>
                            ) : (
                              <table className="w-full text-left border-collapse">
                                <thead>
                                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-700">
                                    <th className="py-2 px-4 w-12 text-center">No</th>
                                    <th className="py-2 px-3">Kode BPS</th>
                                    <th className="py-2 px-3">Jenis</th>
                                    <th className="py-2 px-3">Nama Desa / Kelurahan</th>
                                    <th className="py-2 px-3">Puskesmas Pembina</th>
                                    <th className="py-2 px-3 text-right">Sasaran</th>
                                    <th className="py-2 px-3 text-right">Penduduk</th>
                                    <th className="py-2 px-4 text-right">Aksi</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                                  {visibleVillages.map((kel, vIdx) => {
                                    const isEditing = editingKelId === kel.id;
                                    const isConfirmDelete = confirmDeleteKelId === kel.id;
                                    const pkmName =
                                      pkmMap.get(kel.puskesmasId)?.name ?? 'Belum ditetapkan';

                                    return (
                                      <tr
                                        key={kel.id}
                                        className="hover:bg-kemenkes-50/35"
                                      >
                                        <td className="py-2 px-4 text-center font-mono tabular-nums text-xs text-slate-500">
                                          {vIdx + 1}
                                        </td>
                                        <td className="py-2 px-3 font-mono text-xs text-slate-600 whitespace-nowrap">
                                          {kel.code}
                                        </td>
                                        <td className="py-2 px-3 text-xs whitespace-nowrap">
                                          {isEditing ? (
                                            <select
                                              value={kelEditDraft.jenis}
                                              onChange={(e) =>
                                                setKelEditDraft((d) => ({
                                                  ...d,
                                                  jenis: e.target.value as
                                                    | 'Desa'
                                                    | 'Kelurahan',
                                                }))
                                              }
                                              className="px-2 py-1 text-xs bg-white border border-kemenkes-600 rounded-lg focus:outline-none"
                                            >
                                              <option value="Desa">Desa</option>
                                              <option value="Kelurahan">Kelurahan</option>
                                            </select>
                                          ) : (
                                            <span
                                              className={`inline-block px-2 py-0.5 rounded text-[11px] font-semibold ${
                                                kel.jenis === 'Kelurahan'
                                                  ? 'bg-sky-50 text-sky-900 border border-sky-200'
                                                  : 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                                              }`}
                                            >
                                              {kel.jenis}
                                            </span>
                                          )}
                                        </td>
                                        <td className="py-2 px-3 font-medium text-kemenkes-950">
                                          {kel.name}
                                        </td>
                                        <td className="py-2 px-3 text-xs text-slate-700">
                                          {isEditing ? (
                                            <select
                                              value={kelEditDraft.puskesmasId}
                                              onChange={(e) =>
                                                setKelEditDraft((d) => ({
                                                  ...d,
                                                  puskesmasId: e.target.value,
                                                }))
                                              }
                                              className="px-2 py-1 text-xs bg-white border border-kemenkes-600 rounded-lg focus:outline-none max-w-[180px]"
                                            >
                                              <option value="">
                                                -- Belum ditetapkan --
                                              </option>
                                              {puskesmasList.map((p) => (
                                                <option key={p.id} value={p.id}>
                                                  {p.name}
                                                </option>
                                              ))}
                                            </select>
                                          ) : (
                                            <span
                                              className={
                                                kel.puskesmasId ? '' : 'text-amber-700'
                                              }
                                            >
                                              {pkmName}
                                            </span>
                                          )}
                                        </td>
                                        <td className="py-2 px-3 text-right font-mono tabular-nums text-xs">
                                          {isEditing ? (
                                            <input
                                              type="number"
                                              min={0}
                                              value={kelEditDraft.sasaran}
                                              onChange={(e) =>
                                                setKelEditDraft((d) => ({
                                                  ...d,
                                                  sasaran: e.target.value,
                                                }))
                                              }
                                              className="w-20 px-2 py-1 text-right text-xs border border-kemenkes-600 rounded-lg focus:outline-none"
                                            />
                                          ) : (
                                            formatNumberId(kel.sasaran ?? 0)
                                          )}
                                        </td>
                                        <td className="py-2 px-3 text-right font-mono tabular-nums text-xs">
                                          {isEditing ? (
                                            <input
                                              type="number"
                                              min={0}
                                              value={kelEditDraft.population}
                                              onChange={(e) =>
                                                setKelEditDraft((d) => ({
                                                  ...d,
                                                  population: e.target.value,
                                                }))
                                              }
                                              className="w-24 px-2 py-1 text-right text-xs border border-kemenkes-600 rounded-lg focus:outline-none"
                                            />
                                          ) : (
                                            formatNumberId(kel.population)
                                          )}
                                        </td>
                                        <td className="py-2 px-4 text-right whitespace-nowrap">
                                          {isEditing ? (
                                            <div className="inline-flex items-center gap-2">
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  const res = onUpdateKelurahan(kel.id, {
                                                    jenis: kelEditDraft.jenis,
                                                    puskesmasId: kelEditDraft.puskesmasId,
                                                    sasaran:
                                                      Number(kelEditDraft.sasaran) || 0,
                                                    population:
                                                      Number(kelEditDraft.population) || 0,
                                                  });
                                                  if (res.ok) {
                                                    setEditingKelId(null);
                                                    setKelMsg({
                                                      type: 'ok',
                                                      text: `${kelEditDraft.jenis} "${kel.name}" berhasil diperbarui.`,
                                                    });
                                                  } else {
                                                    setKelMsg({
                                                      type: 'err',
                                                      text:
                                                        res.error ||
                                                        'Gagal memperbarui data.',
                                                    });
                                                  }
                                                }}
                                                className="text-xs font-semibold text-kemenkes-700 hover:underline"
                                              >
                                                Simpan
                                              </button>
                                              <button
                                                type="button"
                                                onClick={() => setEditingKelId(null)}
                                                className="text-xs text-slate-500 hover:underline"
                                              >
                                                Batal
                                              </button>
                                            </div>
                                          ) : isConfirmDelete ? (
                                            <div className="inline-flex items-center gap-2">
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  const res = onDeleteKelurahan(kel.id);
                                                  setConfirmDeleteKelId(null);
                                                  if (res.ok) {
                                                    setKelMsg({
                                                      type: 'ok',
                                                      text: `${kel.jenis} "${kel.name}" berhasil dihapus.`,
                                                    });
                                                  } else {
                                                    setKelMsg({
                                                      type: 'err',
                                                      text:
                                                        res.error ||
                                                        'Gagal menghapus data.',
                                                    });
                                                  }
                                                }}
                                                className="text-xs font-semibold text-red-600 hover:underline"
                                              >
                                                Hapus
                                              </button>
                                              <button
                                                type="button"
                                                onClick={() => setConfirmDeleteKelId(null)}
                                                className="text-xs text-slate-500 hover:underline"
                                              >
                                                Batal
                                              </button>
                                            </div>
                                          ) : (
                                            <div className="inline-flex items-center gap-2">
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  setConfirmDeleteKelId(null);
                                                  setEditingKelId(kel.id);
                                                  setKelEditDraft({
                                                    jenis: kel.jenis,
                                                    puskesmasId: kel.puskesmasId || '',
                                                    sasaran: String(kel.sasaran ?? 0),
                                                    population: String(kel.population ?? 0),
                                                  });
                                                }}
                                                className="text-xs font-medium text-slate-600 hover:text-kemenkes-800"
                                              >
                                                Ubah
                                              </button>
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  setEditingKelId(null);
                                                  setConfirmDeleteKelId(kel.id);
                                                }}
                                                className="text-xs font-medium text-red-600 hover:text-red-800"
                                              >
                                                Hapus
                                              </button>
                                            </div>
                                          )}
                                        </td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* TAB 1: KABUPATEN / KOTA */}
          {activeWilayahTab === 'kabupaten' && (
            <div className="glass-panel rounded-2xl overflow-hidden">
              <div className="px-6 py-4 border-b border-kemenkes-900/10 flex items-center justify-between gap-4">
                <h2 className="font-display text-base font-bold text-kemenkes-950 flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-kemenkes-700" />
                  <span>
                    {dinkesSettings.masterKabTitle} ({kabupatenKotaList.length})
                  </span>
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-kemenkes-900/10 bg-kemenkes-50/75 text-xs font-semibold text-kemenkes-900">
                      <th className="py-2.5 px-4">Kode BPS</th>
                      <th className="py-2.5 px-3">Kabupaten / Kota</th>
                      <th className="py-2.5 px-3">Tipe</th>
                      <th className="py-2.5 px-3 text-right">Kec.</th>
                      <th className="py-2.5 px-3 text-right">Desa/Kel.</th>
                      <th className="py-2.5 px-3 text-right">Penduduk (Jiwa)</th>
                      <th className="py-2.5 px-4 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-kemenkes-900/8 text-sm">
                    {filteredKab.map((kab) => {
                      const isEditing = editingPopId === kab.id;
                      const kecCount = kecamatanList.filter(
                        (k) => k.kabupatenKotaId === kab.id
                      ).length;
                      const kelCount = kelurahanList.filter(
                        (k) => k.kabupatenKotaId === kab.id
                      ).length;

                      return (
                        <tr key={kab.id} className="hover:bg-kemenkes-50/40">
                          <td className="py-2.5 px-4 font-mono text-xs text-slate-500">
                            {kab.code}
                          </td>
                          <td className="py-2.5 px-3 font-medium text-kemenkes-950">
                            {kab.name}
                          </td>
                          <td className="py-2.5 px-3 text-xs text-slate-600">
                            {kab.type}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-slate-700">
                            {kecCount}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-slate-700">
                            {kelCount}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                            {isEditing ? (
                              <input
                                type="number"
                                min={1000}
                                value={popDraft}
                                onChange={(e) => setPopDraft(e.target.value)}
                                className="w-36 px-2 py-1 text-right text-sm border border-kemenkes-600 rounded-lg focus:outline-none"
                              />
                            ) : (
                              formatNumberId(kab.population)
                            )}
                          </td>
                          <td className="py-2.5 px-4 text-right whitespace-nowrap">
                            {isEditing ? (
                              <button
                                type="button"
                                onClick={() => handleSavePop('kabupaten', kab.id)}
                                className="text-xs font-semibold text-kemenkes-700 hover:underline"
                              >
                                Simpan
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingPopId(kab.id);
                                  setPopDraft(String(kab.population));
                                }}
                                className="text-xs font-medium text-slate-600 hover:text-kemenkes-800"
                              >
                                Ubah
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 2: KECAMATAN */}
          {activeWilayahTab === 'kecamatan' && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
              <div className="xl:col-span-4 glass-panel rounded-2xl p-6 space-y-4">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-kemenkes-700" />
                  <h2 className="font-display text-base font-bold text-kemenkes-950">
                    {dinkesSettings.masterKecAddTitle}
                  </h2>
                </div>

                <form onSubmit={handleCreateKecamatan} className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Kabupaten / Kota
                    </label>
                    <select
                      value={newKecKabId}
                      onChange={(e) => setNewKecKabId(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                    >
                      {kabupatenKotaList.map((k) => (
                        <option key={k.id} value={k.id}>
                          {k.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Nama Kecamatan
                    </label>
                    <input
                      type="text"
                      required
                      value={newKecName}
                      onChange={(e) => setNewKecName(e.target.value)}
                      placeholder="Contoh: Jatinangor"
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Proyeksi Penduduk (Jiwa)
                    </label>
                    <input
                      type="number"
                      min={1000}
                      required
                      value={newKecPop}
                      onChange={(e) => setNewKecPop(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                    />
                  </div>
                  {kecMsg && (
                    <div
                      className={`p-2.5 rounded-xl text-xs font-medium ${
                        kecMsg.type === 'ok'
                          ? 'bg-kemenkes-50 border border-kemenkes-200 text-kemenkes-900'
                          : 'bg-red-50 border border-red-200 text-red-700'
                      }`}
                    >
                      {kecMsg.text}
                    </div>
                  )}
                  <button
                    type="submit"
                    className="w-full py-2.5 px-4 bg-kemenkes-700 hover:bg-kemenkes-800 text-white text-sm font-semibold rounded-xl transition-colors flex items-center justify-center gap-2 shadow-xs"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Simpan Kecamatan</span>
                  </button>
                </form>
              </div>

              <div className="xl:col-span-8 glass-panel rounded-2xl overflow-hidden">
                <div className="px-6 py-4 border-b border-kemenkes-900/10">
                  <h2 className="font-display text-base font-bold text-kemenkes-950">
                    {dinkesSettings.masterKecListTitle} ({filteredKec.length})
                  </h2>
                </div>
                <div className="overflow-x-auto max-h-[540px]">
                  <table className="w-full text-left border-collapse">
                    <thead className="sticky top-0 z-10 bg-kemenkes-50">
                      <tr className="border-b border-kemenkes-900/10 text-xs font-semibold text-kemenkes-900">
                        <th className="py-2.5 px-4">Kode</th>
                        <th className="py-2.5 px-3">Kecamatan</th>
                        <th className="py-2.5 px-3">Kabupaten / Kota</th>
                        <th className="py-2.5 px-3 text-right">Desa/Kel.</th>
                        <th className="py-2.5 px-3 text-right">Penduduk</th>
                        <th className="py-2.5 px-4 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-kemenkes-900/8 text-sm">
                      {filteredKec.map((k) => {
                        const isEditing = editingPopId === k.id;
                        const kabName = kabMap.get(k.kabupatenKotaId)?.name ?? '-';
                        const kelCount = (kelurahanByKecMap.get(k.id) ?? []).length;
                        return (
                          <tr key={k.id} className="hover:bg-kemenkes-50/40">
                            <td className="py-2.5 px-4 font-mono text-xs text-slate-500">
                              {k.code}
                            </td>
                            <td className="py-2.5 px-3 font-medium text-kemenkes-950">
                              {k.name}
                            </td>
                            <td className="py-2.5 px-3 text-xs text-slate-600">
                              {kabName}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-slate-700">
                              {kelCount}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                              {isEditing ? (
                                <input
                                  type="number"
                                  min={1000}
                                  value={popDraft}
                                  onChange={(e) => setPopDraft(e.target.value)}
                                  className="w-28 px-2 py-1 text-right text-sm border border-kemenkes-600 rounded-lg focus:outline-none"
                                />
                              ) : (
                                formatNumberId(k.population)
                              )}
                            </td>
                            <td className="py-2.5 px-4 text-right whitespace-nowrap">
                              {isEditing ? (
                                <button
                                  type="button"
                                  onClick={() => handleSavePop('kecamatan', k.id)}
                                  className="text-xs font-semibold text-kemenkes-700 hover:underline"
                                >
                                  Simpan
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingPopId(k.id);
                                    setPopDraft(String(k.population));
                                  }}
                                  className="text-xs font-medium text-slate-600 hover:text-kemenkes-800"
                                >
                                  Ubah
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: DESA / KELURAHAN */}
          {activeWilayahTab === 'kelurahan' && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
              <div className="xl:col-span-4 glass-panel rounded-2xl p-6 space-y-4">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-kemenkes-700" />
                  <h2 className="font-display text-base font-bold text-kemenkes-950">
                    {dinkesSettings.masterKelAddTitle}
                  </h2>
                </div>

                <form onSubmit={handleCreateKelurahan} className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Kabupaten / Kota
                    </label>
                    <select
                      value={newKelKabId}
                      onChange={(e) => {
                        const kabId = e.target.value;
                        setNewKelKabId(kabId);
                        const firstKec = kecamatanList.find(
                          (k) => k.kabupatenKotaId === kabId
                        );
                        const kecId = firstKec?.id ?? '';
                        setNewKelKecId(kecId);
                        const firstPkm =
                          puskesmasList.find((p) => p.kecamatanId === kecId) ??
                          puskesmasList.find((p) => p.kabupatenKotaId === kabId);
                        setNewKelPkmId(firstPkm?.id ?? '');
                      }}
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                    >
                      {kabupatenKotaList.map((k) => (
                        <option key={k.id} value={k.id}>
                          {k.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Kecamatan
                    </label>
                    <select
                      value={newKelKecId}
                      onChange={(e) => {
                        const kecId = e.target.value;
                        setNewKelKecId(kecId);
                        const pkm =
                          puskesmasList.find((p) => p.kecamatanId === kecId) ??
                          puskesmasList.find((p) => p.kabupatenKotaId === newKelKabId);
                        if (pkm) setNewKelPkmId(pkm.id);
                      }}
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                    >
                      {kecamatanList
                        .filter((k) => k.kabupatenKotaId === newKelKabId)
                        .map((k) => (
                          <option key={k.id} value={k.id}>
                            {k.name}
                          </option>
                        ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Puskesmas Pembina
                    </label>
                    <select
                      value={newKelPkmId}
                      onChange={(e) => setNewKelPkmId(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                    >
                      <option value="">-- Belum ditetapkan --</option>
                      {puskesmasList
                        .filter((p) => p.kabupatenKotaId === newKelKabId)
                        .map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-3 gap-2.5">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Jenis
                      </label>
                      <select
                        value={newKelJenis}
                        onChange={(e) =>
                          setNewKelJenis(e.target.value as 'Desa' | 'Kelurahan')
                        }
                        className="w-full px-2.5 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                      >
                        <option value="Desa">Desa</option>
                        <option value="Kelurahan">Kelurahan</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Sasaran
                      </label>
                      <input
                        type="number"
                        min={0}
                        required
                        value={newKelSasaran}
                        onChange={(e) => setNewKelSasaran(e.target.value)}
                        className="w-full px-2.5 py-2 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Penduduk
                      </label>
                      <input
                        type="number"
                        min={0}
                        required
                        value={newKelPop}
                        onChange={(e) => setNewKelPop(e.target.value)}
                        className="w-full px-2.5 py-2 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Nama {newKelJenis}
                    </label>
                    <input
                      type="text"
                      required
                      value={newKelName}
                      onChange={(e) => setNewKelName(e.target.value)}
                      placeholder="Contoh: Cibeusi"
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                    />
                  </div>
                  {kelMsg && (
                    <div
                      className={`p-2.5 rounded-xl text-xs font-medium ${
                        kelMsg.type === 'ok'
                          ? 'bg-kemenkes-50 border border-kemenkes-200 text-kemenkes-900'
                          : 'bg-red-50 border border-red-200 text-red-700'
                      }`}
                    >
                      {kelMsg.text}
                    </div>
                  )}
                  <button
                    type="submit"
                    className="w-full py-2.5 px-4 bg-kemenkes-700 hover:bg-kemenkes-800 text-white text-sm font-semibold rounded-xl transition-colors flex items-center justify-center gap-2 shadow-xs"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Simpan Desa / Kelurahan</span>
                  </button>
                </form>
              </div>

              <div className="xl:col-span-8 glass-panel rounded-2xl overflow-hidden">
                <div className="px-6 py-4 border-b border-kemenkes-900/10">
                  <h2 className="font-display text-base font-bold text-kemenkes-950">
                    {dinkesSettings.masterKelListTitle} ({filteredKel.length})
                  </h2>
                </div>
                <div className="overflow-x-auto max-h-[560px]">
                  <table className="w-full text-left border-collapse">
                    <thead className="sticky top-0 z-10 bg-kemenkes-50">
                      <tr className="border-b border-kemenkes-900/10 text-xs font-semibold text-kemenkes-900">
                        <th className="py-2.5 px-4">Kode</th>
                        <th className="py-2.5 px-3">Jenis</th>
                        <th className="py-2.5 px-3">Desa / Kelurahan</th>
                        <th className="py-2.5 px-3">Kecamatan · Kab/Kota</th>
                        <th className="py-2.5 px-3">Puskesmas Pembina</th>
                        <th className="py-2.5 px-3 text-right">Sasaran</th>
                        <th className="py-2.5 px-3 text-right">Penduduk</th>
                        <th className="py-2.5 px-4 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-kemenkes-900/8 text-xs sm:text-sm">
                      {filteredKel.map((kel) => {
                        const isEditing = editingKelId === kel.id;
                        const isConfirmDelete = confirmDeleteKelId === kel.id;
                        const kecName = kecMap.get(kel.kecamatanId)?.name ?? '-';
                        const kabName = kabMap.get(kel.kabupatenKotaId)?.name ?? '-';
                        const pkmName =
                          pkmMap.get(kel.puskesmasId)?.name ?? 'Belum ditetapkan';

                        return (
                          <tr key={kel.id} className="hover:bg-kemenkes-50/40">
                            <td className="py-2.5 px-4 font-mono text-xs text-slate-500 whitespace-nowrap">
                              {kel.code}
                            </td>
                            <td className="py-2.5 px-3 text-xs whitespace-nowrap">
                              {isEditing ? (
                                <select
                                  value={kelEditDraft.jenis}
                                  onChange={(e) =>
                                    setKelEditDraft((d) => ({
                                      ...d,
                                      jenis: e.target.value as 'Desa' | 'Kelurahan',
                                    }))
                                  }
                                  className="px-2 py-1 text-xs bg-white border border-kemenkes-600 rounded-lg focus:outline-none"
                                >
                                  <option value="Desa">Desa</option>
                                  <option value="Kelurahan">Kelurahan</option>
                                </select>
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
                            <td className="py-2.5 px-3">
                              <div className="font-medium text-kemenkes-950">
                                {kel.name}
                              </div>
                            </td>
                            <td className="py-2.5 px-3">
                              <div className="text-xs font-medium text-slate-800">
                                Kec. {kecName}
                              </div>
                              <div className="text-[11px] text-slate-500">{kabName}</div>
                            </td>
                            <td className="py-2.5 px-3 text-xs text-slate-700">
                              {isEditing ? (
                                <select
                                  value={kelEditDraft.puskesmasId}
                                  onChange={(e) =>
                                    setKelEditDraft((d) => ({
                                      ...d,
                                      puskesmasId: e.target.value,
                                    }))
                                  }
                                  className="px-2 py-1 text-xs bg-white border border-kemenkes-600 rounded-lg focus:outline-none max-w-[180px]"
                                >
                                  <option value="">-- Belum ditetapkan --</option>
                                  {puskesmasList.map((p) => (
                                    <option key={p.id} value={p.id}>
                                      {p.name}
                                    </option>
                                  ))}
                                </select>
                              ) : (
                                <span className={kel.puskesmasId ? '' : 'text-amber-700'}>
                                  {pkmName}
                                </span>
                              )}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                              {isEditing ? (
                                <input
                                  type="number"
                                  min={0}
                                  value={kelEditDraft.sasaran}
                                  onChange={(e) =>
                                    setKelEditDraft((d) => ({
                                      ...d,
                                      sasaran: e.target.value,
                                    }))
                                  }
                                  className="w-20 px-2 py-1 text-right text-xs border border-kemenkes-600 rounded-lg focus:outline-none"
                                />
                              ) : (
                                formatNumberId(kel.sasaran ?? 0)
                              )}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                              {isEditing ? (
                                <input
                                  type="number"
                                  min={0}
                                  value={kelEditDraft.population}
                                  onChange={(e) =>
                                    setKelEditDraft((d) => ({
                                      ...d,
                                      population: e.target.value,
                                    }))
                                  }
                                  className="w-24 px-2 py-1 text-right text-xs border border-kemenkes-600 rounded-lg focus:outline-none"
                                />
                              ) : (
                                formatNumberId(kel.population)
                              )}
                            </td>
                            <td className="py-2.5 px-4 text-right whitespace-nowrap">
                              {isEditing ? (
                                <div className="inline-flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const res = onUpdateKelurahan(kel.id, {
                                        jenis: kelEditDraft.jenis,
                                        puskesmasId: kelEditDraft.puskesmasId,
                                        sasaran: Number(kelEditDraft.sasaran) || 0,
                                        population: Number(kelEditDraft.population) || 0,
                                      });
                                      if (res.ok) {
                                        setEditingKelId(null);
                                        setKelMsg({
                                          type: 'ok',
                                          text: `${kelEditDraft.jenis} "${kel.name}" berhasil diperbarui.`,
                                        });
                                      } else {
                                        setKelMsg({
                                          type: 'err',
                                          text: res.error || 'Gagal memperbarui data.',
                                        });
                                      }
                                    }}
                                    className="text-xs font-semibold text-kemenkes-700 hover:underline"
                                  >
                                    Simpan
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setEditingKelId(null)}
                                    className="text-xs text-slate-500 hover:underline"
                                  >
                                    Batal
                                  </button>
                                </div>
                              ) : isConfirmDelete ? (
                                <div className="inline-flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const res = onDeleteKelurahan(kel.id);
                                      setConfirmDeleteKelId(null);
                                      if (res.ok) {
                                        setKelMsg({
                                          type: 'ok',
                                          text: `${kel.jenis} "${kel.name}" berhasil dihapus.`,
                                        });
                                      } else {
                                        setKelMsg({
                                          type: 'err',
                                          text: res.error || 'Gagal menghapus data.',
                                        });
                                      }
                                    }}
                                    className="text-xs font-semibold text-red-600 hover:underline"
                                  >
                                    Hapus
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteKelId(null)}
                                    className="text-xs text-slate-500 hover:underline"
                                  >
                                    Batal
                                  </button>
                                </div>
                              ) : (
                                <div className="inline-flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setConfirmDeleteKelId(null);
                                      setEditingKelId(kel.id);
                                      setKelEditDraft({
                                        jenis: kel.jenis,
                                        puskesmasId: kel.puskesmasId || '',
                                        sasaran: String(kel.sasaran ?? 0),
                                        population: String(kel.population ?? 0),
                                      });
                                    }}
                                    className="text-xs font-medium text-slate-600 hover:text-kemenkes-800"
                                  >
                                    Ubah
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingKelId(null);
                                      setConfirmDeleteKelId(kel.id);
                                    }}
                                    className="text-xs font-medium text-red-600 hover:text-red-800"
                                  >
                                    Hapus
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* SUB-MENU 2: DATA AKUN (CLOUD SYNC, PENAUTAN EMAIL & KELOLA AKUN)    */}
      {/* =================================================================== */}
      {activeSubMenu === 'akun' && (
        <div className="space-y-6">
          {/* Status Sinkronisasi Cloud Firestore & Penautan Email Akun */}
          {ownAccount && (
            <section className="glass-panel rounded-2xl p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-xl bg-kemenkes-50 border border-kemenkes-200 flex items-center justify-center text-kemenkes-700 shrink-0">
                    <ShieldCheck className="w-6 h-6" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-display text-base sm:text-lg font-bold text-kemenkes-950 truncate">
                      Sinkronisasi Cloud Firestore &amp; Penautan Email Akun
                    </h2>
                    <p className="text-xs text-slate-600 mt-0.5 truncate">
                      {ownAccount.unitName} · Username:{' '}
                      <span className="font-mono font-semibold text-kemenkes-900">
                        {ownAccount.username || '-'}
                      </span>{' '}
                      · Auth:{' '}
                      <span className="font-mono text-slate-700">
                        {firebaseAuthEmail || 'Lokal'}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs">
                  <div
                    className={`flex items-center gap-1.5 font-semibold ${
                      firebaseConnected
                        ? isFirebaseAdmin
                          ? 'text-emerald-700'
                          : 'text-amber-800'
                        : 'text-amber-800'
                    }`}
                  >
                    {firebaseConnected ? (
                      <Cloud className="w-4 h-4 shrink-0" />
                    ) : (
                      <CloudOff className="w-4 h-4 shrink-0" />
                    )}
                    <span>
                      {firebaseConnected
                        ? isFirebaseAdmin
                          ? cloudSynced
                            ? 'Admin Cloud Tersinkron'
                            : 'Admin Cloud Aktif'
                          : 'Auth Aktif (Non-Admin Cloud)'
                        : 'Mode Lokal'}
                    </span>
                  </div>

                  <span className="text-slate-300" aria-hidden="true">
                    ·
                  </span>

                  <div
                    className={`flex items-center gap-1.5 font-semibold ${
                      hasLinkedEmail && ownAccount.email
                        ? 'text-kemenkes-900'
                        : 'text-slate-600'
                    }`}
                  >
                    <Mail className="w-4 h-4 shrink-0 text-kemenkes-700" />
                    <span>
                      {hasLinkedEmail && ownAccount.email
                        ? `Email Tertaut: ${ownAccount.email}`
                        : 'Belum Menautkan Email'}
                    </span>
                  </div>

                  {onRetryCloudSync && firebaseConnected && (
                    <button
                      type="button"
                      disabled={retrySyncLoading}
                      onClick={() => {
                        setRetrySyncLoading(true);
                        void Promise.resolve(onRetryCloudSync()).finally(() =>
                          setRetrySyncLoading(false)
                        );
                      }}
                      className="px-3 py-1.5 rounded-xl border border-kemenkes-200 bg-kemenkes-50 hover:bg-kemenkes-100 text-kemenkes-800 text-xs font-semibold transition-colors flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${
                          retrySyncLoading ? 'animate-spin' : ''
                        }`}
                      />
                      <span>
                        {retrySyncLoading ? 'Menyinkronkan...' : 'Sinkronkan Ulang'}
                      </span>
                    </button>
                  )}
                </div>
              </div>

              {syncError && (
                <div
                  role="alert"
                  className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 font-medium"
                >
                  {syncError}
                </div>
              )}

              {firebaseConnected && !isFirebaseAdmin && (
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-xs flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-1 max-w-2xl">
                    <p className="font-bold">
                      Kredensial Firebase Auth Saat Ini Belum Memiliki Otoritas Admin Cloud
                    </p>
                    <p className="leading-relaxed text-amber-900">
                      Akun yang login saat ini ({firebaseAuthEmail || ownAccount.username}) hanya menyimpan email tautan di dokumen profil Firestore (<code className="font-mono">users/{ownAccount.id}</code>). Untuk seeding database &amp; hak kelola penuh Admin Cloud Firestore, masuk dengan username <strong>Super_Admin</strong> atau tombol Google Admin (<span className="font-mono">rizkinurul71@gmail.com</span>).
                    </p>
                  </div>
                  {onConnectGoogleAdmin && (
                    <button
                      type="button"
                      disabled={googleAuthLoading}
                      onClick={() => {
                        setGoogleAuthLoading(true);
                        setLinkMsg(null);
                        void onConnectGoogleAdmin()
                          .then((res) => {
                            if (!res.ok && res.error) {
                              setLinkMsg({ type: 'err', text: res.error });
                            }
                          })
                          .finally(() => setGoogleAuthLoading(false));
                      }}
                      className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold transition-colors shrink-0 disabled:opacity-50"
                    >
                      {googleAuthLoading ? 'Menghubungkan...' : 'Masuk Google Admin'}
                    </button>
                  )}
                </div>
              )}

              {/* Form Penautan Email Akun ke Cloud Firestore */}
              {onLinkEmail && (
                <form
                  onSubmit={(e) => void handleLinkEmail(e)}
                  className="pt-4 border-t border-kemenkes-900/10 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-kemenkes-950">
                        Tambahkan / Perbarui Alamat Email Akun
                      </h3>
                      <p className="text-xs text-slate-600">
                        Tautkan alamat email aktif ke akun Anda di Cloud Firestore tanpa mengubah login username Anda.
                      </p>
                    </div>
                    {hasLinkedEmail && ownAccount.email && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Email Aktif</span>
                      </span>
                    )}
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <input
                      type="email"
                      required
                      value={linkEmailInput}
                      onChange={(e) => setLinkEmailInput(e.target.value)}
                      placeholder="nama.petugas@dinkes.garutkab.go.id"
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
                  </div>
                  {!firebaseConnected && (
                    <p className="text-[11px] text-amber-800">
                      Masuk ke Firebase Auth terlebih dahulu agar penautan email tersimpan di Cloud Firestore.
                    </p>
                  )}
                  {linkMsg && (
                    <div
                      role="status"
                      className={`p-2.5 rounded-lg text-xs font-medium ${
                        linkMsg.type === 'ok'
                          ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                          : 'bg-red-50 border border-red-200 text-red-700'
                      }`}
                    >
                      {linkMsg.text}
                    </div>
                  )}
                </form>
              )}
            </section>
          )}

          {/* Horizontal Page-Side Navigation Bar */}
          <nav
            aria-label="Navigasi Halaman Data Akun"
            className="glass-panel rounded-2xl p-2 relative z-30"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
              {onUpdateOwnAccountProfile && ownAccount && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveAccountPage('self');
                    setConfirmBulkTarget(null);
                    setConfirmDeleteAccId(null);
                  }}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl text-left transition-all border ${
                    activeAccountPage === 'self'
                      ? 'bg-kemenkes-700 text-white border-kemenkes-800 shadow-sm'
                      : 'bg-white/70 hover:bg-kemenkes-50/90 text-kemenkes-950 border-kemenkes-900/10'
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      activeAccountPage === 'self'
                        ? 'bg-white/15 text-white border border-white/25'
                        : 'bg-kemenkes-50 text-kemenkes-700 border border-kemenkes-200'
                    }`}
                  >
                    <UserCog className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div
                      className={`font-display text-sm font-bold leading-snug truncate ${
                        activeAccountPage === 'self'
                          ? 'text-white'
                          : 'text-kemenkes-950'
                      }`}
                    >
                      Akun Saya &amp; Sandi
                    </div>
                    <div
                      className={`text-[11px] truncate mt-0.5 font-mono ${
                        activeAccountPage === 'self'
                          ? 'text-kemenkes-100'
                          : 'text-slate-500'
                      }`}
                    >
                      {ownAccount.username || ownAccount.email}
                    </div>
                  </div>
                </button>
              )}

              {(
                [
                  {
                    role: 'dinkes' as UserRole,
                    title: 'Akun Dinkes',
                    subtitle: 'Administrator Dinas Kesehatan',
                    totalCount: totalDinkesCount,
                    filteredCount: filteredDinkesAccounts.length,
                    Icon: Shield,
                  },
                  {
                    role: 'puskesmas' as UserRole,
                    title: 'Akun Puskesmas',
                    subtitle: 'Operator Unit Puskesmas',
                    totalCount: totalPuskesmasCount,
                    filteredCount: filteredPuskesmasAccounts.length,
                    Icon: Building2,
                  },
                  {
                    role: 'rumah_sakit' as UserRole,
                    title: 'Akun Rumah Sakit',
                    subtitle: 'Operator Unit Rumah Sakit',
                    totalCount: totalRsCount,
                    filteredCount: filteredRsAccounts.length,
                    Icon: Stethoscope,
                  },
                ] as const
              ).map(({ role, title, subtitle, totalCount, filteredCount, Icon }) => {
                const isActive = activeAccountPage === role;
                const hasFilter = accSearch.trim().length > 0;
                return (
                  <button
                    key={role}
                    type="button"
                    onClick={() => {
                      setActiveAccountPage(role);
                      setConfirmBulkTarget(null);
                      setConfirmDeleteAccId(null);
                    }}
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl text-left transition-all border ${
                      isActive
                        ? 'bg-kemenkes-700 text-white border-kemenkes-800 shadow-sm'
                        : 'bg-white/70 hover:bg-kemenkes-50/90 text-kemenkes-950 border-kemenkes-900/10'
                    }`}
                  >
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        isActive
                          ? 'bg-white/15 text-white border border-white/25'
                          : 'bg-kemenkes-50 text-kemenkes-700 border border-kemenkes-200'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <div
                          className={`font-display text-sm font-bold leading-snug truncate ${
                            isActive ? 'text-white' : 'text-kemenkes-950'
                          }`}
                        >
                          {title}
                        </div>
                        <span
                          className={`text-[11px] font-mono tabular-nums font-bold px-2 py-0.5 rounded-md shrink-0 ${
                            isActive
                              ? 'bg-white/20 text-white'
                              : 'bg-kemenkes-50 text-kemenkes-800 border border-kemenkes-200/70'
                          }`}
                        >
                          {hasFilter ? `${filteredCount}/${totalCount}` : totalCount}
                        </span>
                      </div>
                      <div
                        className={`text-[11px] truncate mt-0.5 ${
                          isActive ? 'text-kemenkes-100' : 'text-slate-500'
                        }`}
                      >
                        {subtitle}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </nav>

          {/* Page Side 0: Profil Akun Aktif & Ubah Kata Sandi */}
          {activeAccountPage === 'self' && ownAccount && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
              {/* Profil Administrator / Akun Aktif */}
              <section className="glass-panel rounded-2xl p-6 space-y-4">
                <div className="flex items-center justify-between gap-3 pb-3 border-b border-kemenkes-900/10">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-kemenkes-50 border border-kemenkes-200 flex items-center justify-center text-kemenkes-700">
                      <UserCog className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="font-display text-base font-bold text-kemenkes-950">
                        Profil Akun Saya ({ownAccount.username || ownAccount.role})
                      </h3>
                      <p className="text-xs text-slate-600">
                        Ubah nama lengkap, username login, email, NIP, dan kontak aktif Anda
                      </p>
                    </div>
                  </div>
                  <button
                    type="submit"
                    form="own-account-profile-form"
                    disabled={ownAccLoading}
                    className="px-3.5 py-2 bg-kemenkes-700 hover:bg-kemenkes-800 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 disabled:opacity-60"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{ownAccLoading ? 'Menyimpan...' : 'Simpan'}</span>
                  </button>
                </div>

                <form
                  id="own-account-profile-form"
                  onSubmit={(e) => void handleSaveOwnAccount(e)}
                  className="space-y-3.5"
                >
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Nama Lengkap <span className="text-red-600">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={ownName}
                      onChange={(e) => setOwnName(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Username Akun <span className="text-red-600">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        minLength={3}
                        maxLength={64}
                        value={ownUsername}
                        onChange={(e) => setOwnUsername(e.target.value)}
                        placeholder="Contoh: Super_Admin"
                        className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                      />
                      <p className="mt-1 text-[11px] text-slate-500">
                        3–64 karakter (huruf, angka, _ atau -)
                      </p>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Email Kedinasan (Opsional)
                      </label>
                      <input
                        type="email"
                        value={ownEmail}
                        onChange={(e) => setOwnEmail(e.target.value)}
                        placeholder="superadmin@dinkes.garutkab.go.id"
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        NIP
                      </label>
                      <input
                        type="text"
                        value={ownNip}
                        onChange={(e) => setOwnNip(e.target.value)}
                        className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        No. HP / WhatsApp
                      </label>
                      <input
                        type="text"
                        value={ownPhone}
                        onChange={(e) => setOwnPhone(e.target.value)}
                        className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                      />
                    </div>
                  </div>

                  {ownAccMsg && (
                    <div
                      role="status"
                      className={`p-3 rounded-xl text-xs font-medium ${
                        ownAccMsg.type === 'ok'
                          ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                          : 'bg-red-50 border border-red-200 text-red-700'
                      }`}
                    >
                      {ownAccMsg.text}
                    </div>
                  )}
                </form>
              </section>

              {/* Ubah Kata Sandi Akun */}
              <section className="glass-panel rounded-2xl p-6 space-y-4">
                <div className="flex items-center justify-between gap-3 pb-3 border-b border-kemenkes-900/10">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-kemenkes-50 border border-kemenkes-200 flex items-center justify-center text-kemenkes-700">
                      <KeyRound className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="font-display text-base font-bold text-kemenkes-950">
                        Ubah Kata Sandi Akun
                      </h3>
                      <p className="text-xs text-slate-600">
                        Perbarui kata sandi kredensial akun login Anda
                      </p>
                    </div>
                  </div>
                  <button
                    type="submit"
                    form="own-account-password-form"
                    disabled={pwLoading}
                    className="px-3.5 py-2 bg-kemenkes-900 hover:bg-kemenkes-950 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 disabled:opacity-60"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>{pwLoading ? 'Menyimpan...' : 'Perbarui Sandi'}</span>
                  </button>
                </div>

                <form
                  id="own-account-password-form"
                  onSubmit={(e) => void handleChangeOwnPassword(e)}
                  className="space-y-3.5"
                >
                  {firebaseConnected && !hasPasswordProvider ? (
                    <div className="p-3 rounded-xl bg-kemenkes-50/80 border border-kemenkes-200 text-xs text-kemenkes-900 leading-relaxed flex items-center justify-between gap-3">
                      <span>
                        Akun Google Anda (<strong>{firebaseAuthEmail || ownAccount.email}</strong>) belum memiliki kata sandi lokal. Buat kata sandi baru di bawah untuk mengaktifkan login menggunakan email/username &amp; kata sandi.
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowPw((v) => !v)}
                        className="p-1.5 rounded-lg text-kemenkes-700 hover:bg-kemenkes-100 shrink-0"
                        aria-label="Tampilkan atau sembunyikan kata sandi"
                      >
                        {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  ) : (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Kata Sandi Saat Ini <span className="text-red-600">*</span>
                      </label>
                      <div className="relative">
                        <input
                          type={showPw ? 'text' : 'password'}
                          required
                          value={currentPassword}
                          onChange={(e) => setCurrentPassword(e.target.value)}
                          className="w-full px-3 py-2 pr-10 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPw((v) => !v)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-kemenkes-800"
                        >
                          {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Kata Sandi Baru <span className="text-red-600">*</span>
                      </label>
                      <input
                        type={showPw ? 'text' : 'password'}
                        required
                        minLength={6}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Min. 6 karakter"
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Konfirmasi Sandi Baru <span className="text-red-600">*</span>
                      </label>
                      <input
                        type={showPw ? 'text' : 'password'}
                        required
                        minLength={6}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Ulangi kata sandi"
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                      />
                    </div>
                  </div>

                  {pwMsg && (
                    <div
                      role="status"
                      className={`p-3 rounded-xl text-xs font-medium ${
                        pwMsg.type === 'ok'
                          ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                          : 'bg-red-50 border border-red-200 text-red-700'
                      }`}
                    >
                      {pwMsg.text}
                    </div>
                  )}
                </form>
              </section>
            </div>
          )}

          {/* Search Bar & Feedback Banner */}
          {activeAccountPage !== 'self' && (
            <>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="relative w-full sm:w-80">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={accSearch}
                    onChange={(e) => {
                      setAccSearch(e.target.value);
                      setAccountPageByRole({ dinkes: 1, puskesmas: 1, rumah_sakit: 1 });
                    }}
                    placeholder="Cari username, nama petugas, email, unit..."
                    className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600 shadow-xs"
                  />
                </div>

                {accountMsg && (
                  <div
                    className={`px-3.5 py-2 rounded-xl text-xs font-medium flex items-center gap-2 ${
                      accountMsg.type === 'ok'
                        ? 'bg-kemenkes-50 border border-kemenkes-200 text-kemenkes-900'
                        : 'bg-red-50 border border-red-200 text-red-700'
                    }`}
                  >
                    <span>{accountMsg.text}</span>
                    <button
                      type="button"
                      onClick={() => setAccountMsg(null)}
                      className="text-slate-500 hover:text-slate-800"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              {/* Active Page Side Account Table */}
              {activeAccountPage === 'dinkes' &&
                renderAccountTable({
                  role: 'dinkes',
                  title: 'Daftar Akun Dinkes',
                  rows: filteredDinkesAccounts,
                  selectedIds: selectedDinkesIds,
                  onChangeSelected: setSelectedDinkesIds,
                })}

              {activeAccountPage === 'puskesmas' &&
                renderAccountTable({
                  role: 'puskesmas',
                  title: 'Daftar Akun Puskesmas',
                  rows: filteredPuskesmasAccounts,
                  selectedIds: selectedPkmIds,
                  onChangeSelected: setSelectedPkmIds,
                })}

              {activeAccountPage === 'rumah_sakit' &&
                renderAccountTable({
                  role: 'rumah_sakit',
                  title: 'Daftar Akun Rumah Sakit',
                  rows: filteredRsAccounts,
                  selectedIds: selectedRsIds,
                  onChangeSelected: setSelectedRsIds,
                })}
            </>
          )}
        </div>
      )}

      {/* Modal Tambah Akun Petugas */}
      {addAccountModalRole && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          onClick={() => setAddAccountModalRole(null)}
        >
          <div
            className="glass-modal w-full max-w-lg rounded-2xl p-6 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-kemenkes-900/10 pb-3">
              <h3 className="font-display text-base font-bold text-kemenkes-950">
                Tambah Akun{' '}
                {addAccountModalRole === 'dinkes'
                  ? 'Dinkes'
                  : addAccountModalRole === 'rumah_sakit'
                    ? 'Rumah Sakit'
                    : 'Puskesmas'}
              </h3>
              <button
                type="button"
                onClick={() => setAddAccountModalRole(null)}
                aria-label="Tutup modal tambah akun"
                className="p-1 text-slate-500 hover:text-slate-800 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateAccount} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Kategori Akun
                </label>
                <input
                  type="text"
                  disabled
                  value={
                    addAccountModalRole === 'dinkes'
                      ? 'Akun Dinkes (Terkunci)'
                      : addAccountModalRole === 'rumah_sakit'
                        ? 'Akun Rumah Sakit (Terkunci)'
                        : 'Akun Puskesmas (Terkunci)'
                  }
                  className="w-full px-3 py-2 text-sm bg-slate-100 border border-slate-300 rounded-xl text-slate-700 font-medium cursor-not-allowed"
                />
              </div>

              {addAccountModalRole === 'puskesmas' ||
              addAccountModalRole === 'rumah_sakit' ? (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {addAccountModalRole === 'rumah_sakit'
                      ? 'Unit Rumah Sakit Kabupaten Garut'
                      : 'Unit Puskesmas Kabupaten Garut'}
                  </label>
                  <select
                    value={newPkmId}
                    onChange={(e) => setNewPkmId(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                  >
                    {(addAccountModalRole === 'rumah_sakit' ? rsOnlyList : pkmOnlyList).map(
                      (p) => (
                        <option key={p.id} value={p.id}>
                          [{p.kodeKemenkes || p.code}] {p.name}
                        </option>
                      )
                    )}
                  </select>
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Unit Kerja Dinkes
                  </label>
                  <input
                    type="text"
                    required
                    value={newUnitDinkes}
                    onChange={(e) => setNewUnitDinkes(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nama Lengkap Petugas
                </label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Contoh: drg. Ratih Kusuma"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Username Login
                  </label>
                  <input
                    type="text"
                    value={newUsername}
                    onChange={(e) => setNewUsername(e.target.value)}
                    placeholder="Contoh: petugas_garut"
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Email Login
                  </label>
                  <input
                    type="email"
                    required
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="petugas@garutkab.go.id"
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Kata Sandi Awal
                  </label>
                  <input
                    type="text"
                    required
                    value={newPasswordDraft}
                    onChange={(e) => setNewPasswordDraft(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    NIP
                  </label>
                  <input
                    type="text"
                    value={newNip}
                    onChange={(e) => setNewNip(e.target.value)}
                    placeholder="1990xxxxxxxx"
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  No. Telepon
                </label>
                <input
                  type="text"
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  placeholder="0812-xxxx-xxxx"
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAddAccountModalRole(null)}
                  className="px-4 py-2 text-xs font-medium bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 rounded-xl transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold bg-kemenkes-700 hover:bg-kemenkes-800 text-white rounded-xl transition-colors shadow-xs"
                >
                  Simpan Akun Baru
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Edit Akun Petugas */}
      {editingAccount && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          onClick={() => setEditingAccount(null)}
        >
          <div
            className="glass-modal w-full max-w-lg rounded-2xl p-6 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-kemenkes-900/10 pb-3">
              <h3 className="font-display text-base font-bold text-kemenkes-950">
                Edit Data Akun Petugas
              </h3>
              <button
                type="button"
                onClick={() => setEditingAccount(null)}
                aria-label="Tutup modal edit akun"
                className="p-1 text-slate-500 hover:text-slate-800 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={(e) => void handleSaveEditAccount(e)} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Kategori Akun
                  </label>
                  <select
                    value={editDraft.role}
                    onChange={(e) => {
                      const nextRole = e.target.value as UserRole;
                      setEditDraft((d) => ({
                        ...d,
                        role: nextRole,
                        puskesmasId:
                          nextRole === 'rumah_sakit'
                            ? rsOnlyList.some((r) => r.id === d.puskesmasId)
                              ? d.puskesmasId
                              : rsOnlyList[0]?.id || ''
                            : nextRole === 'puskesmas'
                              ? pkmOnlyList.some((p) => p.id === d.puskesmasId)
                                ? d.puskesmasId
                                : pkmOnlyList[0]?.id || ''
                              : d.puskesmasId,
                      }));
                    }}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                  >
                    <option value="dinkes">Akun Dinkes</option>
                    <option value="puskesmas">Akun Puskesmas</option>
                    <option value="rumah_sakit">Akun Rumah Sakit</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Username Login
                  </label>
                  <input
                    type="text"
                    value={editDraft.username}
                    onChange={(e) =>
                      setEditDraft((d) => ({ ...d, username: e.target.value }))
                    }
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                  />
                </div>
              </div>

              {editDraft.role === 'puskesmas' || editDraft.role === 'rumah_sakit' ? (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {editDraft.role === 'rumah_sakit'
                      ? 'Unit Rumah Sakit'
                      : 'Unit Puskesmas'}
                  </label>
                  <select
                    value={editDraft.puskesmasId}
                    onChange={(e) =>
                      setEditDraft((d) => ({ ...d, puskesmasId: e.target.value }))
                    }
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                  >
                    {(editDraft.role === 'rumah_sakit' ? rsOnlyList : pkmOnlyList).map(
                      (p) => (
                        <option key={p.id} value={p.id}>
                          [{p.kodeKemenkes || p.code}] {p.name}
                        </option>
                      )
                    )}
                  </select>
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Unit Kerja Dinkes
                  </label>
                  <input
                    type="text"
                    required
                    value={editDraft.unitName}
                    onChange={(e) =>
                      setEditDraft((d) => ({ ...d, unitName: e.target.value }))
                    }
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nama Lengkap Petugas
                </label>
                <input
                  type="text"
                  required
                  value={editDraft.name}
                  onChange={(e) =>
                    setEditDraft((d) => ({ ...d, name: e.target.value }))
                  }
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Email Login
                  </label>
                  <input
                    type="email"
                    required
                    value={editDraft.email}
                    onChange={(e) =>
                      setEditDraft((d) => ({ ...d, email: e.target.value }))
                    }
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Kata Sandi Baru (Opsional)
                  </label>
                  <input
                    type="text"
                    value={editDraft.password}
                    onChange={(e) =>
                      setEditDraft((d) => ({ ...d, password: e.target.value }))
                    }
                    placeholder="Kosongkan jika tidak diubah"
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    NIP
                  </label>
                  <input
                    type="text"
                    value={editDraft.nip}
                    onChange={(e) =>
                      setEditDraft((d) => ({ ...d, nip: e.target.value }))
                    }
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    No. Telepon
                  </label>
                  <input
                    type="text"
                    value={editDraft.phone}
                    onChange={(e) =>
                      setEditDraft((d) => ({ ...d, phone: e.target.value }))
                    }
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                  />
                </div>
              </div>

              {editAccountErr && (
                <div className="p-2.5 rounded-xl text-xs font-medium bg-red-50 border border-red-200 text-red-700">
                  {editAccountErr}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingAccount(null)}
                  className="px-4 py-2 text-xs font-medium bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 rounded-xl transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={editAccountSaving}
                  className="px-4 py-2 text-xs font-semibold bg-kemenkes-700 hover:bg-kemenkes-800 text-white rounded-xl transition-colors shadow-xs disabled:opacity-60"
                >
                  {editAccountSaving ? 'Menyimpan...' : 'Simpan Perubahan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
