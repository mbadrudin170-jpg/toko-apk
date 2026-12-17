# Hasil Audit Kode — toko-apk

**AUDIT PARSIAL.** Audit mengacu pada branch main, commit 059ca49bc31317b540fb669dc7e4f9aa4a2f6591, tanggal 17 Desember 2026. Tujuh commit masuk sejak audit sebelumnya. Tidak ada source code, konfigurasi, SQL, dependency, atau workflow yang diubah.

## Metadata dan cakupan

| Item | Hasil |
|---|---|
| Repository | https://github.com/mbadrudin170-jpg/toko-apk |
| Branch dan commit | main / 059ca49bc31317b540fb669dc7e4f9aa4a2f6591 |
| Stack | Expo SDK 58, React Native 0.88, React 19.3, TypeScript 6, Supabase JS 2, Zustand 5 |
| Inventaris | Pohon Git lengkap, 108 berkas biasa; 65 berkas kode/konfigurasi/SQL/workflow/tes |
| docs submodule | d44e5614523d62d6997063b7135c694a60062364 |
| shared_react_native submodule | 7fcc62d7f28a104248f9b71814660c8489f3c68d; isi tidak diaudit |
| referensi_github | Tidak ditemukan |

Masalah checkout docs yang tercatat pada audit sebelumnya sudah terselesaikan. Isi shared_react_native tidak diaudit karena di luar cakupan. Audit parsial karena tidak semua berkas dan cabang source dapat ditelusuri menyeluruh.

## Ringkasan temuan

| ID | Prioritas | Temuan |
|---|---|---|
| P1-01 | Kritis | RLS tabel dan Storage tidak membatasi kepemilikan data |
| P1-02 | Tinggi | Release dapat diterbitkan dengan penandatanganan debug |
| P2-01 | Tinggi | Symlink ESLint memakai path absolut dan gagal di runner |
| P2-02 | Tinggi | Jest gagal 33 dari 88 tes akibat mock/ekspektasi lama |
| P2-03 | Sedang | Operasi koleksi massal dapat tersimpan sebagian |
| P2-04 | Sedang | Unggah logo mengabaikan helper autentikasi dan selalu memakai MIME PNG |
| P3-01 | Rendah | Tambah/hapus ulasan pada store hanya mengubah state lokal |
| P3-02 | Rendah | src/lib/supabase-repo.ts kosong dan tidak ditemukan pemakainya |
| P3-03 | Rendah | README tidak menjelaskan seluruh job CI |

---

## P1-01 — RLS tidak membatasi kepemilikan data dan objek Storage

**Bukti**

- [supabase/schema.sql:107-184](https://github.com/mbadrudin170-jpg/toko-apk/blob/059ca49bc31317b540fb669dc7e4f9aa4a2f6591/supabase/schema.sql#L107-L184): policy tulis Storage hanya memeriksa auth.uid() IS NOT NULL.
- [supabase/schema.sql:197-278](https://github.com/mbadrudin170-jpg/toko-apk/blob/059ca49bc31317b540fb669dc7e4f9aa4a2f6591/supabase/schema.sql#L197-L278): policy tulis tabel hanya memeriksa pengguna sudah login.
- [supabase/pengguna.sql:40-60](https://github.com/mbadrudin170-jpg/toko-apk/blob/059ca49bc31317b540fb669dc7e4f9aa4a2f6591/supabase/pengguna.sql#L40-L60): skrip terpisah dapat memasang kembali policy profil yang longgar.
- [src/app/form-apk.tsx:96-101](https://github.com/mbadrudin170-jpg/toko-apk/blob/059ca49bc31317b540fb669dc7e4f9aa4a2f6591/src/app/form-apk.tsx#L96-L101) dan [src/app/form-apk.tsx:799-810](https://github.com/mbadrudin170-jpg/toko-apk/blob/059ca49bc31317b540fb669dc7e4f9aa4a2f6591/src/app/form-apk.tsx#L799-L810): ID route belum dicocokkan dengan sesi.
- [src/repo/baris-supabase.ts:21-36](https://github.com/mbadrudin170-jpg/toko-apk/blob/059ca49bc31317b540fb669dc7e4f9aa4a2f6591/src/repo/baris-supabase.ts#L21-L36) dan [src/repo/pengguna-repo.ts:75-124](https://github.com/mbadrudin170-jpg/toko-apk/blob/059ca49bc31317b540fb669dc7e4f9aa4a2f6591/src/repo/pengguna-repo.ts#L75-L124): field boleh_tambah_apk dapat dikirim saat insert/update. [src/app/login.tsx:64-95](https://github.com/mbadrudin170-jpg/toko-apk/blob/059ca49bc31317b540fb669dc7e4f9aa4a2f6591/src/app/login.tsx#L64-L95) memberikan true kepada akun baru.

**Dampak**

Akun terautentikasi berpotensi mengubah atau menghapus data serta objek Storage milik akun lain. Status login bukan bukti kepemilikan. Field boleh_tambah_apk merupakan hak istimewa; apabila hanya pengembang terpilih yang boleh unggah, klien tidak boleh memberi izin itu kepada dirinya sendiri.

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

