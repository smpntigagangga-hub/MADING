import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useAuth } from '@/src/hooks/useAuth';
import { resolvePostLoginDestination } from '@/src/utils/roleHelpers';
import { BrandMark } from './BrandMark';

export function PublicHeader() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, profile, isTrustedAdmin, authReady } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const isHome = location.pathname === '/';

  const targetHref = user
    ? resolvePostLoginDestination(profile, isTrustedAdmin)
    : '/login';
  const actionLabel = user
    ? profile?.accountStatus === 'ACTIVE' || isTrustedAdmin
      ? 'Dashboard'
      : 'Status Akun'
    : 'Masuk';

  const handleSectionJump = (sectionId: string) => {
    setMobileOpen(false);
    if (isHome) {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    navigate('/');
    setTimeout(() => {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

  const navItems: { label: string; sectionId?: string; href?: string }[] = [
    { label: 'Beranda', sectionId: 'beranda' },
    { label: 'Unggulan', sectionId: 'unggulan' },
    { label: 'Kategori', sectionId: 'kategori' },
    { label: 'Terbaru', sectionId: 'terbaru' },
    { label: 'Daftar', href: '/register' },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200/80 shadow-xs">
      {/* Accent top ribbon representing school palette */}
      <div className="h-1 w-full flex" aria-hidden="true">
        <span className="flex-1 bg-[#1D4ED8]" />
        <span className="flex-1 bg-[#0EA5E9]" />
        <span className="flex-1 bg-[#7C3AED]" />
        <span className="flex-1 bg-[#F43F5E]" />
        <span className="flex-1 bg-[#F97316]" />
        <span className="flex-1 bg-[#FACC15]" />
        <span className="flex-1 bg-[#10B981]" />
      </div>

      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line brand mark */}
        <Link to="/" className="whitespace-nowrap shrink-0 focus-visible:rounded-lg">
          <BrandMark size="sm" />
        </Link>

        {/* Zone 2: 5 concise single-line nav links */}
        <nav
          aria-label="Navigasi utama"
          className="hidden md:flex items-center gap-7 text-sm font-semibold text-slate-600"
        >
          {navItems.map((item) =>
            item.href ? (
              <Link
                key={item.label}
                to={item.href}
                className="whitespace-nowrap shrink-0 transition-colors hover:text-[#7C3AED] hover:underline underline-offset-8 decoration-2 decoration-[#FACC15]"
              >
                {item.label}
              </Link>
            ) : (
              <button
                key={item.label}
                type="button"
                onClick={() => handleSectionJump(item.sectionId!)}
                className="whitespace-nowrap shrink-0 transition-colors hover:text-[#1D4ED8] hover:underline underline-offset-8 decoration-2 decoration-[#F43F5E] cursor-pointer"
              >
                {item.label}
              </button>
            )
          )}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="hidden md:flex items-center shrink-0">
          <Link
            to={authReady ? targetHref : '/login'}
            className="whitespace-nowrap shrink-0 rounded-xl bg-gradient-to-r from-[#1D4ED8] to-[#7C3AED] px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-[#1D4ED8]/20 transition-all hover:-translate-y-0.5 hover:shadow-lg"
          >
            {actionLabel}
          </Link>
        </div>

        {/* Mobile drawer trigger */}
        <button
          type="button"
          aria-label={mobileOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#0B2545] hover:bg-slate-100 md:hidden cursor-pointer"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile navigation menu */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 pb-5 pt-3 md:hidden">
          <nav aria-label="Navigasi seluler" className="flex flex-col gap-1">
            {navItems.map((item) =>
              item.href ? (
                <Link
                  key={item.label}
                  to={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-[#1D4ED8]"
                >
                  {item.label}
                </Link>
              ) : (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => handleSectionJump(item.sectionId!)}
                  className="rounded-lg px-3 py-2.5 text-left text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-[#1D4ED8] cursor-pointer"
                >
                  {item.label}
                </button>
              )
            )}
            <Link
              to={targetHref}
              onClick={() => setMobileOpen(false)}
              className="mt-2 inline-flex justify-center rounded-lg bg-[#0B2545] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1D4ED8]"
            >
              {actionLabel}
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
