# Hasil Audit Kode — toko-apk

**Status: AUDIT PARSIAL — ditemukan pemblokir CI dan celah keamanan yang harus diselesaikan sebelum aplikasi digunakan secara publik.**

## Identitas audit

| Item | Nilai |
|---|---|
| Repository | https://github.com/mbadrudin170-jpg/toko-apk |
| Branch audit | `main` |
| Commit kode yang diaudit | `2f3f8b213062a8946a581173c05531e442cf4e2c` |
| Commit induk | `6a3211a2a5f91e37badfaaf8de7e1f6b6727ea34` |
| Tanggal snapshot | 17 Desember 2026 |
| Branch laporan | `main` |
| Ruang lingkup | Pemeriksaan statis kode aplikasi, konfigurasi, SQL, tes, workflow, dan riwayat commit |

Audit ini mengacu pada snapshot commit yang tercantum, bukan pada perubahan setelah snapshot tersebut. Pohon Git memiliki 132 entri dan tidak memiliki folder `referensi_github/`. Berkas hasil build, cache, dan aset biner tidak dinilai sebagai kode sumber.

Audit belum dapat dinyatakan penuh karena submodule `docs` pada SHA yang dipatok tidak tersedia di remote, submodule privat `shared_react_native` tidak diperiksa keseluruhan, dan CI berhenti sebelum menjalankan lint, TypeScript, maupun Jest. Tidak ada build, tes lokal, atau workflow yang dijalankan ulang.

## Ringkasan temuan

| ID | Prioritas | Temuan | Area |
|---|---|---|---|
| P1-01 | P1 — kritis | RLS tidak membatasi kepemilikan baris dan objek Storage; akun baru juga memperoleh izin unggah otomatis | Supabase, autentikasi, Storage |
| P1-02 | P1 — pemblokir | SHA submodule `docs` yang dipatok tidak ada di remote; semua job CI gagal saat checkout | Git submodule, GitHub Actions |
| P2-01 | P2 — tinggi | Unggah logo tidak memakai helper autentikasi Storage dan selalu mengirim MIME `image/png` | Form APK, Supabase Storage |
| P2-02 | P2 — tinggi | Mock tes tidak mengikuti kontrak store dan beberapa tes login masih menguji UI lama | Jest |
| P2-03 | P2 — sedang | Operasi tambah/hapus ulasan di Zustand hanya mengubah state lokal, tidak menyimpan ke Supabase | Store, repository |
| P3-01 | P3 — rendah | `src/lib/supabase-repo.ts` kosong dan tidak memberi fungsi | Struktur kode |

**Urutan penanganan:** amankan RLS dan kepemilikan data terlebih dahulu; pulihkan checkout submodule agar CI bisa berjalan; selanjutnya samakan unggah Storage, perbarui tes, dan putuskan apakah ulasan memang harus mempunyai operasi tulis.

---

## P1-01 — RLS hanya memeriksa status login, bukan kepemilikan data

**Bukti kode**

- `supabase/schema.sql:107-184`: kebijakan INSERT/UPDATE/DELETE pada tiga bucket Storage hanya memeriksa `auth.uid() IS NOT NULL`.
- `supabase/schema.sql:197-278`: tabel `pengguna`, `apk`, `koleksi`, dan `ulasan` mempunyai kebijakan tulis yang sama-sama hanya mensyaratkan pengguna terautentikasi.
- `src/repo/pengguna-repo.ts`: repository mengizinkan perubahan `boleh_tambah_apk`.
- `src/app/login.tsx`: pembuatan profil baru memberikan `bolehTambahApk: true`.

**Dampak**

Setiap orang dapat membuat akun melalui aplikasi. Dengan kebijakan saat ini, satu akun yang sudah login dapat mengubah atau menghapus profil, APK, koleksi, dan ulasan akun lain. Pengguna juga dapat mengubah nilai izin unggah miliknya sendiri melalui endpoint tabel pengguna. Kebijakan Storage memungkinkan akun login mengubah atau menghapus objek dalam bucket pengguna lain.

