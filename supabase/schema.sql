-- Skema database Supabase untuk toko-apk.
-- Jalankan seluruh berkas ini sekali di Supabase Dashboard -> SQL Editor
-- pada proyek yang URL dan anon key-nya sudah terisi di .env / GitHub Variables.
-- Tabel sengaja memakai nama dan kolom snake_case; pemetaan ke model aplikasi
-- (ApkDummy, PenggunaDummy, KoleksiDummy, UlasanDummy) ada di
-- src/repo/.
--
-- RLS (Row Level Security): keamanan baris per baris di sisi database.
-- Kebijakan di bawah membatasi kepemilikan data dan objek Storage:
-- - SELECT publik untuk semua tabel dan bucket.
-- - INSERT/UPDATE/DELETE tabel hanya oleh pemilik baris (auth.uid() = kolom id atau id_penambah atau id_pengguna).
-- - INSERT/UPDATE/DELETE Storage hanya oleh pemilik folder (folder pertama = auth.uid()).
--   Format path: APK user-id/apk-id.apk; logo user-id/apk-id-random.ext; foto user-id/apk-id/random.ext.
--   Objek lama harus dipindahkan/dibersihkan sebelum policy folder baru diterapkan.

create extension if not exists pgcrypto;

-- updated_at selalu terisi waktu perubahan terakhir tanpa diisi aplikasi.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table if not exists public.pengguna (
  id uuid primary key default gen_random_uuid(),
  nama text not null check (char_length(btrim(nama)) > 0),
  gambar text,
  boleh_tambah_apk boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.apk (
  id uuid primary key default gen_random_uuid(),
  id_penambah uuid references public.pengguna (id) on delete set null,
  application_id text not null unique,
  nama text not null check (char_length(btrim(nama)) > 0),
  subnama text not null default '',
  logo text not null default '',
  url_apk text not null default '',
  ukuran numeric not null check (ukuran >= 0),
  tipe_ukuran text not null check (tipe_ukuran in ('KB', 'MB', 'GB')),
  jumlah_unduhan integer not null default 0,
  versi text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.koleksi (
  id uuid primary key default gen_random_uuid(),
  id_apk uuid not null references public.apk (id) on delete cascade,
  gambar text not null default '',
  nomor integer not null check (nomor >= 1),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id_apk, nomor)
);

create table if not exists public.ulasan (
  id uuid primary key default gen_random_uuid(),
  id_pengguna uuid not null references public.pengguna (id) on delete cascade,
  id_apk uuid not null references public.apk (id) on delete cascade,
  ulasan text not null default '',
  bintang integer not null check (bintang between 1 and 5),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_apk_id_penambah on public.apk (id_penambah);
create index if not exists idx_koleksi_id_apk on public.koleksi (id_apk, nomor);
create index if not exists idx_ulasan_id_apk on public.ulasan (id_apk);
create index if not exists idx_ulasan_id_pengguna on public.ulasan (id_pengguna);

drop trigger if exists trg_pengguna_updated_at on public.pengguna;
create trigger trg_pengguna_updated_at
  before update on public.pengguna
  for each row execute function public.set_updated_at();

drop trigger if exists trg_apk_updated_at on public.apk;
create trigger trg_apk_updated_at
  before update on public.apk
  for each row execute function public.set_updated_at();

drop trigger if exists trg_koleksi_updated_at on public.koleksi;
create trigger trg_koleksi_updated_at
  before update on public.koleksi
  for each row execute function public.set_updated_at();

drop trigger if exists trg_ulasan_updated_at on public.ulasan;
create trigger trg_ulasan_updated_at
  before update on public.ulasan
  for each row execute function public.set_updated_at();

-- Kolom alamat berkas untuk pangkalan data lama yang tabel apk-nya sudah
-- dibuat sebelum kolom ini ada; baris lama mendapat alamat kosong sehingga
-- tombol Install menampilkan keadaan alamat berkas belum tersedia.
alter table public.apk add column if not exists url_apk text not null default '';

-- Kolom versi untuk pangkalan data lama yang tabel apk-nya sudah
-- dibuat sebelum kolom ini ada; baris lama mendapat nilai null sehingga
-- fitur pembaruan versi tetap berjalan pada data lama.
alter table public.apk add column if not exists versi text;


-- Bucket berkas APK untuk Supabase Storage. Alamat publiknya dibaca tanpa
-- login lewat kunci anon; unggahan hanya untuk pengguna yang sudah masuk.
insert into storage.buckets (id, name, public)
values ('apk-berkas', 'apk-berkas', true)
on conflict (id) do nothing;

drop policy if exists "berkas apk boleh dibaca siapa saja" on storage.objects;
create policy "berkas apk boleh dibaca siapa saja"
  on storage.objects for select
  using (bucket_id = 'apk-berkas');

drop policy if exists "berkas apk hanya diunggah pengguna masuk" on storage.objects;
drop policy if exists "berkas apk hanya diubah pengguna masuk" on storage.objects;
drop policy if exists "berkas apk hanya dihapus pengguna masuk" on storage.objects;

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

-- Bucket gambar logo APK untuk Supabase Storage. Alamat publiknya dibaca
-- tanpa login lewat kunci anon; unggahan hanya untuk pengguna yang sudah masuk.
insert into storage.buckets (id, name, public)
values ('logo-apk', 'logo-apk', true)
on conflict (id) do nothing;

drop policy if exists "logo apk boleh dibaca siapa saja" on storage.objects;
create policy "logo apk boleh dibaca siapa saja"
  on storage.objects for select
  using (bucket_id = 'logo-apk');

drop policy if exists "logo apk hanya diunggah pengguna masuk" on storage.objects;
drop policy if exists "logo apk hanya diubah pengguna masuk" on storage.objects;
drop policy if exists "logo apk hanya dihapus pengguna masuk" on storage.objects;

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

-- Muat ulang skema PostgREST agar bucket logo-apk segera tersedia tanpa
-- menunggu penyegaran cache otomatis, sehingga unggah logo dapat dilakukan
-- segera setelah skema ini dijalankan di SQL Editor.
notify pgrst, 'reload schema';

-- Bucket foto koleksi APK untuk Supabase Storage. Alamat publiknya dibaca
-- tanpa login lewat kunci anon; unggahan hanya untuk pengguna yang sudah masuk.
insert into storage.buckets (id, name, public)
values ('koleksi-foto', 'koleksi-foto', true)
on conflict (id) do nothing;

drop policy if exists "foto koleksi boleh dibaca siapa saja" on storage.objects;
create policy "foto koleksi boleh dibaca siapa saja"
  on storage.objects for select
  using (bucket_id = 'koleksi-foto');

drop policy if exists "foto koleksi hanya diunggah pengguna masuk" on storage.objects;
drop policy if exists "foto koleksi hanya diubah pengguna masuk" on storage.objects;
drop policy if exists "foto koleksi hanya dihapus pengguna masuk" on storage.objects;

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

-- Muat ulang skema PostgREST agar bucket koleksi-foto segera tersedia tanpa
-- menunggu penyegaran cache otomatis, sehingga unggah foto koleksi dapat
-- dilakukan segera setelah skema ini dijalankan di SQL Editor.
notify pgrst, 'reload schema';

alter table public.pengguna enable row level security;
alter table public.apk enable row level security;
alter table public.koleksi enable row level security;
alter table public.ulasan enable row level security;

-- Revoke default grants and grant column-level permissions
REVOKE INSERT, UPDATE, DELETE ON TABLE public.pengguna, public.apk, public.koleksi, public.ulasan
FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.pengguna, public.apk, public.koleksi, public.ulasan TO anon, authenticated;
GRANT INSERT (id, nama, gambar) ON public.pengguna TO authenticated;
GRANT UPDATE (nama, gambar) ON public.pengguna TO authenticated;
GRANT INSERT (id, id_penambah, application_id, nama, subnama, logo, url_apk, ukuran, tipe_ukuran, jumlah_unduhan, versi) ON public.apk TO authenticated;
GRANT UPDATE (application_id, nama, subnama, logo, url_apk, ukuran, tipe_ukuran, jumlah_unduhan, versi) ON public.apk TO authenticated;
GRANT DELETE ON public.apk TO authenticated;
GRANT INSERT (id, id_apk, gambar, nomor) ON public.koleksi TO authenticated;
GRANT UPDATE (id_apk, gambar, nomor) ON public.koleksi TO authenticated;
GRANT DELETE ON public.koleksi TO authenticated;
GRANT INSERT (id, id_pengguna, id_apk, ulasan, bintang) ON public.ulasan TO authenticated;
GRANT UPDATE (id_apk, ulasan, bintang) ON public.ulasan TO authenticated;
GRANT DELETE ON public.ulasan TO authenticated;

drop policy if exists "pengguna boleh dibaca siapa saja" on public.pengguna;
create policy "pengguna boleh dibaca siapa saja"
  on public.pengguna for select
  using (true);

drop policy if exists "pengguna hanya diubah pengguna masuk" on public.pengguna;
drop policy if exists "pengguna hanya ditulis pengguna masuk" on public.pengguna;
drop policy if exists "pengguna hanya dihapus pengguna masuk" on public.pengguna;

CREATE POLICY pengguna_insert_milik_sendiri ON public.pengguna
  FOR INSERT TO authenticated WITH CHECK (id = auth.uid());
CREATE POLICY pengguna_update_milik_sendiri ON public.pengguna
  FOR UPDATE TO authenticated USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

drop policy if exists "apk boleh dibaca siapa saja" on public.apk;
create policy "apk boleh dibaca siapa saja"
  on public.apk for select
  using (true);

drop policy if exists "apk hanya ditulis pengguna masuk" on public.apk;
drop policy if exists "apk hanya diubah pengguna masuk" on public.apk;
drop policy if exists "apk hanya dihapus pengguna masuk" on public.apk;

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

drop policy if exists "koleksi boleh dibaca siapa saja" on public.koleksi;
create policy "koleksi boleh dibaca siapa saja"
  on public.koleksi for select
  using (true);

drop policy if exists "koleksi hanya ditulis pengguna masuk" on public.koleksi;
drop policy if exists "koleksi hanya diubah pengguna masuk" on public.koleksi;
drop policy if exists "koleksi hanya dihapus pengguna masuk" on public.koleksi;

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

drop policy if exists "ulasan boleh dibaca siapa saja" on public.ulasan;
create policy "ulasan boleh dibaca siapa saja"
  on public.ulasan for select
  using (true);

drop policy if exists "ulasan hanya ditulis pengguna masuk" on public.ulasan;
drop policy if exists "ulasan hanya diubah pengguna masuk" on public.ulasan;
drop policy if exists "ulasan hanya dihapus pengguna masuk" on public.ulasan;

CREATE POLICY ulasan_insert_penulis_sendiri ON public.ulasan
  FOR INSERT TO authenticated WITH CHECK (id_pengguna = auth.uid());
CREATE POLICY ulasan_update_penulis_sendiri ON public.ulasan
  FOR UPDATE TO authenticated USING (id_pengguna = auth.uid())
  WITH CHECK (id_pengguna = auth.uid());
CREATE POLICY ulasan_delete_penulis_sendiri ON public.ulasan
  FOR DELETE TO authenticated USING (id_pengguna = auth.uid());
