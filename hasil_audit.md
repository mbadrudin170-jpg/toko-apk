# Audit Terbaru — toko-apk

**AUDIT PARSIAL — 20 Desember 2026.** Audit snapshot branch `main`, commit `80cc4ca664391d75aed96cb60200e984ef343e11`. Audit ini memperbarui hasil pemeriksaan setelah commit terakhir. Seluruh repository belum dapat dinyatakan selesai diaudit: inventaris pohon lengkap tidak tersedia melalui konektor pada sesi ini, submodule privat `shared_react_native` tidak dapat dibaca sebagai source, dan pembacaan seluruh rules serta skill teknologi yang disimpan di submodule `docs` belum lengkap. Temuan di bawah hanya menyatakan hal yang dapat dibuktikan dari file, diff, dan run CI yang benar-benar dibaca.

## 1. Metadata audit terbaru

| Item | Hasil |
|---|---|
| Repository | [mbadrudin170-jpg/toko-apk](https://github.com/mbadrudin170-jpg/toko-apk) |
| Branch / commit kode | `main` / `80cc4ca664391d75aed96cb60200e984ef343e11` |
| Commit terbaru yang ditinjau | `80cc4ca` — migrasi daftar ke LegendList; sebelumnya `e38ee1d`, `ebd5a23`, `32b6702`, dan `e184de2` |
| Stack teridentifikasi | Expo SDK 58, React Native 0.88.2, React 19.3.0, TypeScript 6.0.3, Supabase JS 2.120.0, Zustand 5, Zod 4, LegendList 3.9.4 |
| Run CI untuk snapshot audit | [CI #204 / 50641578075](https://github.com/mbadrudin170-jpg/toko-apk/actions/runs/50641578075) |
| Hasil CI | Gagal pada ESLint, Jest, dan TypeScript |
| Submodule | `docs` dan `shared_react_native` tercantum pada `.gitmodules`; source submodule tidak berhasil dibaca lengkap dalam audit ini |
| File laporan sebelumnya | Dipertahankan di bawah sebagai riwayat audit; temuan lama yang tidak diperiksa ulang tidak dianggap otomatis selesai |

## 2. Ringkasan eksekutif

CI #204 untuk snapshot yang diaudit gagal pada ketiga job. TypeScript menemukan dua referensi setter state yang tidak berada dalam scope helper pada `src/app/detail-apk.tsx`. ESLint menemukan empat error pada file yang sama. Jest gagal pada 8 dari 16 suite dengan 32 tes gagal dari 121. Selain itu, perubahan skema menambah kolom `versi` pada definisi tabel baru tetapi tidak menambahkan migrasi untuk tabel lama dan tidak memasukkan kolom tersebut ke grant INSERT/UPDATE yang eksplisit. Fitur yang diberi label “Apk Terinstall” juga mengambil katalog APK dari Supabase, bukan daftar aplikasi yang benar-benar terpasang pada perangkat.

## 3. Temuan audit terbaru

### P1-01 — CI TypeScript gagal: setter state dipanggil dari helper di luar komponen

**Lokasi:** [src/app/detail-apk.tsx:674-701](https://github.com/mbadrudin170-jpg/toko-apk/blob/80cc4ca664391d75aed96cb60200e984ef343e11/src/app/detail-apk.tsx#L674-L701), [src/app/detail-apk.tsx:703-715](https://github.com/mbadrudin170-jpg/toko-apk/blob/80cc4ca664391d75aed96cb60200e984ef343e11/src/app/detail-apk.tsx#L703-L715), dan state komponen [src/app/detail-apk.tsx:734-752](https://github.com/mbadrudin170-jpg/toko-apk/blob/80cc4ca664391d75aed96cb60200e984ef343e11/src/app/detail-apk.tsx#L734-L752).

**Masalah dan bukti:** `muatProgresUnduhan` dan `hapusProgresUnduhan` dideklarasikan pada scope modul, tetapi memanggil `setProgresTersimpan` yang hanya dideklarasikan di dalam komponen `DetailApk`. Run CI melaporkan TS2304 pada baris 681 dan 707: `Cannot find name 'setProgresTersimpan'`. ESLint juga melaporkan `no-unsafe-call` pada dua lokasi yang sama.

**Dampak:** pemeriksaan tipe dan lint gagal; pipeline CI tidak dapat dinyatakan lulus.

**Tindakan penerapan:** ubah helper pemuatan agar mengembalikan data tervalidasi, bukan mengubah state komponen dari scope modul. Hapus mutasi state dari helper penghapusan, lalu lakukan pembaruan state pada pemanggil di dalam komponen.

**Kode solusi lengkap — ganti helper `muatProgresUnduhan`:**

```typescript
const muatProgresUnduhan = async (
  idApk: string
): Promise<ProgresUnduhanTersimpan | null> => {
  try {
    const tersimpan = await AsyncStorage.getItem(kunciProgres(idApk));
    if (tersimpan === null) {
      return null;
    }

    const hasil = ProgresUnduhanSchema.safeParse(JSON.parse(tersimpan));
    if (!hasil.success) {
      log.warn({
        idApk,
        keterangan: 'format progres unduhan tersimpan tidak valid, diabaikan',
      });
      return null;
    }

    log.debug({
      idApk,
      data: hasil.data,
      keterangan: 'progres unduhan dimuat dari lokal',
    });
    return hasil.data;
  } catch (e) {
    log.warn({
      idApk,
      pesanKesalahan: ambilPesanKesalahan(e),
      keterangan: 'gagal memuat progres unduhan dari lokal',
    });
    return null;
  }
};
```

**Kode solusi lengkap — ganti helper `hapusProgresUnduhan`:**

```typescript
const hapusProgresUnduhan = async (idApk: string): Promise<void> => {
  try {
    await AsyncStorage.removeItem(kunciProgres(idApk));
    log.debug({ idApk, keterangan: 'progres unduhan dihapus dari lokal' });
  } catch (e) {
    log.warn({
      idApk,
      pesanKesalahan: ambilPesanKesalahan(e),
      keterangan: 'gagal menghapus progres unduhan dari lokal',
    });
  }
};
```

**Penyesuaian pemanggil:** pada inisialisasi komponen, ganti `await muatProgresUnduhan(apk.id)` menjadi `setProgresTersimpan(await muatProgresUnduhan(apk.id))`. Sesudah `await hapusProgresUnduhan(idApk)` pada jalur unduhan berhasil, panggil `setProgresTersimpan(null)`. Jalur batal sudah mengosongkan state di komponen.

**Verifikasi:** jalankan kembali `npx tsc --noEmit` dan ESLint setelah perubahan. Belum dijalankan dalam audit ini.

### P1-02 — CI ESLint gagal pada pemanggilan Promise dan optional chaining

**Lokasi:** [src/app/detail-apk.tsx:985](https://github.com/mbadrudin170-jpg/toko-apk/blob/80cc4ca664391d75aed96cb60200e984ef343e11/src/app/detail-apk.tsx#L985) dan [src/app/detail-apk.tsx:1019-1021](https://github.com/mbadrudin170-jpg/toko-apk/blob/80cc4ca664391d75aed96cb60200e984ef343e11/src/app/detail-apk.tsx#L1019-L1021).

**Masalah dan bukti:** job ESLint CI melaporkan `@typescript-eslint/no-floating-promises` pada `inisialisasi()` di baris 985 dan `@typescript-eslint/no-unnecessary-condition` pada `subscription?.remove()` di baris 1020. Variabel subscription diisi secara sinkron sebelum fungsi cleanup dikembalikan.

**Dampak:** job ESLint gagal dan CI tidak lulus.

**Tindakan penerapan:** tandai pemanggilan async yang memang sengaja tidak ditunggu dengan `void`; fungsi inisialisasi sudah menangani kegagalan jaringan dan helper pemuatan progres juga menangani error internalnya. Hilangkan optional chaining pada cleanup karena subscription sudah dipastikan terisi pada jalur return.

**Kode solusi:**

```typescript
void inisialisasi();
```

```typescript
return () => {
  subscription.remove();
  log.debug({ keterangan: 'listener koneksi jaringan dihapus' });
};
```

**Verifikasi:** baca ulang dokumentasi resmi rule `@typescript-eslint/no-floating-promises` dan `@typescript-eslint/no-unnecessary-condition`, lalu jalankan ESLint pada file dan CI. Dokumentasi rule belum dibaca dalam audit ini; karena itu diagnosis ini dibatasi pada pesan dan alur kode yang terlihat, bukan klaim tinjauan rule yang lengkap.

### P1-03 — Penambahan kolom versi belum memiliki migrasi untuk database yang sudah ada dan grant tulis belum mencakup kolom baru

**Lokasi:** [supabase/schema.sql:38-50](https://github.com/mbadrudin170-jpg/toko-apk/blob/80cc4ca664391d75aed96cb60200e984ef343e11/supabase/schema.sql#L38-L50), [supabase/schema.sql:102](https://github.com/mbadrudin170-jpg/toko-apk/blob/80cc4ca664391d75aed96cb60200e984ef343e11/supabase/schema.sql#L102), dan [supabase/schema.sql:220-226](https://github.com/mbadrudin170-jpg/toko-apk/blob/80cc4ca664391d75aed96cb60200e984ef343e11/supabase/schema.sql#L220-L226). Jalur tulisnya ada pada [src/repo/apk-repo.ts:106-118](https://github.com/mbadrudin170-jpg/toko-apk/blob/80cc4ca664391d75aed96cb60200e984ef343e11/src/repo/apk-repo.ts#L106-L118) dan [src/repo/apk-repo.ts:156-164](https://github.com/mbadrudin170-jpg/toko-apk/blob/80cc4ca664391d75aed96cb60200e984ef343e11/src/repo/apk-repo.ts#L156-L164).

**Masalah dan bukti:** kolom `versi` baru dimasukkan ke `CREATE TABLE IF NOT EXISTS`. Untuk tabel yang sudah ada, perintah tersebut tidak menambahkan kolom. Bagian migrasi tabel lama yang terlihat hanya menambahkan `url_apk`, bukan `versi`. Selain itu, skema mencabut grant INSERT/UPDATE lalu memberikan hak per kolom; daftar kolom grant APK tidak menyertakan `versi`, sedangkan repository mengirim `versi` pada INSERT dan UPDATE.

**Dampak:** database yang sudah dibuat sebelum kolom versi ditambahkan tetap tidak memiliki kolom itu. Bahkan setelah kolom tersedia, operasi tulis yang menyertakan `versi` dapat ditolak karena hak kolom tidak diberikan.

**Tindakan penerapan:** tambahkan migrasi idempoten dan masukkan `versi` pada grant kolom INSERT serta UPDATE. Tempatkan migrasi setelah definisi tabel APK dan sesuaikan grant yang sudah ada.

**Kode solusi lengkap — tambahkan setelah definisi tabel APK:**

```sql
alter table public.apk
  add column if not exists versi text;
```

**Kode solusi lengkap — ganti dua grant APK:**

```sql
GRANT INSERT (
  id,
  id_penambah,
  application_id,
  nama,
  subnama,
  logo,
  url_apk,
  ukuran,
  tipe_ukuran,
  jumlah_unduhan,
  versi
) ON public.apk TO authenticated;

GRANT UPDATE (
  application_id,
  nama,
  subnama,
  logo,
  url_apk,
  ukuran,
  tipe_ukuran,
  jumlah_unduhan,
  versi
) ON public.apk TO authenticated;
```

**Verifikasi:** uji penerapan skema dua kali pada database uji; pastikan kolom tersedia setelah migrasi, INSERT dan UPDATE oleh sesi authenticated berhasil, dan hak akses kolom lain tetap dibatasi. Jangan menguji dengan mengubah database produksi. Belum ada koneksi database uji yang dijalankan pada audit ini.

### P1-04 — CI Jest gagal: 8 suite dan 32 tes

**Run:** [CI #204 / 50641578075](https://github.com/mbadrudin170-jpg/toko-apk/actions/runs/50641578075).

**Bukti:** job Jest melaporkan 8 suite gagal, 8 suite lulus, 32 tes gagal, dan 89 tes lulus dari 121. Kategori kegagalan yang terlihat pada log:
- `test/detail-apk.test.tsx` dan `test/form-ulasan-modal.test.tsx`: gagal saat suite dimuat dengan `PlatformLocalStorage` undefined.
- `test/repo/supabase-crud.test.ts`: tiga tes gagal pada pemetaan daftar APK, pengambilan satu APK, dan nilai default `bolehTambahApk`.
- `test/detail-apk-pengembang.test.tsx`, `test/detail-profil.test.tsx`, dan `test/form-apk.test.tsx`: beberapa tes gagal karena dispatcher React null saat hook `useMemo`/ `useCallback` digunakan.
- `test/login.test.tsx`: enam tes gagal.
- `test/profil.test.tsx`: mock `useDialogKonfirmasiStore` bukan fungsi.

**Dampak:** rangkaian regresi otomatis tidak lulus. Penyebab akar setiap kelompok belum dapat dipastikan hanya dari ringkasan log.

**Solusi:** belum ada kode solusi yang dapat diverifikasi untuk semua kegagalan. Baca stack trace lengkap dan implementasi/mock pada masing-masing suite, kemudian kelompokkan penyebab berdasarkan konfigurasi Jest, mock React, mock submodule, serta kontrak repository. Jangan menambahkan dependency atau mengubah mock secara massal sebelum penyebabnya terbukti.

**Verifikasi:** job CI yang diperiksa adalah run #204 saja. Tidak menjalankan Jest lokal dan tidak memicu workflow.

### P2-01 — Menu “Apk Terinstall” menampilkan katalog APK, bukan aplikasi yang terpasang di perangkat

**Lokasi:** [src/app/(tabs)/profil.tsx:188-202](https://github.com/mbadrudin170-jpg/toko-apk/blob/80cc4ca664391d75aed96cb60200e984ef343e11/src/app/(tabs)/profil.tsx#L188-L202) dan [src/app/pembaruan-apk.tsx:116-151](https://github.com/mbadrudin170-jpg/toko-apk/blob/80cc4ca664391d75aed96cb60200e984ef343e11/src/app/pembaruan-apk.tsx#L116-L151).

**Masalah dan bukti:** menu membuka layar `/pembaruan-apk`. Layar tersebut memanggil `ambilSemuaApk()` dari repository Supabase lalu memfilter data berdasarkan status versi. Tidak ditemukan pembacaan daftar package aplikasi Android yang benar-benar terpasang.

**Dampak:** nama menu memberi ekspektasi bahwa pengguna melihat aplikasi yang sudah terpasang, padahal yang ditampilkan adalah katalog APK di server. Hasilnya dapat berbeda dari kondisi perangkat.

**Solusi:** tentukan salah satu kontrak fitur: jika tujuannya katalog dan pemeriksaan versi rilis, ubah label menjadi “Pembaruan APK” atau nama yang sesuai; jika tujuannya daftar aplikasi terpasang, implementasikan pembacaan package terpasang pada Android dan hubungkan hasilnya dengan katalog. Kode solusi belum dapat diberikan karena mekanisme native yang tersedia pada submodule privat belum dapat diperiksa dan keputusan produk belum dipastikan.

### P2-02 — Pemeriksaan versi belum mengambil versi rilis terbaru dari GitHub

**Lokasi:** [src/app/pembaruan-apk.tsx:35-53](https://github.com/mbadrudin170-jpg/toko-apk/blob/80cc4ca664391d75aed96cb60200e984ef343e11/src/app/pembaruan-apk.tsx#L35-L53), [src/app/pembaruan-apk.tsx:116-151](https://github.com/mbadrudin170-jpg/toko-apk/blob/80cc4ca664391d75aed96cb60200e984ef343e11/src/app/pembaruan-apk.tsx#L116-L151), dan [src/lib/ukuran-apk.ts:121-151](https://github.com/mbadrudin170-jpg/toko-apk/blob/80cc4ca664391d75aed96cb60200e984ef343e11/src/lib/ukuran-apk.ts#L121-L151).

**Masalah dan bukti:** `cekVersiTerbaru` mengambil `tag` dari URL APK yang tersimpan melalui `parsingRuteGithub`, lalu membandingkannya dengan `apk.versi`. Fungsi ini tidak meminta GitHub API untuk mengetahui release/tag terbaru saat ini. URL yang sama menjadi sumber nilai pembanding, sehingga rilis baru yang diterbitkan setelah URL disimpan tidak akan terdeteksi.

**Dampak:** label “Bisa Diupdate” tidak membuktikan adanya versi baru di GitHub. Pemeriksaan dapat tetap menampilkan status lama meskipun pemilik repository telah menerbitkan release baru.

**Solusi:** ambil metadata release terbaru dari API GitHub berdasarkan pemilik dan repository, validasi respons eksternal, lalu bandingkan tag terbaru dengan versi terpasang/versi tersimpan yang memiliki definisi jelas. Perlu dipastikan juga apakah URL berisi tag tertentu atau tautan aset pada latest release. Kode solusi belum ditulis karena kontrak versi aplikasi dan perilaku untuk repository tanpa release atau banyak aset APK belum ditetapkan.

### P2-03 — Tab hasil map belum diberi React key

**Lokasi:** [src/app/pembaruan-apk.tsx:237-245](https://github.com/mbadrudin170-jpg/toko-apk/blob/80cc4ca664391d75aed96cb60200e984ef343e11/src/app/pembaruan-apk.tsx#L237-L245).

**Masalah dan bukti:** `TABEL_TAB.map` merender `TabPembaruan` tanpa prop `key`. Key yang ada di dalam `TabPembaruan` ditempatkan pada elemen `Pressable`, bukan pada elemen hasil map yang menjadi anak langsung.

**Dampak:** React dapat mengeluarkan peringatan key dan rekonsiliasi elemen daftar tidak memiliki identitas eksplisit.

**Tindakan penerapan:** tambahkan `key={kunci}` pada `TabPembaruan`.

**Kode solusi lengkap — ganti blok map:**

```tsx
{TABEL_TAB.map(({ kunci, label }) => (
  <TabPembaruan
    key={kunci}
    kunci={kunci}
    label={label}
    aktif={tabAktif === kunci}
    onTekan={handlePilihTab}
  />
))}
```

**Verifikasi:** jalankan ESLint dan tes layar Pembaruan APK. Belum dijalankan.

### P2-04 — Penghitung unduhan belum terhubung ke alur unduh

**Lokasi:** [src/repo/apk-repo.ts:177-200](https://github.com/mbadrudin170-jpg/toko-apk/blob/80cc4ca664391d75aed96cb60200e984ef343e11/src/repo/apk-repo.ts#L177-L200), [src/app/detail-apk.tsx:826-939](https://github.com/mbadrudin170-jpg/toko-apk/blob/80cc4ca664391d75aed96cb60200e984ef343e11/src/app/detail-apk.tsx#L826-L939), dan [src/app/detail-apk.tsx:180-224](https://github.com/mbadrudin170-jpg/toko-apk/blob/80cc4ca664391d75aed96cb60200e984ef343e11/src/app/detail-apk.tsx#L180-L224).

**Masalah dan bukti:** repository menyediakan `catatUnduhan`, tetapi tidak ditemukan pemanggilan fungsi tersebut di alur unduh layar Detail APK. Implementasi helper juga menggunakan `klien.raw()` melalui `any` untuk membuat ekspresi increment; API tersebut belum dibuktikan tersedia pada Supabase JS yang dipakai proyek.

**Dampak:** angka unduhan yang ditampilkan tidak bertambah dari alur unduh yang diperiksa. Implementasi increment juga tidak memiliki kontrak tipe yang aman.

**Solusi:** hubungkan pencatatan ke titik sukses yang benar-benar menandakan unduhan selesai, bukan saat tombol ditekan. Gunakan operasi database atomik melalui RPC/function SQL atau mekanisme server yang sesuai, lalu periksa RLS dan cegah hitungan ganda pada retry. Kode siap-terapkan belum diberikan karena desain atomik dan kebijakan pencatatan belum diverifikasi pada backend aktif.

## 4. Kualitas struktur dan perubahan terbaru

- Pemisahan `TabPembaruan` dan `BarisPembaruanApk` membuat unit UI lebih mudah dibaca. Daftar menggunakan `keyExtractor` berbasis ID.
- Peralihan `FlatList` ke `LegendList` pada commit terakhir tidak dengan sendirinya membuktikan peningkatan performa; pengukuran runtime pada daftar nyata belum tersedia. `recycleItems` perlu diuji dengan item yang memiliki state lokal sebelum diterapkan ke baris yang lebih kompleks.
- `src/app/(tabs)/profil.tsx` menggunakan ikon `settings` yang sama untuk Pengaturan dan Apk Terinstall, serta menyisakan komentar `// ubah icon nya`. Ini catatan kerapian/UX prioritas rendah, bukan bug fungsional.
- Definisi `versi` sudah ditambahkan pada model dan pemetaan repository, tetapi migrasi SQL dan grant belum sinkron sebagaimana P1-03.
- Tidak ada perubahan source yang dilakukan oleh audit ini.

## 5. Status CI terbaru yang diperiksa

Run [CI #204 / 50641578075](https://github.com/mbadrudin170-jpg/toko-apk/actions/runs/50641578075), untuk snapshot commit `80cc4ca664391d75aed96cb60200e984ef343e11`:

| Job | Status |
|---|---|
| `eslint` | Gagal — 4 error dan 1 warning |
| `jest` | Gagal — 8 suite gagal, 8 lulus; 32 tes gagal, 89 lulus dari 121 |
| `typescript` | Gagal — TS2304 pada `setProgresTersimpan` di baris 681 dan 707 |

Run yang diperiksa: [GitHub Actions #204](https://github.com/mbadrudin170-jpg/toko-apk/actions/runs/50641578075). Hanya run CI yang dikembalikan untuk commit audit ini diperiksa; run CI historis sebelumnya tidak digunakan sebagai pengganti. Workflow tidak dijalankan, diulang, atau diubah.

## 6. Cakupan dan keterbatasan audit terbaru

File yang dibaca langsung pada snapshot terbaru meliputi README, package.json, .gitmodules, app.json, workflow CI, layar Profil, layar Pembaruan APK, layar Detail APK (termasuk alur unduhan), model APK, repository APK, skema Supabase, store APK, serta tes Detail APK. Lima commit terbaru ditinjau melalui diff.

Belum diperiksa lengkap: seluruh file source dan test repository, seluruh file workflow selain CI yang relevan, seluruh struktur direktori, isi submodule privat `shared_react_native`, seluruh rules dan skill yang dipasang di submodule `docs`, referensi repository `referensi_github/`, konfigurasi Supabase aktif, serta perilaku runtime di perangkat. Karena itu hasil ini tetap **AUDIT PARSIAL**, bukan pernyataan bahwa seluruh repository bebas masalah.

Tidak menjalankan Prettier, ESLint, TypeScript, Jest, build, atau perintah terminal. Hasil pemeriksaan otomatis berasal dari log CI #204 yang sudah tersedia. Tidak mengubah kode, konfigurasi, database, workflow, submodule, atau branch.

---

# Riwayat laporan audit sebelumnya

Konten audit sebelumnya dipertahankan di bawah ini sebagai riwayat. Status temuan lama yang tidak diverifikasi ulang pada snapshot `80cc4ca664391d75aed96cb60200e984ef343e11` tidak boleh dianggap selesai hanya karena laporan terbaru ditambahkan.

# Hasil Audit Kode — toko-apk

**AUDIT PARSIAL.** Audit lanjutan dilakukan pada branch `main`, commit `45a2ee256e3a59bd879250afe8f99e48ab29a4b3`, 17 Desember 2026. Perubahan setelah snapshot sebelumnya mencakup perbaikan symlink root, pembaruan laporan, dan perubahan store ulasan. Seluruh perubahan tersebut diperiksa sesuai cakupan yang dapat diverifikasi; audit implementasi tetap parsial. Perbandingan dengan laporan sebelumnya (`e9b6c8a47b73ad8e481428887543c5259fb3912b`) menunjukkan dua commit baru yang mengubah 9 file kode dan tes. Perubahan tersebut diperiksa ulang bersama hasil CI terbaru. Audit tetap parsial karena tidak seluruh file proyek ditelusuri mendalam dan submodule privat `shared_react_native` tidak dapat dibaca langsung.

## 1. Metadata audit

| Item | Hasil |
|---|---|
| Repository | [mbadrudin170-jpg/toko-apk](https://github.com/mbadrudin170-jpg/toko-apk) |
| Branch / commit yang diperiksa | `main` / `45a2ee256e3a59bd879250afe8f99e48ab29a4b3` |
| Perubahan sejak laporan sebelumnya | 2 commit; 9 file berubah: layar Profil, layar Dummy, 4 model dummy, repository APK, dan 2 file tes |
| Perbandingan dengan laporan sebelumnya | 2 commit setelah `e9b6c8a`; 9 file kode/tes berubah dan diperiksa ulang |
| Stack | Expo SDK 58, React Native 0.88.2, React 19.3, TypeScript 6, Supabase JS 2, Zustand 5, Zod 4 |
| Inventaris Git | 138 entri pohon, tidak terpotong; 70 file kode/konfigurasi/SQL/workflow/tes |
| Submodule docs | `3413eec0637174941a7d4713a2a7c4750274cc74` |
| Submodule shared_react_native | `7fcc62d7f28a104248f9b71814660c8489f3c68` |
| CI terbaru | [Run #187 / 50057739058](https://github.com/mbadrudin170-jpg/toko-apk/actions/runs/50057739058) |
| Commit penyimpanan laporan | `4fa679c73acb4d246f0ad5703b7a206dd5564dee` (commit yang memuat laporan audit lengkap sebelum pembaruan metadata akhir) |

## 2. Ringkasan eksekutif

Run CI terbaru pada branch `main` adalah run #187 dan menguji commit `45a2ee256e3a59bd879250afe8f99e48ab29a4b3`. TypeScript dan ESLint lulus setelah symlink root diubah menjadi target relatif. Jest masih gagal pada 6 dari 15 suite (32 tes gagal dari 94), termasuk fixture baris APK yang tidak memenuhi skema Zod, tes komponen Hooks yang gagal dengan dispatcher React null, mock submodule Profil yang tidak sesuai, dan ekspektasi Login yang belum terpenuhi. Commit baru juga memperkenalkan dua masalah pada alur data dummy: pemetaan ID pengguna memakai kunci yang berbeda, dan sebagian ID dummy bukan UUID v4 sehingga operasi hapus tidak dapat mengenali semua baris yang dibuat.

Audit ulang juga menemukan jalur penghitung unduhan belum berfungsi: tampilan selalu menunjukkan angka 100, helper repository memakai `klien.raw()` yang tidak merupakan API Supabase JS, dan jalur unduhan pada layar Detail APK tidak memanggil helper tersebut. Penghapusan ulasan dari store masih hanya mengubah state lokal. Workflow release juga sengaja membolehkan fallback penandatanganan debug bila secret keystore tidak tersedia; ini berisiko menghasilkan APK release yang tidak cocok untuk pembaruan aplikasi berikutnya.

SQL terbaru menunjukkan policy RLS berbasis pemilik untuk tabel dan Storage. Namun README masih menyatakan RLS belum membatasi pemilik dan deskripsi CI hanya menyebut TypeScript; dokumentasi itu sudah tidak sesuai dengan kode saat ini.

## 3. Cakupan pemeriksaan

Pohon Git pada commit audit diperiksa penuh (138 entri, 112 blob, tidak terpotong). Selain file yang telah diperiksa pada audit sebelumnya, sembilan file yang berubah sejak laporan sebelumnya ditinjau ulang, termasuk layar Profil, layar Dummy, model dummy, repository APK, dan dua file tes. Pemeriksaan tetap tidak mencakup pembacaan mendalam seluruh file kode pada pohon.

Pemeriksaan ini tetap parsial: tidak seluruh 70 file kode dibaca dan ditelusuri; seluruh alur UI dan pemanggil setiap repository belum ditelusuri; submodule privat `shared_react_native` tidak dapat dibaca sehingga kontrak implementasi internalnya hanya dapat dinilai dari pemakaian dan mock di repository induk. Tidak ada akses ke proyek Supabase aktif untuk menjalankan pengujian RLS. Tidak ada build, tes lokal, lint lokal, Prettier, atau migrasi SQL yang dijalankan.

Submodule `docs` pada snapshot proyek dipatok ke SHA `3413eec0637174941a7d4713a2a7c4750274cc74`. Pada snapshot sebelumnya, root `AGENTS.md`, `MEMORI.md`, `.agents`, dan `eslint.config.js` merupakan symlink absolut. Commit audit terbaru telah mengubah target ke path relatif di submodule `docs`, sehingga masalah portabilitas symlink root dinyatakan teratasi. Submodule privat `shared_react_native` dipatok ke SHA `7fcc62d7f28a104248f9b71814660c8489f3c68` dan tidak diaudit langsung. Folder `referensi_github/` tidak ditemukan pada pohon repository, sehingga tidak ada repository referensi proyek yang dapat diperiksa.

## 4. Temuan terkonfirmasi

### P1-01 — (TERATASI) ESLint CI gagal karena beberapa symlink memakai path absolut

**Lokasi dan bukti**

- [eslint.config.js](https://github.com/mbadrudin170-jpg/toko-apk/blob/ecd02861716e7dadc2cf77de7b9ac23a5e77c8b7/eslint.config.js) adalah symlink dengan target `/home/thefarmercompanyba/toko-apk/docs/react_expo/eslint.config.js`.
- [AGENTS.md](https://github.com/mbadrudin170-jpg/toko-apk/blob/ecd02861716e7dadc2cf77de7b9ac23a5e77c8b7/AGENTS.md), [MEMORI.md](https://github.com/mbadrudin170-jpg/toko-apk/blob/ecd02861716e7dadc2cf77de7b9ac23a5e77c8b7/MEMORI.md), dan [.agents](https://github.com/mbadrudin170-jpg/toko-apk/tree/ecd02861716e7dadc2cf77de7b9ac23a5e77c8b7/.agents) juga merupakan symlink absolut ke lokasi yang sama.
- [Workflow CI](https://github.com/mbadrudin170-jpg/toko-apk/blob/ecd02861716e7dadc2cf77de7b9ac23a5e77c8b7/.github/workflows/ci.yml#L20-L50) menjalankan `npm run lint`.
- Log [CI run #183](https://github.com/mbadrudin170-jpg/toko-apk/actions/runs/50052307914) menunjukkan Expo CLI tidak menemukan konfigurasi ESLint, mencoba konfigurasi otomatis, lalu gagal dengan `ENOENT` saat membuka `/home/runner/work/toko-apk/toko-apk/eslint.config.js`.

**Dampak**

Job lint tidak pernah memeriksa source code. Symlink instruksi agent dan memori juga hanya berfungsi pada checkout yang memiliki path absolut persis seperti Cloud Shell; pada mesin atau runner lain targetnya tidak ada.

**Tindakan penerapan dan kode solusi lengkap**

Dari root repository, ganti empat symlink menjadi target relatif terhadap root:

```bash
ln -sfn docs/react_expo/eslint.config.js eslint.config.js
ln -sfn docs/AGENTS.md AGENTS.md
ln -sfn docs/MEMORI.md MEMORI.md
ln -sfn docs/.agents .agents
```

Target-target tersebut tersedia pada submodule docs yang dipatok di snapshot ini. Verifikasi dengan:

```bash
readlink eslint.config.js
readlink AGENTS.md
readlink MEMORI.md
readlink .agents
test -f eslint.config.js
test -f AGENTS.md
test -f MEMORI.md
test -d .agents/rules
```

**Verifikasi**

Teratasi pada commit `45a2ee256e3a59bd879250afe8f99e48ab29a4b3`: target symlink sekarang relatif (`docs/react_expo/eslint.config.js`, `docs/AGENTS.md`, `docs/MEMORI.md`, `docs/.agents`). CI run #187 menjalankan job ESLint dengan hasil sukses. Job TypeScript juga sukses.

### P1-02 — (TERATASI) Fixture TypeScript belum mengikuti model APK terbaru

**Status pada commit terbaru**

Commit baru menambahkan `jumlahUnduhan: 0` pada dua fixture layar Beranda dan empat argumen `tambahApk`. Job TypeScript pada CI run #183 sekarang lulus. Temuan tipe yang dilaporkan pada audit sebelumnya sudah teratasi.

**Sisa masalah terkait fixture database**

Objek `barisApkSatu` pada [test/repo/supabase-crud.test.ts:122-132](https://github.com/mbadrudin170-jpg/toko-apk/blob/ecd02861716e7dadc2cf77de7b9ac23a5e77c8b7/test/repo/supabase-crud.test.ts#L122-L132) masih tidak mengisi `jumlah_unduhan`, padahal [src/repo/baris-supabase.ts:141-151](https://github.com/mbadrudin170-jpg/toko-apk/blob/ecd02861716e7dadc2cf77de7b9ac23a5e77c8b7/src/repo/baris-supabase.ts#L141-L151) mewajibkannya pada skema Zod. Karena itu tes repository masih gagal saat baris tersebut divalidasi; rincian dan kode fixture lengkap dicatat pada P1-03.

**Verifikasi**

CI run #183: TypeScript lulus. Tes Jest tetap gagal, sehingga perbaikan fixture belum lengkap pada batas data database.
 
### P1-03 — Jest gagal pada 6 suite; beberapa tes memanggil komponen Hooks secara langsung

**Lokasi dan bukti**

- [Form APK](https://github.com/mbadrudin170-jpg/toko-apk/blob/ecd02861716e7dadc2cf77de7b9ac23a5e77c8b7/test/form-apk.test.tsx#L399-L410) memanggil `FormApk()` langsung; log gagal pada `useMemo`.
- [Detail APK Pengembang](https://github.com/mbadrudin170-jpg/toko-apk/blob/ecd02861716e7dadc2cf77de7b9ac23a5e77c8b7/test/detail-apk-pengembang.test.tsx#L190-L215) memanggil `DetailApkPengembang()` langsung; log gagal pada `useMemo`.
- [Detail Profil](https://github.com/mbadrudin170-jpg/toko-apk/blob/ecd02861716e7dadc2cf77de7b9ac23a5e77c8b7/test/detail-profil.test.tsx#L200-L245) memanggil `DetailProfil()` langsung; log gagal pada `useCallback`.
- [Tes Login](https://github.com/mbadrudin170-jpg/toko-apk/blob/ecd02861716e7dadc2cf77de7b9ac23a5e77c8b7/test/login.test.tsx#L250-L290) juga menjalankan `Login()` langsung melalui `renderLogin`; dua tes tidak menemukan label aksesibilitas yang diharapkan.
- [Mock komponen Profil](https://github.com/mbadrudin170-jpg/toko-apk/blob/ecd02861716e7dadc2cf77de7b9ac23a5e77c8b7/test/profil.test.tsx#L42-L48) tidak menyediakan `useDialogKonfirmasiStore`, padahal layar Profil memanggil hook tersebut.
- [Run CI #183](https://github.com/mbadrudin170-jpg/toko-apk/actions/runs/50052307914) melaporkan 6 suite gagal, 9 lulus; 32 tes gagal dan 62 lulus. Suite gagal: `test/repo/supabase-crud.test.ts`, `test/detail-apk-pengembang.test.tsx`, `test/login.test.tsx`, `test/detail-profil.test.tsx`, `test/profil.test.tsx`, dan `test/form-apk.test.tsx`.

**Dampak**

Gerbang tes belum dapat diandalkan. Pemanggilan fungsi komponen secara langsung bukan cara merender komponen React yang memakai Hooks. Mock yang tidak mengikuti ekspor submodule juga menyebabkan kegagalan terpisah. Kegagalan Login perlu ditelusuri terhadap label yang benar-benar dirender; tidak cukup mengganti ekspektasi tanpa memeriksa kontrak aksesibilitas.

**Solusi dan kode lengkap untuk fixture database**

Pada `test/repo/supabase-crud.test.ts`, ganti deklarasi `barisApkSatu` dengan objek lengkap berikut agar cocok dengan skema Zod:

```ts
const barisApkSatu: Record<string, unknown> = {
  id: 'apk-1',
  id_penambah: 'pengguna-1',
  application_id: 'com.toko.satu',
  nama: 'Aplikasi Satu',
  subnama: 'Sosial',
  logo: 'https://example.invalid/logo.png',
  url_apk: '',
  ukuran: 12,
  tipe_ukuran: TipeUkuran.MB,
  jumlah_unduhan: 0,
};
```

Untuk suite komponen, gunakan renderer React Native yang benar-benar kompatibel dengan versi React/Expo proyek dan jalankan komponen melalui renderer tersebut; jangan memanggil fungsi komponen secara langsung. Kode pengganti lengkap untuk harness belum dapat diverifikasi karena `shared_react_native` adalah submodule privat yang tidak dapat diperiksa langsung, dan dependency renderer pengujian yang sesuai belum tersedia/terverifikasi pada konfigurasi proyek. Mock Profil juga harus disesuaikan dengan ekspor dan tipe hook yang sebenarnya dari submodule tersebut. Jangan menambahkan mock fungsi tebakan atau mengubah label UI hanya untuk membuat tes hijau.

**Verifikasi**

CI run #183: Jest gagal pada 6 dari 15 suite (32 dari 94 tes). TypeScript lulus. Tes lokal tidak dijalankan.

### P2-01 — Penghitung unduhan selalu menampilkan 100 dan implementasi pencatatannya tidak valid

**Lokasi dan bukti**

- [Model APK](https://github.com/mbadrudin170-jpg/toko-apk/blob/ecd02861716e7dadc2cf77de7b9ac23a5e77c8b7/src/dummy/apk-dummy.ts#L6-L19) dan [pemetaan repository APK](https://github.com/mbadrudin170-jpg/toko-apk/blob/ecd02861716e7dadc2cf77de7b9ac23a5e77c8b7/src/repo/apk-repo.ts#L25-L58) sudah menyediakan `jumlahUnduhan`.
- [Komponen statistik Detail APK](https://github.com/mbadrudin170-jpg/toko-apk/blob/ecd02861716e7dadc2cf77de7b9ac23a5e77c8b7/src/app/detail-apk.tsx#L155-L180) selalu memformat angka literal `100`, bukan nilai dari `apk.jumlahUnduhan`.
- [Helper catatUnduhan](https://github.com/mbadrudin170-jpg/toko-apk/blob/ecd02861716e7dadc2cf77de7b9ac23a5e77c8b7/src/repo/apk-repo.ts#L170-L198) memakai `klien.raw(ekspresi)` setelah memaksa klien menjadi `any` dan menonaktifkan diagnostic ESLint. Supabase JS client yang dipakai tidak menyediakan API `raw()` tersebut.
- [Alur unduhan layar Detail APK](https://github.com/mbadrudin170-jpg/toko-apk/blob/ecd02861716e7dadc2cf77de7b9ac23a5e77c8b7/src/app/detail-apk.tsx#L735-L835) mengunduh dan membuka APK, tetapi tidak memanggil `catatUnduhan`. Store APK juga belum mengekspos aksi pencatatan unduhan.
- [Policy update APK](https://github.com/mbadrudin170-jpg/toko-apk/blob/ecd02861716e7dadc2cf77de7b9ac23a5e77c8b7/supabase/schema.sql#L260-L278) hanya mengizinkan pemilik APK memperbarui barisnya. Jadi update langsung oleh pengguna umum juga akan ditolak RLS.

**Dampak**

Semua APK menampilkan jumlah unduhan 100 meskipun data database berbeda. Jika helper `catatUnduhan` dipanggil, pemanggilan `klien.raw` berisiko gagal saat runtime; jika diganti update biasa, RLS tetap menolak pengguna yang bukan pemilik APK. Penghitungan belum terhubung ke alur unduhan.

**Tindakan penerapan dan solusi yang dapat diverifikasi**

Perbaikan tampilan yang aman adalah membaca nilai model, bukan angka literal. Pada komponen `BagianDetailApk`, gunakan deklarasi berikut:

```tsx
const BagianDetailApk = memo(function BagianDetailApk({
  apk,
  rataRataBintangTeks,
  jumlahUlasanTeks,
  unduh,
  onBerikanUlasan,
}: BagianDetailApkProps) {
  const tema = useTheme();
  const {
    logo,
    nama,
    subnama,
    tipeUkuran,
    ukuran,
    urlApk,
    jumlahUnduhan,
  } = apk;
  const ukuranTeks = `${ukuran} ${tipeUkuran}`;
  const jumlahUnduhanTeks = pemformatJumlahRingkas.format(jumlahUnduhan);
  const punyaUrlApk = urlApk.length > 0;
  log.debug({
    nama,
    rataRataBintangTeks,
    jumlahUlasanTeks,
    ukuranTeks,
    jumlahUnduhanTeks,
    punyaUrlApk,
  });

  return (
    <Column>
      <Row>
        <Image contentFit="cover" source={{ uri: logo }} style={styles.logo} />
        <Column>
          <ThemedText>{nama}</ThemedText>
          <ThemedText>{subnama}</ThemedText>
        </Column>
      </Row>
      <Row style={styles.barStatistik}>
        <Column style={styles.kolomStatistik}>
          <LabelBintang rataRataBintangTeks={rataRataBintangTeks} />
          <ThemedText type="small" themeColor="textSecondary">
            {jumlahUlasanTeks} ulasan
          </ThemedText>
        </Column>
        <Column style={styles.kolomStatistik}>
          <Ionicons name="cube-sharp" size={20} color={tema.textSecondary} />
          <ThemedText type="small" themeColor="textSecondary">
            {ukuranTeks}
          </ThemedText>
        </Column>
        <Column style={styles.kolomStatistik}>
          <Ionicons
            name="download-sharp"
            size={20}
            color={tema.textSecondary}
          />
          <ThemedText type="small" themeColor="textSecondary">
            {jumlahUnduhanTeks}
          </ThemedText>
        </Column>
      </Row>
      <TouchableOpacity
        onPress={unduh}
        style={[
          styles.tombolInstall,
          { backgroundColor: tema.backgroundSelected },
        ]}
      >
        <Ionicons name="download-outline" size={20} color={tema.text} />
        <ThemedText>Install</ThemedText>
      </TouchableOpacity>
      <TouchableOpacity
        onPress={onBerikanUlasan}
        style={[
          styles.tombolInstall,
          { backgroundColor: tema.backgroundElement },
        ]}
      >
        <Ionicons name="chatbubble-outline" size={20} color={tema.text} />
        <ThemedText>Berikan Ulasan</ThemedText>
      </TouchableOpacity>
      {!punyaUrlApk ? (
        <ThemedText
          type="small"
          themeColor="textSecondary"
          style={styles.teksKeterangan}
        >
          Berkas APK belum tersedia untuk aplikasi ini.
        </ThemedText>
      ) : null}
    </Column>
  );
});
```

**Solusi pencatatan ke database belum dapat diberikan sebagai kode siap-terapkan.** Perlu diputuskan apakah penghitung bertambah saat unduhan selesai, saat pemasang Android dibuka, atau setelah pemasangan berhasil; perlu juga dipastikan apakah pengguna tanpa login boleh dihitung. Karena policy RLS hanya memberi hak update kepada pemilik, solusi yang benar memerlukan RPC/database function atomik dengan hak akses dan pembatasan penyalahgunaan yang dirancang secara eksplisit. Mengganti `klien.raw()` dengan update angka biasa tidak menyelesaikan atomicity maupun RLS.

**Verifikasi**

Belum diperbaiki atau diuji. Tes Detail APK saat ini justru mengharapkan angka `100`, sehingga tes juga harus diperbarui setelah perilaku produk ditetapkan.

### P2-02 — Aksi hapus ulasan di store hanya menghapus state lokal

**Lokasi dan bukti**

- [Store ulasan](https://github.com/mbadrudin170-jpg/toko-apk/blob/ecd02861716e7dadc2cf77de7b9ac23a5e77c8b7/src/store/ulasan-store.ts#L12-L25) mendeklarasikan `hapusUlasan` sebagai fungsi sinkron.
- [Implementasi hapus store](https://github.com/mbadrudin170-jpg/toko-apk/blob/ecd02861716e7dadc2cf77de7b9ac23a5e77c8b7/src/store/ulasan-store.ts#L58-L68) hanya menyaring array Zustand.
- [Repository ulasan](https://github.com/mbadrudin170-jpg/toko-apk/blob/ecd02861716e7dadc2cf77de7b9ac23a5e77c8b7/src/repo/ulasan-repo.ts#L145-L155) sudah memiliki fungsi `hapusUlasan(id)` ke Supabase.
- Aksi tambah ulasan sekarang sudah memanggil repository; temuan lama yang menyatakan tambah dan hapus sama-sama lokal sudah tidak sepenuhnya benar.

**Dampak**

Jika aksi store hapus dipakai, ulasan hilang hanya dari tampilan saat ini dan muncul kembali setelah data dimuat dari Supabase. Belum ditemukan alur UI penghapusan yang aktif pada layar Detail APK yang diperiksa, sehingga dampak saat ini terutama pada kontrak aksi store.

**Tindakan penerapan dan kode solusi lengkap**

Jika aksi hapus store memang akan dipakai, ubah import repository, tipe aksi, dan implementasi. Pada import repository:

```ts
import {
  ambilSemuaUlasan as ambilSemuaUlasanDiRepo,
  hapusUlasan as hapusUlasanDiRepo,
  tambahUlasan as tambahUlasanDiRepo,
} from '../repo/ulasan-repo';
```

Pada `UlasanState`:

```ts
hapusUlasan: (id: string) => Promise<void>;
```

Ganti implementasi aksi:

```ts
hapusUlasan: async (id) => {
  const daftarSaatIni = get().daftarUlasan;
  const ulasanDihapus = daftarSaatIni.find((item) => item.id === id);
  log.debug({ id, ulasanDihapus, keterangan: 'mulai menghapus ulasan' });
  await hapusUlasanDiRepo(id);
  const daftarBaru = get().daftarUlasan.filter((item) => item.id !== id);
  log.debug({ id, daftarBaru, keterangan: 'ulasan berhasil dihapus dari backend dan state' });
  set({ daftarUlasan: daftarBaru });
},
```

State baru hanya diperbarui setelah penghapusan Supabase berhasil; galat repository diteruskan ke pemanggil.

**Verifikasi**

Belum diperbaiki atau diuji. Tambahkan tes store untuk sukses, kegagalan repository (state harus tetap), dan penghapusan id yang tidak ditemukan bila aksi ini diaktifkan pada UI.

### P2-03 — Workflow release dapat menerbitkan APK dengan signing debug saat secret tidak lengkap

**Lokasi dan bukti**

- [Workflow release](https://github.com/mbadrudin170-jpg/toko-apk/blob/ecd02861716e7dadc2cf77de7b9ac23a5e77c8b7/.github/workflows/release.yml#L48-L90) secara eksplisit melewati penyiapan keystore jika `ANDROID_KEYSTORE_BASE64` kosong dan tetap melanjutkan build serta unggah release.
- [Plugin signing](https://github.com/mbadrudin170-jpg/toko-apk/blob/ecd02861716e7dadc2cf77de7b9ac23a5e77c8b7/plugins/withSigningKeystore.js#L6-L43) tidak menyuntikkan konfigurasi signing bila salah satu dari empat variabel signing tidak tersedia; komentar plugin menyatakan build memakai signing debug bawaan.

**Dampak**

Jika secret belum dibuat atau hanya sebagian yang terisi, workflow release tetap dapat menerbitkan APK yang ditandatangani debug. APK seperti itu tidak cocok sebagai jalur pembaruan produksi yang mempertahankan sertifikat signing yang sama. Ini adalah risiko konfigurasi; audit ini tidak memeriksa hasil APK release aktual.

**Tindakan penerapan dan kode solusi lengkap**

Jika workflow `release.yml` memang khusus rilis produksi, tambahkan langkah validasi berikut sebelum langkah `Siapkan keystore penandatanganan`. Jalur debug tetap dapat memakai fallback melalui workflow debug.

```yaml
      - name: Validasi secret signing release
        env:
          ANDROID_KEYSTORE_BASE64: ${{ secrets.ANDROID_KEYSTORE_BASE64 }}
          ANDROID_KEYSTORE_PASSWORD: ${{ secrets.ANDROID_KEYSTORE_PASSWORD }}
          ANDROID_KEY_PASSWORD: ${{ secrets.ANDROID_KEY_PASSWORD }}
        run: |
          test -n "$ANDROID_KEYSTORE_BASE64" || {
            echo "Secret ANDROID_KEYSTORE_BASE64 wajib untuk release."
            exit 1
          }
          test -n "$ANDROID_KEYSTORE_PASSWORD" || {
            echo "Secret ANDROID_KEYSTORE_PASSWORD wajib untuk release."
            exit 1
          }
          test -n "$ANDROID_KEY_PASSWORD" || {
            echo "Secret ANDROID_KEY_PASSWORD wajib untuk release."
            exit 1
          }
```

Langkah ini mencegah workflow melanjutkan build release bila secret tidak lengkap. Validasi isi keystore dan alias yang sudah ada tetap dipertahankan.

**Verifikasi**

Belum diperbaiki atau diuji. Tidak ada workflow build/release yang dijalankan atau diulang oleh audit.

### P2-04 — README tidak sesuai dengan implementasi SQL, store ulasan, dan CI

**Lokasi dan bukti**

- [README bagian fitur/data](https://github.com/mbadrudin170-jpg/toko-apk/blob/ecd02861716e7dadc2cf77de7b9ac23a5e77c8b7/README.md#L10-L20) menyatakan tambah dan hapus ulasan sama-sama lokal, padahal tambah sekarang memanggil repository; hanya hapus store yang masih lokal.
- [README bagian RLS](https://github.com/mbadrudin170-jpg/toko-apk/blob/ecd02861716e7dadc2cf77de7b9ac23a5e77c8b7/README.md#L45-L70) menyatakan policy belum membatasi pemilik, sedangkan [schema SQL](https://github.com/mbadrudin170-jpg/toko-apk/blob/ecd02861716e7dadc2cf77de7b9ac23a5e77c8b7/supabase/schema.sql#L250-L314) sudah memiliki policy pemilik untuk tabel dan policy folder untuk Storage.
- Bagian workflow README menyebut CI hanya memeriksa TypeScript, padahal [workflow CI](https://github.com/mbadrudin170-jpg/toko-apk/blob/ecd02861716e7dadc2cf77de7b9ac23a5e77c8b7/.github/workflows/ci.yml#L20-L90) memiliki tiga job: ESLint, Jest, dan TypeScript.

**Dampak**

Dokumentasi mengarahkan pemilik proyek untuk menganggap RLS belum diterapkan padahal SQL sudah memiliki policy, dan memberi gambaran yang salah tentang operasi ulasan serta gerbang CI. Pengguna dapat melewatkan pemeriksaan yang sebenarnya ada atau mengulang perubahan keamanan yang sudah tercatat dalam schema.

**Tindakan penerapan dan kode solusi lengkap**

Ganti paragraf data ulasan pada README dengan:

```md
Data APK, pengguna, koleksi, dan ulasan dibaca melalui repository Supabase dan dimuat oleh store saat aplikasi dimulai. Aksi tulis APK, pengguna, dan koleksi pada store terhubung ke repository masing-masing. Aksi tambah ulasan pada store sudah menyimpan ke repository Supabase, sedangkan aksi hapus pada store saat ini masih hanya mengubah state lokal dan belum menghapus baris di backend.
```

Ganti penjelasan RLS dengan:

```md
Skema mengaktifkan Row Level Security (RLS), trigger `updated_at`, indeks, dan bucket Storage publik untuk berkas APK, logo, serta foto koleksi. Pembacaan tabel dan objek bucket yang ditetapkan dapat dilakukan secara publik. Operasi tulis tabel dibatasi oleh policy kepemilikan: profil hanya dapat ditulis pemiliknya, APK hanya dapat ditambah pengembang yang diberi izin dan dikelola pemilik APK, koleksi mengikuti pemilik APK, serta ulasan mengikuti penulisnya. Operasi Storage dibatasi berdasarkan folder pemilik dan, untuk foto koleksi, kepemilikan APK. Policy pada file SQL adalah definisi yang akan diterapkan; status policy pada proyek Supabase aktif tetap perlu diverifikasi di dashboard setelah schema dijalankan.
```

Ganti deskripsi hasil workflow CI pada tabel README dengan:

```md
| `ci.yml` — CI | Push ke `main`, pull request, atau pemicu manual. Push/PR yang hanya mengubah Markdown atau `docs/**` diabaikan. | Job ESLint, pengujian Jest, dan pemeriksaan tipe TypeScript dengan `npx tsc --noEmit`. |
```

**Verifikasi**

Belum diperbarui. README hanya dinilai terhadap source code dan workflow pada commit audit.


### P2-05 — Pemetaan ID pengguna pada penambahan data dummy memakai kunci yang berbeda

**Lokasi dan bukti**

- [src/app/dummy.tsx:366-375](https://github.com/mbadrudin170-jpg/toko-apk/blob/ecd02861716e7dadc2cf77de7b9ac23a5e77c8b7/src/app/dummy.tsx#L366-L375) membangun `penggunaMap` dengan kunci dummy `d.id`, tetapi `dbByKey` pada helper memakai `getDbKey(dbItem)`, yang pada pemanggilan ini adalah `db.nama`.
- [src/app/dummy.tsx:168-188](https://github.com/mbadrudin170-jpg/toko-apk/blob/ecd02861716e7dadc2cf77de7b9ac23a5e77c8b7/src/app/dummy.tsx#L168-L188) menunjukkan helper membandingkan hasil kedua fungsi tersebut secara langsung.
- [src/app/dummy.tsx:203-213](https://github.com/mbadrudin170-jpg/toko-apk/blob/ecd02861716e7dadc2cf77de7b9ac23a5e77c8b7/src/app/dummy.tsx#L203-L213) kemudian membutuhkan map itu untuk mengubah `idPenambah` APK menjadi ID database.

**Dampak**

UUID dummy tidak akan sama dengan nama pengguna di database. Akibatnya `penggunaMap` kosong, setiap APK yang memiliki `idPenambah` gagal melewati resolusi FK, dan data APK, koleksi, serta ulasan dummy tidak dapat disiapkan dengan benar. Operasi tetap berlanjut ke tahap berikutnya sehingga log perlu diperiksa untuk mengetahui jumlah data yang benar-benar berhasil.

**Tindakan penerapan dan kode solusi lengkap**

Ganti pemanggilan `bangunMapId` untuk pengguna di `src/app/dummy.tsx` dengan kunci nama yang sama pada kedua sisi. Nama pada daftar dummy saat ini unik.

```ts
  const penggunaMapBaru = await bangunMapId<PenggunaDummy, PenggunaDummy>(
    daftarPenggunaDummy,
    semuaPengguna,
    (penggunaDummy) => penggunaDummy.nama,
    (penggunaDatabase) => penggunaDatabase.nama,
    (penggunaDatabase) => penggunaDatabase.id,
    progresCallback,
    'penggunaMap'
  );
```

**Verifikasi**

Belum diperbaiki atau diuji. Tambahkan tes unit untuk memastikan semua pengguna dummy terpetakan ke ID database dan seluruh referensi `idPenambah`, `idPengguna`, serta FK turunan berhasil di-resolve.

### P2-06 — Sebagian ID dummy bukan UUID v4 sehingga fitur hapus dummy meninggalkan data

**Lokasi dan bukti**

- [src/repo/baris-supabase.ts:124-130](https://github.com/mbadrudin170-jpg/toko-apk/blob/ecd02861716e7dadc2cf77de7b9ac23a5e77c8b7/src/repo/baris-supabase.ts#L124-L130) hanya meneruskan ID yang cocok dengan pola UUID v4 melalui `idUuidUntukInsert`.
- [supabase/schema.sql:29-65](https://github.com/mbadrudin170-jpg/toko-apk/blob/ecd02861716e7dadc2cf77de7b9ac23a5e77c8b7/supabase/schema.sql#L29-L65) menggunakan `gen_random_uuid()` sebagai nilai bawaan ID tabel pengguna, APK, koleksi, dan ulasan. ID yang ditolak helper akan diganti database dengan UUID acak.
- [src/app/dummy.tsx:74-115](https://github.com/mbadrudin170-jpg/toko-apk/blob/ecd02861716e7dadc2cf77de7b9ac23a5e77c8b7/src/app/dummy.tsx#L74-L115) menyimpan daftar ID dummy tetap untuk proses hapus, dan [src/app/dummy.tsx:280-302](https://github.com/mbadrudin170-jpg/toko-apk/blob/ecd02861716e7dadc2cf77de7b9ac23a5e77c8b7/src/app/dummy.tsx#L280-L302) hanya menghapus baris yang ID database-nya cocok dengan daftar tersebut.
- [src/dummy/pengguna-dummy.ts:8-12](https://github.com/mbadrudin170-jpg/toko-apk/blob/ecd02861716e7dadc2cf77de7b9ac23a5e77c8b7/src/dummy/pengguna-dummy.ts#L8-L12), [src/dummy/apk-dummy.ts:22-26](https://github.com/mbadrudin170-jpg/toko-apk/blob/ecd02861716e7dadc2cf77de7b9ac23a5e77c8b7/src/dummy/apk-dummy.ts#L22-L26), [src/dummy/koleksi-dummy.ts:11-27](https://github.com/mbadrudin170-jpg/toko-apk/blob/ecd02861716e7dadc2cf77de7b9ac23a5e77c8b7/src/dummy/koleksi-dummy.ts#L11-L27), dan [src/dummy/ulasan-dummy.ts:13-23](https://github.com/mbadrudin170-jpg/toko-apk/blob/ecd02861716e7dadc2cf77de7b9ac23a5e77c8b7/src/dummy/ulasan-dummy.ts#L13-L23) menunjukkan beberapa nilai UUID memiliki nibble varian selain 8, 9, a, atau b.

**Dampak**

Baris yang dibuat dengan ID dummy tidak valid v4 akan menerima ID acak dari database. Daftar ID tetap pada tombol Hapus semua tidak akan mengenali baris-baris tersebut, sehingga sebagian data dummy tertinggal. Dampak ini mencakup pengguna, APK, koleksi, dan ulasan.

**Tindakan penerapan dan kode solusi lengkap**

Pertahankan pola UUID v4 yang sudah diwajibkan helper. Ganti deklarasi ID berikut pada masing-masing file. Nilai yang sudah memenuhi pola tetap dipertahankan.

Pada `src/dummy/pengguna-dummy.ts`, ganti class:

```ts
export class PenggunaDummyId {
  static readonly SATU = 'a1b2c3d4-e5f6-4789-abcd-ef1234567890';
  static readonly DUA = 'b2c3d4e5-f6a7-4890-bcde-f23456789012';
  static readonly TIGA = 'c3d4e5f6-a7b8-4901-8def-345678901234';
}
```

Pada `src/dummy/apk-dummy.ts`, ganti class:

```ts
export class ApkDummyId {
  static readonly SATU = 'd4e5f6a7-b8c9-4012-8ef0-456789012345';
  static readonly DUA = 'e5f6a7b8-c9d0-4123-8f01-567890123456';
  static readonly TIGA = 'f6a7b8c9-d0e1-4234-8012-678901234567';
}
```

Pada `src/dummy/koleksi-dummy.ts`, ganti class:

```ts
export class KoleksiDummyId {
  static readonly SATU = 'a7b8c9d0-e1f2-4345-8123-789012345678';
  static readonly DUA = 'b8c9d0e1-f2a3-4456-8234-890123456789';
  static readonly TIGA = 'c9d0e1f2-a3b4-4567-8345-901234567890';
  static readonly EMPAT = 'd0e1f2a3-b4c5-4678-8456-012345678901';
  static readonly LIMA = 'e1f2a3b4-c5d6-4789-8567-123456789012';
  static readonly ENAM = 'f2a3b4c5-d6e7-4890-8678-234567890123';
  static readonly TUJUH = 'a3b4c5d6-e7f8-4901-8789-345678901234';
  static readonly DELAPAN = 'b4c5d6e7-f8a9-4012-8890-456789012345';
  static readonly SEMBILAN = 'c5d6e7f8-a9b0-4123-8901-567890123456';
  static readonly SEPULUH = 'd6e7f8a9-b0c1-4234-9012-678901234567';
  static readonly SEBELAS = 'e7f8a9b0-c1d2-4345-8123-789012345678';
  static readonly DUABELAS = 'f8a9b0c1-d2e3-4456-8234-890123456789';
  static readonly TIGABELAS = 'a9b0c1d2-e3f4-4567-8345-901234567890';
  static readonly EMPATBELAS = 'b0c1d2e3-f4a5-4678-8456-012345678901';
  static readonly LIMABELAS = 'c1d2e3f4-a5b6-4789-8567-123456789012';
}
```

Pada `src/dummy/ulasan-dummy.ts`, ganti class:

```ts
export class UlasanDummyId {
  static readonly SATU = 'd2e3f4a5-b6c7-4890-8678-234567890123';
  static readonly DUA = 'e3f4a5b6-c7d8-4901-8789-345678901234';
  static readonly TIGA = 'f4a5b6c7-d8e9-4012-8890-456789012345';
  static readonly EMPAT = 'a5b6c7d8-e9f0-4123-8901-567890123456';
  static readonly LIMA = 'b6c7d8e9-f0a1-4234-9012-678901234567';
  static readonly ENAM = 'c7d8e9f0-a1b2-4345-8123-789012345678';
  static readonly TUJUH = 'd8e9f0a1-b2c3-4456-8234-890123456789';
  static readonly DELAPAN = 'e9f0a1b2-c3d4-4567-8345-901234567890';
  static readonly SEMBILAN = 'f0a1b2c3-d4e5-4678-8456-012345678901';
}
```

Perubahan ID ini hanya aman diterapkan bila data dummy lama dibersihkan terlebih dahulu atau ID lama yang sudah terlanjur dibuat dengan UUID acak dihapus secara terpisah. Jangan menganggap perubahan konstanta dapat menghapus baris lama yang sudah memiliki ID acak.

**Verifikasi**

Belum diperbaiki atau diuji. Tambahkan tes untuk memastikan setiap nilai pada empat class ID diterima oleh `idUuidUntukInsert`, lalu jalankan skenario tambah semua → ambil data → hapus semua pada database uji. Pastikan jumlah baris dummy kembali nol dan data non-dummy tetap ada.

## 5. Status temuan dari laporan sebelumnya

| Temuan lama | Status pada snapshot terbaru |
|---|---|
| RLS tidak membatasi kepemilikan tabel dan Storage | Policy SQL berbasis pemilik kini ada. Belum diverifikasi terhadap proyek Supabase aktif. README masih memuat keterangan lama yang salah; lihat P2-04. |
| Release memakai signing debug bila secret tidak tersedia | Masih berlaku sebagai risiko konfigurasi; lihat P2-03. |
| Symlink ESLint absolut | Masih gagal pada run #183; lihat P1-01. Symlink absolut AGENTS/MEMORI/.agents juga ditemukan. |
| Jest gagal | Masih gagal pada run #183; 6 suite dan 32 tes gagal; lihat P1-03. |
| Store ulasan hanya lokal | Berubah sebagian: tambah sudah memanggil repository; hapus masih lokal; lihat P2-02. |
| Operasi koleksi batch, unggah Storage, dan file kosong | Belum diverifikasi ulang secara menyeluruh; tidak dinyatakan selesai. |

## 6. Status CI terbaru

Hanya satu run CI paling baru pada branch `main` yang diperiksa. Riwayat run sebelumnya tidak diperiksa. Run #183 menguji SHA yang sama dengan commit audit.

| Item | Hasil |
|---|---|
| Workflow | `CI` — `.github/workflows/ci.yml` |
| Run | [#183 / 50052307914](https://github.com/mbadrudin170-jpg/toko-apk/actions/runs/50052307914) |
| Waktu | 2026-12-17 12:25:13 UTC (19:25:13 WIB) |
| Event / branch | `push` / `main` |
| Status / conclusion | completed / failure |
| Head SHA | `ecd02861716e7dadc2cf77de7b9ac23a5e77c8b7` — sama dengan commit audit |
| ESLint | failure — symlink absolut membuat `eslint.config.js` tidak ditemukan pada runner |
| Jest | failure — 6 suite gagal, 9 lulus; 32 tes gagal, 62 lulus |
| TypeScript | success — enam fixture input sudah diperbarui pada commit baru |
| Build APK | Tidak dijalankan sebagai bagian audit |

## 7. Kualitas struktur dan hal yang sudah baik

Pemisahan layar, komponen, repository, store, model, SQL, workflow, dan tes masih jelas. Repository Supabase memilih kolom secara eksplisit dan memvalidasi baris eksternal melalui skema Zod. Model APK dan pemetaan repository sudah membawa `jumlahUnduhan`; masalah penghitung ada pada implementasi pencatatan dan pemakaian nilainya di UI, bukan pada ketiadaan field model. Tipe TypeScript `strict` dan RLS berbasis pemilik pada schema merupakan dasar yang baik.

Masalah pemeliharaan yang paling menonjol adalah symlink absolut yang mengikat checkout ke satu path mesin, fixture database yang belum mengikuti skema Zod, tes layar yang memanggil fungsi komponen secara langsung, pemetaan serta identitas data dummy yang tidak konsisten, dan README yang belum mengikuti perubahan implementasi. Helper `buatRawIncrement` juga menyembunyikan akses API yang tidak terjamin melalui `any` dan suppression linter; pola ini sebaiknya tidak dipertahankan.

## 8. Urutan perbaikan

1. Ubah symlink root menjadi relatif agar CI dan checkout lain dapat membaca konfigurasi serta instruksi.
2. Perbaiki fixture baris database `barisApkSatu` agar mengisi `jumlah_unduhan` sesuai skema Zod.
3. Perbaiki test harness React agar semua layar dirender melalui renderer yang sesuai; selaraskan mock submodule dan label Login.
4. Perbaiki pemetaan ID pengguna pada fitur Tambah semua data dummy.
5. Pastikan seluruh ID dummy valid UUID v4 agar Hapus semua dapat mengenali setiap baris yang dibuat.
6. Tetapkan kontrak penghitung unduhan, lalu rancang RPC atomik dengan hak akses yang sesuai; tampilkan `apk.jumlahUnduhan` alih-alih angka 100.
7. Sambungkan aksi hapus ulasan store ke repository bila aksi itu akan dipakai, dan tambahkan tes sukses/gagal.
8. Jadikan secret signing wajib pada workflow release produksi agar APK tidak diam-diam dirilis dengan debug signing.
9. Perbarui README supaya sesuai dengan SQL RLS, CRUD ulasan, dan job CI.

## 9. Status verifikasi dan keterbatasan

- Snapshot awal audit: commit `ecd02861716e7dadc2cf77de7b9ac23a5e77c8b7`; pembaruan lanjutan: commit `45a2ee256e3a59bd879250afe8f99e48ab29a4b3`.
- Pohon Git pada snapshot awal: diperiksa penuh, 138 entri, tidak terpotong.
- File kode/config/SQL/workflow/tes: 70 file terinventarisasi; audit implementasi parsial. Sembilan file berubah sejak audit sebelumnya diperiksa ulang.
- CI terbaru: run #183 saja, head SHA sama dengan commit audit.
- ESLint: gagal karena symlink absolut.
- Jest: gagal, 6 suite dan 32 tes.
- TypeScript: lulus pada CI run #183.
- Build APK, Prettier, lint lokal, tes lokal, tes perangkat, dan migrasi SQL: tidak dijalankan.
- Policy RLS: diperiksa secara statis dari SQL, tidak diuji pada proyek Supabase aktif.
- Workflow debug/release: diperiksa secara statis; tidak ada workflow yang dijalankan, diulang, dibatalkan, atau dipicu.
- Submodule privat `shared_react_native`: tidak diaudit langsung.
- Source code dan konfigurasi aplikasi: tidak diubah.


## 10. Pembaruan audit lanjutan — 17 Desember 2026

### Snapshot dan perubahan

- Branch: `main`.
- Commit terbaru yang diperiksa: [`45a2ee256e3a59bd879250afe8f99e48ab29a4b3`](https://github.com/mbadrudin170-jpg/toko-apk/commit/45a2ee256e3a59bd879250afe8f99e48ab29a4b3).
- Dibanding snapshot audit `ecd02861716e7dadc2cf77de7b9ac23a5e77c8b7`, terdapat 11 commit dan perubahan pada symlink konfigurasi/instruksi, laporan audit, penghapusan dua file sesi, serta `src/store/ulasan-store.ts`.
- Symlink `.agents`, `.cline`, `.clinerules`, `.kilo`, `.kilo2`, `.prettierrc`, `.vscode`, `AGENTS.md`, `MEMORI.md`, dan `eslint.config.js` sekarang menunjuk ke target relatif di submodule `docs`. Contoh: `eslint.config.js -> docs/react_expo/eslint.config.js`, `AGENTS.md -> docs/AGENTS.md`, dan `.agents -> docs/.agents`.
- Perubahan ini menyelesaikan akar masalah ESLint runner pada temuan P1-01. Tidak ada source aplikasi yang diubah pada commit pembaruan symlink tersebut.

### CI terbaru — run #187

| Item | Hasil |
|---|---|
| Workflow | `CI` — `.github/workflows/ci.yml` |
| Run | [#187 / 50057739058](https://github.com/mbadrudin170-jpg/toko-apk/actions/runs/50057739058) |
| Head SHA | `45a2ee256e3a59bd879250afe8f99e48ab29a4b3` — sama dengan snapshot lanjutan |
| TypeScript | Lulus |
| ESLint | Lulus |
| Jest | Gagal — 6 suite gagal, 9 lulus; 32 tes gagal, 62 lulus dari 94 tes |

Rincian kegagalan Jest dari log run #187:

1. `test/repo/supabase-crud.test.ts`: `ambilSemuaApk` menerima nol baris valid padahal tes mengharapkan satu; fixture baris tidak lolos validasi. Tes `tambahPengguna memakai nilai bawaan false untuk bolehTambahApk` juga tidak menerima properti yang diharapkan.
2. `test/detail-apk-pengembang.test.tsx` dan `test/form-apk.test.tsx`: React melempar `Cannot read properties of null (reading 'useMemo')`, konsisten dengan komponen dirender tanpa renderer/hook dispatcher yang benar.
3. `test/detail-profil.test.tsx`: React melempar `Cannot read properties of null (reading 'useCallback')`, masalah test harness/render yang sama.
4. `test/profil.test.tsx`: mock `useDialogKonfirmasiStore` bukan fungsi, sehingga mock tidak sesuai dengan ekspor yang dipakai layar.
5. `test/login.test.tsx`: enam skenario Login gagal; log ringkas run menunjukkan kegagalan pada ekspektasi tombol/aksi login dan alur Google. Rincian assertion perlu diperiksa per test sebelum memilih perubahan kode.

### Perubahan store ulasan

Pada commit terbaru, `hapusUlasan` tetap merupakan aksi sinkron yang hanya memfilter `get().daftarUlasan` lalu memanggil `set`; tidak ada pemanggilan `hapusUlasanDiRepo`. Import repository yang dipakai store hanya `ambilSemuaUlasan` dan `tambahUlasan`. Dengan demikian temuan P2-02 tetap berlaku: penghapusan hanya mengubah state lokal dan tidak menghapus data Supabase. Jika fitur hapus belum digunakan UI, tandai sebagai API store yang belum terhubung; jika akan digunakan, ubah kontraknya menjadi operasi async yang menunggu repository dan tangani kegagalan sebelum mengubah state.

### Status temuan setelah pembaruan

| Temuan | Status |
|---|---|
| P1-01 — symlink absolut / ESLint | Teratasi; ESLint run #187 lulus |
| P1-02 — fixture input TypeScript | Pemeriksaan TypeScript lulus; fixture repository yang gagal tetap tercakup pada P1-03 |
| P1-03 — Jest | Masih berlaku; 6 suite dan 32 tes gagal pada run #187 |
| P2-01 — penghitung unduhan | Belum diverifikasi ulang pada perubahan commit terbaru; temuan snapshot sebelumnya tetap terbuka |
| P2-02 — hapus ulasan hanya lokal | Dikonfirmasi masih berlaku pada commit terbaru |
| P2-03 — fallback signing debug di release | Belum berubah pada diff lanjutan; tetap terbuka |
| P2-04 — README tidak sesuai implementasi | Belum ditinjau ulang setelah commit lanjutan; tetap perlu sinkronisasi |
| P2-05 — pemetaan ID pengguna data dummy | Belum diperbaiki pada diff lanjutan; tetap terbuka |
| P2-06 — ID dummy bukan UUID v4 | Belum diperbaiki pada diff lanjutan; tetap terbuka |

### Batas pemeriksaan

Pembaruan ini meninjau diff sejak snapshot sebelumnya, target symlink aktual, implementasi store ulasan, dan satu-satunya CI terbaru pada branch `main`. Audit keseluruhan tetap parsial: seluruh alur aplikasi belum ditelusuri ulang pada commit terbaru; submodule privat `shared_react_native` dan perilaku proyek Supabase aktif tidak dapat diverifikasi. Tidak ada source aplikasi, SQL, workflow, atau konfigurasi build yang diubah dalam proses audit ini.


---

## 11. Audit lanjutan — 17 Desember 2026

### Snapshot dan ruang lingkup

- Repository: mbadrudin170-jpg/toko-apk, branch main.
- Commit head: 29bf9dae22bf9c5b53b8b3918f84ee8eff9f1589. Commit ini hanya mengubah pointer submodule docs; source aplikasi pada snapshot ini sama dengan source yang diperiksa sebelumnya.
- Pointer submodule docs berubah dari 90e59f24fa72170657c30651bf21817427b24109 menjadi 76143ddaed79a316d41d0425d8efb9b728d7bfd0.
- Pemeriksaan mendalam difokuskan pada jalur unggah Storage, penghitung unduhan, otorisasi UI, store pemuatan data, skema SQL/RLS, workflow release, README, tes, dan CI terbaru.
- Tidak ada source aplikasi, SQL, konfigurasi, atau workflow yang diubah. Hanya laporan audit ini yang diperbarui.

### Ringkasan temuan baru

| ID | Prioritas | Temuan | Dampak |
|---|---|---|---|
| P1-07 | Tinggi | Path unggah APK tidak sesuai kebijakan Storage | Unggah APK melalui file ditolak RLS |
| P1-08 | Tinggi | Workflow release mengizinkan fallback signing debug | APK release berpotensi tidak dapat diperbarui antar-rilis |
| P2-07 | Sedang | Penghitung unduhan tidak terhubung dan helper memakai API yang tidak tersedia | Jumlah unduhan tidak bertambah |
| P2-08 | Sedang | Gagal memuat data ditampilkan sebagai daftar kosong | Gangguan backend tampak seperti katalog kosong |
| P2-09 | Sedang | Definisi policy SQL tidak idempoten | Menjalankan ulang schema.sql gagal karena policy sudah ada |
| P2-10 | Sedang | README menyatakan RLS belum membatasi kepemilikan | Dokumentasi keamanan tidak sesuai SQL aktif |
| P2-11 | Sedang | Unggah objek dan simpan metadata tidak atomik | Kegagalan di tengah proses meninggalkan file/baris yatim |
| P1-03 | Tinggi | CI terbaru tetap gagal pada Jest | Gerbang tes branch masih merah |

### P1-07 — Path unggah APK tidak sesuai kebijakan Storage

**Lokasi:** src/app/form-apk.tsx:530-540 dan supabase/schema.sql:121-125.

Policy INSERT bucket apk-berkas mensyaratkan folder pertama pada nama objek sama dengan auth.uid(). Formulir membentuk path hanya dari ID APK, yaitu <id-apk>.apk, sehingga folder pertama tidak berisi ID pengguna. Unggah file APK akan ditolak RLS meskipun sesi autentikasi valid. Path koleksi dan logo sudah memasukkan ID pengguna sebagai folder pertama.

**Kode solusi:**

~~~typescript
const konteksStorage = await ambilKonteksUnggahStorage(
  'application/vnd.android.package-archive'
);
const jalurBerkas =
  konteksStorage.idPengguna + '/' + idApkTujuan + '.apk';
const jalurStorage = BUKET_APK_BERKAS + '/' + jalurBerkas;

return unggahBerkasKeStorage(
  berkasApkTerpilih,
  jalurStorage,
  'application/vnd.android.package-archive',
  idApkTujuan,
  konteksStorage
);
~~~

Tambahkan tes bahwa path unggah APK diawali ID pengguna dan uji INSERT Storage pada proyek Supabase nyata. Objek APK lama yang tersimpan dengan format path lama perlu ditangani saat migrasi/penghapusan.

### P1-08 — Release dapat diterbitkan dengan signing debug

**Lokasi:** plugins/withSigningKeystore.js:7-11,43-44 dan .github/workflows/release.yml:67-104,134-150.

Config plugin hanya menyisipkan signing config bila seluruh variabel signing tersedia. Jika tidak lengkap, plugin membiarkan template memakai signing debug bawaan. Workflow release hanya menyiapkan keystore bila secret tersedia dan tidak menghentikan proses ketika secret tidak ada. Dengan demikian workflow tetap dapat membuat dan menerbitkan APK release tanpa keystore rilis tetap.

Workflow memakai GitHub-hosted runner. Dokumentasi GitHub menyatakan setiap job berjalan pada instance runner baru. Debug keystore pada runner baru tidak dijamin sama antar-run, sehingga APK dari rilis berikutnya berisiko memiliki sertifikat berbeda dan tidak dapat dipasang sebagai pembaruan di atas APK rilis sebelumnya.

**Kode solusi — validasi wajib sebelum penyiapan keystore/build release:**

~~~yaml
- name: Validasi secret signing release
  env:
    ANDROID_KEYSTORE_BASE64: '${{ secrets.ANDROID_KEYSTORE_BASE64 }}'
    ANDROID_KEYSTORE_PASSWORD: '${{ secrets.ANDROID_KEYSTORE_PASSWORD }}'
    ANDROID_KEY_PASSWORD: '${{ secrets.ANDROID_KEY_PASSWORD }}'
  run: |
    if [ -z "$ANDROID_KEYSTORE_BASE64" ] || [ -z "$ANDROID_KEYSTORE_PASSWORD" ] || [ -z "$ANDROID_KEY_PASSWORD" ]; then
      echo "::error::Secret keystore release wajib tersedia. Build dibatalkan."
      exit 1
    fi
~~~

Tempatkan langkah ini sebelum decode keystore dan sebelum prebuild. Pertahankan fallback debug hanya pada workflow debug. Setelah secret disiapkan, verifikasi fingerprint sertifikat dari dua APK release berbeda harus sama.

### P2-07 — Penghitung unduhan tidak berfungsi

**Lokasi:** src/repo/apk-repo.ts:170-193, src/app/detail-apk.tsx:734-829, supabase/schema.sql:227,266-269.

Ada tiga masalah terkait:

1. Helper catatUnduhan membuat ekspresi lewat klien.raw(). API Supabase JavaScript yang didokumentasikan menyediakan update() untuk mengirim nilai pembaruan dan rpc() untuk memanggil fungsi PostgreSQL; tidak ada raw() pada rantai klien yang dipakai repository ini. Helper akan gagal bila dipanggil.
2. Layar Detail APK tidak mengimpor atau memanggil catatUnduhan setelah pemasangan berhasil. Penghitung tidak pernah bertambah dari alur pengguna.
3. Policy UPDATE tabel APK hanya mengizinkan pemilik APK. Pengguna yang mengunduh APK milik orang lain tidak dapat memperbarui jumlah_unduhan melalui UPDATE langsung.

CI terbaru juga memiliki tes statistik jumlah unduhan yang gagal karena angka unduhan yang diharapkan tidak ditemukan.

**Kode solusi — fungsi database untuk increment atomik bagi sesi terautentikasi:**

~~~sql
create or replace function public.catat_unduhan_apk(p_id_apk uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Sesi pengguna diperlukan untuk mencatat unduhan.';
  end if;

  update public.apk
  set jumlah_unduhan = jumlah_unduhan + 1
  where id = p_id_apk;
end;
$$;

revoke all on function public.catat_unduhan_apk(uuid) from public;
grant execute on function public.catat_unduhan_apk(uuid) to authenticated;
~~~

**Kode solusi — repository TypeScript:**

~~~typescript
export async function catatUnduhan(id: string): Promise<void> {
  const klien = ambilKlienDatabase('catatUnduhan');
  const hasil = await klien.rpc('catat_unduhan_apk', {
    p_id_apk: id,
  });
  tanganiGalatSupabase(hasil.error, 'catatUnduhan', 'apk');
  log.debug({ operasi: 'catatUnduhan', id });
}
~~~

Tambahkan deklarasi fungsi ke tipe database Supabase. Sambungkan repository melalui store ke layar Detail APK dan panggil hanya setelah hasil pemasangan menyatakan berhasil. Kegagalan pencatatan angka tidak boleh mengubah status pemasangan yang sudah berhasil; catat sebagai peringatan. Fungsi contoh ini membatasi pemanggil ke pengguna terautentikasi, tetapi belum membatasi satu pengguna memanggilnya berulang kali; bila angka harus tahan manipulasi, gunakan tabel catatan unduhan dengan aturan keunikan atau rate limit di sisi server.

### P2-08 — Kegagalan pemuatan disamarkan sebagai daftar kosong

**Lokasi:** src/store/apk-store.ts:36-53, src/store/pengguna-store.ts:37-47, src/store/koleksi-store.ts:45-62, src/store/ulasan-store.ts:34-44, src/app/(tabs)/index.tsx:52-68.

Store menangkap error dan mencatatnya, tetapi tidak menyimpan status error yang dapat dibaca layar. Saat backend gagal, daftar APK tetap kosong dan layar Beranda menampilkan “Belum ada APK”. Pengguna tidak dapat membedakan katalog yang memang kosong dari koneksi/database yang gagal. Belum ada aksi retry yang terhubung ke tampilan.

**Kode solusi — pola status error di store APK:**

~~~typescript
type KeadaanApk = {
  daftarApk: ApkDummy[];
  sudahDimuatApk: boolean;
  galatMuatApk: string | null;
  muatApk: () => Promise<void>;
};

export const useApkStore = create<KeadaanApk>((set, get) => ({
  daftarApk: [],
  sudahDimuatApk: false,
  galatMuatApk: null,
  muatApk: async () => {
    if (get().sudahDimuatApk) {
      return;
    }

    set({ galatMuatApk: null });
    try {
      const hasil = await ambilSemuaApkDiRepo();
      set({
        daftarApk: hasil,
        sudahDimuatApk: true,
        galatMuatApk: null,
      });
    } catch (kesalahan) {
      const pesanKesalahan = ambilPesanKesalahan(kesalahan);
      log.error({ pesanKesalahan });
      set({ galatMuatApk: pesanKesalahan });
    }
  },
}));
~~~

Pertahankan aksi store yang sudah ada; contoh ini menunjukkan field dan cabang yang perlu ditambahkan, bukan pengganti seluruh file. Pada index.tsx, render loading saat belum selesai dan tidak ada error, pesan error beserta tombol coba lagi saat galatMuatApk bukan null, keadaan kosong hanya sesudah pemuatan sukses dengan daftar kosong, lalu daftar bila ada item. Terapkan status serupa pada koleksi dan ulasan.

### P2-09 — Policy SQL tidak idempoten

**Lokasi:** supabase/schema.sql:121-135,151-166,186-212,245-269,281-312.

Nama policy yang dibuat dengan CREATE POLICY berbeda dari nama policy lama yang dihapus melalui DROP POLICY IF EXISTS. Menjalankan ulang berkas setelah policy baru terbentuk akan gagal karena policy sudah ada. Ini menyulitkan penerapan ulang skema setelah perubahan berikutnya.

**Kode solusi — hapus policy baru berdasarkan nama persis sebelum setiap CREATE POLICY:**

~~~sql
drop policy if exists apk_storage_insert_milik_sendiri on storage.objects;
drop policy if exists apk_storage_update_milik_sendiri on storage.objects;
drop policy if exists apk_storage_delete_milik_sendiri on storage.objects;

drop policy if exists logo_storage_insert_milik_sendiri on storage.objects;
drop policy if exists logo_storage_update_milik_sendiri on storage.objects;
drop policy if exists logo_storage_delete_milik_sendiri on storage.objects;

drop policy if exists koleksi_storage_insert_pemilik_apk on storage.objects;
drop policy if exists koleksi_storage_update_pemilik_apk on storage.objects;
drop policy if exists koleksi_storage_delete_pemilik_apk on storage.objects;

drop policy if exists pengguna_insert_milik_sendiri on public.pengguna;
drop policy if exists pengguna_update_milik_sendiri on public.pengguna;

drop policy if exists apk_insert_pengembang_sendiri on public.apk;
drop policy if exists apk_update_pengembang_sendiri on public.apk;
drop policy if exists apk_delete_pengembang_sendiri on public.apk;

drop policy if exists koleksi_insert_pemilik_apk on public.koleksi;
drop policy if exists koleksi_update_pemilik_apk on public.koleksi;
drop policy if exists koleksi_delete_pemilik_apk on public.koleksi;

drop policy if exists ulasan_insert_penulis_sendiri on public.ulasan;
drop policy if exists ulasan_update_penulis_sendiri on public.ulasan;
drop policy if exists ulasan_delete_penulis_sendiri on public.ulasan;
~~~

Letakkan tiap kelompok tepat sebelum kelompok CREATE POLICY terkait. Uji penerapan dua kali pada database uji, bukan database produksi.

### P2-10 — README tidak sesuai kebijakan RLS aktif

**Lokasi:** README.md:68 dibandingkan dengan supabase/schema.sql:245-312.

README menyatakan policy saat ini belum membatasi baris berdasarkan pemilik. SQL justru membatasi pengguna berdasarkan auth.uid(), kepemilikan APK, pemilik ulasan, dan kepemilikan APK induk untuk koleksi.

**Kode solusi — ganti penjelasan RLS pada README dengan:**

~~~markdown
Skema mengaktifkan Row Level Security (RLS) pada seluruh tabel dan bucket Storage. Pembacaan katalog, profil, koleksi, ulasan, serta objek publik diizinkan sesuai policy SELECT. Operasi tulis dibatasi berdasarkan identitas sesi: profil hanya dapat dibuat/diubah oleh pemiliknya; APK hanya dapat ditambahkan oleh pengguna yang memiliki izin pengembang dan diubah/dihapus oleh pengunggahnya; koleksi hanya dapat dikelola oleh pemilik APK induk; dan ulasan hanya dapat ditulis/diubah/dihapus oleh penulisnya. Storage mensyaratkan folder pertama pada path sama dengan ID pengguna, serta kebijakan unggah APK/logo memeriksa izin pengembang. Periksa supabase/schema.sql sebelum mengubah kebijakan untuk penggunaan publik karena data katalog dan file Storage memang dapat dibaca publik.
~~~

### P2-11 — Unggah Storage dan penyimpanan metadata tidak atomik

**Lokasi:** src/app/form-apk.tsx:464-501,608-720,750-805 dan aksi koleksi di src/store/koleksi-store.ts.

Proses tambah APK mengunggah logo dan berkas APK sebelum metadata APK tersimpan, lalu mengunggah foto koleksi satu per satu sebelum metadata koleksi selesai disimpan. Jika operasi berikutnya gagal, objek yang sudah berhasil diunggah dapat tertinggal tanpa baris database. Pada mode ubah, metadata APK dapat berhasil diubah sebelum proses koleksi gagal, sehingga layar melaporkan gagal meskipun sebagian perubahan sudah menetap. Operasi Storage dan PostgREST terpisah dan tidak otomatis berada dalam satu transaksi database.

**Kode solusi — pola kompensasi untuk unggahan foto koleksi:**

~~~typescript
const simpanKoleksiFoto = useCallback(
  async (idApkTujuan: string, nomorAwal: number): Promise<void> => {
    const koleksiBaru: KoleksiDummy[] = [];
    const jalurTerunggah: string[] = [];

    try {
      for (const gambar of daftarFoto) {
        const idKoleksiBaru = Crypto.randomUUID();
        const namaBerkas = gambar.split(/[?#]/, 1)[0] ?? '';
        const ekstensi = namaBerkas.split('.').pop()?.toLowerCase() ?? '';
        const tipeMime = ambilMimeType(ekstensi);
        const konteksStorage = await ambilKonteksUnggahStorage(tipeMime);
        const jalurFoto =
          konteksStorage.idPengguna +
          '/' +
          idApkTujuan +
          '/' +
          Crypto.randomUUID() +
          '.' +
          ekstensi;
        const jalurStorage = BUKET_KOLEKSI_FOTO + '/' + jalurFoto;

        const urlFoto = await unggahBerkasKeStorage(
          gambar,
          jalurStorage,
          tipeMime,
          idApkTujuan,
          konteksStorage
        );

        jalurTerunggah.push(jalurFoto);
        koleksiBaru.push({
          gambar: urlFoto,
          id: idKoleksiBaru,
          idApk: idApkTujuan,
          nomor: nomorAwal + koleksiBaru.length,
        });
      }

      await tambahBanyakKoleksi(koleksiBaru);
    } catch (kesalahan) {
      await Promise.allSettled(
        jalurTerunggah.map((jalur) =>
          klienSupabase?.storage.from(BUKET_KOLEKSI_FOTO).remove([jalur])
        )
      );
      throw kesalahan;
    }
  },
  [daftarFoto, tambahBanyakKoleksi]
);
~~~

Pola kompensasi ini perlu dilengkapi dengan satu operasi INSERT batch untuk metadata koleksi, bukan banyak INSERT independen melalui Promise.all. Untuk perubahan APK lengkap, gunakan status proses bertahap atau endpoint server/RPC yang mengelola metadata dalam transaksi dan mekanisme kompensasi Storage. Jangan menghapus file lama sebelum metadata baru berhasil tersimpan.

### P1-03 — Hasil CI terbaru tetap gagal

**Run terbaru:** CI #194 / 50070637431, head commit 29bf9dae22bf9c5b53b8b3918f84ee8eff9f1589.

| Job | Hasil |
|---|---|
| eslint | Lulus |
| typescript | Lulus |
| jest | Gagal — 7 suite gagal, 9 lulus; 33 tes gagal, 97 lulus dari 130 |

Rincian kegagalan utama dari log job Jest:

1. test/detail-apk.test.tsx: tes statistik jumlah unduhan mengharapkan angka unduhan tampil satu kali, tetapi tidak menemukannya. Ini sesuai dengan P2-07 bahwa layar tidak mencatat unduhan.
2. test/repo/supabase-crud.test.ts: fixture baris APK tidak memiliki jumlah_unduhan, sedangkan skema Zod dan SQL mengharuskannya. Akibatnya baris valid ditolak. Ekspektasi tes tambahPengguna juga meminta boleh_tambah_apk: false dikirim, padahal repository mengandalkan nilai default database dan grant INSERT tidak memberi hak mengirim field tersebut.
3. test/detail-apk-pengembang.test.tsx, test/detail-profil.test.tsx, test/login.test.tsx, test/profil.test.tsx, dan test/form-apk.test.tsx: sejumlah tes gagal dengan Invalid hook call atau Cannot read properties of null (reading useMemo/useCallback). Sebagian tes memanggil fungsi komponen secara langsung, misalnya DetailApkPengembang() pada test/detail-apk-pengembang.test.tsx:241, bukan melalui renderer React.

**Kode solusi — perbaiki fixture APK agar sesuai schema aktual:**

~~~typescript
const barisApkSatu: Record<string, unknown> = {
  id: 'apk-1',
  id_penambah: 'pengguna-1',
  application_id: 'com.toko.satu',
  nama: 'Aplikasi Satu',
  subnama: 'Sosial',
  logo: 'https://example.invalid/logo.png',
  url_apk: '',
  ukuran: 12,
  tipe_ukuran: TipeUkuran.MB,
  jumlah_unduhan: 0,
};
~~~

**Kode solusi — pola pengujian komponen yang benar (gunakan renderer yang sudah terpasang):**

~~~tsx
import { render } from '@testing-library/react-native';

test('apk ditemukan menampilkan detail', () => {
  const { getByText } = render(<DetailApkPengembang />);

  expect(getByText(apkSatu.nama)).toBeTruthy();
  expect(getByText(apkSatu.applicationId)).toBeTruthy();
});
~~~

Jangan menambahkan dependency sebelum memeriksa apakah @testing-library/react-native atau renderer yang sesuai sudah tersedia. Untuk mock store Zustand, pertahankan kontrak hook useStore(selector); jangan memanggil hook React secara manual di luar renderer.

### Status temuan lama dan baru

| Temuan | Status |
|---|---|
| P1-01 — symlink absolut / ESLint | Tetap teratasi; job ESLint run #194 lulus |
| P1-03 — Jest | Tetap terbuka; run #194 gagal dengan 33 tes gagal dari 130 |
| P2-02 — hapus ulasan hanya lokal | Tetap perlu diperiksa sesuai laporan sebelumnya; tidak menjadi fokus perubahan source pada commit head ini |
| P2-03 — fallback signing debug pada release | Dikonfirmasi ulang dan dipetakan ke P1-08 |
| P2-04 — README tidak sesuai RLS | Dikonfirmasi ulang dan dipetakan ke P2-10 |
| P2-07 — penghitung unduhan | Dikonfirmasi ulang; CI juga memiliki tes yang gagal pada jumlah unduhan |
| P1-07 — path unggah APK | Temuan baru, belum diperbaiki |
| P2-08 — error pemuatan terlihat sebagai daftar kosong | Temuan baru, belum diperbaiki |
| P2-09 — policy SQL tidak idempoten | Temuan baru, belum diperbaiki |
| P2-11 — unggah dan simpan metadata tidak atomik | Temuan baru, belum diperbaiki |

### Verifikasi dan batas audit

- CI terbaru pada branch main: ESLint lulus, TypeScript lulus, Jest gagal (7 suite, 33 tes).
- Hasil CI diambil dari run terbaru saja; run sebelumnya tidak digunakan sebagai pengganti.
- RLS dan path Storage diperiksa secara statis; tidak ada operasi ke dashboard atau database Supabase aktif.
- Tidak menjalankan Prettier, ESLint, TypeScript, Jest, prebuild, build APK, atau workflow secara lokal. Status CI digunakan sebagai bukti pemeriksaan otomatis yang tersedia.
- Tidak menjalankan build, tidak memicu workflow, tidak mengubah source aplikasi, SQL, atau workflow.
- Perilaku runtime unduhan, unggah APK, autentikasi, signing, serta migrasi policy belum dibuktikan pada perangkat atau proyek Supabase aktif.
- Submodule privat shared_react_native tidak diperiksa langsung pada audit lanjutan ini.
- Temuan ini merupakan audit statis berbasis source dan log CI, bukan pengujian penetrasi atau verifikasi konfigurasi dashboard Supabase.

