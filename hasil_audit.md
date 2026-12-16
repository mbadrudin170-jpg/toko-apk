# Hasil Audit Repository toko-apk

**Tanggal pemeriksaan:** 17 Desember 2026  
**Repository:** mbadrudin170-jpg/toko-apk  
**Branch:** main  
**Commit yang diperiksa:** e1b3423f31378f2578cc394c2ddb727a96ea8e0e  
**Commit pembanding audit sebelumnya:** 97d380c8f9b8088a92a391cbac3e29c6598e0efd

## Ringkasan

Audit menemukan beberapa masalah yang perlu diprioritaskan sebelum aplikasi digunakan oleh banyak pengguna atau dipublikasikan. Risiko paling penting adalah alur unggah APK ke Supabase Storage yang menggunakan kredensial autentikasi yang tidak sesuai dengan kebijakan RLS, serta kemungkinan penghapusan seluruh foto koleksi lama ketika formulir edit dibuka sebelum data koleksi selesai dimuat.

Kebijakan RLS saat ini juga belum membatasi perubahan data berdasarkan pemilik baris. README menyatakan kebijakan tersebut memang disiapkan untuk aplikasi pribadi, sehingga temuan ini bukan berarti deployment pribadi yang hanya digunakan satu orang pasti terekspos ke publik. Namun, kebijakan itu harus diperketat sebelum aplikasi dipakai multi-pengguna atau dipublikasikan.

Masalah lain mencakup penyimpanan URI lokal gambar ke database, penghapusan foto profil yang tidak tersimpan, race condition saat membuat profil setelah login, status unduhan yang dapat tertinggal, ukuran APK dari URL lama yang dapat menimpa hasil URL baru, dan ketidaksesuaian sejumlah tes dengan implementasi layar saat ini.

## Cakupan dan batas pemeriksaan

Pemeriksaan dilakukan pada repository root, struktur seluruh 126 path yang tercatat pada tree commit, konfigurasi aplikasi, alur form dan detail APK, store, repository Supabase, skema SQL, pengujian, serta workflow CI. Penelusuran difokuskan pada alur yang berhubungan dengan autentikasi, penyimpanan, pengelolaan foto, unduhan, dan validasi.

Folder referensi_github tidak ditemukan pada root repository, sehingga tidak ada kode referensi lokal yang dapat dibandingkan. Submodule docs diperiksa pada pointer 869df2b8f2a5481cba967dc7ad33c636c07e7bf6. Submodule shared_react_native dipatok pada f77dcc894142ea65eda1f9c6f53d63347ae8a03a, tetapi isi privatnya tidak dapat diaudit dalam pemeriksaan ini. Temuan yang bergantung pada implementasi internal submodule tersebut dinyatakan di luar cakupan.

Sesudah snapshot audit sebelumnya, perbandingan commit menunjukkan dua commit tambahan. Perubahan kode aplikasi yang terlihat hanya perapian penyajian informasi pada src/app/detail-apk-pengembang.tsx:101-160 dan penyesuaian gaya di src/app/detail-apk-pengembang.tsx:243-278; mock komponen Row ditambahkan pada test/detail-apk-pengembang.test.tsx:48-54. Perubahan tersebut tidak memperbaiki temuan utama audit sebelumnya.

## Temuan prioritas tinggi

### 1. Unggah APK ke Supabase Storage berpotensi selalu ditolak

Lokasi:
- src/app/form-apk.tsx:292-334
- src/app/form-apk.tsx:313-323
- src/lib/supabase.ts:7-10
- supabase/schema.sql:111-125

Unggah berkas APK melalui REST Storage mengisi header Authorization menggunakan anon key dari EXPO_PUBLIC_SUPABASE_ANON_KEY. Anon key bukan access token sesi pengguna yang sudah login, sehingga auth.uid() tidak terisi sebagai identitas pengguna. Sementara itu, kebijakan INSERT Storage mensyaratkan auth.uid() IS NOT NULL. Dengan demikian, unggahan APK akan ditolak oleh RLS ketika tidak ada token sesi pengguna yang sah.

