# Hasil Audit Kode — toko-apk

**AUDIT PARSIAL.** Audit snapshot `main` pada commit `2126ced5f65d35c4a66526e2922a8a50f59840d3`, 17 Desember 2026. Audit ini memperbarui laporan sebelumnya yang mengacu pada commit `fe20b1003f1a7137af6b9e925cbc9c5734e2b0bd`. Source code aplikasi tidak diubah; hanya laporan ini yang diperbarui.

## 1. Metadata audit

| Item | Hasil |
|---|---|
| Repository | [mbadrudin170-jpg/toko-apk](https://github.com/mbadrudin170-jpg/toko-apk) |
| Branch / commit kode | `main` / `2126ced5f65d35c4a66526e2922a8a50f59840d3` |
| Stack | Expo SDK 58, React Native 0.88.2, React 19.3, TypeScript 6, Supabase JS 2, Zustand 5 |
| Inventaris Git | 109 blob terlacak, pohon tidak terpotong; 67 file kode/konfigurasi/SQL/workflow/tes |
| Submodule docs | `debb8b46d7c04875fc44875bb315e451ea385869` |
| Submodule shared_react_native | `7fcc62d7f28a104248f9b71814660c8489f3c68` |
| CI terbaru | [Run #180 / 50036929585](https://github.com/mbadrudin170-jpg/toko-apk/actions/runs/50036929585), 17 Desember 2026 |
| Commit penyimpanan laporan | Diisi setelah laporan tersimpan |

## 2. Ringkasan eksekutif

CI terbaru pada commit yang sama gagal: job ESLint gagal karena konfigurasi ESLint berupa symlink absolut yang menunjuk ke path Cloud Shell milik pengembang, sedangkan job Jest gagal dengan 7 suite dan 30 tes gagal. Job TypeScript berhasil. Temuan keamanan RLS yang tercatat pada laporan lama tidak lagi cocok dengan SQL saat ini: `schema.sql` terbaru sudah menggunakan kebijakan berbasis pemilik dan pembatasan kolom. Audit tetap parsial karena belum seluruh 67 file kode/konfigurasi dibaca secara menyeluruh dan isi submodule privat `shared_react_native` tidak dapat diperiksa.

## 3. Cakupan dan keterbatasan

Pohon Git diperiksa penuh dan tidak terpotong. File yang dibaca pada audit ini mencakup README, package/TypeScript/app configuration, workflow CI, sebagian besar layar utama, helper ukuran APK, repository dan store Supabase, serta SQL skema. Pemeriksaan mendalam belum mencakup seluruh komponen, seluruh tes, seluruh plugin, semua workflow build/release, dan semua pemanggil antar-modul.

Repository menggunakan submodule `docs` dan `shared_react_native`. SHA keduanya tercatat di atas. Kode `shared_react_native` tidak diaudit karena repository privat tidak tersedia untuk dibaca melalui koneksi saat ini. File `AGENTS.md`, `MEMORI.md`, dan folder aturan pada proyek merupakan symlink ke submodule `docs`; sumber aturan kanonik ditemukan, tetapi pembacaan lengkap semua file aturan dan indeks belum berhasil diverifikasi pada sesi ini. Direktori dependency, hasil build, dan aset biner tidak diaudit. Tidak ada build, tes lokal, lint lokal, atau migrasi SQL yang dijalankan.

## 4. Temuan terkonfirmasi

### P1-01 — Job ESLint CI gagal karena symlink konfigurasi absolut

**Lokasi dan bukti**

- [eslint.config.js](https://github.com/mbadrudin170-jpg/toko-apk/blob/2126ced5f65d35c4a66526e2922a8a50f59840d3/eslint.config.js) adalah symlink dengan target absolut `/home/thefarmercompanyba/toko-apk/docs/react_expo/eslint.config.js`.
- [Workflow CI](https://github.com/mbadrudin170-jpg/toko-apk/blob/2126ced5f65d35c4a66526e2922a8a50f59840d3/.github/workflows/ci.yml) menjalankan `npm run lint`.
- [Run CI terbaru](https://github.com/mbadrudin170-jpg/toko-apk/actions/runs/50036929585) memakai commit yang sama dan job `eslint` gagal. Log job menunjukkan Expo CLI mencoba membuat konfigurasi otomatis, kemudian gagal membuka `/home/runner/work/toko-apk/toko-apk/eslint.config.js` karena file target symlink tidak tersedia di runner.

**Dampak**

Lint tidak pernah mencapai pemeriksaan source code. Karena itu status job ini bukan bukti bahwa source lolos ESLint; pipeline CI selalu gagal pada tahap konfigurasi.

**Tindakan penerapan dan solusi lengkap**

Ganti target symlink `eslint.config.js` dari path absolut menjadi path relatif terhadap root repository. Dari root repository, target relatif yang sesuai adalah `docs/react_expo/eslint.config.js`.

```bash
rm eslint.config.js
ln -s docs/react_expo/eslint.config.js eslint.config.js
```

Perubahan ini hanya mengubah target symlink, bukan isi konfigurasi ESLint pada submodule. Setelah perubahan dilakukan, periksa target dengan `readlink eslint.config.js` dan pastikan file `docs/react_expo/eslint.config.js` tersedia pada checkout submodule. Jalankan ulang CI secara manual oleh pengguna; audit ini tidak memicu workflow.

**Verifikasi**

Belum diperbaiki atau diuji ulang. Bukti kegagalan berasal dari run CI terbaru yang sama dengan commit audit.

### P1-02 — Job Jest gagal pada 7 dari 13 suite

**Lokasi dan bukti**

- [Workflow CI](https://github.com/mbadrudin170-jpg/toko-apk/blob/2126ced5f65d35c4a66526e2922a8a50f59840d3/.github/workflows/ci.yml) menjalankan `npm test -- --ci`.
- [Run CI terbaru](https://github.com/mbadrudin170-jpg/toko-apk/actions/runs/50036929585) menunjukkan 7 suite gagal, 6 lulus; 30 tes gagal dan 50 lulus.
- Suite gagal: `test/detail-apk.test.tsx`, `test/repo/supabase-crud.test.ts`, `test/detail-apk-pengembang.test.tsx`, `test/login.test.tsx`, `test/profil.test.tsx`, `test/detail-profil.test.tsx`, dan `test/form-apk.test.tsx`.
- [src/app/form-apk.tsx:306-314](https://github.com/mbadrudin170-jpg/toko-apk/blob/2126ced5f65d35c4a66526e2922a8a50f59840d3/src/app/form-apk.tsx#L306-L314) menjalankan hook `useMemo`.
- [test/form-apk.test.tsx:399-410](https://github.com/mbadrudin170-jpg/toko-apk/blob/2126ced5f65d35c4a66526e2922a8a50f59840d3/test/form-apk.test.tsx#L399-L410) memanggil `FormApk()` secara langsung, bukan merender komponen melalui renderer React. Log CI menampilkan `Invalid hook call` dan `Cannot read properties of null (reading 'useMemo')`.
- Log run yang sama juga menunjukkan penyebab lain pada suite berbeda: properti `mono` tidak tersedia di tes detail APK, mock `useDialogKonfirmasiStore` tidak berupa fungsi pada tes profil, serta kegagalan pada repository CRUD dan login.

**Dampak**

Tes otomatis tidak dapat menjadi gerbang kualitas yang andal selama 30 tes gagal. Sebagian kegagalan mengarah pada cara tes memanggil komponen yang memakai hook, tetapi suite lain mempunyai kegagalan mock/kontrak tersendiri sehingga tidak boleh dianggap satu akar masalah.

**Solusi**

Belum ada kode solusi lengkap yang dapat diverifikasi untuk seluruh suite. Untuk tes Form APK, tes harus menggunakan renderer React yang kompatibel dengan versi proyek, bukan memanggil fungsi komponen langsung. Sebelum memberikan blok pengganti siap-terapkan, perlu membaca keseluruhan setup Jest, helper renderer, mock submodule, serta setiap tes yang gagal. Untuk suite lainnya perlu menelusuri kontrak komponen dan repository yang sebenarnya. Jangan mengubah source atau mock secara spekulatif.

**Verifikasi**

Run CI terbaru adalah satu-satunya run yang diperiksa sesuai aturan audit CI. Tes lokal tidak dijalankan.

### P2-01 — Store ulasan belum menyimpan perubahan ke Supabase

**Lokasi dan bukti**

- [src/repo/ulasan-repo.ts:68-149](https://github.com/mbadrudin170-jpg/toko-apk/blob/2126ced5f65d35c4a66526e2922a8a50f59840d3/src/repo/ulasan-repo.ts#L68-L149) menyediakan operasi baca, tambah, ubah, dan hapus ulasan pada Supabase.
- [src/store/ulasan-store.ts:45-65](https://github.com/mbadrudin170-jpg/toko-apk/blob/2126ced5f65d35c4a66526e2922a8a50f59840d3/src/store/ulasan-store.ts#L45-L65) menjalankan tambah/hapus hanya dengan memperbarui state Zustand; fungsi repository tidak dipanggil.
- README proyek juga menyatakan operasi tambah/hapus ulasan saat ini hanya mengubah state lokal.

**Dampak**

Ulasan baru atau penghapusan ulasan hilang setelah aplikasi dimulai ulang atau data dimuat ulang dari backend. Ini merupakan batas fungsi yang sudah didokumentasikan, bukan temuan keamanan.

**Solusi**

Jika ulasan memang harus persisten, ubah aksi store menjadi operasi asinkron yang memanggil `tambahUlasan`/`hapusUlasan` repository dan memperbarui state hanya setelah hasil backend berhasil. Kode lengkap belum diberikan karena alur UI, identitas pengguna aktif, dan penanganan kegagalan pada pemanggil belum ditelusuri menyeluruh.

## 5. Status temuan dari laporan sebelumnya

Laporan sebelumnya pada commit `fe20b1003f1a7137af6b9e925cbc9c5734e2b0bd` memuat temuan berikut. Status di bawah tidak berarti semuanya telah selesai; yang belum diperiksa ulang dipertahankan sebagai belum diverifikasi.

| ID lama | Temuan lama | Status pada snapshot ini |
|---|---|---|
| P1-01 | RLS tidak membatasi kepemilikan data dan objek Storage | **Perlu ditinjau ulang sebagai temuan lama.** SQL saat ini sudah memiliki policy berbasis pemilik untuk tabel dan path Storage; laporan lama tidak boleh dipakai untuk menyatakan SQL saat ini masih longgar. Belum diuji pada proyek Supabase aktif atau migrasi yang sudah terpasang. |
| P1-02 | Release dapat diterbitkan dengan penandatanganan debug | Belum diverifikasi ulang pada workflow release terbaru. |
| P2-01 | Symlink ESLint memakai path absolut dan gagal di runner | Dikonfirmasi ulang; lihat P1-01 di laporan ini. |
| P2-02 | Jest gagal | Dikonfirmasi ulang; lihat P1-02 di laporan ini. |
| P2-03 | Operasi koleksi massal dapat tersimpan sebagian | Belum diverifikasi ulang. |
| P2-04 | Unggah logo/foto memiliki masalah autentikasi, path, atau MIME | Belum diverifikasi ulang secara menyeluruh. |
| P3-01 | Tambah/hapus ulasan hanya mengubah state lokal | Dikonfirmasi ulang; lihat P2-01 di laporan ini. |
| P3-02 | `src/lib/supabase-repo.ts` kosong dan tidak ditemukan pemakainya | Belum diverifikasi ulang. |
| P3-03 | README tidak menjelaskan seluruh job CI | Belum diverifikasi ulang. |

## 6. Status CI terbaru

Hanya run CI paling baru pada branch `main` yang diperiksa; riwayat run sebelumnya tidak diperiksa.

| Item | Hasil |
|---|---|
| Workflow | `CI` — `.github/workflows/ci.yml` |
| Branch / run | `main` / [50036929585](https://github.com/mbadrudin170-jpg/toko-apk/actions/runs/50036929585) |
| Run number | 180 |
| Waktu | 2026-12-17 10:58:17 UTC |
| Status / conclusion | completed / failure |
| Head SHA | `2126ced5f65d35c4a66526e2922a8a50f59840d3` — sama dengan commit audit |
| ESLint | failure — symlink konfigurasi tidak ditemukan pada runner |
| Jest | failure — 7 suite gagal, 30 tes gagal |
| TypeScript | success — `npx tsc --noEmit` |
| Build APK | Tidak diperiksa sebagai CI; tidak ada workflow yang dipicu |

## 7. Kualitas struktur dan hal yang sudah baik

Pemisahan layar, komponen, repository, store, model dummy, SQL, dan tes sudah terlihat jelas. Repository data Supabase memakai skema Zod untuk memvalidasi data masuk; tipe dan helper database dikonsolidasikan pada `src/repo/baris-supabase.ts`. Tipe TypeScript `strict` aktif. SQL terbaru membatasi operasi tabel berdasarkan pemilik, membatasi kolom yang dapat ditulis, dan memisahkan hak unggah APK melalui `boleh_tambah_apk`. README juga mendokumentasikan keterbatasan persistensi ulasan dan kebutuhan memperketat kebijakan sebelum aplikasi digunakan publik.

## 8. Urutan perbaikan

1. Perbaiki symlink ESLint agar CI dapat memuat konfigurasi yang benar.
2. Perbaiki test harness dan mock untuk seluruh suite Jest yang gagal, satu per satu berdasarkan error aktual.
3. Putuskan apakah tambah/hapus ulasan memang harus persisten; jika ya, sambungkan store dengan repository.
4. Audit ulang workflow release/signing, operasi koleksi batch, unggah Storage, dan file kosong setelah seluruh file terkait dibaca.
5. Verifikasi kebijakan RLS pada proyek Supabase aktif dan pastikan skrip bantuan `supabase/pengguna.sql` tidak melemahkan kebijakan skema utama.

## 9. Status verifikasi dan keterbatasan

- Pemeriksaan pohon Git: selesai, 109 blob, tidak terpotong.
- Pemeriksaan kode: parsial; belum semua file dalam cakupan dibaca dan ditelusuri.
- CI terbaru: diperiksa pada run `50036929585` saja.
- TypeScript CI: berhasil pada commit audit.
- ESLint CI: gagal karena konfigurasi symlink.
- Jest CI: gagal, 7 suite dan 30 tes.
- Lint, tes, Prettier, build APK, tes perangkat, dan migrasi SQL lokal: tidak dijalankan.
- Tidak ada workflow yang dijalankan, diulang, atau dibatalkan oleh audit.
- Submodule privat `shared_react_native` tidak diaudit.
- Source code dan konfigurasi aplikasi tidak diubah.
