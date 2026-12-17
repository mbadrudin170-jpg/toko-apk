# Hasil Audit Repository toko-apk

> **AUDIT PARSIAL** — laporan ini diperbarui berdasarkan snapshot kode terbaru, tetapi belum menyatakan seluruh file kode dan submodule telah diperiksa secara mendalam.

**Tanggal audit:** 17 Desember 2026  
**Repository:** mbadrudin170-jpg/toko-apk  
**Branch:** main  
**Commit kode yang diaudit:** 88b45d0d5603cdbda86f53ecba0490f2a9796f74  
**Commit dasar laporan sebelumnya:** e1b3423f31378f2578cc394c2ddb727a96ea8e0e  
**Commit laporan:** SHA penyimpanan dicatat pada respons setelah file berhasil diperbarui.

## Ringkasan eksekutif

Audit terbaru masih menemukan risiko kehilangan berkas, kegagalan unggah Supabase Storage, dan pembatasan akses data yang belum berbasis pemilik. Risiko data paling langsung berasal dari alur edit APK: berkas APK yang baru diunggah dapat dihapus lagi, logo baru dapat terhapus saat penggantian dengan ekstensi yang sama, dan foto koleksi dapat tertimpa karena nama objek hanya menggunakan indeks lokal.

Temuan prioritas:
- **P1 — 7 temuan:** autentikasi unggah Storage, penghapusan APK baru, penghapusan logo baru, benturan nama foto koleksi, penghapusan foto sebelum Simpan, race condition muat koleksi, dan RLS tanpa pemeriksaan pemilik.
- **P2 — 6 temuan:** pendaftaran tanpa pemeriksaan session, race condition profil saat login, penyimpanan/penghapusan foto profil, persiapan unduhan di luar try/finally, hasil ukuran URL lama, dan tes yang tidak selaras dengan UI aktif.
- **P3 — 6 temuan:** CI hanya memeriksa tipe, aksi tulis ulasan masih lokal, SQL bantuan berbeda dari skema utama, berkas repository kosong dan dependency berulang, log console pada tes, serta belum ada pemeriksaan integritas hash APK.

Prioritas RLS bergantung pada model penggunaan. README dan komentar skema menyatakan kebijakan saat ini ditujukan untuk aplikasi pribadi satu pengguna. Kebijakan tersebut tetap harus diperketat sebelum aplikasi digunakan secara multi-pengguna atau dipublikasikan.

## Cakupan dan metodologi

Pemeriksaan dilakukan terhadap branch main pada commit 88b45d0d5603cdbda86f53ecba0490f2a9796f74. Riwayat commit dibandingkan dengan snapshot audit sebelumnya, yaitu e1b3423f31378f2578cc394c2ddb727a96ea8e0e. Perbandingan menunjukkan 11 commit lebih baru, termasuk perubahan pada form APK, pemuatan koleksi, detail APK, skema Supabase, tes, serta pointer submodule.

Pemeriksaan mendalam pada audit pembaruan ini difokuskan pada:
- autentikasi dan pembuatan profil di src/app/login.tsx;
- pengunggahan, penggantian, dan penghapusan APK, logo, serta foto koleksi di src/app/form-apk.tsx;
- pemuatan data di src/app/_layout.tsx dan src/store/koleksi-store.ts;
- pengunduhan APK di src/app/detail-apk.tsx;
- perubahan profil di src/app/ubah-profil.tsx dan src/repo/pengguna-repo.ts;
- store dan repository ulasan;
- supabase/schema.sql dan supabase/pengguna.sql;
- package.json, .github/workflows/ci.yml, dan tes yang terkait dengan layar login, profil, dan form APK.

Struktur repository dan daftar file dari tree commit juga diperiksa untuk menentukan cakupan. Pemeriksaan ini bukan pembacaan mendalam setiap file kode dalam repository; karena itu laporan diberi label AUDIT PARSIAL. Temuan yang disebutkan di bawah didasarkan pada implementasi dan alur antarfile yang telah dibaca.

## Perubahan sejak audit sebelumnya

