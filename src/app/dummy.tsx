import DummyScreen from '../../shared_react_native/src/dummy/dummy-screen';
import { log } from '../../shared_react_native/src/log/logger';
import { supabaseSiap } from '../lib/supabase';
import {
  daftarPenggunaDummy,
} from '../dummy/pengguna-dummy';
import {
  daftarApkDummy,
} from '../dummy/apk-dummy';
import {
  daftarKoleksiDummy,
} from '../dummy/koleksi-dummy';
import {
  daftarUlasanDummy,
} from '../dummy/ulasan-dummy';
import {
  tambahPengguna,
  ambilSemuaPengguna,
} from '../repo/pengguna-repo';
import {
  tambahApk,
  ambilSemuaApk,
} from '../repo/apk-repo';
import {
  tambahKoleksi,
} from '../repo/koleksi-repo';
import {
  tambahUlasan,
} from '../repo/ulasan-repo';

async function tambahSemuaDummy(): Promise<void> {
  const siap = supabaseSiap();
  if (!siap) {
    log.warn({ operasi: 'tambahSemuaDummy', alasan: 'Supabase belum dikonfigurasi' });
    return;
  }

  log.info({ operasi: 'tambahSemuaDummy', tahap: 'mulai' });

  // 1. Tambah pengguna
  log.info({ operasi: 'tambahSemuaDummy', tahap: 'tambahPengguna', jumlah: daftarPenggunaDummy.length });
  for (const pengguna of daftarPenggunaDummy) {
    try {
      await tambahPengguna(pengguna);
      log.info({ operasi: 'tambahPengguna', id: pengguna.id, nama: pengguna.nama, status: 'berhasil' });
    } catch (galat) {
      const pesan = galat instanceof Error ? galat.message : String(galat);
      log.error({ operasi: 'tambahPengguna', id: pengguna.id, nama: pengguna.nama, pesan });
    }
  }

  // Ambil pengguna yang sudah terinsert untuk mendapatkan UUID yang dihasilkan database
  let penggunaMap = new Map<string, string>();
  try {
    const semuaPengguna = await ambilSemuaPengguna();
    for (const pengguna of semuaPengguna) {
      // Cari berdasarkan nama karena ID dummy tidak sesuai dengan UUID database
      const dummyAsli = daftarPenggunaDummy.find((d) => d.nama === pengguna.nama);
      if (dummyAsli) {
        penggunaMap.set(dummyAsli.id, pengguna.id);
      }
    }
    log.info({ operasi: 'tambahSemuaDummy', tahap: 'penggunaMap', ukuran: penggunaMap.size });
  } catch (galat) {
    const pesan = galat instanceof Error ? galat.message : String(galat);
    log.error({ operasi: 'ambilSemuaPengguna', pesan });
  }

  // 2. Tambah APK dengan id_penambah yang benar
  log.info({ operasi: 'tambahSemuaDummy', tahap: 'tambahApk', jumlah: daftarApkDummy.length });
  let apkMap = new Map<string, string>();
  for (const apk of daftarApkDummy) {
    try {
      const idPenambahDummy = apk.idPenambah;
      const idPenambahUuid = idPenambahDummy ? penggunaMap.get(idPenambahDummy) : undefined;
      const apkUntukInsert = {
        ...apk,
        idPenambah: idPenambahUuid,
      };
      await tambahApk(apkUntukInsert);
      log.info({ operasi: 'tambahApk', id: apk.id, applicationId: apk.applicationId, status: 'berhasil' });
    } catch (galat) {
      const pesan = galat instanceof Error ? galat.message : String(galat);
      log.error({ operasi: 'tambahApk', id: apk.id, applicationId: apk.applicationId, pesan });
    }
  }

  // Ambil APK yang sudah terinsert untuk mendapatkan UUID yang dihasilkan database
  try {
    const semuaApk = await ambilSemuaApk();
    for (const apk of semuaApk) {
      const dummyAsli = daftarApkDummy.find((d) => d.applicationId === apk.applicationId);
      if (dummyAsli) {
        apkMap.set(dummyAsli.id, apk.id);
      }
    }
    log.info({ operasi: 'tambahSemuaDummy', tahap: 'apkMap', ukuran: apkMap.size });
  } catch (galat) {
    const pesan = galat instanceof Error ? galat.message : String(galat);
    log.error({ operasi: 'ambilSemuaApk', pesan });
  }

  // 3. Tambah koleksi dengan id_apk yang benar
  log.info({ operasi: 'tambahSemuaDummy', tahap: 'tambahKoleksi', jumlah: daftarKoleksiDummy.length });
  for (const koleksi of daftarKoleksiDummy) {
    try {
      const idApkDummy = koleksi.idApk;
      const idApkUuid = apkMap.get(idApkDummy);
      if (!idApkUuid) {
        log.warn({ operasi: 'tambahKoleksi', id: koleksi.id, alasan: 'idApk tidak ditemukan di map', idApkDummy });
        continue;
      }
      const koleksiUntukInsert = {
        ...koleksi,
        idApk: idApkUuid,
      };
      await tambahKoleksi(koleksiUntukInsert);
      log.info({ operasi: 'tambahKoleksi', id: koleksi.id, idApk: idApkUuid, status: 'berhasil' });
    } catch (galat) {
      const pesan = galat instanceof Error ? galat.message : String(galat);
      log.error({ operasi: 'tambahKoleksi', id: koleksi.id, pesan });
    }
  }

  // 4. Tambah ulasan dengan id_pengguna dan id_apk yang benar
  log.info({ operasi: 'tambahSemuaDummy', tahap: 'tambahUlasan', jumlah: daftarUlasanDummy.length });
  for (const ulasan of daftarUlasanDummy) {
    try {
      const idPenggunaDummy = ulasan.idPengguna;
      const idApkDummy = ulasan.idApk;
      const idPenggunaUuid = penggunaMap.get(idPenggunaDummy);
      const idApkUuid = apkMap.get(idApkDummy);
      if (!idPenggunaUuid || !idApkUuid) {
        log.warn({
          operasi: 'tambahUlasan',
          id: ulasan.id,
          alasan: 'idPengguna atau idApk tidak ditemukan di map',
          idPenggunaDummy,
          idApkDummy,
          idPenggunaUuid,
          idApkUuid,
        });
        continue;
      }
      const ulasanUntukInsert = {
        ...ulasan,
        idPengguna: idPenggunaUuid,
        idApk: idApkUuid,
      };
      await tambahUlasan(ulasanUntukInsert);
      log.info({ operasi: 'tambahUlasan', id: ulasan.id, idPengguna: idPenggunaUuid, idApk: idApkUuid, status: 'berhasil' });
    } catch (galat) {
      const pesan = galat instanceof Error ? galat.message : String(galat);
      log.error({ operasi: 'tambahUlasan', id: ulasan.id, pesan });
    }
  }

  log.info({ operasi: 'tambahSemuaDummy', tahap: 'selesai' });
}

function tanganiTekanTombol(teks: string) {
  const tambahSemua = teks === 'Tambah semua';
  const hapusSemua = teks === 'Hapus semua';
  const reset = teks === 'Reset';
  const tidakDikenal = !tambahSemua && !hapusSemua && !reset;

  if (tambahSemua) {
    log.info({ teks, tambahSemua });
    tambahSemuaDummy();
    return;
  }
  if (hapusSemua) {
    log.info({ teks, hapusSemua });
    return;
  }
  if (reset) {
    log.info({ teks, reset });
    return;
  }
  log.info({ teks, tidakDikenal });
}

export default function Dummy() {
  return <DummyScreen onPress={tanganiTekanTombol} />;
}
