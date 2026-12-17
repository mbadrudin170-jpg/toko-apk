import DummyScreen from '../../shared_react_native/src/dummy/dummy-screen';
import { log } from '../../shared_react_native/src/log/logger';
import { daftarApkDummy, ApkDummyId } from '../dummy/apk-dummy';
import type { ApkDummy } from '../dummy/apk-dummy';
import { daftarKoleksiDummy, KoleksiDummyId } from '../dummy/koleksi-dummy';
import type { KoleksiDummy } from '../dummy/koleksi-dummy';
import { daftarPenggunaDummy, PenggunaDummyId } from '../dummy/pengguna-dummy';
import type { PenggunaDummy } from '../dummy/pengguna-dummy';
import { daftarUlasanDummy, UlasanDummyId } from '../dummy/ulasan-dummy';
import type { UlasanDummy } from '../dummy/ulasan-dummy';
import { supabaseSiap } from '../lib/supabase';
import { tambahApk, ambilSemuaApk, hapusApk } from '../repo/apk-repo';
import { tambahKoleksi, hapusKoleksi, ambilSemuaKoleksi } from '../repo/koleksi-repo';
import { tambahPengguna, ambilSemuaPengguna, hapusPengguna } from '../repo/pengguna-repo';
import { tambahUlasan, hapusUlasan, ambilSemuaUlasan } from '../repo/ulasan-repo';

// ============================================
// Tipe & Konstanta
// ============================================

type OperasiDummy =
  | 'tambahSemua'
  | 'hapusSemua'
  | 'tambahPengguna'
  | 'tambahApk'
  | 'tambahKoleksi'
  | 'tambahUlasan'
  | 'hapusUlasan'
  | 'hapusKoleksi'
  | 'hapusApk'
  | 'hapusPengguna';

type TahapOperasi =
  | 'mulai'
  | 'selesai'
  | 'tambahPengguna'
  | 'tambahApk'
  | 'tambahKoleksi'
  | 'tambahUlasan'
  | 'hapusUlasan'
  | 'hapusKoleksi'
  | 'hapusApk'
  | 'hapusPengguna'
  | 'penggunaMap'
  | 'apkMap';

interface ProgresDummy {
  operasi: OperasiDummy;
  tahap: TahapOperasi;
  jumlah?: number;
  ukuran?: number;
  status?: 'berhasil' | 'gagal' | 'selesai';
  itemId?: string;
  itemNama?: string;
  alasan?: string;
}

type ProgresCallback = (progres: ProgresDummy) => void;

const TAHAP_TAMBAH = {
  pengguna: 'tambahPengguna',
  apk: 'tambahApk',
  koleksi: 'tambahKoleksi',
  ulasan: 'tambahUlasan',
} as const;

const TAHAP_HAPUS = {
  ulasan: 'hapusUlasan',
  koleksi: 'hapusKoleksi',
  apk: 'hapusApk',
  pengguna: 'hapusPengguna',
} as const;

// Set ID dummy untuk filter hapus (hanya hapus data dummy, bukan data user asli)
const ID_DUMMY_PENGGUNA = new Set([
  PenggunaDummyId.SATU,
  PenggunaDummyId.DUA,
  PenggunaDummyId.TIGA,
]);

const ID_DUMMY_APK = new Set([
  ApkDummyId.SATU,
  ApkDummyId.DUA,
  ApkDummyId.TIGA,
]);

const ID_DUMMY_KOLEKSI = new Set([
  KoleksiDummyId.SATU,
  KoleksiDummyId.DUA,
  KoleksiDummyId.TIGA,
  KoleksiDummyId.EMPAT,
  KoleksiDummyId.LIMA,
  KoleksiDummyId.ENAM,
  KoleksiDummyId.TUJUH,
  KoleksiDummyId.DELAPAN,
  KoleksiDummyId.SEMBILAN,
  KoleksiDummyId.SEPULUH,
  KoleksiDummyId.SEBELAS,
  KoleksiDummyId.DUABELAS,
  KoleksiDummyId.TIGABELAS,
  KoleksiDummyId.EMPATBELAS,
  KoleksiDummyId.LIMABELAS,
]);

const ID_DUMMY_ULASAN = new Set([
  UlasanDummyId.SATU,
  UlasanDummyId.DUA,
  UlasanDummyId.TIGA,
  UlasanDummyId.EMPAT,
  UlasanDummyId.LIMA,
  UlasanDummyId.ENAM,
  UlasanDummyId.TUJUH,
  UlasanDummyId.DELAPAN,
  UlasanDummyId.SEMBILAN,
]);

// ============================================
// Helper Umum
// ============================================

