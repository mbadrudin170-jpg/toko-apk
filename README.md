# toko-apk

Aplikasi mobile untuk menemukan, melihat detail, mengelola, dan memasang berkas APK. Proyek dibangun dengan Expo SDK 58, React Native 0.88, TypeScript, dan Expo Router. Navigasi utama terdiri dari tiga tab: Beranda, Cari, dan Profil. Komponen UI, tema, state bersama, dan logger menggunakan Git submodule `shared_react_native`; aturan kerja AI dan konfigurasi pengembangan menggunakan submodule `docs`.

## Fitur saat ini

- **Beranda dan Cari:** menampilkan daftar APK dari Supabase, pencarian berdasarkan nama dan subnama, serta rata-rata bintang dari data ulasan.
- **Profil dan autentikasi:** login/pendaftaran email dan kata sandi melalui Supabase atau Google Sign-In; sesi Supabase disimpan menggunakan SecureStore.
- **Detail APK:** menampilkan informasi APK, galeri koleksi, dan ringkasan ulasan. Berkas APK dapat diunduh ke perangkat Android lalu dibuka melalui pemasang aplikasi sistem.
- **Form APK:** tambah atau ubah data APK, memilih sumber berkas lokal atau tautan GitHub Releases, memilih logo dan foto koleksi, serta mengambil ukuran berkas secara otomatis.
- **Profil pengembang:** melihat dan mengubah profil serta mengelola APK yang diunggah.
- **Pengaturan:** memilih tema Terang, Gelap, atau Otomatis.

Data APK, pengguna, koleksi, dan ulasan dibaca melalui repository Supabase dan dimuat oleh store saat aplikasi dimulai. Aksi tulis APK, pengguna, dan koleksi pada store terhubung ke repository masing-masing. Repository ulasan menyediakan fungsi CRUD, tetapi aksi tambah/hapus pada store ulasan saat ini masih mengubah state lokal; jangan menganggap semua operasi ulasan sudah tersimpan ke backend.

## Prasyarat

- Node.js 22 (lihat `.nvmrc`).
- npm.
- Git dengan akses baca ke repository privat `shared_react_native`.
- Proyek Supabase untuk data aplikasi dan autentikasi.

## Mengambil proyek

```bash
git clone https://github.com/mbadrudin170-jpg/toko-apk.git
cd toko-apk
git submodule update --init --recursive
npm ci
```

Submodule wajib tersedia sebelum menjalankan pemeriksaan atau aplikasi:

