# Hasil Audit Kode — toko-apk

**AUDIT PARSIAL — PEMERIKSAAN ULANG.** Audit mengacu pada branch `main`, commit `fe20b1003f1a7137af6b9e925cbc9c5734e2b0bd`, tanggal 17 Desember 2026. Snapshot terbaru dan CI terbaru telah diperiksa ulang. Hanya `hasil_audit.md` yang diperbarui; source code, konfigurasi, SQL, dependency, dan workflow tidak diubah.

## Pemeriksaan ulang snapshot terbaru — 17 Desember 2026

- Commit yang diaudit: fe20b1003f1a7137af6b9e925cbc9c5734e2b0bd.
- Perubahan sejak laporan sebelumnya: src/app/(tabs)/cari.tsx menghapus setSaranVisible(false) saat mengosongkan kata cari; hasil saran tetap tersembunyi karena daftar saran menjadi kosong ketika kata kunci kosong. src/app/detail-apk.tsx mengubah pemeriksaan gambar menjadi optional chaining (gambar?.startsWith('file://')) dan menetapkan daftar ulasan dengan horizontal={false}. Perubahan ini sudah tercermin dalam snapshot terbaru.
- Perbaikan daftar ulasan dan gambar tersebut tidak menutup temuan keamanan, release signing, ESLint, Jest, koleksi batch, atau penyimpanan ulasan.
- Temuan P2-04 pada laporan lama harus dibaca dengan lokasi terbaru: helper autentikasi unggah tersedia di src/app/form-apk.tsx:122-156, tetapi ambilUrlLogo pada baris 512-576 masih mengambil sesi sendiri, mengisi ID pengguna kosong, tidak menyertakan apikey, dan selalu memakai MIME PNG. simpanKoleksiFoto pada baris 437-475 sudah memakai helper, tetapi path belum memuat ID pengguna. Blok solusi lama yang memperkenalkan fungsi bernama ambilUrlKoleksiFoto bukan pengganti langsung; terapkan prinsip path pemilik pada fungsi aktual simpanKoleksiFoto dan uji bersama migrasi policy Storage. Kode pengganti lengkap untuk fungsi aktual belum dicantumkan pada laporan ini karena format/MIME yang didukung perlu diselaraskan dengan metadata aset picker terlebih dahulu.
- Pengujian statis lokal, Jest lokal, Prettier, build Android, tes perangkat, dan migrasi SQL tidak dijalankan. Tidak ada workflow yang dipicu oleh audit.

## Metadata dan cakupan

| Item | Hasil |
|---|---|
| Repository | https://github.com/mbadrudin170-jpg/toko-apk |
| Branch dan commit | main / fe20b1003f1a7137af6b9e925cbc9c5734e2b0bd |
| Stack | Expo SDK 58, React Native 0.88, React 19.3, TypeScript 6, Supabase JS 2, Zustand 5 |
| Inventaris | Pohon Git tidak terpotong; 109 blob terlacak, 67 berkas kode/konfigurasi/SQL/workflow/tes |
| docs submodule | `debb8b46d7c04875fc44875bb315e451ea385869` |
| shared_react_native submodule | `7fcc62d7f28a104248f9b71814660c8489f3c68d`; isi tidak dapat diakses karena repository privat |
| referensi_github | Tidak ditemukan |

Submodule `docs` terpasang pada SHA `debb8b46d7c04875fc44875bb315e451ea385869`; root `AGENTS.md` dan `MEMORI.md` mengarah ke submodule tersebut. Isi `shared_react_native` tidak dapat diaudit karena repository privat tidak tersedia melalui koneksi ini. Folder `referensi_github/` tidak ditemukan. Audit tetap parsial karena tidak seluruh implementasi, dependensi privat, dan jalur runtime dapat diperiksa.

## Ringkasan temuan

| ID | Prioritas | Temuan |
|---|---|---|
| P1-01 | Kritis | RLS tabel dan Storage tidak membatasi kepemilikan data |
| P1-02 | Tinggi | Release dapat diterbitkan dengan penandatanganan debug |
| P2-01 | Tinggi | Symlink ESLint memakai path absolut dan gagal di runner |
| P2-02 | Tinggi | CI terbaru: 6 suite Jest gagal; 29 dari 80 tes gagal akibat mock/tes yang tidak sesuai dan hook dipanggil di luar renderer |
| P2-03 | Sedang | Operasi koleksi massal dapat tersimpan sebagian |
| P2-04 | Sedang | Unggah logo mengabaikan helper autentikasi dan selalu memakai MIME PNG |
| P3-01 | Rendah | Tambah/hapus ulasan pada store hanya mengubah state lokal |
| P3-02 | Rendah | src/lib/supabase-repo.ts kosong dan tidak ditemukan pemakainya |
| P3-03 | Rendah | README tidak menjelaskan seluruh job CI |

---

## P1-01 — RLS tidak membatasi kepemilikan data dan objek Storage

**Bukti**

