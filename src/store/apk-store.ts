import { create } from 'zustand';

import { log } from '../../shared_react_native/src/log/logger';
import {
  ambilSemuaApk,
  hapusApk as hapusApkDiRepo,
  tambahApk as tambahApkDiRepo,
} from '../repo/apk-repo';

import type { ApkDummy } from '@/dummy/apk-dummy';
import { daftarApkDummy } from '@/dummy/apk-dummy';

interface ApkState {
  daftarApk: ApkDummy[];
  ambilSemuaApk: () => Promise<void>;
  tambahApk: (apk: ApkDummy, idPenambah: string) => Promise<void>;
  hapusApk: (id: string) => Promise<void>;
  ambilApkBerdasarkanId: (id: string) => ApkDummy | undefined;
}

export const useApkStore = create<ApkState>()((set, get) => ({
  daftarApk: daftarApkDummy,
  ambilSemuaApk: async () => {
    const hasil = await ambilSemuaApk();
    set({ daftarApk: hasil });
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
