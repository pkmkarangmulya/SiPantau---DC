import { useMemo, useState } from 'react';
import {
  Building2,
  Check,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Hospital,
  MapPin,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  DbdCase,
  DinkesPageSettings,
  KabupatenKota,
  Kecamatan,
  Kelurahan,
  Puskesmas,
} from '../types/dbd';
import { DEFAULT_DINKES_PAGE_SETTINGS } from '../utils/themeRegistry';

const GARUT_KAB_ID = 'kab-3205';
const PUSKESMAS_ROWS_PER_PAGE = 25;

interface PuskesmasListViewProps {
  puskesmasList: Puskesmas[];
  kabupatenKotaList: KabupatenKota[];
  kecamatanList: Kecamatan[];
  kelurahanList: Kelurahan[];
  cases: DbdCase[];
  dinkesSettings?: DinkesPageSettings;
  activeSubMenu?: 'puskesmas' | 'rs_klinik';
  onChangeSubMenu?: (sub: 'puskesmas' | 'rs_klinik') => void;
  onAddPuskesmas: (payload: {
    name: string;
    code?: string;
    kodeKemenkes?: string;
    kategori?: string;
    kabupatenKotaId?: string;
    kecamatanId: string;
    address?: string;
    kepalaPuskesmas?: string;
    facilityType?: 'puskesmas' | 'rs_klinik';
  }) => { ok: boolean; error?: string; created?: Puskesmas };
  onUpdatePuskesmas: (
    id: string,
    payload: Partial<Omit<Puskesmas, 'id'>>
  ) => { ok: boolean; error?: string };
  onDeletePuskesmas: (id: string) => { ok: boolean; error?: string };
}

