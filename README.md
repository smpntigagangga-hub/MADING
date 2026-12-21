# Mading Digital SMPN 3 Gangga — Dokumentasi Fondasi Tahap 1

> **Ruang Kreativitas, Informasi, dan Inspirasi Sekolah**

Aplikasi majalah dinding digital resmi **SMPN 3 Gangga** yang dibangun menggunakan React, TypeScript, Vite, Tailwind CSS, dan Firebase (Authentication, Cloud Firestore, serta persiapan Firebase Storage).

---

## 1. Status Integrasi Firebase

Aplikasi ini terhubung langsung ke proyek Firebase hasil provisi Google AI Studio melalui file `firebase-applet-config.json` (jangan mengubah nama database atau mengganti file dengan nilai placeholder).

- **Authentication**: Email/Password (wajib diaktifkan di Firebase Console — lihat langkah di bawah).
- **Cloud Firestore**: Database bernama sesuai `firestoreDatabaseId` di `firebase-applet-config.json`.
- **Firebase Storage**: Referensi bucket sudah disiapkan pada `src/services/firebase.ts` untuk fitur unggah media pada Tahap 2.
- **Security Rules**: Tersedia di `firestore.rules`.

---

## 2. Langkah Wajib di Firebase Console (Mengaktifkan Email/Password)

Provisi otomatis Google AI Studio mengaktifkan Google Sign-In secara default. Untuk mengaktifkan login & registrasi **Email/Password**:

1. Buka [Firebase Console](https://console.firebase.google.com/).
2. Pilih proyek Firebase yang tercantum di `firebase-applet-config.json` (`projectId`).
3. Buka menu **Authentication → Sign-in method**.
4. Klik **Email/Password**, aktifkan toggle **Enable**, lalu klik **Save**.
5. (Opsional namun sangat disarankan) Pastikan **Authorized domains** mencantumkan domain URL preview aplikasi Anda.

---

## 3. Cara Bootstrap Administrator Pertama Secara Aman

Sistem **tidak** menyediakan akun admin default dengan password bawaan, **tidak** mengizinkan siapa pun memilih role `ADMIN` di form registrasi, dan **tidak** otomatis menjadikan pendaftar pertama sebagai admin.

Untuk menetapkan administrator pertama secara aman:

1. **Email Pemilik Proyek Terverifikasi**:
   - Pada `firestore.rules`, email pemilik proyek (`mursyidin66@admin.smp.belajar.id`) hanya diakui sebagai admin jika **`request.auth.token.email_verified == true`**.
   - Daftarkan akun melalui halaman **Registrasi** (atau buat langsung di **Authentication → Users** lalu verifikasi emailnya), setelah itu login dan klik **Kirim Email Verifikasi** bila belum terverifikasi.
2. **Menambahkan Admin Melalui Koleksi `/admins/{uid}` (Lingkungan Tepercaya)**:
   - Buka **Firestore Database** di Firebase Console (pastikan memilih database dengan ID yang sama dengan `firestoreDatabaseId` pada `firebase-applet-config.json`).
   - Buat koleksi baru bernama **`admins`**.
   - Tambahkan dokumen dengan **Document ID** persis sama dengan **UID** pengguna dari menu **Authentication → Users**.
   - Isi field:
     - `uid` (`string`): sama dengan Document ID
     - `note` (`string`): contoh `"Administrator utama SMPN 3 Gangga"`
     - `grantedAt` (`timestamp`): waktu saat ini
   - Koleksi `admins` terkunci `allow create, update, delete: if false;` di `firestore.rules`, sehingga **tidak bisa** dimodifikasi dari browser atau aplikasi client.

---

## 4. Sistem Role & Status Akun

| Role | Hak Akses |
|------|-----------|
| `ADMIN` | Mengelola persetujuan akun, role, status akun, melihat audit log, dan akses penuh dashboard admin. |
| `PEMBINA` | Akses dashboard pembina jika `accountStatus == ACTIVE` (editorial review disiapkan di Tahap 2). |
| `PENGURUS` | Akses dashboard pengurus jika `accountStatus == ACTIVE` (pengiriman draf karya disiapkan di Tahap 2). |
| `PEMBACA` | Role awal standar bagi akun yang baru mendaftar sebelum disetujui admin. |

| Status Akun | Perilaku Setelah Login |
|-------------|------------------------|
| `PENDING` | Diarahkan ke halaman Menunggu Persetujuan (`/status`). Tidak dapat membuka dashboard. |
| `ACTIVE` | Diarahkan ke dashboard sesuai role (`/dashboard/admin`, `/dashboard/pembina`, `/dashboard/pengurus`). |
| `REJECTED` | Diarahkan ke halaman Status Akun dengan alasan penolakan dari admin (`/status`). |
| `DISABLED` | Akses ditolak dan diarahkan ke halaman pemberitahuan akun dinonaktifkan (`/status`). |

---

## 5. Struktur Proyek Modular

```text
src/
├── components/       # Header, Footer, BrandMark, ErrorBoundary, StatusPill, DashboardShell, DemoNotice
├── contexts/         # AuthContext (Firebase Auth + sinkronisasi profil Firestore)
├── hooks/            # useAuth
├── pages/            # HomePage, LoginPage, RegisterPage, AccountStatusPage, Dashboards
├── routes/           # ProtectedRoute (pembatasan autentikasi, status akun, dan role)
├── services/         # firebase.ts, authService.ts, userService.ts, firestoreError.ts
├── types/            # auth.ts, content.ts
└── utils/            # validation.ts, roleHelpers.ts, demoContent.ts
```

---

## 6. Mekanisme Pemulihan Registrasi

Jika pembuatan dokumen profil Firestore gagal setelah akun Firebase Authentication terbentuk:

1. Aplikasi tidak menampilkan pesan sukses palsu.
2. Aplikasi otomatis menghapus akun Authentication yang baru terbentuk (`deleteUser`) bila sesi masih valid agar tidak meninggalkan akun yatim (orphaned).
3. Pesan kesalahan teknis yang ramah pengguna ditampilkan dalam bahasa Indonesia agar pengguna dapat mencoba kembali setelah masalah selesai.

---

## 7. Catatan Konten Demo Tahap 1

Artikel, kategori visual, dan sorotan karya di halaman utama (`/`) diberi label eksplisit **DEMO** karena hanya berfungsi sebagai pratinjau desain visual Tahap 1 dan **bukan** data yang diklaim tersimpan di Firebase. Seluruh data akun, registrasi, login, status akun, persetujuan admin, dan log audit berjalan nyata menggunakan Firebase Authentication dan Cloud Firestore.
