// Berkas bersama untuk lapisan data Supabase: skema Zod dan tipe baris
// serta tabel database, pembaca hasil validasi, serta helper klien dan
// galat yang dipakai keempat berkas repo per entitas. Pemetaan baris ke
// model aplikasi per entitas tinggal di berkas repo entitasnya masing-masing
// (apk-repo.ts, pengguna-repo.ts, koleksi-repo.ts, ulasan-repo.ts).
//
// Catatan: tipe Tabel* di bawah ditulis secara manual dan harus selaras dengan
// skema Zod di atasnya. Jika skema berubah, periksa apakah TabelInsert/TabelUpdate
// masih mencakup field yang sama agar keamanan tipe tidak tertinggal.

import type { SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';

import { log } from '../../shared_react_native/src/log/logger';
import { TipeUkuran } from '../dummy/apk-dummy';
import { klienSupabase } from '../lib/supabase';

// Tipe baris diturunkan dari skema Zod lewat z.infer agar bentuk baris database
// hanya mempunyai satu sumber kebenaran yaitu skema validasinya.

export type TabelPengguna = {
  Row: BarisPengguna;
  Insert: {
    id?: string;
    nama: string;
    gambar?: string | null;
  };
  Update: {
    nama?: string;
    gambar?: string | null;
  };
  Relationships: [];
};

export type TabelApk = {
  Row: BarisApk;
  Insert: {
    id?: string;
    id_penambah?: string | null;
    application_id: string;
    nama: string;
    subnama?: string;
    logo?: string;
    url_apk?: string;
    ukuran: number;
    tipe_ukuran: TipeUkuran;
    jumlah_unduhan?: number;
    versi?: string | null;
  };
  Update: {
    id_penambah?: string | null;
    application_id?: string;
    nama?: string;
    subnama?: string;
    logo?: string;
    url_apk?: string;
    ukuran?: number;
    tipe_ukuran?: TipeUkuran;
    jumlah_unduhan?: number;
    versi?: string | null;
  };
  Relationships: [];
};

export type TabelKoleksi = {
  Row: BarisKoleksi;
  Insert: {
    id?: string;
    id_apk: string;
    gambar?: string;
    nomor: number;
  };
  Update: {
    id_apk?: string;
    gambar?: string;
    nomor?: number;
  };
  Relationships: [];
};

export type TabelUlasan = {
  Row: BarisUlasan;
  Insert: {
    id?: string;
    id_pengguna: string;
    id_apk: string;
    ulasan?: string;
    bintang: number;
  };
  Update: {
    id_pengguna?: string;
    id_apk?: string;
    ulasan?: string;
    bintang?: number;
  };
  Relationships: [];
};

export type DatabaseTokoApk = {
  public: {
    Tables: {
      pengguna: TabelPengguna;
      apk: TabelApk;
      koleksi: TabelKoleksi;
      ulasan: TabelUlasan;
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
  };
};

export type KlienDatabase = SupabaseClient<DatabaseTokoApk>;

const PESAN_BELUM_DIKONFIGURASI =
  'Supabase belum dikonfigurasi. Isi EXPO_PUBLIC_SUPABASE_URL dan EXPO_PUBLIC_SUPABASE_ANON_KEY lalu build ulang aplikasi.';

export function ambilKlienDatabase(namaOperasi: string): KlienDatabase {
  const klien = klienSupabase;
  log.info({ namaOperasi, supabaseSiap: klien !== null });
  if (klien === null) {
    throw new Error(PESAN_BELUM_DIKONFIGURASI);
  }
  return klien;
}

const polaUuidV4 =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function idUuidUntukInsert(id: string): string | undefined {
  const bentukUuidSah = polaUuidV4.test(id);
  const idSiapInsert = bentukUuidSah ? id : undefined;
  log.info({ id, bentukUuidSah, idSiapInsert });
  return idSiapInsert;
}

export const skemaBarisPengguna = z.object({
  id: z.string().min(1),
  nama: z.string().min(1),
  gambar: z.string().nullable(),
  boleh_tambah_apk: z.boolean(),
});

export const skemaBarisApk = z.object({
  id: z.string().min(1),
  id_penambah: z.string().nullable(),
  application_id: z.string().min(1),
  nama: z.string().min(1),
  subnama: z.string(),
  logo: z.string(),
  url_apk: z.string(),
  ukuran: z.number().nonnegative(),
  tipe_ukuran: z.enum(TipeUkuran),
  jumlah_unduhan: z.number().nonnegative(),
  versi: z.string().nullable().optional(),
});

// Daftar kolom dipilih dari kunci skema agar permintaan dan skema
// tidak berubah tidak sinkron.
export const kolomBarisApk = Object.keys(skemaBarisApk.shape).join(', ');

export const skemaBarisKoleksi = z.object({
  id: z.string().min(1),
  id_apk: z.string().min(1),
  gambar: z.string(),
  nomor: z.number(),
});

export const skemaBarisUlasan = z.object({
  id: z.string().min(1),
  id_pengguna: z.string().min(1),
  id_apk: z.string().min(1),
  ulasan: z.string(),
  bintang: z.number(),
});

export type BarisPengguna = z.infer<typeof skemaBarisPengguna>;

export type BarisApk = z.infer<typeof skemaBarisApk>;

export type BarisKoleksi = z.infer<typeof skemaBarisKoleksi>;

export type BarisUlasan = z.infer<typeof skemaBarisUlasan>;

/**
 * Validasi satu baris data mentah terhadap skema Zod entitas.
 *
 * @param skema - skema Zod yang menjadi sumber kebenaran bentuk baris
 * @param nilai - data mentah dari Supabase yang akan divalidasi
 * @returns baris yang tervalidasi, atau undefined bila data tidak cocok skema
 */
function validasiBarisDenganSkema<Baris>(
  skema: z.ZodType<Baris>,
  nilai: unknown
): Baris | undefined {
  const hasil = skema.safeParse(nilai);
  return hasil.success ? hasil.data : undefined;
}

/**
 * Validasi baris pengguna. Delegasi ke validasiBarisDenganSkema untuk
 * menjaga satu sumber kebenaran logika safeParse sambil tetap mengekspos
 * tipe kembali BarisPengguna untuk pemanggil.
 */
export function validasiBarisPengguna(
  nilai: unknown
): BarisPengguna | undefined {
  return validasiBarisDenganSkema(skemaBarisPengguna, nilai);
}

/**
 * Validasi baris APK. Delegasi ke validasiBarisDenganSkema untuk
 * menjaga satu sumber kebenaran logika safeParse sambil tetap mengekspos
 * tipe kembali BarisApk untuk pemanggil.
 */
export function validasiBarisApk(nilai: unknown): BarisApk | undefined {
  return validasiBarisDenganSkema(skemaBarisApk, nilai);
}

/**
 * Validasi baris koleksi. Delegasi ke validasiBarisDenganSkema untuk
 * menjaga satu sumber kebenaran logika safeParse sambil tetap mengekspos
 * tipe kembali BarisKoleksi untuk pemanggil.
 */
export function validasiBarisKoleksi(nilai: unknown): BarisKoleksi | undefined {
  return validasiBarisDenganSkema(skemaBarisKoleksi, nilai);
}

/**
 * Validasi baris ulasan. Delegasi ke validasiBarisDenganSkema untuk
 * menjaga satu sumber kebenaran logika safeParse sambil tetap mengekspos
 * tipe kembali BarisUlasan untuk pemanggil.
 */
export function validasiBarisUlasan(nilai: unknown): BarisUlasan | undefined {
  return validasiBarisDenganSkema(skemaBarisUlasan, nilai);
}

export function saringBarisTervalidasi<Baris>(
  daftarMentah: unknown,
  validasiBaris: (nilai: unknown) => Baris | undefined,
  namaEntitas: string
): Baris[] {
  if (!Array.isArray(daftarMentah)) {
    const pesanKesalahan = `Respons ${namaEntitas} dari Supabase bukan daftar baris.`;
    log.error({ namaEntitas, pesanKesalahan });
    throw new Error(pesanKesalahan);
  }
  const daftarMentahArray = daftarMentah as unknown[];
  const hasil: Baris[] = [];
  let jumlahTidakValid = 0;
  log.debug({
    namaEntitas,
    jumlahBarisMentah: daftarMentahArray.length,
    daftarMentah: daftarMentahArray,
  });
  for (
    let indeksBaris = 0;
    indeksBaris < daftarMentahArray.length;
    indeksBaris += 1
  ) {
    const barisMentah = daftarMentahArray[indeksBaris];
    const barisValid = validasiBaris(barisMentah);
    log.debug({
      namaEntitas,
      indeksBaris,
      barisMentah,
      barisValid,
      valid: barisValid !== undefined,
    });
    if (barisValid === undefined) {
      jumlahTidakValid += 1;
      log.warn({ namaEntitas, indeksBaris });
      continue;
    }
    hasil.push(barisValid);
  }
  const jumlahHasil = hasil.length;
  const jumlahMentah = daftarMentahArray.length;
  log.info({ namaEntitas, jumlahMentah, jumlahHasil, jumlahTidakValid });
  log.debug({
    namaEntitas,
    jumlahMentah,
    jumlahHasil,
    jumlahTidakValid,
    hasil,
  });
  return hasil;
}

export function ambilBarisTunggal<Baris>(
  dataMentah: unknown,
  validasiBaris: (nilai: unknown) => Baris | undefined,
  namaEntitas: string,
  namaOperasi: string
): Baris {
  const barisValid = validasiBaris(dataMentah);
  const punyaBaris = barisValid !== undefined;
  log.info({ namaOperasi, namaEntitas, punyaBaris });
  if (!punyaBaris) {
    const pesanKesalahan = `Baris ${namaEntitas} hasil ${namaOperasi} tidak valid.`;
    log.error({ namaOperasi, namaEntitas, pesanKesalahan });
    throw new Error(pesanKesalahan);
  }
  return barisValid;
}

export function tanganiGalatSupabase(
  galat: { message: string } | null,
  namaOperasi: string,
  namaEntitas: string
): void {
  if (galat === null) {
    log.info({ namaOperasi, namaEntitas });
    return;
  }
  const pesanKesalahan = galat.message;
  log.error({ namaOperasi, namaEntitas, pesanKesalahan });
  throw new Error(pesanKesalahan);
}
