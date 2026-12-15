import { create } from 'zustand';

import { log } from '../../shared_react_native/src/log/logger';

import { daftarKoleksiDummy } from '@/dummy/koleksi-dummy';
import type { KoleksiDummy } from '@/dummy/koleksi-dummy';

interface KoleksiState {
  daftarKoleksi: KoleksiDummy[];
  tambahKoleksi: (koleksi: KoleksiDummy) => void;
  hapusKoleksi: (id: string) => void;
  ambilKoleksiBerdasarkanId: (id: string) => KoleksiDummy | undefined;
  ambilDaftarKoleksiBerdasarkanIdApk: (idApk: string) => KoleksiDummy[];
}

export const useKoleksiStore = create<KoleksiState>()((set, get) => ({
  daftarKoleksi: daftarKoleksiDummy,
  tambahKoleksi: (koleksi) => {
    const daftarBaru = [...get().daftarKoleksi, koleksi];
    const jumlahDaftarKoleksi = daftarBaru.length;
    log.info({ koleksi, jumlahDaftarKoleksi });
    set({ daftarKoleksi: daftarBaru });
  },
  hapusKoleksi: (id) => {
    const daftarBaru = get().daftarKoleksi.filter((item) => item.id !== id);
    const jumlahDaftarKoleksi = daftarBaru.length;
    log.info({ id, jumlahDaftarKoleksi });
    set({ daftarKoleksi: daftarBaru });
  },
  ambilKoleksiBerdasarkanId: (id) => {
    const koleksi = get().daftarKoleksi.find((item) => item.id === id);
    const punyaKoleksi = koleksi !== undefined;
    log.info({ id, punyaKoleksi });
    return koleksi;
  },
  ambilDaftarKoleksiBerdasarkanIdApk: (idApk) => {
    const daftarHasil = get().daftarKoleksi.filter(
      (item) => item.idApk === idApk
    );
    const jumlahHasil = daftarHasil.length;
    log.info({ idApk, jumlahHasil });
    return daftarHasil;
  },
}));
