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
  tambahBanyakKoleksi: (daftar: KoleksiDummy[]) => Promise<void>;
  hapusKoleksi: (id: string) => Promise<void>;
  hapusBanyakKoleksi: (daftar: KoleksiDummy[]) => Promise<void>;
  ambilKoleksiBerdasarkanId: (id: string) => KoleksiDummy | undefined;
  ambilDaftarKoleksiBerdasarkanIdApk: (idApk: string) => KoleksiDummy[];
}

export const useKoleksiStore = create<KoleksiState>()((set, get) => ({
  daftarKoleksiStore: [],
  sudahDimuatKoleksi: false,

  ambilSemuaKoleksi: async () => {
    try {
      const hasil = await ambilSemuaKoleksiDiRepo();
      const jumlahHasil = hasil.length;
      log.debug({ jumlahHasil });
      set({ daftarKoleksiStore: hasil, sudahDimuatKoleksi: true });
    } catch (error) {
      const pesanKesalahan = ambilPesanKesalahan(error);
      log.error({ pesanKesalahan });
      throw error;
    }
  },

  muatKoleksi: async () => {
    const stateSaatIni = get();
    const sudahDimuatKoleksi = stateSaatIni.sudahDimuatKoleksi;
    const jumlahDaftarKoleksi = stateSaatIni.daftarKoleksiStore.length;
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
      log.error({ pesanKesalahan });
    }
  },

  tambahKoleksi: async (koleksi: KoleksiDummy) => {
    try {
      const koleksiTersimpan = await tambahKoleksiDiRepo(koleksi);
      const daftarBaru = [...get().daftarKoleksiStore, koleksiTersimpan];
      const idKoleksi = koleksiTersimpan.id;
      const jumlahDaftarKoleksi = daftarBaru.length;
      log.debug({ idKoleksi, jumlahDaftarKoleksi });
      set({ daftarKoleksiStore: daftarBaru });
    } catch (error) {
      const pesanKesalahan = ambilPesanKesalahan(error);
      log.error({ idKoleksi: koleksi.id, pesanKesalahan });
      throw error;
    }
  },

  tambahBanyakKoleksi: async (daftar: KoleksiDummy[]) => {
    const jumlahInput = daftar.length;
    log.debug({ jumlahInput });

    if (jumlahInput === 0) {
      return;
    }

    try {
      const hasilTersimpan: KoleksiDummy[] = await Promise.all(
        daftar.map((koleksi) => tambahKoleksiDiRepo(koleksi))
      );
      const daftarBaru = [...get().daftarKoleksiStore, ...hasilTersimpan];
      const jumlahTersimpan = hasilTersimpan.length;
      const jumlahDaftarKoleksi = daftarBaru.length;
      log.debug({ jumlahInput, jumlahTersimpan, jumlahDaftarKoleksi });
      set({ daftarKoleksiStore: daftarBaru });
    } catch (error) {
      const pesanKesalahan = ambilPesanKesalahan(error);
      log.error({ jumlahInput, pesanKesalahan });
      throw error;
    }
  },

  hapusKoleksi: async (id: string) => {
    try {
      await hapusKoleksiDiRepo(id);
      const daftarBaru = get().daftarKoleksiStore.filter(
        (item) => item.id !== id
      );
      const jumlahDaftarKoleksi = daftarBaru.length;
      log.debug({ id, jumlahDaftarKoleksi });
      set({ daftarKoleksiStore: daftarBaru });
    } catch (error) {
      const pesanKesalahan = ambilPesanKesalahan(error);
      log.error({ id, pesanKesalahan });
      throw error;
    }
  },

  hapusBanyakKoleksi: async (daftar: KoleksiDummy[]) => {
    const jumlahInput = daftar.length;
    log.debug({ jumlahInput });

    if (jumlahInput === 0) {
      return;
    }

    try {
      const idYangDihapus = new Set(daftar.map((koleksi) => koleksi.id));
      await Promise.all(
        daftar.map((koleksi) => hapusKoleksiDiRepo(koleksi.id))
      );
      const daftarBaru = get().daftarKoleksiStore.filter(
        (item) => !idYangDihapus.has(item.id)
      );
      const jumlahDihapus = daftar.length - daftarBaru.length;
      const jumlahDaftarKoleksi = daftarBaru.length;
      log.debug({ jumlahInput, jumlahDihapus, jumlahDaftarKoleksi });
      set({ daftarKoleksiStore: daftarBaru });
    } catch (error) {
      const pesanKesalahan = ambilPesanKesalahan(error);
      log.error({ jumlahInput, pesanKesalahan });
      throw error;
    }
  },

  ambilKoleksiBerdasarkanId: (id: string) => {
    const daftar = get().daftarKoleksiStore;
    const koleksi = daftar.find((item) => item.id === id);
    const punyaKoleksi = koleksi !== undefined;
    log.debug({ id, punyaKoleksi, jumlahDaftar: daftar.length });
    return koleksi;
  },

  ambilDaftarKoleksiBerdasarkanIdApk: (idApk: string) => {
    const daftar = get().daftarKoleksiStore;
    const daftarHasil = daftar.filter((item) => item.idApk === idApk);
    const jumlahHasil = daftarHasil.length;
    log.debug({ idApk, jumlahHasil, jumlahDaftar: daftar.length });
    return daftarHasil;
  },
}));
