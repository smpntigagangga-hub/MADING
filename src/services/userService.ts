import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  writeBatch,
  type FieldValue,
} from 'firebase/firestore';
import type {
  AccountStatus,
  AdminEntry,
  AuditAction,
  AuditLogEntry,
  UserProfile,
  UserRole,
} from '@/src/types/auth';
import { TRUSTED_OWNER_EMAIL } from '@/src/utils/roleHelpers';
import {
  FIELD_LIMITS,
  validateClassOrPosition,
  validateFullName,
  validateOptionalHttpsUrl,
  validateOptionalPhone,
} from '@/src/utils/validation';
import { db } from './firebase';
import { handleFirestoreError, OperationType } from './firestoreError';

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    return snap.data() as UserProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function checkIsInAdminsCollection(uid: string): Promise<boolean> {
  const path = `admins/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    // Jika akses ditolak karena bukan admin, kembalikan false tanpa memutus sesi login
    return false;
  }
}

export async function isUsernameTaken(username: string): Promise<boolean> {
  const normalized = username.trim().toLowerCase();
  const path = `usernames/${normalized}`;
  try {
    const snap = await getDoc(doc(db, 'usernames', normalized));
    return snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export interface UpdateOwnProfileInput {
  fullName: string;
  classOrPosition: string;
  phone: string;
  profileImage: string;
}

export async function updateOwnProfile(
  uid: string,
  input: UpdateOwnProfileInput
): Promise<void> {
  const nameErr = validateFullName(input.fullName);
  if (nameErr) throw new Error(nameErr);

  const classErr = validateClassOrPosition(input.classOrPosition);
  if (classErr) throw new Error(classErr);

  const phoneErr = validateOptionalPhone(input.phone);
  if (phoneErr) throw new Error(phoneErr);

  const imageErr = validateOptionalHttpsUrl(input.profileImage);
  if (imageErr) throw new Error(imageErr);

  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      fullName: input.fullName.trim().slice(0, FIELD_LIMITS.fullName.max),
      classOrPosition: input.classOrPosition.trim().slice(0, FIELD_LIMITS.classOrPosition.max),
      phone: input.phone.trim().slice(0, FIELD_LIMITS.phone.max),
      profileImage: input.profileImage.trim().slice(0, FIELD_LIMITS.profileImage.max),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function listUsersForAdmin(maxRows = 100): Promise<UserProfile[]> {
  const path = 'users';
  try {
    const q = query(collection(db, 'users'), limit(Math.min(maxRows, 200)));
    const snapshot = await getDocs(q);
    const rows = snapshot.docs.map((item) => item.data() as UserProfile);
    return rows.sort((a, b) => {
      const aTime =
        a.createdAt && typeof a.createdAt.toMillis === 'function'
          ? a.createdAt.toMillis()
          : 0;
      const bTime =
        b.createdAt && typeof b.createdAt.toMillis === 'function'
          ? b.createdAt.toMillis()
          : 0;
      return bTime - aTime;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listAuditLogsForAdmin(maxRows = 50): Promise<AuditLogEntry[]> {
  const path = 'auditLogs';
  try {
    const q = query(
      collection(db, 'auditLogs'),
      orderBy('createdAt', 'desc'),
      limit(Math.min(maxRows, 100))
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((item) => ({
      id: item.id,
      ...(item.data() as Omit<AuditLogEntry, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface ReviewAccountParams {
  actorUid: string;
  target: UserProfile;
  nextStatus: AccountStatus;
  nextRole: UserRole;
  reason?: string;
}

export async function reviewUserAccount(params: ReviewAccountParams): Promise<void> {
  const { actorUid, target, nextStatus, nextRole } = params;
  const trimmedReason = (params.reason ?? '').trim();

  if (nextStatus === 'REJECTED' || nextStatus === 'DISABLED') {
    if (trimmedReason.length < FIELD_LIMITS.rejectionReason.min) {
      throw new Error('Alasan penolakan atau penonaktifan wajib diisi (minimal 3 karakter).');
    }
    if (trimmedReason.length > FIELD_LIMITS.rejectionReason.max) {
      throw new Error(`Alasan maksimal ${FIELD_LIMITS.rejectionReason.max} karakter.`);
    }
  }

  let action: AuditAction = 'CHANGE_ROLE';
  if (target.accountStatus === 'PENDING' && nextStatus === 'ACTIVE') {
    action = 'APPROVE';
  } else if (nextStatus === 'REJECTED') {
    action = 'REJECT';
  } else if (nextStatus === 'DISABLED') {
    action = 'DISABLE';
  } else if (target.accountStatus !== 'ACTIVE' && nextStatus === 'ACTIVE') {
    action = 'REACTIVATE';
  }

  const batch = writeBatch(db);
  const userRef = doc(db, 'users', target.uid);
  const logRef = doc(collection(db, 'auditLogs'));

  const userUpdatePayload: {
    role: UserRole;
    accountStatus: AccountStatus;
    updatedAt: FieldValue;
    approvedAt: FieldValue | null;
    approvedBy: string | null;
    rejectionReason: string | null;
  } = {
    role: nextRole,
    accountStatus: nextStatus,
    updatedAt: serverTimestamp(),
    approvedAt: nextStatus === 'ACTIVE' ? serverTimestamp() : target.approvedAt ?? null,
    approvedBy: nextStatus === 'ACTIVE' ? actorUid : target.approvedBy ?? null,
    rejectionReason:
      nextStatus === 'REJECTED' || nextStatus === 'DISABLED' ? trimmedReason : null,
  };

  if (nextStatus === 'PENDING') {
    userUpdatePayload.approvedAt = null;
    userUpdatePayload.approvedBy = null;
    userUpdatePayload.rejectionReason = null;
  }

  batch.update(userRef, userUpdatePayload);

  batch.set(logRef, {
    actorUid,
    targetUid: target.uid,
    action,
    previousRole: target.role,
    newRole: nextRole,
    previousStatus: target.accountStatus,
    newStatus: nextStatus,
    reason: trimmedReason.slice(0, FIELD_LIMITS.rejectionReason.max),
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${target.uid}`);
  }
}

