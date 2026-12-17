import { create } from 'zustand';

import {
  ambilPesanKesalahan,
  log,
} from '../../shared_react_native/src/log/logger';
import {
  ambilSemuaUlasan as ambilSemuaUlasanDiRepo,
  hapusUlasan as hapusUlasanDiRepo,
  tambahUlasan as tambahUlasanDiRepo,
} from '../repo/ulasan-repo';

import type { UlasanDummy } from '@/dummy/ulasan-dummy';

interface UlasanState {
  daftarUlasan: UlasanDummy[];
  sudahDimuatUlasan: boolean;
  ambilSemuaUlasan: () => Promise<void>;
  muatUlasan: () => Promise<void>;
  tambahUlasan: (ulasan: UlasanDummy) => Promise<UlasanDummy>;
  hapusUlasan: (id: string) => Promise<void>;
  ambilUlasanBerdasarkanId: (id: string) => UlasanDummy | undefined;
  ambilDaftarUlasanBerdasarkanIdApk: (idApk: string) => UlasanDummy[];
  hitungRataRataBintangBerdasarkanIdApk: (idApk: string) => number;
}

export const useUlasanStore = create<UlasanState>()((set, get) => ({
  daftarUlasan: [],
  sudahDimuatUlasan: false,
  ambilSemuaUlasan: async () => {
    const hasil = await ambilSemuaUlasanDiRepo();
    set({ daftarUlasan: hasil, sudahDimuatUlasan: true });
  },
  muatUlasan: async () => {
    const sudahDimuatUlasan = get().sudahDimuatUlasan;
    if (sudahDimuatUlasan) {
      return;
    }
    try {
      const hasil = await ambilSemuaUlasanDiRepo();
      set({ daftarUlasan: hasil, sudahDimuatUlasan: true });
    } catch (error) {
      const pesanKesalahan = ambilPesanKesalahan(error);
      log.error({ pesanKesalahan });
    }
  },
  tambahUlasan: async (ulasan) => {
    const daftarBaru = [...get().daftarUlasan, ulasan];
    const idUlasan = ulasan.id;
    const idApk = ulasan.idApk;
    const jumlahDaftarUlasan = daftarBaru.length;
    log.debug({ idUlasan, idApk, jumlahDaftarUlasan });
    const ulasanBaru = await tambahUlasanDiRepo(ulasan);
    log.debug({ ulasanBaru });
    const daftarHasil = [...get().daftarUlasan, ulasanBaru];
    set({ daftarUlasan: daftarHasil });
    return ulasanBaru;
  },
  hapusUlasan: async (id) => {
    const daftarSaatIni = get().daftarUlasan;
    const ulasanDihapus = daftarSaatIni.find((item) => item.id === id);
    log.debug({
      id,
      daftarSaatIni,
      ulasanDihapus,
      keterangan: 'mulai menghapus ulasan',
    });
    try {
      await hapusUlasanDiRepo(id);
      const daftarBaru = get().daftarUlasan.filter((item) => item.id !== id);
      log.debug({
        id,
        daftarBaru,
        keterangan: 'ulasan berhasil dihapus dari backend dan state',
      });
      set({ daftarUlasan: daftarBaru });
    } catch (error) {
      const pesanKesalahan = ambilPesanKesalahan(error);
      log.error({
        id,
        pesanKesalahan,
        keterangan: 'penghapusan ulasan gagal di repository',
      });
      throw error;
    }
  },
  ambilUlasanBerdasarkanId: (id) => {
    const ulasan = get().daftarUlasan.find((item) => item.id === id);
    const punyaUlasan = ulasan !== undefined;
    log.info({ id, punyaUlasan });
    return ulasan;
  },
  ambilDaftarUlasanBerdasarkanIdApk: (idApk) => {
    const daftarHasil = get().daftarUlasan.filter(
      (item) => item.idApk === idApk
    );
    return daftarHasil;
  },
  hitungRataRataBintangBerdasarkanIdApk: (idApk) => {
    const daftarHasil = get().daftarUlasan.filter(
      (item) => item.idApk === idApk
    );
    const jumlahHasil = daftarHasil.length;
    const totalBintang = daftarHasil.reduce(
      (total, item) => total + item.bintang,
      0
    );
    const rataRataBintang = jumlahHasil === 0 ? 0 : totalBintang / jumlahHasil;
    return rataRataBintang;
  },
}));
