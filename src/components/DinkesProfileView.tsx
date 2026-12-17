import { useEffect, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Globe,
  Mail,
  MapPin,
  Phone,
  PhoneCall,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import { DinkesPageSettings, DinkesProgramerEntry } from '../types/dbd';
import { DEFAULT_DINKES_PAGE_SETTINGS } from '../utils/themeRegistry';

export interface DinkesProfileViewProps {
  dinkesSettings?: DinkesPageSettings;
  onUpdateDinkesSettings?: (patch: Partial<DinkesPageSettings>) => void;
  onSaved?: () => void;
}

function buildInitialProgramerList(
  src: DinkesPageSettings
): DinkesProgramerEntry[] {
  if (Array.isArray(src.programerList)) {
    return src.programerList.map((item, idx) => ({
      id: item.id || `prog-${idx + 1}`,
      nama: item.nama || '',
      nip: item.nip || '',
      jabatan: item.jabatan || '',
      phone: item.phone || '',
    }));
  }
  const fallbackNama =
    src.programerNama || DEFAULT_DINKES_PAGE_SETTINGS.programerNama || '';
  const fallbackNip =
    src.programerNip || DEFAULT_DINKES_PAGE_SETTINGS.programerNip || '';
  const fallbackJabatan =
    src.programerJabatan ||
    DEFAULT_DINKES_PAGE_SETTINGS.programerJabatan ||
    '';
  const fallbackPhone =
    src.programerPhone || DEFAULT_DINKES_PAGE_SETTINGS.programerPhone || '';
  if (fallbackNama || fallbackNip || fallbackJabatan || fallbackPhone) {
    return [
      {
        id: 'prog-1',
        nama: fallbackNama,
        nip: fallbackNip,
        jabatan: fallbackJabatan,
        phone: fallbackPhone,
      },
    ];
  }
  return [];
}

export function DinkesProfileView({
  dinkesSettings = DEFAULT_DINKES_PAGE_SETTINGS,
  onUpdateDinkesSettings,
  onSaved,
}: DinkesProfileViewProps) {
  const [instansiNama, setInstansiNama] = useState(
    dinkesSettings.instansiNama || DEFAULT_DINKES_PAGE_SETTINGS.instansiNama || ''
  );
  const [instansiKode, setInstansiKode] = useState(
    dinkesSettings.instansiKode || DEFAULT_DINKES_PAGE_SETTINGS.instansiKode || ''
  );
  const [tingkatWilayah, setTingkatWilayah] = useState(
    dinkesSettings.tingkatWilayah ||
      DEFAULT_DINKES_PAGE_SETTINGS.tingkatWilayah ||
      ''
  );
  const [visiMisi, setVisiMisi] = useState(
    dinkesSettings.visiMisi || DEFAULT_DINKES_PAGE_SETTINGS.visiMisi || ''
  );

  const [kepalaDinkesNama, setKepalaDinkesNama] = useState(
    dinkesSettings.kepalaDinkesNama ||
      DEFAULT_DINKES_PAGE_SETTINGS.kepalaDinkesNama ||
      ''
  );
  const [kepalaDinkesNip, setKepalaDinkesNip] = useState(
    dinkesSettings.kepalaDinkesNip ||
      DEFAULT_DINKES_PAGE_SETTINGS.kepalaDinkesNip ||
      ''
  );
  const [kepalaDinkesPangkat, setKepalaDinkesPangkat] = useState(
    dinkesSettings.kepalaDinkesPangkat ||
      DEFAULT_DINKES_PAGE_SETTINGS.kepalaDinkesPangkat ||
      ''
  );

  const [kabidP2pNama, setKabidP2pNama] = useState(
    dinkesSettings.kabidP2pNama || DEFAULT_DINKES_PAGE_SETTINGS.kabidP2pNama || ''
  );
  const [kabidP2pNip, setKabidP2pNip] = useState(
    dinkesSettings.kabidP2pNip || DEFAULT_DINKES_PAGE_SETTINGS.kabidP2pNip || ''
  );
  const [kabidP2pJabatan, setKabidP2pJabatan] = useState(
    dinkesSettings.kabidP2pJabatan ||
      DEFAULT_DINKES_PAGE_SETTINGS.kabidP2pJabatan ||
      ''
  );

  const [subKoordNama, setSubKoordNama] = useState(
    dinkesSettings.subKoordNama || DEFAULT_DINKES_PAGE_SETTINGS.subKoordNama || ''
  );
  const [subKoordNip, setSubKoordNip] = useState(
    dinkesSettings.subKoordNip || DEFAULT_DINKES_PAGE_SETTINGS.subKoordNip || ''
  );
  const [subKoordJabatan, setSubKoordJabatan] = useState(
    dinkesSettings.subKoordJabatan ||
      DEFAULT_DINKES_PAGE_SETTINGS.subKoordJabatan ||
      ''
  );

  const [programerList, setProgramerList] = useState<DinkesProgramerEntry[]>(() =>
    buildInitialProgramerList(dinkesSettings)
  );

  const [alamatKantor, setAlamatKantor] = useState(
    dinkesSettings.alamatKantor || DEFAULT_DINKES_PAGE_SETTINGS.alamatKantor || ''
  );
  const [teleponKantor, setTeleponKantor] = useState(
    dinkesSettings.teleponKantor ||
      DEFAULT_DINKES_PAGE_SETTINGS.teleponKantor ||
      ''
  );
  const [hotlineDbd, setHotlineDbd] = useState(
    dinkesSettings.hotlineDbd || DEFAULT_DINKES_PAGE_SETTINGS.hotlineDbd || ''
  );
  const [emailResmi, setEmailResmi] = useState(
    dinkesSettings.emailResmi || DEFAULT_DINKES_PAGE_SETTINGS.emailResmi || ''
  );
  const [websiteResmi, setWebsiteResmi] = useState(
    dinkesSettings.websiteResmi || DEFAULT_DINKES_PAGE_SETTINGS.websiteResmi || ''
  );

  const [headerTitle, setHeaderTitle] = useState(
    dinkesSettings.headerProfileTitle
  );
  const [headerRoleLabel, setHeaderRoleLabel] = useState(
    dinkesSettings.headerRoleLabel
  );
  const [headerSubPrefix, setHeaderSubPrefix] = useState(
    dinkesSettings.headerSubtitlePrefix
  );

  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);

  const syncFromSettings = (src: DinkesPageSettings) => {
    setInstansiNama(
      src.instansiNama || DEFAULT_DINKES_PAGE_SETTINGS.instansiNama || ''
    );
    setInstansiKode(
      src.instansiKode || DEFAULT_DINKES_PAGE_SETTINGS.instansiKode || ''
    );
    setTingkatWilayah(
      src.tingkatWilayah || DEFAULT_DINKES_PAGE_SETTINGS.tingkatWilayah || ''
    );
    setVisiMisi(src.visiMisi || DEFAULT_DINKES_PAGE_SETTINGS.visiMisi || '');

    setKepalaDinkesNama(
      src.kepalaDinkesNama || DEFAULT_DINKES_PAGE_SETTINGS.kepalaDinkesNama || ''
    );
    setKepalaDinkesNip(
      src.kepalaDinkesNip || DEFAULT_DINKES_PAGE_SETTINGS.kepalaDinkesNip || ''
    );
    setKepalaDinkesPangkat(
      src.kepalaDinkesPangkat ||
        DEFAULT_DINKES_PAGE_SETTINGS.kepalaDinkesPangkat ||
        ''
    );

    setKabidP2pNama(
      src.kabidP2pNama || DEFAULT_DINKES_PAGE_SETTINGS.kabidP2pNama || ''
    );
    setKabidP2pNip(
      src.kabidP2pNip || DEFAULT_DINKES_PAGE_SETTINGS.kabidP2pNip || ''
    );
    setKabidP2pJabatan(
      src.kabidP2pJabatan || DEFAULT_DINKES_PAGE_SETTINGS.kabidP2pJabatan || ''
    );

    setSubKoordNama(
      src.subKoordNama || DEFAULT_DINKES_PAGE_SETTINGS.subKoordNama || ''
    );
    setSubKoordNip(
      src.subKoordNip || DEFAULT_DINKES_PAGE_SETTINGS.subKoordNip || ''
    );
    setSubKoordJabatan(
      src.subKoordJabatan || DEFAULT_DINKES_PAGE_SETTINGS.subKoordJabatan || ''
    );

    setProgramerList(buildInitialProgramerList(src));

    setAlamatKantor(
      src.alamatKantor || DEFAULT_DINKES_PAGE_SETTINGS.alamatKantor || ''
    );
    setTeleponKantor(
      src.teleponKantor || DEFAULT_DINKES_PAGE_SETTINGS.teleponKantor || ''
    );
    setHotlineDbd(
      src.hotlineDbd || DEFAULT_DINKES_PAGE_SETTINGS.hotlineDbd || ''
    );
    setEmailResmi(
      src.emailResmi || DEFAULT_DINKES_PAGE_SETTINGS.emailResmi || ''
    );
    setWebsiteResmi(
      src.websiteResmi || DEFAULT_DINKES_PAGE_SETTINGS.websiteResmi || ''
    );

    setHeaderTitle(src.headerProfileTitle);
    setHeaderRoleLabel(src.headerRoleLabel);
    setHeaderSubPrefix(src.headerSubtitlePrefix);
  };

  useEffect(() => {
    syncFromSettings(dinkesSettings);
  }, [dinkesSettings]);

  const handleAddProgramer = () => {
    setProgramerList((prev) => [
      ...prev,
      {
        id: `prog-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        nama: '',
        nip: '',
        jabatan: 'Programer Pengelola DBD, Chikungunya & Malaria',
        phone: '',
      },
    ]);
  };

  const handleUpdateProgramer = (
    id: string,
    field: keyof Omit<DinkesProgramerEntry, 'id'>,
    value: string
  ) => {
    setProgramerList((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
  };

  const handleRemoveProgramer = (id: string) => {
    setProgramerList((prev) => prev.filter((item) => item.id !== id));
  };

  const handleSaveAll = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onUpdateDinkesSettings) return;

    const cleanedProgramers = programerList
      .map((item) => ({
        id: item.id,
        nama: item.nama.trim(),
        nip: item.nip.trim(),
        jabatan:
          item.jabatan.trim() ||
          'Programer Pengelola DBD, Chikungunya & Malaria',
        phone: item.phone.trim(),
      }))
      .filter((item) => item.nama || item.nip || item.phone);

    const primaryProgramer = cleanedProgramers[0];

    onUpdateDinkesSettings({
      instansiNama:
        instansiNama.trim() ||
        DEFAULT_DINKES_PAGE_SETTINGS.instansiNama ||
        'Dinas Kesehatan Kabupaten Garut',
      instansiKode: instansiKode.trim() || '3205',
      tingkatWilayah: tingkatWilayah.trim() || 'Kabupaten Garut, Jawa Barat',
      visiMisi: visiMisi.trim(),
      kepalaDinkesNama: kepalaDinkesNama.trim(),
      kepalaDinkesNip: kepalaDinkesNip.trim(),
      kepalaDinkesPangkat: kepalaDinkesPangkat.trim(),
      kabidP2pNama: kabidP2pNama.trim(),
      kabidP2pNip: kabidP2pNip.trim(),
      kabidP2pJabatan: kabidP2pJabatan.trim() || 'Kepala Bidang P2P',
      subKoordNama: subKoordNama.trim(),
      subKoordNip: subKoordNip.trim(),
      subKoordJabatan:
        subKoordJabatan.trim() || 'Sub-Koordinator P2PM & Penyakit Tular Vektor',
      programerList: cleanedProgramers,
      programerNama: primaryProgramer?.nama || '',
      programerNip: primaryProgramer?.nip || '',
      programerJabatan:
        primaryProgramer?.jabatan ||
        'Programer Pengelola DBD, Chikungunya & Malaria',
      programerPhone: primaryProgramer?.phone || '',
      alamatKantor: alamatKantor.trim(),
      teleponKantor: teleponKantor.trim(),
      hotlineDbd: hotlineDbd.trim(),
      emailResmi: emailResmi.trim(),
      websiteResmi: websiteResmi.trim(),
      headerProfileTitle: headerTitle.trim() || 'DINKES KAB. GARUT',
      headerRoleLabel: headerRoleLabel.trim() || 'Dinas Kesehatan',
      headerSubtitlePrefix: headerSubPrefix.trim(),
    });

    setSaveFeedback(
      'Profil resmi Dinas Kesehatan berhasil diperbarui dan disinkronkan.'
    );
    onSaved?.();
  };

  const leadershipRows = [
    {
      key: 'kepala-dinas',
      roleTitle: 'Kepala Dinas',
      name: kepalaDinkesNama,
      jabatan: kepalaDinkesPangkat || 'Pimpinan Instansi',
      nip: kepalaDinkesNip,
      contact: null as string | null,
    },
    {
      key: 'kepala-bidang',
      roleTitle: 'Kepala Bidang',
      name: kabidP2pNama,
      jabatan: kabidP2pJabatan || 'Kepala Bidang P2P',
      nip: kabidP2pNip,
      contact: null as string | null,
    },
    {
      key: 'sub-koordinator',
      roleTitle: 'Sub-Koordinator',
      name: subKoordNama,
      jabatan: subKoordJabatan || 'Sub-Koordinator P2PM & Penyakit Tular Vektor',
      nip: subKoordNip,
      contact: null as string | null,
    },
    ...(programerList.length > 0
      ? programerList.map((prog, index) => ({
          key: prog.id,
          roleTitle:
            programerList.length > 1 ? `Programer ${index + 1}` : 'Programer',
          name: prog.nama,
          jabatan:
            prog.jabatan || 'Programer Pengelola DBD, Chikungunya & Malaria',
          nip: prog.nip,
          contact: prog.phone || null,
        }))
      : [
          {
            key: 'programer-empty',
            roleTitle: 'Programer',
            name: '-',
            jabatan: 'Programer Pengelola DBD, Chikungunya & Malaria',
            nip: '-',
            contact: null as string | null,
          },
        ]),
  ];

  return (
    <div className="space-y-6">
      {/* Ringkasan Profil Resmi Dinas Kesehatan */}
      <section className="glass-panel rounded-2xl p-6 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-kemenkes-900/10">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-kemenkes-50 border border-kemenkes-200 flex items-center justify-center text-kemenkes-700 shrink-0">
              <Building2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="font-display text-xl font-bold text-kemenkes-950 truncate">
                {instansiNama || 'Dinas Kesehatan'}
              </h1>
              <p className="text-xs text-slate-600 mt-1 tabular-nums">
                Kode Wilayah:{' '}
                <span className="font-mono font-semibold text-kemenkes-900">
                  {instansiKode || '-'}
                </span>
                {' · '}
                {tingkatWilayah || '-'}
              </p>
            </div>
          </div>

          <div className="text-right text-xs text-slate-600 space-y-0.5 tabular-nums">
            <div className="font-semibold text-kemenkes-900">
              {headerTitle || 'DINKES KAB. GARUT'}
            </div>
            <div>
              {headerRoleLabel || 'Dinas Kesehatan'}
              {headerSubPrefix ? ` · ${headerSubPrefix}` : ''}
            </div>
          </div>
        </div>

        {/* Visi & Misi + Alamat & Kontak */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pb-5 border-b border-kemenkes-900/10">
          <div className="lg:col-span-7 space-y-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-kemenkes-800">
              Visi &amp; Misi Program Pengendalian Penyakit
            </h2>
            <p className="text-sm text-slate-700 leading-relaxed">
              {visiMisi || 'Belum diisi.'}
            </p>
          </div>

          <div className="lg:col-span-5 space-y-2.5 text-xs text-slate-700">
            <h2 className="text-xs font-bold uppercase tracking-wider text-kemenkes-800">
              Alamat &amp; Kontak Resmi
            </h2>
            <div className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-kemenkes-700 shrink-0 mt-0.5" />
              <span className="leading-relaxed">{alamatKantor || '-'}</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 tabular-nums">
              <div className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-kemenkes-700 shrink-0" />
                <span className="font-mono">{teleponKantor || '-'}</span>
              </div>
              <div className="flex items-center gap-2">
                <PhoneCall className="w-3.5 h-3.5 text-kemenkes-700 shrink-0" />
                <span className="font-mono">Hotline: {hotlineDbd || '-'}</span>
              </div>
              <div className="flex items-center gap-2 min-w-0">
                <Mail className="w-3.5 h-3.5 text-kemenkes-700 shrink-0" />
                <span className="truncate">{emailResmi || '-'}</span>
              </div>
              <div className="flex items-center gap-2 min-w-0">
                <Globe className="w-3.5 h-3.5 text-kemenkes-700 shrink-0" />
                <span className="truncate">{websiteResmi || '-'}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Struktur Pejabat & Programer Dinkes */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-kemenkes-700" />
            <h2 className="font-display text-sm font-bold text-kemenkes-950">
              Struktur Pejabat &amp; Pengelola Program Dinas Kesehatan
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {leadershipRows.map((item) => (
              <div
                key={item.key}
                className="p-4 rounded-xl bg-white/75 border border-kemenkes-900/10 space-y-1.5"
              >
                <div className="text-[11px] font-bold uppercase tracking-wider text-kemenkes-700">
                  {item.roleTitle}
                </div>
                <div className="font-display text-sm font-bold text-kemenkes-950 leading-snug">
                  {item.name || '-'}
                </div>
                <div className="text-xs text-slate-600 leading-snug">
                  {item.jabatan}
                </div>
                <div className="pt-1 text-[11px] font-mono tabular-nums text-slate-500">
                  NIP: {item.nip || '-'}
                </div>
                {item.contact && (
                  <div className="text-[11px] font-mono tabular-nums text-kemenkes-800">
                    HP/WA: {item.contact}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Form Kelola Profil Dinas Kesehatan */}
      {onUpdateDinkesSettings && (
        <form
          onSubmit={handleSaveAll}
          className="glass-panel rounded-2xl p-6 space-y-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-kemenkes-900/10">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-kemenkes-50 border border-kemenkes-200 flex items-center justify-center text-kemenkes-700">
                <UserCheck className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-display text-base font-bold text-kemenkes-950">
                  Perbarui Data Profil Dinas Kesehatan
                </h2>
                <p className="text-xs text-slate-600">
                  Perubahan akan otomatis diperbarui pada profil resmi instansi dan dokumen laporan
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  syncFromSettings(dinkesSettings);
                  setSaveFeedback(null);
                }}
                className="px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-xl flex items-center gap-1.5 whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Input</span>
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-kemenkes-700 hover:bg-kemenkes-800 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 shadow-xs whitespace-nowrap"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Simpan Profil Dinkes</span>
              </button>
            </div>
          </div>

          {saveFeedback && (
            <div
              role="status"
              className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800 flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{saveFeedback}</span>
            </div>
          )}

          {/* Bagian 1: Identitas Instansi */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-kemenkes-800">
              1. Identitas Resmi Instansi &amp; Visi Misi
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Resmi Instansi <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={instansiNama}
                  onChange={(e) => setInstansiNama(e.target.value)}
                  placeholder="Dinas Kesehatan Kabupaten Garut"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Kode Wilayah Kemendagri
                </label>
                <input
                  type="text"
                  value={instansiKode}
                  onChange={(e) => setInstansiKode(e.target.value)}
                  placeholder="3205"
                  className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tingkat / Wilayah Kerja
                </label>
                <input
                  type="text"
                  value={tingkatWilayah}
                  onChange={(e) => setTingkatWilayah(e.target.value)}
                  placeholder="Kabupaten Garut, Jawa Barat"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Visi &amp; Misi Program Pengendalian Penyakit
              </label>
              <textarea
                rows={2}
                value={visiMisi}
                onChange={(e) => setVisiMisi(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600 resize-y"
              />
            </div>
          </div>

          {/* Bagian 2: Pejabat Struktural & Programer */}
          <div className="space-y-4 pt-4 border-t border-kemenkes-900/10">
            <h3 className="text-xs font-bold uppercase tracking-wider text-kemenkes-800">
              2. Pejabat Struktural &amp; Pengelola Program
            </h3>

            {/* Kepala Dinas */}
            <div className="rounded-xl border border-kemenkes-200/80 overflow-hidden bg-white/55">
              <div className="px-4 py-2.5 bg-kemenkes-100/85 border-b border-kemenkes-200/80 flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-kemenkes-950">
                  Kepala Dinas
                </span>
                <span className="text-[11px] font-medium text-kemenkes-800">
                  Pimpinan Instansi
                </span>
              </div>
              <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nama Kepala Dinas
                  </label>
                  <input
                    type="text"
                    value={kepalaDinkesNama}
                    onChange={(e) => setKepalaDinkesNama(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    NIP Kepala Dinas
                  </label>
                  <input
                    type="text"
                    value={kepalaDinkesNip}
                    onChange={(e) => setKepalaDinkesNip(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Pangkat / Golongan Kepala Dinas
                  </label>
                  <input
                    type="text"
                    value={kepalaDinkesPangkat}
                    onChange={(e) => setKepalaDinkesPangkat(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                  />
                </div>
              </div>
            </div>

            {/* Kepala Bidang */}
            <div className="rounded-xl border border-kemenkes-200/80 overflow-hidden bg-white/55">
              <div className="px-4 py-2.5 bg-kemenkes-100/85 border-b border-kemenkes-200/80 flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-kemenkes-950">
                  Kepala Bidang
                </span>
                <span className="text-[11px] font-medium text-kemenkes-800">
                  Bidang Pencegahan &amp; Pengendalian Penyakit (P2P)
                </span>
              </div>
              <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nama Kepala Bidang
                  </label>
                  <input
                    type="text"
                    value={kabidP2pNama}
                    onChange={(e) => setKabidP2pNama(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    NIP Kepala Bidang
                  </label>
                  <input
                    type="text"
                    value={kabidP2pNip}
                    onChange={(e) => setKabidP2pNip(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Jabatan Kepala Bidang
                  </label>
                  <input
                    type="text"
                    value={kabidP2pJabatan}
                    onChange={(e) => setKabidP2pJabatan(e.target.value)}
                    placeholder="Kepala Bidang P2P"
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                  />
                </div>
              </div>
            </div>

            {/* Sub-Koordinator */}
            <div className="rounded-xl border border-kemenkes-200/80 overflow-hidden bg-white/55">
              <div className="px-4 py-2.5 bg-kemenkes-100/85 border-b border-kemenkes-200/80 flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-kemenkes-950">
                  Sub-Koordinator
                </span>
                <span className="text-[11px] font-medium text-kemenkes-800">
                  P2PM &amp; Penyakit Tular Vektor
                </span>
              </div>
              <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nama Sub-Koordinator
                  </label>
                  <input
                    type="text"
                    value={subKoordNama}
                    onChange={(e) => setSubKoordNama(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    NIP Sub-Koordinator
                  </label>
                  <input
                    type="text"
                    value={subKoordNip}
                    onChange={(e) => setSubKoordNip(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Jabatan Sub-Koordinator
                  </label>
                  <input
                    type="text"
                    value={subKoordJabatan}
                    onChange={(e) => setSubKoordJabatan(e.target.value)}
                    placeholder="Sub-Koordinator P2PM & Penyakit Tular Vektor"
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                  />
                </div>
              </div>
            </div>

            {/* Programer */}
            <div className="rounded-xl border border-kemenkes-200/80 overflow-hidden bg-white/55">
              <div className="px-4 py-2.5 bg-kemenkes-100/85 border-b border-kemenkes-200/80 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-kemenkes-950">
                    Programer
                  </span>
                  <span className="text-[11px] font-mono tabular-nums text-kemenkes-800 font-semibold">
                    ({programerList.length} Pengelola)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleAddProgramer}
                  className="px-3 py-1.5 text-xs font-semibold bg-kemenkes-700 hover:bg-kemenkes-800 text-white rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah Programer</span>
                </button>
              </div>

              <div className="p-4 space-y-4">
                {programerList.length === 0 ? (
                  <div className="py-5 px-4 text-center rounded-xl border border-dashed border-kemenkes-300 bg-white/60 space-y-2">
                    <p className="text-xs text-slate-600">
                      Belum ada daftar nama Programer yang ditambahkan.
                    </p>
                    <button
                      type="button"
                      onClick={handleAddProgramer}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-kemenkes-700 hover:bg-kemenkes-800 text-white rounded-lg transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Tambah Programer</span>
                    </button>
                  </div>
                ) : (
                  programerList.map((prog, idx) => (
                    <div
                      key={prog.id}
                      className="pt-3 first:pt-0 border-t first:border-t-0 border-kemenkes-900/10 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-kemenkes-900 tabular-nums">
                          Programer #{idx + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveProgramer(prog.id)}
                          className="px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-50 border border-red-200 rounded-lg transition-colors flex items-center gap-1 whitespace-nowrap shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Hapus</span>
                        </button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Nama Programer
                          </label>
                          <input
                            type="text"
                            value={prog.nama}
                            onChange={(e) =>
                              handleUpdateProgramer(
                                prog.id,
                                'nama',
                                e.target.value
                              )
                            }
                            placeholder="Nama lengkap programer"
                            className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            NIP Programer
                          </label>
                          <input
                            type="text"
                            value={prog.nip}
                            onChange={(e) =>
                              handleUpdateProgramer(
                                prog.id,
                                'nip',
                                e.target.value
                              )
                            }
                            placeholder="NIP / NRP"
                            className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Jabatan / Bidang Programer
                          </label>
                          <input
                            type="text"
                            value={prog.jabatan}
                            onChange={(e) =>
                              handleUpdateProgramer(
                                prog.id,
                                'jabatan',
                                e.target.value
                              )
                            }
                            placeholder="Programer DBD, Chikungunya & Malaria"
                            className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            No. HP / WhatsApp Programer
                          </label>
                          <input
                            type="text"
                            value={prog.phone}
                            onChange={(e) =>
                              handleUpdateProgramer(
                                prog.id,
                                'phone',
                                e.target.value
                              )
                            }
                            placeholder="0812-xxxx-xxxx"
                            className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                          />
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Bagian 3: Alamat & Kontak Resmi */}
          <div className="space-y-4 pt-4 border-t border-kemenkes-900/10">
            <h3 className="text-xs font-bold uppercase tracking-wider text-kemenkes-800">
              3. Alamat &amp; Kontak Resmi Instansi
            </h3>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Alamat Lengkap Kantor Dinas Kesehatan
              </label>
              <textarea
                rows={2}
                value={alamatKantor}
                onChange={(e) => setAlamatKantor(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600 resize-y"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Telepon Kantor
                </label>
                <input
                  type="text"
                  value={teleponKantor}
                  onChange={(e) => setTeleponKantor(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Hotline Surveilans / DBD
                </label>
                <input
                  type="text"
                  value={hotlineDbd}
                  onChange={(e) => setHotlineDbd(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Email Resmi Instansi
                </label>
                <input
                  type="email"
                  value={emailResmi}
                  onChange={(e) => setEmailResmi(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Website Resmi
                </label>
                <input
                  type="url"
                  value={websiteResmi}
                  onChange={(e) => setWebsiteResmi(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                />
              </div>
            </div>
          </div>

          {/* Bagian 4: Identitas Header Portal */}
          <div className="space-y-4 pt-4 border-t border-kemenkes-900/10">
            <h3 className="text-xs font-bold uppercase tracking-wider text-kemenkes-800">
              4. Identitas Tampilan Header Portal Dinkes
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Judul Instansi Header
                </label>
                <input
                  type="text"
                  required
                  value={headerTitle}
                  onChange={(e) => setHeaderTitle(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Label Peran Header
                </label>
                <input
                  type="text"
                  required
                  value={headerRoleLabel}
                  onChange={(e) => setHeaderRoleLabel(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Prefix Subjudul Header
                </label>
                <input
                  type="text"
                  value={headerSubPrefix}
                  onChange={(e) => setHeaderSubPrefix(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                />
              </div>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
