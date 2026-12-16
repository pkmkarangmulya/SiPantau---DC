import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  Hospital,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
  Stethoscope,
  UserPlus,
  X,
} from 'lucide-react';
import {
  KabupatenKota,
  LoginFormSettings,
  Puskesmas,
  UserRole,
} from '../types/dbd';
import { DEFAULT_LOGIN_FORM_SETTINGS } from '../utils/themeRegistry';

export interface SignUpFormPayload {
  name?: string;
  role?: UserRole;
  unitName?: string;
  puskesmasId?: string;
  kecamatanId?: string;
  kabupatenKotaId?: string;
}

interface LoginModalProps {
  open: boolean;
  onClose: () => void;
  kabupatenKotaList?: KabupatenKota[];
  puskesmasList: Puskesmas[];
  loginSettings?: LoginFormSettings;
  initialResetToken?: string | null;
  onClearResetToken?: () => void;
  onResetPasswordById?: (
    accountId: string,
    newPassword: string
  ) => { ok: boolean; error?: string };
  onLogin: (
    identifier: string,
    password: string,
    portalChoice?: UserRole,
    puskesmasIdChoice?: string
  ) => Promise<{ ok: boolean; error?: string }> | { ok: boolean; error?: string };
  onSignUp?: (
    username: string,
    password: string,
    extras?: SignUpFormPayload
  ) => Promise<{ ok: boolean; error?: string }>;
  onLoginWithGoogle?: (
    portalChoice?: UserRole,
    puskesmasIdChoice?: string
  ) => Promise<{ ok: boolean; error?: string }>;
}

type ModalMode = 'login' | 'register' | 'forgot' | 'reset';

