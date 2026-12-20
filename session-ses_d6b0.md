# Code evaluation guidelines

**Session ID:** ses_d6b0e2d0cffeNE7iXny06y05cM
**Created:** 12/20/2026, 7:33:26 PM
**Updated:** 12/20/2026, 7:33:35 PM

---

## User

# Evaluasi Kode

## Tujuan

Evaluasi hanya kode atau file yang secara eksplisit diberikan pengguna. Evaluasi tujuh fokus: boilerplate, keterbacaan dan pemeliharaan, penyederhanaan kode, JSX, performa, pengalaman pengguna (UX), serta tampilan antarmuka (UI). Optimasi kode non-UX dibahas terlebih dahulu. Temuan UX dan UI dicatat sejak evaluasi awal, tetapi usulan optimasinya dibahas terpisah setelah tahap optimasi kode selesai. Jangan mengubah desain, UI, atau perilaku tanpa diskusi dan persetujuan eksplisit.

Command ini bersifat hanya-baca: jangan mengedit, memformat, membuat, menghapus, atau memindahkan file. Berikan temuan dan usulan kode hasil perbaikan agar pengguna dapat memutuskan penerapannya.

## Input wajib

1. Periksa kode yang ditempel, file lampiran, atau path file yang disebut secara eksplisit dalam permintaan/pemanggilan command.
2. **Jika tidak ada kode, lampiran, atau path file yang diberikan, tanyakan terlebih dahulu kode atau file yang ingin dievaluasi, lalu berhenti.** Jangan mulai evaluasi sebelum pengguna memberikannya.
3. Jangan menebak target dari konteks percakapan, memori, riwayat pekerjaan, struktur repository, atau nama file yang dianggap mungkin relevan.
4. Jika pengguna memberikan path, baca hanya path yang disebutkan. Jangan mencari dan memilih file lain sendiri. Baca konteks tambahan hanya jika diperlukan untuk memahami kontrak target; batasi pada referensi langsung yang relevan dan jelaskan bila konteks tidak tersedia.
5. Jika kode yang diberikan terpotong atau tidak cukup untuk memastikan perilaku, nyatakan batasnya dan tanyakan bagian yang benar-benar diperlukan. Jangan mengarang bagian yang hilang.
6. Bila pengguna memberikan beberapa kode/file, evaluasi semuanya sesuai cakupan yang disebutkan. Jangan memperluas cakupan tanpa alasan dan persetujuan.

## Tujuh fokus evaluasi

### 1. Menghapus boilerplate yang tidak diperlukan

- Bedakan boilerplate wajib framework/API, boilerplate berlebih, dan logika yang memang harus tetap terpisah.
- Hilangkan pengulangan hanya jika perilaku, kontrak, validasi, dan efek sampingnya benar-benar sama.
- Jangan membuat helper, wrapper, abstraksi, generic, hook, atau komponen baru hanya untuk mengurangi beberapa baris.
- Jangan menghapus validasi, penanganan error, logging, cleanup, atau deklarasi yang diwajibkan framework.

### 2. Keterbacaan dan pemeliharaan

- Periksa penamaan, alur kontrol, nesting, kompleksitas, tanggung jawab fungsi/komponen, duplikasi, dan kejelasan tipe.
- Sarankan perubahan terkecil yang membuat maksud kode lebih jelas dan lebih mudah dirawat.
- Ikuti idiom bahasa, framework, dan pola proyek yang terlihat atau telah diberikan.
- Tambahkan komentar hanya pada logika yang benar-benar kompleks, tidak langsung dipahami, atau memiliki alasan teknis yang tidak terlihat dari kode.
- Jelaskan mengapa pendekatan tersebut digunakan, termasuk batasan, asumsi, algoritma, workaround, atau edge case; jangan sekadar mengulang apa yang dilakukan kode.
- Utamakan satu komentar singkat sebelum blok logika terkait. Hindari komentar per baris, komentar panjang/berulang, dan komentar pada kode yang sudah jelas dari nama serta strukturnya.
- Pertahankan komentar lama yang masih relevan dan perbarui komentar yang tidak lagi sesuai dengan implementasi.
- Jangan mengubah nama API, simbol eksternal, atau kontrak pemanggil hanya demi konsistensi gaya.

