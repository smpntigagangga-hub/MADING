import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Eye, EyeOff, Loader2 } from 'lucide-react';
import { BrandMark } from '@/src/components/BrandMark';
import { PublicHeader } from '@/src/components/PublicHeader';
import { useAuth } from '@/src/hooks/useAuth';
import {
  loginWithEmail,
  loginWithGoogle,
  sendPasswordReset,
} from '@/src/services/authService';
import { checkIsInAdminsCollection } from '@/src/services/userService';
import { DEFAULT_HERO_IMAGE } from '@/src/utils/defaultAssets';
import { resolvePostLoginDestination, TRUSTED_OWNER_EMAIL } from '@/src/utils/roleHelpers';
import { validateEmail } from '@/src/utils/validation';

export function LoginPage() {
  const navigate = useNavigate();
  const { refreshProfile } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [resetMode, setResetMode] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetLoading, setResetLoading] = useState(false);
  const [resetFeedback, setResetFeedback] = useState<string | null>(null);
  const [unlocked, setUnlocked] = useState({
    email: false,
    password: false,
    resetEmail: false,
  });

  useEffect(() => {
    setEmail('');
    setPassword('');
    setResetEmail('');
  }, []);

  const unlockField = (
    field: 'email' | 'password' | 'resetEmail',
    inputEl: HTMLInputElement
  ) => {
    if (inputEl.readOnly) {
      inputEl.readOnly = false;
    }
    setUnlocked((prev) => (prev[field] ? prev : { ...prev, [field]: true }));
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const emailErr = validateEmail(email);
    if (emailErr) {
      setErrorMsg(emailErr);
      return;
    }
    if (!password) {
      setErrorMsg('Password wajib diisi.');
      return;
    }

    setSubmitting(true);
    try {
      const signedInUser = await loginWithEmail(email, password);
      const [loadedProfile, inAdminsDoc] = await Promise.all([
        refreshProfile(signedInUser),
        checkIsInAdminsCollection(signedInUser.uid),
      ]);

      const verifiedOwner =
        signedInUser.emailVerified &&
        signedInUser.email?.toLowerCase() === TRUSTED_OWNER_EMAIL.toLowerCase();

      const destination = resolvePostLoginDestination(
        loadedProfile,
        inAdminsDoc || verifiedOwner
      );
      navigate(destination, { replace: true });
    } catch (error) {
      setErrorMsg(
        error instanceof Error ? error.message : 'Gagal masuk ke akun Anda.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    setErrorMsg(null);
    setGoogleLoading(true);
    try {
      const signedInUser = await loginWithGoogle();
      const [loadedProfile, inAdminsDoc] = await Promise.all([
        refreshProfile(signedInUser),
        checkIsInAdminsCollection(signedInUser.uid),
      ]);

      const verifiedOwner =
        signedInUser.emailVerified &&
        signedInUser.email?.toLowerCase() === TRUSTED_OWNER_EMAIL.toLowerCase();

      const destination = resolvePostLoginDestination(
        loadedProfile,
        inAdminsDoc || verifiedOwner
      );
      navigate(destination, { replace: true });
    } catch (error) {
      setErrorMsg(
        error instanceof Error ? error.message : 'Gagal masuk dengan Google.'
      );
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleResetPassword = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setResetFeedback(null);

    const targetEmail = resetEmail.trim() || email.trim();
    const emailErr = validateEmail(targetEmail);
    if (emailErr) {
      setErrorMsg(emailErr);
      return;
    }

    setResetLoading(true);
    try {
      await sendPasswordReset(targetEmail);
      setResetFeedback(
        `Tautan pengaturan ulang password telah dikirim ke ${targetEmail}. Periksa kotak masuk atau folder spam Anda.`
      );
    } catch (error) {
      setErrorMsg(
        error instanceof Error
          ? error.message
          : 'Gagal mengirim tautan reset password.'
      );
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <PublicHeader />

      <main className="flex-1 flex items-center justify-center px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid w-full max-w-5xl grid-cols-1 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:grid-cols-12">
          {/* Editorial visual side panel */}
          <div className="relative hidden flex-col justify-between bg-gradient-to-br from-[#0B2545] via-[#1D4ED8] to-[#7C3AED] p-10 text-white lg:col-span-5 lg:flex">
            <img
              src={DEFAULT_HERO_IMAGE}
              alt="Suasana kreatif Mading Digital SMPN 3 Gangga"
              referrerPolicy="no-referrer"
              className="absolute inset-0 h-full w-full object-cover opacity-25"
            />
            <div className="relative z-10">
              <BrandMark variant="light" />
            </div>
            <div className="relative z-10 space-y-3">
              <h2 className="font-display text-3xl font-bold leading-tight">
                Ruang Kreativitas, Informasi, dan Inspirasi Sekolah.
              </h2>
              <p className="text-sm leading-relaxed text-slate-200">
                Masuk menggunakan akun terverifikasi untuk memeriksa status
                persetujuan atau mengakses dashboard sesuai hak akses Anda.
              </p>
            </div>
            <p className="relative z-10 text-xs text-slate-300">
              Pengunjung umum tetap dapat membaca halaman utama tanpa login.
            </p>
          </div>

          {/* Auth form panel */}
          <div className="p-6 sm:p-10 lg:col-span-7">
            <h1 className="font-display text-2xl font-bold text-[#0B2545] sm:text-3xl">
              {resetMode ? 'Lupa Password' : 'Masuk ke Akun'}
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              {resetMode
                ? 'Masukkan email terdaftar Anda untuk menerima tautan reset password dari Firebase Authentication.'
                : 'Gunakan email dan password yang telah didaftarkan pada Mading Digital SMPN 3 Gangga.'}
            </p>

            {errorMsg && (
              <div
                role="alert"
                className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#F43F5E]/30 bg-[#F43F5E]/5 p-4 text-sm text-[#BE123C]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{errorMsg}</span>
              </div>
            )}

            {resetFeedback && (
              <div
                role="status"
                className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#10B981]/30 bg-[#10B981]/10 p-4 text-sm text-[#047857]"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{resetFeedback}</span>
              </div>
            )}

            {!resetMode ? (
              <form onSubmit={handleLogin} autoComplete="off" className="mt-6 space-y-5" noValidate>
                <div>
                  <label
                    htmlFor="mading-auth-contact"
                    className="block text-sm font-medium text-[#0B2545]"
                  >
                    Alamat Email
                  </label>
                  <input
                    id="mading-auth-contact"
                    name="mading-auth-contact"
                    type="text"
                    inputMode="email"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    autoComplete="off"
                    data-lpignore="true"
                    data-1p-ignore="true"
                    data-bwignore="true"
                    data-form-type="other"
                    readOnly={!unlocked.email}
                    onPointerDown={(e) => unlockField('email', e.currentTarget)}
                    onTouchStart={(e) => unlockField('email', e.currentTarget)}
                    onFocus={(e) => unlockField('email', e.currentTarget)}
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@sekolah.sch.id"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0B2545] placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="mading-auth-key"
                      className="block text-sm font-medium text-[#0B2545]"
                    >
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setResetMode(true);
                        setResetEmail(email);
                        setErrorMsg(null);
                        setResetFeedback(null);
                      }}
                      className="text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
                    >
                      Lupa password?
                    </button>
                  </div>
                  <div className="relative mt-1.5">
                    <input
                      id="mading-auth-key"
                      name="mading-auth-key"
                      type={showPassword || password.length === 0 ? 'text' : 'password'}
                      autoComplete="new-password"
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      data-lpignore="true"
                      data-1p-ignore="true"
                      data-bwignore="true"
                      data-form-type="other"
                      readOnly={!unlocked.password}
                      onPointerDown={(e) => unlockField('password', e.currentTarget)}
                      onTouchStart={(e) => unlockField('password', e.currentTarget)}
                      onFocus={(e) => unlockField('password', e.currentTarget)}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Masukkan password Anda"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 pr-11 text-sm text-[#0B2545] placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
                    />
                    <button
                      type="button"
                      aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-500 hover:text-[#0B2545] cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting || googleLoading}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#1D4ED8] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0B2545] disabled:cursor-not-allowed disabled:opacity-70 cursor-pointer"
                >
                  {submitting && (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  )}
                  {submitting ? 'Memverifikasi akun…' : 'Masuk'}
                </button>

                <div className="relative flex items-center py-1" aria-hidden="true">
                  <div className="flex-grow border-t border-slate-200" />
                  <span className="mx-3 text-xs text-slate-400">atau</span>
                  <div className="flex-grow border-t border-slate-200" />
                </div>

                <button
                  type="button"
                  disabled={submitting || googleLoading}
                  onClick={handleGoogleLogin}
                  className="inline-flex w-full items-center justify-center gap-2.5 rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-[#0B2545] transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-70 cursor-pointer"
                >
                  {googleLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="#4285F4"
                        d="M23.52 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.58-5.17 3.58-8.83z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.88-3c-1.07.72-2.45 1.15-4.05 1.15-3.12 0-5.77-2.11-6.72-4.95H1.27v3.1A12 12 0 0 0 12 24z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.28 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.27a12 12 0 0 0 0 10.8l4.01-3.1z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 4.75c1.76 0 3.34.6 4.58 1.79l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.6l4.01 3.1c.95-2.84 3.6-4.95 6.72-4.95z"
                      />
                    </svg>
                  )}
                  {googleLoading ? 'Menghubungkan Google…' : 'Masuk dengan Google (belajar.id / Gmail)'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleResetPassword} autoComplete="off" className="mt-6 space-y-5" noValidate>
                <div>
                  <label
                    htmlFor="mading-recovery-contact"
                    className="block text-sm font-medium text-[#0B2545]"
                  >
                    Email Terdaftar
                  </label>
                  <input
                    id="mading-recovery-contact"
                    name="mading-recovery-contact"
                    type="text"
                    inputMode="email"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    autoComplete="off"
                    data-lpignore="true"
                    data-1p-ignore="true"
                    data-bwignore="true"
                    data-form-type="other"
                    readOnly={!unlocked.resetEmail}
                    onPointerDown={(e) => unlockField('resetEmail', e.currentTarget)}
                    onTouchStart={(e) => unlockField('resetEmail', e.currentTarget)}
                    onFocus={(e) => unlockField('resetEmail', e.currentTarget)}
                    required
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    placeholder="nama@sekolah.sch.id"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0B2545] placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
                  />
                </div>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="submit"
                    disabled={resetLoading}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#1D4ED8] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0B2545] disabled:opacity-70 cursor-pointer"
                  >
                    {resetLoading && (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    )}
                    Kirim Tautan Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setResetMode(false);
                      setErrorMsg(null);
                      setResetFeedback(null);
                    }}
                    className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-[#0B2545] hover:bg-slate-50 cursor-pointer"
                  >
                    Kembali
                  </button>
                </div>
              </form>
            )}

            <p className="mt-7 border-t border-slate-200 pt-5 text-sm text-slate-600">
              Belum memiliki akun?{' '}
              <Link to="/register" className="font-semibold text-[#1D4ED8] hover:underline">
                Ajukan pendaftaran di sini
              </Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
