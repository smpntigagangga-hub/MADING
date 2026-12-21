import {
  collection,
  doc,
  getDoc,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import {
  DEFAULT_APP_SETTINGS,
  type AppSettings,
  type AppSettingsInput,
} from '@/src/types/settings';
import {
  MAX_LOGO_DATA_URL_LENGTH,
  MAX_PHOTO_DATA_URL_LENGTH,
  normalizeImageUrl,
  validateOptionalLogoUrl,
  validateOptionalPhotoUrl,
} from '@/src/utils/validation';
import { db } from './firebase';
import { handleFirestoreError, OperationType } from './firestoreError';

const SETTINGS_DOC_PATH = 'settings/app';
const ALLOWED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB input sebelum kompresi otomatis

export async function getAppSettings(): Promise<AppSettingsInput> {
  try {
    const snap = await getDoc(doc(db, 'settings', 'app'));
    if (!snap.exists()) {
      return DEFAULT_APP_SETTINGS;
    }
    const data = snap.data() as Partial<AppSettings>;
    return {
      appName: data.appName || DEFAULT_APP_SETTINGS.appName,
      shortName: data.shortName || DEFAULT_APP_SETTINGS.shortName,
      tagline: data.tagline || DEFAULT_APP_SETTINGS.tagline,
      locationLabel: data.locationLabel || DEFAULT_APP_SETTINGS.locationLabel,
      logoUrl: typeof data.logoUrl === 'string' ? data.logoUrl : '',
      heroImageUrl: typeof data.heroImageUrl === 'string' ? data.heroImageUrl : '',
      heroTitle: data.heroTitle || DEFAULT_APP_SETTINGS.heroTitle,
      heroDescription: data.heroDescription || DEFAULT_APP_SETTINGS.heroDescription,
      footerDescription: data.footerDescription || DEFAULT_APP_SETTINGS.footerDescription,
      copyrightText: data.copyrightText || DEFAULT_APP_SETTINGS.copyrightText,
      registrationOpen:
        typeof data.registrationOpen === 'boolean'
          ? data.registrationOpen
          : DEFAULT_APP_SETTINGS.registrationOpen,
      showDemoNotice:
        typeof data.showDemoNotice === 'boolean'
          ? data.showDemoNotice
          : DEFAULT_APP_SETTINGS.showDemoNotice,
      showFeaturedSection:
        typeof data.showFeaturedSection === 'boolean'
          ? data.showFeaturedSection
          : DEFAULT_APP_SETTINGS.showFeaturedSection,
      showCategoriesSection:
        typeof data.showCategoriesSection === 'boolean'
          ? data.showCategoriesSection
          : DEFAULT_APP_SETTINGS.showCategoriesSection,
      showLatestSection:
        typeof data.showLatestSection === 'boolean'
          ? data.showLatestSection
          : DEFAULT_APP_SETTINGS.showLatestSection,
      showCtaSection:
        typeof data.showCtaSection === 'boolean'
          ? data.showCtaSection
          : DEFAULT_APP_SETTINGS.showCtaSection,
      announcementEnabled:
        typeof data.announcementEnabled === 'boolean'
          ? data.announcementEnabled
          : DEFAULT_APP_SETTINGS.announcementEnabled,
      announcementText:
        typeof data.announcementText === 'string' ? data.announcementText : '',
      announcementImageUrl:
        typeof data.announcementImageUrl === 'string' ? data.announcementImageUrl : '',
    };
  } catch (error) {
    console.warn('Menggunakan pengaturan tampilan bawaan:', error);
    return DEFAULT_APP_SETTINGS;
  }
}

export async function saveAppSettings(
  actorUid: string,
  input: AppSettingsInput
): Promise<void> {
  const normalizedLogoUrl = normalizeImageUrl(input.logoUrl);
  const normalizedHeroImageUrl = normalizeImageUrl(input.heroImageUrl);
  const normalizedAnnouncementImageUrl = normalizeImageUrl(input.announcementImageUrl);

  const logoErr = validateOptionalLogoUrl(normalizedLogoUrl);
  if (logoErr) throw new Error(logoErr);

  const heroImgErr = validateOptionalPhotoUrl(normalizedHeroImageUrl, 'gambar hero');
  if (heroImgErr) throw new Error(heroImgErr);

  const announcementImgErr = validateOptionalPhotoUrl(
    normalizedAnnouncementImageUrl,
    'foto/poster pengumuman'
  );
  if (announcementImgErr) throw new Error(announcementImgErr);

  if (input.appName.trim().length < 2 || input.appName.trim().length > 80) {
    throw new Error('Nama aplikasi harus 2–80 karakter.');
  }
  if (input.shortName.trim().length < 2 || input.shortName.trim().length > 36) {
    throw new Error('Nama singkat header harus 2–36 karakter.');
  }
  if (input.tagline.trim().length < 2 || input.tagline.trim().length > 160) {
    throw new Error('Tagline harus 2–160 karakter.');
  }
  if (input.heroTitle.trim().length < 2 || input.heroTitle.trim().length > 120) {
    throw new Error('Judul hero harus 2–120 karakter.');
  }
  if (input.heroDescription.trim().length < 10 || input.heroDescription.trim().length > 360) {
    throw new Error('Deskripsi hero harus 10–360 karakter.');
  }
  if (input.footerDescription.trim().length < 10 || input.footerDescription.trim().length > 320) {
    throw new Error('Deskripsi footer harus 10–320 karakter.');
  }
  if (input.copyrightText.trim().length < 4 || input.copyrightText.trim().length > 120) {
    throw new Error('Teks hak cipta harus 4–120 karakter.');
  }
  if (input.announcementText.trim().length > 240) {
    throw new Error('Teks pengumuman maksimal 240 karakter.');
  }

  const batch = writeBatch(db);
  batch.set(doc(db, 'settings', 'app'), {
    appName: input.appName.trim(),
    shortName: input.shortName.trim(),
    tagline: input.tagline.trim(),
    locationLabel: input.locationLabel.trim(),
    logoUrl: normalizedLogoUrl,
    heroImageUrl: normalizedHeroImageUrl,
    heroTitle: input.heroTitle.trim(),
    heroDescription: input.heroDescription.trim(),
    footerDescription: input.footerDescription.trim(),
    copyrightText: input.copyrightText.trim(),
    registrationOpen: Boolean(input.registrationOpen),
    showDemoNotice: Boolean(input.showDemoNotice),
    showFeaturedSection: Boolean(input.showFeaturedSection),
    showCategoriesSection: Boolean(input.showCategoriesSection),
    showLatestSection: Boolean(input.showLatestSection),
    showCtaSection: Boolean(input.showCtaSection),
    announcementEnabled: Boolean(input.announcementEnabled),
    announcementText: input.announcementText.trim(),
    announcementImageUrl: normalizedAnnouncementImageUrl,
    updatedAt: serverTimestamp(),
    updatedBy: actorUid,
  });

  batch.set(doc(collection(db, 'auditLogs')), {
    actorUid,
    targetUid: 'app',
    action: 'UPDATE_SETTINGS',
    previousRole: 'ADMIN',
    newRole: 'ADMIN',
    previousStatus: 'ACTIVE',
    newStatus: 'ACTIVE',
    reason: 'Memperbarui pengaturan tampilan, logo, atau fitur aplikasi.',
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, SETTINGS_DOC_PATH);
  }
}

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('File gambar tidak dapat dibaca. Pastikan file berupa gambar valid.'));
    };
    img.src = objectUrl;
  });
}