export async function listAdminEntries(maxRows = 50): Promise<AdminEntry[]> {
  const path = 'admins';
  try {
    const q = query(collection(db, path), limit(maxRows));
    const snap = await getDocs(q);
    return snap.docs.map((item) => ({
      uid: item.id,
      note: String((item.data() as { note?: string }).note ?? ''),
      grantedAt: (item.data() as { grantedAt?: AdminEntry['grantedAt'] }).grantedAt ?? null,
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function grantAdminAccess(
  actorUid: string,
  target: UserProfile,
  note = 'Ditambahkan melalui Panel Admin'
): Promise<void> {
  const trimmedNote = note.trim().slice(0, 200);
  const batch = writeBatch(db);

  batch.set(doc(db, 'admins', target.uid), {
    uid: target.uid,
    note: trimmedNote,
    grantedAt: serverTimestamp(),
  });

  batch.update(doc(db, 'users', target.uid), {
    role: 'ADMIN',
    accountStatus: 'ACTIVE',
    approvedAt: serverTimestamp(),
    approvedBy: actorUid,
    rejectionReason: null,
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(collection(db, 'auditLogs')), {
    actorUid,
    targetUid: target.uid,
    action: 'GRANT_ADMIN',
    previousRole: target.role,
    newRole: 'ADMIN',
    previousStatus: target.accountStatus,
    newStatus: 'ACTIVE',
    reason: trimmedNote || 'Memberikan hak administrator.',
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `admins/${target.uid}`);
  }
}

export async function revokeAdminAccess(
  actorUid: string,
  target: UserProfile,
  fallbackRole: Exclude<UserRole, 'ADMIN'> = 'PEMBINA'
): Promise<void> {
  if (target.uid === actorUid) {
    throw new Error('Anda tidak dapat mencabut hak administrator dari akun sendiri.');
  }
  if (target.email.toLowerCase() === TRUSTED_OWNER_EMAIL.toLowerCase()) {
    throw new Error('Hak administrator pemilik utama proyek tidak dapat dicabut dari panel ini.');
  }

  const batch = writeBatch(db);
  batch.delete(doc(db, 'admins', target.uid));
  batch.update(doc(db, 'users', target.uid), {
    role: fallbackRole,
    accountStatus: 'ACTIVE',
    approvedAt: serverTimestamp(),
    approvedBy: actorUid,
    rejectionReason: null,
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(collection(db, 'auditLogs')), {
    actorUid,
    targetUid: target.uid,
    action: 'REVOKE_ADMIN',
    previousRole: target.role,
    newRole: fallbackRole,
    previousStatus: target.accountStatus,
    newStatus: 'ACTIVE',
    reason: `Mencabut hak admin dan menetapkan role ${fallbackRole}.`,
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `admins/${target.uid}`);
  }
}