Permintaan REST tersebut juga tidak mengirim header apikey. Dokumentasi Supabase untuk unggah Storage mensyaratkan API key pada apikey dan token akses pengguna pada Authorization. Kedua header memiliki fungsi berbeda; mengganti Authorization menjadi token pengguna saja belum menggantikan kebutuhan apikey.

Unggah logo mempunyai sebagian perbaikan karena mengambil access token dari sesi pada src/app/form-apk.tsx:355-362. Namun, alur tersebut belum menghentikan unggah ketika token kosong pada src/app/form-apk.tsx:355-357 dan masih tidak mengirim apikey pada src/app/form-apk.tsx:361-365. Content-Type juga selalu ditetapkan image/png pada src/app/form-apk.tsx:352-364, sehingga file JPEG atau WebP berisiko tersimpan dengan metadata MIME yang salah.

**Dampak:** pengguna dapat gagal mengunggah APK atau logo walaupun formulir dan file lokal terlihat valid.

**Perbaikan yang disarankan:** gunakan API unggah Supabase yang sesuai atau lengkapi request REST dengan apikey dan access token sesi yang benar. Hentikan proses jika sesi tidak tersedia. Tentukan MIME type dari file aktual. Untuk APK yang ukurannya besar, evaluasi unggah resumable sesuai rekomendasi Supabase.

### 2. Race condition pemuatan koleksi dapat menghapus semua foto lama saat edit APK

Lokasi:
- src/app/_layout.tsx:39-46
- src/store/koleksi-store.ts:26-51
- src/app/form-apk.tsx:75-80
- src/app/form-apk.tsx:122-124
- src/app/form-apk.tsx:490-505

Layout root memulai pemuatan koleksi secara asynchronous, tetapi pengguna dapat membuka formulir sebelum proses itu selesai. Store koleksi dimulai dengan daftar kosong dan penanda sudahDimuatKoleksi bernilai false. Ketika pengambilan gagal, store hanya mencatat galat dan penanda tetap false; keadaan gagal belum dibedakan dengan keadaan belum selesai.

Pada formulir edit, daftarFotoLama diinisialisasi satu kali dari koleksiAsliApk. Jika formulir terpasang ketika store masih kosong, state lokal itu tetap kosong walaupun data koleksi kemudian berhasil dimuat. Saat simpan, kode membandingkan koleksi asli dengan daftar ID koleksi yang dipertahankan. Snapshot awal yang kosong dapat membuat seluruh foto lama dianggap tidak dipertahankan dan masuk ke jalur penghapusan.

**Dampak:** penyimpanan perubahan APK berpotensi menghapus semua foto koleksi yang sebelumnya sudah tersimpan.

**Perbaikan yang disarankan:** bedakan status loading, berhasil kosong, berhasil berisi, dan gagal. Form edit serta tombol Simpan harus dinonaktifkan sampai koleksi selesai dimuat dengan sukses. Inisialisasi data foto lama setelah data berhasil tersedia, bukan hanya saat komponen pertama kali dipasang.

### 3. Kebijakan RLS belum membatasi akses berdasarkan pemilik data

Lokasi:
- supabase/schema.sql:111-152
- supabase/schema.sql:169-183
- supabase/schema.sql:190-204
- supabase/schema.sql:211-225
- supabase/schema.sql:232-245
- README.md:68

Kebijakan INSERT, UPDATE, dan DELETE pada tabel pengguna, APK, koleksi, dan ulasan pada dasarnya memeriksa apakah auth.uid() tidak null. Kebijakan Storage untuk operasi tulis juga hanya mensyaratkan pengguna sudah login. Tidak ada pemeriksaan bahwa identitas pengguna yang sedang login adalah pemilik baris atau objek Storage yang sedang diubah.

Dengan akun Supabase yang sudah login, pengguna lain berpotensi mengubah atau menghapus data milik akun lain apabila dapat menentukan ID baris atau path objek yang dituju. Pengaturan profil seperti boleh_tambah_apk juga termasuk data yang dapat terdampak.