Memeriksa `auth.uid() IS NOT NULL` hanya membedakan pengguna anonim dan pengguna login; kondisi tersebut tidak membuktikan pemilik baris sama dengan pengguna yang sedang login.

README menyebut aplikasi untuk penggunaan pribadi dan mengingatkan agar RLS diperketat sebelum dipublikasikan. Temuan ini menjadi **pemblokir rilis publik**. Jangan mengandalkan anon key sebagai rahasia; batas keamanannya harus ditegakkan di database.

**Solusi SQL**

Jalankan migrasi berikut setelah skema dasar. Migrasi mempertahankan pembacaan publik, membatasi profil ke pemilik, membatasi APK ke pengembang yang diizinkan, membatasi koleksi ke pemilik APK, membatasi ulasan ke penulisnya, serta menggunakan folder Storage sebagai bagian dari pemeriksaan kepemilikan.

Catatan: kebijakan ini menganggap `boleh_tambah_apk` sebagai izin yang diberikan oleh administrator melalui jalur tepercaya. Pengguna baru harus mulai dengan izin `false`. Jangan berikan hak untuk mengubah kolom izin melalui aplikasi.

```sql
BEGIN;

-- Hilangkan hak tulis tabel secara luas, lalu berikan hanya kolom yang
-- memang boleh ditulis aplikasi. Kolom pemilik dan izin tidak dapat
-- diubah oleh klien setelah dibuat.
REVOKE INSERT, UPDATE, DELETE ON TABLE
  public.pengguna,
  public.apk,
  public.koleksi,
  public.ulasan
FROM anon, authenticated;

GRANT SELECT ON TABLE
  public.pengguna,
  public.apk,
  public.koleksi,
  public.ulasan
TO anon, authenticated;

GRANT INSERT (id, nama, gambar)
  ON public.pengguna TO authenticated;
GRANT UPDATE (nama, gambar)
  ON public.pengguna TO authenticated;

GRANT INSERT (
  id, id_penambah, application_id, nama, subnama,
  logo, url_apk, ukuran, tipe_ukuran
) ON public.apk TO authenticated;
GRANT UPDATE (
  application_id, nama, subnama, logo, url_apk, ukuran, tipe_ukuran
) ON public.apk TO authenticated;
GRANT DELETE ON public.apk TO authenticated;

GRANT INSERT (id, id_apk, gambar, nomor)
  ON public.koleksi TO authenticated;
GRANT UPDATE (id_apk, gambar, nomor)
  ON public.koleksi TO authenticated;
GRANT DELETE ON public.koleksi TO authenticated;

GRANT INSERT (id, id_pengguna, id_apk, ulasan, bintang)
  ON public.ulasan TO authenticated;
GRANT UPDATE (id_apk, ulasan, bintang)
  ON public.ulasan TO authenticated;
GRANT DELETE ON public.ulasan TO authenticated;

-- Buang semua kebijakan tulis lama yang hanya memeriksa status login.
DROP POLICY IF EXISTS "pengguna hanya diubah pengguna masuk" ON public.pengguna;
DROP POLICY IF EXISTS "pengguna hanya ditulis pengguna masuk" ON public.pengguna;
DROP POLICY IF EXISTS "pengguna hanya dihapus pengguna masuk" ON public.pengguna;

DROP POLICY IF EXISTS "apk hanya ditulis pengguna masuk" ON public.apk;
DROP POLICY IF EXISTS "apk hanya diubah pengguna masuk" ON public.apk;
DROP POLICY IF EXISTS "apk hanya dihapus pengguna masuk" ON public.apk;

DROP POLICY IF EXISTS "koleksi hanya ditulis pengguna masuk" ON public.koleksi;
DROP POLICY IF EXISTS "koleksi hanya diubah pengguna masuk" ON public.koleksi;
DROP POLICY IF EXISTS "koleksi hanya dihapus pengguna masuk" ON public.koleksi;

DROP POLICY IF EXISTS "ulasan hanya ditulis pengguna masuk" ON public.ulasan;
DROP POLICY IF EXISTS "ulasan hanya diubah pengguna masuk" ON public.ulasan;
DROP POLICY IF EXISTS "ulasan hanya dihapus pengguna masuk" ON public.ulasan;

-- Profil: pengguna hanya dapat membuat dan mengubah profil miliknya.
-- Penghapusan profil tidak disediakan lewat klien.
CREATE POLICY pengguna_insert_milik_sendiri
  ON public.pengguna FOR INSERT TO authenticated
  WITH CHECK (id = auth.uid());

CREATE POLICY pengguna_update_milik_sendiri
  ON public.pengguna FOR UPDATE TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- APK: hanya pengembang yang diizinkan dapat membuat APK.
-- Kepemilikan tidak dapat dipindah oleh klien karena id_penambah
-- tidak diberikan hak UPDATE.
CREATE POLICY apk_insert_pengembang_sendiri
  ON public.apk FOR INSERT TO authenticated
  WITH CHECK (
    id_penambah = auth.uid()
    AND EXISTS (
      SELECT 1
      FROM public.pengguna p
      WHERE p.id = auth.uid()
        AND p.boleh_tambah_apk = true
    )
  );

CREATE POLICY apk_update_pengembang_sendiri
  ON public.apk FOR UPDATE TO authenticated
  USING (
    id_penambah = auth.uid()
    AND EXISTS (
      SELECT 1
      FROM public.pengguna p
      WHERE p.id = auth.uid()
        AND p.boleh_tambah_apk = true
    )
  )
  WITH CHECK (
    id_penambah = auth.uid()
    AND EXISTS (
      SELECT 1
      FROM public.pengguna p
      WHERE p.id = auth.uid()
        AND p.boleh_tambah_apk = true
    )
  );

CREATE POLICY apk_delete_pengembang_sendiri
  ON public.apk FOR DELETE TO authenticated
  USING (id_penambah = auth.uid());

-- Koleksi: operasi hanya boleh dilakukan pada APK milik pengembang aktif.
CREATE POLICY koleksi_insert_pemilik_apk
  ON public.koleksi FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.apk a
      WHERE a.id = koleksi.id_apk
        AND a.id_penambah = auth.uid()
        AND EXISTS (
          SELECT 1
          FROM public.pengguna p
          WHERE p.id = auth.uid()
            AND p.boleh_tambah_apk = true
        )
    )
  );

CREATE POLICY koleksi_update_pemilik_apk
  ON public.koleksi FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.apk a
      WHERE a.id = koleksi.id_apk
        AND a.id_penambah = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.apk a
      WHERE a.id = koleksi.id_apk
        AND a.id_penambah = auth.uid()
    )
  );

CREATE POLICY koleksi_delete_pemilik_apk
  ON public.koleksi FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.apk a
      WHERE a.id = koleksi.id_apk
        AND a.id_penambah = auth.uid()
    )
  );

-- Ulasan: hanya penulis ulasan yang dapat membuat, mengubah, atau menghapus.
-- Hak UPDATE id_pengguna juga sudah dicabut di atas.
CREATE POLICY ulasan_insert_penulis_sendiri
  ON public.ulasan FOR INSERT TO authenticated
  WITH CHECK (id_pengguna = auth.uid());

CREATE POLICY ulasan_update_penulis_sendiri
  ON public.ulasan FOR UPDATE TO authenticated
  USING (id_pengguna = auth.uid())
  WITH CHECK (id_pengguna = auth.uid());

CREATE POLICY ulasan_delete_penulis_sendiri
  ON public.ulasan FOR DELETE TO authenticated
  USING (id_pengguna = auth.uid());

-- Storage: folder pertama wajib berisi UUID pemilik.
-- APK dan logo menggunakan folder userId/nama-berkas.
DROP POLICY IF EXISTS "berkas apk hanya diunggah pengguna masuk" ON storage.objects;
DROP POLICY IF EXISTS "berkas apk hanya diubah pengguna masuk" ON storage.objects;
DROP POLICY IF EXISTS "berkas apk hanya dihapus pengguna masuk" ON storage.objects;
DROP POLICY IF EXISTS "logo apk hanya diunggah pengguna masuk" ON storage.objects;
DROP POLICY IF EXISTS "logo apk hanya diubah pengguna masuk" ON storage.objects;
DROP POLICY IF EXISTS "logo apk hanya dihapus pengguna masuk" ON storage.objects;
DROP POLICY IF EXISTS "foto koleksi hanya diunggah pengguna masuk" ON storage.objects;
DROP POLICY IF EXISTS "foto koleksi hanya diubah pengguna masuk" ON storage.objects;
DROP POLICY IF EXISTS "foto koleksi hanya dihapus pengguna masuk" ON storage.objects;

CREATE POLICY apk_storage_insert_milik_sendiri
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'apk-berkas'
    AND (storage.foldername(name))[1] = auth.uid()::text
    AND EXISTS (
      SELECT 1 FROM public.pengguna p
      WHERE p.id = auth.uid() AND p.boleh_tambah_apk = true
    )
  );

CREATE POLICY apk_storage_update_milik_sendiri
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'apk-berkas'
    AND (storage.foldername(name))[1] = auth.uid()::text
  )
  WITH CHECK (
    bucket_id = 'apk-berkas'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY apk_storage_delete_milik_sendiri
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'apk-berkas'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY logo_storage_insert_milik_sendiri
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'logo-apk'
    AND (storage.foldername(name))[1] = auth.uid()::text
    AND EXISTS (
      SELECT 1 FROM public.pengguna p
      WHERE p.id = auth.uid() AND p.boleh_tambah_apk = true
    )
  );

CREATE POLICY logo_storage_update_milik_sendiri
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'logo-apk'
    AND (storage.foldername(name))[1] = auth.uid()::text
  )
  WITH CHECK (
    bucket_id = 'logo-apk'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY logo_storage_delete_milik_sendiri
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'logo-apk'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Folder pertama foto koleksi adalah ID APK; pemilik ditentukan
-- melalui relasi koleksi -> APK, bukan hanya karena pengguna login.
CREATE POLICY koleksi_storage_insert_pemilik_apk
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'koleksi-foto'
    AND EXISTS (
      SELECT 1
      FROM public.apk a
      JOIN public.pengguna p ON p.id = a.id_penambah
      WHERE a.id::text = (storage.foldername(name))[1]
        AND a.id_penambah = auth.uid()
        AND p.boleh_tambah_apk = true
    )
  );

CREATE POLICY koleksi_storage_update_pemilik_apk
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'koleksi-foto'
    AND EXISTS (
      SELECT 1
      FROM public.apk a
      WHERE a.id::text = (storage.foldername(name))[1]
        AND a.id_penambah = auth.uid()
    )
  )
  WITH CHECK (
    bucket_id = 'koleksi-foto'
    AND EXISTS (
      SELECT 1
      FROM public.apk a
      WHERE a.id::text = (storage.foldername(name))[1]
        AND a.id_penambah = auth.uid()
    )
  );

CREATE POLICY koleksi_storage_delete_pemilik_apk
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'koleksi-foto'
    AND EXISTS (
      SELECT 1
      FROM public.apk a
      WHERE a.id::text = (storage.foldername(name))[1]
        AND a.id_penambah = auth.uid()
    )
  );

COMMIT;
```

