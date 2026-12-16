-- Tabel pengguna: jalankan seluruh berkas ini sekali di Supabase
-- Dashboard -> SQL Editor pada proyek yang URL dan anon key-nya sudah
-- terisi di `.env` / GitHub Variables, bila tabel pengguna belum ada
-- (galat "Could not find the table 'public.pengguna' in the schema cache").
-- Isinya diambil persis dari supabase/schema.sql.
--
-- RLS (Row Level Security): keamanan baris per baris di sisi database.
-- Kebijakan di bawah bersifat aplikasi pribadi: siapa pun yang memegang
-- anon key boleh membaca tabel ini, dan hanya pengguna yang sudah masuk
-- (auth.uid() tidak null) yang boleh menulis, mengubah, atau menghapus.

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
  url_profil text not null default '',
  boleh_tambah_apk boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_pengguna_updated_at on public.pengguna;
create trigger trg_pengguna_updated_at
  before update on public.pengguna
  for each row execute function public.set_updated_at();

alter table public.pengguna enable row level security;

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

-- Muat ulang daftar tabel pada PostgREST agar tabel yang baru dibuat
-- langsung dikenal API tanpa menunggu.
notify pgrst, 'reload schema';

-- Kolom URL profil untuk pangkalan data lama yang tabel pengguna-nya sudah
-- dibuat sebelum kolom ini ada; baris lama mendapat URL kosong.
alter table public.pengguna add column if not exists url_profil text not null default '';
