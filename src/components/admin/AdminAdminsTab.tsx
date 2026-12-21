import { useMemo, useState } from 'react';
import { Loader2, Search, ShieldMinus, ShieldPlus, UserCheck } from 'lucide-react';
import { extractFriendlyFirestoreMessage } from '@/src/services/firestoreError';
import { grantAdminAccess, revokeAdminAccess } from '@/src/services/userService';
import type { AdminEntry, UserProfile } from '@/src/types/auth';
import { TRUSTED_OWNER_EMAIL } from '@/src/utils/roleHelpers';
import { formatIndonesianDateTime } from '@/src/utils/validation';

interface AdminAdminsTabProps {
  actorUid: string;
  users: UserProfile[];
  adminEntries: AdminEntry[];
  onSuccess: (message: string) => void;
  onError: (message: string) => void;
  onRefresh: () => Promise<void>;
}

export function AdminAdminsTab({
  actorUid,
  users,
  adminEntries,
  onSuccess,
  onError,
  onRefresh,
}: AdminAdminsTabProps) {
  const [selectedUid, setSelectedUid] = useState('');
  const [candidateSearch, setCandidateSearch] = useState('');
  const [note, setNote] = useState('');
  const [busyUid, setBusyUid] = useState<string | null>(null);
  const [confirmRevokeUid, setConfirmRevokeUid] = useState<string | null>(null);

  const adminUidSet = useMemo(
    () => new Set(adminEntries.map((entry) => entry.uid)),
    [adminEntries]
  );

  const currentAdmins = useMemo(() => {
    const matchedUsers = users.filter(
      (u) =>
        adminUidSet.has(u.uid) ||
        u.email.toLowerCase() === TRUSTED_OWNER_EMAIL.toLowerCase()
    );
    const matchedIds = new Set(matchedUsers.map((u) => u.uid));
    const orphanEntries = adminEntries.filter((e) => !matchedIds.has(e.uid));
    return { matchedUsers, orphanEntries };
  }, [users, adminEntries, adminUidSet]);

  const candidates = useMemo(() => {
    const q = candidateSearch.trim().toLowerCase();
    return users.filter((u) => {
      if (adminUidSet.has(u.uid)) return false;
      if (u.email.toLowerCase() === TRUSTED_OWNER_EMAIL.toLowerCase()) return false;
      if (!q) return true;
      return (
        u.fullName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.username.toLowerCase().includes(q)
      );
    });
  }, [users, adminUidSet, candidateSearch]);

  const handleGrant = async () => {
    const target = users.find((u) => u.uid === selectedUid);
    if (!target) {
      onError('Pilih pengguna terlebih dahulu untuk dijadikan Admin.');
      return;
    }
    setBusyUid(target.uid);
    try {
      await grantAdminAccess(
        actorUid,
        target,
        note || 'Ditambahkan sebagai admin melalui Pusat Kontrol Admin.'
      );
      setSelectedUid('');
      setNote('');
      setCandidateSearch('');
      onSuccess(`${target.fullName} berhasil ditambahkan sebagai Administrator.`);
      await onRefresh();
    } catch (error) {
      onError(extractFriendlyFirestoreMessage(error));
    } finally {
      setBusyUid(null);
    }
  };

  const handleRevoke = async (target: UserProfile) => {
    setBusyUid(target.uid);
    try {
      await revokeAdminAccess(actorUid, target, 'PEMBINA');
      setConfirmRevokeUid(null);
      onSuccess(
        `Hak administrator ${target.fullName} dicabut (role kembali ke Pembina).`
      );
      await onRefresh();
    } catch (error) {
      onError(extractFriendlyFirestoreMessage(error));
    } finally {
      setBusyUid(null);
    }
  };

  const totalCount =
    currentAdmins.matchedUsers.length + currentAdmins.orphanEntries.length;

  return (
    <div className="divide-y divide-slate-200">
      <div className="p-6 space-y-4">
        <div>
          <h3 className="font-display text-lg font-bold text-[#0B2545]">
            Tambah Administrator Baru
          </h3>
          <p className="mt-1 text-sm text-slate-600">
            Cari dan pilih pengguna terdaftar untuk langsung diberi hak Administrator
            penuh tanpa membuka Firebase Console.
          </p>
        </div>

        <div className="relative max-w-sm">
          <Search
            className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={candidateSearch}
            onChange={(e) => setCandidateSearch(e.target.value)}
            placeholder="Filter nama / email calon admin…"
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-[#0B2545]"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <select
            value={selectedUid}
            onChange={(e) => setSelectedUid(e.target.value)}
            className="md:col-span-5 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0B2545]"
          >
            <option value="">— Pilih pengguna terdaftar ({candidates.length}) —</option>
            {candidates.map((u) => (
              <option key={u.uid} value={u.uid}>
                {u.fullName} ({u.email})
              </option>
            ))}
          </select>

          <input
            type="text"
            maxLength={200}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Catatan jabatan (opsional), mis. Wakasek Humas"
            className="md:col-span-4 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0B2545]"
          />

          <button
            type="button"
            disabled={!selectedUid || busyUid !== null}
            onClick={handleGrant}
            className="md:col-span-3 inline-flex items-center justify-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0B2545] disabled:opacity-60 whitespace-nowrap cursor-pointer"
          >
            {busyUid === selectedUid && selectedUid ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ShieldPlus className="h-4 w-4" aria-hidden="true" />
            )}
            Jadikan Admin
          </button>
        </div>
      </div>

      <div className="p-6">
        <h3 className="font-display text-lg font-bold text-[#0B2545]">
          Daftar Administrator Aktif ({totalCount})
        </h3>
        <div className="mt-4 divide-y divide-slate-100 rounded-xl border border-slate-200 overflow-hidden">
          {totalCount === 0 ? (
            <div className="p-6 text-center text-sm text-slate-500">
              Belum ada profil admin yang tersimpan di koleksi pengguna.
            </div>
          ) : (
            <>
              {currentAdmins.matchedUsers.map((adminUser) => {
                const entry = adminEntries.find((e) => e.uid === adminUser.uid);
                const isOwnerEmail =
                  adminUser.email.toLowerCase() === TRUSTED_OWNER_EMAIL.toLowerCase();
                const isSelf = adminUser.uid === actorUid;
                const isConfirming = confirmRevokeUid === adminUser.uid;

                return (
                  <div
                    key={adminUser.uid}
                    className="flex flex-col gap-3 bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <UserCheck className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
                        <span className="font-semibold text-[#0B2545]">
                          {adminUser.fullName}
                        </span>
                        <span className="text-xs text-slate-500">
                          · {isOwnerEmail ? 'Pemilik Utama' : isSelf ? 'Akun Anda' : 'Admin Tambahan'}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {adminUser.email}
                        {entry?.note ? ` · ${entry.note}` : ''}
                        {entry?.grantedAt
                          ? ` · Ditambahkan ${formatIndonesianDateTime(entry.grantedAt)}`
                          : ''}
                      </p>
                    </div>

                    {!isOwnerEmail && !isSelf && (
                      <div className="flex items-center gap-2 shrink-0">
                        {isConfirming ? (
                          <>
                            <button
                              type="button"
                              disabled={busyUid === adminUser.uid}
                              onClick={() => handleRevoke(adminUser)}
                              className="rounded-lg bg-[#BE123C] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#9F1239] cursor-pointer"
                            >
                              Ya, Cabut
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmRevokeUid(null)}
                              className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                            >
                              Batal
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmRevokeUid(adminUser.uid)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#F43F5E]/40 bg-white px-3 py-1.5 text-xs font-semibold text-[#BE123C] hover:bg-[#F43F5E]/10 cursor-pointer"
                          >
                            <ShieldMinus className="h-3.5 w-3.5" aria-hidden="true" />
                            Cabut Admin
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}

              {currentAdmins.orphanEntries.map((entry) => (
                <div
                  key={entry.uid}
                  className="flex flex-col gap-2 bg-slate-50/70 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="font-mono text-xs font-semibold text-[#0B2545]">
                      UID: {entry.uid}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {entry.note || 'Admin ditambahkan langsung di Firestore'}
                    </p>
                  </div>
                  <span className="text-xs text-slate-500">
                    Belum ada profil di users
                  </span>
                </div>
              ))}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