Kebijakan SELECT publik yang sudah ada tetap dipakai. Migrasi ini harus ditinjau dan diuji pada proyek Supabase pengujian sebelum diterapkan ke data produksi. Objek lama pada bucket `logo-apk` yang masih berada di root bucket tidak memenuhi format folder pemilik; pindahkan atau bersihkan objek lama melalui jalur administrator sebelum memberlakukan kebijakan folder baru.

**Penyesuaian tipe dan repository pengguna**

Jangan izinkan payload klien menulis kolom izin. Ganti definisi `TabelPengguna` di `src/repo/baris-supabase.ts` menjadi:

```ts
export type TabelPengguna = {
  Row: BarisPengguna;
  Insert: {
    id?: string;
    nama: string;
    gambar?: string | null;
  };
  Update: {
    nama?: string;
    gambar?: string | null;
  };
  Relationships: [];
};
```

Di `src/repo/pengguna-repo.ts`, payload insert harus tidak memasukkan `boleh_tambah_apk`:

```ts
const barisMasuk: TabelPengguna['Insert'] = {
  id: idPengguna,
  nama,
  gambar,
};
```

Hapus juga blok berikut dari `ubahPengguna` agar repository tidak pernah mengirim kolom izin:

```ts
if (perubahan.bolehTambahApk !== undefined) {
  barisUbah.boleh_tambah_apk = perubahan.bolehTambahApk;
}
```

