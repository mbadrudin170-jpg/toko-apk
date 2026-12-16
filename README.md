# toko-apk

Kerangka awal aplikasi mobile `toko-apk` yang dibangun dengan Expo (React Native) dan Expo Router. Aplikasi memakai tema, komponen, dan logger bersama dari submodule `shared_react_native`, serta aturan kerja AI dari submodule `docs`.

Aplikasi sudah mempunyai tiga tab (beranda, cari, dan profil) dengan daftar dan pencarian APK yang bekerja dari state lokal, login pengguna lokal dan Google Sign-In, detail APK dengan galeri koleksi, form tambah APK, ubah profil, dan pengaturan tema. Data APK, pengguna, koleksi, dan ulasan dimuat dari Supabase melalui lapisan repository per entitas di `src/repo/` dan disimpan di store Zustand; sesi login dan tema disimpan ke penyimpanan lokal. Jalankan `supabase/schema.sql` di Supabase Dashboard → SQL Editor untuk membuat tabel, RLS, dan bucket penyimpanan sebelum data asli dapat dimuat.

## Prasyarat

- Node.js 22 (versi sesuai berkas `.nvmrc`)
- Git, untuk mengambil submodule

## Memulai

```bash
git clone https://github.com/mbadrudin170-jpg/toko-apk.git
cd toko-apk
git submodule update --init --recursive
npm install
```

Submodule perlu diinisialisasi karena konfigurasi dan kode aplikasi bergantung padanya: aturan dan skill tersedia lewat symlink `.agents` ke submodule `docs`, konfigurasi ESLint adalah symlink ke `docs/react_expo/eslint.config.js`, dan komponen/tema bersama diimpor dari folder `shared_react_native`.

## Menjalankan aplikasi

Perintah yang tersedia di `package.json`:

| Perintah          | Fungsi                                               |
| ----------------- | ---------------------------------------------------- |
| `npm start`       | Menjalankan Metro (`expo start`)                     |
| `npm run android` | Metro dengan target Android (`expo start --android`) |
| `npm run ios`     | Metro dengan target iOS (`expo start --ios`)         |
| `npm run web`     | Metro dengan target web (`expo start --web`)         |
| `npm run lint`    | ESLint lewat `expo lint`                             |

Di lingkungan tanpa emulator, jangan menjalankan `expo start` biasa; gunakan tunnel atau development build sesuai aturan pada `AGENTS.md`.

## Struktur aplikasi

| Path                 | Fungsi                                                                                                                                                                                                             |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `src/app/`           | Layar dengan file-based routing Expo Router: tab beranda, cari, dan profil di `src/app/(tabs)/`, serta `login`, `detail-apk`, `detail-profil`, `form-apk`, `pengaturan`, dan `ubah-profil`                         |
| `src/components/`    | Komponen aplikasi, misalnya `AppTabs` (tab bawah `NativeTabs`), `BarisApk`, `LabelBintang`, dan `AnimatedSplashOverlay`                                                                                            |
| `src/constants/`     | Konstanta aplikasi, saat ini `theme.ts`                                                                                                                                                                            |
| `src/lib/`           | Klien Supabase (`supabase.ts`); CRUD datanya ada di `src/repo/` dan dipakai layar lewat store Zustand                                                                                                              |
| `src/repo/`          | Repository Supabase per entitas: `apk-repo.ts`, `pengguna-repo.ts`, `koleksi-repo.ts`, `ulasan-repo.ts`, plus berkas bersama `baris-supabase.ts` untuk skema Zod, tipe turunan `z.infer`, tipe tabel, dan pemetaan |
| `src/dummy/`         | Data dummy untuk pengembangan: APK, pengguna, koleksi, ulasan, dan kategori                                                                                                                                        |
| `src/store/`         | State global Zustand: `apk-store`, `pengguna-store`, `koleksi-store`, `ulasan-store`, dan `sesi-store`; sesi login disimpan ke AsyncStorage, empat store lain masih di memori                                      |
| `test/`              | Tes Jest untuk komponen dan store (`baris-apk`, `cari`, `index`, `login`, `sesi-store`, `detail-apk`, `form-apk`, `profil`, `detail-profil`, dan `pengaturan`)                                                     |
| `plugins/`           | Plugin konfigurasi Expo, misalnya `withProguardR8.js` untuk build release dan `withSigningKeystore.js` untuk penandatanganan keystore tetap                                                                        |
| `supabase/`          | Skema SQL database Supabase (`schema.sql`): empat tabel, RLS, dan trigger `updated_at`; jalankan sekali di SQL Editor dashboard                                                                                    |
| `scripts/`           | Skrip aplikasi, misalnya `reset-project.js`                                                                                                                                                                        |
| `.github/workflows/` | Workflow GitHub Actions: CI, build APK debug, dan release APK                                                                                                                                                      |

## Submodule

| Path                   | Repository                                                    | Fungsi                                                     |
| ---------------------- | ------------------------------------------------------------- | ---------------------------------------------------------- |
| `docs/`                | `https://github.com/mbadrudin170-jpg/docs.git`                | Aturan kerja, skill, command, `AGENTS.md`, dan `MEMORI.md` |
| `shared_react_native/` | `https://github.com/mbadrudin170-jpg/shared_react_native.git` | Komponen UI, tema, store tema, dan logger bersama          |

Keduanya terpasang pada branch `main`, sebagaimana tercatat di `.gitmodules`.

## Pemeriksaan kualitas

Perintah pemeriksaan statis yang tersedia di repository ini:

```bash
npx eslint
npx tsc --noEmit
npx jest
```

## Build APK

Build APK hanya dimulai sendiri oleh pengguna secara manual melalui halaman GitHub Actions:

- Workflow `Build APK Debug Android` (`.github/workflows/android-debug.yml`) menghasilkan artefak `apk-debug-arm64`.
- Workflow `Release APK Android` (`.github/workflows/release.yml`) menghasilkan artefak `apk-release-arm64`.
- Workflow `CI` (`.github/workflows/ci.yml`) berjalan pada push dan pull request ke branch `main`.

Penandatanganan APK memakai keystore tetap dari GitHub Secrets (variabel rahasia pada pengaturan repositori GitHub Actions) agar sidik jari SHA-1 untuk login Google stabil antar-build. Buat tiga secret berikut: `ANDROID_KEYSTORE_BASE64` (isi berkas keystore dalam bentuk base64, yaitu hasil encoding teks), `ANDROID_KEYSTORE_PASSWORD`, dan `ANDROID_KEY_PASSWORD`, dengan alias kunci `tokoapk`. Bila secret belum dibuat, build tetap berjalan dengan penandatanganan debug bawaan dan SHA-1 dapat berubah pada setiap build.

Jangan menjalankan build aplikasi secara lokal.

## Referensi

- [Dokumentasi Expo](https://docs.expo.dev/)
- [Panduan Expo Router](https://docs.expo.dev/router/introduction)
