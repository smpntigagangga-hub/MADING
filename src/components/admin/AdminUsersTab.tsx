import { useMemo, useState, type FormEvent } from 'react';
import {
  Check,
  Loader2,
  Search,
  Settings2,
  X,
} from 'lucide-react';
import { StatusIndicator } from '@/src/components/StatusIndicator';
import { extractFriendlyFirestoreMessage } from '@/src/services/firestoreError';
import {
  grantAdminAccess,
  reviewUserAccount,
  revokeAdminAccess,
} from '@/src/services/userService';
import type { AccountStatus, UserProfile, UserRole } from '@/src/types/auth';
import {
  PROPOSED_ROLE_LABELS,
  ROLE_LABELS,
  STATUS_LABELS,
  TRUSTED_OWNER_EMAIL,
} from '@/src/utils/roleHelpers';
import {
  FIELD_LIMITS,
  formatIndonesianDateTime,
} from '@/src/utils/validation';

type StatusFilter = 'ALL' | AccountStatus;

interface AdminUsersTabProps {
  actorUid: string;
  users: UserProfile[];
  loading: boolean;
  onSuccess: (message: string) => void;
  onError: (message: string) => void;
  onRefresh: () => Promise<void>;
}

export function AdminUsersTab({
  actorUid,
  users,
  loading,
  onSuccess,
  onError,
  onRefresh,
}: AdminUsersTabProps) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [busyUid, setBusyUid] = useState<string | null>(null);

  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);
  const [targetRole, setTargetRole] = useState<UserRole>('PENGURUS');
  const [targetStatus, setTargetStatus] = useState<AccountStatus>('ACTIVE');
  const [reason, setReason] = useState('');
  const [savingReview, setSavingReview] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((row) => {
      if (statusFilter !== 'ALL' && row.accountStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        row.fullName.toLowerCase().includes(q) ||
        row.email.toLowerCase().includes(q) ||
        row.username.toLowerCase().includes(q) ||
        row.classOrPosition.toLowerCase().includes(q)
      );
    });
  }, [users, statusFilter, searchQuery]);

  const handleQuickApprove = async (row: UserProfile) => {
    setBusyUid(row.uid);
    try {
      const nextRole =
        row.accountStatus === 'PENDING' ? row.proposedRole : row.role;
      await reviewUserAccount({
        actorUid,
        target: row,
        nextStatus: 'ACTIVE',
        nextRole,
      });
      onSuccess(
        `${row.fullName} langsung disetujui sebagai ${ROLE_LABELS[nextRole]}.`
      );
      await onRefresh();
    } catch (error) {
      onError(extractFriendlyFirestoreMessage(error));
    } finally {
      setBusyUid(null);
    }
  };

  const openModal = (row: UserProfile, defaultStatus?: AccountStatus) => {
    setSelectedUser(row);
    setTargetRole(row.accountStatus === 'PENDING' ? row.proposedRole : row.role);
    setTargetStatus(
      defaultStatus ?? (row.accountStatus === 'PENDING' ? 'ACTIVE' : row.accountStatus)
    );
    setReason(row.rejectionReason ?? '');
    setReviewError(null);
  };

  const handleSaveModal = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedUser) return;
    setReviewError(null);
    setSavingReview(true);
    try {
      const isPromotingToAdmin =
        targetRole === 'ADMIN' && selectedUser.role !== 'ADMIN';
      const isDemotingFromAdmin =
        selectedUser.role === 'ADMIN' && targetRole !== 'ADMIN';

      if (isPromotingToAdmin) {
        await grantAdminAccess(
          actorUid,
          selectedUser,
          reason || 'Ditetapkan sebagai administrator melalui menu Atur Akun.'
        );
      } else if (isDemotingFromAdmin) {
        if (selectedUser.uid === actorUid) {
          throw new Error('Anda tidak dapat menurunkan role admin dari akun sendiri.');
        }
        if (selectedUser.email.toLowerCase() === TRUSTED_OWNER_EMAIL.toLowerCase()) {
          throw new Error('Role pemilik utama proyek tidak dapat diturunkan.');
        }
        await revokeAdminAccess(
          actorUid,
          selectedUser,
          targetRole === 'PEMBINA' || targetRole === 'PENGURUS' || targetRole === 'PEMBACA'
            ? targetRole
            : 'PEMBINA'
        );
        if (targetStatus !== 'ACTIVE') {
          await reviewUserAccount({
            actorUid,
            target: { ...selectedUser, role: targetRole, accountStatus: 'ACTIVE' },
            nextStatus: targetStatus,
            nextRole: targetRole,
            reason,
          });
        }
      } else {
        await reviewUserAccount({
          actorUid,
          target: selectedUser,
          nextStatus: targetStatus,
          nextRole: targetRole,
          reason,
        });
      }

      onSuccess(
        `Akun ${selectedUser.fullName} diperbarui: ${STATUS_LABELS[targetStatus]} (${ROLE_LABELS[targetRole]}).`
      );
      setSelectedUser(null);
      await onRefresh();
    } catch (error) {
      setReviewError(extractFriendlyFirestoreMessage(error));
    } finally {
      setSavingReview(false);
    }
  };

  const pendingCount = users.filter((u) => u.accountStatus === 'PENDING').length;

  return (
    <>
      <div className="flex flex-col gap-3 border-b border-slate-100 p-5 md:flex-row md:items-center md:justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search
            className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama, email, username, kelas…"
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-[#0B2545] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
          {(
            [
              ['ALL', 'Semua'],
              ['PENDING', `Menunggu (${pendingCount})`],
              ['ACTIVE', 'Aktif'],
              ['REJECTED', 'Ditolak'],
              ['DISABLED', 'Nonaktif'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setStatusFilter(key)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                statusFilter === key
                  ? 'bg-white text-[#0B2545] shadow-sm'
                  : 'text-slate-600 hover:text-[#0B2545]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto">
        {loading ? (
          <div className="flex items-center justify-center py-14 text-sm text-slate-500">
            <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#1D4ED8]" />
            Memuat data pengguna…
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="py-14 px-6 text-center text-sm text-slate-500">
            Tidak ada pengguna yang cocok dengan filter saat ini.
          </div>
        ) : (
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-5 py-3">Pengguna</th>
                <th className="px-4 py-3">Kelas / Jabatan</th>
                <th className="px-4 py-3">Role Diajukan</th>
                <th className="px-4 py-3">Role Aktif</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Terdaftar</th>
                <th className="px-5 py-3 text-right">Aksi Cepat</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredUsers.map((row) => {
                const isBusy = busyUid === row.uid;
                return (
                  <tr key={row.uid} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-[#0B2545]">{row.fullName}</p>
                      <p className="text-xs text-slate-500">
                        @{row.username} · {row.email}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-slate-700">
                      {row.classOrPosition}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">
                      {PROPOSED_ROLE_LABELS[row.proposedRole]}
                    </td>
                    <td className="px-4 py-3.5 font-medium text-[#1D4ED8]">
                      {ROLE_LABELS[row.role]}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusIndicator status={row.accountStatus} compact />
                    </td>
                    <td className="px-4 py-3.5 text-xs tabular-nums text-slate-500">
                      {formatIndonesianDateTime(row.createdAt)}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-2">
                        {row.accountStatus === 'PENDING' && (
                          <>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleQuickApprove(row)}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#10B981] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#047857] disabled:opacity-60 whitespace-nowrap cursor-pointer"
                            >
                              {isBusy ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              )}
                              Setujui
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => openModal(row, 'REJECTED')}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#F43F5E]/40 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#BE123C] transition-colors hover:bg-[#F43F5E]/10 whitespace-nowrap cursor-pointer"
                            >
                              <X className="h-3.5 w-3.5" aria-hidden="true" />
                              Tolak
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => openModal(row)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0B2545] transition-colors hover:border-[#1D4ED8] hover:text-[#1D4ED8] whitespace-nowrap cursor-pointer"
                        >
                          <Settings2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Atur
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {selectedUser && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B2545]/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedUser(null)}
        >
          <div
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl sm:p-7"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h3 className="font-display text-xl font-bold text-[#0B2545]">
                  Atur Akun Pengguna
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  {selectedUser.fullName} · @{selectedUser.username}
                </p>
              </div>
              <button
                type="button"
                aria-label="Tutup"
                onClick={() => setSelectedUser(null)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {reviewError && (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-[#F43F5E]/30 bg-[#F43F5E]/5 p-3 text-xs text-[#BE123C]"
              >
                {reviewError}
              </div>
            )}

            <form onSubmit={handleSaveModal} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="user-modal-status"
                    className="block text-xs font-semibold text-[#0B2545]"
                  >
                    Status Akun
                  </label>
                  <select
                    id="user-modal-status"
                    value={targetStatus}
                    onChange={(e) => setTargetStatus(e.target.value as AccountStatus)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0B2545]"
                  >
                    <option value="ACTIVE">Aktif (Setujui)</option>
                    <option value="PENDING">Menunggu Persetujuan</option>
                    <option value="REJECTED">Ditolak</option>
                    <option value="DISABLED">Dinonaktifkan</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="user-modal-role"
                    className="block text-xs font-semibold text-[#0B2545]"
                  >
                    Role Efektif
                  </label>
                  <select
                    id="user-modal-role"
                    value={targetRole}
                    onChange={(e) => setTargetRole(e.target.value as UserRole)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0B2545]"
                  >
                    <option value="PEMBINA">Pembina Mading</option>
                    <option value="PENGURUS">Pengurus Mading</option>
                    <option value="PEMBACA">Pembaca</option>
                    <option value="ADMIN">Administrator</option>
                  </select>
                </div>
              </div>

              {(targetStatus === 'REJECTED' || targetStatus === 'DISABLED') && (
                <div>
                  <label
                    htmlFor="user-modal-reason"
                    className="block text-xs font-semibold text-[#0B2545]"
                  >
                    Alasan {targetStatus === 'REJECTED' ? 'Penolakan' : 'Penonaktifan'}{' '}
                    <span className="text-[#F43F5E]">*</span>
                  </label>
                  <textarea
                    id="user-modal-reason"
                    rows={3}
                    required
                    maxLength={FIELD_LIMITS.rejectionReason.max}
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Tuliskan alasan singkat…"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0B2545]"
                  />
                </div>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedUser(null)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-[#0B2545] hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingReview}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#1D4ED8] px-5 py-2 text-sm font-semibold text-white hover:bg-[#0B2545] disabled:opacity-60 cursor-pointer"
                >
                  {savingReview && <Loader2 className="h-4 w-4 animate-spin" />}
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
