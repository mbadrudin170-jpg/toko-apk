import { create } from 'zustand';

import {
  ambilPesanKesalahan,
  log,
} from '../../shared_react_native/src/log/logger';
import {
  ambilSemuaApk as ambilSemuaApkDiRepo,
  hapusApk as hapusApkDiRepo,
  tambahApk as tambahApkDiRepo,
  ubahApk as ubahApkDiRepo,
} from '../repo/apk-repo';

import type { ApkDummy } from '@/dummy/apk-dummy';

interface ApkState {
  daftarApk: ApkDummy[];
  sudahDimuatApk: boolean;
  sedangMemuatApk: boolean;
  gagalMuatApk: boolean;
  ambilSemuaApk: () => Promise<void>;
  muatApk: () => Promise<void>;
  tambahApk: (apk: ApkDummy, idPenambah: string) => Promise<void>;
  ubahApk: (id: string, perubahan: Partial<ApkDummy>) => Promise<void>;
  hapusApk: (id: string) => Promise<void>;
  ambilApkBerdasarkanId: (id: string) => ApkDummy | undefined;
}

export const useApkStore = create<ApkState>()((set, get) => ({
  daftarApk: [],
  sudahDimuatApk: false,
  sedangMemuatApk: false,
  gagalMuatApk: false,
  ambilSemuaApk: async () => {
    const hasil = await ambilSemuaApkDiRepo();
    const jumlahHasil = hasil.length;
    log.info({ jumlahHasil });
    set({ daftarApk: hasil, sudahDimuatApk: true });
  },
  muatApk: async () => {
    const sudahDimuatApk = get().sudahDimuatApk;
    const sedangMemuatApk = get().sedangMemuatApk;
    const gagalMuatApk = get().gagalMuatApk;
    const daftarApkSaatIni = get().daftarApk;
    const jumlahDaftarApk = daftarApkSaatIni.length;
    log.info({ sudahDimuatApk, jumlahDaftarApk });
    log.debug({ sedangMemuatApk, gagalMuatApk });
    if (sudahDimuatApk || sedangMemuatApk) {
      return;
    }
    set({ sedangMemuatApk: true, gagalMuatApk: false });
    try {
      const hasil = await ambilSemuaApkDiRepo();
      const jumlahHasil = hasil.length;
      log.info({ jumlahHasil });
      log.debug({ hasil });
      set({
        daftarApk: hasil,
        sudahDimuatApk: true,
        sedangMemuatApk: false,
      });
      log.debug({
        daftarApk: hasil,
        sedangMemuatApk: false,
        gagalMuatApk: false,
      });
    } catch (error) {
      const pesanKesalahan = ambilPesanKesalahan(error);
      log.error({ pesanKesalahan });
      set({
        sedangMemuatApk: false,
        gagalMuatApk: true,
      });
      log.debug({ sedangMemuatApk: false, gagalMuatApk: true });
    }
  },

  tambahApk: async (apk, idPenambah) => {
    const idApk = apk.id;
    const apkBaru: ApkDummy = { ...apk, idPenambah };
    await tambahApkDiRepo(apkBaru);
    const daftarBaru = [...get().daftarApk, apkBaru];
    log.debug({ operasi: 'tambahApkStore', idApk, idPenambah });
    set({ daftarApk: daftarBaru });
  },
  ubahApk: async (id, perubahan) => {
    await ubahApkDiRepo(id, perubahan);
    const daftarBaru = get().daftarApk.map((item) =>
      item.id === id ? { ...item, ...perubahan } : item
    );
    log.debug({
      operasi: 'ubahApkStore',
      id,
      applicationIdBaru: perubahan.applicationId,
      logoBaru: perubahan.logo,
    });
    set({ daftarApk: daftarBaru });
  },
  hapusApk: async (id) => {
    await hapusApkDiRepo(id);
    const daftarBaru = get().daftarApk.filter((item) => item.id !== id);
    const jumlahDaftarApk = daftarBaru.length;
    log.info({ id, jumlahDaftarApk });
    set({ daftarApk: daftarBaru });
  },
  ambilApkBerdasarkanId: (id) => {
    const apk = get().daftarApk.find((item) => item.id === id);
    const punyaApk = apk !== undefined;
    log.info({ id, punyaApk });
    return apk;
  },
}));
