import { useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  CheckCircle2,
  Edit3,
  FilePenLine,
  Loader2,
  Plus,
  RotateCcw,
  Save,
  Send,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { deleteArticle, saveArticle } from '@/src/services/articleService';
import { extractFriendlyFirestoreMessage } from '@/src/services/firestoreError';
import { uploadBrandingImage } from '@/src/services/settingsService';
import type {
  ArticleStatus,
  FirestoreArticle,
  FirestoreCategory,
} from '@/src/types/settings';
import { DEFAULT_CATEGORY_OPTIONS } from '@/src/utils/defaultAssets';
import { formatIndonesianDateTime, normalizeImageUrl } from '@/src/utils/validation';

export interface ArticleEditorPanelProps {
  mode: 'pengurus' | 'pembina';
  actorUid: string;
  actorName: string;
  actorClass: string;
  articles: FirestoreArticle[];
  categories: FirestoreCategory[];
  loading: boolean;
  onSuccess: (message: string) => void;
  onError: (message: string) => void;
  onRefresh: () => Promise<void>;
}

const STATUS_META: Record<
  ArticleStatus,
  { label: string; badgeClass: string }
> = {
  DRAFT: {
    label: 'Draf',
    badgeClass: 'bg-slate-100 text-slate-700',
  },
  SUBMITTED: {
    label: 'Menunggu Kurasi',
    badgeClass: 'bg-amber-100 text-amber-800',
  },
  PUBLISHED: {
    label: 'Terbit',
    badgeClass: 'bg-emerald-100 text-emerald-800',
  },
  ARCHIVED: {
    label: 'Arsip',
    badgeClass: 'bg-slate-200 text-slate-600',
  },
};

export function ArticleEditorPanel({
  mode,
  actorUid,
  actorName,
  actorClass,
  articles,
  categories,
  loading,
  onSuccess,
  onError,
  onRefresh,
}: ArticleEditorPanelProps) {
  const isPembina = mode === 'pembina';

  const categoryOptions = useMemo(
    () =>
      categories.length > 0
        ? categories.map((c) => ({ slug: c.slug, name: c.name }))
        : DEFAULT_CATEGORY_OPTIONS,
    [categories]
  );

  const [statusFilter, setStatusFilter] = useState<'ALL' | ArticleStatus>(
    isPembina ? 'ALL' : 'ALL'
  );
  const [formOpen, setFormOpen] = useState(false);
  const [editingArticle, setEditingArticle] = useState<FirestoreArticle | null>(null);

  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [body, setBody] = useState('');
  const [categorySlug, setCategorySlug] = useState(
    categoryOptions[0]?.slug ?? 'berita-sekolah'
  );
  const [authorName, setAuthorName] = useState(actorName);
  const [authorClass, setAuthorClass] = useState(actorClass);
  const [coverImageUrl, setCoverImageUrl] = useState('');
  const [featured, setFeatured] = useState(false);

  const [uploading, setUploading] = useState(false);
  const [savingStatus, setSavingStatus] = useState<ArticleStatus | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const resetForm = () => {
    setEditingArticle(null);
    setTitle('');
    setSummary('');
    setBody('');
    setCategorySlug(categoryOptions[0]?.slug ?? 'berita-sekolah');
    setAuthorName(actorName);
    setAuthorClass(actorClass);
    setCoverImageUrl('');
    setFeatured(false);
  };

  const openNew = () => {
    resetForm();
    setFormOpen(true);
  };

  const openEdit = (article: FirestoreArticle) => {
    setEditingArticle(article);
    setTitle(article.title);
    setSummary(article.summary);
    setBody(article.body);
    setCategorySlug(article.categorySlug);
    setAuthorName(article.authorName);
    setAuthorClass(article.authorClass);
    setCoverImageUrl(article.coverImageUrl);
    setFeatured(article.featured);
    setFormOpen(true);
  };

  const handleUploadCover = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const optimizedUrl = await uploadBrandingImage(file, 'articles');
      setCoverImageUrl(optimizedUrl);
      onSuccess(
        'Foto sampul berhasil dioptimalkan dan siap disimpan (tanpa perlu Firebase Storage).'
      );
    } catch (error) {
      onError(error instanceof Error ? error.message : 'Gagal memproses foto sampul.');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const submitWithStatus = async (targetStatus: ArticleStatus) => {
    setSavingStatus(targetStatus);
    try {
      await saveArticle({
        id: editingArticle?.id,
        title,
        summary,
        body,
        categorySlug,
        authorId: editingArticle ? editingArticle.authorId : actorUid,
        authorName,
        authorClass,
        coverImageUrl,
        featured: isPembina ? featured : editingArticle?.featured ?? false,
        status: targetStatus,
      });
      const wasEdit = Boolean(editingArticle);
      setFormOpen(false);
      resetForm();
      await onRefresh();

      if (targetStatus === 'SUBMITTED') {
        onSuccess(
          wasEdit
            ? 'Artikel berhasil diperbarui dan diajukan ke Pembina untuk kurasi.'
            : 'Artikel berhasil dikirim ke Pembina/Admin untuk diperiksa sebelum terbit.'
        );
      } else if (targetStatus === 'PUBLISHED') {
        onSuccess(
          wasEdit
            ? 'Artikel berhasil diperbarui dan tayang di halaman utama.'
            : 'Artikel berhasil diterbitkan ke halaman utama Mading Digital.'
        );
      } else {
        onSuccess(
          wasEdit
            ? 'Draf artikel berhasil diperbarui.'
            : 'Draf artikel berhasil disimpan. Anda dapat melanjutkannya kapan saja.'
        );
      }
    } catch (error) {
      onError(extractFriendlyFirestoreMessage(error));
    } finally {
      setSavingStatus(null);
    }
  };

  const handleFormSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await submitWithStatus(isPembina ? 'PUBLISHED' : 'SUBMITTED');
  };

  const handleQuickStatus = async (
    article: FirestoreArticle,
    nextStatus: ArticleStatus,
    nextFeatured?: boolean
  ) => {
    setBusyId(article.id);
    try {
      await saveArticle({
        id: article.id,
        title: article.title,
        summary: article.summary,
        body: article.body,
        categorySlug: article.categorySlug,
        authorId: article.authorId,
        authorName: article.authorName,
        authorClass: article.authorClass,
        coverImageUrl: article.coverImageUrl,
        featured:
          typeof nextFeatured === 'boolean' ? nextFeatured : article.featured,
        status: nextStatus,
      });
      await onRefresh();
      if (nextStatus === 'PUBLISHED') {
        onSuccess(`Artikel "${article.title}" resmi diterbitkan ke halaman utama!`);
      } else if (nextStatus === 'SUBMITTED') {
        onSuccess(`Artikel "${article.title}" berhasil diajukan ke Pembina.`);
      } else if (nextStatus === 'DRAFT') {
        onSuccess(`Artikel "${article.title}" dikembalikan ke Draf.`);
      } else {
        onSuccess(`Status artikel "${article.title}" diperbarui.`);
      }
    } catch (error) {
      onError(extractFriendlyFirestoreMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (article: FirestoreArticle) => {
    setBusyId(article.id);
    try {
      await deleteArticle(article.id);
      setConfirmDeleteId(null);
      await onRefresh();
      onSuccess(`Draf "${article.title}" berhasil dihapus.`);
    } catch (error) {
      onError(extractFriendlyFirestoreMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  const filtered = useMemo(() => {
    if (statusFilter === 'ALL') return articles;
    return articles.filter((a) => a.status === statusFilter);
  }, [articles, statusFilter]);

  const counts = useMemo(
    () =>
      articles.reduce(
        (acc, a) => {
          acc[a.status] += 1;
          return acc;
        },
        { DRAFT: 0, SUBMITTED: 0, PUBLISHED: 0, ARCHIVED: 0 } as Record<
          ArticleStatus,
          number
        >
      ),
    [articles]
  );

  const previewCover = normalizeImageUrl(coverImageUrl);

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      {/* Header Bar */}
      <div className="flex flex-col gap-3 border-b border-slate-200 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-lg font-bold text-[#0B2545]">
            {isPembina ? 'Kurasi & Publikasi Artikel' : 'Ruang Tulis Artikel Saya'}
          </h2>
          <p className="mt-0.5 text-xs text-slate-600">
            {isPembina
              ? 'Tinjau kiriman siswa, terbitkan ke beranda, atau tulis artikel baru langsung.'
              : 'Tulis berita, puisi, cerpen, atau laporan kegiatan, unggah foto sampul, lalu kirim ke Pembina.'}
          </p>
        </div>

        <button
          type="button"
          onClick={openNew}
          className={`inline-flex w-fit items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold text-white shadow-sm transition-transform hover:-translate-y-0.5 cursor-pointer whitespace-nowrap ${
            isPembina
              ? 'bg-gradient-to-r from-[#7C3AED] to-[#1D4ED8]'
              : 'bg-gradient-to-r from-[#F97316] to-[#F43F5E]'
          }`}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Tulis Artikel Baru
        </button>
      </div>

      {/* Article Composer Form */}
      {formOpen && (
        <form
          onSubmit={handleFormSubmit}
          autoComplete="off"
          className="border-b border-slate-200 bg-gradient-to-br from-[#F8FAFC] via-white to-[#FFFBEB]/50 p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <div className="flex items-center gap-2">
              <FilePenLine
                className={`h-4 w-4 ${isPembina ? 'text-[#7C3AED]' : 'text-[#EA580C]'}`}
                aria-hidden="true"
              />
              <h3 className="font-display text-base font-bold text-[#0B2545]">
                {editingArticle ? 'Edit Artikel' : 'Tulis Artikel Baru'}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200 cursor-pointer"
              aria-label="Tutup editor"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label
                htmlFor="editor-title"
                className="block text-xs font-semibold text-[#0B2545]"
              >
                Judul Artikel <span className="text-[#F43F5E]">*</span>
              </label>
              <input
                id="editor-title"
                type="text"
                required
                minLength={3}
                maxLength={160}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Keseruan Class Meeting Semester Ganjil SMPN 3 Gangga"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0B2545] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="editor-summary"
                className="block text-xs font-semibold text-[#0B2545]"
              >
                Ringkasan Singkat <span className="text-[#F43F5E]">*</span>
              </label>
              <textarea
                id="editor-summary"
                rows={2}
                required
                minLength={10}
                maxLength={360}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Tuliskan 1–2 kalimat menarik yang akan tampil di kartu beranda…"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-[#0B2545] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
              />
              <p className="mt-1 text-[11px] text-slate-500">
                Minimal 10 karakter ({summary.trim().length}/360)
              </p>
            </div>

            <div className="sm:col-span-2">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="editor-body"
                  className="block text-xs font-semibold text-[#0B2545]"
                >
                  Isi Lengkap Artikel / Karya
                </label>
                <span className="text-[11px] tabular-nums text-slate-500">
                  {body.length}/5.000
                </span>
              </div>
              <textarea
                id="editor-body"
                rows={8}
                maxLength={5000}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Tuliskan paragraf lengkap berita, cerita, puisi, atau opinimu di sini. Gunakan Enter untuk memisahkan paragraf…"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-[#0B2545] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
              />
            </div>

            <div>
              <label
                htmlFor="editor-category"
                className="block text-xs font-semibold text-[#0B2545]"
              >
                Kategori Rubrik <span className="text-[#F43F5E]">*</span>
              </label>
              <select
                id="editor-category"
                value={categorySlug}
                onChange={(e) => setCategorySlug(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0B2545]"
              >
                {categoryOptions.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="editor-author"
                className="block text-xs font-semibold text-[#0B2545]"
              >
                Nama Penulis <span className="text-[#F43F5E]">*</span>
              </label>
              <input
                id="editor-author"
                type="text"
                required
                minLength={2}
                maxLength={120}
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-[#0B2545]"
              />
            </div>

            <div>
              <label
                htmlFor="editor-class"
                className="block text-xs font-semibold text-[#0B2545]"
              >
                Kelas / Jabatan
              </label>
              <input
                id="editor-class"
                type="text"
                maxLength={80}
                value={authorClass}
                onChange={(e) => setAuthorClass(e.target.value)}
                placeholder="Contoh: VII.1 / Redaksi"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-[#0B2545]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#0B2545]">
                Foto Sampul (opsional — upload langsung atau tempel tautan https:// / Google Drive)
              </label>
              <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
                <input
                  type="url"
                  value={coverImageUrl.startsWith('data:image/') ? '' : coverImageUrl}
                  onChange={(e) => setCoverImageUrl(e.target.value)}
                  placeholder={
                    coverImageUrl.startsWith('data:image/')
                      ? 'Foto file aktif — tempel URL baru jika ingin mengganti'
                      : 'https://drive.google.com/file/d/... atau https://contoh.sch.id/foto.jpg'
                  }
                  className="flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-[#0B2545]"
                />
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleUploadCover}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-[#0B2545] hover:bg-slate-100 cursor-pointer whitespace-nowrap"
                >
                  {uploading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {uploading ? 'Mengoptimalkan…' : 'Upload Foto'}
                </button>
              </div>

              {previewCover && (
                <div className="mt-2.5 flex items-center gap-3 rounded-lg border border-slate-200 bg-white p-2.5">
                  <img
                    src={previewCover}
                    alt="Pratinjau foto sampul"
                    referrerPolicy="no-referrer"
                    className="h-16 w-24 rounded-md object-cover ring-1 ring-slate-200 shrink-0"
                  />
                  <span className="flex-1 text-xs text-slate-600">
                    {coverImageUrl.startsWith('data:image/')
                      ? 'Foto berhasil dioptimalkan dan siap disimpan.'
                      : 'Foto sampul dari tautan URL.'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setCoverImageUrl('')}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    <RotateCcw className="h-3 w-3" aria-hidden="true" />
                    Hapus
                  </button>
                </div>
              )}
              <p className="mt-1 text-[11px] text-slate-500">
                Format PNG, JPG, atau WEBP (maks. 5 MB). Otomatis dikompresi agar cepat dimuat tanpa perlu Firebase Storage.
              </p>
            </div>

            {isPembina && (
              <label className="sm:col-span-2 flex items-center gap-2.5 text-sm font-medium text-[#0B2545] cursor-pointer">
                <input
                  type="checkbox"
                  checked={featured}
                  onChange={(e) => setFeatured(e.target.checked)}
                  className="h-4 w-4 accent-[#7C3AED]"
                />
                <span>Tandai sebagai Artikel Unggulan di bagian atas beranda</span>
              </label>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={savingStatus !== null}
              onClick={() => submitWithStatus('DRAFT')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#0B2545]/25 bg-white px-4 py-2 text-xs font-bold text-[#0B2545] hover:bg-slate-100 disabled:opacity-60 cursor-pointer"
            >
              {savingStatus === 'DRAFT' ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              Simpan Draf
            </button>
            {isPembina ? (
              <button
                type="submit"
                disabled={savingStatus !== null}
                className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#7C3AED] to-[#1D4ED8] px-5 py-2 text-xs font-bold text-white shadow-sm disabled:opacity-60 cursor-pointer"
              >
                {savingStatus === 'PUBLISHED' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                Terbitkan ke Beranda
              </button>
            ) : (
              <button
                type="submit"
                disabled={savingStatus !== null}
                className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#F97316] to-[#F43F5E] px-5 py-2 text-xs font-bold text-white shadow-sm disabled:opacity-60 cursor-pointer"
              >
                {savingStatus === 'SUBMITTED' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                Kirim ke Pembina
              </button>
            )}
          </div>
        </form>
      )}

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-100 bg-slate-50/60 px-5 py-3">
        {(
          [
            ['ALL', `Semua (${articles.length})`],
            ['SUBMITTED', `Menunggu Kurasi (${counts.SUBMITTED})`],
            ['DRAFT', `Draf (${counts.DRAFT})`],
            ['PUBLISHED', `Terbit (${counts.PUBLISHED})`],
            ['ARCHIVED', `Arsip (${counts.ARCHIVED})`],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setStatusFilter(key)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              statusFilter === key
                ? 'bg-white text-[#0B2545] shadow-xs ring-1 ring-slate-200'
                : 'text-slate-600 hover:text-[#0B2545]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Article List */}
      <div className="p-5">
        {loading ? (
          <div className="flex items-center justify-center py-12 text-sm text-slate-500">
            <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#1D4ED8]" />
            Memuat daftar artikel…
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/50 py-12 px-6 text-center">
            <p className="text-sm font-semibold text-[#0B2545]">
              {articles.length === 0
                ? isPembina
                  ? 'Belum ada naskah masuk saat ini.'
                  : 'Kamu belum menulis artikel apa pun.'
                : 'Tidak ada artikel pada status ini.'}
            </p>
            <p className="mt-1.5 text-xs text-slate-500">
              {isPembina
                ? 'Artikel yang dikirim pengurus mading akan otomatis muncul di sini untuk diperiksa.'
                : 'Klik tombol "Tulis Artikel Baru" di atas untuk mulai membuat karya pertamamu!'}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((art) => {
              const catName =
                categoryOptions.find((c) => c.slug === art.categorySlug)?.name ??
                art.categorySlug;
              const statusMeta = STATUS_META[art.status];
              const canEdit =
                isPembina ||
                art.status === 'DRAFT' ||
                art.status === 'SUBMITTED';
              const canDelete = art.status === 'DRAFT' && art.authorId === actorUid;
              const isBusy = busyId === art.id;

              return (
                <article
                  key={art.id}
                  className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 transition-colors hover:border-slate-300 sm:flex-row sm:items-start sm:justify-between"
                >
                  <div className="flex flex-1 gap-3.5 min-w-0">
                    {art.coverImageUrl && (
                      <img
                        src={normalizeImageUrl(art.coverImageUrl)}
                        alt={art.title}
                        referrerPolicy="no-referrer"
                        className="hidden h-20 w-28 rounded-lg object-cover ring-1 ring-slate-200 shrink-0 sm:block"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${statusMeta.badgeClass}`}
                        >
                          {statusMeta.label}
                        </span>
                        <span className="text-xs font-semibold text-[#1D4ED8]">
                          {catName}
                        </span>
                        {art.featured && (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#B45309]">
                            <Star className="h-3 w-3 fill-[#FACC15] text-[#CA8A04]" />
                            Unggulan
                          </span>
                        )}
                      </div>
                      <h4 className="mt-1.5 font-display text-base font-bold text-[#0B2545] truncate">
                        {art.title}
                      </h4>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600 line-clamp-2">
                        {art.summary}
                      </p>
                      <p className="mt-2 text-[11px] text-slate-500">
                        {art.authorName} ({art.authorClass || '—'}) · Diperbarui{' '}
                        {formatIndonesianDateTime(art.updatedAt ?? art.createdAt)}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0 sm:justify-end">
                    {isPembina && art.status !== 'PUBLISHED' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleQuickStatus(art, 'PUBLISHED')}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#10B981] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#047857] disabled:opacity-60 cursor-pointer"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Terbitkan
                      </button>
                    )}

                    {isPembina && art.status === 'PUBLISHED' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          handleQuickStatus(art, 'PUBLISHED', !art.featured)
                        }
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold cursor-pointer ${
                          art.featured
                            ? 'border-[#CA8A04]/40 bg-amber-50 text-[#92400E]'
                            : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <Star className="h-3.5 w-3.5" aria-hidden="true" />
                        {art.featured ? 'Batalkan Unggulan' : 'Unggulkan'}
                      </button>
                    )}

                    {!isPembina && art.status === 'DRAFT' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleQuickStatus(art, 'SUBMITTED')}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#F97316] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#EA580C] disabled:opacity-60 cursor-pointer"
                      >
                        <Send className="h-3.5 w-3.5" aria-hidden="true" />
                        Kirim
                      </button>
                    )}

                    {canEdit && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => openEdit(art)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0B2545] hover:border-[#1D4ED8] hover:text-[#1D4ED8] cursor-pointer"
                      >
                        <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                        Edit
                      </button>
                    )}

                    {isPembina && art.status === 'SUBMITTED' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleQuickStatus(art, 'DRAFT')}
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        Kembalikan
                      </button>
                    )}

                    {canDelete &&
                      (confirmDeleteId === art.id ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDelete(art)}
                            className="rounded-lg bg-[#BE123C] px-2.5 py-1.5 text-xs font-semibold text-white cursor-pointer"
                          >
                            Ya, Hapus
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-lg border border-slate-300 px-2 py-1.5 text-xs text-slate-600 cursor-pointer"
                          >
                            Batal
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(art.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#F43F5E]/40 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#BE123C] hover:bg-[#F43F5E]/10 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Hapus
                        </button>
                      ))}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
