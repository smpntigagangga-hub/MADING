import { getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore, type Firestore } from 'firebase/firestore';
import { getStorage, type FirebaseStorage } from 'firebase/storage';
import firebaseConfig from '@/firebase-applet-config.json';

const hasValidConfig =
  Boolean(firebaseConfig.apiKey) &&
  Boolean(firebaseConfig.projectId) &&
  Boolean(firebaseConfig.firestoreDatabaseId);

if (!hasValidConfig) {
  throw new Error(
    'Konfigurasi Firebase pada firebase-applet-config.json belum lengkap. Aktifkan integrasi Firebase terlebih dahulu.'
  );
}

export const app: FirebaseApp =
  getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);

export const auth: Auth = getAuth(app);

// Gunakan firestoreDatabaseId secara eksplisit agar terhubung ke database hasil provisi AI Studio
export const db: Firestore = getFirestore(app, firebaseConfig.firestoreDatabaseId);

// Firebase Storage disiapkan untuk unggah gambar & media pada Tahap 2
export const storage: FirebaseStorage = getStorage(app);

export const firebaseProjectMeta = {
  projectId: firebaseConfig.projectId,
  databaseId: firebaseConfig.firestoreDatabaseId,
  storageBucket: firebaseConfig.storageBucket,
};

let connectionTested = false;

export async function testFirestoreConnection(): Promise<boolean> {
  if (connectionTested) return true;
  connectionTested = true;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.toLowerCase().includes('the client is offline')) {
      console.error('Koneksi Firestore offline. Periksa konfigurasi Firebase Anda.');
      return false;
    }
    // Permission denied pada dokumen dummy test/connection tetap membuktikan server Firestore aktif & terjangkau
    return true;
  }
}
