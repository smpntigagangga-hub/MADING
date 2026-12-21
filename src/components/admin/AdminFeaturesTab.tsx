import { useEffect, useState, type FormEvent } from 'react';
import { Edit3, Loader2, Plus, Save, Sparkles, Trash2, X } from 'lucide-react';
import {
  removeCategory,
  saveCategory,
  seedDefaultCategories,
  slugifyCategory,
} from '@/src/services/categoryService';
import { extractFriendlyFirestoreMessage } from '@/src/services/firestoreError';
import { saveAppSettings } from '@/src/services/settingsService';
import type { PaletteToken } from '@/src/types/content';
import {
  PALETTE_OPTIONS,
  type AppSettingsInput,
  type FirestoreCategory,
} from '@/src/types/settings';

interface AdminFeaturesTabProps {
  actorUid: string;
  settings: AppSettingsInput;
  categories: FirestoreCategory[];
  onSuccess: (message: string) => void;
  onError: (message: string) => void;
  onSaved: () => Promise<void>;
}

export function AdminFeaturesTab({
  actorUid,
  settings,
  categories,
  onSuccess,
  onError,
  onSaved,
}: AdminFeaturesTabProps) {
  const [form, setForm] = useState<AppSettingsInput>(settings);
  const [savingFlags, setSavingFlags] = useState(false);

  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catColor, setCatColor] = useState<PaletteToken>('electric');
  const [catOrder, setCatOrder] = useState(categories.length + 1);
  const [savingCat, setSavingCat] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleSaveToggles = async (e: FormEvent) => {
    e.preventDefault();
    setSavingFlags(true);
    try {
      await saveAppSettings(actorUid, form);
      await onSaved();
      onSuccess('Pengaturan fitur dan bagian beranda berhasil diperbarui.');
    } catch (error) {
      onError(extractFriendlyFirestoreMessage(error));
    } finally {
      setSavingFlags(false);
    }
  };

  const resetCatForm = () => {
    setEditingCatId(null);
    setCatName('');
    setCatDesc('');
    setCatColor('electric');
    setCatOrder(categories.length + 1);
  };

  const startEditCat = (cat: FirestoreCategory) => {
    setEditingCatId(cat.id);
    setCatName(cat.name);
    setCatDesc(cat.description);
    setCatColor(cat.colorToken);
    setCatOrder(cat.order);
  };

  const handleSubmitCategory = async (e: FormEvent) => {
    e.preventDefault();
    setSavingCat(true);
    try {
      await saveCategory({
        id: editingCatId ?? undefined,
        name: catName,
        slug: editingCatId ?? slugifyCategory(catName),
        description: catDesc,
        colorToken: catColor,
        order: catOrder,
      });
      const label = catName.trim();
      resetCatForm();
      await onSaved();
      onSuccess(
        editingCatId
          ? `Kategori "${label}" berhasil diperbarui.`
          : `Kategori "${label}" berhasil ditambahkan.`
      );
    } catch (error) {
      onError(extractFriendlyFirestoreMessage(error));
    } finally {
      setSavingCat(false);
    }
  };

  const handleSeedDefaults = async () => {
    setSeeding(true);
    try {
      await seedDefaultCategories();
      await onSaved();
      onSuccess('6 kategori rubrik bawaan berhasil ditambahkan ke Firestore.');
    } catch (error) {
      onError(extractFriendlyFirestoreMessage(error));
    } finally {
      setSeeding(false);
    }
  };

  const handleDeleteCategory = async (cat: FirestoreCategory) => {
    try {
      await removeCategory(cat.id);
      setConfirmDeleteId(null);
      if (editingCatId === cat.id) resetCatForm();
      await onSaved();
      onSuccess(`Kategori "${cat.name}" berhasil dihapus.`);
    } catch (error) {
      onError(extractFriendlyFirestoreMessage(error));
    }
  };

  const toggles: {
    key: keyof Pick<
      AppSettingsInput,
      | 'registrationOpen'
      | 'showDemoNotice'
      | 'showFeaturedSection'
      | 'showCategoriesSection'
      | 'showLatestSection'
      | 'showCtaSection'
    >;
    title: string;
    desc: string;
  }[] = [
    {
      key: 'registrationOpen',
      title: 'Buka Pendaftaran Pengguna Baru',
      desc: 'Jika dimatikan, formulir registrasi ditutup sementara dan tombol Daftar disembunyikan.',
    },
    {
      key: 'showDemoNotice',
      title: 'Tampilkan Pita Informasi Label DEMO',
      desc: 'Menampilkan pita keterangan pratinjau visual di bawah hero saat artikel nyata belum diisi.',
    },
    {
      key: 'showFeaturedSection',
      title: 'Tampilkan Bagian Artikel Unggulan',
      desc: 'Mengatur apakah bagian Artikel Unggulan ditampilkan di halaman utama.',
    },
    {
      key: 'showCategoriesSection',
      title: 'Tampilkan Bagian Kategori Mading',
      desc: 'Mengatur apakah grid kartu kategori rubrik muncul di halaman utama.',
    },
    {
      key: 'showLatestSection',
      title: 'Tampilkan Bagian Artikel Terbaru',
      desc: 'Mengatur apakah daftar artikel terbaru dan filter kategori tampil di beranda.',
    },
    {
      key: 'showCtaSection',
      title: 'Tampilkan Ajakan Bergabung Redaksi',
      desc: 'Mengatur blok biru ajakan mendaftar Pembina / Pengurus di bagian bawah beranda.',
    },
  ];

  return (
    <div className="divide-y divide-slate-200">
      <form onSubmit={handleSaveToggles} className="p-6 space-y-5">
        <div>
          <h3 className="font-display text-lg font-bold text-[#0B2545]">
            Kontrol Semua Fitur Halaman Utama
          </h3>
          <p className="mt-1 text-sm text-slate-600">
            Nyalakan atau matikan bagian dan fitur aplikasi langsung dari satu tempat.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {toggles.map((item) => (
            <label
              key={item.key}
              className="flex items-start justify-between gap-4 rounded-xl border border-slate-200 p-4 cursor-pointer hover:bg-slate-50/70"
            >
              <div>
                <p className="text-sm font-semibold text-[#0B2545]">{item.title}</p>
                <p className="mt-0.5 text-xs text-slate-500">{item.desc}</p>
              </div>
              <input
                type="checkbox"
                checked={form[item.key]}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, [item.key]: e.target.checked }))
                }
                className="mt-1 h-5 w-5 accent-[#1D4ED8] cursor-pointer shrink-0"
              />
            </label>
          ))}
        </div>

        <div className="rounded-xl border border-slate-200 p-4">
          <label className="flex items-start justify-between gap-4 cursor-pointer">
            <div>
              <p className="text-sm font-semibold text-[#0B2545]">
                Banner Pengumuman Sekolah di Atas Beranda
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                Tampilkan pesan penting (lomba mading, jadwal terbit, atau info sekolah).
              </p>
            </div>
            <input
              type="checkbox"
              checked={form.announcementEnabled}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  announcementEnabled: e.target.checked,
                }))
              }
              className="mt-1 h-5 w-5 accent-[#1D4ED8] cursor-pointer shrink-0"
            />
          </label>
          {form.announcementEnabled && (
            <input
              type="text"
              maxLength={240}
              value={form.announcementText}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, announcementText: e.target.value }))
              }
              placeholder="Contoh: Pendaftaran kontributor edisi Januari dibuka sampai 25 Desember!"
              className="mt-3 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-[#0B2545]"
            />
          )}
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingFlags}
            className="inline-flex items-center gap-2 rounded-lg bg-[#1D4ED8] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0B2545] disabled:opacity-60 cursor-pointer"
          >
            {savingFlags ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" aria-hidden="true" />
            )}
            Simpan Pengaturan Fitur
          </button>
        </div>
      </form>

      {/* Categories CRUD */}
      <div className="p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-bold text-[#0B2545]">
              Kelola Kategori / Rubrik ({categories.length})
            </h3>
            <p className="mt-1 text-sm text-slate-600">
              Tambah, edit, urutkan, atau hapus kategori yang tampil di halaman utama.
            </p>
          </div>
          {categories.length === 0 && (
            <button
              type="button"
              disabled={seeding}
              onClick={handleSeedDefaults}
              className="inline-flex items-center gap-2 rounded-lg border border-[#1D4ED8] bg-white px-4 py-2 text-xs font-semibold text-[#1D4ED8] hover:bg-[#1D4ED8] hover:text-white cursor-pointer"
            >
              {seeding ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              Isi 6 Kategori Default
            </button>
          )}
        </div>

        <form
          onSubmit={handleSubmitCategory}
          className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4 md:grid-cols-12"
        >
          <input
            type="text"
            required
            maxLength={64}
            value={catName}
            onChange={(e) => setCatName(e.target.value)}
            placeholder={editingCatId ? 'Edit nama kategori' : 'Nama kategori baru'}
            className="md:col-span-3 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0B2545]"
          />
          <input
            type="text"
            maxLength={240}
            value={catDesc}
            onChange={(e) => setCatDesc(e.target.value)}
            placeholder="Deskripsi singkat kategori"
            className="md:col-span-4 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0B2545]"
          />
          <select
            value={catColor}
            onChange={(e) => setCatColor(e.target.value as PaletteToken)}
            className="md:col-span-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0B2545]"
          >
            {PALETTE_OPTIONS.map((p) => (
              <option key={p.token} value={p.token}>
                {p.label}
              </option>
            ))}
          </select>
          <input
            type="number"
            min={0}
            max={100}
            value={catOrder}
            onChange={(e) => setCatOrder(Number(e.target.value))}
            aria-label="Urutan"
            className="md:col-span-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm tabular-nums text-[#0B2545]"
          />
          <div className="md:col-span-2 flex gap-1.5">
            <button
              type="submit"
              disabled={savingCat}
              className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg bg-[#0B2545] px-3 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              {savingCat ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {editingCatId ? 'Simpan' : 'Tambah'}
            </button>
            {editingCatId && (
              <button
                type="button"
                aria-label="Batal edit"
                onClick={resetCatForm}
                className="rounded-lg border border-slate-300 bg-white px-2.5 text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </form>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => {
            const palette =
              PALETTE_OPTIONS.find((p) => p.token === cat.colorToken) ??
              PALETTE_OPTIONS[0];
            const confirming = confirmDeleteId === cat.id;
            return (
              <div
                key={cat.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold" style={{ color: palette.hex }}>
                      {cat.name}
                    </span>
                    <span className="font-mono text-xs text-slate-400">#{cat.order}</span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    {cat.description || '—'}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                  <span className="font-mono text-xs text-slate-400">{cat.slug}</span>
                  {confirming ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleDeleteCategory(cat)}
                        className="rounded bg-[#BE123C] px-2 py-1 text-xs font-semibold text-white cursor-pointer"
                      >
                        Hapus
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="rounded border border-slate-300 px-2 py-1 text-xs text-slate-600 cursor-pointer"
                      >
                        Batal
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => startEditCat(cat)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer"
                      >
                        <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(cat.id)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#BE123C] hover:underline cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Hapus
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
