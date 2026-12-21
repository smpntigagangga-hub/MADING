import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Edit3,
  Loader2,
  Plus,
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
import { formatIndonesianDateTime } from '@/src/utils/validation';

interface AdminArticlesTabProps {
  actorUid: string;
  actorName: string;
  articles: FirestoreArticle[];
  categories: FirestoreCategory[];
  loading: boolean;
  onSuccess: (message: string) => void;
  onError: (message: string) => void;
  onRefresh: () => Promise<void>;
}

const STATUS_LABELS: Record<ArticleStatus, string> = {
  DRAFT: 'Draf',
  SUBMITTED: 'Diajukan',
  PUBLISHED: 'Terbit',
  ARCHIVED: 'Arsip',
};

export function AdminArticlesTab({
  actorUid,
  actorName,
  articles,
  categories,
  loading,
  onSuccess,
  onError,
  onRefresh,
}: AdminArticlesTabProps) {
  const categoryOptions =
    categories.length > 0
      ? categories.map((c) => ({ slug: c.slug, name: c.name }))
      : DEFAULT_CATEGORY_OPTIONS;

  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [body, setBody] = useState('');
  const [categorySlug, setCategorySlug] = useState(categoryOptions[0]?.slug ?? 'berita-sekolah');
  const [authorName, setAuthorName] = useState(actorName);
  const [authorClass, setAuthorClass] = useState('Redaksi Sekolah');
  const [coverImageUrl, setCoverImageUrl] = useState('');
  const [featured, setFeatured] = useState(false);
  const [status, setStatus] = useState<ArticleStatus>('PUBLISHED');

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setSummary('');
    setBody('');
    setCategorySlug(categoryOptions[0]?.slug ?? 'berita-sekolah');
    setAuthorName(actorName);
    setAuthorClass('Redaksi Sekolah');
    setCoverImageUrl('');
    setFeatured(false);
    setStatus('PUBLISHED');
  };

  const openNew = () => {
    resetForm();
    setFormOpen(true);
  };

  const openEdit = (article: FirestoreArticle) => {
    setEditingId(article.id);
    setTitle(article.title);
    setSummary(article.summary);
    setBody(article.body);
    setCategorySlug(article.categorySlug);
    setAuthorName(article.authorName);
    setAuthorClass(article.authorClass);
    setCoverImageUrl(article.coverImageUrl);
    setFeatured(article.featured);
    setStatus(article.status);
    setFormOpen(true);
  };

  const handleUploadCover = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadBrandingImage(file, 'articles');
      setCoverImageUrl(url);
      onSuccess(
        'Foto sampul artikel berhasil dioptimalkan dan siap disimpan (tanpa perlu Firebase Storage).'
      );
    } catch (error) {
      onError(error instanceof Error ? error.message : 'Gagal memproses sampul.');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveArticle({
        id: editingId ?? undefined,
        title,
        summary,
        body,
        categorySlug,
        authorId: actorUid,
        authorName,
        authorClass,
        coverImageUrl,
        featured,
        status,
      });
      setFormOpen(false);
      resetForm();
      await onRefresh();
      onSuccess(
        editingId
          ? 'Artikel berhasil diperbarui.'
          : 'Artikel baru berhasil disimpan dan siap ditampilkan.'
      );
    } catch (error) {
      onError(extractFriendlyFirestoreMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const handleQuickPublish = async (article: FirestoreArticle) => {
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
        featured: article.featured,
        status: 'PUBLISHED',
      });
      await onRefresh();
      onSuccess(`Artikel "${article.title}" resmi diterbitkan ke beranda!`);
    } catch (error) {
      onError(extractFriendlyFirestoreMessage(error));
    }
  };

  const handleDelete = async (article: FirestoreArticle) => {
    try {
      await deleteArticle(article.id);
      setConfirmDeleteId(null);
      await onRefresh();
      onSuccess(`Artikel "${article.title}" berhasil dihapus.`);
    } catch (error) {
      onError(extractFriendlyFirestoreMessage(error));
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-lg font-bold text-[#0B2545]">
            Kelola Artikel Mading ({articles.length})
          </h3>
          <p className="mt-1 text-sm text-slate-600">
            Artikel berstatus <strong>Terbit</strong> langsung muncul di halaman utama
            Mading Digital untuk seluruh pembaca.
          </p>
        </div>

        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0B2545] cursor-pointer"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Tulis Artikel Baru
        </button>
      </div>

      {formOpen && (
        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-slate-200 bg-slate-50/70 p-5 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <h4 className="font-display text-base font-bold text-[#0B2545]">
              {editingId ? 'Edit Artikel' : 'Artikel Baru'}
            </h4>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-lg p-1 text-slate-500 hover:bg-slate-200 cursor-pointer"
              aria-label="Tutup form"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#0B2545]">
                Judul Artikel
              </label>
              <input
                type="text"
                required
                minLength={3}
                maxLength={160}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Prestasi Tim Sains SMPN 3 Gangga"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-[#0B2545]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#0B2545]">
                Ringkasan Singkat (tampil di kartu beranda)
              </label>
              <textarea
                rows={2}
                required
                minLength={10}
                maxLength={360}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Tulis ringkasan 1–2 kalimat…"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-[#0B2545]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#0B2545]">
                Isi Lengkap Artikel
              </label>
              <textarea
                rows={5}
                maxLength={5000}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Tuliskan isi berita atau karya secara lengkap…"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-[#0B2545]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0B2545]">
                Kategori Rubrik
              </label>
              <select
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
              <label className="block text-xs font-semibold text-[#0B2545]">
                Status Publikasi
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ArticleStatus)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0B2545]"
              >
                <option value="PUBLISHED">Terbit (Tampil Publik)</option>
                <option value="SUBMITTED">Diajukan (Menunggu Kurasi)</option>
                <option value="DRAFT">Draf (Disimpan Internal)</option>
                <option value="ARCHIVED">Arsip (Disembunyikan)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0B2545]">
                Nama Penulis
              </label>
              <input
                type="text"
                required
                maxLength={120}
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-[#0B2545]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0B2545]">
                Kelas / Jabatan Penulis
              </label>
              <input
                type="text"
                maxLength={80}
                value={authorClass}
                onChange={(e) => setAuthorClass(e.target.value)}
                placeholder="Contoh: VIII-A / Pembina"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-[#0B2545]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#0B2545]">
                Foto Sampul (opsional, URL https://, Google Drive publik, atau Upload)
              </label>
              <div className="mt-1 flex flex-col gap-2 sm:flex-row">
                <input
                  type="url"
                  value={coverImageUrl.startsWith('data:image/') ? '' : coverImageUrl}
                  onChange={(e) => setCoverImageUrl(e.target.value)}
                  placeholder={
                    coverImageUrl.startsWith('data:image/')
                      ? 'Foto sampul file aktif — tempel URL baru jika ingin mengganti dengan tautan'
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
                  Upload Foto
                </button>
              </div>
              {coverImageUrl && (
                <div className="mt-2.5 flex items-center gap-3 rounded-lg border border-slate-200 bg-white p-2">
                  <img
                    src={coverImageUrl}
                    alt="Pratinjau sampul artikel"
                    referrerPolicy="no-referrer"
                    className="h-14 w-24 rounded object-cover ring-1 ring-slate-200 shrink-0"
                  />
                  <div className="flex-1 text-xs text-slate-600">
                    {coverImageUrl.startsWith('data:image/')
                      ? 'Foto sampul teroptimasi siap disimpan.'
                      : 'Foto sampul dari tautan URL.'}
                  </div>
                  <button
                    type="button"
                    onClick={() => setCoverImageUrl('')}
                    className="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    Hapus
                  </button>
                </div>
              )}
              <p className="mt-1 text-xs text-slate-500">
                Upload foto langsung (PNG, JPG, WEBP maks. 5 MB) otomatis dioptimalkan dan disimpan di Firestore tanpa perlu Firebase Storage.
              </p>
            </div>

            <label className="sm:col-span-2 flex items-center gap-2.5 text-sm font-medium text-[#0B2545] cursor-pointer">
              <input
                type="checkbox"
                checked={featured}
                onChange={(e) => setFeatured(e.target.checked)}
                className="h-4 w-4 accent-[#1D4ED8]"
              />
              <span>Tandai sebagai Artikel Unggulan di bagian atas beranda</span>
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-[#1D4ED8] px-5 py-2 text-sm font-semibold text-white hover:bg-[#0B2545] disabled:opacity-60 cursor-pointer"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {editingId ? 'Simpan Perubahan' : 'Terbitkan / Simpan'}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-12 text-sm text-slate-500">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#1D4ED8]" />
          Memuat daftar artikel…
        </div>
      ) : articles.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/50 py-12 px-6 text-center text-sm text-slate-600">
          Belum ada artikel tersimpan. Klik <strong>Tulis Artikel Baru</strong> untuk
          menerbitkan tulisan atau karya pertama sekolah.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full min-w-[740px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-4 py-3">Judul Artikel</th>
                <th className="px-4 py-3">Kategori</th>
                <th className="px-4 py-3">Penulis</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Diperbarui</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {articles.map((art) => (
                <tr key={art.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-1.5 font-semibold text-[#0B2545]">
                      {art.featured && (
                        <Star
                          className="h-3.5 w-3.5 shrink-0 fill-[#FACC15] text-[#CA8A04]"
                          aria-label="Unggulan"
                        />
                      )}
                      <span className="truncate max-w-[260px]">{art.title}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-xs text-slate-600">
                    {categoryOptions.find((c) => c.slug === art.categorySlug)?.name ??
                      art.categorySlug}
                  </td>
                  <td className="px-4 py-3.5 text-xs text-slate-700">
                    {art.authorName}
                  </td>
                  <td className="px-4 py-3.5 text-xs font-semibold text-[#1D4ED8]">
                    {STATUS_LABELS[art.status]}
                  </td>
                  <td className="px-4 py-3.5 text-xs tabular-nums text-slate-500">
                    {formatIndonesianDateTime(art.updatedAt)}
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <div className="inline-flex items-center gap-2">
                      {art.status === 'SUBMITTED' && (
                        <button
                          type="button"
                          onClick={() => handleQuickPublish(art)}
                          className="rounded-lg bg-[#10B981] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#047857] cursor-pointer"
                        >
                          Terbitkan
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openEdit(art)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold text-[#0B2545] hover:border-[#1D4ED8] hover:text-[#1D4ED8] cursor-pointer"
                      >
                        <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                        Edit
                      </button>
                      {confirmDeleteId === art.id ? (
                        <>
                          <button
                            type="button"
                            onClick={() => handleDelete(art)}
                            className="rounded-lg bg-[#BE123C] px-2.5 py-1 text-xs font-semibold text-white cursor-pointer"
                          >
                            Ya
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-lg border border-slate-300 px-2 py-1 text-xs text-slate-600 cursor-pointer"
                          >
                            Batal
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(art.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#F43F5E]/40 px-2.5 py-1 text-xs font-semibold text-[#BE123C] hover:bg-[#F43F5E]/10 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Hapus
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