1. Foto koleksi APK kini menggunakan bucket Storage bernama koleksi-foto. Definisi bucket dan kebijakan baca/tulisnya berada di supabase/schema.sql:159-189. Ini memperbaiki masalah lama yang menyimpan URI lokal foto koleksi, tetapi belum menyelesaikan masalah autentikasi unggah, benturan nama objek, dan urutan penghapusan.
2. Pengunggahan logo APK juga menggunakan bucket logo-apk. Masalah header apikey dan perilaku penghapusan saat mengganti objek masih ada.
3. Form APK kini mempertahankan URL APK dan logo lama ketika pengguna tidak mengganti sumbernya. Namun, jalur penggantian dan penghapusan berkas masih memiliki cacat yang dijelaskan pada temuan P1.
4. Pointer submodule docs yang sebelumnya tercatat sebagai c93e586a0fa7fad715d39b68cf42f68b61b95fd4 telah diperbarui menjadi 7e1592372f9bbbb43c60d2feed2f0a803a6832c0 pada commit c4a93c0d9b0fa20dccde328fefa331fe684f853f. CI sesudah perubahan pointer tersebut berhasil melakukan checkout submodule. Kegagalan checkout pada run sebelumnya tidak lagi menjadi masalah yang terlihat pada HEAD saat ini.
5. Perubahan terbaru setelah perbaikan pointer tersebut terutama menghapus variabel dan log yang tidak digunakan; tidak terlihat perbaikan fungsional untuk temuan P1 di bawah.

## Temuan prioritas tinggi

### P1-1. Request unggah Storage belum membawa autentikasi yang benar dan lengkap

**Lokasi:**
- src/app/form-apk.tsx:322-366
- src/app/form-apk.tsx:368-412
- src/app/form-apk.tsx:414-452
- supabase/schema.sql:111-125
- supabase/schema.sql:138-152
- supabase/schema.sql:170-184

Ada tiga jalur unggah langsung ke REST Supabase Storage: berkas APK, logo APK, dan foto koleksi.

Pada unggah APK, Authorization memakai anon key melalui Bearer pada src/app/form-apk.tsx:351-355. Anon key bukan access token sesi pengguna, sehingga tidak memberikan identitas pengguna untuk pemeriksaan auth.uid(). Pada unggah logo dan foto koleksi, kode mengambil access token sesi, tetapi tidak menghentikan proses saat token kosong dan tidak mengirim header apikey.

Kebijakan INSERT pada ketiga bucket mensyaratkan auth.uid() IS NOT NULL. Dokumentasi Supabase untuk unggah REST membedakan header apikey dari Authorization: apikey berisi publishable/anon key, sedangkan Authorization memakai access token pengguna yang telah masuk. Karena request yang dibentuk kode belum memenuhi kontrak itu, unggahan dapat ditolak atau tidak mendapat identitas yang diperlukan oleh RLS.

Unggah logo juga selalu menyatakan MIME type image/png pada src/app/form-apk.tsx:390-397, tanpa menyesuaikannya dengan jenis berkas. File JPEG dapat dikirim dengan metadata MIME yang salah.

**Dampak:** unggahan APK, logo, atau foto koleksi dapat gagal meskipun pengguna telah memilih berkas dan formulir terlihat valid.

**Perbaikan yang disarankan:** gunakan API Storage resmi dari klien Supabase bila memungkinkan. Bila tetap memakai REST langsung, sertakan apikey dan access token sesi pada header yang benar, hentikan unggahan jika session tidak tersedia, dan tentukan MIME type dari tipe berkas sebenarnya. Jangan memakai anon key sebagai Bearer token pengguna.

### P1-2. Berkas APK baru dihapus kembali setelah proses unggah

**Lokasi:**
- src/app/form-apk.tsx:342-365
- src/app/form-apk.tsx:554-561

Fungsi ambilUrlApk mengunggah berkas ke objek apk-berkas dengan path berdasarkan ID APK dan x-upsert bernilai true. Pada alur edit, sesudah unggahan berhasil, tanganiSimpanUbahApk menjalankan hapusBerkasDariSupabase dengan bucket apk-berkas dan path ID APK yang sama.

Dengan demikian, ketika kondisi penggantian berkas terpenuhi, objek yang baru saja diunggah ke path tersebut dapat dihapus sebelum URL disimpan ke baris APK.

**Dampak:** database dapat menyimpan URL yang mengarah ke berkas APK yang sudah tidak ada. Tombol unduh kemudian gagal mengambil berkas.

