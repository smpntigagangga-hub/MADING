import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  ImageIcon,
  Loader2,
  MailCheck,
  Newspaper,
  RefreshCw,
  ShieldCheck,
  SlidersHorizontal,
  Users,
} from 'lucide-react';
import { DashboardShell } from '@/src/components/DashboardShell';
import { AdminAdminsTab } from '@/src/components/admin/AdminAdminsTab';
import { AdminArticlesTab } from '@/src/components/admin/AdminArticlesTab';
import { AdminBrandingTab } from '@/src/components/admin/AdminBrandingTab';
import { AdminFeaturesTab } from '@/src/components/admin/AdminFeaturesTab';
import { AdminUsersTab } from '@/src/components/admin/AdminUsersTab';
import { useAppSettings } from '@/src/hooks/useAppSettings';
import { useAuth } from '@/src/hooks/useAuth';
import { listAllArticlesForAdmin } from '@/src/services/articleService';
import {
  initializeVerifiedAdminProfile,
  refreshAuthToken,
  resendEmailVerification,
} from '@/src/services/authService';
import { extractFriendlyFirestoreMessage } from '@/src/services/firestoreError';
import {
  listAdminEntries,
  listAuditLogsForAdmin,
  listUsersForAdmin,
} from '@/src/services/userService';
import type {
  AdminEntry,
  AuditLogEntry,
  UserProfile,
} from '@/src/types/auth';
import type { FirestoreArticle } from '@/src/types/settings';
import { ROLE_LABELS, STATUS_LABELS } from '@/src/utils/roleHelpers';
import { formatIndonesianDateTime } from '@/src/utils/validation';

type AdminTab =
  | 'users'
  | 'admins'
  | 'articles'
  | 'branding'
  | 'features'
  | 'audit';

