import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

import {
  ambilPesanKesalahan,
  log,
} from '../../shared_react_native/src/log/logger';

const KUNCI_SESI = 'toko_apk_sesi_pengguna_v1';

interface SesiState {
  idPenggunaMasuk: string | undefined;
  sudahDimuatSesi: boolean;
  masuk: (idPengguna: string) => void;
  keluar: () => void;
  muatSesi: () => Promise<void>;
}

export const useSesiStore = create<SesiState>((set, get) => ({
  idPenggunaMasuk: undefined,
  sudahDimuatSesi: false,
  masuk: (idPengguna) => {
    set({ idPenggunaMasuk: idPengguna });
    AsyncStorage.setItem(KUNCI_SESI, idPengguna).catch((error: unknown) => {
      log.error({ idPengguna, error });
    });
    log.info({ idPengguna });
  },
  keluar: () => {
    const idPenggunaMasuk = useSesiStore.getState().idPenggunaMasuk;
    set({ idPenggunaMasuk: undefined });
    AsyncStorage.removeItem(KUNCI_SESI).catch((error: unknown) => {
      log.error({ idPenggunaMasuk, error });
    });
    log.info({ idPenggunaMasuk });
  },
  muatSesi: async () => {
    const sudahDimuatSesi = get().sudahDimuatSesi;
    const idPenggunaMasukSaatIni = get().idPenggunaMasuk;
    log.info({ sudahDimuatSesi, idPenggunaMasukSaatIni });
    if (sudahDimuatSesi) {
      return;
    }
    try {
      const tersimpan = await AsyncStorage.getItem(KUNCI_SESI);
      const idPenggunaMasuk =
        tersimpan !== null && tersimpan.length > 0 ? tersimpan : undefined;
      if (idPenggunaMasuk !== undefined) {
        set({ idPenggunaMasuk, sudahDimuatSesi: true });
      } else {
        set({ sudahDimuatSesi: true });
      }
      log.info({ idPenggunaMasuk });
    } catch (error) {
      const pesanKesalahan = ambilPesanKesalahan(error);
      log.error({ pesanKesalahan });
      log.error({ error });
    }
  },
}));
