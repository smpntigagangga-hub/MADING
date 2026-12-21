import type { AccountStatus, ProposedRole, UserProfile, UserRole } from '@/src/types/auth';

export const TRUSTED_OWNER_EMAIL = 'mursyidin66@admin.smp.belajar.id';

export const ROLE_LABELS: Record<UserRole, string> = {
  ADMIN: 'Administrator',
  PEMBINA: 'Pembina Mading',
  PENGURUS: 'Pengurus Mading',
  PEMBACA: 'Pembaca',
};

export const PROPOSED_ROLE_LABELS: Record<ProposedRole, string> = {
  PEMBINA: 'Pembina (Guru / Staff)',
  PENGURUS: 'Pengurus (Siswa Redaksi)',
  PEMBACA: 'Pembaca Terdaftar',
};

export const STATUS_LABELS: Record<AccountStatus, string> = {
  PENDING: 'Menunggu Persetujuan',
  ACTIVE: 'Aktif',
  REJECTED: 'Ditolak',
  DISABLED: 'Dinonaktifkan',
};

export const ROLE_DASHBOARD_PATH: Record<Exclude<UserRole, 'PEMBACA'>, string> = {
  ADMIN: '/dashboard/admin',
  PEMBINA: '/dashboard/pembina',
  PENGURUS: '/dashboard/pengurus',
};

export function resolvePostLoginDestination(
  profile: UserProfile | null,
  isTrustedAdmin: boolean
): string {
  if (isTrustedAdmin && !profile) {
    return '/dashboard/admin';
  }
  if (!profile) {
    return '/status';
  }
  if (profile.accountStatus === 'DISABLED' || profile.accountStatus === 'REJECTED') {
    return '/status';
  }
  if (profile.accountStatus === 'PENDING') {
    return isTrustedAdmin ? '/dashboard/admin' : '/status';
  }
  // Status ACTIVE
  if (profile.role === 'ADMIN' || isTrustedAdmin) {
    return '/dashboard/admin';
  }
  if (profile.role === 'PEMBINA') {
    return '/dashboard/pembina';
  }
  if (profile.role === 'PENGURUS') {
    return '/dashboard/pengurus';
  }
  return '/status';
}

export function canAccessRoleDashboard(
  profile: UserProfile | null,
  isTrustedAdmin: boolean,
  allowedRoles: UserRole[]
): boolean {
  if (isTrustedAdmin && allowedRoles.includes('ADMIN')) {
    return true;
  }
  if (!profile) return false;
  if (profile.accountStatus !== 'ACTIVE') return false;
  if (allowedRoles.includes('ADMIN') && profile.role === 'ADMIN' && isTrustedAdmin) {
    return true;
  }
  return allowedRoles.includes(profile.role);
}
