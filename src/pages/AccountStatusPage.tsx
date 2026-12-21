import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock3,
  Copy,
  Loader2,
  LogOut,
  MailCheck,
  RefreshCw,
  ShieldOff,
  XCircle,
} from 'lucide-react';
import { PublicHeader } from '@/src/components/PublicHeader';
import { StatusIndicator } from '@/src/components/StatusIndicator';
import { useAuth } from '@/src/hooks/useAuth';
import {
  logoutCurrentUser,
  refreshAuthToken,
  resendEmailVerification,
  submitPendingProfileForAuthUser,
  verifyAccountWithGoogle,
} from '@/src/services/authService';
import type { ProposedRole } from '@/src/types/auth';
import { extractFriendlyFirestoreMessage } from '@/src/services/firestoreError';
import { checkIsInAdminsCollection, updateOwnProfile } from '@/src/services/userService';
import {
  PROPOSED_ROLE_LABELS,
  ROLE_LABELS,
  TRUSTED_OWNER_EMAIL,
  resolvePostLoginDestination,
} from '@/src/utils/roleHelpers';
import {
  FIELD_LIMITS,
  formatIndonesianDateTime,
} from '@/src/utils/validation';

interface StatusLocationState {
  justRegistered?: boolean;
  verificationEmailSent?: boolean;
}