Di `src/app/login.tsx`, akun baru tidak boleh otomatis menjadi pengembang yang diizinkan. Ubah properti pada objek yang dikirim ke `tambahPengguna` menjadi:

```ts
bolehTambahApk: false,
```

Pemberian izin harus dilakukan oleh administrator melalui Dashboard/SQL dengan hak administratif, bukan oleh klien aplikasi. Contoh administrasi manual:

```sql
UPDATE public.pengguna
SET boleh_tambah_apk = true
WHERE id = 'UUID_PENGGUNA'::uuid;
```

**Perhatian implementasi:** sesuaikan juga `supabase/pengguna.sql`. File bantuan tersebut masih membuat kebijakan profil yang hanya mensyaratkan login. Jangan biarkan skrip setup alternatif memasang ulang kebijakan yang lebih longgar setelah migrasi keamanan diterapkan.

---

## P1-02 — Checkout CI gagal karena SHA submodule docs tidak tersedia

**Bukti**

- `.gitmodules` mendaftarkan submodule `docs` pada branch `main`.
- Snapshot induk mematok `docs` ke SHA `e1ada75fcdbd02c8d92e2634c10dc97d9203a199`.
- GitHub API mengembalikan `No commit found for SHA` untuk SHA tersebut.
- SHA terbaru `docs/main` yang dapat diambil saat audit adalah `382fdb9f1355fa7068a2e9496a689f40536db5fe`.
- Workflow CI terbaru pada branch `main` adalah run `49975745788`, nomor 165, dengan HEAD yang sama persis seperti snapshot audit.
- Job `eslint`, `jest`, dan `typescript` semuanya gagal pada langkah `Checkout dengan submodule`. Tahap setup Node, install dependency, lint, Jest, dan TypeScript dilewati.

