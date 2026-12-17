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
