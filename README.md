# toko-apk

Kerangka awal aplikasi mobile `toko-apk` yang dibangun dengan Expo (React Native) dan Expo Router. Aplikasi memakai tema, komponen, dan logger bersama dari submodule `shared_react_native`, serta aturan kerja AI dari submodule `docs`.

Pada tahap ini aplikasi masih berupa kerangka: dua tab (`index` dan `explore`) masih menampilkan teks contoh, dan data APK masih berupa data dummy di `src/dummy/apk-dummy.ts`.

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

| Perintah        | Fungsi                     |
| --------------- | -------------------------- |
| `npm start`     | Menjalankan Metro (`expo start`) |
| `npm run android` | Metro dengan target Android (`expo start --android`) |
| `npm run ios`   | Metro dengan target iOS (`expo start --ios`) |
| `npm run web`   | Metro dengan target web (`expo start --web`) |
| `npm run lint`  | ESLint lewat `expo lint`   |

Di lingkungan tanpa emulator, jangan menjalankan `expo start` biasa; gunakan tunnel atau development build sesuai aturan pada `AGENTS.md`.

## Struktur aplikasi

| Path                 | Fungsi                                                                 |
| -------------------- | ---------------------------------------------------------------------- |
| `src/app/`           | Layar dengan file-based routing Expo Router (`_layout.tsx`, `index.tsx`, `explore.tsx`) |
| `src/components/`    | Komponen aplikasi, misalnya `AppTabs` (tab bawah `NativeTabs`) dan `AnimatedSplashOverlay` |
| `src/constants/`     | Konstanta aplikasi, saat ini `theme.ts` |
| `src/dummy/`         | Data dummy untuk pengembangan (`apk-dummy.ts`: `id`, `nama`, dan `gambar`) |
| `src/store/`         | State global aplikasi (berkas `apk-store.ts` masih kosong) |
| `plugins/`           | Plugin konfigurasi Expo, misalnya `withProguardR8.js` untuk build release |
| `scripts/`           | Skrip aplikasi, misalnya `reset-project.js` |
| `.github/workflows/` | Workflow GitHub Actions: CI, build APK debug, dan release APK |

## Submodule

| Path                  | Repository                                             | Fungsi                                                        |
| --------------------- | ------------------------------------------------------ | ------------------------------------------------------------- |
| `docs/`               | `https://github.com/mbadrudin170-jpg/docs.git`        | Aturan kerja, skill, command, `AGENTS.md`, dan `MEMORI.md`   |
| `shared_react_native/` | `https://github.com/mbadrudin170-jpg/shared_react_native.git` | Komponen UI, tema, store tema, dan logger bersama          |

Keduanya terpasang pada branch `main`, sebagaimana tercatat di `.gitmodules`.

## Pemeriksaan kualitas

Perintah pemeriksaan statis yang tersedia di repository ini:

```bash
npx eslint
npx tsc --noEmit
```

## Build APK

Build APK hanya dimulai sendiri oleh pengguna secara manual melalui halaman GitHub Actions:

- Workflow `Build APK Debug Android` (`.github/workflows/android-debug.yml`) menghasilkan artefak `apk-debug-arm64`.
- Workflow `Release APK Android` (`.github/workflows/release.yml`) menghasilkan artefak `apk-release-arm64`.
- Workflow `CI` (`.github/workflows/ci.yml`) berjalan pada push dan pull request ke branch `main`.

Jangan menjalankan build aplikasi secara lokal.

## Referensi

- [Dokumentasi Expo](https://docs.expo.dev/)
- [Panduan Expo Router](https://docs.expo.dev/router/introduction)