Log terakhir menyatakan:

```text
fatal: remote error: upload-pack: not our ref e1ada75fcdbd02c8d92e2634c10dc97d9203a199
fatal: Fetched in submodule path 'docs', but it did not contain e1ada75fcdbd02c8d92e2634c10dc97d9203a199.
Direct fetching of that commit failed.
```

**Dampak**

Tidak ada pemeriksaan kode yang berhasil dijalankan pada CI terbaru. Status gagal ini bukan bukti bahwa ESLint, Jest, atau TypeScript gagal; ketiganya belum mulai berjalan. Workflow Android debug dan release juga memakai checkout rekursif, sehingga berpotensi terkena masalah SHA submodule yang sama.

**Solusi**

Perbarui gitlink submodule `docs` pada repository induk ke commit `main` yang benar-benar tersedia. Lakukan dari checkout repo aplikasi pada branch kerja, kemudian commit perubahan gitlink:

```bash
git submodule update --init --recursive shared_react_native
git -C docs fetch origin main
git -C docs checkout 382fdb9f1355fa7068a2e9496a689f40536db5fe
git add docs
git commit -m "chore: perbarui SHA submodule docs"
```

Setelah perubahan gitlink dikirim ke remote, pastikan `git submodule update --init --recursive` berhasil pada checkout bersih. Jangan mengubah workflow untuk melewati submodule; konfigurasi ESLint dan aturan proyek memang disimpan di submodule tersebut.

