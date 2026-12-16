// Repository (lapisan akses data) Supabase untuk entitas koleksi:
// create, read, update, dan delete tabel koleksi. Skema Zod, tipe baris,
// dan helper bersama ada di baris-supabase.ts; pemetaan baris koleksi ke
// model aplikasi tinggal di berkas ini. Pembacaan memilih kolom secara
// eksplisit sesuai skemaBarisKoleksi; hasil tulis tetap memakai select()
// bawaan setelah insert/update agar baris masukan yang dikirim tidak
// berubah.

import { log } from '../../shared_react_native/src/log/logger';
import type { KoleksiDummy } from '../dummy/koleksi-dummy';

import type { BarisKoleksi, TabelKoleksi } from './baris-supabase';
import {
  ambilBarisTunggal,
  ambilKlienDatabase,
  idUuidUntukInsert,
  saringBarisTervalidasi,
  tanganiGalatSupabase,
  validasiBarisKoleksi,
} from './baris-supabase';

export function petakanBarisKoleksi(baris: BarisKoleksi): KoleksiDummy {
  const barisTervalidasi = validasiBarisKoleksi(baris);
  const punyaBarisTervalidasi = barisTervalidasi !== undefined;
  const id = baris.id;
  const idApk = baris.id_apk;
  const gambar = baris.gambar;
  const nomor = baris.nomor;
  log.info({ id, idApk, nomor, punyaBarisTervalidasi });
  return { id, idApk, gambar, nomor };
}

function bangunBarisKoleksiLengkap(
  koleksi: KoleksiDummy
): TabelKoleksi['Insert'] {
  const id = koleksi.id;
  const idKoleksi = idUuidUntukInsert(id);
  const baris: TabelKoleksi['Insert'] = {
    id: idKoleksi,
    id_apk: koleksi.idApk,
    gambar: koleksi.gambar,
    nomor: koleksi.nomor,
  };
  return baris;
}

export async function ambilSemuaKoleksi(): Promise<KoleksiDummy[]> {
  const klien = ambilKlienDatabase('ambilSemuaKoleksi');
  log.debug({ operasi: 'ambilSemuaKoleksi' });
  const hasil = await klien
    .from('koleksi')
    .select('id, id_apk, gambar, nomor')
    .order('nomor');
  tanganiGalatSupabase(hasil.error, 'ambilSemuaKoleksi', 'koleksi');
  const dataMentah: unknown = hasil.data;
  const jumlahDataMentah = Array.isArray(dataMentah) ? dataMentah.length : 0;
  log.debug({
    operasi: 'ambilSemuaKoleksi',
    jumlahDataMentah,
  });
  const daftarBaris = saringBarisTervalidasi<BarisKoleksi>(
    dataMentah,
    validasiBarisKoleksi,
    'koleksi'
  );
  const daftarKoleksi = daftarBaris.map(petakanBarisKoleksi);
  const jumlahKoleksi = daftarKoleksi.length;
  log.info({ jumlahKoleksi });
  log.debug({ jumlahKoleksi });
  return daftarKoleksi;
}

export async function ambilKoleksiBerdasarkanIdApk(
  idApk: string
): Promise<KoleksiDummy[]> {
  const klien = ambilKlienDatabase('ambilKoleksiBerdasarkanIdApk');
  log.debug({
    operasi: 'ambilKoleksiBerdasarkanIdApk',
    idApk,
  });
  const hasil = await klien
    .from('koleksi')
    .select('id, id_apk, gambar, nomor')
    .eq('id_apk', idApk)
    .order('nomor');
  tanganiGalatSupabase(hasil.error, 'ambilKoleksiBerdasarkanIdApk', 'koleksi');
  const dataMentah: unknown = hasil.data;
  const jumlahDataMentah = Array.isArray(dataMentah) ? dataMentah.length : 0;
  log.debug({
    operasi: 'ambilKoleksiBerdasarkanIdApk',
    idApk,
    jumlahDataMentah,
  });
  const daftarBaris = saringBarisTervalidasi<BarisKoleksi>(
    dataMentah,
    validasiBarisKoleksi,
    'koleksi'
  );
  const daftarKoleksi = daftarBaris.map(petakanBarisKoleksi);
  const jumlahKoleksi = daftarKoleksi.length;
  log.info({ idApk, jumlahKoleksi });
  log.debug({ idApk, jumlahKoleksi });
  return daftarKoleksi;
}

export async function tambahKoleksi(
  koleksi: KoleksiDummy
): Promise<KoleksiDummy> {
  const klien = ambilKlienDatabase('tambahKoleksi');
  const barisMasuk = bangunBarisKoleksiLengkap(koleksi);
  const idApk = koleksi.idApk;
  const nomor = koleksi.nomor;
  log.info({ idApk, nomor });
  log.debug({ idApk, nomor });
  const hasil = await klien
    .from('koleksi')
    .insert(barisMasuk)
    .select()
    .single();
  tanganiGalatSupabase(hasil.error, 'tambahKoleksi', 'koleksi');
  const dataMentah: unknown = hasil.data;
  const baris = ambilBarisTunggal<BarisKoleksi>(
    dataMentah,
    validasiBarisKoleksi,
    'koleksi',
    'tambahKoleksi'
  );
  return petakanBarisKoleksi(baris);
}

export async function ubahKoleksi(
  id: string,
  perubahan: Partial<KoleksiDummy>
): Promise<KoleksiDummy> {
  const klien = ambilKlienDatabase('ubahKoleksi');
  const idApkBaru = perubahan.idApk;
  const nomorBaru = perubahan.nomor;
  const punyaPerubahan = Object.keys(perubahan).length > 0;
  log.info({ id, idApkBaru, nomorBaru, punyaPerubahan });
  log.debug({ id, idApkBaru, nomorBaru, punyaPerubahan });
  const barisUbah: TabelKoleksi['Update'] = {};
  if (perubahan.idApk !== undefined) {
    barisUbah.id_apk = perubahan.idApk;
  }
  if (perubahan.gambar !== undefined) {
    barisUbah.gambar = perubahan.gambar;
  }
  if (perubahan.nomor !== undefined) {
    barisUbah.nomor = perubahan.nomor;
  }
  const hasil = await klien
    .from('koleksi')
    .update(barisUbah)
    .eq('id', id)
    .select()
    .single();
  tanganiGalatSupabase(hasil.error, 'ubahKoleksi', 'koleksi');
  const dataMentah: unknown = hasil.data;
  const baris = ambilBarisTunggal<BarisKoleksi>(
    dataMentah,
    validasiBarisKoleksi,
    'koleksi',
    'ubahKoleksi'
  );
  return petakanBarisKoleksi(baris);
}

export async function hapusKoleksi(id: string): Promise<void> {
  const klien = ambilKlienDatabase('hapusKoleksi');
  log.info({ id });
  log.debug({ id });
  const hasil = await klien.from('koleksi').delete().eq('id', id);
  tanganiGalatSupabase(hasil.error, 'hapusKoleksi', 'koleksi');
  log.info({ id });
  log.debug({ id });
}