| Path                   | Repository                                                                                      | Isi                                                                           |
| ---------------------- | ----------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `docs/`                | [mbadrudin170-jpg/docs](https://github.com/mbadrudin170-jpg/docs)                               | Aturan, skill, command, konfigurasi Kilo/Cline, `AGENTS.md`, dan `MEMORI.md`. |
| `shared_react_native/` | [mbadrudin170-jpg/shared_react_native](https://github.com/mbadrudin170-jpg/shared_react_native) | Komponen UI, tema, store tema, dan logger bersama. Repository ini privat.     |

Kedua submodule melacak branch `main`, tetapi setiap checkout aplikasi menggunakan SHA submodule yang dipatok oleh commit induknya. Checkout rekursif membutuhkan token dengan izin baca ke repository privat `shared_react_native`.

## Konfigurasi lingkungan

Salin contoh konfigurasi:

```bash
cp .env.example .env
```

Isi variabel berikut:

| Variabel                           | Kegunaan                                                      |
| ---------------------------------- | ------------------------------------------------------------- |
| `EXPO_PUBLIC_SUPABASE_URL`         | URL proyek Supabase.                                          |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY`    | Anon/publishable key Supabase.                                |
| `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` | Web Client ID dari Google Cloud Console untuk Google Sign-In. |

Nilai Supabase dan Google dibaca saat aplikasi dikonfigurasi/dibangun. Untuk GitHub Actions, masukkan ketiga nilai tersebut sebagai **Actions Variables** pada pengaturan repository. Jangan gunakan Supabase `service_role` key di aplikasi; anon key hanya digunakan bersama Row Level Security yang dikonfigurasi dengan benar.

### Menyiapkan Supabase

Jalankan seluruh `supabase/schema.sql` sekali melalui Supabase Dashboard → SQL Editor pada proyek yang sama dengan URL di konfigurasi aplikasi. Skema membuat tabel:

- `pengguna`
- `apk`
- `koleksi`
- `ulasan`

Skema juga mengaktifkan Row Level Security (RLS), trigger `updated_at`, indeks, dan bucket Storage publik `apk-berkas` untuk berkas APK. Kebijakan yang ada mengizinkan pembacaan tabel untuk siapa saja dan mengizinkan penulisan bagi sesi yang telah terautentikasi. Kebijakan ini dibuat untuk pemakaian aplikasi pribadi; kebijakan belum membatasi setiap baris berdasarkan pemilik. Tinjau dan perketat kebijakan RLS sebelum aplikasi digunakan secara publik.

## Menjalankan dan memeriksa aplikasi

Untuk menjalankan Metro melalui tunnel (misalnya dari Cloud Shell ke perangkat Android):

```bash
npm start -- --tunnel
```

Perintah pemeriksaan yang tersedia:

| Perintah           | Kegunaan                                             |
| ------------------ | ---------------------------------------------------- |
| `npm run lint`     | Menjalankan ESLint melalui Expo CLI.                 |
| `npx tsc --noEmit` | Memeriksa tipe TypeScript tanpa menghasilkan berkas. |
| `npm test -- --ci` | Menjalankan tes Jest dalam mode CI.                  |

Tes berada di folder `test/`. Saat ini terdapat tes untuk baris APK, pencarian, Beranda, login, sesi, detail APK, detail APK pengembang, detail profil, form APK, profil, pengaturan, repository Supabase, dan pembacaan ukuran APK.

## Struktur aplikasi

| Path                            | Fungsi                                                                                                                                                                                                        |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/app/`                      | Layar Expo Router: tab `(tabs)/` (Beranda, Cari, Profil), `login`, `detail-apk`, `detail-apk-pengembang`, `detail-profil`, `form-apk`, `pengaturan`, `ubah-profil`, dan layar `dummy`.                        |
| `src/components/`               | Komponen aplikasi: `AppTabs` (navigasi tab native), `BarisApk`, `LabelBintang`, dan `AnimatedSplashOverlay`.                                                                                                  |
| `src/lib/`                      | Klien Supabase dan helper pembacaan/format ukuran APK dari byte atau URL.                                                                                                                                     |
| `src/repo/`                     | Repository Supabase untuk APK, pengguna, koleksi, dan ulasan; `baris-supabase.ts` memuat tipe database, skema Zod, validasi, serta helper bersama.                                                            |
| `src/store/`                    | Store Zustand untuk APK, pengguna, koleksi, ulasan, dan sesi login. Data daftar dimuat sekali saat aplikasi mulai; penanda muat terpisah dari panjang daftar agar respons kosong tetap dianggap sudah dimuat. |
| `src/dummy/`                    | Model dan data contoh untuk APK, kategori, koleksi, pengguna, dan ulasan.                                                                                                                                     |
| `src/assets.d.ts`               | Deklarasi tipe untuk aset gambar yang diimpor.                                                                                                                                                                |
| `plugins/`                      | Plugin konfigurasi Expo untuk ProGuard/R8, signing keystore Android, dan izin pemasangan APK.                                                                                                                 |
| `patches/`                      | Tambalan `patch-package` untuk dependensi native.                                                                                                                                                             |
| `supabase/`                     | Skema SQL dan SQL bantuan untuk Supabase.                                                                                                                                                                     |
| `test/`                         | Tes Jest komponen, layar, store, repository, dan helper.                                                                                                                                                      |
| `.github/workflows/`            | Workflow CI, build APK debug Android, dan release APK Android.                                                                                                                                                |
| `docs/`, `shared_react_native/` | Git submodule dokumentasi dan kode bersama.                                                                                                                                                                   |

## GitHub Actions dan build APK

Build APK dilakukan melalui GitHub Actions, bukan build lokal.

| Workflow                                      | Pemicu                                                                                                                                                                                                                                                                                        | Hasil                                                                                                                                    |
| --------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `android-debug.yml` — Build APK Debug Android | Dapat dijalankan manual melalui `workflow_dispatch`. Push ke `main` hanya menjalankannya bila perubahan cocok dengan filter kode native, Gradle, konfigurasi Expo/dependensi, plugin, atau patch yang tercantum di workflow; perubahan TS/TSX atau Markdown saja tidak memicu build otomatis. | Artefak `apk-debug-arm64`.                                                                                                               |
| `release.yml` — Release APK Android           | Saat GitHub Release diterbitkan atau dijalankan manual. Input `tag_name` bersifat opsional; tanpa tag saat dijalankan manual, workflow menggunakan tag `release-<run_id>`.                                                                                                                    | Artefak `apk-release-arm64` dan APK yang diunggah ke GitHub Release.                                                                     |
| `ci.yml` — CI                                 | Push ke `main`, pull request, atau pemicu manual. Push/PR yang hanya mengubah Markdown atau `docs/**` diabaikan.                                                                                                                                                                              | Menjalankan ESLint (`npm run lint`), tes Jest (`npm test -- --ci`), dan pemeriksaan tipe TypeScript (`npx tsc --noEmit`) secara paralel. |

Workflow build menggunakan Node.js 22, Java 17, Android SDK, dan arsitektur `arm64-v8a`. Aplikasi mengambil nilai Supabase dan Google dari Actions Variables.

### Secret yang diperlukan

Karena `shared_react_native` adalah repository privat, buat secret `SUBMODULE_TOKEN` berisi fine-grained personal access token dengan izin **Contents: Read-only** dan akses ke repository induk serta `shared_react_native`. Token ini digunakan saat checkout submodule rekursif oleh workflow.

Untuk mempertahankan identitas penandatangan APK release antar-build, buat tiga secret keystore berikut:

- `ANDROID_KEYSTORE_BASE64` — isi keystore dalam bentuk Base64.
- `ANDROID_KEYSTORE_PASSWORD` — kata sandi keystore.
- `ANDROID_KEY_PASSWORD` — kata sandi kunci dengan alias `tokoapk`.

Jika secret keystore belum dibuat, workflow tetap dapat memakai penandatanganan debug bawaan. Sidik jari sertifikatnya dapat berubah sehingga tidak cocok untuk pembaruan aplikasi yang harus mempertahankan identitas penandatanganan.

## Dokumentasi

- [Dokumentasi Expo](https://docs.expo.dev/)
- [Panduan Expo Router](https://docs.expo.dev/router/introduction)
- [Dokumentasi Supabase](https://supabase.com/docs)
- [Dokumentasi GitHub Actions](https://docs.github.com/actions)