**Referensi run:** https://github.com/mbadrudin170-jpg/toko-apk/actions/runs/49975745788

---

## P2-01 — Unggah logo memiliki header dan MIME yang tidak konsisten

**Bukti:** `src/app/form-apk.tsx`, fungsi `ambilUrlLogo`.

Unggah APK dan foto koleksi menggunakan `ambilKonteksUnggahStorage`, yang memeriksa error sesi dan mengirim header `apikey`, `Authorization`, dan `Content-Type`. Unggah logo membuat header sendiri, tidak menyertakan `apikey`, tidak memeriksa `hasilSesi.error`, dan selalu mengirim MIME `image/png` meskipun ekstensi berkas mungkin JPG atau format gambar lain.

**Dampak:** unggah logo dapat ditolak oleh Storage atau objek disimpan dengan metadata MIME yang salah. Jalur logo saat ini juga berada di root bucket, tidak memiliki folder pemilik seperti jalur APK. Ini harus diselaraskan dengan kebijakan Storage pemilik pada P1-01.

**Solusi:** ganti bagian upload logo dengan pola yang memakai helper yang sudah tersedia dan folder pemilik. Tempelkan kode berikut di fungsi `ambilUrlLogo` setelah pemeriksaan bahwa `klienSupabase` tidak null:

```ts
const berkasFile = new File(logoTerpilih);
const ekstensi = (logoTerpilih.split('.').pop() ?? 'jpg').toLowerCase();
const tipeMime =
  ekstensi === 'png'
    ? 'image/png'
    : ekstensi === 'webp'
      ? 'image/webp'
      : 'image/jpeg';

const konteksStorage = await ambilKonteksUnggahStorage(tipeMime);
const jalurLogo =
  konteksStorage.idPengguna +
  '/' +
  idApkTujuan +
  '-' +
  Crypto.randomUUID() +
  '.' +
  ekstensi;
const urlUnggah =
  urlSupabase + '/storage/v1/object/logo-apk/' + jalurLogo;

const hasilUnggah = await berkasFile.upload(urlUnggah, {
  httpMethod: 'POST',
  uploadType: UploadType.BINARY_CONTENT,
  mimeType: tipeMime,
  headers: konteksStorage.headers,
});

if (hasilUnggah.status >= 400) {
  const pesanKesalahan =
    hasilUnggah.body || 'Unggahan logo gagal.';
  log.error({ idApkTujuan, jalurLogo, pesanKesalahan });
  throw new Error('Unggahan logo gagal.');
}

const hasilUrl = klienSupabase.storage
  .from('logo-apk')
  .getPublicUrl(jalurLogo);
const alamatPublik = hasilUrl.data.publicUrl;

if (!alamatPublik) {
  throw new Error('Gagal mendapatkan URL publik logo.');
}

return alamatPublik;
```

Pastikan pemilih gambar hanya menerima format yang dipetakan dengan benar. Bila HEIC atau format lain diizinkan, tambahkan pemetaan MIME eksplisit atau konversi gambar sebelum unggah. Terapkan kebijakan folder Storage yang sesuai dari P1-01 sebelum mengubah jalur objek.

---

## P2-02 — Mock dan ekspektasi tes sudah tidak sesuai dengan source

Temuan ini berasal dari perbandingan statis source dan mock; Jest belum berjalan karena CI berhenti pada checkout submodule.

**Bukti**