function catatProgres(
  callback: ProgresCallback | undefined,
  progres: ProgresDummy
): void {
  callback?.(progres);
  log.info(progres);
}

function catatError(
  callback: ProgresCallback | undefined,
  operasi: OperasiDummy,
  itemId: string,
  galat: unknown
): void {
  const pesan = galat instanceof Error ? galat.message : String(galat);
  const progres: ProgresDummy = {
    operasi,
    tahap: 'selesai',
    itemId,
    status: 'gagal',
    alasan: pesan,
  };
  catatProgres(callback, progres);
  log.error({ operasi, itemId, pesan });
}

async function jalankanDenganRetry<T>(
  operasi: OperasiDummy,
  fn: () => Promise<T>,
  callback: ProgresCallback | undefined,
  itemId?: string,
  maxRetry = 1
): Promise<T | null> {
  for (let percobaan = 1; percobaan <= maxRetry; percobaan++) {
    try {
      return await fn();
    } catch (galat) {
      if (percobaan === maxRetry) {
        catatError(callback, operasi, itemId ?? 'unknown', galat);
        return null;
      }
      log.warn({ operasi, percobaan, alasan: 'retry', itemId });
    }
  }
  return null;
}

async function bangunMapId<TDummy, TDb>(
  dummyList: TDummy[],
  dbList: TDb[],
  getDummyKey: (d: TDummy) => string,
  getDbKey: (d: TDb) => string,
  getDbValue: (d: TDb) => string,
  callback: ProgresCallback | undefined,
  namaMap: TahapOperasi
): Promise<Map<string, string>> {
  const dbByKey = new Map<string, TDb>();
  for (const dbItem of dbList) {
    dbByKey.set(getDbKey(dbItem), dbItem);
  }

  const map = new Map<string, string>();
  for (const dummyItem of dummyList) {
    const dbItem = dbByKey.get(getDummyKey(dummyItem));
    if (dbItem) {
      map.set(getDummyKey(dummyItem), getDbValue(dbItem));
    }
  }

  catatProgres(callback, {
    operasi: 'tambahSemua',
    tahap: namaMap,
    ukuran: map.size,
  });
  log.debug({ operasi: 'tambahSemua', tahap: namaMap, ukuran: map.size });
  return map;
}

// ============================================
// FK Resolution
// ============================================

function siapkanApkDenganFk(
  item: ApkDummy,
  penggunaMap: Map<string, string>
): ApkDummy | null {
  const itemBaru = { ...item };
  if (item.idPenambah) {
    const uuid = penggunaMap.get(item.idPenambah);
    if (!uuid) return null;
    itemBaru.idPenambah = uuid;
  }
  return itemBaru;
}

function siapkanKoleksiDenganFk(
  item: KoleksiDummy,
  apkMap: Map<string, string>
): KoleksiDummy | null {
  const uuidApk = apkMap.get(item.idApk);
  if (!uuidApk) return null;
  return { ...item, idApk: uuidApk };
}

function siapkanUlasanDenganFk(
  item: UlasanDummy,
  penggunaMap: Map<string, string>,
  apkMap: Map<string, string>
): UlasanDummy | null {
  const uuidPengguna = penggunaMap.get(item.idPengguna);
  const uuidApkUlasan = apkMap.get(item.idApk);
  if (!uuidPengguna || !uuidApkUlasan) return null;
  return { ...item, idPengguna: uuidPengguna, idApk: uuidApkUlasan };
}

// ============================================
// Operasi Utama
// ============================================

interface KonfigurasiHapusDummy {
  ambilSemua: () => Promise<readonly { id: string }[]>;
  hapusSatu: (id: string) => Promise<void>;
  operasiHapus: OperasiDummy;
  tahapHapus: TahapOperasi;
  idDummy: Set<string>;
}

