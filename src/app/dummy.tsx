import DummyScreen from '../../shared_react_native/src/dummy/dummy-screen';
import { log } from '../../shared_react_native/src/log/logger';
import { daftarApkDummy } from '../dummy/apk-dummy';
import { daftarKoleksiDummy } from '../dummy/koleksi-dummy';
import { daftarPenggunaDummy } from '../dummy/pengguna-dummy';
import { daftarUlasanDummy } from '../dummy/ulasan-dummy';
import { supabaseSiap } from '../lib/supabase';
import { tambahApk, ambilSemuaApk, hapusApk } from '../repo/apk-repo';
import {
  tambahKoleksi,
  hapusKoleksi,
  ambilSemuaKoleksi,
} from '../repo/koleksi-repo';
import {
  tambahPengguna,
  ambilSemuaPengguna,
  hapusPengguna,
} from '../repo/pengguna-repo';
import {
  tambahUlasan,
  hapusUlasan,
  ambilSemuaUlasan,
} from '../repo/ulasan-repo';

async function tambahSemuaDummy(): Promise<void> {
  const siap = supabaseSiap();
  if (!siap) {
    log.warn({
      operasi: 'tambahSemuaDummy',
      alasan: 'Supabase belum dikonfigurasi',
    });
    return;
  }

  log.info({ operasi: 'tambahSemuaDummy', tahap: 'mulai' });

  // 1. Tambah pengguna
  log.info({
    operasi: 'tambahSemuaDummy',
    tahap: 'tambahPengguna',
    jumlah: daftarPenggunaDummy.length,
  });
  for (const pengguna of daftarPenggunaDummy) {
    try {
      await tambahPengguna(pengguna);
      log.info({
        operasi: 'tambahPengguna',
        id: pengguna.id,
        nama: pengguna.nama,
        status: 'berhasil',
      });
    } catch (galat) {
      const pesan = galat instanceof Error ? galat.message : String(galat);
      log.error({
        operasi: 'tambahPengguna',
        id: pengguna.id,
        nama: pengguna.nama,
        pesan,
      });
    }
  }

  // Ambil pengguna yang sudah terinsert untuk mendapatkan UUID yang dihasilkan database
  let penggunaMap = new Map<string, string>();
  try {
    const semuaPengguna = await ambilSemuaPengguna();
    for (const pengguna of semuaPengguna) {
      // Cari berdasarkan nama karena ID dummy tidak sesuai dengan UUID database
      const dummyAsli = daftarPenggunaDummy.find(
        (d) => d.nama === pengguna.nama
      );
      if (dummyAsli) {
        penggunaMap.set(dummyAsli.id, pengguna.id);
      }
    }
    log.info({
      operasi: 'tambahSemuaDummy',
      tahap: 'penggunaMap',
      ukuran: penggunaMap.size,
    });
  } catch (galat) {
    const pesan = galat instanceof Error ? galat.message : String(galat);
    log.error({ operasi: 'ambilSemuaPengguna', pesan });
  }

  // 2. Tambah APK dengan id_penambah yang benar
  log.info({
    operasi: 'tambahSemuaDummy',
    tahap: 'tambahApk',
    jumlah: daftarApkDummy.length,
  });
  let apkMap = new Map<string, string>();
  for (const apk of daftarApkDummy) {
    try {
      const idPenambahDummy = apk.idPenambah;
      const idPenambahUuid = idPenambahDummy
        ? penggunaMap.get(idPenambahDummy)
        : undefined;
      const apkUntukInsert = {
        ...apk,
        idPenambah: idPenambahUuid,
      };
      await tambahApk(apkUntukInsert);
      log.info({
        operasi: 'tambahApk',
        id: apk.id,
        applicationId: apk.applicationId,
        status: 'berhasil',
      });
    } catch (galat) {
      const pesan = galat instanceof Error ? galat.message : String(galat);
      log.error({
        operasi: 'tambahApk',
        id: apk.id,
        applicationId: apk.applicationId,
        pesan,
      });
    }
  }

  // Ambil APK yang sudah terinsert untuk mendapatkan UUID yang dihasilkan database
  try {
    const semuaApk = await ambilSemuaApk();
    for (const apk of semuaApk) {
      const dummyAsli = daftarApkDummy.find(
        (d) => d.applicationId === apk.applicationId
      );
      if (dummyAsli) {
        apkMap.set(dummyAsli.id, apk.id);
      }
    }
    log.info({
      operasi: 'tambahSemuaDummy',
      tahap: 'apkMap',
      ukuran: apkMap.size,
    });
  } catch (galat) {
    const pesan = galat instanceof Error ? galat.message : String(galat);
    log.error({ operasi: 'ambilSemuaApk', pesan });
  }

  // 3. Tambah koleksi dengan id_apk yang benar
  log.info({
    operasi: 'tambahSemuaDummy',
    tahap: 'tambahKoleksi',
    jumlah: daftarKoleksiDummy.length,
  });
  for (const koleksi of daftarKoleksiDummy) {
    try {
      const idApkDummy = koleksi.idApk;
      const idApkUuid = apkMap.get(idApkDummy);
      if (!idApkUuid) {
        log.warn({
          operasi: 'tambahKoleksi',
          id: koleksi.id,
          alasan: 'idApk tidak ditemukan di map',
          idApkDummy,
        });
        continue;
      }
      const koleksiUntukInsert = {
        ...koleksi,
        idApk: idApkUuid,
      };
      await tambahKoleksi(koleksiUntukInsert);
      log.info({
        operasi: 'tambahKoleksi',
        id: koleksi.id,
        idApk: idApkUuid,
        status: 'berhasil',
      });
    } catch (galat) {
      const pesan = galat instanceof Error ? galat.message : String(galat);
      log.error({ operasi: 'tambahKoleksi', id: koleksi.id, pesan });
    }
  }

  // 4. Tambah ulasan dengan id_pengguna dan id_apk yang benar
  log.info({
    operasi: 'tambahSemuaDummy',
    tahap: 'tambahUlasan',
    jumlah: daftarUlasanDummy.length,
  });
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
      log.info({
        operasi: 'tambahUlasan',
        id: ulasan.id,
        idPengguna: idPenggunaUuid,
        idApk: idApkUuid,
        status: 'berhasil',
      });
    } catch (galat) {
      const pesan = galat instanceof Error ? galat.message : String(galat);
      log.error({ operasi: 'tambahUlasan', id: ulasan.id, pesan });
    }
  }

  log.info({ operasi: 'tambahSemuaDummy', tahap: 'selesai' });
}

