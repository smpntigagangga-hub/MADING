import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Compass,
  FlaskConical,
  Info,
  MessageSquareHeart,
  Newspaper,
  Palette,
  Trophy,
  X,
} from 'lucide-react';
import { EditorialImage } from '@/src/components/EditorialImage';
import { PublicFooter } from '@/src/components/PublicFooter';
import { PublicHeader } from '@/src/components/PublicHeader';
import { useAppSettings } from '@/src/hooks/useAppSettings';
import type { PaletteToken } from '@/src/types/content';
import { PALETTE_OPTIONS } from '@/src/types/settings';
import {
  DEMO_ARTICLES,
  DEMO_CATEGORIES,
  DEMO_HERO_IMAGE,
} from '@/src/utils/demoContent';

const CATEGORY_ICONS: Record<string, typeof Newspaper> = {
  'berita-sekolah': Newspaper,
  'sains-inovasi': FlaskConical,
  'seni-budaya': Palette,
  'pojok-literasi': BookOpen,
  prestasi: Trophy,
  'opini-inspirasi': MessageSquareHeart,
};

interface DisplayArticle {
  id: string;
  title: string;
  summary: string;
  body: string;
  categorySlug: string;
  categoryName: string;
  authorName: string;
  authorClass: string;
  publishedLabel: string;
  readTimeLabel: string;
  imageUrl: string | null;
  imageAlt: string;
  accentColor: PaletteToken;
  featured: boolean;
  isLive: boolean;
}

function estimateReadTime(text: string): string {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(1, Math.round(words / 180));
  return `${minutes} menit baca`;
}

