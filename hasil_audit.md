# Hasil Audit Kode

**Repository:** `mbadrudin170-jpg/toko-apk`  
**Branch:** `main`  
**Commit yang diaudit:** `1e3d11426db2032c3960d379f73fdd70e053b0a7`  
**Tanggal audit:** 21 Desember 2026

## Ringkasan

Ditemukan **3 masalah prioritas tinggi** dan **5 masalah prioritas sedang**. Masalah paling berdampak adalah kolom `versi` yang nullable di database tetapi tidak diterima validator, path unggah APK yang tidak sesuai kebijakan Supabase Storage, dan workflow release yang belum mewajibkan secret signing lengkap.

CI terbaru lulus pada ESLint dan TypeScript, tetapi gagal pada Jest. Tidak ada perubahan kode aplikasi, konfigurasi workflow, atau database yang dilakukan selama audit.

## Temuan prioritas tinggi

### 1. Kolom `versi` nullable di database, tetapi tidak diterima validator

**Lokasi:**
- `supabase/schema.sql:49,104-107`
- `src/repo/baris-supabase.ts:147-155,237-265`
- `src/app/form-apk.tsx:779-793`

Database mengizinkan kolom `versi` bernilai `NULL`, sedangkan skema Zod hanya menerima string atau nilai yang tidak disediakan. Form tambah APK juga tidak mengirim nilai versi sehingga database dapat menyimpan `NULL`. Ketika data dibaca kembali, baris yang tidak lolos validasi dibuang dari hasil pemuatan.

**Dampak:** APK yang berhasil disimpan dapat tidak muncul kembali di aplikasi.

**Arah perbaikan:** selaraskan skema Zod dengan nullable database, misalnya menerima `z.string().nullable().optional()`, lalu normalisasikan `null` menjadi nilai domain yang konsisten. Tambahkan tes untuk baris dengan versi `NULL`.

### 2. Path unggah APK tidak sesuai kebijakan Supabase Storage

**Lokasi:**
- `src/app/form-apk.tsx:530-534`
- `supabase/schema.sql:125-130`

Kode membentuk path berkas hanya menggunakan ID APK, sedangkan kebijakan Storage memeriksa bahwa folder pertama pada path adalah ID pengguna yang sedang terautentikasi.

**Dampak:** unggahan APK dapat ditolak oleh RLS Storage.

**Arah perbaikan:** bentuk path dengan pola `<id_pengguna>/<id_apk>.apk` dan pastikan aturan baca, unggah, serta hapus memakai struktur path yang sama.

### 3. Workflow release tidak mewajibkan secret signing lengkap

**Lokasi:**
- `.github/workflows/release.yml:72-103`
- `plugins/withSigningKeystore.js:36-49`

Plugin signing melewati konfigurasi ketika environment signing tidak lengkap. Workflow juga masih dapat melanjutkan proses build ketika secret keystore tidak tersedia.

**Dampak:** artefak release dapat terbangun tanpa konfigurasi signing produksi yang diharapkan. Identitas sertifikat APK hasil build belum dibuktikan melalui pemeriksaan artefak pada audit ini.

**Arah perbaikan:** gagalkan workflow sebelum prebuild/build jika salah satu secret wajib kosong. Setelah build, verifikasi sertifikat APK/AAB sebelum artefak dipublikasikan.

## Temuan prioritas sedang

### 4. Penghitung unduhan belum berjalan melalui alur unduh

**Lokasi:**
- `src/repo/apk-repo.ts:177-200`
- `src/app/detail-apk.tsx:882-918`
- `supabase/schema.sql:270-274`

Implementasi menggunakan `klien.raw()`, yang bukan API query builder Supabase JS yang digunakan pada repository ini. Fungsi pencatatan unduhan juga belum dipanggil dari alur unduh/pemasangan. Selain itu, kebijakan UPDATE pada tabel APK membatasi perubahan pada pemilik APK, sehingga pengguna umum tidak dapat menaikkan penghitung melalui UPDATE biasa.

**Dampak:** jumlah unduhan tidak bertambah sebagaimana diharapkan.

**Arah perbaikan:** gunakan fungsi PostgreSQL yang dipanggil melalui `supabase.rpc()` untuk increment atomik, dengan validasi akses yang aman. Panggil fungsi setelah unduhan berhasil sesuai definisi metrik yang dipilih.

### 5. Foto profil menyimpan URI lokal, bukan berkas yang dapat diakses lintas perangkat

**Lokasi:**
- `src/app/ubah-profil.tsx:45-55,98-105`
- `src/repo/pengguna-repo.ts:93-112`

URI hasil ImagePicker diteruskan ke pembaruan kolom `pengguna.gambar` tanpa alur unggah berkas ke Supabase Storage.

**Dampak:** nilai URI lokal perangkat tidak menjadi URL foto yang dapat digunakan pengguna lain atau perangkat lain.

**Arah perbaikan:** unggah foto ke bucket Storage, simpan URL/path remote pada profil, dan tangani penggantian serta penghapusan foto lama.

### 6. Perubahan APK dan koleksi tidak atomik

**Lokasi:**
- `src/app/form-apk.tsx:676-690,785-799`
- `src/store/koleksi-store.ts:81-98,121-139`

