// Repository (lapisan akses data) Supabase untuk entitas ulasan:
// create, read, update, dan delete tabel ulasan. Skema Zod, tipe baris,
// dan helper bersama ada di baris-supabase.ts; pemetaan baris ulasan ke
// model aplikasi tinggal di berkas ini. Pembacaan memilih kolom secara
// eksplisit sesuai skemaBarisUlasan; hasil tulis tetap memakai select()
// bawaan setelah insert/update agar baris masukan yang dikirim tidak
// berubah.

import { log } from '../../shared_react_native/src/log/logger';
import type { UlasanDummy } from '../dummy/ulasan-dummy';

import type { BarisUlasan, TabelUlasan } from './baris-supabase';
import {
  ambilBarisTunggal,
  ambilKlienDatabase,
  idUuidUntukInsert,
  saringBarisTervalidasi,
  tanganiGalatSupabase,
  validasiBarisUlasan,
} from './baris-supabase';

export function petakanBarisUlasan(baris: BarisUlasan): UlasanDummy {
  const barisTervalidasi = validasiBarisUlasan(baris);
  const punyaBarisTervalidasi = barisTervalidasi !== undefined;
  const id = baris.id;
  const idPengguna = baris.id_pengguna;
  const idApk = baris.id_apk;
  const ulasan = baris.ulasan;
  const bintang = baris.bintang;
  log.info({ id, idPengguna, idApk, bintang, punyaBarisTervalidasi });
  return { id, idPengguna, idApk, ulasan, bintang };
}

function bangunBarisUlasanLengkap(ulasan: UlasanDummy): TabelUlasan['Insert'] {
  const id = ulasan.id;
  const idUlasan = idUuidUntukInsert(id);
  const baris: TabelUlasan['Insert'] = {
    id: idUlasan,
    id_pengguna: ulasan.idPengguna,
    id_apk: ulasan.idApk,
    ulasan: ulasan.ulasan,
    bintang: ulasan.bintang,
  };
  return baris;
}

export async function ambilSemuaUlasan(): Promise<UlasanDummy[]> {
  const klien = ambilKlienDatabase('ambilSemuaUlasan');
  const hasil = await klien
    .from('ulasan')
    .select('id, id_pengguna, id_apk, ulasan, bintang')
    .order('created_at');
  tanganiGalatSupabase(hasil.error, 'ambilSemuaUlasan', 'ulasan');
  const dataMentah: unknown = hasil.data;
  const daftarBaris = saringBarisTervalidasi<BarisUlasan>(
    dataMentah,
    validasiBarisUlasan,
    'ulasan'
  );
  const daftarUlasan = daftarBaris.map(petakanBarisUlasan);
  const jumlahUlasan = daftarUlasan.length;
  log.info({ jumlahUlasan });
  return daftarUlasan;
}

export async function ambilUlasanBerdasarkanIdApk(
  idApk: string
): Promise<UlasanDummy[]> {
  const klien = ambilKlienDatabase('ambilUlasanBerdasarkanIdApk');
  const hasil = await klien
    .from('ulasan')
    .select('id, id_pengguna, id_apk, ulasan, bintang')
    .eq('id_apk', idApk)
    .order('created_at');
  tanganiGalatSupabase(hasil.error, 'ambilUlasanBerdasarkanIdApk', 'ulasan');
  const dataMentah: unknown = hasil.data;
  const daftarBaris = saringBarisTervalidasi<BarisUlasan>(
    dataMentah,
    validasiBarisUlasan,
    'ulasan'
  );
  const daftarUlasan = daftarBaris.map(petakanBarisUlasan);
  const jumlahUlasan = daftarUlasan.length;
  log.info({ idApk, jumlahUlasan });
  return daftarUlasan;
}

export async function tambahUlasan(ulasan: UlasanDummy): Promise<UlasanDummy> {
  const klien = ambilKlienDatabase('tambahUlasan');
  const barisMasuk = bangunBarisUlasanLengkap(ulasan);
  const idApk = ulasan.idApk;
  const idPengguna = ulasan.idPengguna;
  const bintang = ulasan.bintang;
  log.info({ idApk, idPengguna, bintang });
  const hasil = await klien.from('ulasan').insert(barisMasuk).select().single();
  tanganiGalatSupabase(hasil.error, 'tambahUlasan', 'ulasan');
  const dataMentah: unknown = hasil.data;
  const baris = ambilBarisTunggal<BarisUlasan>(
    dataMentah,
    validasiBarisUlasan,
    'ulasan',
    'tambahUlasan'
  );
  return petakanBarisUlasan(baris);
}

export async function ubahUlasan(
  id: string,
  perubahan: Partial<UlasanDummy>
): Promise<UlasanDummy> {
  const klien = ambilKlienDatabase('ubahUlasan');
  const idPenggunaBaru = perubahan.idPengguna;
  const bintangBaru = perubahan.bintang;
  const punyaPerubahan = Object.keys(perubahan).length > 0;
  log.info({ id, idPenggunaBaru, bintangBaru, punyaPerubahan });
  const barisUbah: TabelUlasan['Update'] = {};
  if (perubahan.idPengguna !== undefined) {
    barisUbah.id_pengguna = perubahan.idPengguna;
  }
  if (perubahan.idApk !== undefined) {
    barisUbah.id_apk = perubahan.idApk;
  }
  if (perubahan.ulasan !== undefined) {
    barisUbah.ulasan = perubahan.ulasan;
  }
  if (perubahan.bintang !== undefined) {
    barisUbah.bintang = perubahan.bintang;
  }
  const hasil = await klien
    .from('ulasan')
    .update(barisUbah)
    .eq('id', id)
    .select()
    .single();
  tanganiGalatSupabase(hasil.error, 'ubahUlasan', 'ulasan');
  const dataMentah: unknown = hasil.data;
  const baris = ambilBarisTunggal<BarisUlasan>(
    dataMentah,
    validasiBarisUlasan,
    'ulasan',
    'ubahUlasan'
  );
  return petakanBarisUlasan(baris);
}

export async function hapusUlasan(id: string): Promise<void> {
  const klien = ambilKlienDatabase('hapusUlasan');
  log.info({ id });
  const hasil = await klien.from('ulasan').delete().eq('id', id);
  tanganiGalatSupabase(hasil.error, 'hapusUlasan', 'ulasan');
  log.info({ id });
}
