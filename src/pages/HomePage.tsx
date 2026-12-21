import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Compass,
  FlaskConical,
  Megaphone,
  MessageSquareHeart,
  Newspaper,
  Palette,
  PenLine,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import { EditorialImage } from '@/src/components/EditorialImage';
import { PublicFooter } from '@/src/components/PublicFooter';
import { PublicHeader } from '@/src/components/PublicHeader';
import { useAppSettings } from '@/src/hooks/useAppSettings';
import type { PaletteToken } from '@/src/types/content';
import { PALETTE_OPTIONS } from '@/src/types/settings';
import { DEFAULT_HERO_IMAGE } from '@/src/utils/defaultAssets';

const CATEGORY_ICONS: Record<string, typeof Newspaper> = {
  'berita-sekolah': Newspaper,
  'sains-inovasi': FlaskConical,
  'seni-budaya': Palette,
  'pojok-literasi': BookOpen,
  prestasi: Trophy,
  'opini-inspirasi': MessageSquareHeart,
};

const ACCENT_HEX: Record<PaletteToken, string> = {
  electric: '#1D4ED8',
  sky: '#0EA5E9',
  purple: '#7C3AED',
  coral: '#F43F5E',
  orange: '#F97316',
  yellow: '#EAB308',
  mint: '#10B981',
  navy: '#0B2545',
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
}