function formatDateId(date: Date | null): string {
  if (!date) return 'Baru saja';
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function HomePage() {
  const {
    settings,
    categories: liveCategories,
    publishedArticles,
  } = useAppSettings();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [activeArticle, setActiveArticle] = useState<DisplayArticle | null>(null);

  const hasLiveArticles = publishedArticles.length > 0;
  const hasLiveCategories = liveCategories.length > 0;

  const displayCategories = useMemo(() => {
    const base = hasLiveCategories
      ? liveCategories.map((cat) => {
          const palette =
            PALETTE_OPTIONS.find((p) => p.token === cat.colorToken) ??
            PALETTE_OPTIONS[0];
          return {
            id: cat.id,
            slug: cat.slug,
            name: cat.name,
            description: cat.description,
            colorToken: cat.colorToken,
            accentHex: palette.hex,
            softBgClass: palette.softBgClass,
            isLive: true,
          };
        })
      : DEMO_CATEGORIES.map((cat) => {
          const matchedPalette = PALETTE_OPTIONS.find(
            (p) => p.hex.toLowerCase() === cat.accentHex.toLowerCase()
          );
          return {
            id: cat.id,
            slug: cat.slug,
            name: cat.name,
            description: cat.description,
            colorToken: matchedPalette?.token ?? ('electric' as PaletteToken),
            accentHex: cat.accentHex,
            softBgClass: cat.softBgClass,
            isLive: false,
          };
        });

    return base.map((cat) => ({
      ...cat,
      count: hasLiveArticles
        ? publishedArticles.filter((a) => a.categorySlug === cat.slug).length
        : DEMO_ARTICLES.filter((a) => a.categorySlug === cat.slug).length,
    }));
  }, [hasLiveCategories, liveCategories, hasLiveArticles, publishedArticles]);

  const categoryLookup = useMemo(() => {
    const map = new Map<string, { name: string; colorToken: PaletteToken }>();
    displayCategories.forEach((c) => {
      map.set(c.slug, { name: c.name, colorToken: c.colorToken });
    });
    return map;
  }, [displayCategories]);

  const displayArticles = useMemo<DisplayArticle[]>(() => {
    if (hasLiveArticles) {
      return publishedArticles.map((art) => {
        const cat = categoryLookup.get(art.categorySlug);
        const dateObj = art.updatedAt?.toDate?.() ?? art.createdAt?.toDate?.() ?? null;
        return {
          id: art.id,
          title: art.title,
          summary: art.summary,
          body: art.body,
          categorySlug: art.categorySlug,
          categoryName: cat?.name ?? art.categorySlug,
          authorName: art.authorName || 'Redaksi Sekolah',
          authorClass: art.authorClass || settings.shortName,
          publishedLabel: formatDateId(dateObj),
          readTimeLabel: estimateReadTime(`${art.summary} ${art.body}`),
          imageUrl: art.coverImageUrl || DEMO_HERO_IMAGE,
          imageAlt: art.title,
          accentColor: cat?.colorToken ?? 'electric',
          featured: art.featured,
          isLive: true,
        };
      });
    }

    return DEMO_ARTICLES.map((art, index) => ({
      id: art.id,
      title: art.title,
      summary: art.summary,
      body: '',
      categorySlug: art.categorySlug,
      categoryName: art.categoryName,
      authorName: art.authorName,
      authorClass: art.authorClass,
      publishedLabel: art.publishedLabel,
      readTimeLabel: art.readTimeLabel,
      imageUrl: art.imageUrl,
      imageAlt: art.imageAlt,
      accentColor: art.accentColor,
      featured: index < 3,
      isLive: false,
    }));
  }, [hasLiveArticles, publishedArticles, categoryLookup, settings.shortName]);

  const { featuredLead, featuredSecondary } = useMemo(() => {
    const prioritized = [
      ...displayArticles.filter((a) => a.featured),
      ...displayArticles.filter((a) => !a.featured),
    ];
    return {
      featuredLead: prioritized[0] ?? null,
      featuredSecondary: prioritized.slice(1, 3),
    };
  }, [displayArticles]);

  const filteredArticles = useMemo(() => {
    if (selectedCategory === 'all') return displayArticles;
    return displayArticles.filter((item) => item.categorySlug === selectedCategory);
  }, [selectedCategory, displayArticles]);

  const handlePickCategory = (slug: string) => {
    setSelectedCategory(slug);
    const section = document.getElementById('terbaru');
    if (section) {
      section.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div id="beranda" className="min-h-screen flex flex-col bg-white text-[#0B2545]">
      <PublicHeader />

      <main className="flex-1">
        {/* Optional School Announcement Banner */}
        {settings.announcementEnabled && settings.announcementText.trim() && (
          <div className="bg-[#FACC15] text-[#0B2545]">
            <div className="mx-auto flex max-w-[1200px] items-center justify-center gap-2 px-4 py-2.5 text-center text-xs font-semibold sm:text-sm sm:px-6 lg:px-8">
              <Info className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{settings.announcementText}</span>
            </div>
          </div>
        )}

        {/* Hero Section */}
        <section className="relative overflow-hidden bg-gradient-to-br from-[#F0F7FF] via-white to-[#FFFBEB] border-b border-slate-200/70">
          <div className="mx-auto grid max-w-[1200px] grid-cols-1 items-stretch gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:py-16">
            <div className="flex flex-col justify-center lg:col-span-6">
              <p className="text-sm font-semibold tracking-wide text-[#1D4ED8]">
                {settings.shortName} · {settings.locationLabel}
              </p>
              <h1 className="mt-3 font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-[#0B2545] sm:text-5xl">
                {settings.heroTitle}
              </h1>
              <p className="mt-4 font-display text-lg font-medium text-[#133B6B] sm:text-xl">
                {settings.tagline}
              </p>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-600">
                {settings.heroDescription}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                {(settings.showFeaturedSection || settings.showLatestSection) && (
                  <button
                    type="button"
                    onClick={() => {
                      const targetId = settings.showFeaturedSection ? 'unggulan' : 'terbaru';
                      document
                        .getElementById(targetId)
                        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#1D4ED8] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0B2545] whitespace-nowrap cursor-pointer"
                  >
                    Jelajahi Karya
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
                {settings.registrationOpen && (
                  <Link
                    to="/register"
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-[#0B2545] transition-colors hover:border-[#0B2545] whitespace-nowrap"
                  >
                    Daftar Pembina / Pengurus
                  </Link>
                )}
              </div>
            </div>

            <div className="lg:col-span-6 flex items-stretch">
              <div className="relative w-full rounded-2xl overflow-hidden shadow-lg ring-1 ring-slate-900/5">
                <EditorialImage
                  src={settings.heroImageUrl || DEMO_HERO_IMAGE}
                  alt={`Siswa ${settings.shortName} berkolaborasi di papan mading sekolah`}
                  aspectClass="aspect-[16/10] lg:h-full lg:aspect-auto"
                  className="rounded-none"
                  accent="electric"
                  fallbackTitle={settings.appName}
                />
                <div className="h-1.5 w-full flex" aria-hidden="true">
                  <span className="flex-1 bg-[#1D4ED8]" />
                  <span className="flex-1 bg-[#0EA5E9]" />
                  <span className="flex-1 bg-[#7C3AED]" />
                  <span className="flex-1 bg-[#F43F5E]" />
                  <span className="flex-1 bg-[#FACC15]" />
                  <span className="flex-1 bg-[#10B981]" />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Transparent DEMO notice ribbon (only when no live articles are published yet) */}
        {settings.showDemoNotice && !hasLiveArticles && (
          <section aria-label="Pemberitahuan pratinjau" className="bg-[#0B2545] text-white">
            <div className="mx-auto flex max-w-[1200px] flex-col gap-2 px-4 py-3 text-xs sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
              <div className="flex items-center gap-2">
                <Info className="h-4 w-4 shrink-0 text-[#FACC15]" aria-hidden="true" />
                <p className="text-slate-100">
                  <span className="font-semibold text-[#FACC15]">Label DEMO:</span>{' '}
                  Artikel contoh pada beranda ini merupakan pratinjau visual dan belum
                  disimpan di database Firebase.
                </p>
              </div>
              <Link
                to="/login"
                className="whitespace-nowrap font-semibold text-[#38BDF8] hover:text-white transition-colors"
              >
                Masuk Admin untuk Terbitkan Artikel →
              </Link>
            </div>
          </section>
        )}

        {/* Featured Articles (#unggulan) */}
        {settings.showFeaturedSection && featuredLead && (
          <section id="unggulan" className="mx-auto max-w-[1200px] px-4 py-16 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 pb-5">
              <div>
                <p className="text-xs font-semibold tracking-wide text-[#F43F5E]">
                  {hasLiveArticles ? 'Pilihan Redaksi' : 'Pilihan Redaksi · DEMO'}
                </p>
                <h2 className="mt-1 font-display text-3xl font-bold tracking-tight text-[#0B2545]">
                  Artikel Unggulan
                </h2>
              </div>
              <p className="text-sm text-slate-600 max-w-md">
                {hasLiveArticles
                  ? 'Sorotan berita, karya, dan informasi pilihan terbaru dari redaksi sekolah.'
                  : 'Sorotan karya dan kegiatan sekolah untuk memberi gambaran tata letak publikasi Mading Digital.'}
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
              {/* Lead Featured Story */}
              <article
                className={`group flex flex-col ${
                  featuredSecondary.length > 0 ? 'lg:col-span-7' : 'lg:col-span-12'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setActiveArticle(featuredLead)}
                  className="text-left focus-visible:rounded-xl cursor-pointer"
                >
                  <EditorialImage
                    src={featuredLead.imageUrl}
                    alt={featuredLead.imageAlt}
                    aspectClass="aspect-[16/10]"
                    accent={featuredLead.accentColor}
                    fallbackTitle={featuredLead.title}
                  />
                  <div className="mt-5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-semibold text-[#0369A1]">
                      {featuredLead.categoryName}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{featuredLead.publishedLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>{featuredLead.readTimeLabel}</span>
                  </div>
                  <h3 className="mt-2 font-display text-2xl font-bold leading-snug text-[#0B2545] transition-colors group-hover:text-[#1D4ED8] sm:text-3xl">
                    {featuredLead.title}
                  </h3>
                  <p className="mt-3 max-w-2xl text-base leading-relaxed text-slate-600">
                    {featuredLead.summary}
                  </p>
                  <p className="mt-4 text-xs font-medium text-slate-500">
                    Oleh {featuredLead.authorName} ({featuredLead.authorClass})
                  </p>
                </button>
              </article>

              {/* Secondary Featured Stories */}
              {featuredSecondary.length > 0 && (
                <div className="lg:col-span-5 flex flex-col justify-between gap-8 lg:border-l lg:border-slate-200 lg:pl-8">
                  {featuredSecondary.map((article) => (
                    <article key={article.id} className="group flex flex-col">
                      <button
                        type="button"
                        onClick={() => setActiveArticle(article)}
                        className="text-left focus-visible:rounded-xl cursor-pointer"
                      >
                        <EditorialImage
                          src={article.imageUrl}
                          alt={article.imageAlt}
                          aspectClass="aspect-[16/9]"
                          accent={article.accentColor}
                          fallbackTitle={article.title}
                        />
                        <div className="mt-3.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <span className="font-semibold text-[#BE123C]">
                            {article.categoryName}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{article.publishedLabel}</span>
                        </div>
                        <h3 className="mt-1.5 font-display text-xl font-bold leading-snug text-[#0B2545] transition-colors group-hover:text-[#1D4ED8]">
                          {article.title}
                        </h3>
                        <p className="mt-2 text-sm leading-relaxed text-slate-600 line-clamp-2">
                          {article.summary}
                        </p>
                      </button>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}

        {/* Categories (#kategori) */}
        {settings.showCategoriesSection && (
          <section
            id="kategori"
            className="bg-[#F8FAFC] border-y border-slate-200/80 py-16"
          >
            <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="text-xs font-semibold tracking-wide text-[#7C3AED]">
                    {hasLiveCategories ? 'Rubrik Sekolah' : 'Rubrik Sekolah · DEMO'}
                  </p>
                  <h2 className="mt-1 font-display text-3xl font-bold tracking-tight text-[#0B2545]">
                    Kategori Mading
                  </h2>
                </div>
                <p className="text-sm text-slate-600">
                  Pilih kategori untuk menyaring daftar artikel terbaru di bawah.
                </p>
              </div>

              <div className="mt-9 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {displayCategories.map((category) => {
                  const Icon = CATEGORY_ICONS[category.slug] ?? Compass;
                  const isActive = selectedCategory === category.slug;
                  return (
                    <button
                      key={category.id}
                      type="button"
                      onClick={() => handlePickCategory(category.slug)}
                      className={`group flex flex-col items-start rounded-xl bg-white p-6 text-left transition-all cursor-pointer border ${
                        isActive
                          ? 'border-[#0B2545] shadow-md'
                          : 'border-slate-200 hover:border-slate-300 hover:shadow-sm'
                      }`}
                    >
                      <div
                        className={`flex h-11 w-11 items-center justify-center rounded-xl ${category.softBgClass}`}
                        style={{ color: category.accentHex }}
                      >
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <div className="mt-4 flex w-full items-baseline justify-between gap-2">
                        <h3 className="font-display text-lg font-bold text-[#0B2545] group-hover:text-[#1D4ED8] transition-colors">
                          {category.name}
                        </h3>
                        <span className="tabular-nums text-xs font-medium text-slate-500">
                          {hasLiveArticles
                            ? `${category.count} artikel`
                            : `${category.count} demo`}
                        </span>
                      </div>
                      <p className="mt-2 text-sm leading-relaxed text-slate-600">
                        {category.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* Latest Articles (#terbaru) */}
        {settings.showLatestSection && (
          <section id="terbaru" className="mx-auto max-w-[1200px] px-4 py-16 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <p className="text-xs font-semibold tracking-wide text-[#047857]">
                  {hasLiveArticles ? 'Publikasi Terbaru' : 'Arsip Pratinjau · DEMO'}
                </p>
                <h2 className="mt-1 font-display text-3xl font-bold tracking-tight text-[#0B2545]">
                  Artikel Terbaru
                </h2>
              </div>

              {/* Interactive filter buttons */}
              <div
                role="tablist"
                aria-label="Filter kategori artikel"
                className="flex flex-wrap items-center gap-1.5 rounded-lg bg-slate-100 p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={selectedCategory === 'all'}
                  onClick={() => setSelectedCategory('all')}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    selectedCategory === 'all'
                      ? 'bg-white text-[#0B2545] shadow-sm'
                      : 'text-slate-600 hover:text-[#0B2545]'
                  }`}
                >
                  Semua
                </button>
                {displayCategories.map((cat) => (
                  <button
                    key={cat.slug}
                    type="button"
                    role="tab"
                    aria-selected={selectedCategory === cat.slug}
                    onClick={() => setSelectedCategory(cat.slug)}
                    className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      selectedCategory === cat.slug
                        ? 'bg-white text-[#0B2545] shadow-sm'
                        : 'text-slate-600 hover:text-[#0B2545]'
                    }`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>

            {filteredArticles.length === 0 ? (
              <div className="mt-10 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-6 py-12 text-center">
                <p className="text-sm text-slate-600">
                  Belum ada artikel pada kategori ini.
                </p>
                <button
                  type="button"
                  onClick={() => setSelectedCategory('all')}
                  className="mt-4 rounded-lg bg-[#0B2545] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8] cursor-pointer"
                >
                  Tampilkan Semua Artikel
                </button>
              </div>
            ) : (
              <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
                {filteredArticles.map((article) => (
                  <article key={article.id} className="group flex flex-col">
                    <button
                      type="button"
                      onClick={() => setActiveArticle(article)}
                      className="flex h-full flex-col text-left focus-visible:rounded-xl cursor-pointer"
                    >
                      <EditorialImage
                        src={article.imageUrl}
                        alt={article.imageAlt}
                        aspectClass="aspect-[4/3]"
                        accent={article.accentColor}
                        fallbackTitle={article.title}
                      />
                      <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className="font-semibold text-[#1D4ED8]">
                          {article.categoryName}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{article.publishedLabel}</span>
                      </div>
                      <h3 className="mt-1.5 font-display text-lg font-bold leading-snug text-[#0B2545] transition-colors group-hover:text-[#1D4ED8]">
                        {article.title}
                      </h3>
                      <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600">
                        {article.summary}
                      </p>
                      <p className="mt-3 text-xs text-slate-500">
                        {article.authorName} · {article.authorClass} · {article.readTimeLabel}
                      </p>
                    </button>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Closing invitation CTA */}
        {settings.showCtaSection && (
          <section className="mx-auto max-w-[1200px] px-4 pb-20 pt-8 sm:px-6 lg:px-8">
            <div className="rounded-2xl bg-gradient-to-r from-[#0B2545] via-[#133B6B] to-[#1D4ED8] px-6 py-12 text-white sm:px-12 lg:flex lg:items-center lg:justify-between lg:gap-10">
              <div className="max-w-2xl">
                <h2 className="font-display text-2xl font-bold sm:text-3xl">
                  Siap Bergabung sebagai Pembina atau Pengurus Mading?
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-slate-200 sm:text-base">
                  Daftarkan akun Anda untuk mulai terhubung dengan ruang redaksi.
                  Setiap pengajuan pembina dan pengurus akan diverifikasi terlebih
                  dahulu oleh administrator {settings.shortName}.
                </p>
              </div>
              <div className="mt-6 flex flex-wrap gap-3 lg:mt-0 lg:shrink-0">
                {settings.registrationOpen && (
                  <Link
                    to="/register"
                    className="inline-flex items-center rounded-lg bg-[#FACC15] px-5 py-3 text-sm font-bold text-[#0B2545] transition-colors hover:bg-[#fde047] whitespace-nowrap"
                  >
                    Ajukan Akun
                  </Link>
                )}
                <Link
                  to="/login"
                  className="inline-flex items-center rounded-lg border border-white/30 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10 whitespace-nowrap"
                >
                  Masuk
                </Link>
              </div>
            </div>
          </section>
        )}
      </main>

      <PublicFooter />

      {/* Article Reader Modal */}
      {activeArticle && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B2545]/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="article-modal-title"
          onClick={() => setActiveArticle(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="text-xs text-slate-500">
                <span className="font-semibold text-[#1D4ED8]">
                  {activeArticle.categoryName}
                </span>
                <span aria-hidden="true"> · </span>
                <span>{activeArticle.publishedLabel}</span>
              </div>
              <button
                type="button"
                aria-label="Tutup bacaan"
                onClick={() => setActiveArticle(null)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#0B2545] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4">
              <EditorialImage
                src={activeArticle.imageUrl}
                alt={activeArticle.imageAlt}
                aspectClass="aspect-[16/9]"
                accent={activeArticle.accentColor}
                fallbackTitle={activeArticle.title}
              />
            </div>

            <h3
              id="article-modal-title"
              className="mt-6 font-display text-2xl font-bold text-[#0B2545]"
            >
              {activeArticle.title}
            </h3>
            <p className="mt-2 text-xs text-slate-500">
              Oleh {activeArticle.authorName} ({activeArticle.authorClass}) ·{' '}
              {activeArticle.readTimeLabel}
            </p>
            <p className="mt-4 text-base font-medium leading-relaxed text-slate-800">
              {activeArticle.summary}
            </p>

            {activeArticle.body.trim() && (
              <div className="mt-4 space-y-3 text-base leading-relaxed text-slate-700">
                {activeArticle.body
                  .split(/\n+/)
                  .map((paragraph) => paragraph.trim())
                  .filter(Boolean)
                  .map((paragraph, idx) => (
                    <p key={idx}>{paragraph}</p>
                  ))}
              </div>
            )}

            {!activeArticle.isLive && (
              <div className="mt-6 rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs leading-relaxed text-amber-900">
                Ini adalah konten <strong>DEMO</strong> untuk pratinjau visual.
                Admin dapat menerbitkan artikel nyata melalui menu{' '}
                <strong>Pusat Kontrol Admin → Artikel</strong>.
              </div>
            )}

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setActiveArticle(null)}
                className="rounded-lg bg-[#0B2545] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1D4ED8] cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
