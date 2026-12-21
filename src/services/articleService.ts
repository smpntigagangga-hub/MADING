import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import type { ArticleStatus, FirestoreArticle } from '@/src/types/settings';
import { normalizeImageUrl, validateOptionalPhotoUrl } from '@/src/utils/validation';
import { db } from './firebase';
import { handleFirestoreError, OperationType } from './firestoreError';

const SLUG_REGEX = /^[a-z0-9-]+$/;

export async function listPublishedArticles(maxRows = 30): Promise<FirestoreArticle[]> {
  try {
    const q = query(
      collection(db, 'articles'),
      where('status', '==', 'PUBLISHED'),
      limit(maxRows)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((item) => ({
        id: item.id,
        ...(item.data() as Omit<FirestoreArticle, 'id'>),
      }))
      .sort((a, b) => {
        const ta = a.createdAt?.toMillis?.() ?? 0;
        const tb = b.createdAt?.toMillis?.() ?? 0;
        return tb - ta;
      });
  } catch (error) {
    console.warn('Gagal memuat artikel publik Firestore:', error);
    return [];
  }
}

export async function listAllArticlesForAdmin(maxRows = 100): Promise<FirestoreArticle[]> {
  const path = 'articles';
  try {
    const q = query(collection(db, path), limit(maxRows));
    const snap = await getDocs(q);
    return snap.docs
      .map((item) => ({
        id: item.id,
        ...(item.data() as Omit<FirestoreArticle, 'id'>),
      }))
      .sort((a, b) => {
        const ta = a.updatedAt?.toMillis?.() ?? a.createdAt?.toMillis?.() ?? 0;
        const tb = b.updatedAt?.toMillis?.() ?? b.createdAt?.toMillis?.() ?? 0;
        return tb - ta;
      });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listArticlesForReview(maxRows = 100): Promise<FirestoreArticle[]> {
  return listAllArticlesForAdmin(maxRows);
}

export async function listArticlesByAuthor(
  authorId: string,
  maxRows = 60
): Promise<FirestoreArticle[]> {
  const path = 'articles';
  try {
    const q = query(
      collection(db, path),
      where('authorId', '==', authorId),
      limit(maxRows)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((item) => ({
        id: item.id,
        ...(item.data() as Omit<FirestoreArticle, 'id'>),
      }))
      .sort((a, b) => {
        const ta = a.updatedAt?.toMillis?.() ?? a.createdAt?.toMillis?.() ?? 0;
        const tb = b.updatedAt?.toMillis?.() ?? b.createdAt?.toMillis?.() ?? 0;
        return tb - ta;
      });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface SaveArticleInput {
  id?: string;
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
}

export async function saveArticle(input: SaveArticleInput): Promise<void> {
  const title = input.title.trim();
  const summary = input.summary.trim();
  const body = input.body.trim();
  const categorySlug = input.categorySlug.trim().toLowerCase();
  const authorName = input.authorName.trim();
  const authorClass = input.authorClass.trim();
  const coverImageUrl = normalizeImageUrl(input.coverImageUrl);

  if (title.length < 3 || title.length > 160) {
    throw new Error('Judul artikel harus 3–160 karakter.');
  }
  if (summary.length < 10 || summary.length > 360) {
    throw new Error('Ringkasan artikel harus 10–360 karakter.');
  }
  if (body.length > 5000) {
    throw new Error('Isi artikel maksimal 5.000 karakter.');
  }
  if (categorySlug.length < 2 || categorySlug.length > 48 || !SLUG_REGEX.test(categorySlug)) {
    throw new Error('Pilih kategori yang valid.');
  }
  if (authorName.length < 2 || authorName.length > 120) {
    throw new Error('Nama penulis harus 2–120 karakter.');
  }
  if (authorClass.length > 80) {
    throw new Error('Kelas / jabatan penulis maksimal 80 karakter.');
  }
  const coverErr = validateOptionalPhotoUrl(coverImageUrl, 'gambar sampul');
  if (coverErr) throw new Error(coverErr);

  if (input.id) {
    const path = `articles/${input.id}`;
    try {
      await updateDoc(doc(db, 'articles', input.id), {
        title,
        summary,
        body,
        categorySlug,
        authorId: input.authorId,
        authorName,
        authorClass,
        coverImageUrl,
        featured: Boolean(input.featured),
        status: input.status,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
    return;
  }

  const ref = doc(collection(db, 'articles'));
  try {
    await setDoc(ref, {
      title,
      summary,
      body,
      categorySlug,
      authorId: input.authorId,
      authorName,
      authorClass,
      coverImageUrl,
      featured: Boolean(input.featured),
      status: input.status,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `articles/${ref.id}`);
  }
}

export async function deleteArticle(id: string): Promise<void> {
  const path = `articles/${id}`;
  try {
    await deleteDoc(doc(db, 'articles', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