function estimateReadTime(text: string): string {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(1, Math.round(words / 180));
  return `${minutes} mnt baca`;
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
    return liveCategories.map((cat) => {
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
        count: publishedArticles.filter((a) => a.categorySlug === cat.slug).length,
      };
    });
  }, [liveCategories, publishedArticles]);

  const categoryLookup = useMemo(() => {
    const map = new Map<string, { name: string; colorToken: PaletteToken }>();
    displayCategories.forEach((c) => {
      map.set(c.slug, { name: c.name, colorToken: c.colorToken });
    });
    return map;
  }, [displayCategories]);

  const displayArticles = useMemo<DisplayArticle[]>(() => {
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
        imageUrl: art.coverImageUrl || null,
        imageAlt: art.title,
        accentColor: cat?.colorToken ?? 'electric',
        featured: art.featured,
      };
    });
  }, [publishedArticles, categoryLookup, settings.shortName]);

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

  const scrollToSection = (sectionId: string) => {
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handlePickCategory = (slug: string) => {
    setSelectedCategory(slug);
    scrollToSection('terbaru');
  };

  return (
    <div id="beranda" className="min-h-screen flex flex-col bg-white text-[#0B2545]">
      <PublicHeader />

      <main className="flex-1">
        {/* School Announcement Banner */}
        {settings.announcementEnabled && settings.announcementText.trim() && (
          <div className="bg-gradient-to-r from-[#FACC15] via-[#FDE047] to-[#F59E0B] text-[#0B2545]">
            <div className="mx-auto flex max-w-[1200px] items-center justify-center gap-2 px-4 py-2.5 text-center text-xs font-bold sm:text-sm sm:px-6 lg:px-8">
              <Megaphone className="h-4 w-4 shrink-0 text-[#0B2545]" aria-hidden="true" />
              <span>{settings.announcementText}</span>
            </div>
          </div>
        )}

        {/* Vibrant Colorful Hero Section */}
        <section className="relative overflow-hidden bg-gradient-to-br from-[#DBEAFE] via-[#FEF9C3]/75 to-[#FCE7F3]/75">
          {/* Playful soft color orbs */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 -left-16 h-64 w-64 rounded-full bg-[#38BDF8]/30 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-10 right-10 h-72 w-72 rounded-full bg-[#A855F7]/20 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-[#10B981]/25 blur-3xl"
          />

          <div className="relative mx-auto grid max-w-[1200px] grid-cols-1 items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:py-20">
            <div className="flex flex-col justify-center lg:col-span-6">
              <div className="flex items-center gap-2 text-sm font-bold text-[#1D4ED8]">
                <span className="inline-block h-2.5 w-6 rounded-full bg-gradient-to-r from-[#F43F5E] via-[#F97316] to-[#FACC15]" />
                <span>
                  {settings.shortName} · {settings.locationLabel}
                </span>
              </div>

              <h1 className="mt-4 font-display text-4xl font-extrabold leading-[1.06] tracking-tight sm:text-5xl lg:text-[54px] bg-gradient-to-r from-[#0B2545] via-[#1D4ED8] to-[#7C3AED] bg-clip-text text-transparent">
                {settings.heroTitle}
              </h1>

              <p className="mt-4 font-display text-lg font-semibold text-[#BE123C] sm:text-xl">
                {settings.tagline}
              </p>

              <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-700">
                {settings.heroDescription}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                {(settings.showFeaturedSection || settings.showLatestSection) && (
                  <button
                    type="button"
                    onClick={() =>
                      scrollToSection(
                        settings.showFeaturedSection && hasLiveArticles
                          ? 'unggulan'
                          : 'terbaru'
                      )
                    }
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#1D4ED8] to-[#7C3AED] px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-[#1D4ED8]/25 transition-all hover:-translate-y-0.5 hover:shadow-xl whitespace-nowrap cursor-pointer"
                  >
                    <Sparkles className="h-4 w-4 text-[#FACC15]" aria-hidden="true" />
                    Jelajahi Karya
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
                {settings.registrationOpen && (
                  <Link
                    to="/register"
                    className="inline-flex items-center gap-2 rounded-xl bg-white/95 px-5 py-3.5 text-sm font-bold text-[#0B2545] shadow-md ring-1 ring-[#0B2545]/10 transition-all hover:-translate-y-0.5 hover:bg-[#FACC15] hover:ring-[#FACC15] whitespace-nowrap"
                  >
                    Gabung Redaksi
                  </Link>
                )}
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative overflow-hidden rounded-3xl bg-white p-2 shadow-2xl shadow-[#1D4ED8]/15 ring-1 ring-white/80">
                <div className="overflow-hidden rounded-2xl">
                  <EditorialImage
                    src={settings.heroImageUrl || DEFAULT_HERO_IMAGE}
                    alt={`Suasana kreatif ${settings.shortName}`}
                    aspectClass="aspect-[16/10]"
                    className="rounded-none"
                    accent="electric"
                    fallbackTitle={settings.appName}
                  />
                  <div className="flex h-2 w-full" aria-hidden="true">
                    <span className="flex-1 bg-[#1D4ED8]" />
                    <span className="flex-1 bg-[#0EA5E9]" />
                    <span className="flex-1 bg-[#10B981]" />
                    <span className="flex-1 bg-[#FACC15]" />
                    <span className="flex-1 bg-[#F97316]" />
                    <span className="flex-1 bg-[#F43F5E]" />
                    <span className="flex-1 bg-[#7C3AED]" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Crisp rainbow bottom wave divider */}
          <div className="flex h-1.5 w-full" aria-hidden="true">
            <span className="flex-1 bg-[#F43F5E]" />
            <span className="flex-1 bg-[#F97316]" />
            <span className="flex-1 bg-[#FACC15]" />
            <span className="flex-1 bg-[#10B981]" />
            <span className="flex-1 bg-[#0EA5E9]" />
            <span className="flex-1 bg-[#1D4ED8]" />
            <span className="flex-1 bg-[#7C3AED]" />
          </div>
        </section>

        {/* Featured Articles (#unggulan) — only rendered when real published articles exist */}
        {settings.showFeaturedSection && hasLiveArticles && featuredLead && (
          <section
            id="unggulan"
            className="mx-auto max-w-[1200px] px-4 py-16 sm:px-6 lg:px-8"
          >
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between pb-6">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#F43F5E]">
                  Pilihan Redaksi
                </p>
                <h2 className="mt-1 font-display text-3xl font-extrabold tracking-tight text-[#0B2545]">
                  Artikel Unggulan
                </h2>
              </div>
              <p className="max-w-md text-sm text-slate-600">
                Sorotan berita, karya sastra, sains, dan prestasi paling menarik dari redaksi sekolah.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
              {/* Lead Featured Story */}
              <article
                className={`group flex flex-col overflow-hidden rounded-3xl bg-white shadow-lg shadow-slate-200/70 ring-1 ring-slate-200/70 transition-all hover:-translate-y-1 hover:shadow-xl ${
                  featuredSecondary.length > 0 ? 'lg:col-span-7' : 'lg:col-span-12'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setActiveArticle(featuredLead)}
                  className="flex h-full flex-col text-left cursor-pointer"
                >
                  <div
                    className="h-1.5 w-full"
                    style={{ backgroundColor: ACCENT_HEX[featuredLead.accentColor] }}
                  />
                  <EditorialImage
                    src={featuredLead.imageUrl}
                    alt={featuredLead.imageAlt}
                    aspectClass="aspect-[16/9]"
                    className="rounded-none"
                    accent={featuredLead.accentColor}
                    fallbackTitle={featuredLead.title}
                  />
                  <div className="flex flex-1 flex-col p-6 sm:p-7">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span
                        className="font-bold"
                        style={{ color: ACCENT_HEX[featuredLead.accentColor] }}
                      >
                        {featuredLead.categoryName}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{featuredLead.publishedLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span>{featuredLead.readTimeLabel}</span>
                    </div>
                    <h3 className="mt-2.5 font-display text-2xl font-extrabold leading-snug text-[#0B2545] transition-colors group-hover:text-[#1D4ED8] sm:text-3xl">
                      {featuredLead.title}
                    </h3>
                    <p className="mt-3 flex-1 text-base leading-relaxed text-slate-600">
                      {featuredLead.summary}
                    </p>
                    <p className="mt-5 text-xs font-semibold text-slate-500">
                      Oleh {featuredLead.authorName} ({featuredLead.authorClass})
                    </p>
                  </div>
                </button>
              </article>

              {/* Secondary Featured Stories */}
              {featuredSecondary.length > 0 && (
                <div className="flex flex-col gap-6 lg:col-span-5">
                  {featuredSecondary.map((article) => (
                    <article
                      key={article.id}
                      className="group flex flex-1 flex-col overflow-hidden rounded-2xl bg-white shadow-md shadow-slate-200/60 ring-1 ring-slate-200/70 transition-all hover:-translate-y-1 hover:shadow-lg"
                    >
                      <button
                        type="button"
                        onClick={() => setActiveArticle(article)}
                        className="flex h-full flex-col text-left cursor-pointer"
                      >
                        <div
                          className="h-1.5 w-full"
                          style={{ backgroundColor: ACCENT_HEX[article.accentColor] }}
                        />
                        <EditorialImage
                          src={article.imageUrl}
                          alt={article.imageAlt}
                          aspectClass="aspect-[16/9]"
                          className="rounded-none"
                          accent={article.accentColor}
                          fallbackTitle={article.title}
                        />
                        <div className="p-5">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                            <span
                              className="font-bold"
                              style={{ color: ACCENT_HEX[article.accentColor] }}
                            >
                              {article.categoryName}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{article.publishedLabel}</span>
                          </div>
                          <h3 className="mt-1.5 font-display text-lg font-extrabold leading-snug text-[#0B2545] transition-colors group-hover:text-[#7C3AED]">
                            {article.title}
                          </h3>
                          <p className="mt-1.5 text-sm leading-relaxed text-slate-600 line-clamp-2">
                            {article.summary}
                          </p>
                        </div>
                      </button>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}

        {/* Vibrant Categories (#kategori) — only rendered when live categories exist */}
        {settings.showCategoriesSection && hasLiveCategories && (
          <section
            id="kategori"
            className="bg-gradient-to-br from-[#ECFEFF] via-[#F5F3FF] to-[#ECFDF5] py-16"
          >
            <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="text-xs font-extrabold uppercase tracking-wider text-[#7C3AED]">
                    Rubrik Sekolah
                  </p>
                  <h2 className="mt-1 font-display text-3xl font-extrabold tracking-tight text-[#0B2545]">
                    Kategori Mading
                  </h2>
                </div>
                <p className="text-sm text-slate-600">
                  Pilih rubrik favoritmu untuk langsung menemukan bacaan seru!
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
                      className={`group flex flex-col items-start overflow-hidden rounded-2xl bg-white text-left transition-all hover:-translate-y-1 cursor-pointer ${
                        isActive
                          ? 'ring-2 ring-[#1D4ED8] shadow-xl'
                          : 'ring-1 ring-slate-200/80 shadow-md shadow-slate-200/50 hover:shadow-xl'
                      }`}
                    >
                      <div
                        className="h-1.5 w-full"
                        style={{ backgroundColor: category.accentHex }}
                      />
                      <div className="w-full p-6">
                        <div
                          className="flex h-12 w-12 items-center justify-center rounded-2xl text-white shadow-md transition-transform group-hover:scale-105"
                          style={{ backgroundColor: category.accentHex }}
                        >
                          <Icon className="h-5 w-5" aria-hidden="true" />
                        </div>
                        <div className="mt-4 flex w-full items-baseline justify-between gap-2">
                          <h3 className="font-display text-lg font-extrabold text-[#0B2545] transition-colors group-hover:text-[#1D4ED8]">
                            {category.name}
                          </h3>
                          <span
                            className="tabular-nums text-xs font-bold"
                            style={{ color: category.accentHex }}
                          >
                            {category.count} artikel
                          </span>
                        </div>
                        <p className="mt-2 text-sm leading-relaxed text-slate-600">
                          {category.description}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* Latest Articles (#terbaru) */}
        {settings.showLatestSection && (
          <section
            id="terbaru"
            className="bg-gradient-to-b from-white via-[#FFFBEB]/40 to-[#F0F9FF]/60 py-16"
          >
            <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
              <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
                <div>
                  <p className="text-xs font-extrabold uppercase tracking-wider text-[#059669]">
                    Bacaan Terkini
                  </p>
                  <h2 className="mt-1 font-display text-3xl font-extrabold tracking-tight text-[#0B2545]">
                    Artikel Terbaru
                  </h2>
                </div>

                {/* Filter buttons only when categories exist */}
                {hasLiveCategories && hasLiveArticles && (
                  <div
                    role="tablist"
                    aria-label="Filter kategori artikel"
                    className="flex flex-wrap items-center gap-1.5 rounded-2xl bg-white p-1.5 shadow-sm ring-1 ring-slate-200/80"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={selectedCategory === 'all'}
                      onClick={() => setSelectedCategory('all')}
                      className={`rounded-xl px-3.5 py-2 text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                        selectedCategory === 'all'
                          ? 'bg-gradient-to-r from-[#1D4ED8] to-[#7C3AED] text-white shadow-sm'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-[#0B2545]'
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
                        className={`rounded-xl px-3.5 py-2 text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                          selectedCategory === cat.slug
                            ? 'bg-gradient-to-r from-[#1D4ED8] to-[#7C3AED] text-white shadow-sm'
                            : 'text-slate-600 hover:bg-slate-100 hover:text-[#0B2545]'
                        }`}
                      >
                        {cat.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {!hasLiveArticles ? (
                <div className="mt-10 overflow-hidden rounded-3xl bg-white p-10 text-center shadow-lg shadow-slate-200/60 ring-1 ring-slate-200/80 sm:p-14">
                  <div className="mx-auto flex items-center justify-center gap-3">
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#1D4ED8] text-white shadow-md -rotate-6">
                      <BookOpen className="h-6 w-6" aria-hidden="true" />
                    </span>
                    <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FACC15] text-[#0B2545] shadow-md">
                      <Sparkles className="h-7 w-7" aria-hidden="true" />
                    </span>
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F43F5E] text-white shadow-md rotate-6">
                      <PenLine className="h-6 w-6" aria-hidden="true" />
                    </span>
                  </div>
                  <h3 className="mt-6 font-display text-2xl font-extrabold text-[#0B2545]">
                    Ruang Karya Baru Siap Diisi!
                  </h3>
                  <p className="mx-auto mt-2.5 max-w-lg text-sm leading-relaxed text-slate-600 sm:text-base">
                    Belum ada artikel yang diterbitkan saat ini. Karya tulis, liputan kegiatan,
                    dan inspirasi terbaru dari siswa serta guru {settings.shortName} akan segera
                    hadir di sini.
                  </p>
                  <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                    <Link
                      to="/login"
                      className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#F97316] to-[#F43F5E] px-5 py-3 text-sm font-bold text-white shadow-md transition-transform hover:-translate-y-0.5"
                    >
                      <PenLine className="h-4 w-4" aria-hidden="true" />
                      Tulis Artikel Pertama
                    </Link>
                  </div>
                </div>
              ) : filteredArticles.length === 0 ? (
                <div className="mt-10 rounded-2xl bg-white px-6 py-12 text-center shadow-sm ring-1 ring-slate-200">
                  <p className="text-sm font-medium text-slate-600">
                    Belum ada artikel pada kategori ini.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSelectedCategory('all')}
                    className="mt-4 rounded-xl bg-gradient-to-r from-[#1D4ED8] to-[#7C3AED] px-5 py-2.5 text-xs font-bold text-white shadow-sm cursor-pointer"
                  >
                    Tampilkan Semua Artikel
                  </button>
                </div>
              ) : (
                <div className="mt-10 grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3">
                  {filteredArticles.map((article) => (
                    <article
                      key={article.id}
                      className="group flex flex-col overflow-hidden rounded-2xl bg-white shadow-md shadow-slate-200/60 ring-1 ring-slate-200/70 transition-all hover:-translate-y-1 hover:shadow-xl"
                    >
                      <button
                        type="button"
                        onClick={() => setActiveArticle(article)}
                        className="flex h-full flex-col text-left cursor-pointer"
                      >
                        <div
                          className="h-1.5 w-full"
                          style={{ backgroundColor: ACCENT_HEX[article.accentColor] }}
                        />
                        <EditorialImage
                          src={article.imageUrl}
                          alt={article.imageAlt}
                          aspectClass="aspect-[4/3]"
                          className="rounded-none"
                          accent={article.accentColor}
                          fallbackTitle={article.title}
                        />
                        <div className="flex flex-1 flex-col p-5">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                            <span
                              className="font-bold"
                              style={{ color: ACCENT_HEX[article.accentColor] }}
                            >
                              {article.categoryName}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{article.publishedLabel}</span>
                          </div>
                          <h3 className="mt-2 font-display text-lg font-extrabold leading-snug text-[#0B2545] transition-colors group-hover:text-[#1D4ED8]">
                            {article.title}
                          </h3>
                          <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600">
                            {article.summary}
                          </p>
                          <p className="mt-4 pt-3 border-t border-slate-100 text-xs font-medium text-slate-500">
                            {article.authorName} · {article.authorClass} · {article.readTimeLabel}
                          </p>
                        </div>
                      </button>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}

        {/* Vibrant Fullcolor Invitation CTA */}
        {settings.showCtaSection && (
          <section className="mx-auto max-w-[1200px] px-4 py-16 sm:px-6 lg:px-8">
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#1D4ED8] via-[#7C3AED] to-[#EC4899] px-7 py-12 text-white shadow-xl shadow-[#7C3AED]/20 sm:px-12 lg:flex lg:items-center lg:justify-between lg:gap-10">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-12 -right-12 h-48 w-48 rounded-full bg-[#FACC15]/25 blur-2xl"
              />
              <div className="relative max-w-2xl">
                <h2 className="font-display text-2xl font-extrabold sm:text-3xl">
                  Punya Cerita, Karya, atau Ide Menarik?
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-white/90 sm:text-base">
                  Bergabunglah bersama tim pembina dan pengurus mading {settings.shortName} untuk
                  membagikan berita, puisi, ilustrasi, serta inspirasi positif kepada seluruh warga
                  sekolah.
                </p>
              </div>
              <div className="relative mt-6 flex flex-wrap gap-3 lg:mt-0 lg:shrink-0">
                {settings.registrationOpen && (
                  <Link
                    to="/register"
                    className="inline-flex items-center rounded-xl bg-[#FACC15] px-6 py-3.5 text-sm font-extrabold text-[#0B2545] shadow-lg transition-transform hover:-translate-y-0.5 hover:bg-[#fde047] whitespace-nowrap"
                  >
                    Daftar Sekarang
                  </Link>
                )}
                <Link
                  to="/login"
                  className="inline-flex items-center rounded-xl bg-white/15 px-5 py-3.5 text-sm font-bold text-white ring-1 ring-white/40 backdrop-blur-xs transition-colors hover:bg-white/25 whitespace-nowrap"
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
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="h-2 w-full"
              style={{ backgroundColor: ACCENT_HEX[activeArticle.accentColor] }}
            />
            <div className="p-6 sm:p-8">
              <div className="flex items-start justify-between gap-4">
                <div className="text-xs text-slate-500">
                  <span
                    className="font-bold"
                    style={{ color: ACCENT_HEX[activeArticle.accentColor] }}
                  >
                    {activeArticle.categoryName}
                  </span>
                  <span aria-hidden="true"> · </span>
                  <span>{activeArticle.publishedLabel}</span>
                </div>
                <button
                  type="button"
                  aria-label="Tutup bacaan"
                  onClick={() => setActiveArticle(null)}
                  className="rounded-xl p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#0B2545] cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {activeArticle.imageUrl && (
                <div className="mt-4">
                  <EditorialImage
                    src={activeArticle.imageUrl}
                    alt={activeArticle.imageAlt}
                    aspectClass="aspect-[16/9]"
                    accent={activeArticle.accentColor}
                    fallbackTitle={activeArticle.title}
                  />
                </div>
              )}

              <h3
                id="article-modal-title"
                className="mt-6 font-display text-2xl font-extrabold text-[#0B2545] sm:text-3xl"
              >
                {activeArticle.title}
              </h3>
              <p className="mt-2 text-xs font-medium text-slate-500">
                Oleh {activeArticle.authorName} ({activeArticle.authorClass}) ·{' '}
                {activeArticle.readTimeLabel}
              </p>
              <p className="mt-5 text-base font-medium leading-relaxed text-slate-800">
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

              <div className="mt-8 flex justify-end">
                <button
                  type="button"
                  onClick={() => setActiveArticle(null)}
                  className="rounded-xl bg-gradient-to-r from-[#1D4ED8] to-[#7C3AED] px-6 py-2.5 text-sm font-bold text-white shadow-md cursor-pointer"
                >
                  Tutup Bacaan
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