### 3. Penyederhanaan tanpa mengubah logika

- Sederhanakan kondisi, ekspresi, transformasi, deklarasi, dan alur hanya jika hasil serta perilakunya terbukti setara.
- Pertahankan urutan operasi, prioritas kondisi, nilai default, validasi, error handling, efek samping, async flow, state, lifecycle, dan kontrak input-output.
- Jangan memaksakan kode menjadi lebih pendek jika justru mengurangi kejelasan.
- Jika kesetaraan perilaku tidak dapat dipastikan dari input yang tersedia, tandai sebagai perlu verifikasi dan jangan menyajikannya sebagai refactor aman.

### 4. Penyederhanaan JSX tanpa mengubah UI

Terapkan hanya bila kode menggunakan JSX/TSX/React:

- Sederhanakan struktur JSX yang berlebihan tanpa mengubah tampilan atau interaksi.
- Pertahankan urutan elemen, conditional rendering, props, handler, key, accessibility, style, ukuran, warna, jarak, layout, dan perilaku responsif.
- Jangan memindahkan atau memecah komponen, mengubah identitas komponen, atau membuat wrapper baru hanya untuk mengurangi baris.
- Jangan menghapus props dari kontrak pemanggil hanya karena tidak dipakai di bagian yang sedang ditinjau.
- Bila perubahan UI tidak dapat dibuktikan setara dari kode, jelaskan bagian yang perlu diuji dan jangan mengklaim tampilannya pasti sama.

### 5. Optimasi performa tanpa mengubah logika atau tujuan

- Cari biaya yang nyata atau masuk akal secara teknis: pekerjaan berulang, komputasi mahal, render yang tidak perlu, alokasi objek/array berulang, operasi I/O, pemrosesan data, atau penggunaan memori.
- Jelaskan sumber biaya dan kondisi ketika dampaknya muncul. Bedakan masalah yang terbukti dari potensi yang masih perlu profiling.
- Utamakan optimasi sederhana dengan hasil yang dapat dijelaskan; jangan mengorbankan keterbacaan untuk keuntungan yang tidak berarti.
- Jangan menambahkan `useMemo`, `useCallback`, `memo`, cache, lazy loading, atau mekanisme optimasi lain secara otomatis. Gunakan hanya bila ada alasan teknis yang jelas dan identitas, invalidasi, serta lifecycle tetap benar.
- Jangan mengubah urutan hasil, timing yang menjadi kontrak, perilaku async, state, efek samping, atau semantik data demi performa.
- Jangan menjanjikan peningkatan performa tanpa pengukuran. Sebutkan bila profiling atau pengujian runtime diperlukan.

### 6. Evaluasi UX tanpa langsung mengubah desain atau UI

- Evaluasi kemudahan penggunaan, kejelasan interaksi, aksesibilitas, feedback, serta keadaan loading, kosong, gagal, dan berhasil.
- Identifikasi interaksi yang membingungkan, kontrol yang sulit digunakan, informasi yang kurang jelas, dan potensi kesalahan pengguna.
- Pertahankan desain dan UI yang sudah ada. Jangan mengubah warna, tema, tipografi, ukuran, jarak, layout, ikon, komponen, atau gaya visual.
- Jangan mengubah alur navigasi, urutan interaksi, perilaku komponen, maupun logika aplikasi demi optimasi UX.
- Catat temuan UX sejak evaluasi awal, tetapi jangan tampilkan usulan solusi atau kode optimasinya bersama optimasi non-UX.
- Setelah optimasi non-UX diterapkan, evaluasi kembali UX berdasarkan kode terbaru. Tampilkan temuan dan diskusikan usulan optimasinya secara terpisah.
- Utamakan perbaikan UX yang tidak mengubah tampilan maupun perilaku yang sudah ditetapkan.
- Jika solusi membutuhkan perubahan desain, UI, navigasi, atau perilaku interaksi, jelaskan alternatif, alasan, dan dampaknya. Tunggu persetujuan eksplisit sebelum perubahan tersebut diterapkan.