async function hapusSemuaTipeDummy(
  konfigurasi: KonfigurasiHapusDummy,
  progresCallback?: ProgresCallback,
  batalkan?: () => boolean
): Promise<void> {
  if (batalkan?.()) return;

  catatProgres(progresCallback, {
    operasi: 'hapusSemua',
    tahap: konfigurasi.tahapHapus,
  });

  log.debug({
    operasi: 'hapusSemua',
    tahap: konfigurasi.tahapHapus,
    aksi: 'ambilData',
  });

  let semua: readonly { id: string }[];
  try {
    semua = await konfigurasi.ambilSemua();
  } catch (galat) {
    const pesan = galat instanceof Error ? galat.message : String(galat);
    catatError(
      progresCallback,
      'hapusSemua',
      '',
      `Gagal mengambil data untuk ${konfigurasi.tahapHapus}: ${pesan}`
    );
    return;
  }

  const dummy = semua.filter((item) => konfigurasi.idDummy.has(item.id));

  catatProgres(progresCallback, {
    operasi: 'hapusSemua',
    tahap: konfigurasi.tahapHapus,
    jumlah: dummy.length,
  });

  log.debug({
    operasi: 'hapusSemua',
    tahap: konfigurasi.tahapHapus,
    jumlahDummy: dummy.length,
    aksi: 'hapus',
  });

  for (const item of dummy) {
    if (batalkan?.()) break;
    await jalankanDenganRetry(
      konfigurasi.operasiHapus,
      () => konfigurasi.hapusSatu(item.id),
      progresCallback,
      item.id
    );
  }

  catatProgres(progresCallback, {
    operasi: 'hapusSemua',
    tahap: konfigurasi.tahapHapus,
    status: 'selesai',
  });
}

async function tambahSemuaDummy(
  progresCallback?: ProgresCallback,
  batalkan?: () => boolean
): Promise<void> {
  const siap = supabaseSiap();
  if (!siap) {
    catatProgres(progresCallback, {
      operasi: 'tambahSemua',
      tahap: 'mulai',
      alasan: 'Supabase belum dikonfigurasi',
    });
    return;
  }

  catatProgres(progresCallback, { operasi: 'tambahSemua', tahap: 'mulai' });
  log.debug({ operasi: 'tambahSemua', tahap: 'mulai', status: 'dimulai' });

  const penggunaMap = new Map<string, string>();
  const apkMap = new Map<string, string>();

  // 1. Pengguna
  if (batalkan?.()) return;
  catatProgres(progresCallback, {
    operasi: 'tambahSemua',
    tahap: TAHAP_TAMBAH.pengguna,
    jumlah: daftarPenggunaDummy.length,
  });
  for (const item of daftarPenggunaDummy) {
    if (batalkan?.()) break;
    await jalankanDenganRetry(
      'tambahPengguna',
      () => tambahPengguna(item),
      progresCallback,
      item.id
    );
  }
  let semuaPengguna: PenggunaDummy[];
  try {
    semuaPengguna = await ambilSemuaPengguna();
  } catch (galat) {
    const pesan = galat instanceof Error ? galat.message : String(galat);
    catatError(
      progresCallback,
      'tambahSemua',
      '',
      `Gagal mengambil data pengguna setelah insert: ${pesan}`
    );
    return;
  }
  log.debug({
    operasi: 'tambahSemua',
    tahap: 'penggunaMap',
    jumlahSumber: semuaPengguna.length,
  });
  const penggunaMapBaru = await bangunMapId<PenggunaDummy, PenggunaDummy>(
    daftarPenggunaDummy,
    semuaPengguna,
    (d) => d.id,
    (db) => db.nama,
    (db) => db.id,
    progresCallback,
    'penggunaMap'
  );
  penggunaMapBaru.forEach((v, k) => penggunaMap.set(k, v));

  // 2. APK
  if (batalkan?.()) return;
  catatProgres(progresCallback, {
    operasi: 'tambahSemua',
    tahap: TAHAP_TAMBAH.apk,
    jumlah: daftarApkDummy.length,
  });
  for (const item of daftarApkDummy) {
    if (batalkan?.()) break;
    const itemUntukInsert = siapkanApkDenganFk(item, penggunaMap);
    if (!itemUntukInsert) {
      catatProgres(progresCallback, {
        operasi: 'tambahSemua',
        tahap: 'selesai',
        itemId: item.id,
        status: 'gagal',
        alasan: 'FK tidak resolve',
      });
      continue;
    }
    await jalankanDenganRetry(
      'tambahApk',
      () => tambahApk(itemUntukInsert),
      progresCallback,
      item.id
    );
  }
  let semuaApk: ApkDummy[];
  try {
    semuaApk = await ambilSemuaApk();
  } catch (galat) {
    const pesan = galat instanceof Error ? galat.message : String(galat);
    catatError(
      progresCallback,
      'tambahSemua',
      '',
      `Gagal mengambil data APK setelah insert: ${pesan}`
    );
    return;
  }
  log.debug({
    operasi: 'tambahSemua',
    tahap: 'apkMap',
    jumlahSumber: semuaApk.length,
  });
  const apkMapBaru = await bangunMapId<ApkDummy, ApkDummy>(
    daftarApkDummy,
    semuaApk,
    (d) => d.id,
    (db) => db.applicationId,
    (db) => db.id,
    progresCallback,
    'apkMap'
  );
  apkMapBaru.forEach((v, k) => apkMap.set(k, v));

  // 3. Koleksi
  if (batalkan?.()) return;
  catatProgres(progresCallback, {
    operasi: 'tambahSemua',
    tahap: TAHAP_TAMBAH.koleksi,
    jumlah: daftarKoleksiDummy.length,
  });
  for (const item of daftarKoleksiDummy) {
    if (batalkan?.()) break;
    const itemUntukInsert = siapkanKoleksiDenganFk(item, apkMap);
    if (!itemUntukInsert) {
      catatProgres(progresCallback, {
        operasi: 'tambahSemua',
        tahap: 'selesai',
        itemId: item.id,
        status: 'gagal',
        alasan: 'FK tidak resolve',
      });
      continue;
    }
    await jalankanDenganRetry(
      'tambahKoleksi',
      () => tambahKoleksi(itemUntukInsert),
      progresCallback,
      item.id
    );
  }

  // 4. Ulasan
  if (batalkan?.()) return;
  catatProgres(progresCallback, {
    operasi: 'tambahSemua',
    tahap: TAHAP_TAMBAH.ulasan,
    jumlah: daftarUlasanDummy.length,
  });
  for (const item of daftarUlasanDummy) {
    if (batalkan?.()) break;
    const itemUntukInsert = siapkanUlasanDenganFk(item, penggunaMap, apkMap);
    if (!itemUntukInsert) {
      catatProgres(progresCallback, {
        operasi: 'tambahSemua',
        tahap: 'selesai',
        itemId: item.id,
        status: 'gagal',
        alasan: 'FK tidak resolve',
      });
      continue;
    }
    await jalankanDenganRetry(
      'tambahUlasan',
      () => tambahUlasan(itemUntukInsert),
      progresCallback,
      item.id
    );
  }

  catatProgres(progresCallback, { operasi: 'tambahSemua', tahap: 'selesai' });
  log.debug({ operasi: 'tambahSemua', tahap: 'selesai', status: 'selesai' });
}