**Perbaikan yang disarankan:** jangan menghapus path baru setelah unggah. Bila objek lama memang perlu dibersihkan, identifikasi path lama yang berbeda secara eksplisit dan hapus setelah metadata baru berhasil disimpan. Periksa juga apakah URL lama benar-benar berasal dari bucket apk-berkas sebelum melakukan penghapusan.

### P1-3. Penggantian logo dapat menghapus logo yang baru saja diunggah

**Lokasi:**
- src/app/form-apk.tsx:384-410
- src/app/form-apk.tsx:405-407
- src/app/form-apk.tsx:306-320

Path logo dibuat dari ID APK dan ekstensi file. Unggah memakai x-upsert. Sesudah unggahan berhasil, fungsi memanggil hapusBerkasDariUrlPublik untuk logo lama.

Jika logo lama berada pada bucket logo-apk dengan ID APK dan ekstensi yang sama dengan logo baru, path lama dan baru identik. Penghapusan berdasarkan URL lama akan menghapus objek yang baru saja ditimpa oleh unggahan.

**Dampak:** logo baru hilang dan URL yang dikembalikan menunjuk ke objek yang sudah dihapus.

**Perbaikan yang disarankan:** unggah versi baru ke path yang unik, simpan URL baru ke database, lalu hapus objek lama berdasarkan path yang telah diverifikasi berbeda dari path baru. Hindari pola unggah-upsert diikuti penghapusan URL lama yang mungkin menunjuk pada objek yang sama.

### P1-4. Nama objek foto koleksi baru dapat bertabrakan dengan foto yang dipertahankan

**Lokasi:**
- src/app/form-apk.tsx:414-452
- src/app/form-apk.tsx:506-530
- src/app/form-apk.tsx:591-604

Path foto koleksi dibuat menggunakan ID APK dan indeks daftar foto baru, misalnya folder ID APK dengan nama 0.jpg, 1.jpg, dan seterusnya. Pada saat edit, daftar foto baru selalu dimulai lagi dari indeks nol. Nomor koleksi database justru dihitung dari nomor terakhir yang masih dipertahankan dan dikirim terpisah sebagai nomorAwal.

Karena jalur Storage tidak memakai UUID koleksi atau nomorAwal, foto baru dapat memakai path yang sama dengan foto lama yang masih dipertahankan. x-upsert dapat mengganti isi objek lama, sementara baris koleksi lama tetap merujuk URL yang sama.

**Dampak:** foto koleksi yang tidak dipilih untuk dihapus dapat berubah menjadi gambar baru tanpa perubahan pada baris databasenya.

**Perbaikan yang disarankan:** gunakan nama objek unik, misalnya UUID koleksi, atau identitas acak lain yang tidak bergantung pada indeks daftar lokal. Path Storage harus stabil untuk satu objek dan tidak berubah hanya karena urutan foto pada formulir berubah.

### P1-5. Foto lama dihapus dari Storage sebelum pengguna menyimpan formulir

**Lokasi:**
- src/app/form-apk.tsx:486-504
- src/app/form-apk.tsx:293-304
- src/app/form-apk.tsx:578-604
- src/app/form-apk.tsx:907-915

Ketika tombol Hapus foto lama ditekan, tanganiHapusFotoLama langsung menghapus objek dari bucket koleksi-foto. Penghapusan baris koleksi pada tabel dilakukan kemudian, saat pengguna menekan Simpan.

Jika pengguna membatalkan atau keluar dari formulir setelah menekan Hapus, baris database tetap ada tetapi objek gambar sudah hilang. Selain itu, hapusBerkasDariSupabase hanya mencatat hasil.error sebagai peringatan dan tidak melempar galat; alur formulir tetap melanjutkan perubahan state lokal meskipun penghapusan Storage gagal.

**Dampak:** data tabel dan objek Storage dapat tidak sinkron, baik berupa baris koleksi tanpa gambar maupun objek yatim yang tidak lagi dirujuk database.

**Perbaikan yang disarankan:** pada saat tombol Hapus, cukup tandai foto untuk dihapus di state formulir. Lakukan operasi Storage setelah konfirmasi Simpan dan setelah perubahan metadata berhasil. Tangani kegagalan hapus sebagai hasil yang harus dilaporkan; jangan menganggap operasi berhasil jika Storage mengembalikan error.

