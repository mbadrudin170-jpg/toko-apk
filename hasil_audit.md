# Hasil Audit Kode — toko-apk

**AUDIT PARSIAL.** Audit ulang dilakukan pada branch `main`, commit `d6c690772bab81c71b3d95ea49cccb95a0482067`, 17 Desember 2026. Perbandingan dengan snapshot audit kode sebelumnya (`aca8fefa1a6095f9925420488d7f5ecec5570fc3`) menunjukkan hanya `hasil_audit.md` yang berubah; source code, konfigurasi, tes, SQL, dan workflow tidak berubah. Karena itu temuan kode sebelumnya tetap berlaku pada snapshot ini. Laporan ini diperbarui untuk commit terbaru.

## 1. Metadata audit

| Item | Hasil |
|---|---|
| Repository | [mbadrudin170-jpg/toko-apk](https://github.com/mbadrudin170-jpg/toko-apk) |
| Branch / commit yang diperiksa | `main` / `d6c690772bab81c71b3d95ea49cccb95a0482067` |
| Perbandingan dengan audit kode sebelumnya | 2 commit setelah `aca8fefa`; keduanya hanya mengubah `hasil_audit.md` (tidak ada perubahan file kode) |
| Stack | Expo SDK 58, React Native 0.88.2, React 19.3, TypeScript 6, Supabase JS 2, Zustand 5, Zod 4 |
| Inventaris Git | 138 entri pohon, tidak terpotong; 70 file kode/konfigurasi/SQL/workflow/tes |
| Submodule docs | `3413eec0637174941a7d4713a2a7c4750274cc74` |
| Submodule shared_react_native | `7fcc62d7f28a104248f9b71814660c8489f3c68` |
| CI terbaru | [Run #182 / 50042834308](https://github.com/mbadrudin170-jpg/toko-apk/actions/runs/50042834308) |
| Commit penyimpanan laporan | `76229210cabc1eee62234d626a9073e698d388dc` (commit laporan sebelumnya; commit ini memperbarui metadata laporan) |

## 2. Ringkasan eksekutif

Run CI terbaru yang tersedia pada branch `main` adalah run #182 dan gagal pada ketiga job: ESLint, Jest, dan TypeScript. `head_sha` run adalah `aca8fefa1a6095f9925420488d7f5ecec5570fc3`, bukan commit laporan terbaru `d6c690772bab81c71b3d95ea49cccb95a0482067`; karena itu run tersebut tidak memvalidasi SHA commit terbaru secara langsung. Namun, perbandingan Git membuktikan dua commit sesudah run hanya mengubah `hasil_audit.md`, sehingga source code yang diuji CI sama dengan source code pada commit saat ini. ESLint gagal karena symlink konfigurasi absolut tidak dapat diikuti di runner. TypeScript gagal karena enam fixture tes belum mengisi properti wajib `jumlahUnduhan`. Jest gagal pada 6 dari 15 suite (32 tes gagal dari 94); penyebab yang terlihat mencakup fixture baris APK yang tidak lagi memenuhi skema Zod, komponen dengan Hooks yang dipanggil langsung dari tes, mock submodule yang tidak menyediakan hook yang dipakai layar Profil, dan ekspektasi label aksesibilitas Login yang tidak ditemukan.

Audit ulang juga menemukan jalur penghitung unduhan belum berfungsi: tampilan selalu menunjukkan angka 100, helper repository memakai `klien.raw()` yang tidak merupakan API Supabase JS, dan jalur unduhan pada layar Detail APK tidak memanggil helper tersebut. Penghapusan ulasan dari store masih hanya mengubah state lokal. Workflow release juga sengaja membolehkan fallback penandatanganan debug bila secret keystore tidak tersedia; ini berisiko menghasilkan APK release yang tidak cocok untuk pembaruan aplikasi berikutnya.

SQL terbaru menunjukkan policy RLS berbasis pemilik untuk tabel dan Storage. Namun README masih menyatakan RLS belum membatasi pemilik dan deskripsi CI hanya menyebut TypeScript; dokumentasi itu sudah tidak sesuai dengan kode saat ini.

## 3. Cakupan pemeriksaan

Pohon Git pada commit audit diperiksa penuh dan tidak terpotong. File yang dibaca mencakup README, instruksi dan memori proyek melalui submodule docs, konfigurasi package/TypeScript/Expo, symlink konfigurasi, workflow CI/debug/release, plugin signing dan ProGuard, layar Beranda/Cari/Detail APK/Detail APK Pengembang/Detail Profil/Form APK/Login/Profil, model APK, repository dan store APK/ulasan, helper Supabase bersama, SQL schema dan SQL pengguna, serta tes layar, repository, dan store.

Pemeriksaan ini tetap parsial: tidak seluruh 70 file kode dibaca dan ditelusuri; seluruh alur UI dan pemanggil setiap repository belum ditelusuri; submodule privat `shared_react_native` tidak dapat dibaca sehingga kontrak implementasi internalnya hanya dapat dinilai dari pemakaian dan mock di repository induk. Tidak ada akses ke proyek Supabase aktif untuk menjalankan pengujian RLS. Tidak ada build, tes lokal, lint lokal, Prettier, atau migrasi SQL yang dijalankan.

Submodule `docs` pada snapshot proyek dipatok ke SHA `3413eec0637174941a7d4713a2a7c4750274cc74`. Root `AGENTS.md`, `MEMORI.md`, dan `.agents` merupakan symlink absolut yang menunjuk ke lokasi Cloud Shell tertentu; konfigurasi tersebut juga tidak portabel ke checkout pada path lain. Submodule privat `shared_react_native` dipatok ke SHA `7fcc62d7f28a104248f9b71814660c8489f3c68` dan tidak diaudit langsung.

## 4. Temuan terkonfirmasi

### P1-01 — ESLint CI gagal karena beberapa symlink memakai path absolut

**Lokasi dan bukti**

- [eslint.config.js](https://github.com/mbadrudin170-jpg/toko-apk/blob/d6c690772bab81c71b3d95ea49cccb95a0482067/eslint.config.js) adalah symlink dengan target `/home/thefarmercompanyba/toko-apk/docs/react_expo/eslint.config.js`.
- [AGENTS.md](https://github.com/mbadrudin170-jpg/toko-apk/blob/d6c690772bab81c71b3d95ea49cccb95a0482067/AGENTS.md), [MEMORI.md](https://github.com/mbadrudin170-jpg/toko-apk/blob/d6c690772bab81c71b3d95ea49cccb95a0482067/MEMORI.md), dan [.agents](https://github.com/mbadrudin170-jpg/toko-apk/tree/d6c690772bab81c71b3d95ea49cccb95a0482067/.agents) juga merupakan symlink absolut ke lokasi yang sama.
- [Workflow CI](https://github.com/mbadrudin170-jpg/toko-apk/blob/d6c690772bab81c71b3d95ea49cccb95a0482067/.github/workflows/ci.yml#L20-L50) menjalankan `npm run lint`.
- Log [CI run #182](https://github.com/mbadrudin170-jpg/toko-apk/actions/runs/50042834308) menunjukkan Expo CLI tidak menemukan konfigurasi ESLint, mencoba konfigurasi otomatis, lalu gagal dengan `ENOENT` saat membuka `/home/runner/work/toko-apk/toko-apk/eslint.config.js`.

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

Belum diperbaiki atau diuji ulang. Bukti kegagalan berasal dari CI run #182 yang head SHA-nya sama dengan commit audit.

### P1-02 — TypeScript CI gagal karena fixture tidak mengikuti model APK terbaru

**Lokasi dan bukti**

- [Model ApkDummy](https://github.com/mbadrudin170-jpg/toko-apk/blob/d6c690772bab81c71b3d95ea49cccb95a0482067/src/dummy/apk-dummy.ts#L6-L19) mewajibkan `jumlahUnduhan: number`.
- [Fixture Beranda](https://github.com/mbadrudin170-jpg/toko-apk/blob/d6c690772bab81c71b3d95ea49cccb95a0482067/test/index.test.tsx#L66-L85) belum mengisi properti itu pada dua objek APK.
- [Fixture repository Supabase](https://github.com/mbadrudin170-jpg/toko-apk/blob/d6c690772bab81c71b3d95ea49cccb95a0482067/test/repo/supabase-crud.test.ts#L273-L350) belum mengisi properti itu pada empat argumen `tambahApk`.
- Log job TypeScript CI #182 melaporkan enam `TS2741/TS2345` pada lokasi tersebut.

**Dampak**

Pemeriksaan tipe gagal sebelum kode aplikasi dapat dinyatakan lolos. Ini adalah ketidaksinkronan fixture tes setelah field jumlah unduhan dijadikan wajib; jangan mengubah model produksi menjadi opsional hanya untuk menutupi fixture yang belum diperbarui.

**Tindakan penerapan dan kode solusi lengkap**

Pada `test/index.test.tsx`, ganti kedua objek dengan:

```tsx
const apkSatu: ApkDummy = {
  id: 'apk-satu',
  applicationId: 'com.uji.aplikasi-satu',
  nama: 'Aplikasi Satu',
  subnama: 'Sosial',
  logo: 'https://example.invalid/logo-satu.png',
  urlApk: '',
  ukuran: 12,
  tipeUkuran: TipeUkuran.MB,
  jumlahUnduhan: 0,
};

const apkDua: ApkDummy = {
  id: 'apk-dua',
  applicationId: 'com.uji.aplikasi-dua',
  nama: 'Aplikasi Dua',
  subnama: 'Hiburan',
  logo: 'https://example.invalid/logo-dua.png',
  urlApk: '',
  ukuran: 24,
  tipeUkuran: TipeUkuran.MB,
  jumlahUnduhan: 0,
};
```

Pada `test/repo/supabase-crud.test.ts`, baris database mock juga harus cocok dengan skema Zod. Ganti deklarasi `barisApkSatu` menjadi:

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

Tambahkan `jumlahUnduhan: 0` ke empat objek input `tambahApk` pada tes repository. Bentuk lengkap setiap objeknya:

```ts
{
  id: '',
  applicationId: 'com.toko.satu',
  nama: 'Aplikasi Satu',
  subnama: 'Sosial',
  logo: 'https://example.invalid/logo.png',
  urlApk: '',
  ukuran: 12,
  tipeUkuran: TipeUkuran.MB,
  jumlahUnduhan: 0,
}

{
  id: '4',
  applicationId: 'com.kopi.ko',
  nama: 'Kopi',
  subnama: 'Minuman',
  logo: 'https://example.invalid/logo.png',
  urlApk: '',
  ukuran: 10,
  tipeUkuran: TipeUkuran.MB,
  jumlahUnduhan: 0,
}

{
  id: idUuidUji,
  applicationId: 'com.kopi.ko',
  nama: 'Kopi',
  subnama: 'Minuman',
  logo: 'https://example.invalid/logo.png',
  urlApk: '',
  ukuran: 10,
  tipeUkuran: TipeUkuran.MB,
  jumlahUnduhan: 0,
}

{
  id: '11111111-2222-1333-8444-555555555555',
  applicationId: 'com.kopi.ko',
  nama: 'Kopi',
  subnama: 'Minuman',
  logo: 'https://example.invalid/logo.png',
  urlApk: '',
  ukuran: 10,
  tipeUkuran: TipeUkuran.MB,
  jumlahUnduhan: 0,
}
```

**Verifikasi**

Belum diperbaiki. Selain error tipe, fixture `barisApkSatu` tanpa `jumlah_unduhan` ditolak oleh validasi baris APK sehingga tes repository menerima daftar kosong; log Jest menunjukkan tes `ambilSemuaApk memetakan baris dan melewati baris tidak valid` mengharapkan satu baris tetapi menerima nol.

### P1-03 — Jest gagal pada 6 suite; beberapa tes memanggil komponen Hooks secara langsung

**Lokasi dan bukti**

- [Form APK](https://github.com/mbadrudin170-jpg/toko-apk/blob/d6c690772bab81c71b3d95ea49cccb95a0482067/test/form-apk.test.tsx#L399-L410) memanggil `FormApk()` langsung; log gagal pada `useMemo`.
- [Detail APK Pengembang](https://github.com/mbadrudin170-jpg/toko-apk/blob/d6c690772bab81c71b3d95ea49cccb95a0482067/test/detail-apk-pengembang.test.tsx#L190-L215) memanggil `DetailApkPengembang()` langsung; log gagal pada `useMemo`.
- [Detail Profil](https://github.com/mbadrudin170-jpg/toko-apk/blob/d6c690772bab81c71b3d95ea49cccb95a0482067/test/detail-profil.test.tsx#L200-L245) memanggil `DetailProfil()` langsung; log gagal pada `useCallback`.
- [Tes Login](https://github.com/mbadrudin170-jpg/toko-apk/blob/d6c690772bab81c71b3d95ea49cccb95a0482067/test/login.test.tsx#L250-L290) juga menjalankan `Login()` langsung melalui `renderLogin`; dua tes tidak menemukan label aksesibilitas yang diharapkan.
- [Mock komponen Profil](https://github.com/mbadrudin170-jpg/toko-apk/blob/d6c690772bab81c71b3d95ea49cccb95a0482067/test/profil.test.tsx#L42-L48) tidak menyediakan `useDialogKonfirmasiStore`, padahal layar Profil memanggil hook tersebut.
- [Run CI #182](https://github.com/mbadrudin170-jpg/toko-apk/actions/runs/50042834308) melaporkan 6 suite gagal, 9 lulus; 32 tes gagal dan 62 lulus. Suite gagal: `test/repo/supabase-crud.test.ts`, `test/detail-apk-pengembang.test.tsx`, `test/login.test.tsx`, `test/detail-profil.test.tsx`, `test/profil.test.tsx`, dan `test/form-apk.test.tsx`.

**Dampak**

Gerbang tes belum dapat diandalkan. Pemanggilan fungsi komponen secara langsung bukan cara merender komponen React yang memakai Hooks. Mock yang tidak mengikuti ekspor submodule juga menyebabkan kegagalan terpisah. Kegagalan Login perlu ditelusuri terhadap label yang benar-benar dirender; tidak cukup mengganti ekspektasi tanpa memeriksa kontrak aksesibilitas.

**Solusi**

Perbaiki fixture `barisApkSatu` seperti P1-02. Untuk suite komponen, gunakan renderer React Native yang benar-benar kompatibel dengan versi React/Expo proyek dan jalankan komponen melalui renderer tersebut; jangan memanggil fungsi komponen secara langsung. Kode pengganti lengkap untuk harness belum dapat diverifikasi karena `shared_react_native` adalah submodule privat yang tidak dapat diperiksa langsung, dan dependency renderer pengujian yang sesuai belum tersedia/terverifikasi pada konfigurasi proyek. Mock Profil juga harus disesuaikan dengan ekspor dan tipe hook yang sebenarnya dari submodule tersebut. Jangan menambahkan mock fungsi tebakan atau mengubah label UI hanya untuk membuat tes hijau.

**Verifikasi**

Hanya CI run #182 diperiksa. Tes lokal tidak dijalankan.

### P2-01 — Penghitung unduhan selalu menampilkan 100 dan implementasi pencatatannya tidak valid

**Lokasi dan bukti**

- [Model APK](https://github.com/mbadrudin170-jpg/toko-apk/blob/d6c690772bab81c71b3d95ea49cccb95a0482067/src/dummy/apk-dummy.ts#L6-L19) dan [pemetaan repository APK](https://github.com/mbadrudin170-jpg/toko-apk/blob/d6c690772bab81c71b3d95ea49cccb95a0482067/src/repo/apk-repo.ts#L25-L58) sudah menyediakan `jumlahUnduhan`.
- [Komponen statistik Detail APK](https://github.com/mbadrudin170-jpg/toko-apk/blob/d6c690772bab81c71b3d95ea49cccb95a0482067/src/app/detail-apk.tsx#L155-L180) selalu memformat angka literal `100`, bukan nilai dari `apk.jumlahUnduhan`.
- [Helper catatUnduhan](https://github.com/mbadrudin170-jpg/toko-apk/blob/d6c690772bab81c71b3d95ea49cccb95a0482067/src/repo/apk-repo.ts#L170-L198) memakai `klien.raw(ekspresi)` setelah memaksa klien menjadi `any` dan menonaktifkan diagnostic ESLint. Supabase JS client yang dipakai tidak menyediakan API `raw()` tersebut.
- [Alur unduhan layar Detail APK](https://github.com/mbadrudin170-jpg/toko-apk/blob/d6c690772bab81c71b3d95ea49cccb95a0482067/src/app/detail-apk.tsx#L735-L835) mengunduh dan membuka APK, tetapi tidak memanggil `catatUnduhan`. Store APK juga belum mengekspos aksi pencatatan unduhan.
- [Policy update APK](https://github.com/mbadrudin170-jpg/toko-apk/blob/d6c690772bab81c71b3d95ea49cccb95a0482067/supabase/schema.sql#L260-L278) hanya mengizinkan pemilik APK memperbarui barisnya. Jadi update langsung oleh pengguna umum juga akan ditolak RLS.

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

- [Store ulasan](https://github.com/mbadrudin170-jpg/toko-apk/blob/d6c690772bab81c71b3d95ea49cccb95a0482067/src/store/ulasan-store.ts#L12-L25) mendeklarasikan `hapusUlasan` sebagai fungsi sinkron.
- [Implementasi hapus store](https://github.com/mbadrudin170-jpg/toko-apk/blob/d6c690772bab81c71b3d95ea49cccb95a0482067/src/store/ulasan-store.ts#L58-L68) hanya menyaring array Zustand.
- [Repository ulasan](https://github.com/mbadrudin170-jpg/toko-apk/blob/d6c690772bab81c71b3d95ea49cccb95a0482067/src/repo/ulasan-repo.ts#L145-L155) sudah memiliki fungsi `hapusUlasan(id)` ke Supabase.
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

- [Workflow release](https://github.com/mbadrudin170-jpg/toko-apk/blob/d6c690772bab81c71b3d95ea49cccb95a0482067/.github/workflows/release.yml#L48-L90) secara eksplisit melewati penyiapan keystore jika `ANDROID_KEYSTORE_BASE64` kosong dan tetap melanjutkan build serta unggah release.
- [Plugin signing](https://github.com/mbadrudin170-jpg/toko-apk/blob/d6c690772bab81c71b3d95ea49cccb95a0482067/plugins/withSigningKeystore.js#L6-L43) tidak menyuntikkan konfigurasi signing bila salah satu dari empat variabel signing tidak tersedia; komentar plugin menyatakan build memakai signing debug bawaan.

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

- [README bagian fitur/data](https://github.com/mbadrudin170-jpg/toko-apk/blob/d6c690772bab81c71b3d95ea49cccb95a0482067/README.md#L10-L20) menyatakan tambah dan hapus ulasan sama-sama lokal, padahal tambah sekarang memanggil repository; hanya hapus store yang masih lokal.
- [README bagian RLS](https://github.com/mbadrudin170-jpg/toko-apk/blob/d6c690772bab81c71b3d95ea49cccb95a0482067/README.md#L45-L70) menyatakan policy belum membatasi pemilik, sedangkan [schema SQL](https://github.com/mbadrudin170-jpg/toko-apk/blob/d6c690772bab81c71b3d95ea49cccb95a0482067/supabase/schema.sql#L250-L314) sudah memiliki policy pemilik untuk tabel dan policy folder untuk Storage.
- Bagian workflow README menyebut CI hanya memeriksa TypeScript, padahal [workflow CI](https://github.com/mbadrudin170-jpg/toko-apk/blob/d6c690772bab81c71b3d95ea49cccb95a0482067/.github/workflows/ci.yml#L20-L90) memiliki tiga job: ESLint, Jest, dan TypeScript.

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

## 5. Status temuan dari laporan sebelumnya

| Temuan lama | Status pada snapshot terbaru |
|---|---|
| RLS tidak membatasi kepemilikan tabel dan Storage | Policy SQL berbasis pemilik kini ada. Belum diverifikasi terhadap proyek Supabase aktif. README masih memuat keterangan lama yang salah; lihat P2-04. |
| Release memakai signing debug bila secret tidak tersedia | Masih berlaku sebagai risiko konfigurasi; lihat P2-03. |
| Symlink ESLint absolut | Dikonfirmasi ulang; lihat P1-01. Symlink absolut AGENTS/MEMORI/.agents juga ditemukan. |
| Jest gagal | Dikonfirmasi ulang; 6 suite gagal dan 32 tes gagal; lihat P1-03. |
| Store ulasan hanya lokal | Berubah sebagian: tambah sudah memanggil repository; hapus masih lokal; lihat P2-02. |
| Operasi koleksi batch, unggah Storage, dan file kosong | Belum diverifikasi ulang secara menyeluruh; tidak dinyatakan selesai. |

## 6. Status CI terbaru

Hanya satu run CI paling baru pada branch `main` yang diperiksa. Riwayat run sebelumnya tidak diperiksa. Run ini tidak memiliki SHA identik dengan commit terbaru karena dua commit berikutnya hanya memperbarui laporan audit; source code tidak berubah di antara kedua SHA tersebut.

| Item | Hasil |
|---|---|
| Workflow | `CI` — `.github/workflows/ci.yml` |
| Run | [#182 / 50042834308](https://github.com/mbadrudin170-jpg/toko-apk/actions/runs/50042834308) |
| Waktu | 2026-12-17 11:31:28 UTC (18:31:28 WIB) |
| Event / branch | `push` / `main` |
| Status / conclusion | completed / failure |
| Head SHA | `aca8fefa1a6095f9925420488d7f5ecec5570fc3` — berbeda dari commit terbaru `d6c690772bab81c71b3d95ea49cccb95a0482067`; perbandingan commit memastikan perubahan setelah run hanya pada laporan audit, bukan source code |
| ESLint | failure — symlink absolut membuat `eslint.config.js` tidak ditemukan pada runner |
| Jest | failure — 6 suite gagal, 9 lulus; 32 tes gagal, 62 lulus |
| TypeScript | failure — enam fixture tes tidak memiliki properti wajib `jumlahUnduhan` |
| Build APK | Tidak dijalankan sebagai bagian audit |

## 7. Kualitas struktur dan hal yang sudah baik

Pemisahan layar, komponen, repository, store, model, SQL, workflow, dan tes masih jelas. Repository Supabase memilih kolom secara eksplisit dan memvalidasi baris eksternal melalui skema Zod. Model APK dan pemetaan repository sudah membawa `jumlahUnduhan`; masalah penghitung ada pada implementasi pencatatan dan pemakaian nilainya di UI, bukan pada ketiadaan field model. Tipe TypeScript `strict` dan RLS berbasis pemilik pada schema merupakan dasar yang baik.

Masalah pemeliharaan yang paling menonjol adalah symlink absolut yang mengikat checkout ke satu path mesin, fixture tes yang tertinggal setelah perubahan model, tes layar yang memanggil fungsi komponen secara langsung, dan README yang belum mengikuti perubahan implementasi. Helper `buatRawIncrement` juga menyembunyikan akses API yang tidak terjamin melalui `any` dan suppression linter; pola ini sebaiknya tidak dipertahankan.

## 8. Urutan perbaikan

1. Ubah symlink root menjadi relatif agar CI dan checkout lain dapat membaca konfigurasi serta instruksi.
2. Sinkronkan semua fixture APK dengan field wajib `jumlahUnduhan`, termasuk baris mock database `jumlah_unduhan`.
3. Perbaiki test harness React agar semua layar dirender melalui renderer yang sesuai; selaraskan mock submodule dan label aksesibilitas.
4. Tetapkan kontrak penghitung unduhan (unduhan selesai atau pemasangan berhasil, dan apakah anonim dihitung), lalu rancang RPC atomik dengan hak akses yang sesuai; tampilkan `apk.jumlahUnduhan` alih-alih angka 100.
5. Sambungkan aksi hapus ulasan store ke repository bila aksi itu akan dipakai, dan tambahkan tes sukses/gagal.
6. Jadikan secret signing wajib pada workflow release produksi agar APK tidak diam-diam dirilis dengan debug signing.
7. Perbarui README supaya sesuai dengan SQL RLS, CRUD ulasan, dan job CI.

## 9. Status verifikasi dan keterbatasan

- Pohon Git: diperiksa penuh, 138 entri, tidak terpotong.
- File kode/config/SQL/workflow/tes: 70 file terinventarisasi; audit implementasi parsial.
- CI terbaru: run #182 saja, head SHA sama dengan commit audit.
- ESLint: gagal karena symlink absolut.
- Jest: gagal, 6 suite dan 32 tes.
- TypeScript: gagal, enam fixture tidak memiliki `jumlahUnduhan`.
- Build APK, Prettier, lint lokal, tes lokal, tes perangkat, dan migrasi SQL: tidak dijalankan.
- Policy RLS: diperiksa secara statis dari SQL, tidak diuji pada proyek Supabase aktif.
- Workflow debug/release: diperiksa secara statis; tidak ada workflow yang dijalankan, diulang, dibatalkan, atau dipicu.
- Submodule privat `shared_react_native`: tidak diaudit langsung.
- Source code dan konfigurasi aplikasi: tidak diubah.
