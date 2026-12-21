import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Loader2, RotateCcw, Save, Upload, AlertCircle } from 'lucide-react';
import { BrandMark } from '@/src/components/BrandMark';
import { extractFriendlyFirestoreMessage } from '@/src/services/firestoreError';
import { saveAppSettings, uploadAppLogo, uploadBrandingImage } from '@/src/services/settingsService';
import type { AppSettingsInput } from '@/src/types/settings';
import { DEFAULT_HERO_IMAGE } from '@/src/utils/defaultAssets';
import { normalizeImageUrl } from '@/src/utils/validation';

interface AdminBrandingTabProps {
  actorUid: string;
  settings: AppSettingsInput;
  onSuccess: (message: string) => void;
  onError: (message: string) => void;
  onSaved: () => Promise<void>;
}

export function AdminBrandingTab({
  actorUid,
  settings,
  onSuccess,
  onError,
  onSaved,
}: AdminBrandingTabProps) {
  const [form, setForm] = useState<AppSettingsInput>(settings);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingHero, setUploadingHero] = useState(false);
  const [logoUploadError, setLogoUploadError] = useState<string | null>(null);
  const [logoUploadSuccess, setLogoUploadSuccess] = useState<string | null>(null);
  const [heroUploadError, setHeroUploadError] = useState<string | null>(null);
  const [heroUploadSuccess, setHeroUploadSuccess] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const heroInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleUploadLogo = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingLogo(true);
    setLogoUploadError(null);
    setLogoUploadSuccess(null);
    try {
      const optimizedUrl = await uploadAppLogo(file);
      setForm((prev) => ({ ...prev, logoUrl: optimizedUrl }));
      const okMsg =
        'Logo berhasil dioptimalkan dan siap disimpan (tanpa perlu Firebase Storage). Klik "Simpan Perubahan Tampilan" di bawah untuk menerapkannya.';
      setLogoUploadSuccess(okMsg);
      onSuccess(okMsg);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Gagal memproses file logo.';
      setLogoUploadError(message);
      onError(message);
    } finally {
      setUploadingLogo(false);
      if (logoInputRef.current) logoInputRef.current.value = '';
    }
  };

  const handleUploadHero = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingHero(true);
    setHeroUploadError(null);
    setHeroUploadSuccess(null);
    try {
      const url = await uploadBrandingImage(file, 'hero');
      setForm((prev) => ({ ...prev, heroImageUrl: url }));
      const okMsg =
        'Gambar beranda berhasil dioptimalkan dan siap disimpan (tanpa perlu Firebase Storage). Klik "Simpan Perubahan Tampilan" untuk menerapkannya.';
      setHeroUploadSuccess(okMsg);
      onSuccess(okMsg);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Gagal memproses gambar hero.';
      setHeroUploadError(message);
      onError(message);
    } finally {
      setUploadingHero(false);
      if (heroInputRef.current) heroInputRef.current.value = '';
    }
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveAppSettings(actorUid, form);
      await onSaved();
      onSuccess('Logo, gambar hero, dan identitas aplikasi berhasil disimpan.');
    } catch (error) {
      onError(extractFriendlyFirestoreMessage(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="divide-y divide-slate-200">
      {/* Logo Section */}
      <div className="p-6">
        <h3 className="font-display text-lg font-bold text-[#0B2545]">
          Logo Aplikasi
        </h3>
        <p className="mt-1 text-sm text-slate-600">
          Unggah gambar logo sekolah (PNG, JPG, WEBP, atau SVG maks. 2 MB) atau
          tempel tautan gambar HTTPS.
        </p>

        <div className="mt-5 flex flex-col gap-5 rounded-xl border border-slate-200 bg-slate-50/60 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="mb-2 text-xs font-medium text-slate-500">
              Pratinjau di Header
            </p>
            <BrandMark
              overrideLogoUrl={form.logoUrl}
              overrideName={form.shortName || 'SMPN 3 Gangga'}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <input
              ref={logoInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/svg+xml"
              onChange={handleUploadLogo}
              className="hidden"
            />
            <button
              type="button"
              disabled={uploadingLogo}
              onClick={() => logoInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0B2545] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-60 cursor-pointer"
            >
              {uploadingLogo ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {uploadingLogo ? 'Mengunggah…' : 'Upload File Logo'}
            </button>

            {form.logoUrl && (
              <button
                type="button"
                onClick={() => setForm((prev) => ({ ...prev, logoUrl: '' }))}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Logo Bawaan
              </button>
            )}
          </div>
        </div>

        <div className="mt-4">
          <label
            htmlFor="brand-logo-url"
            className="block text-xs font-semibold text-[#0B2545]"
          >
            Atau Tempel URL Logo (https:// atau tautan berbagi Google Drive publik)
          </label>
          <input
            id="brand-logo-url"
            type="url"
            value={form.logoUrl.startsWith('data:image/') ? '' : form.logoUrl}
            onChange={(e) => {
              setLogoUploadError(null);
              setLogoUploadSuccess(null);
              setForm((prev) => ({ ...prev, logoUrl: e.target.value }));
            }}
            placeholder={
              form.logoUrl.startsWith('data:image/')
                ? 'Logo file aktif — ketik URL baru jika ingin mengganti dengan tautan'
                : 'https://drive.google.com/file/d/... atau https://contoh-sekolah.sch.id/logo.png'
            }
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-[#0B2545]"
          />
          <p className="mt-1.5 text-xs text-slate-500">
            Unggah file logo langsung (PNG, JPG, WEBP, SVG) otomatis dioptimalkan dan disimpan langsung di database sekolah tanpa perlu Firebase Storage.
          </p>
        </div>

        {logoUploadSuccess && (
          <div
            role="status"
            className="mt-4 rounded-xl border border-[#10B981]/30 bg-[#10B981]/10 p-3.5 text-xs leading-relaxed text-[#047857]"
          >
            {logoUploadSuccess}
          </div>
        )}

        {logoUploadError && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-xl border border-[#F43F5E]/30 bg-[#F43F5E]/5 p-3.5 text-xs leading-relaxed text-[#BE123C]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{logoUploadError}</span>
          </div>
        )}
      </div>

      {/* Hero Photo Section */}
      <div className="p-6">
        <h3 className="font-display text-lg font-bold text-[#0B2545]">
          Gambar Utama Beranda (Hero)
        </h3>
        <div className="mt-4 flex flex-col gap-4 rounded-xl border border-slate-200 bg-slate-50/60 p-4 sm:flex-row sm:items-center">
          <img
            src={normalizeImageUrl(form.heroImageUrl) || DEFAULT_HERO_IMAGE}
            alt="Pratinjau gambar hero"
            referrerPolicy="no-referrer"
            className="h-24 w-40 rounded-lg object-cover ring-1 ring-slate-200 shrink-0"
          />
          <div className="flex-1 space-y-2.5">
            <input
              type="url"
              value={form.heroImageUrl.startsWith('data:image/') ? '' : form.heroImageUrl}
              onChange={(e) => {
                setHeroUploadError(null);
                setHeroUploadSuccess(null);
                setForm((prev) => ({ ...prev, heroImageUrl: e.target.value }));
              }}
              placeholder={
                form.heroImageUrl.startsWith('data:image/')
                  ? 'Foto file aktif — tempel URL baru jika ingin mengganti dengan tautan'
                  : 'Kosongkan untuk foto bawaan, atau tempel URL https:// / Google Drive'
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-[#0B2545]"
            />
            <div className="flex flex-wrap gap-2">
              <input
                ref={heroInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleUploadHero}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploadingHero}
                onClick={() => heroInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0B2545] hover:bg-slate-100 cursor-pointer"
              >
                {uploadingHero ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                Upload Foto Hero
              </button>
              {form.heroImageUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setHeroUploadSuccess(null);
                    setForm((prev) => ({ ...prev, heroImageUrl: '' }));
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Foto Bawaan
                </button>
              )}
            </div>
          </div>
        </div>

        {heroUploadSuccess && (
          <div
            role="status"
            className="mt-4 rounded-xl border border-[#10B981]/30 bg-[#10B981]/10 p-3.5 text-xs leading-relaxed text-[#047857]"
          >
            {heroUploadSuccess}
          </div>
        )}

        {heroUploadError && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-xl border border-[#F43F5E]/30 bg-[#F43F5E]/5 p-3.5 text-xs leading-relaxed text-[#BE123C]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{heroUploadError}</span>
          </div>
        )}
      </div>

      {/* Identity & Copy Section */}
      <div className="p-6 space-y-4">
        <h3 className="font-display text-lg font-bold text-[#0B2545]">
          Identitas &amp; Teks Halaman Utama
        </h3>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="brand-app-name" className="block text-xs font-semibold text-[#0B2545]">
              Nama Lengkap Aplikasi
            </label>
            <input
              id="brand-app-name"
              type="text"
              required
              maxLength={80}
              value={form.appName}
              onChange={(e) => setForm((prev) => ({ ...prev, appName: e.target.value }))}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-[#0B2545]"
            />
          </div>

          <div>
            <label htmlFor="brand-short-name" className="block text-xs font-semibold text-[#0B2545]">
              Nama Singkat di Header
            </label>
            <input
              id="brand-short-name"
              type="text"
              required
              maxLength={36}
              value={form.shortName}
              onChange={(e) => setForm((prev) => ({ ...prev, shortName: e.target.value }))}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-[#0B2545]"
            />
          </div>

          <div>
            <label htmlFor="brand-tagline" className="block text-xs font-semibold text-[#0B2545]">
              Tagline
            </label>
            <input
              id="brand-tagline"
              type="text"
              required
              maxLength={160}
              value={form.tagline}
              onChange={(e) => setForm((prev) => ({ ...prev, tagline: e.target.value }))}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-[#0B2545]"
            />
          </div>

          <div>
            <label htmlFor="brand-location" className="block text-xs font-semibold text-[#0B2545]">
              Lokasi Sekolah
            </label>
            <input
              id="brand-location"
              type="text"
              required
              maxLength={100}
              value={form.locationLabel}
              onChange={(e) => setForm((prev) => ({ ...prev, locationLabel: e.target.value }))}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-[#0B2545]"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="brand-hero-title" className="block text-xs font-semibold text-[#0B2545]">
              Judul Besar Beranda (Hero)
            </label>
            <input
              id="brand-hero-title"
              type="text"
              required
              maxLength={120}
              value={form.heroTitle}
              onChange={(e) => setForm((prev) => ({ ...prev, heroTitle: e.target.value }))}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-[#0B2545]"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="brand-hero-desc" className="block text-xs font-semibold text-[#0B2545]">
              Deskripsi Singkat Beranda
            </label>
            <textarea
              id="brand-hero-desc"
              rows={3}
              required
              maxLength={360}
              value={form.heroDescription}
              onChange={(e) => setForm((prev) => ({ ...prev, heroDescription: e.target.value }))}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-[#0B2545]"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="brand-footer-desc" className="block text-xs font-semibold text-[#0B2545]">
              Deskripsi Footer
            </label>
            <textarea
              id="brand-footer-desc"
              rows={2}
              required
              maxLength={320}
              value={form.footerDescription}
              onChange={(e) => setForm((prev) => ({ ...prev, footerDescription: e.target.value }))}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-[#0B2545]"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="brand-copyright" className="block text-xs font-semibold text-[#0B2545]">
              Teks Hak Cipta Footer
            </label>
            <input
              id="brand-copyright"
              type="text"
              required
              maxLength={120}
              value={form.copyrightText}
              onChange={(e) => setForm((prev) => ({ ...prev, copyrightText: e.target.value }))}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-[#0B2545]"
            />
          </div>
        </div>
      </div>

      <div className="flex justify-end bg-slate-50/70 p-5">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-lg bg-[#1D4ED8] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#0B2545] disabled:opacity-60 cursor-pointer"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" aria-hidden="true" />
          )}
          Simpan Perubahan Tampilan
        </button>
      </div>
    </form>
  );
}