README.md:68 menyebutkan kebijakan ini memang ditujukan untuk aplikasi pribadi dan perlu diperketat sebelum digunakan secara publik. Oleh sebab itu tingkat risikonya bergantung pada model penggunaan: untuk instalasi pribadi satu pengguna, ini merupakan batasan yang sudah diketahui; untuk aplikasi multi-pengguna atau publik, ini merupakan masalah keamanan berprioritas tinggi.

**Perbaikan yang disarankan:** tetapkan aturan kepemilikan untuk setiap tabel dan bucket. Kaitkan operasi tulis dengan auth.uid() serta kolom pemilik yang sesuai. Uji kebijakan SELECT, INSERT, UPDATE, dan DELETE menggunakan setidaknya dua akun berbeda. Jangan menganggap anon key rahasia; RLS dan constraint adalah batas keamanan utama.

## Temuan prioritas menengah

### 4. URI gambar lokal disimpan ke database, bukan diunggah ke Storage

Lokasi:
- src/app/form-apk.tsx:430-445
- src/app/ubah-profil.tsx:65-90
- src/app/ubah-profil.tsx:44-55
- supabase/schema.sql:100-152

Foto koleksi disimpan melalui tambahKoleksi menggunakan URI lokal hasil pemilih gambar. Foto profil juga diambil dari ImagePicker lalu dikirim langsung ke repository pengguna. Skema Storage saat ini hanya mendefinisikan bucket apk-berkas dan logo-apk; tidak ada bucket khusus untuk foto koleksi atau foto profil.

URI file:// atau content:// menunjuk ke penyimpanan perangkat asal dan tidak dapat diasumsikan tersedia di perangkat lain. Ketika aplikasi dibuka pada perangkat berbeda, gambar dapat gagal dimuat.

**Perbaikan yang disarankan:** unggah gambar ke bucket Storage yang sesuai, lalu simpan URL publik atau URL bertanda tangan sesuai kebutuhan akses ke database. Atur kebijakan kepemilikan untuk objek tersebut.

### 5. Menghapus foto profil dari UI tidak menghapus nilainya di database

Lokasi:
- src/app/ubah-profil.tsx:44-55
- src/app/ubah-profil.tsx:123-126
- src/repo/pengguna-repo.ts:117-123
- supabase/schema.sql:27-34

Tombol hapus foto hanya mengubah state lokal menjadi string kosong. Saat simpan, formulir mengirim undefined untuk field gambar ketika foto tidak dipilih. Repository hanya memasukkan field gambar ke UPDATE jika nilainya bukan undefined. Akibatnya, nilai gambar lama di database tidak pernah diubah menjadi null atau kosong.

**Dampak:** foto profil yang sudah dihapus dari UI dapat muncul kembali ketika profil dimuat ulang.

**Perbaikan yang disarankan:** gunakan null sebagai perintah pengosongan yang eksplisit dan dukung semantik tersebut di tipe perubahan serta repository. Pertahankan undefined untuk arti “tidak mengubah field”.

### 6. Login dapat mencoba membuat profil yang sebenarnya sudah ada

Lokasi:
- src/app/login.tsx:62-87
- src/app/_layout.tsx:39-46
- src/store/pengguna-store.ts:30-32
- src/store/pengguna-store.ts:39-55

Proses login memeriksa keberadaan profil dari daftar pengguna di memori. Daftar tersebut dimuat secara asynchronous oleh layout root dan pada awalnya kosong. Jika login selesai sebelum pemuatan pengguna selesai, pemeriksaan lokal dapat menyimpulkan bahwa profil belum ada lalu mencoba INSERT dengan ID yang sama. Database dapat menolak INSERT tersebut sebagai duplicate primary key.

**Perbaikan yang disarankan:** tunggu pemuatan pengguna berhasil sebelum pemeriksaan lokal atau lakukan query langsung berdasarkan ID Supabase Auth. Tetap tangani konflik duplikat secara eksplisit dan jangan menganggap daftar kosong sebelum selesai dimuat sebagai bukti bahwa profil belum ada.

### 7. Persiapan unduhan berada di luar try/finally

Lokasi:
- src/app/detail-apk.tsx:368-390
- src/app/detail-apk.tsx:392
- src/app/detail-apk.tsx:433-435

