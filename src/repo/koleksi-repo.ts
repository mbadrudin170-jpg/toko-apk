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

const KOLOM_KOLEKSI = 'id, id_apk, gambar, nomor';

export function petakanBarisKoleksi(baris: BarisKoleksi): KoleksiDummy {
  const { id, id_apk, gambar, nomor } = baris;
  log.debug({ id, idApk: id_apk, nomor });
  return { id, idApk: id_apk, gambar, nomor };
}

function bangunBarisKoleksiLengkap(
  koleksi: KoleksiDummy
): TabelKoleksi['Insert'] {
  const idKoleksi = idUuidUntukInsert(koleksi.id);
  return {
    id: idKoleksi,
    id_apk: koleksi.idApk,
    gambar: koleksi.gambar,
    nomor: koleksi.nomor,
  };
}

async function ambilBarisKoleksiDariSupabase(
  idApk: string | null,
  namaOperasi: string
): Promise<KoleksiDummy[]> {
  const klien = ambilKlienDatabase(namaOperasi);
  log.debug({ operasi: namaOperasi, idApk });

  let query = klien.from('koleksi').select(KOLOM_KOLEKSI).order('nomor');
  if (idApk !== null) {
    query = query.eq('id_apk', idApk);
  }

  const hasil = await query;
  tanganiGalatSupabase(hasil.error, namaOperasi, 'koleksi');

  const dataMentah: unknown = hasil.data;
  const jumlahDataMentah = Array.isArray(dataMentah) ? dataMentah.length : 0;
  log.debug({ operasi: namaOperasi, idApk, jumlahDataMentah });

  const daftarBaris = saringBarisTervalidasi<BarisKoleksi>(
    dataMentah,
    validasiBarisKoleksi,
    'koleksi'
  );
  const daftarKoleksi = daftarBaris.map(petakanBarisKoleksi);
  const jumlahKoleksi = daftarKoleksi.length;
  log.info({ operasi: namaOperasi, idApk, jumlahKoleksi });

  return daftarKoleksi;
}

export async function ambilSemuaKoleksi(): Promise<KoleksiDummy[]> {
  return ambilBarisKoleksiDariSupabase(null, 'ambilSemuaKoleksi');
}

export async function ambilKoleksiBerdasarkanIdApk(
  idApk: string
): Promise<KoleksiDummy[]> {
  return ambilBarisKoleksiDariSupabase(idApk, 'ambilKoleksiBerdasarkanIdApk');
}

export async function tambahKoleksi(
  koleksi: KoleksiDummy
): Promise<KoleksiDummy> {
  const klien = ambilKlienDatabase('tambahKoleksi');
  const barisMasuk = bangunBarisKoleksiLengkap(koleksi);
  const { idApk, nomor } = koleksi;
  log.info({ idApk, nomor });

  const hasil = await klien
    .from('koleksi')
    .insert(barisMasuk)
    .select()
    .single();
  tanganiGalatSupabase(hasil.error, 'tambahKoleksi', 'koleksi');

  const baris = ambilBarisTunggal<BarisKoleksi>(
    hasil.data,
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
  const { idApk: idApkBaru, nomor: nomorBaru } = perubahan;
  const punyaPerubahan = Object.keys(perubahan).length > 0;
  log.debug({ id, idApkBaru, nomorBaru, punyaPerubahan });

  if (!punyaPerubahan) {
    const pesanKesalahan = `Tidak ada perubahan yang dikirim untuk koleksi id ${id}.`;
    log.warn({ id, pesanKesalahan });
    throw new Error(pesanKesalahan);
  }

  const barisUbah: TabelKoleksi['Update'] = {};
  if (perubahan.idApk !== undefined) barisUbah.id_apk = perubahan.idApk;
  if (perubahan.gambar !== undefined) barisUbah.gambar = perubahan.gambar;
  if (perubahan.nomor !== undefined) barisUbah.nomor = perubahan.nomor;

  const hasil = await klien
    .from('koleksi')
    .update(barisUbah)
    .eq('id', id)
    .select()
    .single();
  tanganiGalatSupabase(hasil.error, 'ubahKoleksi', 'koleksi');

  const baris = ambilBarisTunggal<BarisKoleksi>(
    hasil.data,
    validasiBarisKoleksi,
    'koleksi',
    'ubahKoleksi'
  );
  return petakanBarisKoleksi(baris);
}

export async function hapusKoleksi(id: string): Promise<void> {
  const klien = ambilKlienDatabase('hapusKoleksi');
  log.debug({ id });

  const hasil = await klien.from('koleksi').delete().eq('id', id);
  tanganiGalatSupabase(hasil.error, 'hapusKoleksi', 'koleksi');

  log.info({ id, operasi: 'hapusKoleksi', berhasil: true });
}
