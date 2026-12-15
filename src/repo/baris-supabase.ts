// Berkas bersama untuk lapisan data Supabase: skema Zod dan tipe baris
// serta tabel database, pembaca hasil validasi, serta helper klien dan
// galat yang dipakai keempat berkas repo per entitas. Pemetaan baris ke
// model aplikasi per entitas tinggal di berkas repo entitasnya masing-masing
// (apk-repo.ts, pengguna-repo.ts, koleksi-repo.ts, ulasan-repo.ts).

import type { SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';

import { log } from '../../shared_react_native/src/log/logger';
import { TipeUkuran } from '../dummy/apk-dummy';
import { klienSupabase } from '../lib/supabase';

// Tipe baris diturunkan dari skema Zod lewat z.infer di bagian skema
// berkas ini, agar bentuk baris database hanya mempunyai satu sumber
// kebenaran yaitu skema validasinya.

export type TabelPengguna = {
  Row: BarisPengguna;
  Insert: {
    id?: string;
    nama: string;
    gambar?: string | null;
    boleh_tambah_apk?: boolean;
  };
  Update: {
    nama?: string;
    gambar?: string | null;
    boleh_tambah_apk?: boolean;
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
  const supabaseSiap = klien !== null;
  log.info({ namaOperasi, supabaseSiap });
  if (!supabaseSiap) {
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

export function validasiBarisPengguna(
  nilai: unknown
): BarisPengguna | undefined {
  const hasil = skemaBarisPengguna.safeParse(nilai);
  return hasil.success ? hasil.data : undefined;
}

export function validasiBarisApk(nilai: unknown): BarisApk | undefined {
  const hasil = skemaBarisApk.safeParse(nilai);
  return hasil.success ? hasil.data : undefined;
}

export function validasiBarisKoleksi(nilai: unknown): BarisKoleksi | undefined {
  const hasil = skemaBarisKoleksi.safeParse(nilai);
  return hasil.success ? hasil.data : undefined;
}

export function validasiBarisUlasan(nilai: unknown): BarisUlasan | undefined {
  const hasil = skemaBarisUlasan.safeParse(nilai);
  return hasil.success ? hasil.data : undefined;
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
  const hasil: Baris[] = [];
  for (const barisMentah of daftarMentah) {
    const barisValid = validasiBaris(barisMentah);
    if (barisValid === undefined) {
      log.warn({ namaEntitas });
      continue;
    }
    hasil.push(barisValid);
  }
  const jumlahHasil = hasil.length;
  const jumlahMentah = daftarMentah.length;
  log.info({ namaEntitas, jumlahMentah, jumlahHasil });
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
