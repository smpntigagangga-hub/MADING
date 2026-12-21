import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, RefreshCw } from 'lucide-react';
import { ArticleEditorPanel } from '@/src/components/ArticleEditorPanel';
import { DashboardShell } from '@/src/components/DashboardShell';
import { StatusIndicator } from '@/src/components/StatusIndicator';
import { useAppSettings } from '@/src/hooks/useAppSettings';
import { useAuth } from '@/src/hooks/useAuth';
import { listArticlesForReview } from '@/src/services/articleService';
import { extractFriendlyFirestoreMessage } from '@/src/services/firestoreError';
import type { FirestoreArticle } from '@/src/types/settings';
import { ROLE_LABELS } from '@/src/utils/roleHelpers';
import { formatIndonesianDateTime } from '@/src/utils/validation';

export function PembinaDashboardPage() {
  const { profile, user, isTrustedAdmin } = useAuth();
  const { categories, refreshAppSettings } = useAppSettings();

  const [articles, setArticles] = useState<FirestoreArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [bannerSuccess, setBannerSuccess] = useState<string | null>(null);
  const [bannerError, setBannerError] = useState<string | null>(null);

  const loadArticles = useCallback(async () => {
    setLoading(true);
    try {
      const rows = await listArticlesForReview(100);
      setArticles(rows);
      setBannerError(null);
    } catch (error) {
      setBannerError(extractFriendlyFirestoreMessage(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadArticles();
  }, [loadArticles]);

  const handleRefresh = useCallback(async () => {
    await Promise.allSettled([loadArticles(), refreshAppSettings()]);
  }, [loadArticles, refreshAppSettings]);

  const showSuccess = useCallback((message: string) => {
    setBannerError(null);
    setBannerSuccess(message);
  }, []);

  const showError = useCallback((message: string) => {
    setBannerSuccess(null);
    setBannerError(message);
  }, []);

  const stats = useMemo(
    () =>
      articles.reduce(
        (acc, art) => {
          acc.total += 1;
          if (art.status === 'SUBMITTED') acc.submitted += 1;
          if (art.status === 'PUBLISHED') acc.published += 1;
          return acc;
        },
        { total: 0, submitted: 0, published: 0 }
      ),
    [articles]
  );

  const actorName = profile?.fullName || user?.displayName || user?.email || 'Pembina';
  const actorClass = profile?.classOrPosition || 'Pembina Mading';

  return (
    <DashboardShell
      title="Dashboard Pembina Mading"
      subtitle="Kurasi kiriman siswa, terbitkan artikel ke beranda, tandai unggulan, atau tulis artikel baru."
      accentHex="#7C3AED"
    >
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <p className="text-xs text-slate-500">Selamat datang kembali</p>
            <h2 className="mt-0.5 font-display text-xl font-bold text-[#0B2545]">
              {actorName}
            </h2>
          </div>
          <div className="flex items-center gap-2.5">
            <StatusIndicator
              status={profile?.accountStatus ?? (isTrustedAdmin ? 'ACTIVE' : 'PENDING')}
            />
            <button
              type="button"
              disabled={loading}
              onClick={handleRefresh}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#0B2545] hover:bg-slate-50 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Muat Ulang
            </button>
          </div>
        </div>

        <dl className="mt-4 grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
          <div>
            <dt className="text-xs text-slate-500">Role Aktif</dt>
            <dd className="mt-0.5 font-semibold text-[#7C3AED]">
              {profile ? ROLE_LABELS[profile.role] : 'Administrator'}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Jabatan</dt>
            <dd className="mt-0.5 font-medium text-[#0B2545]">{actorClass}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Disetujui</dt>
            <dd className="mt-0.5 tabular-nums text-[#0B2545]">
              {formatIndonesianDateTime(profile?.approvedAt)}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Antrean Kurasi</dt>
            <dd className="mt-0.5 font-semibold tabular-nums text-[#B45309]">
              {loading ? '—' : `${stats.submitted} menunggu · ${stats.published} terbit`}
            </dd>
          </div>
        </dl>
      </section>

      {bannerSuccess && (
        <div
          role="status"
          className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#10B981]/30 bg-[#10B981]/10 p-4 text-sm text-[#047857]"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{bannerSuccess}</span>
        </div>
      )}

      {bannerError && (
        <div
          role="alert"
          className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#F43F5E]/30 bg-[#F43F5E]/5 p-4 text-sm text-[#BE123C]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{bannerError}</span>
        </div>
      )}

      {user && (
        <div className="mt-6">
          <ArticleEditorPanel
            mode="pembina"
            actorUid={user.uid}
            actorName={actorName}
            actorClass={actorClass}
            articles={articles}
            categories={categories}
            loading={loading}
            onSuccess={showSuccess}
            onError={showError}
            onRefresh={handleRefresh}
          />
        </div>
      )}
    </DashboardShell>
  );
}
