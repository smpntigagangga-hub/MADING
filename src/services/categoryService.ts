import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import type { PaletteToken } from '@/src/types/content';
import type { FirestoreCategory } from '@/src/types/settings';
import { db } from './firebase';
import { handleFirestoreError, OperationType } from './firestoreError';

const SLUG_REGEX = /^[a-z0-9-]+$/;

export function slugifyCategory(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 48);
}

export async function listCategories(maxRows = 30): Promise<FirestoreCategory[]> {
  const path = 'categories';
  try {
    const q = query(collection(db, path), orderBy('order', 'asc'), limit(maxRows));
    const snap = await getDocs(q);
    return snap.docs.map((item) => ({
      id: item.id,
      ...(item.data() as Omit<FirestoreCategory, 'id'>),
    }));
  } catch (error) {
    console.warn('Gagal memuat kategori Firestore:', error);
    return [];
  }
}

export interface SaveCategoryInput {
  id?: string;
  name: string;
  slug: string;
  description: string;
  colorToken: PaletteToken;
  order: number;
}

export async function saveCategory(input: SaveCategoryInput): Promise<void> {
  const slug = slugifyCategory(input.slug || input.name);
  if (slug.length < 2 || slug.length > 48 || !SLUG_REGEX.test(slug)) {
    throw new Error('Slug kategori harus 2–48 karakter (huruf kecil, angka, tanda hubung).');
  }
  const name = input.name.trim();
  if (name.length < 2 || name.length > 64) {
    throw new Error('Nama kategori harus 2–64 karakter.');
  }
  const description = input.description.trim();
  if (description.length > 240) {
    throw new Error('Deskripsi kategori maksimal 240 karakter.');
  }
  const order = Math.max(0, Math.min(100, Math.round(Number(input.order) || 0)));
  const docId = input.id?.trim() || slug;

  const path = `categories/${docId}`;
  try {
    await setDoc(doc(db, 'categories', docId), {
      slug,
      name,
      description,
      colorToken: input.colorToken,
      order,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removeCategory(id: string): Promise<void> {
  const path = `categories/${id}`;
  try {
    await deleteDoc(doc(db, 'categories', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

const DEFAULT_SEED_CATEGORIES: Omit<FirestoreCategory, 'id'>[] = [
  {
    slug: 'berita-sekolah',
    name: 'Berita Sekolah',
    description: 'Liputan kegiatan, pengumuman penting, dan agenda bulanan SMPN 3 Gangga.',
    colorToken: 'electric',
    order: 1,
  },
  {
    slug: 'sains-inovasi',
    name: 'Sains & Inovasi',
    description: 'Eksperimen laboratorium, karya robotika, dan riset sederhana siswa.',
    colorToken: 'sky',
    order: 2,
  },
  {
    slug: 'seni-budaya',
    name: 'Seni & Budaya',
    description: 'Apresiasi lukisan, kriya lokal Lombok Utara, dan dokumentasi pentas seni.',
    colorToken: 'coral',
    order: 3,
  },
  {
    slug: 'pojok-literasi',
    name: 'Pojok Literasi',
    description: 'Cerpen, puisi, resensi buku, dan esai reflektif karya siswa.',
    colorToken: 'purple',
    order: 4,
  },
  {
    slug: 'prestasi',
    name: 'Prestasi & Olahraga',
    description: 'Catatan keberhasilan akademik, seni, serta kejuaraan olahraga pelajar.',
    colorToken: 'orange',
    order: 5,
  },
  {
    slug: 'opini-inspirasi',
    name: 'Opini & Inspirasi',
    description: 'Sudut pandang segar pelajar dan catatan pembina untuk komunitas sekolah.',
    colorToken: 'mint',
    order: 6,
  },
];

export async function seedDefaultCategories(): Promise<void> {
  const batch = writeBatch(db);
  for (const cat of DEFAULT_SEED_CATEGORIES) {
    batch.set(doc(db, 'categories', cat.slug), cat);
  }
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'categories');
  }
}