State mengunduh diaktifkan sebelum pembuatan objek File, pemeriksaan keberadaan file lama, penghapusan file lama, dan pembuatan download task. Blok try dimulai setelah seluruh langkah persiapan itu. Jika salah satu langkah persiapan melempar error, blok finally tidak berjalan.

**Dampak:** indikator unduhan dapat tertinggal dalam kondisi aktif dan UI tidak kembali ke keadaan normal.

**Perbaikan yang disarankan:** tempatkan seluruh persiapan file dan pembuatan download task ke dalam cakupan try/finally yang sama, sehingga setiap kegagalan selalu membersihkan state dan referensi tugas.

### 8. Hasil pembacaan ukuran APK dapat berasal dari URL lama

Lokasi:
- src/app/form-apk.tsx:245-267
- src/app/form-apk.tsx:269-274

Fungsi pembacaan ukuran menyimpan URL yang sedang diminta ke permintaanUkuranRef lalu menunggu respons ukuran. Ketika pengguna mengganti URL, handler hanya mengubah URL dan mengosongkan ukuran; penanda permintaan sebelumnya tidak dibatalkan atau diubah.

Jika permintaan URL lama selesai sesudah URL diganti, hasil lama masih dapat dianggap cocok dan menulis ukuran lama ke formulir yang sekarang berisi URL baru.

**Dampak:** ukuran yang disimpan dapat tidak sesuai dengan berkas APK yang akan diunduh.

**Perbaikan yang disarankan:** invalidasi penanda permintaan ketika URL berubah. Ikat hasil ukuran dengan URL sumbernya dan hanya terima hasil bila URL tersebut masih sama dengan input terbaru saat respons selesai.

### 9. Tes login dan profil tidak selaras dengan layar saat ini

Lokasi:
- test/login.test.tsx:276-296
- src/app/login.tsx:229-307
- test/profil.test.tsx:44-49
- src/app/(tabs)/profil.tsx:43-48

Tes login masih mengharapkan tombol masuk per pengguna lokal, sedangkan implementasi layar login saat ini menyediakan alur email dan Google. Tes tersebut berpotensi gagal karena menguji UI lama.

Mock pada tes profil belum menyediakan useDialogKonfirmasiStore, sedangkan layar profil memanggil hook tersebut. Render tes berpotensi gagal sebelum perilaku profil benar-benar diuji.

**Perbaikan yang disarankan:** selaraskan ekspektasi login dengan alur autentikasi aktif. Perbarui mock profil agar menyediakan hook dan perilaku minimal yang digunakan layar, lalu pastikan tes tetap memverifikasi interaksi penting, bukan sekadar menutupi error render.

## Catatan kualitas dan risiko tambahan

### 10. Workflow CI belum menjalankan ESLint maupun Jest

Lokasi:
- .github/workflows/ci.yml:25-57

Workflow CI hanya memiliki job TypeScript yang menjalankan npx tsc --noEmit. Run terbaru untuk commit yang diperiksa, ID 49908949628 (run nomor 140), berstatus success dan hanya memiliki job typescript.

Status sukses tersebut membuktikan pemeriksaan tipe yang dikonfigurasi berhasil, bukan bahwa ESLint, Jest, kompilasi Android, build APK, atau perilaku runtime juga sudah lolos.

**Perbaikan yang disarankan:** tambahkan job ESLint dan Jest sebagai job terpisah agar kegagalan masing-masing terlihat independen. Pertahankan batasan build Android sesuai workflow khusus dan jangan menjadikan keberhasilan typecheck sebagai bukti tes atau build.

### 11. Skema SQL pengguna tidak konsisten dengan skema utama

Lokasi:
- supabase/pengguna.sql:5
- supabase/pengguna.sql:25-33
- supabase/schema.sql:27-34

Berkas SQL pengguna mencantumkan kolom url_profil, sedangkan definisi tabel pengguna pada schema.sql tidak mencantumkan kolom tersebut. Komentar pada berkas SQL pengguna menyebut kontennya berasal dari skema utama, tetapi kedua definisi sudah tidak sinkron.

