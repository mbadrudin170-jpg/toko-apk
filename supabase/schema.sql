-- Skema database Supabase untuk toko-apk.
-- Jalankan seluruh berkas ini sekali di Supabase Dashboard -> SQL Editor
-- pada proyek yang URL dan anon key-nya sudah terisi di .env / GitHub Variables.
-- Tabel sengaja memakai nama dan kolom snake_case; pemetaan ke model aplikasi
-- (ApkDummy, PenggunaDummy, KoleksiDummy, UlasanDummy) ada di
-- src/repo/.
--
-- RLS (Row Level Security): keamanan baris per baris di sisi database.
-- Kebijakan di bawah bersifat aplikasi pribadi: siapa pun yang memegang
-- anon key boleh membaca semua tabel, dan hanya pengguna yang sudah masuk
-- (auth.uid() tidak null) yang boleh menulis, mengubah, atau menghapus.
-- Perketat bilamana toko-apk menjadi aplikasi publik.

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
create policy "berkas apk hanya diunggah pengguna masuk"
  on storage.objects for insert
  with check (bucket_id = 'apk-berkas' and auth.uid() is not null);

drop policy if exists "berkas apk hanya diubah pengguna masuk" on storage.objects;
create policy "berkas apk hanya diubah pengguna masuk"
  on storage.objects for update
  using (bucket_id = 'apk-berkas' and auth.uid() is not null)
  with check (bucket_id = 'apk-berkas' and auth.uid() is not null);

drop policy if exists "berkas apk hanya dihapus pengguna masuk" on storage.objects;
create policy "berkas apk hanya dihapus pengguna masuk"
  on storage.objects for delete
  using (bucket_id = 'apk-berkas' and auth.uid() is not null);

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
create policy "logo apk hanya diunggah pengguna masuk"
  on storage.objects for insert
  with check (bucket_id = 'logo-apk' and auth.uid() is not null);

drop policy if exists "logo apk hanya diubah pengguna masuk" on storage.objects;
create policy "logo apk hanya diubah pengguna masuk"
  on storage.objects for update
  using (bucket_id = 'logo-apk' and auth.uid() is not null)
  with check (bucket_id = 'logo-apk' and auth.uid() is not null);

drop policy if exists "logo apk hanya dihapus pengguna masuk" on storage.objects;
create policy "logo apk hanya dihapus pengguna masuk"
  on storage.objects for delete
  using (bucket_id = 'logo-apk' and auth.uid() is not null);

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
create policy "foto koleksi hanya diunggah pengguna masuk"
  on storage.objects for insert
  with check (bucket_id = 'koleksi-foto' and auth.uid() is not null);

drop policy if exists "foto koleksi hanya diubah pengguna masuk" on storage.objects;
create policy "foto koleksi hanya diubah pengguna masuk"
  on storage.objects for update
  using (bucket_id = 'koleksi-foto' and auth.uid() is not null)
  with check (bucket_id = 'koleksi-foto' and auth.uid() is not null);

drop policy if exists "foto koleksi hanya dihapus pengguna masuk" on storage.objects;
create policy "foto koleksi hanya dihapus pengguna masuk"
  on storage.objects for delete
  using (bucket_id = 'koleksi-foto' and auth.uid() is not null);

-- Muat ulang skema PostgREST agar bucket koleksi-foto segera tersedia tanpa
-- menunggu penyegaran cache otomatis, sehingga unggah foto koleksi dapat
-- dilakukan segera setelah skema ini dijalankan di SQL Editor.
notify pgrst, 'reload schema';

alter table public.pengguna enable row level security;
alter table public.apk enable row level security;
alter table public.koleksi enable row level security;
alter table public.ulasan enable row level security;

drop policy if exists "pengguna boleh dibaca siapa saja" on public.pengguna;
create policy "pengguna boleh dibaca siapa saja"
  on public.pengguna for select
  using (true);

drop policy if exists "pengguna hanya diubah pengguna masuk" on public.pengguna;
create policy "pengguna hanya diubah pengguna masuk"
  on public.pengguna for update
  using (auth.uid() is not null)
  with check (auth.uid() is not null);

drop policy if exists "pengguna hanya ditulis pengguna masuk" on public.pengguna;
create policy "pengguna hanya ditulis pengguna masuk"
  on public.pengguna for insert
  with check (auth.uid() is not null);

drop policy if exists "pengguna hanya dihapus pengguna masuk" on public.pengguna;
create policy "pengguna hanya dihapus pengguna masuk"
  on public.pengguna for delete
  using (auth.uid() is not null);

drop policy if exists "apk boleh dibaca siapa saja" on public.apk;
create policy "apk boleh dibaca siapa saja"
  on public.apk for select
  using (true);

drop policy if exists "apk hanya ditulis pengguna masuk" on public.apk;
create policy "apk hanya ditulis pengguna masuk"
  on public.apk for insert
  with check (auth.uid() is not null);

drop policy if exists "apk hanya diubah pengguna masuk" on public.apk;
create policy "apk hanya diubah pengguna masuk"
  on public.apk for update
  using (auth.uid() is not null)
  with check (auth.uid() is not null);

drop policy if exists "apk hanya dihapus pengguna masuk" on public.apk;
create policy "apk hanya dihapus pengguna masuk"
  on public.apk for delete
  using (auth.uid() is not null);

drop policy if exists "koleksi boleh dibaca siapa saja" on public.koleksi;
create policy "koleksi boleh dibaca siapa saja"
  on public.koleksi for select
  using (true);

drop policy if exists "koleksi hanya ditulis pengguna masuk" on public.koleksi;
create policy "koleksi hanya ditulis pengguna masuk"
  on public.koleksi for insert
  with check (auth.uid() is not null);

drop policy if exists "koleksi hanya diubah pengguna masuk" on public.koleksi;
create policy "koleksi hanya diubah pengguna masuk"
  on public.koleksi for update
  using (auth.uid() is not null)
  with check (auth.uid() is not null);

drop policy if exists "koleksi hanya dihapus pengguna masuk" on public.koleksi;
create policy "koleksi hanya dihapus pengguna masuk"
  on public.koleksi for delete
  using (auth.uid() is not null);

drop policy if exists "ulasan boleh dibaca siapa saja" on public.ulasan;
create policy "ulasan boleh dibaca siapa saja"
  on public.ulasan for select
  using (true);

drop policy if exists "ulasan hanya ditulis pengguna masuk" on public.ulasan;
create policy "ulasan hanya ditulis pengguna masuk"
  on public.ulasan for insert
  with check (auth.uid() is not null);

drop policy if exists "ulasan hanya diubah pengguna masuk" on public.ulasan;
create policy "ulasan hanya diubah pengguna masuk"
  on public.ulasan for update
  using (auth.uid() is not null)
  with check (auth.uid() is not null);

drop policy if exists "ulasan hanya dihapus pengguna masuk" on public.ulasan;
create policy "ulasan hanya dihapus pengguna masuk"
  on public.ulasan for delete
  using (auth.uid() is not null);