interface ImageOptimizeOptions {
  label: string;
  sizes: number[];
  qualities: number[];
  maxDataLength: number;
  preferJpeg?: boolean;
}

async function optimizeImageToDataUrl(
  file: File,
  options: ImageOptimizeOptions
): Promise<string> {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    throw new Error(`Format ${options.label} harus PNG, JPG, WEBP, atau SVG.`);
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error(`Ukuran file ${options.label} maksimal 5 MB.`);
  }

  const img = await loadImageFromFile(file);
  const targetMax = options.maxDataLength - 2000;

  for (const maxDim of options.sizes) {
    const srcW = img.naturalWidth || maxDim;
    const srcH = img.naturalHeight || maxDim;
    const scale = Math.min(1, maxDim / Math.max(srcW, srcH));
    const width = Math.max(1, Math.round(srcW * scale));
    const height = Math.max(1, Math.round(srcH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Browser tidak mendukung pemrosesan gambar kanvas.');
    }
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    // Utamakan WebP (ringan & tajam)
    for (const quality of options.qualities) {
      const webpUrl = canvas.toDataURL('image/webp', quality);
      if (
        webpUrl.startsWith('data:image/webp;base64,') &&
        webpUrl.length <= targetMax
      ) {
        return webpUrl;
      }
    }

    // Jika bukan foto besar, coba PNG agar transparansi tetap terjaga
    if (!options.preferJpeg) {
      const pngUrl = canvas.toDataURL('image/png');
      if (pngUrl.startsWith('data:image/png;base64,') && pngUrl.length <= targetMax) {
        return pngUrl;
      }
    }

    // Cadangan JPEG (dengan latar putih) agar selalu masuk batas ukuran aman
    ctx.globalCompositeOperation = 'destination-over';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
    for (const quality of options.qualities) {
      const jpgUrl = canvas.toDataURL('image/jpeg', quality);
      if (jpgUrl.startsWith('data:image/jpeg;base64,') && jpgUrl.length <= targetMax) {
        return jpgUrl;
      }
    }
  }

  throw new Error(
    `Ukuran ${options.label} terlalu besar setelah kompresi. Coba gunakan gambar lain atau tempel URL https://.`
  );
}

export async function uploadBrandingImage(
  file: File,
  folder: 'logo' | 'hero' | 'articles' | 'announcement' = 'logo'
): Promise<string> {
  if (folder === 'logo') {
    return optimizeImageToDataUrl(file, {
      label: 'logo',
      sizes: [192, 160, 128, 96],
      qualities: [0.85, 0.72, 0.58],
      maxDataLength: MAX_LOGO_DATA_URL_LENGTH,
      preferJpeg: false,
    });
  }

  if (folder === 'announcement') {
    return optimizeImageToDataUrl(file, {
      label: 'foto/poster pengumuman',
      sizes: [960, 800, 640, 480],
      qualities: [0.84, 0.72, 0.6, 0.48],
      maxDataLength: MAX_PHOTO_DATA_URL_LENGTH,
      preferJpeg: true,
    });
  }

  return optimizeImageToDataUrl(file, {
    label: folder === 'hero' ? 'gambar beranda' : 'foto sampul',
    sizes: [960, 800, 640, 480],
    qualities: [0.78, 0.65, 0.52, 0.42],
    maxDataLength: MAX_PHOTO_DATA_URL_LENGTH,
    preferJpeg: true,
  });
}

export async function uploadAppLogo(file: File): Promise<string> {
  return uploadBrandingImage(file, 'logo');
}
