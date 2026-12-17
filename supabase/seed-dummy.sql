-- Seed data dummy untuk toko-apk
-- ⚠️ PERINGATAN: File ini melewati validasi aplikasi (Zod), penanganan UUID,
-- dan RLS policy. Gunakan hanya untuk development/testing cepat.
-- Untuk production/validasi penuh, gunakan script aplikasi (src/app/dummy.tsx)
-- atau script Node (scripts/seed-dummy.ts) yang memakai repository.

-- Jalankan di Supabase Dashboard → SQL Editor pada proyek yang sama dengan
-- EXPO_PUBLIC_SUPABASE_URL dan EXPO_PUBLIC_SUPABASE_ANON_KEY di .env

-- Catatan: RLS policy membutuhkan user terautentikasi dengan boleh_tambah_apk=true
-- untuk insert ke tabel apk, koleksi, ulasan.
-- Opsi:
-- 1. Disable RLS sementara: ALTER TABLE public.apk DISABLE ROW LEVEL SECURITY; (lalu enable kembali)
-- 2. Atau jalankan sebagai service_role (bukan anon) di Dashboard
-- 3. Atau gunakan aplikasi dengan user login yang bolehTambahApk=true

-- ============================================
-- 1. PENGGUNA (3 data)
-- ============================================
WITH inserted_pengguna AS (
  INSERT INTO public.pengguna (id, nama, gambar, boleh_tambah_apk)
  VALUES
    (gen_random_uuid(), 'Pengguna Satu', 'https://picsum.photos/seed/pengguna-satu/200/200', true),
    (gen_random_uuid(), 'Pengguna Dua', 'https://picsum.photos/seed/pengguna-dua/200/200', false),
    (gen_random_uuid(), 'Pengguna Tiga', NULL, false)
  RETURNING id, nama
)
SELECT * FROM inserted_pengguna;

-- ============================================
-- 2. APK (3 data) - butuh id_penambah dari pengguna
-- ============================================
-- Ambil UUID user "Pengguna Satu" untuk jadi penambah
WITH user_penambah AS (
  SELECT id FROM public.pengguna WHERE nama = 'Pengguna Satu' LIMIT 1
),
inserted_apk AS (
  INSERT INTO public.apk (id, id_penambah, application_id, nama, subnama, logo, url_apk, ukuran, tipe_ukuran)
  SELECT
    gen_random_uuid(),
    user_penambah.id,
    v.application_id,
    v.nama,
    v.subnama,
    v.logo,
    v.url_apk,
    v.ukuran,
    v.tipe_ukuran
  FROM user_penambah
  CROSS JOIN (VALUES
    ('com.toko.aplikasisatu', 'Aplikasi Satu', 'Sosial', 'https://picsum.photos/seed/aplikasi-satu/200/200', '', 12, 'MB'),
    ('com.toko.aplikasidua', 'Aplikasi Dua', 'Hiburan', 'https://picsum.photos/seed/aplikasi-dua/200/200', '', 24, 'MB'),
    ('com.toko.aplikasitiga', 'Aplikasi Tiga', 'Produktivitas', 'https://picsum.photos/seed/aplikasi-tiga/200/200', '', 8, 'MB')
  ) AS v(application_id, nama, subnama, logo, url_apk, ukuran, tipe_ukuran)
  RETURNING id, application_id, nama
)
SELECT * FROM inserted_apk;