export function PuskesmasListView({
  puskesmasList,
  kabupatenKotaList,
  kecamatanList,
  kelurahanList,
  cases,
  dinkesSettings = DEFAULT_DINKES_PAGE_SETTINGS,
  activeSubMenu: propsActiveSubMenu,
  onChangeSubMenu: propsOnChangeSubMenu,
  onAddPuskesmas,
  onUpdatePuskesmas,
  onDeletePuskesmas,
}: PuskesmasListViewProps) {
  const [internalSubMenu, setInternalSubMenu] = useState<'puskesmas' | 'rs_klinik'>('puskesmas');
  const activeSubMenu = propsActiveSubMenu ?? internalSubMenu;
  const setActiveSubMenu = propsOnChangeSubMenu ?? setInternalSubMenu;

  const [addModalOpen, setAddModalOpen] = useState(false);

  const defaultKabId =
    kabupatenKotaList.find((k) => k.id === GARUT_KAB_ID)?.id ??
    kabupatenKotaList[0]?.id ??
    '';
  const defaultKecInDefaultKab =
    kecamatanList.find((k) => k.kabupatenKotaId === defaultKabId)?.id ??
    kecamatanList[0]?.id ??
    '';

  // Single add form state
  const [name, setName] = useState('');
  const [kodeKemenkes, setKodeKemenkes] = useState('');
  const [kategori, setKategori] = useState<string>(
    activeSubMenu === 'rs_klinik' ? 'Rumah Sakit Umum' : 'Non Rawat Inap'
  );
  const [kabupatenKotaId, setKabupatenKotaId] = useState(defaultKabId);
  const [kecamatanId, setKecamatanId] = useState(defaultKecInDefaultKab);
  const [kepalaPuskesmas, setKepalaPuskesmas] = useState('');
  const [address, setAddress] = useState('');

  // Feedback message
  const [feedback, setFeedback] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  // Filter, Search & Pagination state
  const [searchQuery, setSearchQuery] = useState('');
  const [filterKecId, setFilterKecId] = useState<string>('ALL');
  const [pageBySubMenu, setPageBySubMenu] = useState<
    Record<'puskesmas' | 'rs_klinik', number>
  >({
    puskesmas: 1,
    rs_klinik: 1,
  });

  // Inline Edit & Delete state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<{
    name: string;
    kodeKemenkes: string;
    kategori: string;
    kabupatenKotaId: string;
    kecamatanId: string;
    kepalaPuskesmas: string;
    address: string;
  }>({
    name: '',
    kodeKemenkes: '',
    kategori: 'Non Rawat Inap',
    kabupatenKotaId: GARUT_KAB_ID,
    kecamatanId: '',
    kepalaPuskesmas: '',
    address: '',
  });
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const kabupatenMap = useMemo(() => {
    const map = new Map<string, KabupatenKota>();
    kabupatenKotaList.forEach((k) => map.set(k.id, k));
    return map;
  }, [kabupatenKotaList]);

  const kecamatanMap = useMemo(() => {
    const map = new Map<string, Kecamatan>();
    kecamatanList.forEach((k) => map.set(k.id, k));
    return map;
  }, [kecamatanList]);

  const garutKecOptions = useMemo(
    () => kecamatanList.filter((k) => k.kabupatenKotaId === GARUT_KAB_ID),
    [kecamatanList]
  );

  const singleKecOptions = useMemo(
    () =>
      garutKecOptions.length > 0
        ? garutKecOptions
        : kecamatanList.filter((k) => k.kabupatenKotaId === kabupatenKotaId),
    [garutKecOptions, kecamatanList, kabupatenKotaId]
  );

  const filterKecOptions = garutKecOptions;

  const caseCountByPkm = useMemo(() => {
    const map = new Map<string, number>();
    cases.forEach((c) => {
      map.set(c.puskesmasId, (map.get(c.puskesmasId) ?? 0) + 1);
    });
    return map;
  }, [cases]);

  const kelCountByPkm = useMemo(() => {
    const map = new Map<string, number>();
    kelurahanList.forEach((k) => {
      map.set(k.puskesmasId, (map.get(k.puskesmasId) ?? 0) + 1);
    });
    return map;
  }, [kelurahanList]);

  const puskesmasCount = useMemo(
    () =>
      puskesmasList.filter(
        (p) =>
          !(
            p.facilityType === 'rs_klinik' ||
            p.kategori?.toLowerCase().includes('rs') ||
            p.kategori?.toLowerCase().includes('klinik') ||
            p.kategori?.toLowerCase().includes('rumah sakit')
          )
      ).length,
    [puskesmasList]
  );

  const rsKlinikCount = useMemo(
    () =>
      puskesmasList.filter(
        (p) =>
          p.facilityType === 'rs_klinik' ||
          p.kategori?.toLowerCase().includes('rs') ||
          p.kategori?.toLowerCase().includes('klinik') ||
          p.kategori?.toLowerCase().includes('rumah sakit')
      ).length,
    [puskesmasList]
  );

  const filteredList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const matched = puskesmasList.filter((p) => {
      const isRs =
        p.facilityType === 'rs_klinik' ||
        p.kategori?.toLowerCase().includes('rs') ||
        p.kategori?.toLowerCase().includes('klinik') ||
        p.kategori?.toLowerCase().includes('rumah sakit');

      if (activeSubMenu === 'rs_klinik' && !isRs) return false;
      if (activeSubMenu === 'puskesmas' && isRs) return false;

      if (filterKecId !== 'ALL' && p.kecamatanId !== filterKecId) return false;
      if (!q) return true;
      const kecName = kecamatanMap.get(p.kecamatanId)?.name.toLowerCase() ?? '';
      const kabName = kabupatenMap.get(p.kabupatenKotaId)?.name.toLowerCase() ?? '';
      const kmkCode = (p.kodeKemenkes || p.code).toLowerCase();
      return (
        p.name.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q) ||
        kmkCode.includes(q) ||
        p.kepalaPuskesmas.toLowerCase().includes(q) ||
        p.address.toLowerCase().includes(q) ||
        kecName.includes(q) ||
        kabName.includes(q)
      );
    });

    return [...matched].sort((a, b) => {
      const codeA = a.kodeKemenkes || a.code;
      const codeB = b.kodeKemenkes || b.code;
      return codeA.localeCompare(codeB, 'id', { numeric: true });
    });
  }, [puskesmasList, activeSubMenu, filterKecId, searchQuery, kecamatanMap, kabupatenMap]);

  const totalRows = filteredList.length;
  const totalPages = Math.max(1, Math.ceil(totalRows / PUSKESMAS_ROWS_PER_PAGE));
  const currentPage = Math.min(
    Math.max(1, pageBySubMenu[activeSubMenu] || 1),
    totalPages
  );
  const startIdx = (currentPage - 1) * PUSKESMAS_ROWS_PER_PAGE;
  const pagedList = filteredList.slice(startIdx, startIdx + PUSKESMAS_ROWS_PER_PAGE);

  const setActivePage = (nextPage: number) => {
    const clamped = Math.min(Math.max(1, nextPage), totalPages);
    setEditingId(null);
    setConfirmDeleteId(null);
    setPageBySubMenu((prev) => ({ ...prev, [activeSubMenu]: clamped }));
  };

  const activeKabLabel =
    kabupatenMap.get(GARUT_KAB_ID)?.name ?? 'Kabupaten Garut';

  const handleSingleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const isRs = activeSubMenu === 'rs_klinik';
    const res = onAddPuskesmas({
      name,
      code: kodeKemenkes || undefined,
      kodeKemenkes: kodeKemenkes || undefined,
      kategori,
      kabupatenKotaId,
      kecamatanId: kecamatanId || singleKecOptions[0]?.id || '',
      kepalaPuskesmas,
      address,
      facilityType: isRs ? 'rs_klinik' : 'puskesmas',
    });
    if (res.ok && res.created) {
      setFeedback({
        type: 'ok',
        text: `Data ${isRs ? 'RS/Klinik' : 'Puskesmas'} "${res.created.name}" berhasil ditambahkan.`,
      });
      setName('');
      setKodeKemenkes('');
      setKategori(isRs ? 'Rumah Sakit Umum' : 'Non Rawat Inap');
      setKepalaPuskesmas('');
      setAddress('');
      setAddModalOpen(false);
    } else {
      setFeedback({
        type: 'err',
        text: res.error || 'Gagal menambahkan data.',
      });
    }
  };

  const startEdit = (pkm: Puskesmas) => {
    setConfirmDeleteId(null);
    setEditingId(pkm.id);
    setEditDraft({
      name: pkm.name,
      kodeKemenkes: pkm.kodeKemenkes || pkm.code,
      kategori: pkm.kategori || (activeSubMenu === 'rs_klinik' ? 'Rumah Sakit Umum' : 'Non Rawat Inap'),
      kabupatenKotaId: pkm.kabupatenKotaId,
      kecamatanId: pkm.kecamatanId,
      kepalaPuskesmas: pkm.kepalaPuskesmas === '-' ? '' : pkm.kepalaPuskesmas,
      address: pkm.address === '-' ? '' : pkm.address,
    });
  };

  const saveEdit = (id: string) => {
    const res = onUpdatePuskesmas(id, {
      name: editDraft.name,
      code: editDraft.kodeKemenkes,
      kodeKemenkes: editDraft.kodeKemenkes,
      kategori: editDraft.kategori,
      kabupatenKotaId: editDraft.kabupatenKotaId,
      kecamatanId: editDraft.kecamatanId,
      kepalaPuskesmas: editDraft.kepalaPuskesmas || '-',
      address: editDraft.address || '-',
    });
    if (res.ok) {
      setEditingId(null);
      setFeedback({
        type: 'ok',
        text: `Data "${editDraft.name}" berhasil diperbarui.`,
      });
    } else {
      setFeedback({
        type: 'err',
        text: res.error || 'Gagal memperbarui data.',
      });
    }
  };

  const handleDelete = (pkm: Puskesmas) => {
    const res = onDeletePuskesmas(pkm.id);
    setConfirmDeleteId(null);
    if (res.ok) {
      setFeedback({
        type: 'ok',
        text: `"${pkm.name}" berhasil dihapus dari daftar.`,
      });
    } else {
      setFeedback({
        type: 'err',
        text: res.error || 'Gagal menghapus data.',
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Side / Tab Switcher & Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-kemenkes-950 tracking-tight">
            {activeSubMenu === 'puskesmas' ? 'Daftar Nama Puskesmas' : 'Daftar Nama RS/Klinik'}
          </h1>
          <p className="mt-1 text-xs text-slate-600 max-w-3xl">
            {activeSubMenu === 'puskesmas'
              ? 'Pengelolaan data unit fasilitas pelayanan kesehatan Puskesmas di wilayah Kabupaten Garut.'
              : 'Pengelolaan data unit Rumah Sakit dan Klinik kesehatan di wilayah Kabupaten Garut.'}
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-kemenkes-100/75 rounded-xl border border-kemenkes-200">
          <button
            type="button"
            onClick={() => setActiveSubMenu('puskesmas')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap ${
              activeSubMenu === 'puskesmas'
                ? 'bg-white text-kemenkes-950 shadow-xs'
                : 'text-slate-600 hover:text-kemenkes-900'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>Daftar Nama Puskesmas ({puskesmasCount})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveSubMenu('rs_klinik')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap ${
              activeSubMenu === 'rs_klinik'
                ? 'bg-white text-kemenkes-950 shadow-xs'
                : 'text-slate-600 hover:text-kemenkes-900'
            }`}
          >
            <Hospital className="w-3.5 h-3.5" />
            <span>Daftar Nama RS/Klinik ({rsKlinikCount})</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div
          role="status"
          className={`px-4 py-3 rounded-xl text-xs font-medium flex items-center justify-between gap-3 ${
            feedback.type === 'ok'
              ? 'bg-kemenkes-50 border border-kemenkes-200 text-kemenkes-900'
              : 'bg-red-50 border border-red-200 text-red-700'
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-slate-500 hover:text-slate-800"
            aria-label="Tutup pesan"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Tabel Daftar Nama Puskesmas atau RS/Klinik */}
      <div className="glass-panel rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-kemenkes-900/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-bold text-kemenkes-950">
              {activeSubMenu === 'puskesmas' ? 'Tabel Daftar Puskesmas' : 'Tabel Daftar RS & Klinik'} ({filteredList.length})
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPageBySubMenu({ puskesmas: 1, rs_klinik: 1 });
                }}
                placeholder="Cari nama / kode..."
                className="pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600 w-52"
              />
            </div>

            <select
              aria-label="Filter kecamatan Kabupaten Garut"
              value={filterKecId}
              onChange={(e) => {
                setFilterKecId(e.target.value);
                setPageBySubMenu({ puskesmas: 1, rs_klinik: 1 });
              }}
              className="px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
            >
              <option value="ALL">
                Semua Kecamatan Garut ({filterKecOptions.length})
              </option>
              {filterKecOptions.map((k) => (
                <option key={k.id} value={k.id}>
                  {k.name}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => {
                setFeedback(null);
                setName('');
                setKodeKemenkes('');
                setKategori(activeSubMenu === 'rs_klinik' ? 'Rumah Sakit Umum' : 'Non Rawat Inap');
                setKepalaPuskesmas('');
                setAddress('');
                setAddModalOpen(true);
              }}
              className="px-3.5 py-1.5 text-xs font-semibold bg-kemenkes-700 hover:bg-kemenkes-800 text-white rounded-xl transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{activeSubMenu === 'puskesmas' ? 'Tambah Puskesmas' : 'Tambah RS/Klinik'}</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-kemenkes-50">
              <tr className="border-b border-kemenkes-900/10 text-xs font-semibold text-kemenkes-900">
                <th className="py-2.5 pl-4 pr-2 w-10 text-center">No</th>
                <th className="py-2.5 px-3 whitespace-nowrap">
                  {activeSubMenu === 'puskesmas' ? 'Kode Kemenkes RI' : 'Kode RS / Kemenkes'}
                </th>
                <th className="py-2.5 px-3">
                  {activeSubMenu === 'puskesmas' ? 'Nama Puskesmas' : 'Nama RS / Klinik'}
                </th>
                <th className="py-2.5 px-3">Kecamatan &amp; Kab/Kota</th>
                <th className="py-2.5 px-3">
                  {activeSubMenu === 'puskesmas' ? 'Alamat & Kepala' : 'Alamat & Pimpinan'}
                </th>
                <th className="py-2.5 px-3 text-right">Kasus</th>
                <th className="py-2.5 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-kemenkes-900/8 text-xs sm:text-sm">
              {pagedList.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-10 px-6 text-center text-sm text-slate-500"
                  >
                    Tidak ada data yang cocok dengan filter pencarian.
                  </td>
                </tr>
              ) : (
                pagedList.map((pkm, idx) => {
                  const isEditing = editingId === pkm.id;
                  const isConfirmingDelete = confirmDeleteId === pkm.id;
                  const kecName =
                    kecamatanMap.get(pkm.kecamatanId)?.name ?? '-';
                  const kabName =
                    kabupatenMap.get(pkm.kabupatenKotaId)?.name ?? '-';
                  const totalCases = caseCountByPkm.get(pkm.id) ?? 0;
                  const displayCode = pkm.kodeKemenkes || pkm.code;

                  if (isEditing) {
                    return (
                      <tr key={pkm.id} className="bg-kemenkes-50/60">
                        <td className="py-2.5 pl-4 pr-2 text-center font-mono tabular-nums text-xs text-slate-500 align-top">
                          {startIdx + idx + 1}
                        </td>
                        <td className="py-2.5 px-3 align-top">
                          <input
                            type="text"
                            value={editDraft.kodeKemenkes}
                            onChange={(e) =>
                              setEditDraft((d) => ({
                                ...d,
                                kodeKemenkes: e.target.value,
                              }))
                            }
                            className="w-28 px-2 py-1 text-xs font-mono bg-white border border-kemenkes-600 rounded-lg focus:outline-none"
                          />
                        </td>
                        <td className="py-2.5 px-3 align-top space-y-1">
                          <input
                            type="text"
                            value={editDraft.name}
                            onChange={(e) =>
                              setEditDraft((d) => ({ ...d, name: e.target.value }))
                            }
                            className="w-full min-w-36 px-2 py-1 text-xs bg-white border border-kemenkes-600 rounded-lg focus:outline-none"
                          />
                          <select
                            value={editDraft.kategori}
                            onChange={(e) =>
                              setEditDraft((d) => ({
                                ...d,
                                kategori: e.target.value,
                              }))
                            }
                            className="w-full px-2 py-1 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none"
                          >
                            {activeSubMenu === 'puskesmas' ? (
                              <>
                                <option value="Non Rawat Inap">Non Rawat Inap</option>
                                <option value="Rawat Inap (DTP)">Rawat Inap (DTP)</option>
                              </>
                            ) : (
                              <>
                                <option value="Rumah Sakit Umum">Rumah Sakit Umum</option>
                                <option value="Rumah Sakit Khusus">Rumah Sakit Khusus</option>
                                <option value="Klinik Pratama">Klinik Pratama</option>
                                <option value="Klinik Utama">Klinik Utama</option>
                                <option value="RSIA">RSIA</option>
                              </>
                            )}
                          </select>
                        </td>
                        <td className="py-2.5 px-3 align-top space-y-1">
                          <select
                            value={editDraft.kabupatenKotaId}
                            onChange={(e) => {
                              const nextKab = e.target.value;
                              const firstKec = kecamatanList.find(
                                (k) => k.kabupatenKotaId === nextKab
                              );
                              setEditDraft((d) => ({
                                ...d,
                                kabupatenKotaId: nextKab,
                                kecamatanId: firstKec?.id ?? '',
                              }));
                            }}
                            className="w-full px-2 py-1 text-xs bg-white border border-kemenkes-600 rounded-lg focus:outline-none"
                          >
                            {kabupatenKotaList.map((k) => (
                              <option key={k.id} value={k.id}>
                                {k.name}
                              </option>
                            ))}
                          </select>
                          <select
                            value={editDraft.kecamatanId}
                            onChange={(e) =>
                              setEditDraft((d) => ({
                                ...d,
                                kecamatanId: e.target.value,
                              }))
                            }
                            className="w-full px-2 py-1 text-xs bg-white border border-kemenkes-600 rounded-lg focus:outline-none"
                          >
                            {kecamatanList
                              .filter((k) => k.kabupatenKotaId === editDraft.kabupatenKotaId)
                              .map((k) => (
                                <option key={k.id} value={k.id}>
                                  {k.name}
                                </option>
                              ))}
                          </select>
                        </td>
                        <td className="py-2.5 px-3 align-top space-y-1">
                          <input
                            type="text"
                            value={editDraft.kepalaPuskesmas}
                            onChange={(e) =>
                              setEditDraft((d) => ({
                                ...d,
                                kepalaPuskesmas: e.target.value,
                              }))
                            }
                            placeholder="Pimpinan / Kepala"
                            className="w-full min-w-36 px-2 py-1 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none"
                          />
                          <input
                            type="text"
                            value={editDraft.address}
                            onChange={(e) =>
                              setEditDraft((d) => ({
                                ...d,
                                address: e.target.value,
                              }))
                            }
                            placeholder="Alamat"
                            className="w-full min-w-36 px-2 py-1 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none"
                          />
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600 align-top">
                          {totalCases}
                        </td>
                        <td className="py-2.5 px-4 text-right whitespace-nowrap align-top">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => saveEdit(pkm.id)}
                              className="px-2.5 py-1 text-xs font-semibold bg-kemenkes-700 text-white rounded-lg hover:bg-kemenkes-800"
                            >
                              Simpan
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="px-2 py-1 text-xs font-medium text-slate-600 hover:text-slate-900"
                            >
                              Batal
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  }

                  return (
                    <tr
                      key={pkm.id}
                      className="hover:bg-kemenkes-50/40 transition-colors"
                    >
                      <td className="py-3 pl-4 pr-2 text-center font-mono tabular-nums text-xs text-slate-500">
                        {startIdx + idx + 1}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span className="inline-block font-mono tabular-nums text-xs font-bold text-kemenkes-900 bg-kemenkes-50 border border-kemenkes-200/80 px-2 py-0.5 rounded-md">
                          {displayCode}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-semibold text-kemenkes-950">
                          {pkm.name}
                        </div>
                        <div className="text-[11px] text-slate-500 flex flex-wrap items-center gap-1.5 mt-0.5">
                          {pkm.kategori && (
                            <span className="text-kemenkes-800 font-semibold">
                              {pkm.kategori}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="text-slate-800 font-medium text-xs">
                          Kec. {kecName}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {kabName}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <div
                          className="text-slate-800 text-xs max-w-[240px] truncate"
                          title={pkm.address}
                        >
                          {pkm.address}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate max-w-[240px]">
                          {pkm.kepalaPuskesmas}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-kemenkes-900">
                        {totalCases}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        {isConfirmingDelete ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleDelete(pkm)}
                              className="px-2 py-1 text-[11px] font-semibold bg-red-600 text-white rounded-lg hover:bg-red-700"
                            >
                              Hapus
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-1 text-[11px] font-medium text-slate-600 hover:text-slate-900"
                            >
                              Batal
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => startEdit(pkm)}
                              title="Ubah data"
                              aria-label={`Ubah ${pkm.name}`}
                              className="p-1.5 text-slate-600 hover:text-kemenkes-700 hover:bg-kemenkes-50 rounded-lg transition-colors"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(pkm.id)}
                              title="Hapus data"
                              aria-label={`Hapus ${pkm.name}`}
                              className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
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
                {startIdx + 1}–{Math.min(startIdx + PUSKESMAS_ROWS_PER_PAGE, totalRows)}
              </span>{' '}
              dari{' '}
              <span className="font-mono tabular-nums font-semibold text-kemenkes-950">
                {totalRows}
              </span>{' '}
              {activeSubMenu === 'puskesmas' ? 'puskesmas' : 'RS/klinik'} (maks.{' '}
              {PUSKESMAS_ROWS_PER_PAGE} baris/halaman)
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setActivePage(currentPage - 1)}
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
                    onClick={() => setActivePage(pageNum)}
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
                onClick={() => setActivePage(currentPage + 1)}
                className="px-2.5 py-1.5 text-xs font-medium bg-white border border-kemenkes-200 text-kemenkes-900 hover:bg-kemenkes-50 rounded-lg transition-colors inline-flex items-center gap-1 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <span>Berikutnya</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modal Form Tambah Puskesmas atau RS/Klinik */}
      {addModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          onClick={() => setAddModalOpen(false)}
        >
          <div
            className="glass-modal w-full max-w-lg rounded-2xl p-6 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-kemenkes-900/10 pb-3">
              <div className="flex items-center gap-2">
                <Plus className="w-4 h-4 text-kemenkes-700" />
                <h3 className="font-display text-base font-bold text-kemenkes-950">
                  {activeSubMenu === 'puskesmas' ? 'Tambah Data Puskesmas Baru' : 'Tambah Data Rumah Sakit / Klinik Baru'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                aria-label="Tutup modal"
                className="p-1 text-slate-500 hover:text-slate-800 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSingleSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {activeSubMenu === 'puskesmas' ? 'Nama Puskesmas' : 'Nama Rumah Sakit / Klinik'} <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={activeSubMenu === 'puskesmas' ? 'Contoh: Puskesmas Sukamaju' : 'Contoh: RSUD Dr. Slamet Garut'}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {activeSubMenu === 'puskesmas' ? 'Kode Kemenkes RI' : 'Kode RS / Kemenkes'}
                  </label>
                  <input
                    type="text"
                    value={kodeKemenkes}
                    onChange={(e) => setKodeKemenkes(e.target.value)}
                    placeholder="Contoh: 3205011"
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Kategori Layanan
                  </label>
                  <select
                    value={kategori}
                    onChange={(e) => setKategori(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                  >
                    {activeSubMenu === 'puskesmas' ? (
                      <>
                        <option value="Non Rawat Inap">Non Rawat Inap</option>
                        <option value="Rawat Inap (DTP)">Rawat Inap (DTP)</option>
                      </>
                    ) : (
                      <>
                        <option value="Rumah Sakit Umum">Rumah Sakit Umum</option>
                        <option value="Rumah Sakit Khusus">Rumah Sakit Khusus</option>
                        <option value="Klinik Pratama">Klinik Pratama</option>
                        <option value="Klinik Utama">Klinik Utama</option>
                        <option value="RSIA">RSIA</option>
                      </>
                    )}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Kabupaten
                  </label>
                  <input
                    type="text"
                    readOnly
                    value="Kabupaten Garut"
                    className="w-full px-3 py-2 text-sm bg-slate-100 border border-slate-200 rounded-xl text-slate-700"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Kecamatan <span className="text-red-600">*</span>
                  </label>
                  <select
                    value={kecamatanId}
                    onChange={(e) => setKecamatanId(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                  >
                    {singleKecOptions.map((k) => (
                      <option key={k.id} value={k.id}>
                        {k.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {activeSubMenu === 'puskesmas' ? 'Kepala Puskesmas' : 'Pimpinan / Direktur'}
                </label>
                <input
                  type="text"
                  value={kepalaPuskesmas}
                  onChange={(e) => setKepalaPuskesmas(e.target.value)}
                  placeholder={activeSubMenu === 'puskesmas' ? 'Contoh: dr. Siti Rahmawati' : 'Contoh: dr. H. Mohamad Badri'}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Alamat Lengkap
                </label>
                <textarea
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Jl. Raya Kesehatan No. 12, Kab. Garut..."
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600 resize-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAddModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 rounded-xl transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold bg-kemenkes-700 hover:bg-kemenkes-800 text-white rounded-xl transition-colors shadow-xs"
                >
                  {activeSubMenu === 'puskesmas' ? 'Simpan Puskesmas' : 'Simpan RS/Klinik'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
