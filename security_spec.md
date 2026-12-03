# ClientVault — Spesifikasi Keamanan & Aturan Firestore (Phase 0)

## 1. Invarian Data
1. **Isolasi Kepemilikan Profil (`/users/{userId}`)**:
   - Dokumen profil hanya boleh dibaca (`get`) oleh pemilik dengan `request.auth.uid == userId`.
   - Operasi `list` pada koleksi `/users` ditolak sepenuhnya (`false`) untuk mencegah enumerasi akun dan kebocoran PII (email).
   - Pembuatan/pembaruan profil mewajibkan `email_verified == true` dan `uid` wajib cocok dengan `request.auth.uid`.
2. **Isolasi Kepemilikan File (`/users/{userId}/files/{fileId}`)**:
   - Dokumen file tidak dapat dibuat jika dokumen induk `/users/{userId}` belum ada (`exists(...)`).
   - `ownerId` wajib sama dengan `userId` dan `request.auth.uid` serta bersifat imutabel setelah pembuatan.
   - Operasi `list` wajib memeriksa `resource.data.ownerId == request.auth.uid` tanpa pemanggilan `get()`/`exists()` di dalam blok `list`.
   - `createdAt` dan `updatedAt` wajib divalidasi dengan `request.time`; `createdAt`, `id`, `ownerId`, `mimeType`, `size`, dan `storageKey` bersifat imutabel.
3. **Batas Volumetrik & Validasi ID**:
   - Semua ID dokumen dan `storageKey` wajib memenuhi `^[a-zA-Z0-9_\-]+$` dan panjang `<= 128`.
   - Ukuran file (`size`) wajib bertipe angka antara `0` hingga `20971520` (20 MB).

## 2. "Dirty Dozen" Payloads (12 Uji Penolakan Wajib)
1. **Unauthenticated Read/Write**: Membaca `/users/u1/files/f1` tanpa `request.auth` -> `PERMISSION_DENIED`.
2. **Cross-User Profile Read**: User `u2` membaca `/users/u1` -> `PERMISSION_DENIED`.
3. **User Enumeration List**: User `u1` memanggil `list` pada `/users` -> `PERMISSION_DENIED`.
4. **Cross-User File List**: User `u2` memanggil `list` pada `/users/u1/files` -> `PERMISSION_DENIED`.
5. **Identity Spoofing on Create**: User `u1` membuat `/users/u1/files/f1` dengan `ownerId: "u2"` -> `PERMISSION_DENIED`.
6. **Shadow / Ghost Field Injection**: User `u1` menyisipkan field tambahan `isAdmin: true` pada `/users/u1` -> `PERMISSION_DENIED`.
7. **Unverified Email Write**: User `u1` dengan `email_verified: false` mencoba menulis ke `/users/u1/files/f1` -> `PERMISSION_DENIED`.
8. **Path Variable Poisoning**: Membuat dokumen dengan ID `../etc/passwd` atau string 500 karakter -> `PERMISSION_DENIED`.
9. **Client Timestamp Forgery**: Mengirim `createdAt` mundur 1 tahun (bukan `request.time`) -> `PERMISSION_DENIED`.
10. **Immutable Field Mutation**: Mencoba mengubah `ownerId`, `storageKey`, atau `size` saat `update` -> `PERMISSION_DENIED`.
11. **Oversized File Metadata**: Mengirim `size: 999999999` (> 20 MB) atau `notes` 2000 karakter -> `PERMISSION_DENIED`.
12. **Orphaned File Write**: Mencoba membuat `/users/u1/files/f1` saat dokumen induk `/users/u1` belum ada -> `PERMISSION_DENIED`.