async function hapusSemuaDummy(): Promise<void> {
  const siap = supabaseSiap();
  if (!siap) {
    log.warn({
      operasi: 'hapusSemuaDummy',
      alasan: 'Supabase belum dikonfigurasi',
    });
    return;
  }

  log.info({ operasi: 'hapusSemuaDummy', tahap: 'mulai' });

  // Urutan hapus: ulasan → koleksi → apk → pengguna (respect FK constraints)

  // 1. Hapus ulasan
  log.info({ operasi: 'hapusSemuaDummy', tahap: 'hapusUlasan' });
  try {
    const semuaUlasan = await ambilSemuaUlasan();
    for (const ulasan of semuaUlasan) {
      try {
        await hapusUlasan(ulasan.id);
        log.info({ operasi: 'hapusUlasan', id: ulasan.id, status: 'berhasil' });
      } catch (galat) {
        const pesan = galat instanceof Error ? galat.message : String(galat);
        log.error({ operasi: 'hapusUlasan', id: ulasan.id, pesan });
      }
    }
    log.info({
      operasi: 'hapusSemuaDummy',
      tahap: 'hapusUlasan',
      jumlah: semuaUlasan.length,
      status: 'selesai',
    });
  } catch (galat) {
    const pesan = galat instanceof Error ? galat.message : String(galat);
    log.error({ operasi: 'ambilSemuaUlasan', pesan });
  }

  // 2. Hapus koleksi
  log.info({ operasi: 'hapusSemuaDummy', tahap: 'hapusKoleksi' });
  try {
    const semuaKoleksi = await ambilSemuaKoleksi();
    for (const koleksi of semuaKoleksi) {
      try {
        await hapusKoleksi(koleksi.id);
        log.info({
          operasi: 'hapusKoleksi',
          id: koleksi.id,
          status: 'berhasil',
        });
      } catch (galat) {
        const pesan = galat instanceof Error ? galat.message : String(galat);
        log.error({ operasi: 'hapusKoleksi', id: koleksi.id, pesan });
      }
    }
    log.info({
      operasi: 'hapusSemuaDummy',
      tahap: 'hapusKoleksi',
      jumlah: semuaKoleksi.length,
      status: 'selesai',
    });
  } catch (galat) {
    const pesan = galat instanceof Error ? galat.message : String(galat);
    log.error({ operasi: 'ambilSemuaKoleksi', pesan });
  }

  // 3. Hapus APK
  log.info({ operasi: 'hapusSemuaDummy', tahap: 'hapusApk' });
  try {
    const semuaApk = await ambilSemuaApk();
    for (const apk of semuaApk) {
      try {
        await hapusApk(apk.id);
        log.info({
          operasi: 'hapusApk',
          id: apk.id,
          applicationId: apk.applicationId,
          status: 'berhasil',
        });
      } catch (galat) {
        const pesan = galat instanceof Error ? galat.message : String(galat);
        log.error({
          operasi: 'hapusApk',
          id: apk.id,
          applicationId: apk.applicationId,
          pesan,
        });
      }
    }
    log.info({
      operasi: 'hapusSemuaDummy',
      tahap: 'hapusApk',
      jumlah: semuaApk.length,
      status: 'selesai',
    });
  } catch (galat) {
    const pesan = galat instanceof Error ? galat.message : String(galat);
    log.error({ operasi: 'ambilSemuaApk', pesan });
  }

  // 4. Hapus pengguna
  log.info({ operasi: 'hapusSemuaDummy', tahap: 'hapusPengguna' });
  try {
    const semuaPengguna = await ambilSemuaPengguna();
    for (const pengguna of semuaPengguna) {
      try {
        await hapusPengguna(pengguna.id);
        log.info({
          operasi: 'hapusPengguna',
          id: pengguna.id,
          nama: pengguna.nama,
          status: 'berhasil',
        });
      } catch (galat) {
        const pesan = galat instanceof Error ? galat.message : String(galat);
        log.error({
          operasi: 'hapusPengguna',
          id: pengguna.id,
          nama: pengguna.nama,
          pesan,
        });
      }
    }
    log.info({
      operasi: 'hapusSemuaDummy',
      tahap: 'hapusPengguna',
      jumlah: semuaPengguna.length,
      status: 'selesai',
    });
  } catch (galat) {
    const pesan = galat instanceof Error ? galat.message : String(galat);
    log.error({ operasi: 'ambilSemuaPengguna', pesan });
  }

  log.info({ operasi: 'hapusSemuaDummy', tahap: 'selesai' });
}

function tanganiTekanTombol(teks: string) {
  const tambahSemua = teks === 'Tambah semua';
  const hapusSemua = teks === 'Hapus semua';
  const reset = teks === 'Reset';
  const tidakDikenal = !tambahSemua && !hapusSemua && !reset;

  if (tambahSemua) {
    log.info({ teks, tambahSemua });
    void tambahSemuaDummy();
    return;
  }
  if (hapusSemua) {
    log.info({ teks, hapusSemua });
    void hapusSemuaDummy();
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
