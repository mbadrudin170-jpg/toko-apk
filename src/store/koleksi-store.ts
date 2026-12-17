import { create } from 'zustand';

import {
  ambilPesanKesalahan,
  log,
} from '../../shared_react_native/src/log/logger';
import {
  ambilSemuaKoleksi as ambilSemuaKoleksiDiRepo,
  hapusKoleksi as hapusKoleksiDiRepo,
  tambahKoleksi as tambahKoleksiDiRepo,
} from '../repo/koleksi-repo';

import type { KoleksiDummy } from '@/dummy/koleksi-dummy';

interface KoleksiState {
  daftarKoleksiStore: KoleksiDummy[];
  sudahDimuatKoleksi: boolean;
  ambilSemuaKoleksi: () => Promise<void>;
  muatKoleksi: () => Promise<void>;
  tambahKoleksi: (koleksi: KoleksiDummy) => Promise<void>;
  hapusKoleksi: (id: string) => Promise<void>;
  ambilKoleksiBerdasarkanId: (
    id: string,
    list: KoleksiDummy[]
  ) => KoleksiDummy | undefined;
  ambilDaftarKoleksiBerdasarkanIdApk: (
    idApk: string,
    list: KoleksiDummy[]
  ) => KoleksiDummy[];
}

export const useKoleksiStore = create<KoleksiState>()((set, get) => ({
  daftarKoleksiStore: [],
  sudahDimuatKoleksi: false,
  ambilSemuaKoleksi: async () => {
    const hasil = await ambilSemuaKoleksiDiRepo();
    set({ daftarKoleksiStore: hasil, sudahDimuatKoleksi: true });
  },
  muatKoleksi: async () => {
    const sudahDimuatKoleksi = get().sudahDimuatKoleksi;
    const daftarKoleksiSaatIni = get().daftarKoleksiStore;
    const jumlahDaftarKoleksi = daftarKoleksiSaatIni.length;
    log.info({ sudahDimuatKoleksi, jumlahDaftarKoleksi });
    log.debug({ sudahDimuatKoleksi, jumlahDaftarKoleksi });
    if (sudahDimuatKoleksi) {
      return;
    }
    try {
      const hasil = await ambilSemuaKoleksiDiRepo();
      const jumlahHasil = hasil.length;
      log.debug({ jumlahHasil });
      set({ daftarKoleksiStore: hasil, sudahDimuatKoleksi: true });
    } catch (error) {
      const pesanKesalahan = ambilPesanKesalahan(error);
      log.debug({ pesanKesalahan });
    }
  },
  tambahKoleksi: async (koleksi) => {
    const koleksiTersimpan = await tambahKoleksiDiRepo(koleksi);
    const daftarBaru = [...get().daftarKoleksiStore, koleksiTersimpan];
    const idKoleksi = koleksiTersimpan.id;
    const jumlahDaftarKoleksi = daftarBaru.length;
    log.debug({ idKoleksi, jumlahDaftarKoleksi });
    set({ daftarKoleksiStore: daftarBaru });
  },
  hapusKoleksi: async (id) => {
    await hapusKoleksiDiRepo(id);
    const daftarBaru = get().daftarKoleksiStore.filter(
      (item) => item.id !== id
    );
    const jumlahDaftarKoleksi = daftarBaru.length;
    log.debug({ id, jumlahDaftarKoleksi });
    set({ daftarKoleksiStore: daftarBaru });
  },
  ambilKoleksiBerdasarkanId: (id, daftar) => {
    const koleksi = daftar.find((item) => item.id === id);
    const punyaKoleksi = koleksi !== undefined;
    log.debug({ id, punyaKoleksi });
    return koleksi;
  },
  ambilDaftarKoleksiBerdasarkanIdApk: (idApk, daftar) => {
    const daftarHasil = daftar.filter((item) => item.idApk === idApk);
    const jumlahHasil = daftarHasil.length;
    log.debug({ idApk, jumlahHasil });
    return daftarHasil;
  },
}));
