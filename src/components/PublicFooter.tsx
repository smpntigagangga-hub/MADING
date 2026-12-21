import { Link } from 'react-router-dom';
import { useAppSettings } from '@/src/hooks/useAppSettings';
import { BrandMark } from './BrandMark';

export function PublicFooter() {
  const { settings } = useAppSettings();

  return (
    <footer className="bg-[#0B2545] text-slate-200">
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
                <a href="/#unggulan" className="hover:text-[#FACC15] transition-colors">
                  Artikel Unggulan
                </a>
              </li>
              <li>
                <a href="/#kategori" className="hover:text-[#FACC15] transition-colors">
                  Kategori Rubrik
                </a>
              </li>
              <li>
                <a href="/#terbaru" className="hover:text-[#FACC15] transition-colors">
                  Artikel Terbaru
                </a>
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
