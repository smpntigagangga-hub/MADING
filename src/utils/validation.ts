// Validasi input sinkron dengan batas karakter & regex pada firebase-blueprint.json dan firestore.rules
export const FIELD_LIMITS = {
  fullName: { min: 2, max: 120 },
  username: { min: 3, max: 32 },
  email: { min: 5, max: 160 },
  classOrPosition: { min: 2, max: 100 },
  phone: { min: 0, max: 25 },
  profileImage: { min: 0, max: 500 },
  rejectionReason: { min: 3, max: 500 },
} as const;

export const USERNAME_REGEX = /^[a-z0-9._-]+$/;
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const SAFE_HTTPS_URL_REGEX = /^https:\/\/.+/;
export const PHONE_REGEX = /^[0-9+\-\s()]*$/;

export function normalizeUsername(raw: string): string {
  return raw.trim().toLowerCase();
}

export function validateUsername(raw: string): string | null {
  const value = normalizeUsername(raw);
  if (value.length < FIELD_LIMITS.username.min || value.length > FIELD_LIMITS.username.max) {
    return `Username harus ${FIELD_LIMITS.username.min}–${FIELD_LIMITS.username.max} karakter.`;
  }
  if (!USERNAME_REGEX.test(value)) {
    return 'Username hanya boleh berisi huruf kecil, angka, titik, garis bawah, atau tanda hubung.';
  }
  return null;
}

export function validateEmail(raw: string): string | null {
  const value = raw.trim().toLowerCase();
  if (value.length < FIELD_LIMITS.email.min || value.length > FIELD_LIMITS.email.max) {
    return 'Panjang alamat email tidak valid.';
  }
  if (!EMAIL_REGEX.test(value)) {
    return 'Format alamat email tidak valid.';
  }
  return null;
}

export function validatePassword(password: string): string | null {
  if (password.length < 8) {
    return 'Password minimal 8 karakter.';
  }
  if (password.length > 128) {
    return 'Password maksimal 128 karakter.';
  }
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    return 'Password wajib mengombinasikan huruf dan angka.';
  }
  return null;
}

export function validateFullName(raw: string): string | null {
  const value = raw.trim();
  if (value.length < FIELD_LIMITS.fullName.min || value.length > FIELD_LIMITS.fullName.max) {
    return `Nama lengkap harus ${FIELD_LIMITS.fullName.min}–${FIELD_LIMITS.fullName.max} karakter.`;
  }
  return null;
}

export function validateClassOrPosition(raw: string): string | null {
  const value = raw.trim();
  if (
    value.length < FIELD_LIMITS.classOrPosition.min ||
    value.length > FIELD_LIMITS.classOrPosition.max
  ) {
    return `Kelas atau jabatan harus ${FIELD_LIMITS.classOrPosition.min}–${FIELD_LIMITS.classOrPosition.max} karakter.`;
  }
  return null;
}

export function validateOptionalPhone(raw: string): string | null {
  const value = raw.trim();
  if (value.length === 0) return null;
  if (value.length > FIELD_LIMITS.phone.max) {
    return `Nomor HP maksimal ${FIELD_LIMITS.phone.max} karakter.`;
  }
  if (!PHONE_REGEX.test(value)) {
    return 'Nomor HP hanya boleh berisi angka, spasi, +, -, atau tanda kurung.';
  }
  return null;
}

export function validateOptionalHttpsUrl(raw: string): string | null {
  const value = raw.trim();
  if (value.length === 0) return null;
  if (value.length > FIELD_LIMITS.profileImage.max) {
    return `URL foto profil maksimal ${FIELD_LIMITS.profileImage.max} karakter.`;
  }
  if (!SAFE_HTTPS_URL_REGEX.test(value)) {
    return 'URL foto profil harus diawali dengan https://';
  }
  return null;
}

const SAFE_LOGO_DATA_URL_REGEX = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
export const MAX_LOGO_DATA_URL_LENGTH = 80000;
export const MAX_PHOTO_DATA_URL_LENGTH = 220000;

export function validateOptionalLogoUrl(raw: string): string | null {
  return validateOptionalRasterImageUrl(raw, 'logo', MAX_LOGO_DATA_URL_LENGTH);
}