### P1-6. Form edit dapat menganggap seluruh foto lama telah dihapus ketika data koleksi belum selesai dimuat

**Lokasi:**
- src/app/_layout.tsx:43-51
- src/store/koleksi-store.ts:27-55
- src/app/form-apk.tsx:79-115
- src/app/form-apk.tsx:578-604

Root layout memulai muatKoleksi secara asynchronous dan tidak menahan navigasi sampai data selesai. Store dimulai dengan daftar kosong dan sudahDimuatKoleksi false. Form APK menyaring koleksiAsliApk dari daftar store pada render awal, kemudian menginisialisasi daftarFotoLama sekali melalui useState.

Jika form edit dibuka sebelum muatKoleksi selesai, daftarFotoLama dapat terinisialisasi sebagai daftar kosong. Ketika data koleksi tiba kemudian, koleksiAsliApk berubah mengikuti store tetapi state lokal daftarFotoLama tidak otomatis diinisialisasi ulang. Saat Simpan, kode membandingkan ID koleksi asli dengan daftar foto lokal tersebut dan dapat menyimpulkan bahwa semua foto lama tidak dipertahankan.

**Dampak:** penyimpanan perubahan APK berpotensi menghapus semua baris foto koleksi yang sebenarnya tidak ingin dihapus pengguna.

**Perbaikan yang disarankan:** bedakan status belum dimuat, berhasil kosong, berhasil berisi, dan gagal. Form edit harus menunggu pemuatan koleksi sukses sebelum menginisialisasi foto lama dan mengaktifkan Simpan. Jangan memakai daftar kosong awal sebagai bukti bahwa APK tidak memiliki koleksi.

### P1-7. RLS belum membatasi perubahan data berdasarkan pemilik

**Lokasi:**
- supabase/schema.sql:8-12
- supabase/schema.sql:191-215
- supabase/schema.sql:217-236
- supabase/schema.sql:238-257
- supabase/schema.sql:259-278
- supabase/schema.sql:111-125
- supabase/schema.sql:138-152
- supabase/schema.sql:170-184

RLS aktif pada tabel pengguna, APK, koleksi, dan ulasan. Namun kebijakan tulis hanya memeriksa auth.uid() IS NOT NULL, bukan apakah pengguna yang masuk adalah pemilik baris. Contohnya, kebijakan update profil tidak membandingkan id baris pengguna dengan auth.uid(); kebijakan APK juga tidak mengikat perubahan ke id_penambah. Kebijakan Storage serupa hanya memeriksa bahwa pengguna telah masuk.

Pengguna yang memiliki sesi autentikasi berpotensi mengubah atau menghapus data pengguna lain jika dapat menentukan ID/path objek. Kolom boleh_tambah_apk juga merupakan bagian dari tabel pengguna, sehingga hak menambah APK dapat diubah oleh akun lain apabila kebijakan ini digunakan pada lingkungan multi-pengguna.

README dan komentar schema.sql menyebut kebijakan sekarang memang untuk aplikasi pribadi. Karena itu dampak bergantung pada lingkup deployment, tetapi desain ini tidak memadai untuk aplikasi multi-pengguna atau publik.

**Dampak:** perubahan profil, APK, koleksi, ulasan, dan objek Storage belum dibatasi berdasarkan pemilik.

**Perbaikan yang disarankan:** tentukan identitas pemilik yang otoritatif untuk setiap tabel dan bucket. Gunakan kondisi auth.uid() yang sesuai pada USING dan WITH CHECK untuk tiap operasi. Uji SELECT, INSERT, UPDATE, dan DELETE menggunakan minimal dua akun berbeda. Jangan mengandalkan validasi izin di UI sebagai batas keamanan database.

## Temuan prioritas menengah

### P2-1. Alur pendaftaran hanya memeriksa user ID, bukan session autentikasi

**Lokasi:**
- src/app/login.tsx:111-139
- src/repo/pengguna-repo.ts:75-106
- supabase/schema.sql:207-210

Setelah signUp atau signInWithPassword, layar memeriksa apakah hasil.data.user.id tersedia. Kode tidak memeriksa hasil.data.session. Pada proyek Supabase yang mewajibkan konfirmasi email, signUp dapat mengembalikan user tanpa session. Kode tetap mencoba membuat profil di tabel pengguna, sedangkan kebijakan INSERT profil mewajibkan auth.uid() tidak null.

