import { useEffect, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Cloud,
  CloudOff,
  Eye,
  EyeOff,
  KeyRound,
  Mail,
  Save,
  ShieldCheck,
  UserCog,
} from 'lucide-react';
import { DinkesPageSettings, UserAccount } from '../types/dbd';
import { DEFAULT_DINKES_PAGE_SETTINGS } from '../utils/themeRegistry';

export interface DinkesProfileViewProps {
  currentUser: UserAccount;
  rawAccount?: UserAccount | null;
  dinkesSettings?: DinkesPageSettings;
  firebaseConnected?: boolean;
  isFirebaseAdmin?: boolean;
  firebaseAuthEmail?: string | null;
  cloudSynced?: boolean;
  hasLinkedEmail?: boolean;
  onConnectGoogleAdmin?: () => Promise<{ ok: boolean; error?: string }>;
  onUpdateDinkesSettings?: (patch: Partial<DinkesPageSettings>) => void;
  onUpdateAccountProfile?: (payload: {
    name: string;
    username?: string;
    email: string;
    nip: string;
    phone: string;
  }) => { ok: boolean; error?: string };
  onChangePassword?: (payload: {
    currentPassword: string;
    newPassword: string;
  }) => Promise<{ ok: boolean; error?: string }> | { ok: boolean; error?: string };
  onLinkEmail?: (
    email: string
  ) => Promise<{ ok: boolean; message?: string; error?: string }>;
}