**Perbaikan yang disarankan:** tentukan schema.sql sebagai sumber kanonik. Selaraskan berkas SQL bantuan dengan skema utama atau ubah berkas bantuan menjadi migrasi eksplisit yang hanya menambahkan kolom yang memang diperlukan.

### 12. File repository Supabase kosong dan dependency Jest berulang

Lokasi:
- src/lib/supabase-repo.ts
- package.json:5-64

src/lib/supabase-repo.ts kosong. Selain itu, @types/jest dan jest dideklarasikan berulang pada kelompok dependency dan devDependency, sedangkan versi jest-expo juga berbeda antara deklarasi yang ada.

**Perbaikan yang disarankan:** hapus file kosong bila memang tidak dipakai dan pertahankan satu deklarasi dependency pada kelompok yang tepat. Pastikan perubahan manifest diikuti pembaruan lockfile menggunakan package manager yang sesuai.

### 13. Belum ada validasi integritas sumber APK sebelum pemasangan

Lokasi:
- src/app/detail-apk.tsx:393-419

Alur pemasangan mengunduh URL APK lalu meneruskannya ke installer Android. Tidak ditemukan pemeriksaan hash atau identitas penandatangan paket pada alur tersebut sebelum proses pemasangan.

Ini dicatat sebagai risiko rantai pasok, bukan bukti bahwa APK yang diunduh saat ini telah dimodifikasi. Android tetap menerapkan pemeriksaan tanda tangan saat pemasangan atau pembaruan, tetapi aplikasi belum memverifikasi bahwa berkas yang diunduh sama dengan artefak yang dimaksud penerbit.

**Perbaikan yang disarankan:** pertimbangkan checksum SHA-256 yang diterbitkan bersama artefak dan/atau pemeriksaan sertifikat penandatangan yang diharapkan sebelum membuka installer. Jangan menerima checksum dari sumber yang sama tanpa mekanisme kepercayaan yang memadai.

## Urutan perbaikan yang disarankan

1. Perbaiki autentikasi dan header Storage untuk unggah APK serta logo.
2. Cegah penyimpanan formulir edit sampai koleksi lama selesai dimuat dengan sukses.
3. Perketat RLS sebelum deployment multi-pengguna atau publik.
4. Pindahkan foto koleksi dan profil ke Storage serta dukung penghapusan foto profil dengan null eksplisit.
5. Perbaiki race condition pemuatan profil saat login.
6. Pindahkan persiapan unduhan ke dalam try/finally dan invalidasi pembacaan ukuran URL lama.
7. Selaraskan tes dengan UI aktif dan tambahkan ESLint serta Jest ke CI.
8. Rapikan SQL bantuan, file kosong, dependency berulang, dan validasi integritas APK.

## Status verifikasi

- GitHub Actions CI pada commit e1b3423f31378f2578cc394c2ddb727a96ea8e0e: success, run 49908949628, hanya menjalankan pemeriksaan tipe TypeScript.
- Pemeriksaan ini tidak menjalankan build APK atau workflow build.
- Tidak ada build lokal yang dijalankan.
- Tidak ada workflow GitHub Actions yang dipicu oleh pemeriksaan audit ini.
- Isi privat submodule shared_react_native tidak diperiksa.
- Folder referensi_github tidak tersedia pada root repository.
- Temuan yang disebut “berpotensi” atau “risiko” perlu dibuktikan melalui tes terarah dan verifikasi runtime sebelum dinyatakan sebagai kegagalan yang selalu terjadi.

## Referensi teknis

- Supabase Storage standard uploads: https://supabase.com/docs/guides/storage/uploads/standard-uploads
- Supabase Storage access control: https://supabase.com/docs/guides/storage/security/access-control
- Supabase Row Level Security: https://supabase.com/docs/guides/database/postgres/row-level-security
- Supabase Storage upload FAQ: https://supabase.com/docs/guides/storage/uploads/standard-uploads
- Expo SDK 58 FileSystem: https://docs.expo.dev/versions/v58.0.0/sdk/filesystem/

