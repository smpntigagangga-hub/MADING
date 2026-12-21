import type { Timestamp } from 'firebase/firestore';

export type UserRole = 'ADMIN' | 'PEMBINA' | 'PENGURUS' | 'PEMBACA';

export type ProposedRole = 'PEMBINA' | 'PENGURUS' | 'PEMBACA';

export type AccountStatus = 'PENDING' | 'ACTIVE' | 'REJECTED' | 'DISABLED';

export type AuditAction =
  | 'APPROVE'
  | 'REJECT'
  | 'DISABLE'
  | 'REACTIVATE'
  | 'CHANGE_ROLE'
  | 'GRANT_ADMIN'
  | 'REVOKE_ADMIN'
  | 'UPDATE_SETTINGS';

export interface AdminEntry {
  uid: string;
  note: string;
  grantedAt: Timestamp | null;
}

export interface UserProfile {
  uid: string;
  fullName: string;
  username: string;
  email: string;
  proposedRole: ProposedRole;
  role: UserRole;
  classOrPosition: string;
  phone: string;
  accountStatus: AccountStatus;
  profileImage: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
  approvedAt: Timestamp | null;
  approvedBy: string | null;
  rejectionReason: string | null;
}

export interface AuditLogEntry {
  id: string;
  actorUid: string;
  targetUid: string;
  action: AuditAction;
  previousRole: UserRole;
  newRole: UserRole;
  previousStatus: AccountStatus;
  newStatus: AccountStatus;
  reason: string;
  createdAt: Timestamp | null;
}

export interface RegisterPayload {
  fullName: string;
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
  proposedRole: ProposedRole;
  classOrPosition: string;
  phone?: string;
}

export interface AdminBootstrapPayload {
  fullName: string;
  username: string;
  classOrPosition: string;
  phone?: string;
}