1. `src/app/form-apk.tsx` membaca `state.daftarKoleksiStore`, sedangkan mock pada `test/form-apk.test.tsx` masih menyediakan `daftarKoleksi`. Akibatnya daftar koleksi bernilai `undefined` dan pemanggilan `.filter` saat render dapat gagal.
2. `src/app/(tabs)/profil.tsx` menggunakan `useDialogKonfirmasiStore`, tetapi mock di `test/profil.test.tsx` tidak menyediakan hook tersebut.
3. `src/app/login.tsx` sekarang menampilkan login email/Supabase dan Google, sedangkan tes lama masih mencari tombol `Masuk sebagai Pengguna Satu` dan `Masuk sebagai Pengguna Dua`.
4. Mock `usePenggunaStore` pada tes login tidak menyediakan `getState`, `sudahDimuatPengguna`, dan `ambilSemuaPengguna` yang dipakai alur pembuatan profil saat ini.

**Solusi**

Samakan mock koleksi pada `test/form-apk.test.tsx` dengan kontrak store aktual:

```ts
jest.mock('../src/store/koleksi-store', () => ({
  useKoleksiStore: (
    pemilih: (keadaan: {
      daftarKoleksiStore: KoleksiDummy[];
      tambahKoleksi: (koleksi: KoleksiDummy) => Promise<void>;
      hapusKoleksi: (id: string) => Promise<void>;
      sudahDimuatKoleksi: boolean;
    }) => unknown
  ) =>
    pemilih({
      daftarKoleksiStore: mockDaftarKoleksiLet,
      tambahKoleksi: mockTambahKoleksi,
      hapusKoleksi: mockHapusKoleksi,
      sudahDimuatKoleksi: true,
    }),
}));
```

Tambahkan hook dialog pada mock komponen di `test/profil.test.tsx`:

```ts
useDialogKonfirmasiStore: (
  pemilih: (keadaan: {
    tampilkanKonfirmasi: (opsi: unknown) => void;
    tutupKonfirmasi: () => void;
  }) => unknown
) =>
  pemilih({
    tampilkanKonfirmasi: jest.fn(),
    tutupKonfirmasi: jest.fn(),
  }),
```

Pada `test/login.test.tsx`, hapus atau tulis ulang dua tes pemilihan pengguna lokal karena kontrol itu tidak lagi ada pada layar login saat ini. Uji tombol email dan Google yang memang dirender sekarang. Perbarui mock Zustand supaya mengekspos `getState()` dan `ambilSemuaPengguna` sesuai penggunaan aktual. Respons mock Supabase juga harus mempunyai bentuk `data.session` yang konsisten dengan kontrak SDK, bukan hanya `data.user`.

Jangan menurunkan pemeriksaan atau menonaktifkan tes agar CI hijau. Tes harus merepresentasikan alur UI dan API yang benar-benar digunakan.

---

## P2-03 — Tambah dan hapus ulasan hanya memperbarui state lokal

**Bukti**

- `src/store/ulasan-store.ts`: `tambahUlasan` menyisipkan data ke array Zustand dan `hapusUlasan` hanya memfilter array lokal.
- `src/repo/ulasan-repo.ts` sudah memiliki fungsi repository `tambahUlasan` dan `hapusUlasan` untuk Supabase.
- `README.md` juga secara eksplisit menyatakan aksi tambah/hapus store ulasan saat ini masih lokal.

**Dampak**

Perubahan ulasan hilang saat aplikasi dimuat ulang dan tidak tersimpan untuk perangkat lain. Saat ini UI utama menampilkan ringkasan ulasan; belum ditemukan alur UI penambahan ulasan yang lengkap. Karena itu temuan ini adalah kesenjangan persistensi API store, bukan klaim bahwa tombol ulasan tertentu gagal.

**Solusi saat fitur tulis ulasan diaktifkan**

Hubungkan store dengan repository dan ubah tipe operasi menjadi asinkron:

