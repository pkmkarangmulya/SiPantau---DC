import React, { useState } from 'react';
import {
  Building2,
  Check,
  Eye,
  EyeOff,
  Globe,
  KeyRound,
  Mail,
  MapPin,
  PanelTop,
  Phone,
  Save,
  Shield,
  ShieldCheck,
  UserCheck,
  UserCog,
} from 'lucide-react';
import { DinkesPageSettings, UserAccount } from '../types/dbd';
import { DEFAULT_DINKES_PAGE_SETTINGS } from '../utils/themeRegistry';

interface DinkesProfileViewProps {
  currentUser: UserAccount;
  rawAccount: UserAccount | null;
  dinkesSettings?: DinkesPageSettings;
  onUpdateDinkesSettings: (patch: Partial<DinkesPageSettings>) => void;
  onUpdateAccountProfile: (payload: {
    name: string;
    username?: string;
    email: string;
    nip: string;
    phone: string;
  }) => { ok: boolean; error?: string };
  onChangePassword: (payload: {
    currentPassword: string;
    newPassword: string;
  }) => { ok: boolean; error?: string };
}

type DinkesProfileTab = 'instansi' | 'pimpinan' | 'petugas' | 'keamanan' | 'header';

export function DinkesProfileView({
  currentUser,
  rawAccount,
  dinkesSettings = DEFAULT_DINKES_PAGE_SETTINGS,
  onUpdateDinkesSettings,
  onUpdateAccountProfile,
  onChangePassword,
}: DinkesProfileViewProps) {
  const [activeTab, setActiveTab] = useState<DinkesProfileTab>('instansi');

  // Form State: Profil Instansi
  const [instansiNama, setInstansiNama] = useState(
    dinkesSettings.instansiNama || 'Dinas Kesehatan Kabupaten Garut'
  );
  const [instansiKode, setInstansiKode] = useState(
    dinkesSettings.instansiKode || '3205'
  );
  const [tingkatWilayah, setTingkatWilayah] = useState(
    dinkesSettings.tingkatWilayah || 'Kabupaten Garut, Jawa Barat'
  );
  const [alamatKantor, setAlamatKantor] = useState(
    dinkesSettings.alamatKantor ||
      'Jl. Proklamasi No. 11, Jayaraga, Kec. Tarogong Kidul, Kabupaten Garut, Jawa Barat 44151'
  );
  const [teleponKantor, setTeleponKantor] = useState(
    dinkesSettings.teleponKantor || '(0262) 233174'
  );
  const [hotlineDbd, setHotlineDbd] = useState(
    dinkesSettings.hotlineDbd || '0811-2002-3205'
  );
  const [emailResmi, setEmailResmi] = useState(
    dinkesSettings.emailResmi || 'dinkes@garutkab.go.id'
  );
  const [websiteResmi, setWebsiteResmi] = useState(
    dinkesSettings.websiteResmi || 'https://dinkes.garutkab.go.id'
  );
  const [visiMisi, setVisiMisi] = useState(
    dinkesSettings.visiMisi ||
      'Mewujudkan Garut Sehat, Mandiri, dan Tanggap terhadap Pengendalian Penyakit Menular Arbovirosis melalui Penguatan Surveilans Terintegrasi dan Pemberdayaan Masyarakat.'
  );

  // Form State: Pimpinan & Pejabat
  const [kepalaDinkesNama, setKepalaDinkesNama] = useState(
    dinkesSettings.kepalaDinkesNama || 'dr. Hj. Leli Yuliani, MM'
  );
  const [kepalaDinkesNip, setKepalaDinkesNip] = useState(
    dinkesSettings.kepalaDinkesNip || '19760815 200501 2 008'
  );
  const [kepalaDinkesPangkat, setKepalaDinkesPangkat] = useState(
    dinkesSettings.kepalaDinkesPangkat || 'Pembina Utama Muda (IV/c)'
  );
  const [kabidP2pNama, setKabidP2pNama] = useState(
    dinkesSettings.kabidP2pNama || 'Asep Surachman, SKM., M.KM'
  );
  const [kabidP2pNip, setKabidP2pNip] = useState(
    dinkesSettings.kabidP2pNip || '19780512 200312 1 004'
  );

  // Form State: Akun Petugas Administrator
  const accountSource = rawAccount ?? currentUser;
  const [accountName, setAccountName] = useState(accountSource.name);
  const [accountUsername, setAccountUsername] = useState(
    accountSource.username || 'admin'
  );
  const [accountEmail, setAccountEmail] = useState(accountSource.email);
  const [accountNip, setAccountNip] = useState(accountSource.nip || '');
  const [accountPhone, setAccountPhone] = useState(accountSource.phone || '');

  // Form State: Keamanan Sandi
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);

  // Form State: Header Dinkes
  const [headerProfileTitle, setHeaderProfileTitle] = useState(
    dinkesSettings.headerProfileTitle || 'DINKES KAB. GARUT'
  );
  const [headerSubtitlePrefix, setHeaderSubtitlePrefix] = useState(
    dinkesSettings.headerSubtitlePrefix || 'Program DBD'
  );
  const [headerRoleLabel, setHeaderRoleLabel] = useState(
    dinkesSettings.headerRoleLabel || 'Dinas Kesehatan'
  );

  // Status message
  const [statusMsg, setStatusMsg] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const handleSaveInstansi = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateDinkesSettings({
      instansiNama: instansiNama.trim(),
      instansiKode: instansiKode.trim(),
      tingkatWilayah: tingkatWilayah.trim(),
      alamatKantor: alamatKantor.trim(),
      teleponKantor: teleponKantor.trim(),
      hotlineDbd: hotlineDbd.trim(),
      emailResmi: emailResmi.trim(),
      websiteResmi: websiteResmi.trim(),
      visiMisi: visiMisi.trim(),
    });
    setStatusMsg({
      type: 'success',
      text: 'Profil identitas Dinas Kesehatan berhasil disimpan.',
    });
  };

  const handleSavePimpinan = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateDinkesSettings({
      kepalaDinkesNama: kepalaDinkesNama.trim(),
      kepalaDinkesNip: kepalaDinkesNip.trim(),
      kepalaDinkesPangkat: kepalaDinkesPangkat.trim(),
      kabidP2pNama: kabidP2pNama.trim(),
      kabidP2pNip: kabidP2pNip.trim(),
    });
    setStatusMsg({
      type: 'success',
      text: 'Data pejabat dan pimpinan Dinas Kesehatan berhasil disimpan.',
    });
  };

  const handleSaveAccount = (e: React.FormEvent) => {
    e.preventDefault();
    const res = onUpdateAccountProfile({
      name: accountName.trim(),
      username: accountUsername.trim(),
      email: accountEmail.trim(),
      nip: accountNip.trim(),
      phone: accountPhone.trim(),
    });
    if (res.ok) {
      setStatusMsg({
        type: 'success',
        text: 'Profil akun administrator Dinkes berhasil disimpan.',
      });
    } else {
      setStatusMsg({
        type: 'error',
        text: res.error || 'Gagal menyimpan profil akun.',
      });
    }
  };

  const handleSavePassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword) {
      setStatusMsg({
        type: 'error',
        text: 'Kata sandi saat ini wajib diisi.',
      });
      return;
    }
    if (newPassword.length < 6) {
      setStatusMsg({
        type: 'error',
        text: 'Kata sandi baru minimal harus 6 karakter.',
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      setStatusMsg({
        type: 'error',
        text: 'Konfirmasi kata sandi baru tidak cocok.',
      });
      return;
    }

    const res = onChangePassword({
      currentPassword,
      newPassword,
    });
    if (res.ok) {
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setStatusMsg({
        type: 'success',
        text: 'Kata sandi berhasil diperbarui.',
      });
    } else {
      setStatusMsg({
        type: 'error',
        text: res.error || 'Gagal memperbarui kata sandi.',
      });
    }
  };

  const handleSaveHeader = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateDinkesSettings({
      headerProfileTitle: headerProfileTitle.trim(),
      headerSubtitlePrefix: headerSubtitlePrefix.trim(),
      headerRoleLabel: headerRoleLabel.trim(),
    });
    setStatusMsg({
      type: 'success',
      text: 'Pengaturan teks header profil Dinkes berhasil disimpan.',
    });
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header Banner */}
      <div className="glass-panel rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 border border-kemenkes-900/10">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-kemenkes-700 text-white flex items-center justify-center shrink-0 shadow-md">
            <Building2 className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold text-kemenkes-950 tracking-tight">
              Profil Dinas Kesehatan & Pengaturan Akun
            </h1>
            <p className="text-xs text-slate-600 mt-1 max-w-3xl">
              Kelola profil identitas resmi Dinas Kesehatan Kabupaten Garut, pimpinan instansi, akun administrator, dan konfigurasi tampilan header.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start md:self-center shrink-0">
          <span className="px-3 py-1.5 rounded-xl bg-kemenkes-50 border border-kemenkes-200 text-kemenkes-900 text-xs font-semibold flex items-center gap-1.5 shadow-xs">
            <ShieldCheck className="w-4 h-4 text-kemenkes-700" />
            <span>Kode Wilayah: {instansiKode}</span>
          </span>
          <span className="px-3 py-1.5 rounded-xl bg-emerald-100 text-emerald-900 text-xs font-semibold">
            Status: Aktif
          </span>
        </div>
      </div>

      {/* Notification Toast */}
      {statusMsg && (
        <div
          className={`p-4 rounded-xl flex items-center justify-between text-xs font-medium border animate-slide-down ${
            statusMsg.type === 'success'
              ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
              : 'bg-red-50 border-red-300 text-red-900'
          }`}
        >
          <div className="flex items-center gap-2">
            {statusMsg.type === 'success' ? (
              <Check className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <Shield className="w-4 h-4 text-red-600 shrink-0" />
            )}
            <span>{statusMsg.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setStatusMsg(null)}
            className="text-slate-400 hover:text-slate-600 font-bold ml-4"
          >
            ×
          </button>
        </div>
      )}

      {/* Tab Navigation */}
      <div className="flex items-center gap-2 border-b border-kemenkes-900/10 pb-3 overflow-x-auto">
        <button
          type="button"
          onClick={() => setActiveTab('instansi')}
          className={`px-4 py-2 text-xs font-semibold rounded-xl transition-all flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'instansi'
              ? 'bg-kemenkes-700 text-white shadow-xs'
              : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
          }`}
        >
          <Building2 className="w-4 h-4" />
          <span>Profil Instansi Dinkes</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('pimpinan')}
          className={`px-4 py-2 text-xs font-semibold rounded-xl transition-all flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'pimpinan'
              ? 'bg-kemenkes-700 text-white shadow-xs'
              : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
          }`}
        >
          <UserCheck className="w-4 h-4" />
          <span>Data Pejabat & Pimpinan</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('petugas')}
          className={`px-4 py-2 text-xs font-semibold rounded-xl transition-all flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'petugas'
              ? 'bg-kemenkes-700 text-white shadow-xs'
              : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
          }`}
        >
          <UserCog className="w-4 h-4" />
          <span>Profil Akun Administrator</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('keamanan')}
          className={`px-4 py-2 text-xs font-semibold rounded-xl transition-all flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'keamanan'
              ? 'bg-kemenkes-700 text-white shadow-xs'
              : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
          }`}
        >
          <KeyRound className="w-4 h-4" />
          <span>Keamanan & Sandi</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('header')}
          className={`px-4 py-2 text-xs font-semibold rounded-xl transition-all flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'header'
              ? 'bg-kemenkes-700 text-white shadow-xs'
              : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
          }`}
        >
          <PanelTop className="w-4 h-4" />
          <span>Tampilan Header Profil</span>
        </button>
      </div>

      {/* Tab 1: Profil Instansi Dinkes */}
      {activeTab === 'instansi' && (
        <div className="glass-panel rounded-2xl p-6 bg-white border border-slate-200 shadow-xs space-y-6">
          <div className="border-b border-slate-200 pb-4">
            <h2 className="font-display text-base font-bold text-kemenkes-950">
              Identitas Resmi Dinas Kesehatan
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Data instansi resmi yang digunakan pada kop pelaporan surveilans, verifikasi data, dan kontak publik.
            </p>
          </div>

          <form onSubmit={handleSaveInstansi} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Instansi Dinas Kesehatan
                </label>
                <input
                  type="text"
                  value={instansiNama}
                  onChange={(e) => setInstansiNama(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600 focus:bg-white"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Kode Wilayah / Instansi
                </label>
                <input
                  type="text"
                  value={instansiKode}
                  onChange={(e) => setInstansiKode(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600 focus:bg-white font-mono"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tingkat Cakupan Wilayah Administrasi
                </label>
                <input
                  type="text"
                  value={tingkatWilayah}
                  onChange={(e) => setTingkatWilayah(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600 focus:bg-white"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nomor Telepon Kantor
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    value={teleponKantor}
                    onChange={(e) => setTeleponKantor(e.target.value)}
                    className="w-full pl-9 pr-3.5 py-2.5 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600 focus:bg-white font-mono"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Alamat Kantor Dinas Kesehatan
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <textarea
                  rows={2}
                  value={alamatKantor}
                  onChange={(e) => setAlamatKantor(e.target.value)}
                  className="w-full pl-9 pr-3.5 py-2 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600 focus:bg-white resize-y"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Hotline Surveilans Arbovirosis (DBD)
                </label>
                <input
                  type="text"
                  value={hotlineDbd}
                  onChange={(e) => setHotlineDbd(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600 focus:bg-white font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Email Resmi Kedinasan
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="email"
                    value={emailResmi}
                    onChange={(e) => setEmailResmi(e.target.value)}
                    className="w-full pl-9 pr-3.5 py-2.5 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600 focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Website Resmi Portal Dinkes
                </label>
                <div className="relative">
                  <Globe className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="url"
                    value={websiteResmi}
                    onChange={(e) => setWebsiteResmi(e.target.value)}
                    className="w-full pl-9 pr-3.5 py-2.5 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600 focus:bg-white"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Visi & Sasaran Program Surveilans DBD Dinkes
              </label>
              <textarea
                rows={2}
                value={visiMisi}
                onChange={(e) => setVisiMisi(e.target.value)}
                className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600 focus:bg-white resize-y"
              />
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                className="px-5 py-2.5 bg-kemenkes-700 hover:bg-kemenkes-800 text-white text-xs font-semibold rounded-xl transition-colors flex items-center gap-2 shadow-xs"
              >
                <Save className="w-4 h-4" />
                <span>Simpan Profil Instansi</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Tab 2: Data Pejabat & Pimpinan */}
      {activeTab === 'pimpinan' && (
        <div className="glass-panel rounded-2xl p-6 bg-white border border-slate-200 shadow-xs space-y-6">
          <div className="border-b border-slate-200 pb-4">
            <h2 className="font-display text-base font-bold text-kemenkes-950">
              Data Pejabat & Penandatangan Dokumen Resmi
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Identitas Kepala Dinas Kesehatan dan Kepala Bidang P2P untuk titimangsa, laporan, dan verifikasi institusional.
            </p>
          </div>

          <form onSubmit={handleSavePimpinan} className="space-y-5">
            <div className="p-4 rounded-xl bg-kemenkes-50/70 border border-kemenkes-200 space-y-3">
              <div className="text-xs font-bold text-kemenkes-950 flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-kemenkes-700" />
                <span>Kepala Dinas Kesehatan</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="md:col-span-1">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Nama Lengkap & Gelar
                  </label>
                  <input
                    type="text"
                    value={kepalaDinkesNama}
                    onChange={(e) => setKepalaDinkesNama(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600 font-semibold"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    NIP Kepala Dinas
                  </label>
                  <input
                    type="text"
                    value={kepalaDinkesNip}
                    onChange={(e) => setKepalaDinkesNip(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600 font-mono"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Pangkat / Golongan Ruang
                  </label>
                  <input
                    type="text"
                    value={kepalaDinkesPangkat}
                    onChange={(e) => setKepalaDinkesPangkat(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                  />
                </div>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="text-xs font-bold text-slate-900 flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-emerald-700" />
                <span>Kepala Bidang Pencegahan & Pengendalian Penyakit (P2P)</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Nama Lengkap & Gelar Kabid P2P
                  </label>
                  <input
                    type="text"
                    value={kabidP2pNama}
                    onChange={(e) => setKabidP2pNama(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600 font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    NIP Kabid P2P
                  </label>
                  <input
                    type="text"
                    value={kabidP2pNip}
                    onChange={(e) => setKabidP2pNip(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600 font-mono"
                  />
                </div>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                className="px-5 py-2.5 bg-kemenkes-700 hover:bg-kemenkes-800 text-white text-xs font-semibold rounded-xl transition-colors flex items-center gap-2 shadow-xs"
              >
                <Save className="w-4 h-4" />
                <span>Simpan Data Pejabat</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Tab 3: Profil Akun Administrator */}
      {activeTab === 'petugas' && (
        <div className="glass-panel rounded-2xl p-6 bg-white border border-slate-200 shadow-xs space-y-6">
          <div className="border-b border-slate-200 pb-4">
            <h2 className="font-display text-base font-bold text-kemenkes-950">
              Profil Akun Petugas Administrator Dinkes
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Identitas akun aktif yang saat ini digunakan untuk login dan mengelola sistem.
            </p>
          </div>

          <form onSubmit={handleSaveAccount} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Lengkap Petugas / Administrator
                </label>
                <input
                  type="text"
                  value={accountName}
                  onChange={(e) => setAccountName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600 focus:bg-white font-semibold"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  NIP Petugas
                </label>
                <input
                  type="text"
                  value={accountNip}
                  onChange={(e) => setAccountNip(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600 focus:bg-white font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Username Login
                </label>
                <input
                  type="text"
                  value={accountUsername}
                  onChange={(e) => setAccountUsername(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600 focus:bg-white font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Email Kedinasan
                </label>
                <input
                  type="email"
                  value={accountEmail}
                  onChange={(e) => setAccountEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600 focus:bg-white"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nomor HP / WhatsApp
                </label>
                <input
                  type="text"
                  value={accountPhone}
                  onChange={(e) => setAccountPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600 focus:bg-white font-mono"
                />
              </div>
            </div>

            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between text-xs">
              <span className="text-slate-600 font-medium">Hak Akses Role Akun:</span>
              <span className="font-semibold text-kemenkes-900 bg-kemenkes-100 px-3 py-1 rounded-lg">
                Dinas Kesehatan (Super Administrator)
              </span>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                className="px-5 py-2.5 bg-kemenkes-700 hover:bg-kemenkes-800 text-white text-xs font-semibold rounded-xl transition-colors flex items-center gap-2 shadow-xs"
              >
                <Save className="w-4 h-4" />
                <span>Simpan Profil Akun</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Tab 4: Keamanan & Sandi */}
      {activeTab === 'keamanan' && (
        <div className="glass-panel rounded-2xl p-6 bg-white border border-slate-200 shadow-xs space-y-6 max-w-xl mx-auto">
          <div className="border-b border-slate-200 pb-4">
            <h2 className="font-display text-base font-bold text-kemenkes-950">
              Perbarui Kata Sandi Akun
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Amankan akun administrator Anda dengan memperbarui kata sandi secara berkala (minimal 6 karakter).
            </p>
          </div>

          <form onSubmit={handleSavePassword} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Kata Sandi Saat Ini
              </label>
              <div className="relative">
                <input
                  type={showCurrentPw ? 'text' : 'password'}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600 pr-10"
                  placeholder="Masukkan kata sandi saat ini"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPw(!showCurrentPw)}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                >
                  {showCurrentPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Kata Sandi Baru
              </label>
              <div className="relative">
                <input
                  type={showNewPw ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600 pr-10"
                  placeholder="Minimal 6 karakter"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowNewPw(!showNewPw)}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                >
                  {showNewPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Konfirmasi Kata Sandi Baru
              </label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                placeholder="Ulangi kata sandi baru"
                required
              />
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                className="px-5 py-2.5 bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-semibold rounded-xl transition-colors flex items-center gap-2 shadow-xs"
              >
                <KeyRound className="w-4 h-4" />
                <span>Perbarui Kata Sandi</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Tab 5: Tampilan Header Profil Dinkes */}
      {activeTab === 'header' && (
        <div className="glass-panel rounded-2xl p-6 bg-white border border-slate-200 shadow-xs space-y-6">
          <div className="border-b border-slate-200 pb-4">
            <h2 className="font-display text-base font-bold text-kemenkes-950">
              Kustomisasi Tampilan Header Profil Dinkes
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Atur teks judul profil dan label yang tampil pada Top Header Bar saat halaman Dinkes dibuka.
            </p>
          </div>

          <form onSubmit={handleSaveHeader} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Judul Profil Utama (Top Header)
                </label>
                <input
                  type="text"
                  value={headerProfileTitle}
                  onChange={(e) => setHeaderProfileTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600 font-bold"
                  placeholder="Contoh: DINKES KAB. GARUT"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Subtitle Profil Prefix
                </label>
                <input
                  type="text"
                  value={headerSubtitlePrefix}
                  onChange={(e) => setHeaderSubtitlePrefix(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                  placeholder="Contoh: Program DBD"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Label Role Petugas Dinkes
                </label>
                <input
                  type="text"
                  value={headerRoleLabel}
                  onChange={(e) => setHeaderRoleLabel(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                  placeholder="Contoh: Dinas Kesehatan"
                  required
                />
              </div>
            </div>

            {/* Live Preview Box */}
            <div className="mt-4 p-4 rounded-xl bg-slate-900 text-white space-y-2">
              <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-400">
                Pratinjau Tampilan Header Bar (Live Preview):
              </div>
              <div className="flex items-center justify-between p-3 rounded-lg bg-slate-800/80 border border-slate-700">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-emerald-600 flex items-center justify-center font-bold text-xs text-white">
                    GK
                  </div>
                  <div>
                    <div className="font-bold text-sm text-white">
                      {headerProfileTitle || 'DINKES KAB. GARUT'}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {headerSubtitlePrefix ? `${headerSubtitlePrefix} · ` : ''}Ringkasan Program
                    </div>
                  </div>
                </div>

                <div className="text-right">
                  <div className="font-semibold text-xs text-white">
                    {currentUser.name}
                  </div>
                  <div className="text-[10px] text-slate-400">
                    {headerRoleLabel || 'Dinas Kesehatan'}
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                className="px-5 py-2.5 bg-kemenkes-700 hover:bg-kemenkes-800 text-white text-xs font-semibold rounded-xl transition-colors flex items-center gap-2 shadow-xs"
              >
                <Save className="w-4 h-4" />
                <span>Simpan Tampilan Header</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