**Dampak:** pendaftaran dapat menampilkan galat saat insert profil walaupun pembuatan akun berhasil dan pengguna perlu mengonfirmasi email terlebih dahulu.

**Perbaikan yang disarankan:** periksa keberadaan session secara terpisah dari user ID. Bila pendaftaran berhasil tetapi session belum tersedia, tampilkan status menunggu konfirmasi dan jangan mencoba INSERT profil yang memerlukan sesi.

### P2-2. Pemeriksaan profil lokal saat login memiliki race condition dengan pemuatan pengguna

**Lokasi:**
- src/app/login.tsx:62-88
- src/app/_layout.tsx:43-51
- src/store/pengguna-store.ts:30-55
- src/repo/pengguna-repo.ts:75-106

Fungsi buatAtauAmbilProfilLokal mencari ID profil pada daftarPengguna di memori. Pemuatan daftar pengguna dimulai secara asynchronous dari root layout. Jika login selesai sebelum daftar tersebut berhasil dimuat, profil yang sebenarnya sudah ada dapat dianggap belum ada, lalu aplikasi mencoba INSERT ulang dengan ID yang sama.

**Dampak:** operasi pendaftaran/profil dapat gagal karena benturan primary key atau menghasilkan perilaku berbeda bergantung pada kecepatan jaringan.

**Perbaikan yang disarankan:** tunggu pemuatan pengguna selesai sebelum memakai daftar lokal sebagai dasar keputusan, atau query profil langsung berdasarkan ID Supabase Auth. Bedakan daftar kosong yang berhasil dimuat dari daftar yang belum selesai atau gagal dimuat.

### P2-3. Foto profil disimpan sebagai URI lokal dan penghapusan gambar tidak dikirim ke database

**Lokasi:**
- src/app/ubah-profil.tsx:38-55
- src/app/ubah-profil.tsx:65-90
- src/repo/pengguna-repo.ts:109-141

Pemilih gambar profil menyimpan URI hasil ImagePicker langsung ke state dan mengirimnya ke repository pengguna. Jika URI tersebut berupa file lokal, perangkat lain tidak dapat mengakses path yang hanya berlaku pada perangkat asal.

Saat pengguna menghapus gambar, layar mengirim undefined. Repository hanya memasukkan field gambar ke UPDATE jika nilainya bukan undefined, sehingga gambar lama tidak pernah dihapus dari database.

**Dampak:** foto profil dapat tidak tampil pada perangkat lain dan dapat muncul kembali setelah pengguna menghapusnya lalu memuat ulang profil.

**Perbaikan yang disarankan:** unggah gambar profil ke bucket Storage dan simpan URL yang dapat diakses sesuai kebijakan. Gunakan null eksplisit untuk menghapus nilai gambar; pertahankan undefined untuk arti tidak mengubah field.

### P2-4. Persiapan unduhan berada di luar try/finally

**Lokasi:**
- src/app/detail-apk.tsx:416-450
- src/app/detail-apk.tsx:488-495

State mengunduh diaktifkan sebelum pembuatan objek File, pemeriksaan/penghapusan berkas lama, dan pembuatan DownloadTask. Blok try baru dimulai pada saat downloadAsync dipanggil. Jika salah satu operasi persiapan sebelum try gagal, finally tidak dijalankan.

**Dampak:** state mengunduh dapat tertinggal aktif dan antarmuka tidak kembali ke keadaan normal setelah kegagalan persiapan.

**Perbaikan yang disarankan:** letakkan seluruh persiapan file dan pembuatan tugas unduh di dalam cakupan try/finally yang sama. Pastikan pembersihan state tetap berjalan untuk semua jalur kegagalan.

### P2-5. Hasil pembacaan ukuran APK dari URL lama dapat diterapkan setelah URL diganti

**Lokasi:**
- src/app/form-apk.tsx:231-253
- src/app/form-apk.tsx:255-261

ambilUkuranDariTautan menyimpan alamat permintaan pada permintaanUkuranRef dan memeriksa alamat itu setelah operasi asynchronous. Namun tanganiGantiUrl tidak membatalkan atau mengubah permintaanUkuranRef ketika pengguna mengganti URL. Respons dari URL lama masih dapat lolos pemeriksaan karena ref tetap berisi URL lama tersebut.

