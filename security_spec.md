# Spesifikasi Keamanan Firestore — Mading Digital SMPN 3 Gangga (Tahap 1)

## 1. Invarian Data

1. **Isolasi Data Pribadi (PII)**: Dokumen `/users/{userId}` memuat `email` dan `phone` dan hanya boleh dibaca oleh pemilik (`uid == request.auth.uid`) atau administrator tepercaya (`isAdmin()`). Operasi `list` pada `/users` hanya diizinkan bagi admin.
2. **Anti Eskalasi Role**: Pada saat pendaftaran (`create`), pengguna non-admin wajib memiliki `role == "PEMBACA"`, `accountStatus == "PENDING"`, `proposedRole` hanya salah satu dari `["PEMBINA", "PENGURUS", "PEMBACA"]`, serta `approvedAt`, `approvedBy`, `rejectionReason` bernilai `null`.
3. **Immutability**: `uid`, `createdAt`, `email`, `username`, dan `proposedRole` tidak dapat diubah oleh pengguna biasa setelah dibuat.
4. **Otoritas Admin Tepercaya**: Status admin tidak pernah dibaca dari payload client atau `users/{uid}.role` yang dapat dipalsukan. `isAdmin()` hanya memeriksa dokumen `/admins/{request.auth.uid}` (tanpa akses tulis dari client) atau email pemilik proyek yang terverifikasi (`request.auth.token.email_verified == true && request.auth.token.email == 'mursyidin66@admin.smp.belajar.id'`).
5. **Atomicity Registrasi**: Pembuatan profil `/users/{uid}` dan klaim `/usernames/{username}` dijalankan dalam satu batch atomik yang divalidasi dengan `existsAfter(...)`.
6. **Jejak Audit Tidak Dapat Diubah**: `/auditLogs/{logId}` hanya mengizinkan `create` dan `read` oleh admin; `update` dan `delete` selalu ditolak.
7. **Anti Shadow Field & Value Poisoning**: Seluruh `create` dan `update` wajib melewati fungsi helper `isValid[Entity](incoming())` dengan pembatasan `keys().hasAll(...)`, `keys().hasOnly(...)`, tipe data ketat, batas panjang string, serta `affectedKeys().hasOnly(...)`.

## 2. Daftar 12 Skenario Serangan ("Dirty Dozen")

| # | Skenario | Target | Hasil Wajib |
|---|----------|--------|-------------|
| 1 | Registrasi memilih `role: "ADMIN"` | `/users/{uid}` create | PERMISSION_DENIED |
| 2 | Registrasi langsung memilih `accountStatus: "ACTIVE"` | `/users/{uid}` create | PERMISSION_DENIED |
| 3 | Registrasi dengan `proposedRole: "ADMIN"` | `/users/{uid}` create | PERMISSION_DENIED |
| 4 | Pengguna menyisipkan shadow field `isVerified: true` | `/users/{uid}` create/update | PERMISSION_DENIED |
| 5 | Pengguna mengubah `role` sendiri menjadi `"ADMIN"` | `/users/{uid}` update | PERMISSION_DENIED |
| 6 | Pengguna mengubah `accountStatus` sendiri menjadi `"ACTIVE"` | `/users/{uid}` update | PERMISSION_DENIED |
| 7 | Pengguna membaca profil pengguna lain (PII leak) | `/users/{otherUid}` get | PERMISSION_DENIED |
| 8 | Pengguna non-admin melakukan query list seluruh user | `/users` list | PERMISSION_DENIED |
| 9 | Pengguna memalsukan email admin dengan `email_verified: false` | `/users` list / `/admins` | PERMISSION_DENIED |
| 10 | Pengguna menulis ke `/admins/{uid}` untuk mengangkat diri | `/admins/{uid}` create/update | PERMISSION_DENIED |
| 11 | Pengguna menyuntik string 100KB ke field `fullName` atau ID | `/users/{id}` write | PERMISSION_DENIED |
| 12 | Admin memodifikasi atau menghapus entri `/auditLogs/{id}` | `/auditLogs/{id}` update/delete | PERMISSION_DENIED |

## 3. Verifikasi

Semua 12 payload di atas ditolak oleh kondisi eksplisit di `firestore.rules`. Pemilik proyek disarankan tetap menjalankan pengujian emulator Firestore resmi sebelum membuka aplikasi secara luas.