export function LoginModal({
  open,
  onClose,
  puskesmasList,
  loginSettings = DEFAULT_LOGIN_FORM_SETTINGS,
  initialResetToken,
  onClearResetToken,
  onResetPasswordById,
  onLogin,
  onSignUp,
  onLoginWithGoogle,
}: LoginModalProps) {
  const pkmOnlyList = puskesmasList.filter((p) => p.facilityType !== 'rs_klinik');
  const rsOnlyList = puskesmasList.filter((p) => p.facilityType === 'rs_klinik');

  const [mode, setMode] = useState<ModalMode>(
    initialResetToken ? 'reset' : 'login'
  );
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [portalChoice, setPortalChoice] = useState<UserRole>('dinkes');
  const [puskesmasIdChoice, setPuskesmasIdChoice] = useState(
    pkmOnlyList.find((p) => p.id === 'pkm-garut-1030644')?.id ||
      pkmOnlyList[0]?.id ||
      ''
  );
  const [showPassword, setShowPassword] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Register state (Username + Password only, no email upfront)
  const [regUsername, setRegUsername] = useState('');
  const [regName, setRegName] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [regRole, setRegRole] = useState<'puskesmas' | 'rumah_sakit'>('puskesmas');
  const [regUnitId, setRegUnitId] = useState(
    pkmOnlyList.find((p) => p.id === 'pkm-garut-1030644')?.id ||
      pkmOnlyList[0]?.id ||
      ''
  );
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [regLoading, setRegLoading] = useState(false);

  // Forgot password state
  const [resetEmailInput, setResetEmailInput] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotSuccess, setForgotSuccess] = useState<string | null>(null);

  // Token reset state
  const [verifyingToken, setVerifyingToken] = useState(false);
  const [verifiedEmail, setVerifiedEmail] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [resetSubmitting, setResetSubmitting] = useState(false);
  const [resetSuccess, setResetSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (initialResetToken) {
      setMode('reset');
      setError(null);
      setResetSuccess(null);
      setVerifyingToken(true);
      setVerifiedEmail(null);
      fetch(
        `/api/auth/verify-reset-token?token=${encodeURIComponent(initialResetToken)}`
      )
        .then(async (res) => {
          const contentType = res.headers.get('content-type') || '';
          if (!contentType.includes('application/json')) {
            setError(
              'Layanan reset kata sandi berbasis server tidak aktif pada mode hosting statis. Hubungi Admin Dinkes atau masuk dengan Google.'
            );
            return;
          }
          const data = (await res.json()) as {
            ok: boolean;
            email?: string;
            error?: string;
          };
          if (res.ok && data.ok && data.email) {
            setVerifiedEmail(data.email);
          } else {
            setError(
              data.error ||
                'Tautan reset kata sandi tidak valid atau sudah kedaluwarsa.'
            );
          }
        })
        .catch(() => {
          setError('Gagal memverifikasi tautan reset kata sandi.');
        })
        .finally(() => {
          setVerifyingToken(false);
        });
    } else {
      setMode('login');
      setError(null);
      setForgotSuccess(null);
    }
  }, [open, initialResetToken]);

  if (!open) return null;

  const isAdminIdentifier =
    identifier.trim().toLowerCase() === 'admin' ||
    identifier.trim().toLowerCase() === 'super_admin' ||
    identifier.trim().toLowerCase() === 'superadmin' ||
    identifier.trim().toLowerCase() === 'admin@dinkes.garutkab.go.id' ||
    identifier.trim().toLowerCase() === 'superadmin@dinkes.garutkab.go.id' ||
    identifier.trim().toLowerCase() === 'admin@dinkes.jabarprov.go.id' ||
    identifier.trim().toLowerCase() === 'admin@dinkeskota.go.id';

  const handleCloseModal = () => {
    setError(null);
    setForgotSuccess(null);
    setResetSuccess(null);
    if (initialResetToken && onClearResetToken) {
      onClearResetToken();
    }
    onClose();
  };

  const handleSubmitLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoginLoading(true);
    try {
      const res = await onLogin(
        identifier,
        password,
        portalChoice,
        puskesmasIdChoice
      );
      if (res.ok) {
        handleCloseModal();
      } else {
        setError(res.error ?? 'Username/Email atau kata sandi tidak sesuai.');
      }
    } finally {
      setLoginLoading(false);
    }
  };

  const handleSubmitRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSignUp) return;
    setError(null);
    if (regPassword !== regConfirmPassword) {
      setError('Konfirmasi kata sandi tidak cocok.');
      return;
    }

    const selectedUnit = puskesmasList.find((p) => p.id === regUnitId);
    setRegLoading(true);
    try {
      const res = await onSignUp(regUsername, regPassword, {
        name: regName.trim() || regUsername.trim(),
        role: regRole,
        unitName:
          selectedUnit?.name ||
          (regRole === 'rumah_sakit'
            ? 'Unit Rumah Sakit / Klinik'
            : 'Unit Puskesmas'),
        puskesmasId: selectedUnit?.id || '',
        kecamatanId: selectedUnit?.kecamatanId || '',
        kabupatenKotaId: selectedUnit?.kabupatenKotaId || 'kab-3205',
      });
      if (res.ok) {
        setRegUsername('');
        setRegName('');
        setRegPassword('');
        setRegConfirmPassword('');
        handleCloseModal();
      } else {
        setError(res.error ?? 'Gagal mendaftarkan akun baru.');
      }
    } finally {
      setRegLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    if (!onLoginWithGoogle) return;
    setError(null);
    setGoogleLoading(true);
    try {
      const res = await onLoginWithGoogle(portalChoice, puskesmasIdChoice);
      if (res.ok) {
        handleCloseModal();
      } else {
        setError(res.error ?? 'Gagal masuk menggunakan akun Google.');
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleSubmitForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setForgotSuccess(null);
    const cleanEmail = resetEmailInput.trim();
    if (!cleanEmail) {
      setError('Masukkan alamat email yang terdaftar.');
      return;
    }

    setForgotLoading(true);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({ email: cleanEmail }),
      });
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        setError(
          'Pengiriman email reset kata sandi tidak tersedia pada hosting statis. Silakan masuk dengan akun Google atau hubungi Admin Dinkes.'
        );
        return;
      }
      const data = (await res.json()) as {
        ok: boolean;
        message?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setError(data.error || 'Alamat email tidak ditemukan/belum terdaftar');
      } else {
        setForgotSuccess(
          data.message ||
            'Link reset password telah dikirim ke alamat email terdaftar.'
        );
      }
    } catch {
      setError('Terjadi kesalahan saat mengirim permintaan reset kata sandi.');
    } finally {
      setForgotLoading(false);
    }
  };

  const handleSubmitNewPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!initialResetToken) {
      setError('Token reset kata sandi tidak ditemukan.');
      return;
    }
    if (newPassword.length < 6) {
      setError('Kata sandi baru minimal 6 karakter.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setError('Konfirmasi kata sandi baru tidak cocok.');
      return;
    }

    setResetSubmitting(true);
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          token: initialResetToken,
          newPassword,
        }),
      });
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        setError(
          'Layanan reset kata sandi tidak tersedia pada hosting statis. Hubungi Admin Dinkes atau masuk dengan Google.'
        );
        return;
      }
      const data = (await res.json()) as {
        ok: boolean;
        accountId?: string;
        message?: string;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.accountId) {
        setError(
          data.error ||
            'Tautan reset kata sandi tidak valid atau sudah kedaluwarsa.'
        );
        return;
      }

      if (onResetPasswordById) {
        const applied = onResetPasswordById(data.accountId, newPassword);
        if (!applied.ok) {
          setError(applied.error || 'Gagal memperbarui kata sandi akun.');
          return;
        }
      }

      setResetSuccess(data.message || 'Kata sandi berhasil diperbarui.');
      setNewPassword('');
      setConfirmNewPassword('');
      if (onClearResetToken) {
        onClearResetToken();
      }
    } catch {
      setError('Gagal memperbarui kata sandi.');
    } finally {
      setResetSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65"
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-modal-title"
    >
      <div className="glass-modal rounded-2xl w-full max-w-md overflow-hidden relative">
        <div className="bg-gradient-to-r from-kemenkes-900 via-kemenkes-800 to-kemenkes-700 px-6 py-5 text-white flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <ShieldCheck className="w-5 h-5 text-kemenkes-200 shrink-0" />
            <div className="min-w-0">
              <h2
                id="login-modal-title"
                className="font-display text-lg font-bold text-white truncate"
              >
                {mode === 'login'
                  ? loginSettings.modalTitle
                  : mode === 'register'
                    ? 'Daftar Akun Petugas Baru'
                    : loginSettings.forgotPasswordTitle}
              </h2>
              {loginSettings.modalSubtitle?.trim() && (
                <p className="text-xs text-kemenkes-100 mt-0.5 truncate">
                  {mode === 'register'
                    ? 'Cukup gunakan Username & Kata Sandi (email dapat ditautkan setelah masuk)'
                    : loginSettings.modalSubtitle}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={handleCloseModal}
            aria-label="Tutup modal login"
            className="p-1.5 text-white/90 hover:text-white hover:bg-white/15 rounded-lg transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {(mode === 'login' || mode === 'register') && onSignUp && (
          <div className="px-6 pt-4">
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl border border-slate-200">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className={`py-2 px-3 text-xs font-semibold rounded-lg transition-colors flex items-center justify-center gap-1.5 ${
                  mode === 'login'
                    ? 'bg-white text-kemenkes-900 shadow-xs'
                    : 'text-slate-600 hover:text-kemenkes-900'
                }`}
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Masuk Akun</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError(null);
                }}
                className={`py-2 px-3 text-xs font-semibold rounded-lg transition-colors flex items-center justify-center gap-1.5 ${
                  mode === 'register'
                    ? 'bg-white text-kemenkes-900 shadow-xs'
                    : 'text-slate-600 hover:text-kemenkes-900'
                }`}
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Daftar Baru</span>
              </button>
            </div>
          </div>
        )}

        {/* MODE 1: LOGIN FORM */}
        {mode === 'login' && (
          <form onSubmit={handleSubmitLogin} className="p-6 space-y-4">
            <div>
              <label
                htmlFor="modal-login-user"
                className="block text-xs font-semibold text-slate-800 mb-1.5"
              >
                {loginSettings.usernameLabel}
              </label>
              <input
                id="modal-login-user"
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder={loginSettings.usernamePlaceholder}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label
                  htmlFor="modal-login-pass"
                  className="block text-xs font-semibold text-slate-700"
                >
                  {loginSettings.passwordLabel}
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setMode('forgot');
                    setError(null);
                    setForgotSuccess(null);
                  }}
                  className="text-xs font-semibold text-kemenkes-700 hover:text-kemenkes-900 hover:underline"
                >
                  {loginSettings.forgotPasswordLinkLabel}
                </button>
              </div>
              <div className="relative">
                <input
                  id="modal-login-pass"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={loginSettings.passwordPlaceholder}
                  className="w-full px-3.5 py-2.5 pr-10 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Sembunyikan sandi' : 'Lihat sandi'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-kemenkes-800 rounded-md"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-kemenkes-50/90 border border-kemenkes-200 space-y-3">
              <div className="text-xs font-semibold text-kemenkes-900">
                {loginSettings.portalChoiceLabel}
              </div>
              <div className="grid grid-cols-3 gap-1.5 p-1 bg-white rounded-lg border border-kemenkes-200">
                <button
                  type="button"
                  onClick={() => setPortalChoice('dinkes')}
                  className={`py-2 px-2 text-xs font-semibold rounded-md transition-colors flex items-center justify-center gap-1 ${
                    portalChoice === 'dinkes'
                      ? 'bg-kemenkes-700 text-white'
                      : 'text-slate-700 hover:bg-kemenkes-50'
                  }`}
                >
                  <Building2 className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{loginSettings.portalDinkesLabel}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPortalChoice('puskesmas');
                    if (!pkmOnlyList.some((p) => p.id === puskesmasIdChoice)) {
                      setPuskesmasIdChoice(
                        pkmOnlyList.find((p) => p.id === 'pkm-garut-1030644')?.id ||
                          pkmOnlyList[0]?.id ||
                          ''
                      );
                    }
                  }}
                  className={`py-2 px-2 text-xs font-semibold rounded-md transition-colors flex items-center justify-center gap-1 ${
                    portalChoice === 'puskesmas'
                      ? 'bg-kemenkes-700 text-white'
                      : 'text-slate-700 hover:bg-kemenkes-50'
                  }`}
                >
                  <Stethoscope className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{loginSettings.portalPuskesmasLabel}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPortalChoice('rumah_sakit');
                    if (!rsOnlyList.some((p) => p.id === puskesmasIdChoice)) {
                      setPuskesmasIdChoice(rsOnlyList[0]?.id || '');
                    }
                  }}
                  className={`py-2 px-2 text-xs font-semibold rounded-md transition-colors flex items-center justify-center gap-1 ${
                    portalChoice === 'rumah_sakit'
                      ? 'bg-kemenkes-700 text-white'
                      : 'text-slate-700 hover:bg-kemenkes-50'
                  }`}
                >
                  <Hospital className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{loginSettings.portalRsLabel}</span>
                </button>
              </div>

              {isAdminIdentifier &&
                (portalChoice === 'puskesmas' ||
                  portalChoice === 'rumah_sakit') && (
                  <div>
                    <select
                      value={puskesmasIdChoice}
                      onChange={(e) => setPuskesmasIdChoice(e.target.value)}
                      aria-label={
                        portalChoice === 'rumah_sakit'
                          ? 'Unit Rumah Sakit'
                          : 'Unit Puskesmas'
                      }
                      className="w-full px-3 py-2 text-xs bg-white border border-kemenkes-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                    >
                      {(portalChoice === 'rumah_sakit'
                        ? rsOnlyList
                        : pkmOnlyList
                      ).map((p) => (
                        <option key={p.id} value={p.id}>
                          [{p.kodeKemenkes || p.code}] {p.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
            </div>

            {error && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loginLoading || googleLoading}
              className="w-full py-2.5 px-4 bg-kemenkes-700 hover:bg-kemenkes-800 text-white text-sm font-semibold rounded-xl transition-colors flex items-center justify-center gap-2 shadow-sm disabled:opacity-60"
            >
              <Lock className="w-4 h-4" />
              <span>
                {loginLoading ? 'Memverifikasi Akun...' : loginSettings.submitButtonLabel}
              </span>
            </button>

            {onLoginWithGoogle && (
              <div className="pt-2 border-t border-slate-200/80">
                <button
                  type="button"
                  onClick={() => void handleGoogleLogin()}
                  disabled={googleLoading || loginLoading}
                  className="w-full py-2.5 px-4 bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 text-sm font-semibold rounded-xl transition-colors flex items-center justify-center gap-2.5 shadow-xs disabled:opacity-60"
                >
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                    />
                  </svg>
                  <span>
                    {googleLoading ? 'Menghubungkan Google...' : 'Masuk dengan Google'}
                  </span>
                </button>
              </div>
            )}
          </form>
        )}

        {/* MODE 1B: REGISTER FORM (USERNAME + PASSWORD ONLY, NO EMAIL REQUIRED) */}
        {mode === 'register' && onSignUp && (
          <form onSubmit={handleSubmitRegister} className="p-6 space-y-3.5 max-h-[75vh] overflow-y-auto">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="reg-username"
                  className="block text-xs font-semibold text-slate-800 mb-1"
                >
                  Username <span className="text-red-600">*</span>
                </label>
                <input
                  id="reg-username"
                  type="text"
                  required
                  minLength={3}
                  maxLength={64}
                  value={regUsername}
                  onChange={(e) => setRegUsername(e.target.value)}
                  placeholder="cth: pkm_tarogong01"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                />
              </div>
              <div>
                <label
                  htmlFor="reg-name"
                  className="block text-xs font-semibold text-slate-800 mb-1"
                >
                  Nama Petugas <span className="text-red-600">*</span>
                </label>
                <input
                  id="reg-name"
                  type="text"
                  required
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  placeholder="Nama lengkap petugas"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-lg border border-slate-200">
              <button
                type="button"
                onClick={() => {
                  setRegRole('puskesmas');
                  setRegUnitId(pkmOnlyList[0]?.id || '');
                }}
                className={`py-1.5 px-2 text-xs font-semibold rounded-md transition-colors flex items-center justify-center gap-1 ${
                  regRole === 'puskesmas'
                    ? 'bg-kemenkes-700 text-white'
                    : 'text-slate-700 hover:bg-white'
                }`}
              >
                <Stethoscope className="w-3.5 h-3.5" />
                <span>Puskesmas</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setRegRole('rumah_sakit');
                  setRegUnitId(rsOnlyList[0]?.id || '');
                }}
                className={`py-1.5 px-2 text-xs font-semibold rounded-md transition-colors flex items-center justify-center gap-1 ${
                  regRole === 'rumah_sakit'
                    ? 'bg-kemenkes-700 text-white'
                    : 'text-slate-700 hover:bg-white'
                }`}
              >
                <Hospital className="w-3.5 h-3.5" />
                <span>Rumah Sakit</span>
              </button>
            </div>

            <div>
              <label
                htmlFor="reg-unit"
                className="block text-xs font-semibold text-slate-800 mb-1"
              >
                Unit Faskes
              </label>
              <select
                id="reg-unit"
                value={regUnitId}
                onChange={(e) => setRegUnitId(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
              >
                {(regRole === 'rumah_sakit' ? rsOnlyList : pkmOnlyList).map((p) => (
                  <option key={p.id} value={p.id}>
                    [{p.kodeKemenkes || p.code}] {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="reg-pass"
                  className="block text-xs font-semibold text-slate-800 mb-1"
                >
                  Kata Sandi <span className="text-red-600">*</span>
                </label>
                <div className="relative">
                  <input
                    id="reg-pass"
                    type={showRegPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="Min. 6 karakter"
                    className="w-full px-3 py-2 pr-9 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                  />
                  <button
                    type="button"
                    onClick={() => setShowRegPassword((prev) => !prev)}
                    aria-label="Lihat atau sembunyikan kata sandi"
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-kemenkes-800"
                  >
                    {showRegPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>
              <div>
                <label
                  htmlFor="reg-confirm-pass"
                  className="block text-xs font-semibold text-slate-800 mb-1"
                >
                  Konfirmasi Sandi <span className="text-red-600">*</span>
                </label>
                <input
                  id="reg-confirm-pass"
                  type={showRegPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={regConfirmPassword}
                  onChange={(e) => setRegConfirmPassword(e.target.value)}
                  placeholder="Ulangi sandi"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                />
              </div>
            </div>

            <div className="px-3 py-2 rounded-xl bg-kemenkes-50 border border-kemenkes-200 text-[11px] text-kemenkes-900">
              Email tidak wajib saat pendaftaran. Anda dapat menambahkan atau menautkan email kapan saja setelah masuk di menu Profil Akun.
            </div>

            {error && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={regLoading}
              className="w-full py-2.5 px-4 bg-kemenkes-700 hover:bg-kemenkes-800 text-white text-sm font-semibold rounded-xl transition-colors flex items-center justify-center gap-2 shadow-sm disabled:opacity-60"
            >
              <UserPlus className="w-4 h-4" />
              <span>{regLoading ? 'Mendaftarkan Akun...' : 'Daftar & Masuk'}</span>
            </button>
          </form>
        )}

        {/* MODE 2: FORGOT PASSWORD (SEND RESET LINK TO REGISTERED EMAIL) */}
        {mode === 'forgot' && (
          <form onSubmit={handleSubmitForgot} className="p-6 space-y-4">
            <div>
              <label
                htmlFor="modal-forgot-email"
                className="block text-xs font-semibold text-slate-800 mb-1.5"
              >
                {loginSettings.forgotPasswordEmailLabel}
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="modal-forgot-email"
                  type="email"
                  required
                  value={resetEmailInput}
                  onChange={(e) => setResetEmailInput(e.target.value)}
                  placeholder={loginSettings.forgotPasswordEmailPlaceholder}
                  className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                />
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-semibold"
              >
                {error}
              </div>
            )}

            {forgotSuccess && (
              <div
                role="status"
                className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-semibold flex items-start gap-2"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>{forgotSuccess}</span>
              </div>
            )}

            <div className="space-y-2.5">
              <button
                type="submit"
                disabled={forgotLoading}
                className="w-full py-2.5 px-4 bg-kemenkes-700 hover:bg-kemenkes-800 text-white text-sm font-semibold rounded-xl transition-colors flex items-center justify-center gap-2 shadow-sm disabled:opacity-60"
              >
                <Mail className="w-4 h-4" />
                <span>
                  {forgotLoading
                    ? 'Mengirim...'
                    : loginSettings.forgotPasswordSubmitLabel}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                  setForgotSuccess(null);
                }}
                className="w-full py-2 px-4 bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 text-xs font-semibold rounded-xl transition-colors flex items-center justify-center gap-1.5"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{loginSettings.backToLoginLabel}</span>
              </button>
            </div>
          </form>
        )}

        {/* MODE 3: TOKENIZED PASSWORD RESET FROM EMAIL LINK */}
        {mode === 'reset' && (
          <form onSubmit={handleSubmitNewPassword} className="p-6 space-y-4">
            {verifyingToken ? (
              <div className="py-6 text-center text-xs font-medium text-slate-600">
                Memverifikasi tautan reset kata sandi...
              </div>
            ) : resetSuccess ? (
              <div className="space-y-4">
                <div
                  role="status"
                  className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-semibold flex items-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{resetSuccess}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError(null);
                    setResetSuccess(null);
                  }}
                  className="w-full py-2.5 px-4 bg-kemenkes-700 hover:bg-kemenkes-800 text-white text-sm font-semibold rounded-xl transition-colors"
                >
                  {loginSettings.backToLoginLabel}
                </button>
              </div>
            ) : verifiedEmail ? (
              <>
                <div className="px-3.5 py-2.5 rounded-xl bg-kemenkes-50 border border-kemenkes-200 text-xs font-semibold text-kemenkes-950">
                  {verifiedEmail}
                </div>

                <div>
                  <label
                    htmlFor="modal-new-pass"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Kata Sandi Baru
                  </label>
                  <div className="relative">
                    <input
                      id="modal-new-pass"
                      type={showNewPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Minimal 6 karakter"
                      className="w-full px-3.5 py-2.5 pr-10 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword((prev) => !prev)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-kemenkes-800 rounded-md"
                    >
                      {showNewPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="modal-confirm-pass"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Konfirmasi Kata Sandi Baru
                  </label>
                  <input
                    id="modal-confirm-pass"
                    type={showNewPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                    placeholder="Ulangi kata sandi baru"
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                  />
                </div>

                {error && (
                  <div
                    role="alert"
                    className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-semibold"
                  >
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={resetSubmitting}
                  className="w-full py-2.5 px-4 bg-kemenkes-700 hover:bg-kemenkes-800 text-white text-sm font-semibold rounded-xl transition-colors flex items-center justify-center gap-2 shadow-sm disabled:opacity-60"
                >
                  <KeyRound className="w-4 h-4" />
                  <span>
                    {resetSubmitting ? 'Menyimpan...' : 'Simpan Kata Sandi Baru'}
                  </span>
                </button>
              </>
            ) : (
              <div className="space-y-4">
                {error && (
                  <div
                    role="alert"
                    className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-semibold"
                  >
                    {error}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => {
                    if (onClearResetToken) onClearResetToken();
                    setMode('login');
                    setError(null);
                  }}
                  className="w-full py-2 px-4 bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 text-xs font-semibold rounded-xl transition-colors flex items-center justify-center gap-1.5"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>{loginSettings.backToLoginLabel}</span>
                </button>
              </div>
            )}
          </form>
        )}
      </div>
    </div>
  );
}