export function AdminDashboardPage() {
  const { user, profile, isTrustedAdmin, refreshProfile } = useAuth();
  const { settings, categories, refreshAppSettings } = useAppSettings();

  const [tab, setTab] = useState<AdminTab>('users');
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [adminEntries, setAdminEntries] = useState<AdminEntry[]>([]);
  const [articles, setArticles] = useState<FirestoreArticle[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const [bannerSuccess, setBannerSuccess] = useState<string | null>(null);
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Verification helper state
  const [verifying, setVerifying] = useState(false);
  const [checkingVerify, setCheckingVerify] = useState(false);

  // Bootstrap own admin profile form
  const [bootName, setBootName] = useState(
    user?.displayName ?? 'Administrator SMPN 3 Gangga'
  );
  const [bootUsername, setBootUsername] = useState('admin.smpn3gangga');
  const [bootPosition, setBootPosition] = useState('Administrator Utama');
  const [booting, setBooting] = useState(false);

  const showSuccess = useCallback((message: string) => {
    setBannerError(null);
    setBannerSuccess(message);
  }, []);

  const showError = useCallback((message: string) => {
    setBannerSuccess(null);
    setBannerError(message);
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    const partialErrors: string[] = [];

    const [usersRes, logsRes, adminsRes, articlesRes] = await Promise.allSettled([
      listUsersForAdmin(150),
      listAuditLogsForAdmin(60),
      listAdminEntries(50),
      listAllArticlesForAdmin(100),
    ]);

    if (usersRes.status === 'fulfilled') {
      setUsers(usersRes.value);
    } else {
      partialErrors.push(
        `Pengguna: ${extractFriendlyFirestoreMessage(usersRes.reason)}`
      );
    }

    if (logsRes.status === 'fulfilled') {
      setAuditLogs(logsRes.value);
    } else {
      partialErrors.push(
        `Log Audit: ${extractFriendlyFirestoreMessage(logsRes.reason)}`
      );
    }

    if (adminsRes.status === 'fulfilled') {
      setAdminEntries(adminsRes.value);
    } else {
      partialErrors.push(
        `Admin: ${extractFriendlyFirestoreMessage(adminsRes.reason)}`
      );
    }

    if (articlesRes.status === 'fulfilled') {
      setArticles(articlesRes.value);
    } else {
      partialErrors.push(
        `Artikel: ${extractFriendlyFirestoreMessage(articlesRes.reason)}`
      );
    }

    if (partialErrors.length > 0) {
      setLoadError(partialErrors.join(' | '));
    } else {
      setLoadError(null);
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSavedSettings = useCallback(async () => {
    await Promise.allSettled([refreshAppSettings(), loadData()]);
  }, [refreshAppSettings, loadData]);

  const handleSavedArticles = useCallback(async () => {
    await Promise.allSettled([refreshAppSettings(), loadData()]);
  }, [refreshAppSettings, loadData]);

  const stats = useMemo(() => {
    const userCounts = users.reduce(
      (acc, row) => {
        acc.total += 1;
        if (row.accountStatus === 'PENDING') acc.pending += 1;
        if (row.accountStatus === 'ACTIVE') acc.active += 1;
        return acc;
      },
      { total: 0, pending: 0, active: 0 }
    );
    const publishedCount = articles.filter((a) => a.status === 'PUBLISHED').length;
    return {
      ...userCounts,
      publishedCount,
      totalArticles: articles.length,
    };
  }, [users, articles]);

  const actorDisplayName =
    profile?.fullName || user?.displayName || user?.email || 'Administrator';

  const handleBootstrapOwnProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setBooting(true);
    try {
      await initializeVerifiedAdminProfile(user, {
        fullName: bootName,
        username: bootUsername,
        classOrPosition: bootPosition,
      });
      await refreshProfile(user);
      showSuccess('Profil administrator utama berhasil disimpan.');
      await loadData();
    } catch (error) {
      showError(extractFriendlyFirestoreMessage(error));
    } finally {
      setBooting(false);
    }
  };

  const handleSendVerify = async () => {
    if (!user) return;
    setVerifying(true);
    try {
      await resendEmailVerification(user);
      showSuccess(
        `Tautan verifikasi dikirim ke ${user.email}. Klik tautan tersebut lalu tekan "Saya Sudah Verifikasi — Cek Ulang".`
      );
    } catch (error) {
      showError(
        error instanceof Error ? error.message : 'Gagal mengirim email verifikasi.'
      );
    } finally {
      setVerifying(false);
    }
  };

  const handleCheckVerified = async () => {
    if (!user) return;
    setCheckingVerify(true);
    try {
      await refreshAuthToken(user);
      await refreshProfile(user);
      if (user.emailVerified) {
        showSuccess('Email berhasil terverifikasi! Akses penuh administrator aktif.');
        await Promise.allSettled([loadData(), refreshAppSettings()]);
      } else {
        showError(
          'Email masih terdeteksi belum diverifikasi. Pastikan tautan di kotak masuk/spam sudah diklik.'
        );
      }
    } catch (error) {
      showError(
        error instanceof Error ? error.message : 'Gagal memeriksa status verifikasi.'
      );
    } finally {
      setCheckingVerify(false);
    }
  };

  const handleRefreshAll = async () => {
    if (user) {
      try {
        await refreshAuthToken(user);
        await refreshProfile(user);
      } catch {
        // lanjut muat ulang data
      }
    }
    await Promise.allSettled([loadData(), refreshAppSettings()]);
  };

  return (
    <DashboardShell
      title="Pusat Kontrol Admin"
      subtitle="Atur persetujuan pengguna, daftar administrator, artikel mading, logo & tampilan beranda, fitur, kategori, dan log audit dalam satu halaman."
      accentHex="#1D4ED8"
    >
      {/* Email verification reminder if not yet trusted admin */}
      {user && !user.emailVerified && !isTrustedAdmin && (
        <section className="mb-6 flex flex-col gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3 text-sm text-amber-950">
            <MailCheck className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" aria-hidden="true" />
            <div>
              <p className="font-semibold">Verifikasi email agar akses penuh aktif</p>
              <p className="mt-0.5 text-xs text-amber-900">
                Email <strong>{user.email}</strong> belum terverifikasi. Aturan
                keamanan Firebase mewajibkan verifikasi email untuk mencegah pemalsuan akun.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={verifying}
              onClick={handleSendVerify}
              className="whitespace-nowrap rounded-lg bg-amber-700 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-800 disabled:opacity-60 cursor-pointer"
            >
              {verifying ? 'Mengirim…' : 'Kirim Email Verifikasi'}
            </button>
            <button
              type="button"
              disabled={checkingVerify}
              onClick={handleCheckVerified}
              className="whitespace-nowrap rounded-lg border border-amber-700/40 bg-white px-4 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-60 cursor-pointer"
            >
              {checkingVerify ? 'Memeriksa…' : 'Saya Sudah Verifikasi — Cek Ulang'}
            </button>
          </div>
        </section>
      )}

      {/* One-time bootstrap own profile */}
      {user && !profile && (
        <section className="mb-6 rounded-2xl border border-[#1D4ED8]/30 bg-[#F0F7FF] p-6">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#1D4ED8]" aria-hidden="true" />
            <div className="flex-1">
              <h2 className="font-display text-lg font-bold text-[#0B2545]">
                Lengkapi Profil Administrator Utama
              </h2>
              <p className="mt-1 text-sm text-slate-700">
                Simpan profil Anda sekali saja agar muncul di daftar administrator.
              </p>
              <form
                onSubmit={handleBootstrapOwnProfile}
                className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-4"
              >
                <input
                  type="text"
                  required
                  value={bootName}
                  onChange={(e) => setBootName(e.target.value)}
                  placeholder="Nama Lengkap"
                  className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-[#0B2545]"
                />
                <input
                  type="text"
                  required
                  value={bootUsername}
                  onChange={(e) => setBootUsername(e.target.value.toLowerCase())}
                  placeholder="Username"
                  className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-mono text-[#0B2545]"
                />
                <input
                  type="text"
                  required
                  value={bootPosition}
                  onChange={(e) => setBootPosition(e.target.value)}
                  placeholder="Jabatan"
                  className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-[#0B2545]"
                />
                <button
                  type="submit"
                  disabled={booting}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0B2545] disabled:opacity-60 cursor-pointer"
                >
                  {booting && <Loader2 className="h-4 w-4 animate-spin" />}
                  Simpan Profil
                </button>
              </form>
            </div>
          </div>
        </section>
      )}

      {bannerSuccess && (
        <div
          role="status"
          className="mb-6 flex items-start gap-2.5 rounded-xl border border-[#10B981]/30 bg-[#10B981]/10 p-4 text-sm text-[#047857]"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{bannerSuccess}</span>
        </div>
      )}

      {(bannerError || loadError) && (
        <div
          role="alert"
          className="mb-6 flex items-start gap-2.5 rounded-xl border border-[#F43F5E]/30 bg-[#F43F5E]/5 p-4 text-sm text-[#BE123C]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{bannerError || loadError}</span>
        </div>
      )}

      {/* KPI Summary */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => setTab('users')}
          className="rounded-xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-[#0B2545] cursor-pointer"
        >
          <p className="text-xs font-medium text-slate-500">Total Pengguna</p>
          <p className="mt-2 font-display text-3xl font-bold tabular-nums text-[#0B2545]">
            {loading ? '—' : stats.total}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {loading ? '' : `${stats.active} aktif`}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setTab('users')}
          className="rounded-xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-[#B45309] cursor-pointer"
        >
          <p className="text-xs font-medium text-[#B45309]">Menunggu Persetujuan</p>
          <p className="mt-2 font-display text-3xl font-bold tabular-nums text-[#B45309]">
            {loading ? '—' : stats.pending}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Klik untuk tinjau akun
          </p>
        </button>

        <button
          type="button"
          onClick={() => setTab('articles')}
          className="rounded-xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-[#047857] cursor-pointer"
        >
          <p className="text-xs font-medium text-[#047857]">Artikel Terbit</p>
          <p className="mt-2 font-display text-3xl font-bold tabular-nums text-[#047857]">
            {loading ? '—' : stats.publishedCount}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {loading ? '' : `dari ${stats.totalArticles} tersimpan`}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setTab('admins')}
          className="rounded-xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-[#7C3AED] cursor-pointer"
        >
          <p className="text-xs font-medium text-[#7C3AED]">Admin Terdaftar</p>
          <p className="mt-2 font-display text-3xl font-bold tabular-nums text-[#7C3AED]">
            {loading ? '—' : Math.max(1, adminEntries.length)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Kelola hak akses
          </p>
        </button>
      </section>

      {/* Main Tabbed Control Center */}
      <section className="mt-8 overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
            {(
              [
                ['users', 'Pengguna', Users],
                ['admins', 'Admin', ShieldCheck],
                ['articles', 'Artikel', Newspaper],
                ['branding', 'Logo & Tampilan', ImageIcon],
                ['features', 'Fitur & Kategori', SlidersHorizontal],
                ['audit', 'Log Audit', ClipboardList],
              ] as const
            ).map(([id, label, Icon]) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setTab(id);
                  setBannerError(null);
                  setBannerSuccess(null);
                }}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  tab === id
                    ? 'bg-white text-[#0B2545] shadow-sm'
                    : 'text-slate-600 hover:text-[#0B2545]'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={handleRefreshAll}
            className="inline-flex w-fit items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#0B2545] hover:bg-slate-50 whitespace-nowrap cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Muat Ulang
          </button>
        </div>

        {tab === 'users' && user && (
          <AdminUsersTab
            actorUid={user.uid}
            users={users}
            loading={loading}
            onSuccess={showSuccess}
            onError={showError}
            onRefresh={loadData}
          />
        )}

        {tab === 'admins' && user && (
          <AdminAdminsTab
            actorUid={user.uid}
            users={users}
            adminEntries={adminEntries}
            onSuccess={showSuccess}
            onError={showError}
            onRefresh={loadData}
          />
        )}

        {tab === 'articles' && user && (
          <AdminArticlesTab
            actorUid={user.uid}
            actorName={actorDisplayName}
            articles={articles}
            categories={categories}
            loading={loading}
            onSuccess={showSuccess}
            onError={showError}
            onRefresh={handleSavedArticles}
          />
        )}

        {tab === 'branding' && user && (
          <AdminBrandingTab
            actorUid={user.uid}
            settings={settings}
            onSuccess={showSuccess}
            onError={showError}
            onSaved={handleSavedSettings}
          />
        )}

        {tab === 'features' && user && (
          <AdminFeaturesTab
            actorUid={user.uid}
            settings={settings}
            categories={categories}
            onSuccess={showSuccess}
            onError={showError}
            onSaved={handleSavedSettings}
          />
        )}

        {tab === 'audit' && (
          <div className="overflow-x-auto">
            {loading ? (
              <div className="flex items-center justify-center py-14 text-sm text-slate-500">
                <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#1D4ED8]" />
                Memuat log audit…
              </div>
            ) : auditLogs.length === 0 ? (
              <div className="py-14 px-6 text-center text-sm text-slate-500">
                Belum ada riwayat aktivitas administratif.
              </div>
            ) : (
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                  <tr>
                    <th className="px-5 py-3">Waktu</th>
                    <th className="px-4 py-3">Aksi</th>
                    <th className="px-4 py-3">Perubahan Role</th>
                    <th className="px-4 py-3">Perubahan Status</th>
                    <th className="px-5 py-3">Catatan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {auditLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3 text-xs tabular-nums text-slate-500">
                        {formatIndonesianDateTime(log.createdAt)}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-[#0B2545]">
                        {log.action}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-700">
                        {ROLE_LABELS[log.previousRole]} →{' '}
                        <span className="font-semibold text-[#1D4ED8]">
                          {ROLE_LABELS[log.newRole]}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-700">
                        {STATUS_LABELS[log.previousStatus]} →{' '}
                        <span className="font-semibold">
                          {STATUS_LABELS[log.newStatus]}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-xs text-slate-600">
                        {log.reason || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </section>
    </DashboardShell>
  );
}
