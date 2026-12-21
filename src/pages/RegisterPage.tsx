import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff, Loader2, ShieldAlert } from 'lucide-react';
import { PublicHeader } from '@/src/components/PublicHeader';
import { useAppSettings } from '@/src/hooks/useAppSettings';
import { useAuth } from '@/src/hooks/useAuth';
import { registerUserAccount } from '@/src/services/authService';
import type { ProposedRole } from '@/src/types/auth';
import {
  FIELD_LIMITS,
  validateClassOrPosition,
  validateEmail,
  validateFullName,
  validateOptionalPhone,
  validatePassword,
  validateUsername,
} from '@/src/utils/validation';

export function RegisterPage() {
  const navigate = useNavigate();
  const { refreshProfile } = useAuth();
  const { settings } = useAppSettings();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [proposedRole, setProposedRole] = useState<ProposedRole>('PENGURUS');
  const [classOrPosition, setClassOrPosition] = useState('');
  const [phone, setPhone] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [unlocked, setUnlocked] = useState({
    email: false,
    username: false,
    password: false,
    confirm: false,
  });

  useEffect(() => {
    setFullName('');
    setEmail('');
    setUsername('');
    setPassword('');
    setConfirmPassword('');
    setClassOrPosition('');
    setPhone('');
  }, []);

  const unlockField = (
    field: 'email' | 'username' | 'password' | 'confirm',
    inputEl: HTMLInputElement
  ) => {
    if (inputEl.readOnly) {
      inputEl.readOnly = false;
    }
    setUnlocked((prev) => (prev[field] ? prev : { ...prev, [field]: true }));
  };

  if (!settings.registrationOpen) {
    return (
      <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
        <PublicHeader />
        <main className="flex-1 flex items-center justify-center px-4 py-12">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
              <ShieldAlert className="h-6 w-6" aria-hidden="true" />
            </div>
            <h1 className="font-display text-2xl font-bold text-[#0B2545]">
              Pendaftaran Sementara Ditutup
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              Administrator sedang menutup pendaftaran akun baru untuk sementara
              waktu. Jika Anda sudah memiliki akun, silakan masuk melalui halaman
              Login.
            </p>
            <div className="mt-6 flex justify-center gap-3">
              <Link
                to="/login"
                className="rounded-lg bg-[#0B2545] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
              >
                Masuk
              </Link>
              <Link
                to="/"
                className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-[#0B2545] hover:bg-slate-50"
              >
                Kembali ke Beranda
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const validationError =
      validateFullName(fullName) ||
      validateEmail(email) ||
      validateUsername(username) ||
      validatePassword(password) ||
      (password !== confirmPassword
        ? 'Konfirmasi password tidak sama dengan password.'
        : null) ||
      validateClassOrPosition(classOrPosition) ||
      validateOptionalPhone(phone);

    if (validationError) {
      setErrorMsg(validationError);
      return;
    }

    setSubmitting(true);
    try {
      const outcome = await registerUserAccount({
        fullName,
        email,
        username,
        password,
        confirmPassword,
        proposedRole,
        classOrPosition,
        phone,
      });
      await refreshProfile(outcome.user);
      navigate('/status', {
        replace: true,
        state: {
          justRegistered: true,
          verificationEmailSent: outcome.verificationEmailSent,
        },
      });
    } catch (error) {
      setErrorMsg(
        error instanceof Error
          ? error.message
          : 'Pendaftaran belum dapat diselesaikan. Silakan coba kembali.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <PublicHeader />

      <main className="flex-1 flex items-center justify-center px-4 py-10 sm:px-6 lg:px-8">
        <div className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10">
          <p className="text-xs font-semibold tracking-wide text-[#7C3AED]">
            Pendaftaran Akun Redaksi &amp; Pembaca
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-[#0B2545] sm:text-3xl">
            Formulir Registrasi
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Seluruh pendaftaran baru otomatis berstatus{' '}
            <strong className="text-[#0B2545]">Menunggu Persetujuan</strong> hingga
            diverifikasi administrator {settings.shortName}.
          </p>

          <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#0EA5E9]/30 bg-[#0EA5E9]/8 p-3.5 text-xs leading-relaxed text-[#0B2545]">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#0369A1]" aria-hidden="true" />
            <span>
              Hak akses <strong>Administrator</strong> tidak tersedia pada formulir
              registrasi publik dan hanya dapat ditetapkan oleh pemilik proyek
              melalui lingkungan tepercaya.
            </span>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#F43F5E]/30 bg-[#F43F5E]/5 p-4 text-sm text-[#BE123C]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} autoComplete="off" className="mt-6 space-y-5" noValidate>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label
                  htmlFor="mading-field-fullname"
                  className="block text-sm font-medium text-[#0B2545]"
                >
                  Nama Lengkap <span className="text-[#F43F5E]">*</span>
                </label>
                <input
                  id="mading-field-fullname"
                  name="mading-field-fullname"
                  type="text"
                  autoComplete="off"
                  data-lpignore="true"
                  data-1p-ignore="true"
                  data-bwignore="true"
                  data-form-type="other"
                  required
                  maxLength={FIELD_LIMITS.fullName.max}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Contoh: Nadia Safitri"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0B2545] placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
                />
              </div>

              <div>
                <label
                  htmlFor="mading-field-contact"
                  className="block text-sm font-medium text-[#0B2545]"
                >
                  Alamat Email <span className="text-[#F43F5E]">*</span>
                </label>
                <input
                  id="mading-field-contact"
                  name="mading-field-contact"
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
                  maxLength={FIELD_LIMITS.email.max}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@sekolah.sch.id"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0B2545] placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
                />
              </div>

              <div>
                <label
                  htmlFor="mading-field-handle"
                  className="block text-sm font-medium text-[#0B2545]"
                >
                  Username <span className="text-[#F43F5E]">*</span>
                </label>
                <input
                  id="mading-field-handle"
                  name="mading-field-handle"
                  type="text"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  autoComplete="off"
                  data-lpignore="true"
                  data-1p-ignore="true"
                  data-bwignore="true"
                  data-form-type="other"
                  readOnly={!unlocked.username}
                  onPointerDown={(e) => unlockField('username', e.currentTarget)}
                  onTouchStart={(e) => unlockField('username', e.currentTarget)}
                  onFocus={(e) => unlockField('username', e.currentTarget)}
                  required
                  maxLength={FIELD_LIMITS.username.max}
                  value={username}
                  onChange={(e) => setUsername(e.target.value.toLowerCase())}
                  placeholder="nadia.safitri"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-mono text-[#0B2545] placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
                />
                <p className="mt-1 text-xs text-slate-500">
                  Huruf kecil, angka, titik, atau tanda hubung.
                </p>
              </div>

              <div>
                <label
                  htmlFor="mading-field-key-a"
                  className="block text-sm font-medium text-[#0B2545]"
                >
                  Password <span className="text-[#F43F5E]">*</span>
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="mading-field-key-a"
                    name="mading-field-key-a"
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
                    placeholder="Min. 8 karakter (huruf & angka)"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 pr-11 text-sm text-[#0B2545] placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-500 hover:text-[#0B2545] cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="mading-field-key-b"
                  className="block text-sm font-medium text-[#0B2545]"
                >
                  Konfirmasi Password <span className="text-[#F43F5E]">*</span>
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="mading-field-key-b"
                    name="mading-field-key-b"
                    type={showConfirm || confirmPassword.length === 0 ? 'text' : 'password'}
                    autoComplete="new-password"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    data-lpignore="true"
                    data-1p-ignore="true"
                    data-bwignore="true"
                    data-form-type="other"
                    readOnly={!unlocked.confirm}
                    onPointerDown={(e) => unlockField('confirm', e.currentTarget)}
                    onTouchStart={(e) => unlockField('confirm', e.currentTarget)}
                    onFocus={(e) => unlockField('confirm', e.currentTarget)}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Ulangi password"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 pr-11 text-sm text-[#0B2545] placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
                  />
                  <button
                    type="button"
                    aria-label={
                      showConfirm
                        ? 'Sembunyikan konfirmasi password'
                        : 'Tampilkan konfirmasi password'
                    }
                    onClick={() => setShowConfirm((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-500 hover:text-[#0B2545] cursor-pointer"
                  >
                    {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="reg-role"
                  className="block text-sm font-medium text-[#0B2545]"
                >
                  Role yang Diajukan <span className="text-[#F43F5E]">*</span>
                </label>
                <select
                  id="reg-role"
                  value={proposedRole}
                  onChange={(e) => setProposedRole(e.target.value as ProposedRole)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0B2545] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
                >
                  <option value="PENGURUS">Pengurus Mading (Siswa Redaksi)</option>
                  <option value="PEMBINA">Pembina Mading (Guru / Staff)</option>
                  <option value="PEMBACA">Pembaca Terdaftar</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="reg-class"
                  className="block text-sm font-medium text-[#0B2545]"
                >
                  Kelas atau Jabatan <span className="text-[#F43F5E]">*</span>
                </label>
                <input
                  id="reg-class"
                  type="text"
                  required
                  maxLength={FIELD_LIMITS.classOrPosition.max}
                  value={classOrPosition}
                  onChange={(e) => setClassOrPosition(e.target.value)}
                  placeholder="Contoh: VIII-A / Guru Bahasa Indonesia"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0B2545] placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="reg-phone"
                  className="block text-sm font-medium text-[#0B2545]"
                >
                  Nomor HP <span className="text-slate-400 font-normal">(opsional)</span>
                </label>
                <input
                  id="reg-phone"
                  type="tel"
                  maxLength={FIELD_LIMITS.phone.max}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Contoh: 081234567890"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0B2545] placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#0B2545] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-70 cursor-pointer"
            >
              {submitting && (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              )}
              {submitting ? 'Membuat akun & menyimpan profil…' : 'Daftar Sekarang'}
            </button>
          </form>

          <p className="mt-7 border-t border-slate-200 pt-5 text-sm text-slate-600">
            Sudah memiliki akun?{' '}
            <Link to="/login" className="font-semibold text-[#1D4ED8] hover:underline">
              Masuk di sini
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
