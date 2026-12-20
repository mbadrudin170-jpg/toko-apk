// Repository (lapisan akses data) Supabase untuk entitas APK:
// create, read, update, dan delete tabel apk. Skema Zod, tipe baris,
// dan helper bersama ada di baris-supabase.ts; pemetaan baris APK ke
// model aplikasi tinggal di berkas ini. Pembacaan memilih kolom secara
// eksplisit sesuai skemaBarisApk; hasil tulis tetap memakai select()
// bawaan setelah insert/update agar baris masukan yang dikirim tidak
// berubah.

import { log } from '../../shared_react_native/src/log/logger';
import type { ApkDummy } from '../dummy/apk-dummy';

import type { BarisApk, TabelApk } from './baris-supabase';
import {
  ambilBarisTunggal,
  ambilKlienDatabase,
  idUuidUntukInsert,
  kolomBarisApk,
  saringBarisTervalidasi,
  tanganiGalatSupabase,
  validasiBarisApk,
} from './baris-supabase';

export function petakanBarisApk(baris: BarisApk): ApkDummy {
  const barisTervalidasi = validasiBarisApk(baris);
  const punyaBarisTervalidasi = barisTervalidasi !== undefined;
  const id = baris.id;
  const applicationId = baris.application_id;
  const nama = baris.nama;
  const subnama = baris.subnama;
  const logo = baris.logo;
  const urlApk = baris.url_apk;
  const ukuran = baris.ukuran;
  const tipeUkuran = baris.tipe_ukuran;
  const jumlahUnduhan = baris.jumlah_unduhan;
  const versi = baris.versi;
  const idPenambahMentah = baris.id_penambah;
  const idPenambah = idPenambahMentah ?? undefined;
  log.info({
    id,
    applicationId,
    ukuran,
    tipeUkuran,
    jumlahUnduhan,
    versi,
    punyaBarisTervalidasi,
  });
  return {
    id,
    idPenambah,
    applicationId,
    nama,
    subnama,
    logo,
    urlApk,
    ukuran,
    tipeUkuran,
    jumlahUnduhan,
    versi,
  };
}

export async function ambilSemuaApk(): Promise<ApkDummy[]> {
  const klien = ambilKlienDatabase('ambilSemuaApk');
  const hasil = await klien
    .from('apk')
    .select(kolomBarisApk)
    .order('created_at');
  tanganiGalatSupabase(hasil.error, 'ambilSemuaApk', 'apk');
  const dataMentah: unknown = hasil.data;
  log.debug({
    namaOperasi: 'ambilSemuaApk',
    namaEntitas: 'apk',
    dataMentah,
  });
  const daftarBaris = saringBarisTervalidasi<BarisApk>(
    dataMentah,
    validasiBarisApk,
    'apk'
  );
  log.debug({
    namaOperasi: 'ambilSemuaApk',
    namaEntitas: 'apk',
    jumlahBarisValid: daftarBaris.length,
    daftarBaris,
  });
  const daftarApk = daftarBaris.map(petakanBarisApk);
  log.debug({
    namaOperasi: 'ambilSemuaApk',
    namaEntitas: 'apk',
    jumlahDaftarApk: daftarApk.length,
    daftarApk,
  });
  return daftarApk;
}

export async function ambilApkBerdasarkanId(id: string): Promise<ApkDummy> {
  const klien = ambilKlienDatabase('ambilApkBerdasarkanId');
  const hasil = await klien
    .from('apk')
    .select(kolomBarisApk)
    .eq('id', id)
    .maybeSingle();
  tanganiGalatSupabase(hasil.error, 'ambilApkBerdasarkanId', 'apk');
  const dataMentah: unknown = hasil.data;
  const baris = ambilBarisTunggal<BarisApk>(
    dataMentah,
    validasiBarisApk,
    'apk',
    'ambilApkBerdasarkanId'
  );
  const apk = petakanBarisApk(baris);
  return apk;
}