**Dampak:** ukuran yang ditampilkan atau disimpan dapat berasal dari berkas yang berbeda dari URL yang sekarang ada di formulir.

**Perbaikan yang disarankan:** invalidasi permintaan sebelumnya setiap kali URL berubah. Ikat hasil pembacaan ukuran ke URL terbaru dan abaikan hasil yang tidak lagi cocok dengan input aktif.

### P2-6. Tes login dan profil tidak konsisten dengan implementasi layar saat ini

**Lokasi:**
- test/login.test.tsx:276-295
- src/app/login.tsx:229-307
- test/profil.test.tsx:44-49
- src/app/(tabs)/profil.tsx:43-48

Tes login masih mencari tombol “Masuk sebagai Pengguna Satu” dan “Masuk sebagai Pengguna Dua”, serta menekan tombol pengguna lokal. Implementasi layar login saat ini menampilkan kolom email/kata sandi, tombol Supabase, penggantian mode masuk/daftar, dan tombol Google; tidak ada tombol masuk per pengguna lokal.

Tes profil mem-mock modul komponen bersama dengan DialogKonfirmasi, tetapi layar profil saat ini memanggil useDialogKonfirmasiStore pada src/app/(tabs)/profil.tsx:43-48. Mock yang ada tidak menyediakan selector tersebut, sehingga tes berpotensi gagal saat layar dirender.

**Dampak:** tes dapat gagal sebelum menguji perilaku yang relevan, atau tidak lagi membuktikan alur login dan keluar yang benar-benar digunakan aplikasi.

**Perbaikan yang disarankan:** ubah tes login agar menguji formulir Supabase dan Google yang aktif, termasuk session null saat pendaftaran. Lengkapi mock profil dengan useDialogKonfirmasiStore dan perilaku minimal yang dipakai layar. Jangan memperbaiki tes hanya dengan menyingkirkan assertion penting.

## Temuan prioritas rendah

### P3-1. Workflow CI hanya menjalankan pemeriksaan tipe TypeScript

**Lokasi:** .github/workflows/ci.yml:25-57

Workflow CI memiliki satu job typescript yang menjalankan npx tsc --noEmit. Workflow tidak menjalankan ESLint atau Jest, padahal package.json menyediakan script lint dan test.

Run terbaru pada commit kode yang diaudit adalah 49949020864 dan berhasil. Keberhasilan itu hanya membuktikan job TypeScript yang terkonfigurasi berhasil; bukan bukti tes Jest, ESLint, build Android, atau perilaku perangkat telah lolos.

**Perbaikan yang disarankan:** pertimbangkan job ESLint dan Jest terpisah agar kegagalan masing-masing terlihat. Pemeriksaan audit ini tidak mengubah workflow dan tidak menjalankan workflow baru.

### P3-2. Operasi tambah dan hapus ulasan pada store masih hanya mengubah state lokal

**Lokasi:**
- src/store/ulasan-store.ts:50-63
- src/repo/ulasan-repo.ts:88-104
- src/repo/ulasan-repo.ts:146-152
- README.md bagian Fitur saat ini

Repository telah menyediakan fungsi tambahUlasan dan hapusUlasan ke Supabase. Namun store ulasan hanya menambahkan atau menyaring daftar lokal dan tidak memanggil repository untuk kedua aksi tersebut.

README sudah menyatakan batasan ini, sehingga ini adalah ketidaklengkapan fitur yang diketahui, bukan perilaku tersembunyi.

**Dampak:** perubahan ulasan melalui aksi store tidak otomatis tersimpan pada backend dan dapat hilang setelah data dimuat ulang.

**Perbaikan yang disarankan:** bila ulasan memang harus persisten, ubah aksi store menjadi asynchronous, panggil repository, lalu perbarui state dari hasil repository yang berhasil. Bila ulasan masih sengaja lokal, pertahankan penjelasan batasan pada UI dan dokumentasi.

### P3-3. SQL bantuan pengguna tidak sama dengan skema utama

**Lokasi:**
- supabase/pengguna.sql:25-33
- supabase/pengguna.sql:67-69
- supabase/schema.sql:27-34

supabase/pengguna.sql mendefinisikan kolom url_profil, sedangkan tabel pengguna pada schema.sql tidak memiliki kolom tersebut. Komentar di file SQL bantuan menyatakan bahwa isinya diambil dari schema.sql, tetapi definisinya sudah berbeda.

