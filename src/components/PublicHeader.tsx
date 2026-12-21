import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useAuth } from '@/src/hooks/useAuth';
import { resolvePostLoginDestination } from '@/src/utils/roleHelpers';
import { BrandMark } from './BrandMark';

export function PublicHeader() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, profile, isTrustedAdmin, authReady } = useAuth();
  const location = useLocation();
  const isHome = location.pathname === '/';

  const targetHref = user
    ? resolvePostLoginDestination(profile, isTrustedAdmin)
    : '/login';
  const actionLabel = user
    ? profile?.accountStatus === 'ACTIVE' || isTrustedAdmin
      ? 'Dashboard'
      : 'Status Akun'
    : 'Masuk';

  const navItems = [
    { label: 'Beranda', href: isHome ? '#beranda' : '/' },
    { label: 'Unggulan', href: isHome ? '#unggulan' : '/#unggulan' },
    { label: 'Kategori', href: isHome ? '#kategori' : '/#kategori' },
    { label: 'Terbaru', href: isHome ? '#terbaru' : '/#terbaru' },
    { label: 'Daftar', href: '/register', isRoute: true },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200/80">
      {/* Accent top ribbon representing school palette */}
      <div className="h-[3px] w-full flex" aria-hidden="true">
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
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
        >
          {navItems.map((item) =>
            item.isRoute ? (
              <Link
                key={item.label}
                to={item.href}
                className="whitespace-nowrap shrink-0 transition-colors hover:text-[#1D4ED8] hover:underline underline-offset-8 decoration-2 decoration-[#FACC15]"
              >
                {item.label}
              </Link>
            ) : (
              <a
                key={item.label}
                href={item.href}
                className="whitespace-nowrap shrink-0 transition-colors hover:text-[#1D4ED8] hover:underline underline-offset-8 decoration-2 decoration-[#FACC15]"
              >
                {item.label}
              </a>
            )
          )}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="hidden md:flex items-center shrink-0">
          <Link
            to={authReady ? targetHref : '/login'}
            className="whitespace-nowrap shrink-0 rounded-lg bg-[#0B2545] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#1D4ED8]"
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
              item.isRoute ? (
                <Link
                  key={item.label}
                  to={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-[#1D4ED8]"
                >
                  {item.label}
                </Link>
              ) : (
                <a
                  key={item.label}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-[#1D4ED8]"
                >
                  {item.label}
                </a>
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
