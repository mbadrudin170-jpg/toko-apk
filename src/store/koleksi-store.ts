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
  daftarKoleksi: KoleksiDummy[];
  sudahDimuatKoleksi: boolean;
  ambilSemuaKoleksi: () => Promise<void>;
  muatKoleksi: () => Promise<void>;
  tambahKoleksi: (koleksi: KoleksiDummy) => Promise<void>;
  hapusKoleksi: (id: string) => Promise<void>;
  ambilKoleksiBerdasarkanId: (id: string) => KoleksiDummy | undefined;
  ambilDaftarKoleksiBerdasarkanIdApk: (idApk: string) => KoleksiDummy[];
}

export const useKoleksiStore = create<KoleksiState>()((set, get) => ({
  daftarKoleksi: [],
  sudahDimuatKoleksi: false,
  ambilSemuaKoleksi: async () => {
    const hasil = await ambilSemuaKoleksiDiRepo();
    const jumlahKoleksi = hasil.length;
    log.info({ jumlahKoleksi });
    log.debug({ jumlahKoleksi });
    set({ daftarKoleksi: hasil, sudahDimuatKoleksi: true });
  },
  muatKoleksi: async () => {
    const sudahDimuatKoleksi = get().sudahDimuatKoleksi;
    const daftarKoleksiSaatIni = get().daftarKoleksi;
    const jumlahDaftarKoleksi = daftarKoleksiSaatIni.length;
    log.info({ sudahDimuatKoleksi, jumlahDaftarKoleksi });
    log.debug({ sudahDimuatKoleksi, jumlahDaftarKoleksi });
    if (sudahDimuatKoleksi) {
      return;
    }
    try {
      const hasil = await ambilSemuaKoleksiDiRepo();
      const jumlahHasil = hasil.length;
      log.info({ jumlahHasil });
      log.debug({ jumlahHasil });
      set({ daftarKoleksi: hasil, sudahDimuatKoleksi: true });
    } catch (error) {
      const pesanKesalahan = ambilPesanKesalahan(error);
      log.error({ pesanKesalahan });
      log.debug({ pesanKesalahan });
    }
  },
  tambahKoleksi: async (koleksi) => {
    const koleksiTersimpan = await tambahKoleksiDiRepo(koleksi);
    const daftarBaru = [...get().daftarKoleksi, koleksiTersimpan];
    const idKoleksi = koleksiTersimpan.id;
    const jumlahDaftarKoleksi = daftarBaru.length;
    log.info({ idKoleksi, jumlahDaftarKoleksi });
    log.debug({ idKoleksi, jumlahDaftarKoleksi });
    set({ daftarKoleksi: daftarBaru });
  },
  hapusKoleksi: async (id) => {
    await hapusKoleksiDiRepo(id);
    const daftarBaru = get().daftarKoleksi.filter((item) => item.id !== id);
    const jumlahDaftarKoleksi = daftarBaru.length;
    log.info({ id, jumlahDaftarKoleksi });
    log.debug({ id, jumlahDaftarKoleksi });
    set({ daftarKoleksi: daftarBaru });
  },
  ambilKoleksiBerdasarkanId: (id) => {
    const koleksi = get().daftarKoleksi.find((item) => item.id === id);
    const punyaKoleksi = koleksi !== undefined;
    log.info({ id, punyaKoleksi });
    log.debug({ id, punyaKoleksi });
    return koleksi;
  },
  ambilDaftarKoleksiBerdasarkanIdApk: (idApk) => {
    const daftarHasil = get().daftarKoleksi.filter(
      (item) => item.idApk === idApk
    );
    const jumlahHasil = daftarHasil.length;
    log.info({ idApk, jumlahHasil });
    log.debug({ idApk, jumlahHasil });
    return daftarHasil;
  },
}));
