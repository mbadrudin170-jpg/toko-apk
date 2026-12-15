import { create } from 'zustand';

import { log } from '../../shared_react_native/src/log/logger';

import { daftarApkDummy } from '@/dummy/apk-dummy';
import type { ApkDummy } from '@/dummy/apk-dummy';
import { usePenggunaStore } from '@/store/pengguna-store';

interface ApkState {
  daftarApk: ApkDummy[];
  tambahApk: (apk: ApkDummy, idPenambah: string) => boolean;
  hapusApk: (id: string) => void;
  ambilApkBerdasarkanId: (id: string) => ApkDummy | undefined;
}

export const useApkStore = create<ApkState>()((set, get) => ({
  daftarApk: daftarApkDummy,
  tambahApk: (apk, idPenambah) => {
    const penambah = usePenggunaStore
      .getState()
      .ambilPenggunaBerdasarkanId(idPenambah);
    const bolehMenambah = penambah?.bolehTambahApk === true;
    const idApk = apk.id;
    if (!bolehMenambah) {
      log.error({ idApk, idPenambah, bolehMenambah });
      return false;
    }
    const apkTersimpan: ApkDummy = { ...apk, idPenambah };
    const daftarBaru = [...get().daftarApk, apkTersimpan];
    const jumlahDaftarApk = daftarBaru.length;
    log.info({ idApk, idPenambah, bolehMenambah, jumlahDaftarApk });
    set({ daftarApk: daftarBaru });
    return true;
  },
  hapusApk: (id) => {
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