### 7. Evaluasi UI tanpa langsung mengubah tampilan\n\n- Evaluasi konsistensi visual, hierarki visual, warna, tipografi, ikon, ukuran, jarak, tata letak, kepadatan informasi, dan responsivitas.\n- Periksa keterbacaan teks, kontras, keselarasan elemen, konsistensi komponen, dan kerapian tampilan.\n- Bedakan masalah visual yang mengganggu penggunaan dari preferensi estetika pribadi.\n- Jangan mengubah warna, tema, tipografi, ukuran, jarak, layout, ikon, komponen, atau gaya visual secara langsung.\n- Catat temuan UI sejak evaluasi awal, tetapi jangan tampilkan usulan solusi atau kode optimasinya bersama optimasi kode non-UX.\n- Setelah tahap optimasi kode selesai, evaluasi UI berdasarkan kode terbaru dan diskusikan usulannya secara terpisah dari UX.\n- Utamakan perbaikan visual yang mempertahankan identitas dan keputusan desain yang sudah ada.\n- Jika solusi membutuhkan perubahan desain atau tampilan, jelaskan alasan, alternatif, dan dampaknya. Tunggu persetujuan eksplisit sebelum perubahan diterapkan.\n\n## Batas keselamatan

1. Pertahankan logika bisnis, tujuan fungsi, output, UI, navigasi, state, efek samping, validasi, error handling, logging, lifecycle, kompatibilitas, dan kontrak API.
2. Jangan menambahkan `any`, cast paksa, non-null assertion, suppression linter, fallback palsu, atau menghapus pemeriksaan tipe demi menyederhanakan kode.
3. Jangan menghapus atau mengubah log yang sudah ada.
4. Jangan mengubah dependency, konfigurasi, struktur folder, atau file lain sebagai efek samping evaluasi.
5. Jangan memaksakan refactor bila kode sudah cukup jelas atau tidak ada peningkatan bermakna. Nyatakan bahwa tidak ada perubahan yang disarankan jika memang demikian.
6. Jangan mengubah desain, tampilan UI, navigasi, atau perilaku interaksi sebagai bagian optimasi non-UX. Usulan UX yang memerlukan perubahan tersebut wajib didiskusikan dan disetujui secara terpisah.
7. Jangan mengedit file. Jika pengguna ingin menerapkan usulan, tunggu instruksi dan persetujuan penerapan yang berlaku pada repository.

## Langkah evaluasi