export function validateOptionalPhotoUrl(raw: string, label = 'gambar'): string | null {
  return validateOptionalRasterImageUrl(raw, label, MAX_PHOTO_DATA_URL_LENGTH);
}

function validateOptionalRasterImageUrl(
  raw: string,
  label: string,
  maxDataLength: number
): string | null {
  const value = raw.trim();
  if (value.length === 0) return null;
  if (value.startsWith('data:')) {
    if (value.length > maxDataLength) {
      return `Ukuran ${label} terkompresi terlalu besar. Gunakan gambar yang lebih sederhana atau tempel URL https://.`;
    }
    if (!SAFE_LOGO_DATA_URL_REGEX.test(value)) {
      return `Format ${label} hanya mendukung PNG, JPG, atau WEBP.`;
    }
    return null;
  }
  if (value.length > FIELD_LIMITS.profileImage.max) {
    return `URL ${label} maksimal ${FIELD_LIMITS.profileImage.max} karakter.`;
  }
  if (!SAFE_HTTPS_URL_REGEX.test(value)) {
    return `URL ${label} harus diawali dengan https://`;
  }
  return null;
}

/**
 * Mengubah tautan berbagi Google Drive (file/d/ID atau ?id=ID) menjadi URL
 * gambar langsung agar dapat langsung tampil di tag <img>.
 */
export function normalizeImageUrl(raw: string): string {
  const value = raw.trim();
  if (!value) return '';

  const fileMatch = value.match(/^https:\/\/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (fileMatch?.[1]) {
    return `https://drive.google.com/thumbnail?id=${fileMatch[1]}&sz=w1000`;
  }

  const openMatch = value.match(/^https:\/\/drive\.google\.com\/(?:open|uc)\?.*?(?:[?&]id=|id=)([a-zA-Z0-9_-]+)/);
  if (openMatch?.[1]) {
    return `https://drive.google.com/thumbnail?id=${openMatch[1]}&sz=w1000`;
  }

  return value;
}

export function formatIndonesianDateTime(
  value: { toDate?: () => Date } | null | undefined
): string {
  if (!value || typeof value.toDate !== 'function') return '—';
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(value.toDate());
}

export function mapFirebaseAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code)
      : '';

  switch (code) {
    case 'auth/invalid-email':
      return 'Format alamat email tidak valid.';
    case 'auth/user-disabled':
      return 'Akun ini telah dinonaktifkan oleh administrator.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Email atau password tidak sesuai. Silakan periksa kembali.';
    case 'auth/email-already-in-use':
      return 'Alamat email ini sudah terdaftar. Silakan gunakan halaman Masuk.';
    case 'auth/weak-password':
      return 'Password terlalu lemah. Gunakan minimal 8 karakter dengan huruf dan angka.';
    case 'auth/too-many-requests':
      return 'Terlalu banyak percobaan gagal. Tunggu beberapa saat lalu coba kembali.';
    case 'auth/network-request-failed':
      return 'Koneksi internet bermasalah. Periksa jaringan Anda lalu coba lagi.';
    case 'auth/operation-not-allowed':
      return 'Metode login ini belum diaktifkan di Firebase Console (Authentication → Sign-in method).';
    case 'auth/popup-blocked':
      return 'Jendela login Google diblokir oleh browser. Izinkan pop-up atau buka aplikasi di tab baru lalu coba lagi.';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Proses masuk dengan Google dibatalkan.';
    case 'auth/account-exists-with-different-credential':
      return 'Email ini sudah terdaftar dengan metode lain. Silakan masuk dengan Email/Password terlebih dahulu, lalu tekan "Verifikasi Instan via Google".';
    case 'auth/credential-already-in-use':
      return 'Akun Google ini sudah terhubung ke akun lain. Silakan keluar lalu gunakan tombol "Masuk dengan Google".';
    case 'auth/provider-already-linked':
      return 'Akun Google sudah terhubung. Tekan "Muat Ulang Status" untuk memperbarui akses.';
    default:
      if (error instanceof Error && error.message) {
        return error.message;
      }
      return 'Terjadi kesalahan saat memproses autentikasi. Silakan coba kembali.';
  }
}