export function DinkesProfileView({
  currentUser,
  rawAccount,
  dinkesSettings = DEFAULT_DINKES_PAGE_SETTINGS,
  firebaseConnected = false,
  isFirebaseAdmin = false,
  firebaseAuthEmail = null,
  cloudSynced = false,
  hasLinkedEmail = false,
  onConnectGoogleAdmin,
  onUpdateDinkesSettings,
  onUpdateAccountProfile,
  onChangePassword,
  onLinkEmail,
}: DinkesProfileViewProps) {
  const accountSource = rawAccount ?? currentUser;

  const [name, setName] = useState(accountSource.name);
  const [username] = useState(accountSource.username || '');
  const [email, setEmail] = useState(accountSource.email || '');
  const [nip, setNip] = useState(accountSource.nip || '-');
  const [phone, setPhone] = useState(accountSource.phone || '-');
  const [accMsg, setAccMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  const [linkEmailInput, setLinkEmailInput] = useState(accountSource.email || '');
  const [linkLoading, setLinkLoading] = useState(false);
  const [googleAuthLoading, setGoogleAuthLoading] = useState(false);
  const [linkMsg, setLinkMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [pwLoading, setPwLoading] = useState(false);
  const [pwMsg, setPwMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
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
  const [instansiMsg, setInstansiMsg] = useState<string | null>(null);

  useEffect(() => {
    setName(accountSource.name);
    setEmail(accountSource.email || '');
    setLinkEmailInput(accountSource.email || '');
    setNip(accountSource.nip || '-');
    setPhone(accountSource.phone || '-');
  }, [
    accountSource.name,
    accountSource.email,
    accountSource.nip,
    accountSource.phone,
  ]);

  useEffect(() => {
    setHeaderTitle(dinkesSettings.headerProfileTitle);
    setHeaderRoleLabel(dinkesSettings.headerRoleLabel);
    setHeaderSubPrefix(dinkesSettings.headerSubtitlePrefix);
  }, [
    dinkesSettings.headerProfileTitle,
    dinkesSettings.headerRoleLabel,
    dinkesSettings.headerSubtitlePrefix,
  ]);

  const handleLinkEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onLinkEmail) return;
    setLinkMsg(null);
    setLinkLoading(true);
    try {
      const res = await onLinkEmail(linkEmailInput);
      if (res.ok) {
        setEmail(linkEmailInput.trim().toLowerCase());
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

  const handleSaveAccount = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onUpdateAccountProfile) return;
    setAccMsg(null);
    const res = onUpdateAccountProfile({
      name,
      username,
      email,
      nip,
      phone,
    });
    if (res.ok) {
      setAccMsg({
        type: 'ok',
        text: 'Profil akun administrator berhasil diperbarui.',
      });
    } else {
      setAccMsg({
        type: 'err',
        text: res.error || 'Gagal memperbarui profil akun.',
      });
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onChangePassword) return;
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

  const handleSaveInstansi = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onUpdateDinkesSettings) return;
    onUpdateDinkesSettings({
      headerProfileTitle: headerTitle.trim() || 'DINKES KAB. GARUT',
      headerRoleLabel: headerRoleLabel.trim() || 'Admin Dinkes',
      headerSubtitlePrefix: headerSubPrefix.trim(),
    });
    setInstansiMsg('Identitas header Dinas Kesehatan berhasil disimpan.');
  };

  return (
    <div className="space-y-6">
      {/* Status Koneksi Cloud & Penautan Email */}
      <section className="glass-panel rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-kemenkes-50 border border-kemenkes-200 flex items-center justify-center text-kemenkes-700 shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-display text-lg font-bold text-kemenkes-950">
                Profil Akun & Status Cloud Firestore
              </h1>
              <p className="text-xs text-slate-600 mt-0.5">
                {accountSource.unitName} · Username:{' '}
                <span className="font-mono font-semibold text-kemenkes-900">
                  {accountSource.username || '-'}
                </span>{' '}
                · Auth:{' '}
                <span className="font-mono text-slate-700">
                  {firebaseAuthEmail || 'Lokal'}
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border ${
                firebaseConnected
                  ? isFirebaseAdmin
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-amber-50 border-amber-200 text-amber-800'
                  : 'bg-amber-50 border-amber-200 text-amber-800'
              }`}
            >
              {firebaseConnected ? (
                <Cloud className="w-3.5 h-3.5" />
              ) : (
                <CloudOff className="w-3.5 h-3.5" />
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
            </span>

            <span
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border ${
                hasLinkedEmail && accountSource.email
                  ? 'bg-kemenkes-50 border-kemenkes-200 text-kemenkes-900'
                  : 'bg-slate-100 border-slate-200 text-slate-700'
              }`}
            >
              <Mail className="w-3.5 h-3.5" />
              <span>
                {hasLinkedEmail && accountSource.email
                  ? `Email Profil: ${accountSource.email}`
                  : 'Belum Menautkan Email'}
              </span>
            </span>
          </div>
        </div>

        {firebaseConnected && !isFirebaseAdmin && (
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-xs flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1 max-w-2xl">
              <p className="font-bold">
                Kredensial Firebase Auth Saat Ini Belum Memiliki Otoritas Admin Cloud
              </p>
              <p className="leading-relaxed text-amber-900">
                Akun yang login saat ini ({firebaseAuthEmail || accountSource.username}) hanya menyimpan email tautan di dokumen profil Firestore (<code className="font-mono">users/{accountSource.id}</code>). Untuk seeding database &amp; hak kelola penuh Admin Cloud Firestore, masuk dengan username <strong>Super_Admin</strong> atau tombol Google Admin (<span className="font-mono">rizkinurul71@gmail.com</span>).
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

        {/* Form Penautan Email Setelah Login */}
        {onLinkEmail && (
          <form
            onSubmit={(e) => void handleLinkEmail(e)}
            className="p-4 rounded-xl bg-kemenkes-50/70 border border-kemenkes-200 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-kemenkes-950">
                  Tambahkan / Perbarui Alamat Email Akun
                </h2>
                <p className="text-xs text-slate-600">
                  Tautkan alamat email aktif ke akun Anda di Cloud Firestore tanpa mengubah login username Anda.
                </p>
              </div>
              {hasLinkedEmail && accountSource.email && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Aktif</span>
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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Profil Administrator */}
        <section className="glass-panel rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-kemenkes-900/10">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-kemenkes-50 border border-kemenkes-200 flex items-center justify-center text-kemenkes-700">
                <UserCog className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-display text-base font-bold text-kemenkes-950">
                  Profil Administrator Dinkes
                </h2>
                <p className="text-xs text-slate-600">
                  Identitas pejabat penanggung jawab program
                </p>
              </div>
            </div>
            <button
              type="submit"
              form="dinkes-account-form"
              className="px-3.5 py-2 bg-kemenkes-700 hover:bg-kemenkes-800 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Simpan</span>
            </button>
          </div>

          <form id="dinkes-account-form" onSubmit={handleSaveAccount} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nama Lengkap <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Username Akun
                </label>
                <input
                  type="text"
                  readOnly
                  value={username || '-'}
                  className="w-full px-3 py-2 text-sm font-mono bg-slate-100 border border-slate-200 rounded-xl text-slate-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Email Kedinasan (Opsional)
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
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
                  value={nip}
                  onChange={(e) => setNip(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  No. HP / WhatsApp
                </label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                />
              </div>
            </div>

            {accMsg && (
              <div
                role="status"
                className={`p-3 rounded-xl text-xs font-medium ${
                  accMsg.type === 'ok'
                    ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                    : 'bg-red-50 border border-red-200 text-red-700'
                }`}
              >
                {accMsg.text}
              </div>
            )}
          </form>
        </section>

        {/* Ubah Kata Sandi */}
        <section className="glass-panel rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-kemenkes-900/10">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-kemenkes-50 border border-kemenkes-200 flex items-center justify-center text-kemenkes-700">
                <KeyRound className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-display text-base font-bold text-kemenkes-950">
                  Ubah Kata Sandi Akun
                </h2>
                <p className="text-xs text-slate-600">
                  Perbarui kata sandi kredensial akun login Anda
                </p>
              </div>
            </div>
            <button
              type="submit"
              form="dinkes-password-form"
              disabled={pwLoading}
              className="px-3.5 py-2 bg-kemenkes-900 hover:bg-kemenkes-950 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 disabled:opacity-60"
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>{pwLoading ? 'Menyimpan...' : 'Perbarui Sandi'}</span>
            </button>
          </div>

          <form
            id="dinkes-password-form"
            onSubmit={(e) => void handleChangePassword(e)}
            className="space-y-3.5"
          >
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

      {/* Identitas Instansi Header Dinkes */}
      {onUpdateDinkesSettings && (
        <section className="glass-panel rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-kemenkes-900/10">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-kemenkes-50 border border-kemenkes-200 flex items-center justify-center text-kemenkes-700">
                <Building2 className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-display text-base font-bold text-kemenkes-950">
                  Identitas Portal Dinas Kesehatan
                </h2>
                <p className="text-xs text-slate-600">
                  Judul dan label peran yang tampil pada bilah atas dashboard Dinkes
                </p>
              </div>
            </div>
            <button
              type="submit"
              form="dinkes-instansi-form"
              className="px-3.5 py-2 bg-kemenkes-700 hover:bg-kemenkes-800 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Simpan Identitas</span>
            </button>
          </div>

          <form
            id="dinkes-instansi-form"
            onSubmit={handleSaveInstansi}
            className="grid grid-cols-1 md:grid-cols-3 gap-4"
          >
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
          </form>

          {instansiMsg && (
            <div
              role="status"
              className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800"
            >
              {instansiMsg}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
