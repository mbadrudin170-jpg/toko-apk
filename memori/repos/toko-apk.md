# Memori Proyek toko-apk

> Diperbarui: 2026-12-17 05:09:58 WIB (Asia/Jakarta)

### Perbaikan Google Sign-In DEVELOPER_ERROR

Error `DEVELOPER_ERROR` terjadi di `src/app/login.tsx:221` saat `GoogleSignin.signIn()` dipanggil, meskipun `webClientId` sudah dikonfigurasi (`webClientIdDikonfigurasi: true`) dan layanan Google siap (`layananGoogleSiap: true`). Ini adalah error konfigurasi Google Cloud Console, bukan bug kode:

- OAuth client Android belum didaftarkan di Google Cloud Console dengan SHA-1 fingerprint sertifikat signing yang benar.
- Package name aplikasi tidak cocok dengan yang terdaftar di Google Cloud Console.
- Web Client ID (`EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`) tidak sesuai dengan OAuth client web yang dikonfigurasi.
- Layanan persetujuan OAuth (OAuth consent screen) belum dikonfigurasi di Google Cloud Console.

Perbaikan kode yang diterapkan pada `src/app/login.tsx`:
1. Ditambahkan `log.debug({ operasi: 'signInGoogle', webClientIdDikonfigurasi: ... })` sebelum `GoogleSignin.signIn()` di baris 177 untuk menangkap konfigurasi yang digunakan saat runtime.
2. Ditangkap `code` error dari objek kesalahan google-signin di catch block (baris 220-227) melalui type guard `punyaPropertiCode` sehingga `kodeKesalahan` tercatat dalam `log.error` untuk diagnosis DEVELOPER_ERROR di terminal Metro.
3. Pesan kepada pengguna tetap "Login Google gagal. Coba lagi nanti." tanpa perubahan.

Verifikasi non-build: `npx prettier --write` lalu `--check` bersih, `npx eslint src/app/login.tsx` lolos tanpa diagnostic, `npx tsc --noEmit` lolos tanpa error. Test login (`test/login.test.tsx`) sudah gagal sebelum perubahan ini (pre-existing), bukan disebabkan oleh perbaikan.

Untuk menyelesaikan DEVELOPER_ERROR sepenuhnya, pengguna harus:
1. Daftarkan OAuth client Android di Google Cloud Console dengan package `com.toko.apk` dan SHA-1 fingerprint keystore development yang digunakan build.
2. Pastikan Web Client ID di `.env` cocok dengan OAuth client web tipe "Web application" di Google Cloud Console.
3. Konfigurasikan layanan persetujuan OAuth di Google Cloud Console.
4. Build ulang APK development melalui GitHub Actions (`android-debug.yml`) dan uji login Google di perangkat.