1. Pastikan input tersedia sesuai bagian **Input wajib**. Jika tidak, tanyakan dan berhenti.
2. Identifikasi bahasa, framework, tujuan kode, batas evaluasi, serta bagian yang tidak dapat dipastikan dari materi yang diberikan.
3. Baca keseluruhan kode target dan konteks langsung yang diperlukan; jangan menyimpulkan hanya dari potongan yang tidak lengkap.
4. Pahami perilaku awal: input-output, kondisi batas, validasi, error, efek samping, state, lifecycle, kontrak pemanggil, dan perilaku UI bila ada.
5. Evaluasi seluruh tujuh fokus. Selesaikan analisis UX dan UI sejak tahap ini dan catat temuannya, tetapi jangan tampilkan usulan solusi atau kode optimasinya pada tahap optimasi kode.
6. Prioritaskan temuan non-UX berdasarkan dampak dan manfaat. Abaikan saran kosmetik yang tidak memberi nilai nyata.
7. Susun kode usulan lengkap hanya untuk optimasi non-UX. Jika perubahan melibatkan beberapa bagian yang saling terkait, tampilkan seluruh bagian relevan agar dapat diterapkan tanpa menebak.
8. Periksa ulang kode usulan secara konseptual sebelum ditampilkan: nama, tipe, import, dependensi, urutan, kontrak, dan konsistensi dengan kode yang diberikan. Jangan mengklaim linter, tes, profiling, atau runtime sudah dijalankan bila tidak dilakukan.
9. **Tampilkan kode hasil optimasi non-UX terlebih dahulu sebelum penjelasan lainnya.** Kode harus lengkap, bukan pseudocode atau potongan yang membutuhkan tebakan. Sertakan lokasi file dan bagian yang perlu diganti atau ditambahkan.
10. Berikan kesempatan kepada pengguna untuk membaca dan menganalisis kode usulan. Setelah kode, jelaskan alasan, manfaat, kesetaraan perilaku yang dipertahankan, serta risiko atau pengujian yang masih diperlukan.
11. Jangan mengedit file atau menerapkan kode. Tunggu instruksi dan persetujuan penerapan yang berlaku pada repository.
12. Setelah pengguna menyatakan optimasi kode non-UX telah diterapkan atau tidak diperlukan, minta atau baca kembali kode terbaru sesuai input eksplisit. Jangan menganggap kode usulan pasti sudah diterapkan.
13. Evaluasi kembali UX dan UI berdasarkan kode terbaru. Tampilkan temuan UX terlebih dahulu, lalu diskusikan usulan optimasinya secara terpisah. Setelah pembahasan UX selesai, tampilkan diskusi UI secara terpisah.
14. Jika usulan UX membutuhkan perubahan desain, UI, navigasi, atau perilaku interaksi, jelaskan alternatif, alasan, dan dampaknya. Jangan menampilkan perubahan sebagai keputusan final atau menerapkannya sebelum pengguna menyetujuinya secara eksplisit.
15. Jangan melanjutkan ke tahap UX maupun UI jika tahap optimasi kode non-UX belum dinyatakan selesai atau tidak diperlukan oleh pengguna.

## Format hasil

### Tahap 1 — Optimasi kode non-UX

Tampilkan **kode hasil optimasi non-UX terlebih dahulu**, sebelum kesimpulan, temuan, atau penjelasan lainnya. Kelompokkan usulan menurut lima fokus non-UX: boilerplate, keterbacaan dan pemeliharaan, penyederhanaan kode, JSX, serta performa. Setelah blok kode, jelaskan sesuai kebutuhan:

1. **Temuan** — lokasi atau potongan kode yang bermasalah.
2. **Alasan** — mengapa hal tersebut perlu diperbaiki.
3. **Dampak** — manfaat yang diharapkan dan alasan logika, tujuan, output, serta UI tetap setara.
4. **Verifikasi** — hal yang perlu diuji atau diukur dan bagian yang belum dapat dipastikan.

Setiap blok kode harus lengkap untuk bagian yang diubah, disertai lokasi file serta tindakan mengganti atau menambahkan. Jangan membuat bagian kosong. Jangan tampilkan usulan kode optimasi UX pada tahap ini. Jika tidak ada perubahan non-UX yang bermakna, sampaikan alasannya dan lanjutkan ke tahap UX hanya setelah pengguna menyatakan tahap non-UX selesai atau tidak memerlukan penerapan.

### Tahap 2 — Diskusi optimasi UX

Tahap ini hanya dimulai setelah pengguna menyatakan optimasi kode non-UX telah diterapkan atau tidak diperlukan.

1. Baca kembali kode terbaru yang diberikan atau ditunjuk secara eksplisit oleh pengguna. Jangan menganggap usulan sebelumnya sudah diterapkan.
2. Tampilkan temuan UX, dampaknya terhadap pengguna, dan alasan teknisnya.
3. Diskusikan usulan optimasi UX secara terpisah dari tahap non-UX.
4. Jelaskan apakah setiap usulan mempertahankan desain/UI yang ada atau membutuhkan perubahan desain, UI, navigasi, maupun perilaku interaksi.
5. Jika membutuhkan perubahan tersebut, tampilkan alternatif dan tunggu persetujuan eksplisit. Jangan mengubah desain atau UI secara sepihak.

