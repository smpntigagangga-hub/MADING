import { useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  BookOpenCheck,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import { useAuth } from '@/src/hooks/useAuth';
import { logoutCurrentUser } from '@/src/services/authService';
import { ROLE_LABELS } from '@/src/utils/roleHelpers';
import { BrandMark } from './BrandMark';

interface DashboardShellProps {
  title: string;
  subtitle: string;
  accentHex: string;
  children: ReactNode;
}

export function DashboardShell({
  title,
  subtitle,
  accentHex,
  children,
}: DashboardShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, profile, isTrustedAdmin } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logoutCurrentUser();
    navigate('/login');
  };

  const links = [
    {
      label: 'Beranda Publik',
      to: '/',
      icon: Home,
      show: true,
    },
    {
      label: 'Dashboard Admin',
      to: '/dashboard/admin',
      icon: ShieldCheck,
      show: isTrustedAdmin || (profile?.role === 'ADMIN' && profile.accountStatus === 'ACTIVE'),
    },
    {
      label: 'Dashboard Pembina',
      to: '/dashboard/pembina',
      icon: BookOpenCheck,
      show:
        isTrustedAdmin ||
        (profile?.role === 'PEMBINA' && profile.accountStatus === 'ACTIVE'),
    },
    {
      label: 'Dashboard Pengurus',
      to: '/dashboard/pengurus',
      icon: LayoutDashboard,
      show:
        isTrustedAdmin ||
        (profile?.role === 'PENGURUS' && profile.accountStatus === 'ACTIVE'),
    },
    {
      label: 'Status & Profil Akun',
      to: '/status',
      icon: UserCheck,
      show: true,
    },
  ].filter((item) => item.show);

  const displayRole = isTrustedAdmin
    ? 'Administrator'
    : profile
      ? ROLE_LABELS[profile.role]
      : 'Pengguna';

  const displayName =
    profile?.fullName || user?.displayName || user?.email || 'Pengguna';

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0B2545]">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-[#0B2545]/40 lg:hidden"
          aria-hidden="true"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-[#0B2545] text-white transition-transform duration-200 lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
          <Link to="/" onClick={() => setSidebarOpen(false)}>
            <BrandMark size="sm" variant="light" />
          </Link>
          <button
            type="button"
            aria-label="Tutup panel samping"
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 lg:hidden cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav aria-label="Menu dashboard" className="flex-1 space-y-1 px-3 py-5">
          {links.map((item) => {
            const Icon = item.icon;
            const active = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-white text-[#0B2545]'
                    : 'text-slate-200 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-4">
          <div className="mb-3 px-1">
            <p className="truncate text-sm font-semibold text-white">{displayName}</p>
            <p className="truncate text-xs text-slate-300">{displayRole}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/20 px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-white/10 cursor-pointer"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Keluar
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="lg:pl-64">
        <header
          className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b bg-white px-4 sm:px-6 lg:px-8"
          style={{ borderBottomColor: `${accentHex}33` }}
        >
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              aria-label="Buka menu navigasi"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 text-[#0B2545] hover:bg-slate-100 lg:hidden cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="truncate text-sm font-semibold text-[#0B2545]">
              {title}
            </span>
          </div>
          <div className="flex items-center gap-4 shrink-0 text-xs text-slate-500">
            <span className="hidden sm:inline truncate max-w-[200px]">
              {user?.email}
            </span>
            <Link
              to="/"
              className="whitespace-nowrap font-medium text-[#1D4ED8] hover:underline"
            >
              Lihat Beranda
            </Link>
          </div>
        </header>

        <main className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6 lg:px-8">
          <div className="mb-8">
            <h1 className="font-display text-2xl font-bold tracking-tight text-[#0B2545] sm:text-3xl">
              {title}
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">{subtitle}</p>
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}
