import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '@/src/hooks/useAuth';
import type { UserRole } from '@/src/types/auth';
import { canAccessRoleDashboard } from '@/src/utils/roleHelpers';

interface ProtectedRouteProps {
  children: ReactNode;
  allowedRoles?: UserRole[];
  requireActive?: boolean;
}

export function ProtectedRoute({
  children,
  allowedRoles,
  requireActive = true,
}: ProtectedRouteProps) {
  const { user, profile, isTrustedAdmin, authReady, profileLoading } = useAuth();
  const location = useLocation();

  if (!authReady || profileLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F8FAFC] px-4">
        <Loader2 className="h-7 w-7 animate-spin text-[#1D4ED8]" aria-hidden="true" />
        <p className="mt-3 text-sm font-medium text-slate-600">
          Memverifikasi sesi dan hak akses…
        </p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  // Halaman status akun mengizinkan semua pengguna yang sudah login (PENDING/REJECTED/DISABLED/ACTIVE)
  if (!requireActive) {
    return <>{children}</>;
  }

  // Jika rute membutuhkan role spesifik
  if (allowedRoles && allowedRoles.length > 0) {
    const allowed = canAccessRoleDashboard(profile, isTrustedAdmin, allowedRoles);
    if (!allowed) {
      return <Navigate to="/status" replace />;
    }
  } else if (!isTrustedAdmin && (!profile || profile.accountStatus !== 'ACTIVE')) {
    return <Navigate to="/status" replace />;
  }

  return <>{children}</>;
}
