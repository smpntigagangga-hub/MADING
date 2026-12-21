import type { Timestamp } from 'firebase/firestore';
import type { PaletteToken } from './content';

export interface AppSettings {
  appName: string;
  shortName: string;
  tagline: string;
  locationLabel: string;
  logoUrl: string;
  heroImageUrl: string;
  heroTitle: string;
  heroDescription: string;
  footerDescription: string;
  copyrightText: string;
  registrationOpen: boolean;
  showDemoNotice: boolean;
  showFeaturedSection: boolean;
  showCategoriesSection: boolean;
  showLatestSection: boolean;
  showCtaSection: boolean;
  announcementEnabled: boolean;
  announcementText: string;
  announcementImageUrl: string;
  updatedAt: Timestamp | null;
  updatedBy: string;
}

export type AppSettingsInput = Omit<AppSettings, 'updatedAt' | 'updatedBy'>;

export interface FirestoreCategory {
  id: string;
  slug: string;
  name: string;
  description: string;
  colorToken: PaletteToken;
  order: number;
}

export type ArticleStatus = 'DRAFT' | 'SUBMITTED' | 'PUBLISHED' | 'ARCHIVED';

export interface FirestoreArticle {
  id: string;
  title: string;
  summary: string;
  body: string;
  categorySlug: string;
  authorId: string;
  authorName: string;
  authorClass: string;
  coverImageUrl: string;
  featured: boolean;
  status: ArticleStatus;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export const PALETTE_OPTIONS: {
  token: PaletteToken;
  label: string;
  hex: string;
  softBgClass: string;
}[] = [
  { token: 'electric', label: 'Electric Blue', hex: '#1D4ED8', softBgClass: 'bg-[#1D4ED8]/10' },
  { token: 'sky', label: 'Sky Blue', hex: '#0EA5E9', softBgClass: 'bg-[#0EA5E9]/10' },
  { token: 'purple', label: 'Purple', hex: '#7C3AED', softBgClass: 'bg-[#7C3AED]/10' },
  { token: 'coral', label: 'Coral', hex: '#F43F5E', softBgClass: 'bg-[#F43F5E]/10' },
  { token: 'orange', label: 'Orange', hex: '#F97316', softBgClass: 'bg-[#F97316]/10' },
  { token: 'yellow', label: 'Yellow', hex: '#CA8A04', softBgClass: 'bg-[#FACC15]/20' },
  { token: 'mint', label: 'Mint Green', hex: '#10B981', softBgClass: 'bg-[#10B981]/10' },
  { token: 'navy', label: 'Navy Blue', hex: '#0B2545', softBgClass: 'bg-[#0B2545]/10' },
];

export const DEFAULT_APP_SETTINGS: AppSettingsInput = {
  appName: 'Mading Digital SMPN 3 Gangga',
  shortName: 'SMPN 3 Gangga',
  tagline: 'Ruang Kreativitas, Informasi, dan Inspirasi Sekolah.',
  locationLabel: 'Lombok Utara, Nusa Tenggara Barat',
  logoUrl: '',
  heroImageUrl: '',
  heroTitle: 'Mading Digital SMPN 3 Gangga',
  heroDescription:
    'Wadah kolaborasi redaksi siswa, pembina, dan warga sekolah untuk menampilkan berita, karya sastra, dokumentasi seni, eksperimen sains, serta catatan prestasi terkini.',
  footerDescription:
    'Mading Digital SMPN 3 Gangga adalah ruang kreativitas, informasi, dan inspirasi sekolah yang mempertemukan karya tulis, seni, sains, dan prestasi peserta didik.',
  copyrightText: '© 2026 SMPN 3 Gangga. Seluruh hak cipta dilindungi.',
  registrationOpen: true,
  showDemoNotice: false,
  showFeaturedSection: true,
  showCategoriesSection: true,
  showLatestSection: true,
  showCtaSection: true,
  announcementEnabled: false,
  announcementText: '',
  announcementImageUrl: '',
};