Pada proses edit, koleksi lama dihapus sebelum foto koleksi baru dipastikan berhasil disimpan. Pada proses tambah, data APK dapat tersimpan sebelum seluruh foto koleksi selesai diunggah. Operasi paralel melalui `Promise.all` juga dapat meninggalkan sebagian operasi yang sudah berhasil ketika operasi lain gagal.

**Dampak:** metadata dan objek Storage dapat berada dalam keadaan tidak konsisten setelah kegagalan di tengah proses.

**Arah perbaikan:** unggah dan validasi berkas pengganti terlebih dahulu, lakukan perubahan metadata setelah prasyarat berhasil, lalu hapus objek lama. Sediakan kompensasi/cleanup untuk operasi parsial; transaksi database saja tidak mencakup operasi Storage.

### 7. Menu “Apk Terinstall” menampilkan katalog, bukan daftar aplikasi yang terpasang

**Lokasi:**
- `src/app/(tabs)/profil.tsx:183-196`
- `src/app/pembaruan-apk.tsx:116-151,233-238`

Menu tersebut membuka layar pembaruan yang mengambil data katalog APK. Pemeriksaan versi membandingkan data versi dengan tag pada URL yang tersimpan, bukan memeriksa versi aplikasi yang benar-benar terpasang pada perangkat atau mencari rilis terbaru dari GitHub.

**Dampak:** nama menu dan fungsi yang dijalankan tidak sesuai; status pembaruan aplikasi terpasang tidak dapat dipastikan dari alur ini.

**Arah perbaikan:** tentukan apakah fitur ini merupakan katalog pembaruan atau daftar aplikasi terpasang. Jika untuk aplikasi terpasang, gunakan sumber informasi paket native yang sesuai dan bandingkan versi terpasang dengan versi rilis yang terverifikasi.

### 8. Sebagian pembuatan policy SQL belum idempotent

**Lokasi:** `supabase/schema.sql:121-138,151-168,186-212,249-274`

Beberapa policy dibuat dengan `CREATE POLICY` tanpa penghapusan policy bernama sama terlebih dahulu. Menjalankan ulang keseluruhan schema pada database yang sudah memiliki policy tersebut dapat berhenti karena nama policy sudah ada.

**Dampak:** penerapan ulang schema tidak selalu dapat diselesaikan dari awal sampai akhir.

**Arah perbaikan:** tambahkan `DROP POLICY IF EXISTS` untuk setiap policy yang memang dikelola oleh file schema sebelum `CREATE POLICY`, atau pisahkan perubahan menjadi migration yang berurutan.

## Hasil CI terbaru

**Run:** [GitHub Actions #207](https://github.com/mbadrudin170-jpg/toko-apk/actions/runs/50654234866)  
**Commit:** `1e3d11426db2032c3960d379f73fdd70e053b0a7`

| Pemeriksaan | Hasil |
|---|---|
| ESLint | Lulus |
| TypeScript | Lulus |
| Jest | Gagal |

Jest melaporkan 8 dari 16 test suite gagal dan 32 dari 121 tes gagal. Kegagalan yang terlihat pada log mencakup pemanggilan React Hooks di luar renderer, mock komponen yang tidak sesuai, dan error `PlatformLocalStorage`. Log run ini menjadi dasar status CI; hasil dari run sebelumnya tidak digunakan.

## Submodule dan batas cakupan

| Submodule | SHA yang tercatat di repository |
|---|---|
| `docs` | `67fa690f43964e46495ada52a2b20305c3738cba` |
| `shared_react_native` | `7fcc62d7f28a104248f9b71814660c8489f3c68d` |

Aturan proyek, skill audit, dokumentasi, dan memori repository pada submodule `docs` dibaca sebagai pedoman audit. README dan ekspor utama submodule `shared_react_native` diperiksa untuk memastikan kontrak integrasinya; seluruh implementasi submodule tersebut bukan sasaran audit kode aplikasi ini. Folder `referensi_github/` tidak ditemukan pada snapshot yang diaudit.

Audit menggunakan pembacaan source/configuration dan log CI GitHub. Build lokal, tes lokal, perubahan database, serta pemicu workflow tidak dilakukan. Inventaris snapshot mencatat 113 file keseluruhan dan 61 file source/test/SQL untuk cakupan aplikasi; tidak semua file tersebut ditelaah baris demi baris. Temuan di atas adalah masalah yang dapat ditunjuk pada implementasi yang diperiksa, bukan klaim bahwa seluruh kemungkinan bug telah ditemukan.

## Urutan tindak lanjut yang disarankan

1. Selaraskan validator kolom `versi` dengan nullable database.
2. Samakan struktur path unggah APK dengan kebijakan Storage.
3. Wajibkan secret signing dan verifikasi sertifikat pada workflow release.
4. Perbaiki Jest sampai seluruh suite lulus.
5. Perbaiki penghitung unduhan melalui RPC yang aman.
6. Benahi unggah foto profil dan konsistensi penyimpanan koleksi.
7. Tegaskan fungsi menu pembaruan aplikasi terpasang.
8. Jadikan schema/migration SQL aman untuk penerapan berulang.
