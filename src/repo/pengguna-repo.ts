// Repository (lapisan akses data) Supabase untuk entitas pengguna:
// create, read, update, dan delete tabel pengguna. Skema Zod, tipe baris,
// dan helper bersama ada di baris-supabase.ts; pemetaan baris pengguna ke
// model aplikasi tinggal di berkas ini. Pembacaan memilih kolom secara
// eksplisit sesuai skemaBarisPengguna; hasil tulis tetap memakai select()
// bawaan setelah insert/update agar baris masukan yang dikirim tidak
// berubah.

import { log } from '../../shared_react_native/src/log/logger';
import type { PenggunaDummy } from '../dummy/pengguna-dummy';

import type { BarisPengguna, TabelPengguna } from './baris-supabase';
import {
  ambilBarisTunggal,
  ambilKlienDatabase,
  idUuidUntukInsert,
  saringBarisTervalidasi,
  tanganiGalatSupabase,
  validasiBarisPengguna,
} from './baris-supabase';

export function petakanBarisPengguna(baris: BarisPengguna): PenggunaDummy {
  const barisTervalidasi = validasiBarisPengguna(baris);
  const punyaBarisTervalidasi = barisTervalidasi !== undefined;
  const id = baris.id;
  const nama = baris.nama;
  const gambarMentah = baris.gambar;
  const gambar = gambarMentah ?? undefined;
  const bolehTambahApk = baris.boleh_tambah_apk;
  log.info({ id, nama, bolehTambahApk, punyaBarisTervalidasi });
  return { id, nama, gambar, bolehTambahApk };
}

export async function ambilSemuaPengguna(): Promise<PenggunaDummy[]> {
  const klien = ambilKlienDatabase('ambilSemuaPengguna');
  const hasil = await klien
    .from('pengguna')
    .select('id, nama, gambar, boleh_tambah_apk')
    .order('created_at');
  tanganiGalatSupabase(hasil.error, 'ambilSemuaPengguna', 'pengguna');
  const dataMentah: unknown = hasil.data;
  const daftarBaris = saringBarisTervalidasi<BarisPengguna>(
    dataMentah,
    validasiBarisPengguna,
    'pengguna'
  );
  const daftarPengguna = daftarBaris.map(petakanBarisPengguna);
  const jumlahPengguna = daftarPengguna.length;
  log.info({ jumlahPengguna });
  return daftarPengguna;
}

export async function ambilPenggunaBerdasarkanId(
  id: string
): Promise<PenggunaDummy> {
  const klien = ambilKlienDatabase('ambilPenggunaBerdasarkanId');
  const hasil = await klien
    .from('pengguna')
    .select('id, nama, gambar, boleh_tambah_apk')
    .eq('id', id)
    .maybeSingle();
  tanganiGalatSupabase(hasil.error, 'ambilPenggunaBerdasarkanId', 'pengguna');
  const dataMentah: unknown = hasil.data;
  const baris = ambilBarisTunggal<BarisPengguna>(
    dataMentah,
    validasiBarisPengguna,
    'pengguna',
    'ambilPenggunaBerdasarkanId'
  );
  const pengguna = petakanBarisPengguna(baris);
  log.info({ id });
  return pengguna;
}

export async function tambahPengguna(
  pengguna: PenggunaDummy
): Promise<PenggunaDummy> {
  const klien = ambilKlienDatabase('tambahPengguna');
  const id = pengguna.id;
  const idPengguna = idUuidUntukInsert(id);
  const nama = pengguna.nama;
  log.info({ id, nama });
  const gambarMentah = pengguna.gambar;
  const gambar = gambarMentah ?? null;
  const bolehTambahMentah = pengguna.bolehTambahApk;
  const bolehTambahApk = bolehTambahMentah ?? false;
  const barisMasuk: TabelPengguna['Insert'] = {
    id: idPengguna,
    nama,
    gambar,
    boleh_tambah_apk: bolehTambahApk,
  };
  const hasil = await klien
    .from('pengguna')
    .insert(barisMasuk)
    .select()
    .single();
  tanganiGalatSupabase(hasil.error, 'tambahPengguna', 'pengguna');
  const dataMentah: unknown = hasil.data;
  const baris = ambilBarisTunggal<BarisPengguna>(
    dataMentah,
    validasiBarisPengguna,
    'pengguna',
    'tambahPengguna'
  );
  return petakanBarisPengguna(baris);
}

export async function ubahPengguna(
  id: string,
  perubahan: Partial<PenggunaDummy>
): Promise<PenggunaDummy> {
  const klien = ambilKlienDatabase('ubahPengguna');
  const namaBaru = perubahan.nama;
  const punyaPerubahan = Object.keys(perubahan).length > 0;
  log.info({ id, namaBaru, punyaPerubahan });
  const barisUbah: TabelPengguna['Update'] = {};
  if (perubahan.nama !== undefined) {
    barisUbah.nama = perubahan.nama;
  }
  if (perubahan.gambar !== undefined) {
    barisUbah.gambar = perubahan.gambar;
  }
  if (perubahan.bolehTambahApk !== undefined) {
    barisUbah.boleh_tambah_apk = perubahan.bolehTambahApk;
  }
  const hasil = await klien
    .from('pengguna')
    .update(barisUbah)
    .eq('id', id)
    .select()
    .single();
  tanganiGalatSupabase(hasil.error, 'ubahPengguna', 'pengguna');
  const dataMentah: unknown = hasil.data;
  const baris = ambilBarisTunggal<BarisPengguna>(
    dataMentah,
    validasiBarisPengguna,
    'pengguna',
    'ubahPengguna'
  );
  return petakanBarisPengguna(baris);
}

export async function hapusPengguna(id: string): Promise<void> {
  const klien = ambilKlienDatabase('hapusPengguna');
  log.info({ id });
  const hasil = await klien.from('pengguna').delete().eq('id', id);
  tanganiGalatSupabase(hasil.error, 'hapusPengguna', 'pengguna');
  log.info({ id });
}