**Dampak:** hasil setup atau pemeliharaan database dapat berbeda tergantung file SQL yang dijalankan.

**Perbaikan yang disarankan:** tetapkan schema.sql sebagai sumber kanonik. Selaraskan file bantuan atau ubah menjadi migrasi tambahan yang menjelaskan bahwa kolom tersebut khusus untuk database lama.

### P3-4. Ada file repository kosong dan deklarasi dependency berulang

**Lokasi:**
- src/lib/supabase-repo.ts:1
- package.json:5-18
- package.json:35-64

src/lib/supabase-repo.ts berisi satu baris kosong. Selain itu, @types/jest dan jest dideklarasikan pada dependencies sekaligus devDependencies. jest-expo juga muncul dua kali dengan versi berbeda, yaitu ~58.0.16 dan ~58.0.17.

**Dampak:** struktur proyek lebih sulit dipahami dan manifest dependency memiliki sumber deklarasi yang tidak konsisten.

**Perbaikan yang disarankan:** telusuri referensi file kosong sebelum memutuskan untuk menghapusnya. Pertahankan setiap paket pada kelompok dependency yang tepat, satu deklarasi per paket, lalu samakan manifest dan lockfile dengan package manager yang digunakan.

### P3-5. Test form APK masih memakai console.log langsung

**Lokasi:** test/form-apk.test.tsx:131-133

Mock useApkStore menulis “DEBUG mock useApkStore dimuat” melalui console.log saat file tes dimuat. Log ini tidak terhubung ke logger proyek dan dapat menambah keluaran yang tidak relevan pada eksekusi Jest.

**Perbaikan yang disarankan:** hapus log diagnostik sementara setelah kebutuhan diagnosis selesai, atau gunakan mekanisme mock/assertion yang tidak mencetak keluaran ke console. Temuan ini tidak mengubah perilaku aplikasi runtime.

### P3-6. Alur pemasangan belum memverifikasi integritas hash APK

**Lokasi:** src/app/detail-apk.tsx:417-495

Aplikasi mengunduh APK dari URL lalu membuka installer Android. Pada alur tersebut tidak terlihat pemeriksaan checksum SHA-256 atau verifikasi identitas penandatangan paket terhadap nilai yang diharapkan sebelum berkas diteruskan ke installer.

Ini adalah risiko rantai pasok, bukan bukti bahwa APK yang tersedia saat ini telah dimodifikasi. Android tetap melakukan pemeriksaan tanda tangan ketika memasang atau memperbarui paket, tetapi aplikasi belum membandingkan berkas yang diunduh dengan identitas artefak yang dipublikasikan.

**Perbaikan yang disarankan:** pertimbangkan checksum SHA-256 yang diperoleh dari sumber tepercaya yang terpisah atau mekanisme penandatanganan metadata rilis. Jangan mengandalkan checksum yang diambil dari lokasi yang sama tanpa rantai kepercayaan yang memadai.

## Penilaian struktur dan kualitas kode

### Bagian yang sudah baik

- Integrasi database memiliki pemisahan klien, fondasi tipe/validasi bersama, dan repository per entitas pada src/lib/supabase.ts, src/repo/baris-supabase.ts, serta folder src/repo/.
- Repository memakai tipe database dan validasi Zod untuk menjaga bentuk baris hasil PostgREST sebelum dipetakan ke model aplikasi.
- Store APK, pengguna, dan koleksi pada umumnya memanggil repository untuk operasi tulis, lalu memperbarui state menggunakan data hasil repository.
- Skema SQL menggunakan foreign key, constraint, indeks, trigger updated_at, dan mengaktifkan RLS pada tabel utama.
- Daftar pada layar utama menggunakan LegendList, dan beberapa layar memiliki tes untuk keadaan kosong, pencarian, detail, repository, serta pembacaan ukuran APK.
- Pointer submodule docs pada HEAD saat ini sudah menunjuk ke commit yang dapat di-checkout dan CI terbaru berhasil menyelesaikan checkout serta typecheck.

### Hal yang perlu dijaga