export async function tambahApk(apk: ApkDummy): Promise<void> {
  const klien = ambilKlienDatabase('tambahApk');
  const id = apk.id;
  const idApk = idUuidUntukInsert(id);
  const idPenambahMentah = apk.idPenambah;
  const idPenambah = idPenambahMentah ?? null;
  const applicationId = apk.applicationId;
  log.info({ id, applicationId, idPenambah });
  const barisMasuk: TabelApk['Insert'] = {
    id: idApk,
    id_penambah: idPenambah,
    application_id: applicationId,
    nama: apk.nama,
    subnama: apk.subnama,
    logo: apk.logo,
    url_apk: apk.urlApk,
    ukuran: apk.ukuran,
    tipe_ukuran: apk.tipeUkuran,
    versi: apk.versi,
  };
  const hasil = await klien.from('apk').insert(barisMasuk).select().single();
  tanganiGalatSupabase(hasil.error, 'tambahApk', 'apk');
  log.debug({ operasi: 'tambahApk', id: idApk, applicationId });
}

export async function ubahApk(
  id: string,
  perubahan: Partial<ApkDummy>
): Promise<void> {
  const klien = ambilKlienDatabase('ubahApk');
  const applicationIdBaru = perubahan.applicationId;
  const punyaPerubahan = Object.keys(perubahan).length > 0;
  log.info({ id, applicationIdBaru, punyaPerubahan });
  const barisUbah: TabelApk['Update'] = {};
  if (perubahan.idPenambah !== undefined) {
    barisUbah.id_penambah = perubahan.idPenambah;
  }
  if (perubahan.applicationId !== undefined) {
    barisUbah.application_id = perubahan.applicationId;
  }
  if (perubahan.nama !== undefined) {
    barisUbah.nama = perubahan.nama;
  }
  if (perubahan.subnama !== undefined) {
    barisUbah.subnama = perubahan.subnama;
  }
  if (perubahan.logo !== undefined) {
    barisUbah.logo = perubahan.logo;
  }
  if (perubahan.urlApk !== undefined) {
    barisUbah.url_apk = perubahan.urlApk;
  }
  if (perubahan.ukuran !== undefined) {
    barisUbah.ukuran = perubahan.ukuran;
  }
  if (perubahan.tipeUkuran !== undefined) {
    barisUbah.tipe_ukuran = perubahan.tipeUkuran;
  }
  if (perubahan.versi !== undefined) {
    barisUbah.versi = perubahan.versi;
  }
  const hasil = await klien
    .from('apk')
    .update(barisUbah)
    .eq('id', id)
    .select()
    .single();
  tanganiGalatSupabase(hasil.error, 'ubahApk', 'apk');
  log.debug({ operasi: 'ubahApk', id, punyaPerubahan });
}

export async function hapusApk(id: string): Promise<void> {
  const klien = ambilKlienDatabase('hapusApk');
  log.info({ id });
  const hasil = await klien.from('apk').delete().eq('id', id);
  tanganiGalatSupabase(hasil.error, 'hapusApk', 'apk');
  log.info({ id });
}

export async function catatUnduhan(id: string): Promise<void> {
  const klien = ambilKlienDatabase('catatUnduhan');
  log.info({ id });
  // Increment atomik via raw SQL fragment. Tipe PostgREST tidak terekspos
  // pada klien generik, gunakan helper internal.
  const rawIncrement = buatRawIncrement(klien, 'jumlah_unduhan + 1');
  const hasil = await klien
    .from('apk')
    .update({ jumlah_unduhan: rawIncrement })
    .eq('id', id)
    .select()
    .single();
  tanganiGalatSupabase(hasil.error, 'catatUnduhan', 'apk');
  log.debug({ operasi: 'catatUnduhan', id });
}

/**
 * Helper untuk membuat raw SQL fragment increment.
 * Dipisahkan untuk memisahkan penggunaan `any` dari logika bisnis.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function buatRawIncrement(klien: any, ekspresi: string): number {
  // eslint-disable-next-line @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/consistent-type-assertions
  return klien.raw(ekspresi) as number;
}