- [supabase/schema.sql:107-184](https://github.com/mbadrudin170-jpg/toko-apk/blob/fe20b1003f1a7137af6b9e925cbc9c5734e2b0bd/supabase/schema.sql#L107-L184): policy tulis Storage hanya memeriksa auth.uid() IS NOT NULL.
- [supabase/schema.sql:197-278](https://github.com/mbadrudin170-jpg/toko-apk/blob/fe20b1003f1a7137af6b9e925cbc9c5734e2b0bd/supabase/schema.sql#L197-L278): policy tulis tabel hanya memeriksa pengguna sudah login.
- [supabase/pengguna.sql:40-60](https://github.com/mbadrudin170-jpg/toko-apk/blob/fe20b1003f1a7137af6b9e925cbc9c5734e2b0bd/supabase/pengguna.sql#L40-L60): skrip terpisah dapat memasang kembali policy profil yang longgar.
- [src/app/form-apk.tsx:96-101](https://github.com/mbadrudin170-jpg/toko-apk/blob/fe20b1003f1a7137af6b9e925cbc9c5734e2b0bd/src/app/form-apk.tsx#L96-L101) dan [src/app/form-apk.tsx:799-810](https://github.com/mbadrudin170-jpg/toko-apk/blob/fe20b1003f1a7137af6b9e925cbc9c5734e2b0bd/src/app/form-apk.tsx#L799-L810): ID route belum dicocokkan dengan sesi.
- [src/repo/baris-supabase.ts:21-36](https://github.com/mbadrudin170-jpg/toko-apk/blob/fe20b1003f1a7137af6b9e925cbc9c5734e2b0bd/src/repo/baris-supabase.ts#L21-L36) dan [src/repo/pengguna-repo.ts:75-124](https://github.com/mbadrudin170-jpg/toko-apk/blob/fe20b1003f1a7137af6b9e925cbc9c5734e2b0bd/src/repo/pengguna-repo.ts#L75-L124): field boleh_tambah_apk dapat dikirim saat insert/update. [src/app/login.tsx:64-95](https://github.com/mbadrudin170-jpg/toko-apk/blob/fe20b1003f1a7137af6b9e925cbc9c5734e2b0bd/src/app/login.tsx#L64-L95) memberikan true kepada akun baru.

**Bukti tambahan pada snapshot terbaru**

- [src/app/login.tsx:64-95](https://github.com/mbadrudin170-jpg/toko-apk/blob/fe20b1003f1a7137af6b9e925cbc9c5734e2b0bd/src/app/login.tsx#L64-L95) membuat profil baru dengan `bolehTambahApk: true` untuk semua akun baru.
- [supabase/pengguna.sql:40-60](https://github.com/mbadrudin170-jpg/toko-apk/blob/fe20b1003f1a7137af6b9e925cbc9c5734e2b0bd/supabase/pengguna.sql#L40-L60) memasang kembali kebijakan profil yang sama longgarnya bila skrip bantuan ini dijalankan.

**Dampak**

Akun terautentikasi berpotensi mengubah atau menghapus data serta objek Storage milik akun lain. Status login bukan bukti kepemilikan. Selain itu, semua akun baru diberi flag unggah di sisi aplikasi, sementara policy database tidak membatasi hak tersebut. Field `boleh_tambah_apk` merupakan hak istimewa; akun baru seharusnya mendapat nilai `false` dan hanya proses admin tepercaya yang dapat mengubahnya.

**Solusi tambahan — akun baru tidak boleh diberi izin unggah**

Pada [src/app/login.tsx:86-96](https://github.com/mbadrudin170-jpg/toko-apk/blob/fe20b1003f1a7137af6b9e925cbc9c5734e2b0bd/src/app/login.tsx#L86-L96), pastikan nilai awalnya `false`; jangan memberi hak unggah otomatis saat profil dibuat:

~~~ts
await tambahPengguna({
  id: idProfil,
  nama: namaProfil,
  gambar: punyaGambarProfil ? gambarRapi : undefined,
  bolehTambahApk: false,
});
~~~

Kebijakan SQL tetap wajib membatasi kolom tersebut agar klien tidak dapat menaikkan haknya sendiri.

**Solusi SQL**

Migrasi ini perlu diuji pada proyek Supabase nonproduksi. Format path objek baru: APK user-id/apk-id.apk; logo user-id/apk-id-random.ext; foto user-id/apk-id/random.ext. Objek lama harus dipindahkan/dibersihkan sebelum policy folder baru diterapkan.

~~~sql
BEGIN;
REVOKE INSERT, UPDATE, DELETE ON TABLE public.pengguna, public.apk, public.koleksi, public.ulasan
FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.pengguna, public.apk, public.koleksi, public.ulasan TO anon, authenticated;
GRANT INSERT (id, nama, gambar) ON public.pengguna TO authenticated;
GRANT UPDATE (nama, gambar) ON public.pengguna TO authenticated;
GRANT INSERT (id, id_penambah, application_id, nama, subnama, logo, url_apk, ukuran, tipe_ukuran) ON public.apk TO authenticated;
GRANT UPDATE (application_id, nama, subnama, logo, url_apk, ukuran, tipe_ukuran) ON public.apk TO authenticated;
GRANT DELETE ON public.apk TO authenticated;
GRANT INSERT (id, id_apk, gambar, nomor) ON public.koleksi TO authenticated;
GRANT UPDATE (id_apk, gambar, nomor) ON public.koleksi TO authenticated;
GRANT DELETE ON public.koleksi TO authenticated;
GRANT INSERT (id, id_pengguna, id_apk, ulasan, bintang) ON public.ulasan TO authenticated;
GRANT UPDATE (id_apk, ulasan, bintang) ON public.ulasan TO authenticated;
GRANT DELETE ON public.ulasan TO authenticated;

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

CREATE POLICY pengguna_insert_milik_sendiri ON public.pengguna
  FOR INSERT TO authenticated WITH CHECK (id = auth.uid());
CREATE POLICY pengguna_update_milik_sendiri ON public.pengguna
  FOR UPDATE TO authenticated USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

CREATE POLICY apk_insert_pengembang_sendiri ON public.apk
  FOR INSERT TO authenticated WITH CHECK (
    id_penambah = auth.uid()
    AND EXISTS (SELECT 1 FROM public.pengguna p
      WHERE p.id = auth.uid() AND p.boleh_tambah_apk = true)
  );
CREATE POLICY apk_update_pengembang_sendiri ON public.apk
  FOR UPDATE TO authenticated USING (id_penambah = auth.uid())
  WITH CHECK (id_penambah = auth.uid());
CREATE POLICY apk_delete_pengembang_sendiri ON public.apk
  FOR DELETE TO authenticated USING (id_penambah = auth.uid());
~~~

~~~sql
CREATE POLICY koleksi_insert_pemilik_apk ON public.koleksi
  FOR INSERT TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM public.apk a
      WHERE a.id = koleksi.id_apk AND a.id_penambah = auth.uid())
  );
CREATE POLICY koleksi_update_pemilik_apk ON public.koleksi
  FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.apk a
    WHERE a.id = koleksi.id_apk AND a.id_penambah = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.apk a
    WHERE a.id = koleksi.id_apk AND a.id_penambah = auth.uid()));
CREATE POLICY koleksi_delete_pemilik_apk ON public.koleksi
  FOR DELETE TO authenticated USING (
    EXISTS (SELECT 1 FROM public.apk a
      WHERE a.id = koleksi.id_apk AND a.id_penambah = auth.uid())
  );

CREATE POLICY ulasan_insert_penulis_sendiri ON public.ulasan
  FOR INSERT TO authenticated WITH CHECK (id_pengguna = auth.uid());
CREATE POLICY ulasan_update_penulis_sendiri ON public.ulasan
  FOR UPDATE TO authenticated USING (id_pengguna = auth.uid())
  WITH CHECK (id_pengguna = auth.uid());
CREATE POLICY ulasan_delete_penulis_sendiri ON public.ulasan
  FOR DELETE TO authenticated USING (id_pengguna = auth.uid());

DROP POLICY IF EXISTS "berkas apk hanya diunggah pengguna masuk" ON storage.objects;
DROP POLICY IF EXISTS "berkas apk hanya diubah pengguna masuk" ON storage.objects;
DROP POLICY IF EXISTS "berkas apk hanya dihapus pengguna masuk" ON storage.objects;
DROP POLICY IF EXISTS "logo apk hanya diunggah pengguna masuk" ON storage.objects;
DROP POLICY IF EXISTS "logo apk hanya diubah pengguna masuk" ON storage.objects;
DROP POLICY IF EXISTS "logo apk hanya dihapus pengguna masuk" ON storage.objects;
DROP POLICY IF EXISTS "foto koleksi hanya diunggah pengguna masuk" ON storage.objects;
DROP POLICY IF EXISTS "foto koleksi hanya diubah pengguna masuk" ON storage.objects;
DROP POLICY IF EXISTS "foto koleksi hanya dihapus pengguna masuk" ON storage.objects;

CREATE POLICY apk_storage_insert_milik_sendiri ON storage.objects
  FOR INSERT TO authenticated WITH CHECK (
    bucket_id = 'apk-berkas' AND (storage.foldername(name))[1] = auth.uid()::text
    AND EXISTS (SELECT 1 FROM public.pengguna p
      WHERE p.id = auth.uid() AND p.boleh_tambah_apk = true)
  );
CREATE POLICY apk_storage_update_milik_sendiri ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'apk-berkas' AND (storage.foldername(name))[1] = auth.uid()::text)
  WITH CHECK (bucket_id = 'apk-berkas' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY apk_storage_delete_milik_sendiri ON storage.objects
  FOR DELETE TO authenticated USING (
    bucket_id = 'apk-berkas' AND (storage.foldername(name))[1] = auth.uid()::text
  );
~~~

~~~sql
CREATE POLICY logo_storage_insert_milik_sendiri ON storage.objects
  FOR INSERT TO authenticated WITH CHECK (
    bucket_id = 'logo-apk' AND (storage.foldername(name))[1] = auth.uid()::text
    AND EXISTS (SELECT 1 FROM public.pengguna p
      WHERE p.id = auth.uid() AND p.boleh_tambah_apk = true)
  );
CREATE POLICY logo_storage_update_milik_sendiri ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'logo-apk' AND (storage.foldername(name))[1] = auth.uid()::text)
  WITH CHECK (bucket_id = 'logo-apk' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY logo_storage_delete_milik_sendiri ON storage.objects
  FOR DELETE TO authenticated USING (
    bucket_id = 'logo-apk' AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY koleksi_storage_insert_pemilik_apk ON storage.objects
  FOR INSERT TO authenticated WITH CHECK (
    bucket_id = 'koleksi-foto' AND (storage.foldername(name))[1] = auth.uid()::text
    AND EXISTS (SELECT 1 FROM public.apk a
      WHERE a.id::text = (storage.foldername(name))[2] AND a.id_penambah = auth.uid())
  );
CREATE POLICY koleksi_storage_update_pemilik_apk ON storage.objects
  FOR UPDATE TO authenticated USING (
    bucket_id = 'koleksi-foto' AND (storage.foldername(name))[1] = auth.uid()::text
    AND EXISTS (SELECT 1 FROM public.apk a
      WHERE a.id::text = (storage.foldername(name))[2] AND a.id_penambah = auth.uid())
  )
  WITH CHECK (
    bucket_id = 'koleksi-foto' AND (storage.foldername(name))[1] = auth.uid()::text
    AND EXISTS (SELECT 1 FROM public.apk a
      WHERE a.id::text = (storage.foldername(name))[2] AND a.id_penambah = auth.uid())
  );
CREATE POLICY koleksi_storage_delete_pemilik_apk ON storage.objects
  FOR DELETE TO authenticated USING (
    bucket_id = 'koleksi-foto' AND (storage.foldername(name))[1] = auth.uid()::text
    AND EXISTS (SELECT 1 FROM public.apk a
      WHERE a.id::text = (storage.foldername(name))[2] AND a.id_penambah = auth.uid())
  );
COMMIT;
~~~

Policy SELECT publik tetap dipertahankan. Migrasi belum diuji; tinjau kemungkinan kebutuhan helper SECURITY DEFINER terkontrol untuk subquery RLS. Uji dua akun sebelum produksi. Objek lama harus dipindahkan atau dihapus secara administratif sesuai format path baru.

**Solusi kode lengkap — selaraskan path unggah APK dengan policy Storage**

Setelah policy Storage memakai folder pemilik, ganti fungsi ambilUrlApk pada [src/app/form-apk.tsx:475-511](https://github.com/mbadrudin170-jpg/toko-apk/blob/fe20b1003f1a7137af6b9e925cbc9c5734e2b0bd/src/app/form-apk.tsx#L475-L511). Path berkas APK harus dimulai dengan ID pengguna yang diperoleh dari sesi, bukan hanya ID APK:

~~~tsx
  const ambilUrlApk = useCallback(
    async (idApkTujuan: string, urlApkLama?: string): Promise<string> => {
      const alamatTautan = urlApkBaru;
      const punyaBerkas = berkasApkTerpilih.length > 0;
      const punyaTautan = alamatTautan.length > 0;

      if (modeSumber === 'link') {
        if (!punyaTautan) {
          throw new Error(PESAN_TAUTAN_BELUM_DIISI);
        }
        return alamatTautan;
      }

      if (!punyaBerkas) {
        if (urlApkLama !== undefined) {
          return urlApkLama;
        }
        throw new Error(PESAN_BERKAS_BELUM_DIPILIH);
      }

      if (klienSupabase === null) {
        throw new Error(PESAN_SUPABASE_TIDAK_DIKONFIGURASI);
      }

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
    },
    [modeSumber, urlApkBaru, berkasApkTerpilih]
  );
~~~

Ganti tipe TabelPengguna pada [src/repo/baris-supabase.ts:21-36](https://github.com/mbadrudin170-jpg/toko-apk/blob/fe20b1003f1a7137af6b9e925cbc9c5734e2b0bd/src/repo/baris-supabase.ts#L21-L36):

~~~ts
export type TabelPengguna = {
  Row: BarisPengguna;
  Insert: { id?: string; nama: string; gambar?: string | null };
  Update: { nama?: string; gambar?: string | null };
  Relationships: [];
};
~~~

Ganti fungsi repository pada [src/repo/pengguna-repo.ts:75-124](https://github.com/mbadrudin170-jpg/toko-apk/blob/fe20b1003f1a7137af6b9e925cbc9c5734e2b0bd/src/repo/pengguna-repo.ts#L75-L124):

~~~ts
export async function tambahPengguna(pengguna: PenggunaDummy): Promise<void> {
  const klien = ambilKlienDatabase('tambahPengguna');
  const id = pengguna.id;
  const idPengguna = idUuidUntukInsert(id);
  const nama = pengguna.nama;
  const gambarMentah = pengguna.gambar;
  const gambar = gambarMentah ?? null;
  log.info({ id, nama });
  const barisMasuk: TabelPengguna['Insert'] = { id: idPengguna, nama, gambar };
  const hasil = await klien.from('pengguna').insert(barisMasuk).select().single();
  tanganiGalatSupabase(hasil.error, 'tambahPengguna', 'pengguna');
  log.debug({ operasi: 'tambahPengguna', id: idPengguna, nama });
}

export async function ubahPengguna(
  id: string,
  perubahan: Partial<PenggunaDummy>
): Promise<void> {
  const klien = ambilKlienDatabase('ubahPengguna');
  const namaBaru = perubahan.nama;
  const punyaPerubahan = Object.keys(perubahan).length > 0;
  log.info({ id, namaBaru, punyaPerubahan });
  const barisUbah: TabelPengguna['Update'] = {};
  if (perubahan.nama !== undefined) barisUbah.nama = perubahan.nama;
  if (perubahan.gambar !== undefined) barisUbah.gambar = perubahan.gambar;
  const hasil = await klien.from('pengguna').update(barisUbah).eq('id', id).select().single();
  tanganiGalatSupabase(hasil.error, 'ubahPengguna', 'pengguna');
  log.debug({ operasi: 'ubahPengguna', id, punyaPerubahan });
}
~~~

Pada [src/app/login.tsx:89-95](https://github.com/mbadrudin170-jpg/toko-apk/blob/fe20b1003f1a7137af6b9e925cbc9c5734e2b0bd/src/app/login.tsx#L89-L95), ubah izin akun baru menjadi false. Pada [src/app/form-apk.tsx:799-810](https://github.com/mbadrudin170-jpg/toko-apk/blob/fe20b1003f1a7137af6b9e925cbc9c5734e2b0bd/src/app/form-apk.tsx#L799-L810), samakan ID parameter dengan sesi:

~~~ts
const tanpaIdPenggunaTambah =
  !modeUbahApk && (id === undefined || id !== idPenggunaMasuk);
~~~

Skrip [supabase/pengguna.sql:40-60](https://github.com/mbadrudin170-jpg/toko-apk/blob/fe20b1003f1a7137af6b9e925cbc9c5734e2b0bd/supabase/pengguna.sql#L40-L60) juga harus mengganti policy tulis profil lama dengan REVOKE/GRANT kolom dan policy insert/update milik sendiri. Tidak boleh memasang kembali policy hanya-login. Dokumentasi: https://supabase.com/docs/guides/database/postgres/row-level-security dan https://supabase.com/docs/guides/storage/security/access-control.

---

## P1-02 — Workflow release dapat memakai tanda tangan debug

Bukti: [.github/workflows/release.yml:56-104](https://github.com/mbadrudin170-jpg/toko-apk/blob/fe20b1003f1a7137af6b9e925cbc9c5734e2b0bd/.github/workflows/release.yml#L56-L104) melewati setup keystore jika secret kosong; [.github/workflows/release.yml:108-160](https://github.com/mbadrudin170-jpg/toko-apk/blob/fe20b1003f1a7137af6b9e925cbc9c5734e2b0bd/.github/workflows/release.yml#L108-L160) tetap membangun dan mengunggah APK. [plugins/withSigningKeystore.js:6-40](https://github.com/mbadrudin170-jpg/toko-apk/blob/fe20b1003f1a7137af6b9e925cbc9c5734e2b0bd/plugins/withSigningKeystore.js#L6-L40) tidak memasang konfigurasi signing jika variabel belum lengkap.

Dampak: APK release dapat terbit dengan sertifikat debug; pembaruan berikutnya dengan sertifikat produksi dapat ditolak Android.

Tambahkan validasi sebelum setup keystore agar ketiga secret wajib tersedia. Ganti langkah setup keystore yang sekarang mengizinkan fallback debug dengan validasi berikut:

~~~yaml
      - name: Validasi secret penandatanganan release
        env:
          ANDROID_KEYSTORE_BASE64: ${{ secrets.ANDROID_KEYSTORE_BASE64 }}
          ANDROID_KEYSTORE_PASSWORD: ${{ secrets.ANDROID_KEYSTORE_PASSWORD }}
          ANDROID_KEY_PASSWORD: ${{ secrets.ANDROID_KEY_PASSWORD }}
        shell: bash
        run: |
          set -euo pipefail
          if [[ -z "$ANDROID_KEYSTORE_BASE64" ||
                -z "$ANDROID_KEYSTORE_PASSWORD" ||
                -z "$ANDROID_KEY_PASSWORD" ]]; then
            echo "::error::Secret keystore wajib diatur sebelum release."
            exit 1
          fi
~~~

Ganti tiga placeholder env dengan GitHub Secrets proyek. Rilis harus gagal sebelum build/upload jika salah satu kosong. Workflow release tidak dijalankan selama audit.

---

## P2-01 — Symlink ESLint memakai path absolut

[eslint.config.js](https://github.com/mbadrudin170-jpg/toko-apk/blob/fe20b1003f1a7137af6b9e925cbc9c5734e2b0bd/eslint.config.js) menunjuk ke path mesin /home/thefarmercompanyba/toko-apk/docs/react_expo/eslint.config.js. Konfigurasi berada pada [docs/react_expo/eslint.config.js](https://github.com/mbadrudin170-jpg/docs/blob/debb8b46d7c04875fc44875bb315e451ea385869/react_expo/eslint.config.js). Job [ci.yml:25-52](https://github.com/mbadrudin170-jpg/toko-apk/blob/fe20b1003f1a7137af6b9e925cbc9c5734e2b0bd/.github/workflows/ci.yml#L25-L52) gagal ENOENT.

Ganti target symlink menjadi relatif:

~~~bash
ln -sfn docs/react_expo/eslint.config.js eslint.config.js
~~~

Pertahankan mode symlink Git 120000. Belum diterapkan.

---

---

## P2-02 — Jest gagal karena mock dan ekspektasi lama

CI terbaru adalah [run #178 / 50028460963](https://github.com/mbadrudin170-jpg/toko-apk/actions/runs/50028460963), dengan SHA yang sama seperti commit audit. Hasil aktual: 6 suite gagal, 7 lulus; 29 tes gagal dan 51 lulus dari 80 tes. Job TypeScript lulus. Job ESLint gagal karena symlink konfigurasi tidak ditemukan. Log Jest menunjukkan `Fonts.mono` tidak tersedia pada `test/detail-apk.test.tsx`; `Invalid hook call` pada `test/detail-apk-pengembang.test.tsx`, `test/detail-profil.test.tsx`, dan `test/form-apk.test.tsx`; mock `useDialogKonfirmasiStore` tidak tersedia pada `test/profil.test.tsx`; serta ekspektasi tombol pengguna lokal yang sudah tidak cocok dengan layar login Supabase/Google pada `test/login.test.tsx`. Tes `cari` yang sebelumnya gagal sudah tidak termasuk suite gagal terbaru. Solusi renderer untuk tes hook belum dapat dipastikan tanpa memeriksa ketersediaan renderer yang kompatibel dengan React 19.3 dan submodule privat.

1. [src/app/detail-apk.tsx:361-396](https://github.com/mbadrudin170-jpg/toko-apk/blob/fe20b1003f1a7137af6b9e925cbc9c5734e2b0bd/src/app/detail-apk.tsx#L361-L396) membaca daftarKoleksiStore, sedangkan [test/detail-apk.test.tsx:190-194](https://github.com/mbadrudin170-jpg/toko-apk/blob/fe20b1003f1a7137af6b9e925cbc9c5734e2b0bd/test/detail-apk.test.tsx#L190-L194) menyediakan daftarKoleksi.
2. [src/app/form-apk.tsx:48-64](https://github.com/mbadrudin170-jpg/toko-apk/blob/fe20b1003f1a7137af6b9e925cbc9c5734e2b0bd/src/app/form-apk.tsx#L48-L64) memakai daftarKoleksiStore dan method batch, sedangkan [test/form-apk.test.tsx:149-164](https://github.com/mbadrudin170-jpg/toko-apk/blob/fe20b1003f1a7137af6b9e925cbc9c5734e2b0bd/test/form-apk.test.tsx#L149-L164) masih mock API lama.
3. [src/app/detail-apk-pengembang.tsx:29-31](https://github.com/mbadrudin170-jpg/toko-apk/blob/fe20b1003f1a7137af6b9e925cbc9c5734e2b0bd/src/app/detail-apk-pengembang.tsx#L29-L31) memanggil store tanpa selector, sedangkan [test/detail-apk-pengembang.test.tsx:76-86](https://github.com/mbadrudin170-jpg/toko-apk/blob/fe20b1003f1a7137af6b9e925cbc9c5734e2b0bd/test/detail-apk-pengembang.test.tsx#L76-L86) menganggap selector selalu tersedia.
4. [src/app/(tabs)/profil.tsx:43-47](https://github.com/mbadrudin170-jpg/toko-apk/blob/fe20b1003f1a7137af6b9e925cbc9c5734e2b0bd/src/app/(tabs)/profil.tsx#L43-L47) memakai useDialogKonfirmasiStore, tetapi [test/profil.test.tsx:44-49](https://github.com/mbadrudin170-jpg/toko-apk/blob/fe20b1003f1a7137af6b9e925cbc9c5734e2b0bd/test/profil.test.tsx#L44-L49) tidak mock hook tersebut.
5. [src/app/detail-profil.tsx:98-103](https://github.com/mbadrudin170-jpg/toko-apk/blob/fe20b1003f1a7137af6b9e925cbc9c5734e2b0bd/src/app/detail-profil.tsx#L98-L103) memakai useCallback, tetapi [test/detail-profil.test.tsx:206-239](https://github.com/mbadrudin170-jpg/toko-apk/blob/fe20b1003f1a7137af6b9e925cbc9c5734e2b0bd/test/detail-profil.test.tsx#L206-L239) memanggil komponen langsung tanpa renderer React.
6. [src/app/login.tsx:238-320](https://github.com/mbadrudin170-jpg/toko-apk/blob/fe20b1003f1a7137af6b9e925cbc9c5734e2b0bd/src/app/login.tsx#L238-L320) menampilkan login email/Supabase dan Google, tetapi [test/login.test.tsx:276-296](https://github.com/mbadrudin170-jpg/toko-apk/blob/fe20b1003f1a7137af6b9e925cbc9c5734e2b0bd/test/login.test.tsx#L276-L296) masih mencari tombol profil lokal. Mock [test/login.test.tsx:167-178](https://github.com/mbadrudin170-jpg/toko-apk/blob/fe20b1003f1a7137af6b9e925cbc9c5734e2b0bd/test/login.test.tsx#L167-L178) tidak menyediakan getState dan method pemuatan pengguna.

Sebagian besar ini adalah mismatch mock/tes, bukan bukti store produksi mengembalikan undefined.

**Solusi mock detail APK**

~~~ts
jest.mock('../src/store/koleksi-store', () => ({
  useKoleksiStore: (
    pemilih: (keadaan: { daftarKoleksiStore: KoleksiDummy[] }) => unknown
  ) => pemilih({ daftarKoleksiStore: mockSemuaKoleksiLet }),
}));
~~~

**Solusi mock form APK**

~~~ts
const mockTambahBanyakKoleksi = jest.fn(
  async (daftar: KoleksiDummy[]): Promise<void> => { void daftar; }
);
const mockHapusBanyakKoleksi = jest.fn(
  async (daftar: KoleksiDummy[]): Promise<void> => { void daftar; }
);

jest.mock('../src/store/koleksi-store', () => ({
  useKoleksiStore: (
    pemilih: (keadaan: {
      daftarKoleksiStore: KoleksiDummy[];
      tambahBanyakKoleksi: (daftar: KoleksiDummy[]) => Promise<void>;
      hapusBanyakKoleksi: (daftar: KoleksiDummy[]) => Promise<void>;
      sudahDimuatKoleksi: boolean;
    }) => unknown
  ) => pemilih({
    daftarKoleksiStore: mockDaftarKoleksiLet,
    tambahBanyakKoleksi: mockTambahBanyakKoleksi,
    hapusBanyakKoleksi: mockHapusBanyakKoleksi,
    sudahDimuatKoleksi: true,
  }),
}));
~~~

**Solusi mock detail pengembang**

~~~ts
jest.mock('../src/store/koleksi-store', () => ({
  useKoleksiStore: (
    pemilih?: (keadaan: {
      ambilDaftarKoleksiBerdasarkanIdApk: (idApk: string) => KoleksiDummy[];
    }) => unknown
  ) => {
    const keadaan = {
      ambilDaftarKoleksiBerdasarkanIdApk: (idApk: string) =>
        mockDaftarKoleksiLet.filter((item) => item.idApk === idApk),
    };
    return pemilih === undefined ? keadaan : pemilih(keadaan);
  },
}));
~~~

**Solusi mock profil**

Tambahkan pada mock modul komponen:

~~~ts
useDialogKonfirmasiStore: (
  pemilih: (keadaan: {
    tampilkanKonfirmasi: (opsi: unknown) => void;
    tutupKonfirmasi: () => void;
  }) => unknown
) => pemilih({
  tampilkanKonfirmasi: jest.fn(),
  tutupKonfirmasi: jest.fn(),
}),
~~~

**Solusi tes detail profil**

Tes yang memanggil komponen langsung harus memakai renderer React yang kompatibel dengan versi proyek. Jangan menjalankan hook di luar konteks React.

**Solusi mock login**

~~~ts
const mockAmbilSemuaPengguna = jest.fn(
  async (): Promise<void> => undefined
);

jest.mock('../src/store/pengguna-store', () => {
  const usePenggunaStore = Object.assign(
    (
      pemilih: (keadaan: {
        daftarPengguna: PenggunaDummy[];
        tambahPengguna: (pengguna: PenggunaDummy) => Promise<void>;
      }) => unknown
    ) => pemilih({
      daftarPengguna: mockDaftarPengguna,
      tambahPengguna: mockTambahPengguna,
    }),
    {
      getState: () => ({
        daftarPengguna: mockDaftarPengguna,
        sudahDimuatPengguna: true,
        ambilSemuaPengguna: mockAmbilSemuaPengguna,
      }),
    }
  );
  return { usePenggunaStore };
});
~~~

Ganti ekspektasi tombol profil lokal dengan tes untuk form Supabase dan Google. Tambahkan role/label aksesibilitas pada tombol yang diuji. Setelah P1-01 diterapkan, ekspektasi izin unggah akun baru harus false.

Verifikasi yang direkomendasikan: npm test -- --ci. Tidak dijalankan ulang selama audit.

---

## P2-03 — Operasi koleksi massal dapat tersimpan sebagian

[src/store/koleksi-store.ts:81-103](https://github.com/mbadrudin170-jpg/toko-apk/blob/fe20b1003f1a7137af6b9e925cbc9c5734e2b0bd/src/store/koleksi-store.ts#L81-L103) menjalankan insert per item dengan Promise.all. [src/store/koleksi-store.ts:121-145](https://github.com/mbadrudin170-jpg/toko-apk/blob/fe20b1003f1a7137af6b9e925cbc9c5734e2b0bd/src/store/koleksi-store.ts#L121-L145) juga menjalankan delete terpisah. Jika satu request gagal, operasi lain mungkin telah berhasil di server dan state lokal tidak diperbarui.

**Solusi repository batch**

~~~ts
export async function tambahBanyakKoleksi(
  daftar: KoleksiDummy[]
): Promise<KoleksiDummy[]> {
  if (daftar.length === 0) return [];
  const klien = ambilKlienDatabase('tambahBanyakKoleksi');
  const barisMasuk = daftar.map(bangunBarisKoleksiLengkap);
  const hasil = await klien.from('koleksi')
    .insert(barisMasuk).select(KOLOM_KOLEKSI);
  tanganiGalatSupabase(hasil.error, 'tambahBanyakKoleksi', 'koleksi');
  const dataMentah: unknown = hasil.data;
  const daftarBaris = saringBarisTervalidasi<BarisKoleksi>(
    dataMentah, validasiBarisKoleksi, 'koleksi'
  );
  return daftarBaris.map(petakanBarisKoleksi);
}

export async function hapusBanyakKoleksi(
  daftar: KoleksiDummy[]
): Promise<void> {
  const idKoleksi = [...new Set(daftar.map((item) => item.id))];
  if (idKoleksi.length === 0) return;
  const klien = ambilKlienDatabase('hapusBanyakKoleksi');
  const hasil = await klien.from('koleksi').delete().in('id', idKoleksi);
  tanganiGalatSupabase(hasil.error, 'hapusBanyakKoleksi', 'koleksi');
}
~~~

Tambahkan alias import pada src/store/koleksi-store.ts:

~~~ts
import {
  ambilSemuaKoleksi as ambilSemuaKoleksiDiRepo,
  hapusBanyakKoleksi as hapusBanyakKoleksiDiRepo,
  hapusKoleksi as hapusKoleksiDiRepo,
  tambahBanyakKoleksi as tambahBanyakKoleksiDiRepo,
  tambahKoleksi as tambahKoleksiDiRepo,
} from '../repo/koleksi-repo';
~~~

Ganti method batch store:

~~~ts
tambahBanyakKoleksi: async (daftar: KoleksiDummy[]) => {
  const jumlahInput = daftar.length;
  log.debug({ jumlahInput });
  if (jumlahInput === 0) return;
  try {
    const hasilTersimpan = await tambahBanyakKoleksiDiRepo(daftar);
    const daftarBaru = [...get().daftarKoleksiStore, ...hasilTersimpan];
    log.debug({
      jumlahInput,
      jumlahTersimpan: hasilTersimpan.length,
      jumlahDaftarKoleksi: daftarBaru.length,
    });
    set({ daftarKoleksiStore: daftarBaru });
  } catch (error) {
    const pesanKesalahan = ambilPesanKesalahan(error);
    log.error({ jumlahInput, pesanKesalahan });
    throw error;
  }
},

hapusBanyakKoleksi: async (daftar: KoleksiDummy[]) => {
  const jumlahInput = daftar.length;
  const idYangDihapus = new Set(daftar.map((item) => item.id));
  log.debug({ jumlahInput, idYangDihapus });
  if (idYangDihapus.size === 0) return;
  try {
    await hapusBanyakKoleksiDiRepo(daftar);
    const daftarSaatIni = get().daftarKoleksiStore;
    const daftarBaru = daftarSaatIni.filter((item) => !idYangDihapus.has(item.id));
    log.debug({
      jumlahInput,
      jumlahDihapus: daftarSaatIni.length - daftarBaru.length,
      jumlahDaftarKoleksi: daftarBaru.length,
    });
    set({ daftarKoleksiStore: daftarBaru });
  } catch (error) {
    const pesanKesalahan = ambilPesanKesalahan(error);
    log.error({ jumlahInput, pesanKesalahan });
    throw error;
  }
},
~~~

Satu request metadata mengurangi risiko perubahan batch parsial. Upload Storage tetap terpisah dari transaksi database.

---

## P2-04 — Unggah Storage memiliki ketidaksesuaian autentikasi, path pemilik, dan URL publik

Bukti pada snapshot terbaru:

- [src/app/form-apk.tsx:122-156](https://github.com/mbadrudin170-jpg/toko-apk/blob/fe20b1003f1a7137af6b9e925cbc9c5734e2b0bd/src/app/form-apk.tsx#L122-L156) sudah menyediakan helper autentikasi Storage yang memeriksa sesi, mengambil ID pengguna, dan menyertakan apikey serta token akses.
- [src/app/form-apk.tsx:512-576](https://github.com/mbadrudin170-jpg/toko-apk/blob/fe20b1003f1a7137af6b9e925cbc9c5734e2b0bd/src/app/form-apk.tsx#L512-L576) pada fungsi ambilUrlLogo mengambil sesi secara terpisah, memakai token kosong sebagai fallback, mengisi idPengguna kosong, tidak menyertakan apikey, dan selalu memakai MIME image/png. Path logo tidak memuat folder ID pemilik.
- [src/app/form-apk.tsx:158-189](https://github.com/mbadrudin170-jpg/toko-apk/blob/fe20b1003f1a7137af6b9e925cbc9c5734e2b0bd/src/app/form-apk.tsx#L158-L189) pada helper unggahBerkasKeStorage mengambil nama bucket dari jalurStorage, tetapi kemudian mengirim seluruh jalurStorage (termasuk nama bucket) ke getPublicUrl(). API tersebut mengharapkan path relatif di dalam bucket, misalnya folder/image.png; akibatnya URL publik dapat memuat nama bucket dua kali. Dokumentasi resmi: https://supabase.com/docs/reference/javascript/storage-from-getpublicurl.
- [src/app/form-apk.tsx:437-475](https://github.com/mbadrudin170-jpg/toko-apk/blob/fe20b1003f1a7137af6b9e925cbc9c5734e2b0bd/src/app/form-apk.tsx#L437-L475) pada simpanKoleksiFoto sudah memakai helper autentikasi, tetapi path hanya berisi ID APK dan nama berkas, belum menyertakan folder ID pemilik.
- Policy Storage di [supabase/schema.sql:107-184](https://github.com/mbadrudin170-jpg/toko-apk/blob/fe20b1003f1a7137af6b9e925cbc9c5734e2b0bd/supabase/schema.sql#L107-L184) saat ini hanya memeriksa status login, bukan kepemilikan objek. Perubahan path harus diterapkan bersama P1-01 dan migrasi objek lama.

**Dampak**

Unggah logo berpotensi gagal karena header autentikasi tidak konsisten dengan helper yang sudah tersedia. MIME yang selalu PNG membuat metadata berkas JPG/WebP tidak akurat. Setelah policy Storage diperketat berdasarkan folder pemilik, path logo dan foto koleksi saat ini tidak akan memenuhi policy tersebut.

**Solusi kode lengkap — perbaiki helper unggahBerkasKeStorage**

Ganti helper pada [src/app/form-apk.tsx:158-189](https://github.com/mbadrudin170-jpg/toko-apk/blob/fe20b1003f1a7137af6b9e925cbc9c5734e2b0bd/src/app/form-apk.tsx#L158-L189). Upload tetap menggunakan path lengkap yang diawali nama bucket, sedangkan getPublicUrl menerima path relatif setelah nama bucket:

~~~tsx
const unggahBerkasKeStorage = async (
  uriLokal: string,
  jalurStorage: string,
  mimeType: string,
  idApkTujuan: string,
  konteksStorage: Awaited<ReturnType<typeof ambilKonteksUnggahStorage>>
): Promise<string> => {
  const [bucket, ...segmenJalur] = jalurStorage.split('/');
  const jalurDalamBucket = segmenJalur.join('/');

  if (bucket === undefined || jalurDalamBucket.length === 0) {
    throw new Error('Jalur Storage tidak valid.');
  }

  const berkasFile = new File(uriLokal);
  const urlUnggah = urlSupabase + '/storage/v1/object/' + jalurStorage;
  const hasilUnggah = await berkasFile.upload(urlUnggah, {
    httpMethod: 'POST',
    uploadType: UploadType.BINARY_CONTENT,
    mimeType,
    headers: konteksStorage.headers,
  });

  if (hasilUnggah.status >= 400) {
    const pesanKesalahan = hasilUnggah.body || 'Unggahan berkas gagal.';
    log.error({ idApkTujuan, jalurStorage, pesanKesalahan });
    throw new Error('Unggahan berkas gagal.');
  }

  if (klienSupabase === null) {
    throw new Error('Klien Supabase tidak tersedia.');
  }

  const hasilUrl = klienSupabase.storage
    .from(bucket)
    .getPublicUrl(jalurDalamBucket);
  const alamatPublik = hasilUrl.data.publicUrl;

  if (!alamatPublik) {
    throw new Error('Gagal mendapatkan URL publik.');
  }

  log.debug({ idApkTujuan, jalurStorage, jalurDalamBucket, alamatPublik });
  return alamatPublik;
};
~~~

**Solusi kode lengkap — ganti fungsi ambilUrlLogo**

Ganti fungsi pada [src/app/form-apk.tsx:512-576](https://github.com/mbadrudin170-jpg/toko-apk/blob/fe20b1003f1a7137af6b9e925cbc9c5734e2b0bd/src/app/form-apk.tsx#L512-L576). Implementasi berikut menggunakan helper autentikasi dan unggah yang sudah tersedia, serta mempertahankan pemeriksaan URL logo lama:

~~~tsx
  const ambilUrlLogo = useCallback(
    async (idApkTujuan: string, logoLama?: string): Promise<string> => {
      if (logoTerpilih.length === 0) {
        return logoLama ?? '';
      }

      if (
        logoTerpilih.startsWith('http://') ||
        logoTerpilih.startsWith('https://')
      ) {
        return logoTerpilih;
      }

      const namaBerkas = logoTerpilih.split(/[?#]/, 1)[0] ?? '';
      const ekstensi = namaBerkas.split('.').pop()?.toLowerCase() ?? '';
      const mimePerEkstensi: Record<string, string> = {
        png: 'image/png',
        jpg: 'image/jpeg',
        jpeg: 'image/jpeg',
        webp: 'image/webp',
      };
      const tipeMime = mimePerEkstensi[ekstensi];

      if (tipeMime === undefined) {
        throw new Error('Format logo tidak didukung.');
      }

      const konteksStorage = await ambilKonteksUnggahStorage(tipeMime);
      const jalurLogo =
        konteksStorage.idPengguna +
        '/' +
        idApkTujuan +
        '-' +
        Crypto.randomUUID() +
        '.' +
        ekstensi;
      const jalurStorage = BUKET_LOGO + '/' + jalurLogo;
      const alamatPublik = await unggahBerkasKeStorage(
        logoTerpilih,
        jalurStorage,
        tipeMime,
        idApkTujuan,
        konteksStorage
      );

      if (logoLama !== undefined && logoLama.length > 0) {
        const jalurLama = ekstrakJalurDariUrlPublik(logoLama);
        const samaDenganBaru = jalurLama !== null && jalurLama === jalurLogo;
        log.debug({
          operasi: 'hapusLogoLamaDibandingkan',
          idApkTujuan,
          jalurLogo,
          jalurLama,
          samaDenganBaru,
        });
      }

      if (!alamatPublik) {
        throw new Error(PESAN_GAGAL_MENDAPATKAN_URL_PUBLIK_LOGO);
      }

      log.debug({
        operasi: 'ambilUrlLogoKembali',
        idApkTujuan,
        jalurLogo,
        alamatPublik,
      });
      return alamatPublik;
    },
    [logoTerpilih]
  );
~~~

**Solusi kode lengkap — ganti fungsi simpanKoleksiFoto**

Ganti fungsi pada [src/app/form-apk.tsx:437-475](https://github.com/mbadrudin170-jpg/toko-apk/blob/fe20b1003f1a7137af6b9e925cbc9c5734e2b0bd/src/app/form-apk.tsx#L437-L475). Path foto menyertakan ID pengguna yang didapat dari helper sesi:

~~~tsx
  const simpanKoleksiFoto = useCallback(
    async (idApkTujuan: string, nomorAwal: number): Promise<void> => {
      let jumlahFotoTerupload = 0;
      const koleksiBaru: KoleksiDummy[] = [];

      for (const gambar of daftarFoto) {
        const idKoleksiBaru = Crypto.randomUUID();
        const namaBerkas = gambar.split(/[?#]/, 1)[0] ?? '';
        const ekstensi = namaBerkas.split('.').pop()?.toLowerCase() ?? '';
        const mimePerEkstensi: Record<string, string> = {
          png: 'image/png',
          jpg: 'image/jpeg',
          jpeg: 'image/jpeg',
          webp: 'image/webp',
        };
        const tipeMime = mimePerEkstensi[ekstensi];

        if (tipeMime === undefined) {
          throw new Error('Format foto koleksi tidak didukung.');
        }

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
        const nomor = nomorAwal + jumlahFotoTerupload;

        log.debug({
          idApkTujuan,
          nomor,
          idKoleksi: idKoleksiBaru,
          urlFoto,
        });
        koleksiBaru.push({
          gambar: urlFoto,
          id: idKoleksiBaru,
          idApk: idApkTujuan,
          nomor,
        });
        jumlahFotoTerupload += 1;
      }

      await tambahBanyakKoleksi(koleksiBaru);
      log.debug({ idApkTujuan, jumlahFotoTerupload });
    },
    [daftarFoto, tambahBanyakKoleksi]
  );
~~~

Kode tersebut mengasumsikan URI picker memiliki ekstensi PNG, JPG/JPEG, atau WebP. Jika format tambahan diizinkan, gunakan MIME dari metadata aset picker, bukan menebak MIME dari ekstensi. Perubahan path harus diterapkan bersama policy Storage P1-01 dan strategi migrasi objek lama.

**Verifikasi**

Uji sesi kosong, token valid, PNG, JPG, WebP, serta dua akun berbeda pada proyek Supabase nonproduksi setelah migrasi policy. Tes unggah dan migrasi belum dijalankan selama audit.

---

## P3-01 — Store ulasan belum menyimpan ke Supabase

[src/store/ulasan-store.ts:50-63](https://github.com/mbadrudin170-jpg/toko-apk/blob/fe20b1003f1a7137af6b9e925cbc9c5734e2b0bd/src/store/ulasan-store.ts#L50-L63) hanya mengubah array lokal, sedangkan [src/repo/ulasan-repo.ts:89-125](https://github.com/mbadrudin170-jpg/toko-apk/blob/fe20b1003f1a7137af6b9e925cbc9c5734e2b0bd/src/repo/ulasan-repo.ts#L89-L125) sudah memiliki repository tulis. README: [README.md:13-21](https://github.com/mbadrudin170-jpg/toko-apk/blob/fe20b1003f1a7137af6b9e925cbc9c5734e2b0bd/README.md#L13-L21).

Solusi saat UI tulis ulasan diaktifkan: gunakan repository yang ada, ubah tipe method ke Promise<void>, dan perbarui state hanya setelah request berhasil:

~~~ts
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
~~~

Tambahkan import repository tambahUlasan/hapusUlasan. UI pemanggil harus menunggu Promise dan menangani error. Audit tidak menemukan alur UI tulis ulasan yang lengkap; ini kesenjangan persistensi store.

## P3-02 — Berkas repository kosong

[src/lib/supabase-repo.ts](https://github.com/mbadrudin170-jpg/toko-apk/blob/fe20b1003f1a7137af6b9e925cbc9c5734e2b0bd/src/lib/supabase-repo.ts) berukuran 0 byte dan pencarian kode tidak menemukan pemakainya. Tidak ada dampak runtime jika tidak diimpor. Hapus hanya setelah pemeriksaan rg lokal memastikan tidak ada impor dinamis, dokumentasi, atau skrip yang merujuknya. Belum dihapus.

## P3-03 — Dokumentasi README tidak sesuai CI

[README.md:110-115](https://github.com/mbadrudin170-jpg/toko-apk/blob/fe20b1003f1a7137af6b9e925cbc9c5734e2b0bd/README.md#L110-L115) menyatakan CI hanya menjalankan TypeScript. Workflow [ci.yml:25-106](https://github.com/mbadrudin170-jpg/toko-apk/blob/fe20b1003f1a7137af6b9e925cbc9c5734e2b0bd/.github/workflows/ci.yml#L25-L106) menjalankan ESLint, Jest, dan TypeScript.

Ganti baris tabel CI:

~~~md
| ci.yml — CI | Push ke main, pull request, atau pemicu manual. Push/PR yang hanya mengubah Markdown atau docs/** diabaikan. | ESLint melalui npm run lint, tes Jest melalui npm test -- --ci, dan pemeriksaan tipe melalui npx tsc --noEmit. |
~~~

---

## Hal yang sudah baik

- TypeScript strict pada [tsconfig.json:1-13](https://github.com/mbadrudin170-jpg/toko-apk/blob/fe20b1003f1a7137af6b9e925cbc9c5734e2b0bd/tsconfig.json#L1-L13).
- Pemisahan layar, komponen, store, repository, model, dan utilitas cukup jelas.
- Validasi respons Supabase memakai Zod dan query memilih kolom eksplisit pada [src/repo/baris-supabase.ts](https://github.com/mbadrudin170-jpg/toko-apk/blob/fe20b1003f1a7137af6b9e925cbc9c5734e2b0bd/src/repo/baris-supabase.ts).
- Klien Supabase memakai SecureStore pada [src/lib/supabase.ts](https://github.com/mbadrudin170-jpg/toko-apk/blob/fe20b1003f1a7137af6b9e925cbc9c5734e2b0bd/src/lib/supabase.ts).
- Foreign key, unique constraint, validasi rating, indeks, dan trigger tersedia pada [supabase/schema.sql:20-104](https://github.com/mbadrudin170-jpg/toko-apk/blob/fe20b1003f1a7137af6b9e925cbc9c5734e2b0bd/supabase/schema.sql#L20-L104).
- CI memisahkan job ESLint, Jest, dan TypeScript.
- Submodule docs yang sebelumnya menghambat checkout CI kini dapat di-checkout.

## Urutan perbaikan

1. Perketat RLS tabel/Storage dan hak kolom profil; uji memakai dua akun.
2. Pastikan release gagal jika secret signing tidak lengkap.
3. Ganti symlink ESLint ke path relatif.
4. Selaraskan mock dan ekspektasi Jest.
5. Jadikan operasi koleksi massal satu request database.
6. Selaraskan autentikasi, MIME, dan path upload dengan policy Storage.
7. Sambungkan store ulasan jika UI tulis disediakan; rapikan file kosong dan README.

## Status verifikasi dan keterbatasan

| Pemeriksaan | Status |
|---|---|
| Pohon Git | Lengkap, tidak terpotong |
| Aturan dan skill docs relevan | Dibaca dari docs SHA d44e561 |
| Source aplikasi | Parsial; alur utama dan berkas terkait temuan diperiksa |
| Submodule shared_react_native | SHA dicatat; isi tidak diaudit |
| referensi_github | Tidak ditemukan |
| Riwayat commit | 7 commit sejak audit sebelumnya |
| CI terbaru | Gagal; run #178 pada main, SHA sama dengan snapshot |
| ESLint | Gagal memuat konfigurasi |
| Jest | 6 suite gagal; 29/80 tes gagal |
| TypeScript | Lulus |
| Build Android/release | Tidak dijalankan |
| Tes lokal/perangkat | Tidak dijalankan |
| Migrasi SQL | Belum diuji dan belum diterapkan |

### Status CI terbaru

- Workflow [ci.yml](https://github.com/mbadrudin170-jpg/toko-apk/blob/fe20b1003f1a7137af6b9e925cbc9c5734e2b0bd/.github/workflows/ci.yml), branch main, event push.
- [Run #178 / 50028460963](https://github.com/mbadrudin170-jpg/toko-apk/actions/runs/50028460963).
- Dibuat 17 Desember 2026 pukul 17:10:43 WIB (10:10:43 UTC).
- Status completed; conclusion failure.
- Head SHA fe20b1003f1a7137af6b9e925cbc9c5734e2b0bd, sama dengan commit audit.
- ESLint gagal dengan ENOENT karena target symlink /home/thefarmercompanyba/toko-apk/docs/react_expo/eslint.config.js tidak ada pada runner GitHub.
- Jest gagal: 6 suite gagal, 7 lulus; 29 tes gagal dan 51 lulus dari 80 tes.
- TypeScript lulus.
- Hanya run CI paling baru diperiksa; riwayat run sebelumnya tidak diperiksa.

**Kesimpulan audit terbaru:** tiga risiko tertinggi tetap belum tertangani: kebijakan RLS dan Storage tidak membatasi pemilik, workflow release masih dapat menerbitkan APK bertanda tangan debug, dan CI gagal pada ESLint serta Jest. Commit terbaru memperbaiki pemeriksaan gambar lokal dan orientasi daftar ulasan; tes pencarian tidak lagi gagal pada CI terbaru. TypeScript lulus. Source code, konfigurasi, SQL, dependency, dan workflow tidak diubah; hanya `hasil_audit.md` yang diperbarui.