```ts
import {
  ambilSemuaUlasan as ambilSemuaUlasanDiRepo,
  hapusUlasan as hapusUlasanDiRepo,
  tambahUlasan as tambahUlasanDiRepo,
} from '../repo/ulasan-repo';

// Di interface UlasanState:
tambahUlasan: (ulasan: UlasanDummy) => Promise<void>;
hapusUlasan: (id: string) => Promise<void>;

// Di object useUlasanStore:
tambahUlasan: async (ulasan) => {
  const ulasanTersimpan = await tambahUlasanDiRepo(ulasan);
  set((state) => ({
    daftarUlasan: [...state.daftarUlasan, ulasanTersimpan],
  }));
},
hapusUlasan: async (id) => {
  await hapusUlasanDiRepo(id);
  set((state) => ({
    daftarUlasan: state.daftarUlasan.filter((item) => item.id !== id),
  }));
},
```

UI yang memanggil kedua operasi harus menunggu Promise dan menampilkan kegagalan tanpa menghapus/mengubah state sebelum server berhasil.

---

## P3-01 — Berkas repository Supabase kosong

**Bukti:** `src/lib/supabase-repo.ts` tercatat sebagai berkas kosong (0 byte). Repository yang aktif berada di `src/repo/`, dengan helper bersama pada `src/repo/baris-supabase.ts`.

**Dampak:** tidak ada dampak runtime jika tidak diimpor, tetapi berkas kosong menambah ambiguitas struktur dan dapat membuat pengembang mengira ada lapisan repository alternatif.

**Solusi:** hapus `src/lib/supabase-repo.ts` setelah memastikan tidak ada import dinamis atau referensi dokumentasi yang membutuhkannya. Pertahankan satu lokasi resmi untuk repository, yaitu `src/repo/`.

---

## Hal yang sudah baik

- TypeScript memakai `strict: true`.
- Pemisahan `app`, `components`, `store`, `repo`, dan `dummy` cukup jelas.
- `src/lib/supabase.ts` memakai Expo SecureStore untuk penyimpanan sesi Supabase.
- Repository memilih kolom tabel secara eksplisit dan memakai Zod untuk validasi respons.
- Skema SQL memiliki foreign key, unique constraint, check rating 1–5, indeks, dan trigger `updated_at`.
- Alur unduh APK di `src/app/detail-apk.tsx` sudah menempatkan pembuatan tugas unduh dalam `try/finally` dan menyediakan pembatalan.
- `.env.example` mendokumentasikan konfigurasi publik dan memperingatkan agar `service_role` tidak dimasukkan ke aplikasi.
- Workflow CI telah memisahkan job ESLint, Jest, dan TypeScript sehingga hasil masing-masing pemeriksaan dapat dilihat terpisah setelah checkout diperbaiki.

## Status verifikasi

| Pemeriksaan | Status | Keterangan |
|---|---|---|
| Pemeriksaan source dan konfigurasi statis | Sebagian selesai | Fokus pada alur Supabase, autentikasi, form APK, store/repository, SQL, tes, dan workflow |
| Audit seluruh isi submodule | Belum selesai | SHA submodule `docs` yang dipatok tidak tersedia; submodule `shared_react_native` privat |
| ESLint | Tidak berjalan | Job terbaru gagal saat checkout submodule |
| TypeScript | Tidak berjalan | Job terbaru gagal saat checkout submodule |
| Jest | Tidak berjalan | Job terbaru gagal saat checkout submodule |
| Build Android | Tidak dijalankan | Sesuai batasan audit; tidak ada workflow build yang dipicu |
| Tes manual di perangkat | Tidak dijalankan | Tidak ada verifikasi runtime pada perangkat |

**Kesimpulan:** jangan gunakan kebijakan Supabase saat ini untuk aplikasi publik. Selesaikan P1-01 dan P1-02 terlebih dahulu. Setelah pointer submodule diperbaiki, jalankan kembali pemeriksaan melalui GitHub Actions sesuai alur proyek, lalu audit ulang hasil lint, TypeScript, dan Jest yang benar-benar berjalan.