-- ============================================
-- 3. KOLEKSI (15 data) - butuh id_apk dari APK
-- ============================================
WITH apk_refs AS (
  SELECT id, application_id FROM public.apk
  WHERE application_id IN ('com.toko.aplikasisatu', 'com.toko.aplikasidua', 'com.toko.aplikasitiga')
),
inserted_koleksi AS (
  INSERT INTO public.koleksi (id, id_apk, gambar, nomor)
  SELECT
    gen_random_uuid(),
    apk_refs.id,
    v.gambar,
    v.nomor
  FROM apk_refs
  CROSS JOIN LATERAL (
    VALUES
      -- Aplikasi Satu (5 koleksi)
      ('https://picsum.photos/seed/koleksi-satu/200/200', 1),
      ('https://picsum.photos/seed/koleksi-dua/200/200', 2),
      ('https://picsum.photos/seed/koleksi-tiga/200/200', 3),
      ('https://picsum.photos/seed/koleksi-empat/200/200', 4),
      ('https://picsum.photos/seed/koleksi-lima/200/200', 5),
      -- Aplikasi Dua (5 koleksi)
      ('https://picsum.photos/seed/koleksi-enam/200/200', 1),
      ('https://picsum.photos/seed/koleksi-tujuh/200/200', 2),
      ('https://picsum.photos/seed/koleksi-delapan/200/200', 3),
      ('https://picsum.photos/seed/koleksi-sembilan/200/200', 4),
      ('https://picsum.photos/seed/koleksi-sepuluh/200/200', 5),
      -- Aplikasi Tiga (5 koleksi)
      ('https://picsum.photos/seed/koleksi-sebelas/200/200', 1),
      ('https://picsum.photos/seed/koleksi-duabelas/200/200', 2),
      ('https://picsum.photos/seed/koleksi-tigabelas/200/200', 3),
      ('https://picsum.photos/seed/koleksi-empatbelas/200/200', 4),
      ('https://picsum.photos/seed/koleksi-limabelas/200/200', 5)
  ) AS v(gambar, nomor)
  WHERE (apk_refs.application_id = 'com.toko.aplikasisatu' AND v.nomor BETWEEN 1 AND 5)
     OR (apk_refs.application_id = 'com.toko.aplikasidua' AND v.nomor BETWEEN 1 AND 5)
     OR (apk_refs.application_id = 'com.toko.aplikasitiga' AND v.nomor BETWEEN 1 AND 5)
  RETURNING id, id_apk, nomor
)
SELECT * FROM inserted_koleksi;

-- ============================================
-- 4. ULASAN (9 data) - butuh id_pengguna & id_apk
-- ============================================
WITH user_refs AS (
  SELECT id, nama FROM public.pengguna WHERE nama IN ('Pengguna Satu', 'Pengguna Dua', 'Pengguna Tiga')
),
apk_refs AS (
  SELECT id, application_id FROM public.apk
  WHERE application_id IN ('com.toko.aplikasisatu', 'com.toko.aplikasidua', 'com.toko.aplikasitiga')
),
inserted_ulasan AS (
  INSERT INTO public.ulasan (id, id_pengguna, id_apk, ulasan, bintang)
  SELECT
    gen_random_uuid(),
    user_refs.id,
    apk_refs.id,
    v.ulasan,
    v.bintang
  FROM user_refs
  CROSS JOIN apk_refs
  CROSS JOIN (VALUES
    -- Aplikasi Satu
    ('Pengguna Satu', 'com.toko.aplikasisatu', 'Aplikasinya ringan dan mudah dipakai setiap hari.', 5),
    ('Pengguna Dua', 'com.toko.aplikasisatu', 'Tampilannya bersih, tetapi ada satu fitur yang masih lambat.', 4),
    ('Pengguna Tiga', 'com.toko.aplikasisatu', 'Cukup membantu untuk kebutuhan sehari-hari.', 4),
    -- Aplikasi Dua
    ('Pengguna Satu', 'com.toko.aplikasidua', 'Hiburannya seru dan tidak terasa berat saat dibuka.', 5),
    ('Pengguna Dua', 'com.toko.aplikasidua', 'Kontennya menarik, hanya perlu lebih sering diperbarui.', 4),
    ('Pengguna Tiga', 'com.toko.aplikasidua', 'Lumayan untuk mengisi waktu, tetapi iklannya agak mengganggu.', 3),
    -- Aplikasi Tiga
    ('Pengguna Satu', 'com.toko.aplikasitiga', 'Sangat membantu untuk mengatur pekerjaan harian.', 5),
    ('Pengguna Dua', 'com.toko.aplikasitiga', 'Fiturnya lengkap dan pengingatnya berguna sekali.', 5),
    ('Pengguna Tiga', 'com.toko.aplikasitiga', 'Bagus untuk produktivitas, meski tampilannya masih sederhana.', 4)
  ) AS v(nama_pengguna, application_id, ulasan, bintang)
  WHERE user_refs.nama = v.nama_pengguna
    AND apk_refs.application_id = v.application_id
  RETURNING id, id_pengguna, id_apk, bintang
)
SELECT * FROM inserted_ulasan;

-- ============================================
-- VERIFIKASI DATA
-- ============================================
SELECT 'pengguna' AS tabel, count(*) AS jumlah FROM public.pengguna
UNION ALL
SELECT 'apk', count(*) FROM public.apk
UNION ALL
SELECT 'koleksi', count(*) FROM public.koleksi
UNION ALL
SELECT 'ulasan', count(*) FROM public.ulasan;