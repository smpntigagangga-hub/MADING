import { useEffect, useState } from 'react';
import { Maximize2, Megaphone, X } from 'lucide-react';
import { normalizeImageUrl } from '@/src/utils/validation';

interface AnnouncementBannerProps {
  enabled: boolean;
  text: string;
  imageUrl: string;
  schoolName?: string;
  preview?: boolean;
}

export function AnnouncementBanner({
  enabled,
  text,
  imageUrl,
  schoolName = 'Sekolah',
  preview = false,
}: AnnouncementBannerProps) {
  const [dismissed, setDismissed] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [imageError, setImageError] = useState(false);

  const trimmedText = text.trim();
  const resolvedImage = normalizeImageUrl(imageUrl);
  const hasText = trimmedText.length > 0;
  const hasImage = resolvedImage.length > 0 && !imageError;

  useEffect(() => {
    setImageError(false);
  }, [resolvedImage]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lightboxOpen]);

  if (!enabled || (!hasText && !hasImage) || (!preview && dismissed)) {
    return null;
  }

  // 1. Tampilan Ringkas: Hanya Tulisan
  if (hasText && !hasImage) {
    return (
      <div
        role="region"
        aria-label="Pengumuman sekolah"
        className={`relative bg-gradient-to-r from-[#FACC15] via-[#FDE047] to-[#FB923C] text-[#0B2545] ${
          preview ? 'rounded-xl shadow-sm' : ''
        }`}
      >
        <div
          className={`mx-auto flex items-center justify-center gap-2.5 text-center font-bold ${
            preview
              ? 'px-4 py-2.5 text-xs sm:text-sm'
              : 'max-w-[1200px] px-10 py-2.5 text-xs sm:px-12 sm:text-sm'
          }`}
        >
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#0B2545] text-[#FACC15]">
            <Megaphone className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <span className="leading-snug">{trimmedText}</span>
        </div>
        {!preview && (
          <button
            type="button"
            aria-label="Tutup pengumuman"
            onClick={() => setDismissed(true)}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[#0B2545]/70 transition-colors hover:bg-[#0B2545]/10 hover:text-[#0B2545] sm:right-4 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>
    );
  }

  // 2. Tampilan Poster / Foto / Gambar Saja
  if (!hasText && hasImage) {
    return (
      <>
        <section
          aria-label="Poster pengumuman sekolah"
          className={
            preview
              ? 'rounded-2xl bg-gradient-to-r from-[#FEF9C3] via-[#FFF7ED] to-[#FCE7F3] p-3'
              : 'relative border-b border-[#F59E0B]/20 bg-gradient-to-r from-[#FEF9C3] via-[#FFF7ED] to-[#FCE7F3]/80'
          }
        >
          <div
            className={
              preview
                ? 'w-full'
                : 'mx-auto max-w-[1200px] px-4 py-4 sm:px-6 lg:px-8 lg:py-5'
            }
          >
            <div className="relative overflow-hidden rounded-2xl bg-white shadow-lg shadow-[#F59E0B]/15 ring-1 ring-[#F59E0B]/25">
              <div
                className="h-1.5 w-full bg-gradient-to-r from-[#F43F5E] via-[#FACC15] via-50% to-[#1D4ED8]"
                aria-hidden="true"
              />
              <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-2.5 sm:px-5">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#F97316] to-[#F43F5E] text-white shadow-xs">
                    <Megaphone className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[#B45309]">
                    Pengumuman {schoolName}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setLightboxOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B2545] px-3 py-1.5 text-xs font-bold text-white transition-colors hover:bg-[#1D4ED8] whitespace-nowrap cursor-pointer"
                  >
                    <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Lihat Penuh</span>
                    <span className="sm:hidden">Perbesar</span>
                  </button>
                  {!preview && (
                    <button
                      type="button"
                      aria-label="Tutup pengumuman"
                      onClick={() => setDismissed(true)}
                      className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-[#0B2545] cursor-pointer"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setLightboxOpen(true)}
                className="group flex w-full items-center justify-center bg-gradient-to-b from-slate-50/70 to-amber-50/40 p-3 sm:p-4 cursor-pointer"
              >
                <img
                  src={resolvedImage}
                  alt={`Poster pengumuman ${schoolName}`}
                  referrerPolicy="no-referrer"
                  onError={() => setImageError(true)}
                  className={`mx-auto w-auto max-w-full rounded-xl object-contain shadow-sm transition-transform duration-200 group-hover:scale-[1.01] ${
                    preview ? 'max-h-[200px]' : 'max-h-[260px] sm:max-h-[340px]'
                  }`}
                />
              </button>
            </div>
          </div>
        </section>

        {lightboxOpen && (
          <AnnouncementLightbox
            imageUrl={resolvedImage}
            text={trimmedText}
            schoolName={schoolName}
            onClose={() => setLightboxOpen(false)}
          />
        )}
      </>
    );
  }

  // 3. Tampilan Seimbang: Tulisan + Poster / Foto / Gambar
  return (
    <>
      <section
        aria-label="Pengumuman sekolah"
        className={
          preview
            ? 'rounded-2xl bg-gradient-to-r from-[#FEF9C3] via-[#FFF7ED] to-[#FCE7F3] p-3'
            : 'relative border-b border-[#F59E0B]/20 bg-gradient-to-r from-[#FEF9C3] via-[#FFF7ED] to-[#FCE7F3]/80'
        }
      >
        <div
          className={
            preview
              ? 'w-full'
              : 'mx-auto max-w-[1200px] px-4 py-4 sm:px-6 lg:px-8 lg:py-5'
          }
        >
          <div className="relative overflow-hidden rounded-2xl bg-white shadow-lg shadow-[#F59E0B]/15 ring-1 ring-[#F59E0B]/25">
            <div
              className="h-1.5 w-full bg-gradient-to-r from-[#F43F5E] via-[#FACC15] via-50% to-[#1D4ED8]"
              aria-hidden="true"
            />
            {!preview && (
              <button
                type="button"
                aria-label="Tutup pengumuman"
                onClick={() => setDismissed(true)}
                className="absolute right-3 top-4 z-10 rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-[#0B2545] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}

            <div className="grid grid-cols-1 items-center gap-5 p-4 sm:p-5 md:grid-cols-12 md:gap-7">
              {/* Kolom Kiri: Pesan Pengumuman */}
              <div
                className={`flex flex-col justify-center ${
                  preview ? 'md:col-span-7' : 'md:col-span-7 lg:col-span-8 pr-6 md:pr-0'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#F97316] to-[#F43F5E] text-white shadow-sm">
                    <Megaphone className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[#B45309]">
                    Pengumuman Sekolah
                  </span>
                </div>

                <p
                  className={`mt-3 font-display font-extrabold leading-snug text-[#0B2545] ${
                    preview ? 'text-sm sm:text-base' : 'text-base sm:text-xl'
                  }`}
                >
                  {trimmedText}
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setLightboxOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#F97316] to-[#F43F5E] px-4 py-2 text-xs font-bold text-white shadow-sm transition-transform hover:-translate-y-0.5 cursor-pointer"
                  >
                    <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Lihat Poster Penuh
                  </button>
                  <span className="text-xs font-medium text-slate-500">
                    Klik gambar untuk memperbesar
                  </span>
                </div>
              </div>

              {/* Kolom Kanan: Poster / Foto tanpa terpotong */}
              <div className={preview ? 'md:col-span-5' : 'md:col-span-5 lg:col-span-4 md:pr-6'}>
                <button
                  type="button"
                  onClick={() => setLightboxOpen(true)}
                  className="group relative flex w-full items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-amber-50/70 via-white to-sky-50/70 p-2 ring-1 ring-slate-200/80 shadow-sm transition-shadow hover:shadow-md cursor-pointer"
                >
                  <img
                    src={resolvedImage}
                    alt={trimmedText}
                    referrerPolicy="no-referrer"
                    onError={() => setImageError(true)}
                    className={`w-full rounded-xl object-contain transition-transform duration-200 group-hover:scale-[1.02] ${
                      preview ? 'max-h-[150px]' : 'max-h-[210px] sm:max-h-[230px]'
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {lightboxOpen && (
        <AnnouncementLightbox
          imageUrl={resolvedImage}
          text={trimmedText}
          schoolName={schoolName}
          onClose={() => setLightboxOpen(false)}
        />
      )}
    </>
  );
}

interface AnnouncementLightboxProps {
  imageUrl: string;
  text: string;
  schoolName: string;
  onClose: () => void;
}

function AnnouncementLightbox({
  imageUrl,
  text,
  schoolName,
  onClose,
}: AnnouncementLightboxProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B2545]/75 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={`Poster pengumuman ${schoolName}`}
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="h-1.5 w-full bg-gradient-to-r from-[#F43F5E] via-[#FACC15] to-[#1D4ED8]"
          aria-hidden="true"
        />
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-gradient-to-br from-[#F97316] to-[#F43F5E] text-white">
              <Megaphone className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <h3 className="font-display text-sm font-extrabold text-[#0B2545] sm:text-base">
              Pengumuman {schoolName}
            </h3>
          </div>
          <button
            type="button"
            aria-label="Tutup poster pengumuman"
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-[#0B2545] cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto bg-slate-50 p-4 sm:p-6">
          <img
            src={imageUrl}
            alt={text || `Poster pengumuman ${schoolName}`}
            referrerPolicy="no-referrer"
            className="mx-auto max-h-[68vh] w-auto max-w-full rounded-xl object-contain shadow-md bg-white"
          />
          {text && (
            <p className="mx-auto mt-4 max-w-2xl text-center text-sm font-semibold leading-relaxed text-[#0B2545] sm:text-base">
              {text}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