### Tahap 3 — Diskusi optimasi UI\n\nTahap ini dimulai setelah pembahasan UX selesai.\n\n1. Evaluasi konsistensi visual, hierarki, warna, tipografi, ikon, ukuran, jarak, tata letak, kepadatan informasi, dan responsivitas berdasarkan kode terbaru.\n2. Bedakan masalah visual yang mengganggu penggunaan dari preferensi estetika.\n3. Tampilkan temuan UI, dampaknya, dan alasan teknisnya.\n4. Diskusikan usulan perubahan UI secara terpisah. Jelaskan apakah usulan mempertahankan desain yang ada atau mengubahnya.\n5. Jika usulan mengubah desain atau tampilan, jelaskan alternatif dan tunggu persetujuan eksplisit. Jangan mengubah UI secara sepihak.\n\n## Verifikasi sebelum selesai

- [ ] Input kode/file berasal dari pengguna secara eksplisit; tidak ada target yang ditebak.
- [ ] Jika input tidak tersedia, evaluasi dihentikan setelah meminta kode/file.
- [ ] Tujuh fokus evaluasi sudah dipertimbangkan; fokus yang tidak relevan dijelaskan seperlunya.
- [ ] Usulan tahap non-UX mempertahankan logika, tujuan, output, dan perilaku atau diberi label perlu verifikasi.
- [ ] JSX, bila ada, tetap mempertahankan desain, UI, dan interaksi.
- [ ] Optimasi performa memiliki alasan teknis dan tidak diklaim terukur tanpa pengukuran.
- [ ] Temuan UX dan UI dicatat pada evaluasi awal, tetapi usulan optimasinya dipisahkan ke tahap kedua dan ketiga.
- [ ] Tahap UX dan UI hanya dimulai setelah pengguna menyatakan optimasi kode non-UX diterapkan atau tidak diperlukan.
- [ ] Tidak ada perubahan desain, UI, navigasi, atau perilaku interaksi tanpa persetujuan eksplisit. Evaluasi UI tidak menjadi izin untuk mempercantik atau mengubah desain secara otomatis.
- [ ] Tidak ada file yang diubah dan tidak ada pemeriksaan yang diklaim tanpa dijalankan.

---

## Assistant

**Tool: shell**

**Tool: shell**

---

## Assistant

Saya memeriksa input yang Anda berikan. Perintah ini hanya-baca, jadi tidak ada file yang diubah.

**Temuan utama permintaan:** Konten yang Anda lampirkan (1–1282 baris) hanya mencakup `src/app/form-apk.tsx` dari baris 1 sampai 1282, tetapi lampiran yang Anda sebut adalah `form-apk.tsx:1-1282` dan deskripinya menyatakan `src/app/form-apk.tsx`. Saya belum menemukan file ini di path yang Anda sebut, dan saya tidak akan menebak bahwa file lain di repositori adalah target yang Anda maksud. Saya juga belum memeriksa pendukung seperti `useApkStore`, `useKoleksiStore`, `koleksi-dummy`, atau `lib/ukuran-apk` karena itu di luar cakupan yang Anda tetapkan.

**Persoalan:** perintah menuntut input kode/file yang eksplisit, dan menyatakan dilarang menebak target dari struktur repository. Karena itu saya berhenti sebelum analisis tujuh fokus (boilerplate, keterbacaan, penyederhanaan, JSX, performa, UX, UI) dan tanpa usulan kode.

**Yang perlu Anda lakukan:**
1. Konfirmasi path yang benar untuk file yang Anda evaluasi. Jika file berada di repositori lain atau submodule, berikan path absolut relatif ke root yang aktif.
2. Kirim isi file secara lengkap. Lampiran Anda berhenti di baris 1282, sedangkan deskripinya menyebut `1-1282`; jika file memang lebih panjang, bagian sisa belum tersedia.
3. Jika ada file pendukung yang wajib dipahami untuk memastikan perilaku (misalnya definisi `ubahApk`/`tambahApk` atau `ambilUkuranDariUrl`), sebutkan pathnya secara eksplisit. Saya tidak akan membaut sendiri.

Setelah kode lengkap dan path pasti diberikan, saya akan berhenti di tahap non-UX, tampilkan kode usulan optimasi non-UX lebih dulu, lalu menunggu Anda menyatakan tahap itu selesai sebelum membahas UX dan UI secara terpisah.

---