- Batas antara Storage dan tabel database belum diperlakukan sebagai satu operasi bisnis yang konsisten. Kegagalan di tengah urutan unggah, update, dan delete dapat meninggalkan objek yatim atau baris tanpa berkas.
- Form edit menggabungkan snapshot database, state lokal, dan objek Storage. State lokal tidak boleh diinisialisasi dari daftar yang masih loading.
- Kebijakan keamanan harus mengikuti model kepemilikan data, bukan hanya kondisi bahwa pengguna sudah masuk.
- Tes layar perlu mengikuti kontrak UI yang benar-benar aktif. Mock tidak boleh ketinggalan dari hook atau store yang dipakai komponen.

Tidak ada rekomendasi pemindahan file atau refactor besar pada audit ini. Prioritasnya adalah memperbaiki integritas data, autentikasi, dan otorisasi lebih dahulu.

## Urutan perbaikan yang disarankan

1. Perbaiki kontrak header dan token untuk seluruh unggahan Supabase Storage.
2. Hentikan penghapusan APK/logo baru setelah proses upsert; bedakan path lama dan path baru.
3. Ganti nama objek foto koleksi dengan ID unik dan tunda penghapusan objek sampai penyimpanan berhasil.
4. Tahan form edit sampai daftar koleksi selesai dimuat dan state awalnya benar.
5. Perketat RLS tabel dan Storage berdasarkan pemilik sebelum aplikasi digunakan multi-pengguna atau publik.
6. Periksa session pada pendaftaran serta tunggu data profil selesai dimuat sebelum membuat profil.
7. Pindahkan foto profil ke Storage dan dukung null untuk menghapus gambar.
8. Perluas cakupan try/finally unduhan dan batalkan permintaan ukuran URL yang sudah tidak aktif.
9. Selaraskan tes login/profil dengan implementasi aktif.
10. Tambahkan pemeriksaan ESLint dan Jest ke CI bila sesuai kebijakan proyek.
11. Selaraskan SQL bantuan, rapikan dependency, dan tuntaskan keputusan untuk file repository kosong serta log tes.
12. Evaluasi verifikasi hash atau penandatanganan APK sebelum pemasangan.

## Status verifikasi

- **Kode yang diaudit:** commit 88b45d0d5603cdbda86f53ecba0490f2a9796f74 pada branch main.
- **GitHub Actions:** run 49949020864 berhasil pada commit tersebut. Job yang terlihat hanya typescript dan menjalankan npx tsc --noEmit.
- **ESLint:** tidak dijalankan dalam audit ini.
- **Jest:** tidak dijalankan dalam audit ini.
- **Build APK:** tidak dijalankan.
- **Perilaku Storage dan RLS pada proyek Supabase nyata:** tidak diuji. Kode dan SQL diperiksa secara statis; konfigurasi dashboard dan keadaan data nyata tidak dapat dibuktikan dari repository.
- **Perangkat Android:** tidak diuji.
- **Referensi eksternal:** folder referensi_github tidak ditemukan pada root repository.
- **Submodule docs:** dipatok ke 7e1592372f9bbbb43c60d2feed2f0a803a6832c0.
- **Submodule shared_react_native:** dipatok ke 7fcc62d7f28a104248f9b71814660c8489f3c68d. Repository tersebut privat dan isi source code-nya tidak termasuk audit ini.
- **Dependency terpasang/node_modules, hasil generate, dan binary aset:** tidak diaudit sebagai source code.
- **Pemicu workflow:** tidak ada workflow yang dijalankan, diulang, atau dibatalkan oleh proses audit ini.

Temuan yang bergantung pada respons server, konfigurasi dashboard, dan perilaku runtime tetap memerlukan tes terarah. Keberhasilan typecheck bukan bukti bahwa unggahan, RLS, penghapusan Storage, autentikasi, atau pemasangan APK telah bekerja benar.

## Referensi teknis resmi

- Supabase Storage standard uploads: https://supabase.com/docs/guides/storage/uploads/standard-uploads
- Supabase Storage access control: https://supabase.com/docs/guides/storage/security/access-control
- Supabase Storage ownership: https://supabase.com/docs/guides/storage/security/ownership
- Supabase Row Level Security: https://supabase.com/docs/guides/database/postgres/row-level-security
- Supabase JavaScript signUp: https://supabase.com/docs/reference/javascript/auth-signup
- Expo SDK 58 FileSystem: https://docs.expo.dev/versions/v58.0.0/sdk/filesystem/
