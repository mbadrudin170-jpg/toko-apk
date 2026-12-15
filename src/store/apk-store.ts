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
  ambilSemuaApk: async () => {
    const hasil = await ambilSemuaApkDiRepo();
    const jumlahHasil = hasil.length;
    log.info({ jumlahHasil });
    set({ daftarApk: hasil, sudahDimuatApk: true });
  },
  muatApk: async () => {
    const sudahDimuatApk = get().sudahDimuatApk;
    const daftarApkSaatIni = get().daftarApk;
    const jumlahDaftarApk = daftarApkSaatIni.length;
    log.info({ sudahDimuatApk, jumlahDaftarApk });
    if (sudahDimuatApk) {
      return;
    }
    try {
      const hasil = await ambilSemuaApkDiRepo();
      const jumlahHasil = hasil.length;
      log.info({ jumlahHasil });
      set({ daftarApk: hasil, sudahDimuatApk: true });
    } catch (error) {
      const pesanKesalahan = ambilPesanKesalahan(error);
      log.error({ pesanKesalahan });
    }
  },

  tambahApk: async (apk, idPenambah) => {
    const idApk = apk.id;
    const apkBaru: ApkDummy = { ...apk, idPenambah };
    const apkTersimpan = await tambahApkDiRepo(apkBaru);
    const daftarBaru = [...get().daftarApk, apkTersimpan];
    const jumlahDaftarApk = daftarBaru.length;
    log.info({ idApk, idPenambah, jumlahDaftarApk });
    set({ daftarApk: daftarBaru });
  },
  ubahApk: async (id, perubahan) => {
    const apkTersimpan = await ubahApkDiRepo(id, perubahan);
    const daftarBaru = get().daftarApk.map((item) =>
      item.id === id ? apkTersimpan : item
    );
    const jumlahDaftarApk = daftarBaru.length;
    log.info({ id, jumlahDaftarApk });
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