async function hapusSemuaDummy(
  progresCallback?: ProgresCallback,
  batalkan?: () => boolean
): Promise<void> {
  const siap = supabaseSiap();
  if (!siap) {
    catatProgres(progresCallback, {
      operasi: 'hapusSemua',
      tahap: 'mulai',
      alasan: 'Supabase belum dikonfigurasi',
    });
    return;
  }

  catatProgres(progresCallback, { operasi: 'hapusSemua', tahap: 'mulai' });

  // Urutan hapus: ulasan → koleksi → apk → pengguna (hormati FK)
  const konfigurasiHapus: KonfigurasiHapusDummy[] = [
    {
      ambilSemua: ambilSemuaUlasan,
      hapusSatu: hapusUlasan,
      operasiHapus: 'hapusUlasan',
      tahapHapus: TAHAP_HAPUS.ulasan,
      idDummy: ID_DUMMY_ULASAN,
    },
    {
      ambilSemua: ambilSemuaKoleksi,
      hapusSatu: hapusKoleksi,
      operasiHapus: 'hapusKoleksi',
      tahapHapus: TAHAP_HAPUS.koleksi,
      idDummy: ID_DUMMY_KOLEKSI,
    },
    {
      ambilSemua: ambilSemuaApk,
      hapusSatu: hapusApk,
      operasiHapus: 'hapusApk',
      tahapHapus: TAHAP_HAPUS.apk,
      idDummy: ID_DUMMY_APK,
    },
    {
      ambilSemua: ambilSemuaPengguna,
      hapusSatu: hapusPengguna,
      operasiHapus: 'hapusPengguna',
      tahapHapus: TAHAP_HAPUS.pengguna,
      idDummy: ID_DUMMY_PENGGUNA,
    },
  ];

  for (const konfigurasi of konfigurasiHapus) {
    if (batalkan?.()) return;
    await hapusSemuaTipeDummy(konfigurasi, progresCallback, batalkan);
  }

  catatProgres(progresCallback, { operasi: 'hapusSemua', tahap: 'selesai' });
}

// ============================================
// UI Handler
// ============================================

function tanganiTekanTombol(teks: string): void {
  if (teks === 'Tambah semua') {
    log.debug({ teks, aksi: 'tambahSemua' });
    void tambahSemuaDummy();
    return;
  }
  if (teks === 'Hapus semua') {
    log.debug({ teks, aksi: 'hapusSemua' });
    void hapusSemuaDummy();
    return;
  }
  if (teks === 'Reset') {
    log.debug({ teks, aksi: 'reset' });
    return;
  }
  log.warn({ teks, aksi: 'tidakDikenal' });
}

export default function Dummy() {
  return <DummyScreen onPress={tanganiTekanTombol} />;
}
