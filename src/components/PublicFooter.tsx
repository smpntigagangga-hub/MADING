import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAppSettings } from '@/src/hooks/useAppSettings';
import { BrandMark } from './BrandMark';

export function PublicFooter() {
  const { settings } = useAppSettings();
  const location = useLocation();
  const navigate = useNavigate();

  const jumpTo = (sectionId: string) => {
    if (location.pathname === '/') {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    navigate('/');
    setTimeout(() => {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

  return (
    <footer className="bg-gradient-to-br from-[#0B2545] via-[#133B6B] to-[#312E81] text-slate-100">
      <div className="flex h-1.5 w-full" aria-hidden="true">
        <span className="flex-1 bg-[#F43F5E]" />
        <span className="flex-1 bg-[#F97316]" />
        <span className="flex-1 bg-[#FACC15]" />
        <span className="flex-1 bg-[#10B981]" />
        <span className="flex-1 bg-[#0EA5E9]" />
        <span className="flex-1 bg-[#1D4ED8]" />
        <span className="flex-1 bg-[#7C3AED]" />
      </div>
      <div className="mx-auto max-w-[1200px] px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <BrandMark variant="light" />
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-300">
              {settings.footerDescription}
            </p>
            <p className="mt-3 text-xs text-slate-400">{settings.locationLabel}</p>
          </div>

          <div className="md:col-span-3">
            <h3 className="font-display text-sm font-semibold text-white">
              Jelajahi
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-300">
              <li>
                <button
                  type="button"
                  onClick={() => jumpTo('unggulan')}
                  className="hover:text-[#FACC15] transition-colors cursor-pointer"
                >
                  Artikel Unggulan
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => jumpTo('kategori')}
                  className="hover:text-[#FACC15] transition-colors cursor-pointer"
                >
                  Kategori Rubrik
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => jumpTo('terbaru')}
                  className="hover:text-[#FACC15] transition-colors cursor-pointer"
                >
                  Artikel Terbaru
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4">
            <h3 className="font-display text-sm font-semibold text-white">
              Akses Redaksi &amp; Pengelola
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-300">
              <li>
                <Link to="/login" className="hover:text-[#FACC15] transition-colors">
                  Masuk Akun Pengelola
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-[#FACC15] transition-colors">
                  Ajukan Pendaftaran Pembina / Pengurus
                </Link>
              </li>
              <li>
                <Link to="/status" className="hover:text-[#FACC15] transition-colors">
                  Cek Status Persetujuan Akun
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between">
          <p>{settings.copyrightText}</p>
          <p>{settings.appName}</p>
        </div>
      </div>
    </footer>
  );
}