export function AccountStatusPage() {
  const { user, profile, isTrustedAdmin, profileError, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const state = (location.state as StatusLocationState | null) ?? null;

  const [refreshing, setRefreshing] = useState(false);
  const [sendingVerify, setSendingVerify] = useState(false);
  const [verifyingGoogle, setVerifyingGoogle] = useState(false);
  const [verifyNotice, setVerifyNotice] = useState<string | null>(
    state?.verificationEmailSent
      ? 'Email verifikasi telah dikirim. Silakan cek kotak masuk atau folder spam Anda.'
      : null
  );

  const [fullName, setFullName] = useState(profile?.fullName ?? '');
  const [classOrPosition, setClassOrPosition] = useState(profile?.classOrPosition ?? '');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [newFullName, setNewFullName] = useState('');
  const [newUsername, setNewUsername] = useState('');
  const [newRole, setNewRole] = useState<ProposedRole>('PENGURUS');
  const [newClassOrPosition, setNewClassOrPosition] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [submittingNewProfile, setSubmittingNewProfile] = useState(false);

  const [copiedUid, setCopiedUid] = useState(false);

  useEffect(() => {
    if (!user || profile || isTrustedAdmin) return;
    setNewFullName((prev) => prev || user.displayName || '');
    setNewUsername((prev) => {
      if (prev) return prev;
      const prefix = (user.email ?? '').split('@')[0] ?? '';
      const cleaned = prefix
        .toLowerCase()
        .replace(/[^a-z0-9._-]+/g, '.')
        .replace(/^\.+|\.+$/g, '')
        .slice(0, 28);
      if (cleaned.length >= 3) return cleaned;
      return `pengguna.${user.uid.slice(0, 6).toLowerCase()}`;
    });
  }, [user, profile, isTrustedAdmin]);

  const handleSubmitNewProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaveError(null);
    setSaveMessage(null);
    setSubmittingNewProfile(true);
    try {
      await submitPendingProfileForAuthUser(user, {
        fullName: newFullName,
        username: newUsername,
        proposedRole: newRole,
        classOrPosition: newClassOrPosition,
        phone: newPhone,
      });
      await refreshProfile(user);
      setSaveMessage(
        'Pengajuan akun berhasil dikirim ke administrator dan sekarang sudah muncul di daftar Pengguna admin.'
      );
    } catch (error) {
      setSaveError(extractFriendlyFirestoreMessage(error));
    } finally {
      setSubmittingNewProfile(false);
    }
  };

  const handleCopyUid = async () => {
    if (!user?.uid) return;
    try {
      await navigator.clipboard.writeText(user.uid);
      setCopiedUid(true);
      setTimeout(() => setCopiedUid(false), 2000);
    } catch {
      // Abaikan jika browser memblokir clipboard
    }
  };

  useEffect(() => {
    if (profile) {
      setFullName(profile.fullName);
      setClassOrPosition(profile.classOrPosition);
      setPhone(profile.phone);
    }
  }, [profile]);

  const handleRefresh = async () => {
    if (!user) return;
    setRefreshing(true);
    setSaveError(null);
    try {
      await refreshAuthToken(user);
      await refreshProfile(user);
    } catch (error) {
      setSaveError(extractFriendlyFirestoreMessage(error));
    } finally {
      setRefreshing(false);
    }
  };

  const handleResendVerification = async () => {
    if (!user) return;
    setSendingVerify(true);
    setSaveError(null);
    try {
      await resendEmailVerification(user);
      setVerifyNotice(
        `Email verifikasi baru telah dikirim ke ${user.email}. Setelah mengklik tautan verifikasi, tekan tombol Muat Ulang Status.`
      );
    } catch (error) {
      setSaveError(
        error instanceof Error
          ? error.message
          : 'Gagal mengirim ulang email verifikasi.'
      );
    } finally {
      setSendingVerify(false);
    }
  };

  const handleVerifyWithGoogle = async () => {
    if (!user) return;
    setVerifyingGoogle(true);
    setSaveError(null);
    setVerifyNotice(null);
    try {
      const updatedUser = await verifyAccountWithGoogle(user);
      const [loadedProfile, inAdminsDoc] = await Promise.all([
        refreshProfile(updatedUser),
        checkIsInAdminsCollection(updatedUser.uid),
      ]);
      const verifiedOwner =
        updatedUser.emailVerified &&
        updatedUser.email?.toLowerCase() === TRUSTED_OWNER_EMAIL.toLowerCase();

      if (inAdminsDoc || verifiedOwner) {
        navigate('/dashboard/admin', { replace: true });
        return;
      }

      if (updatedUser.emailVerified) {
        setVerifyNotice('Email Anda berhasil diverifikasi melalui Google.');
        const dest = resolvePostLoginDestination(loadedProfile, false);
        if (dest !== '/status') {
          navigate(dest, { replace: true });
        }
      } else {
        setVerifyNotice(
          'Akun Google berhasil dihubungkan. Tekan "Muat Ulang Status" untuk memperbarui.'
        );
      }
    } catch (error) {
      setSaveError(
        error instanceof Error
          ? error.message
          : 'Gagal memverifikasi akun dengan Google.'
      );
    } finally {
      setVerifyingGoogle(false);
    }
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !profile) return;
    setSaveMessage(null);
    setSaveError(null);
    setSavingProfile(true);
    try {
      await updateOwnProfile(user.uid, {
        fullName,
        classOrPosition,
        phone,
        profileImage: profile.profileImage,
      });
      await refreshProfile(user);
      setSaveMessage('Perubahan informasi profil pribadi berhasil disimpan.');
    } catch (error) {
      setSaveError(extractFriendlyFirestoreMessage(error));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleLogout = async () => {
    await logoutCurrentUser();
    navigate('/login');
  };

  const dashboardPath = resolvePostLoginDestination(profile, isTrustedAdmin);
  const canEnterDashboard =
    isTrustedAdmin ||
    (profile?.accountStatus === 'ACTIVE' &&
      ['ADMIN', 'PEMBINA', 'PENGURUS'].includes(profile.role));

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <PublicHeader />

      <main className="flex-1 mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Status Banner */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
            <div>
              <p className="text-xs font-semibold tracking-wide text-[#1D4ED8]">
                Status Akun Mading Digital
              </p>
              <h1 className="mt-1 font-display text-2xl font-bold text-[#0B2545] sm:text-3xl">
                {profile?.fullName || user?.email || 'Akun Anda'}
              </h1>
            </div>
            {profile ? (
              <StatusIndicator status={profile.accountStatus} />
            ) : isTrustedAdmin ? (
              <StatusIndicator status="ACTIVE" />
            ) : null}
          </div>

          {profileError && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#F43F5E]/30 bg-[#F43F5E]/5 p-4 text-sm text-[#BE123C]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{profileError}</span>
            </div>
          )}

          {/* Missing Profile Notice (e.g. first-time Google Sign-In) */}
          {!profile && !isTrustedAdmin && user && (
            <div className="mt-6 rounded-xl border border-[#1D4ED8]/30 bg-[#EFF6FF] p-5 text-[#0B2545]">
              <h2 className="font-display text-lg font-bold text-[#0B2545]">
                Lengkapi Pengajuan Akun Anda
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                Akun login <strong>{user.email}</strong> sudah aktif, tetapi{' '}
                <strong>data pendaftaran belum terkirim ke daftar Admin</strong>.
                Isi formulir singkat di bawah agar nama Anda langsung muncul di menu{' '}
                <strong>Pengguna</strong> administrator untuk disetujui.
              </p>

              {saveError && (
                <div
                  role="alert"
                  className="mt-4 flex items-start gap-2 rounded-xl border border-[#F43F5E]/30 bg-white p-3 text-xs text-[#BE123C]"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{saveError}</span>
                </div>
              )}

              <form
                onSubmit={handleSubmitNewProfile}
                autoComplete="off"
                className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2"
              >
                <div className="sm:col-span-2">
                  <label
                    htmlFor="complete-fullname"
                    className="block text-xs font-semibold text-[#0B2545]"
                  >
                    Nama Lengkap <span className="text-[#F43F5E]">*</span>
                  </label>
                  <input
                    id="complete-fullname"
                    type="text"
                    required
                    maxLength={FIELD_LIMITS.fullName.max}
                    value={newFullName}
                    onChange={(e) => setNewFullName(e.target.value)}
                    placeholder="Contoh: Nadia Safitri"
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-[#0B2545]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="complete-username"
                    className="block text-xs font-semibold text-[#0B2545]"
                  >
                    Username <span className="text-[#F43F5E]">*</span>
                  </label>
                  <input
                    id="complete-username"
                    type="text"
                    required
                    maxLength={FIELD_LIMITS.username.max}
                    value={newUsername}
                    onChange={(e) => setNewUsername(e.target.value.toLowerCase())}
                    placeholder="nadia.safitri"
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 font-mono text-sm text-[#0B2545]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="complete-role"
                    className="block text-xs font-semibold text-[#0B2545]"
                  >
                    Role yang Diajukan <span className="text-[#F43F5E]">*</span>
                  </label>
                  <select
                    id="complete-role"
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value as ProposedRole)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-[#0B2545]"
                  >
                    <option value="PENGURUS">Pengurus Mading (Siswa Redaksi)</option>
                    <option value="PEMBINA">Pembina Mading (Guru / Staff)</option>
                    <option value="PEMBACA">Pembaca Terdaftar</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="complete-class"
                    className="block text-xs font-semibold text-[#0B2545]"
                  >
                    Kelas atau Jabatan <span className="text-[#F43F5E]">*</span>
                  </label>
                  <input
                    id="complete-class"
                    type="text"
                    required
                    maxLength={FIELD_LIMITS.classOrPosition.max}
                    value={newClassOrPosition}
                    onChange={(e) => setNewClassOrPosition(e.target.value)}
                    placeholder="Contoh: VIII-A / Guru"
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-[#0B2545]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="complete-phone"
                    className="block text-xs font-semibold text-[#0B2545]"
                  >
                    Nomor HP (opsional)
                  </label>
                  <input
                    id="complete-phone"
                    type="tel"
                    maxLength={FIELD_LIMITS.phone.max}
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    placeholder="081234567890"
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-[#0B2545]"
                  />
                </div>

                <div className="sm:col-span-2 pt-1">
                  <button
                    type="submit"
                    disabled={submittingNewProfile}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#1D4ED8] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0B2545] disabled:opacity-60 cursor-pointer"
                  >
                    {submittingNewProfile && <Loader2 className="h-4 w-4 animate-spin" />}
                    {submittingNewProfile ? 'Mengirim Pengajuan…' : 'Kirim Pengajuan Akun ke Admin'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* PENDING Notice (Exact required copy, only after Firestore profile exists) */}
          {profile?.accountStatus === 'PENDING' && !isTrustedAdmin && (
            <div className="mt-6 flex items-start gap-3.5 rounded-xl bg-amber-50 border border-amber-200 p-5 text-amber-950">
              <Clock3 className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold">
                  Terima kasih telah mendaftar. Akun Anda sedang menunggu persetujuan
                  administrator SMPN 3 Gangga.
                </p>
                <p className="mt-2 text-xs leading-relaxed text-amber-900">
                  Selama status masih Menunggu Persetujuan, Anda belum dapat mengakses
                  dashboard pengelola. Silakan muat ulang halaman ini secara berkala
                  setelah administrator meninjau pengajuan Anda.
                </p>
              </div>
            </div>
          )}

          {saveMessage && profile && (
            <div
              role="status"
              className="mt-4 flex items-start gap-2 rounded-xl border border-[#10B981]/30 bg-[#10B981]/10 p-3.5 text-xs text-[#047857]"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{saveMessage}</span>
            </div>
          )}

          {/* REJECTED Notice */}
          {profile?.accountStatus === 'REJECTED' && (
            <div className="mt-6 flex items-start gap-3.5 rounded-xl bg-[#F43F5E]/8 border border-[#F43F5E]/30 p-5 text-[#881337]">
              <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#BE123C]" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold">
                  Pengajuan akun Anda belum dapat disetujui oleh administrator.
                </p>
                <p className="mt-2 text-sm text-[#881337]">
                  Alasan:{' '}
                  <span className="font-medium">
                    {profile.rejectionReason || 'Tidak ada catatan tambahan.'}
                  </span>
                </p>
              </div>
            </div>
          )}

          {/* DISABLED Notice */}
          {profile?.accountStatus === 'DISABLED' && (
            <div className="mt-6 flex items-start gap-3.5 rounded-xl bg-slate-100 border border-slate-300 p-5 text-slate-800">
              <ShieldOff className="mt-0.5 h-5 w-5 shrink-0 text-slate-600" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold">
                  Akses akun ini sedang dinonaktifkan oleh administrator.
                </p>
                {profile.rejectionReason && (
                  <p className="mt-1.5 text-sm text-slate-600">
                    Catatan: {profile.rejectionReason}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* ACTIVE / TRUSTED ADMIN Notice */}
          {canEnterDashboard && (
            <div className="mt-6 flex flex-col gap-4 rounded-xl bg-[#10B981]/10 border border-[#10B981]/30 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3 text-[#064E3B]">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#047857]" aria-hidden="true" />
                <div>
                  <p className="text-sm font-semibold">
                    Akun Anda aktif dan siap digunakan.
                  </p>
                  <p className="mt-0.5 text-xs text-[#065F46]">
                    Anda dapat langsung membuka dashboard sesuai hak akses yang
                    ditetapkan.
                  </p>
                </div>
              </div>
              <Link
                to={dashboardPath}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#047857] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#065F46] whitespace-nowrap shrink-0"
              >
                Buka Dashboard
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          )}

          {/* Email Verification prompt */}
          {user && !user.emailVerified && (
            <div className="mt-5 flex flex-col gap-3 rounded-xl border border-[#0EA5E9]/30 bg-[#0EA5E9]/8 p-4">
              <div className="flex items-start gap-2.5 text-xs text-[#0B2545]">
                <MailCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0369A1]" aria-hidden="true" />
                <p>
                  Alamat email <strong>{user.email}</strong> belum terverifikasi.
                  Jika email <strong>*.belajar.id</strong> tidak menerima tautan verifikasi,
                  gunakan <strong>Verifikasi Instan via Google</strong> untuk langsung aktif dalam 1 klik.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={verifyingGoogle || sendingVerify}
                  onClick={handleVerifyWithGoogle}
                  className="whitespace-nowrap inline-flex items-center gap-2 rounded-lg bg-[#1D4ED8] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0B2545] disabled:opacity-60 cursor-pointer"
                >
                  {verifyingGoogle && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  {verifyingGoogle ? 'Memverifikasi…' : 'Verifikasi Instan via Google'}
                </button>
                <button
                  type="button"
                  disabled={sendingVerify || verifyingGoogle}
                  onClick={handleResendVerification}
                  className="whitespace-nowrap rounded-lg border border-[#0369A1] bg-white px-3.5 py-2 text-xs font-semibold text-[#0369A1] transition-colors hover:bg-[#0369A1] hover:text-white disabled:opacity-60 cursor-pointer"
                >
                  {sendingVerify ? 'Mengirim…' : 'Kirim Email Verifikasi'}
                </button>
              </div>
            </div>
          )}

          {verifyNotice && (
            <p className="mt-3 text-xs font-medium text-[#047857]">{verifyNotice}</p>
          )}

          {/* Metadata Summary */}
          {profile && (
            <dl className="mt-7 grid grid-cols-1 gap-x-6 gap-y-4 border-t border-slate-100 pt-6 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-slate-500">Email</dt>
                <dd className="mt-0.5 font-medium text-[#0B2545] break-all">
                  {profile.email}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Username</dt>
                <dd className="mt-0.5 font-mono text-sm text-[#0B2545]">
                  @{profile.username}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Role Diajukan</dt>
                <dd className="mt-0.5 font-medium text-[#0B2545]">
                  {PROPOSED_ROLE_LABELS[profile.proposedRole]}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Role Efektif Saat Ini</dt>
                <dd className="mt-0.5 font-semibold text-[#1D4ED8]">
                  {isTrustedAdmin ? 'Administrator' : ROLE_LABELS[profile.role]}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Tanggal Daftar</dt>
                <dd className="mt-0.5 tabular-nums text-[#0B2545]">
                  {formatIndonesianDateTime(profile.createdAt)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Pembaruan Terakhir</dt>
                <dd className="mt-0.5 tabular-nums text-[#0B2545]">
                  {formatIndonesianDateTime(profile.updatedAt)}
                </dd>
              </div>
              {user && (
                <div className="sm:col-span-2 border-t border-slate-100 pt-4">
                  <dt className="text-xs text-slate-500">UID Akun (Firebase)</dt>
                  <dd className="mt-1 flex flex-wrap items-center gap-2">
                    <code className="rounded-md bg-slate-100 px-2.5 py-1 font-mono text-xs text-[#0B2545] break-all">
                      {user.uid}
                    </code>
                    <button
                      type="button"
                      onClick={handleCopyUid}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-[#0B2545] hover:bg-slate-50 cursor-pointer"
                    >
                      {copiedUid ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-[#047857]" aria-hidden="true" />
                          Tersalin
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          Salin UID
                        </>
                      )}
                    </button>
                  </dd>
                </div>
              )}
            </dl>
          )}

          {!profile && user && (
            <div className="mt-6 border-t border-slate-100 pt-5">
              <p className="text-xs text-slate-500">UID Akun (Firebase)</p>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <code className="rounded-md bg-slate-100 px-2.5 py-1 font-mono text-xs text-[#0B2545] break-all">
                  {user.uid}
                </code>
                <button
                  type="button"
                  onClick={handleCopyUid}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-[#0B2545] hover:bg-slate-50 cursor-pointer"
                >
                  {copiedUid ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#047857]" aria-hidden="true" />
                      Tersalin
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      Salin UID
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          <div className="mt-7 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-5">
            <button
              type="button"
              disabled={refreshing}
              onClick={handleRefresh}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-[#0B2545] transition-colors hover:bg-slate-50 cursor-pointer"
            >
              <RefreshCw
                className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              Muat Ulang Status
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 cursor-pointer"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Keluar
            </button>
          </div>
        </section>

        {/* Safe self profile editor (only non-privileged fields) */}
        {profile && profile.accountStatus !== 'DISABLED' && (
          <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <h2 className="font-display text-xl font-bold text-[#0B2545]">
              Perbarui Informasi Pribadi
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Anda hanya dapat mengubah informasi pribadi berikut. Perubahan role
              dan status akun dikendalikan sepenuhnya oleh administrator.
            </p>

            {saveError && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2 rounded-xl border border-[#F43F5E]/30 bg-[#F43F5E]/5 p-3.5 text-sm text-[#BE123C]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{saveError}</span>
              </div>
            )}

            {saveMessage && (
              <div
                role="status"
                className="mt-4 flex items-start gap-2 rounded-xl border border-[#10B981]/30 bg-[#10B981]/10 p-3.5 text-sm text-[#047857]"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{saveMessage}</span>
              </div>
            )}

            <form onSubmit={handleSaveProfile} className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label
                  htmlFor="status-fullname"
                  className="block text-sm font-medium text-[#0B2545]"
                >
                  Nama Lengkap
                </label>
                <input
                  id="status-fullname"
                  type="text"
                  required
                  maxLength={FIELD_LIMITS.fullName.max}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-[#0B2545] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
                />
              </div>
              <div>
                <label
                  htmlFor="status-class"
                  className="block text-sm font-medium text-[#0B2545]"
                >
                  Kelas / Jabatan
                </label>
                <input
                  id="status-class"
                  type="text"
                  required
                  maxLength={FIELD_LIMITS.classOrPosition.max}
                  value={classOrPosition}
                  onChange={(e) => setClassOrPosition(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-[#0B2545] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
                />
              </div>
              <div>
                <label
                  htmlFor="status-phone"
                  className="block text-sm font-medium text-[#0B2545]"
                >
                  Nomor HP (opsional)
                </label>
                <input
                  id="status-phone"
                  type="tel"
                  maxLength={FIELD_LIMITS.phone.max}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-[#0B2545] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
                />
              </div>
              <div className="sm:col-span-2 flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#0B2545] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1D4ED8] disabled:opacity-60 cursor-pointer"
                >
                  {savingProfile && <Loader2 className="h-4 w-4 animate-spin" />}
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </section>
        )}
      </main>
    </div>
  );
}
