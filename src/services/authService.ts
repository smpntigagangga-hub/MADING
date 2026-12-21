import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  deleteUser,
  linkWithPopup,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import type { AdminBootstrapPayload, ProposedRole, RegisterPayload } from '@/src/types/auth';
import {
  FIELD_LIMITS,
  mapFirebaseAuthError,
  normalizeUsername,
  validateClassOrPosition,
  validateEmail,
  validateFullName,
  validateOptionalPhone,
  validatePassword,
  validateUsername,
} from '@/src/utils/validation';
import { auth, db } from './firebase';
import { handleFirestoreError, OperationType } from './firestoreError';
import { isUsernameTaken } from './userService';

export interface RegistrationOutcome {
  user: User;
  verificationEmailSent: boolean;
}

export async function registerUserAccount(
  payload: RegisterPayload
): Promise<RegistrationOutcome> {
  const fullNameErr = validateFullName(payload.fullName);
  if (fullNameErr) throw new Error(fullNameErr);

  const usernameErr = validateUsername(payload.username);
  if (usernameErr) throw new Error(usernameErr);

  const emailErr = validateEmail(payload.email);
  if (emailErr) throw new Error(emailErr);

  const passwordErr = validatePassword(payload.password);
  if (passwordErr) throw new Error(passwordErr);

  if (payload.password !== payload.confirmPassword) {
    throw new Error('Konfirmasi password tidak sama dengan password.');
  }

  const classErr = validateClassOrPosition(payload.classOrPosition);
  if (classErr) throw new Error(classErr);

  const phoneErr = validateOptionalPhone(payload.phone ?? '');
  if (phoneErr) throw new Error(phoneErr);

  // Larangan keras: tidak boleh mengajukan ADMIN dari formulir publik
  if (!['PEMBINA', 'PENGURUS', 'PEMBACA'].includes(payload.proposedRole)) {
    throw new Error('Role yang diajukan tidak valid.');
  }

  const normalizedEmail = payload.email.trim().toLowerCase();
  const normalizedUsername = normalizeUsername(payload.username);

  // Periksa ketersediaan username sebelum membuat akun Auth
  try {
    const taken = await isUsernameTaken(normalizedUsername);
    if (taken) {
      throw new Error(`Username "@${normalizedUsername}" sudah digunakan. Silakan pilih username lain.`);
    }
  } catch (err) {
    // Teruskan pesan username terpakai; abaikan hanya jika gagal koneksi nanti ditangani saat batch
    if (err instanceof Error && err.message.includes('sudah digunakan')) {
      throw err;
    }
  }

  let createdUser: User;
  try {
    const credential = await createUserWithEmailAndPassword(
      auth,
      normalizedEmail,
      payload.password
    );
    createdUser = credential.user;
  } catch (error) {
    throw new Error(mapFirebaseAuthError(error));
  }

  // Perbarui displayName pada Firebase Auth (bukan sumber otoritas role)
  try {
    await updateProfile(createdUser, {
      displayName: payload.fullName.trim().slice(0, FIELD_LIMITS.fullName.max),
    });
  } catch {
    // Non-fatal
  }

  // Pastikan token Auth sudah aktif di Firestore sebelum menulis batch
  let authEmail = normalizedEmail;
  try {
    await createdUser.getIdToken(true);
    if (createdUser.email) {
      authEmail = createdUser.email;
    }
  } catch {
    // lanjutkan dengan email ter-normalisasi
  }

  // Tulis profil /users/{uid} dan klaim /usernames/{username} secara atomik
  try {
    const batch = writeBatch(db);
    const userRef = doc(db, 'users', createdUser.uid);
    const usernameRef = doc(db, 'usernames', normalizedUsername);

    batch.set(userRef, {
      uid: createdUser.uid,
      fullName: payload.fullName.trim().slice(0, FIELD_LIMITS.fullName.max),
      username: normalizedUsername,
      email: authEmail,
      proposedRole: payload.proposedRole,
      // Role awal selalu PEMBACA & status PENDING — hanya admin yang dapat mengaktifkan/menaikkan role
      role: 'PEMBACA',
      classOrPosition: payload.classOrPosition
        .trim()
        .slice(0, FIELD_LIMITS.classOrPosition.max),
      phone: (payload.phone ?? '').trim().slice(0, FIELD_LIMITS.phone.max),
      accountStatus: 'PENDING',
      profileImage: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      approvedAt: null,
      approvedBy: null,
      rejectionReason: null,
    });

    batch.set(usernameRef, {
      uid: createdUser.uid,
      createdAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (firestoreError) {
    // Mekanisme pemulihan aman: hapus akun Authentication yang baru dibuat agar tidak menjadi akun yatim
    let rollbackSucceeded = false;
    try {
      await deleteUser(createdUser);
      rollbackSucceeded = true;
    } catch {
      try {
        await signOut(auth);
      } catch {
        // ignore
      }
    }

    const detail = rollbackSucceeded
      ? 'Akun sementara sudah dibatalkan secara otomatis sehingga email Anda aman digunakan kembali.'
      : 'Mohon hubungi administrator sekolah karena akun autentikasi sempat terbentuk sebelum profil gagal disimpan.';

    console.error('Rollback registrasi karena gagal menulis Firestore:', firestoreError);
    throw new Error(
      `Pendaftaran belum berhasil disimpan ke database. ${detail}`
    );
  }

  // Kirim email verifikasi (opsional tidak menggagalkan penyimpanan profil yang sudah sukses)
  let verificationEmailSent = false;
  try {
    await sendEmailVerification(createdUser);
    verificationEmailSent = true;
  } catch {
    verificationEmailSent = false;
  }

  return {
    user: createdUser,
    verificationEmailSent,
  };
}

export interface PendingProfilePayload {
  fullName: string;
  username: string;
  proposedRole: ProposedRole;
  classOrPosition: string;
  phone?: string;
}

export async function submitPendingProfileForAuthUser(
  user: User,
  payload: PendingProfilePayload
): Promise<void> {
  const fullNameErr = validateFullName(payload.fullName);
  if (fullNameErr) throw new Error(fullNameErr);

  const usernameErr = validateUsername(payload.username);
  if (usernameErr) throw new Error(usernameErr);

  const classErr = validateClassOrPosition(payload.classOrPosition);
  if (classErr) throw new Error(classErr);

  const phoneErr = validateOptionalPhone(payload.phone ?? '');
  if (phoneErr) throw new Error(phoneErr);

  if (!['PEMBINA', 'PENGURUS', 'PEMBACA'].includes(payload.proposedRole)) {
    throw new Error('Role yang diajukan tidak valid.');
  }

  const normalizedUsername = normalizeUsername(payload.username);
  const taken = await isUsernameTaken(normalizedUsername);
  if (taken) {
    throw new Error(`Username "@${normalizedUsername}" sudah digunakan. Silakan pilih username lain.`);
  }

  try {
    await user.getIdToken(true);
  } catch {
    // lanjutkan
  }

  const authEmail = (user.email ?? '').trim();
  if (!authEmail) {
    throw new Error('Alamat email akun tidak ditemukan. Silakan keluar dan masuk kembali.');
  }

  const batch = writeBatch(db);
  batch.set(doc(db, 'users', user.uid), {
    uid: user.uid,
    fullName: payload.fullName.trim().slice(0, FIELD_LIMITS.fullName.max),
    username: normalizedUsername,
    email: authEmail,
    proposedRole: payload.proposedRole,
    role: 'PEMBACA',
    classOrPosition: payload.classOrPosition
      .trim()
      .slice(0, FIELD_LIMITS.classOrPosition.max),
    phone: (payload.phone ?? '').trim().slice(0, FIELD_LIMITS.phone.max),
    accountStatus: 'PENDING',
    profileImage: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    approvedAt: null,
    approvedBy: null,
    rejectionReason: null,
  });

  batch.set(doc(db, 'usernames', normalizedUsername), {
    uid: user.uid,
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
  }
}

export async function initializeVerifiedAdminProfile(
  user: User,
  payload: AdminBootstrapPayload
): Promise<void> {
  const fullNameErr = validateFullName(payload.fullName);
  if (fullNameErr) throw new Error(fullNameErr);

  const usernameErr = validateUsername(payload.username);
  if (usernameErr) throw new Error(usernameErr);

  const classErr = validateClassOrPosition(payload.classOrPosition);
  if (classErr) throw new Error(classErr);

  const phoneErr = validateOptionalPhone(payload.phone ?? '');
  if (phoneErr) throw new Error(phoneErr);

  const normalizedUsername = normalizeUsername(payload.username);
  const taken = await isUsernameTaken(normalizedUsername);
  if (taken) {
    throw new Error(`Username "@${normalizedUsername}" sudah digunakan.`);
  }

  const batch = writeBatch(db);
  batch.set(doc(db, 'users', user.uid), {
    uid: user.uid,
    fullName: payload.fullName.trim().slice(0, FIELD_LIMITS.fullName.max),
    username: normalizedUsername,
    email: (user.email ?? '').trim().toLowerCase(),
    proposedRole: 'PEMBINA',
    role: 'ADMIN',
    classOrPosition: payload.classOrPosition
      .trim()
      .slice(0, FIELD_LIMITS.classOrPosition.max),
    phone: (payload.phone ?? '').trim().slice(0, FIELD_LIMITS.phone.max),
    accountStatus: 'ACTIVE',
    profileImage: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    approvedAt: serverTimestamp(),
    approvedBy: user.uid,
    rejectionReason: null,
  });

  batch.set(doc(db, 'usernames', normalizedUsername), {
    uid: user.uid,
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
  }
}

export async function loginWithEmail(email: string, password: string): Promise<User> {
  const emailErr = validateEmail(email);
  if (emailErr) throw new Error(emailErr);
  if (!password) throw new Error('Password wajib diisi.');

  try {
    const credential = await signInWithEmailAndPassword(
      auth,
      email.trim().toLowerCase(),
      password
    );
    return credential.user;
  } catch (error) {
    throw new Error(mapFirebaseAuthError(error));
  }
}

export async function logoutCurrentUser(): Promise<void> {
  await signOut(auth);
}

export async function sendPasswordReset(email: string): Promise<void> {
  const emailErr = validateEmail(email);
  if (emailErr) throw new Error(emailErr);

  try {
    await sendPasswordResetEmail(auth, email.trim().toLowerCase());
  } catch (error) {
    throw new Error(mapFirebaseAuthError(error));
  }
}

export async function resendEmailVerification(user: User): Promise<void> {
  try {
    await sendEmailVerification(user);
  } catch (error) {
    throw new Error(mapFirebaseAuthError(error));
  }
}

export async function refreshAuthToken(user: User): Promise<void> {
  await user.reload();
  await user.getIdToken(true);
}

export async function loginWithGoogle(): Promise<User> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  try {
    const credential = await signInWithPopup(auth, provider);
    await refreshAuthToken(credential.user);
    return credential.user;
  } catch (error) {
    throw new Error(mapFirebaseAuthError(error));
  }
}

export async function verifyAccountWithGoogle(user: User): Promise<User> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({
    prompt: 'select_account',
    ...(user.email ? { login_hint: user.email } : {}),
  });
  try {
    const credential = await linkWithPopup(user, provider);
    await refreshAuthToken(credential.user);
    return credential.user;
  } catch (error) {
    throw new Error(mapFirebaseAuthError(error));
  }
}
