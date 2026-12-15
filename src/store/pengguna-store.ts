import { create } from 'zustand';

import { log } from '../../shared_react_native/src/log/logger';

import { daftarPenggunaDummy } from '@/dummy/pengguna-dummy';
import type { PenggunaDummy } from '@/dummy/pengguna-dummy';

interface PenggunaState {
  daftarPengguna: PenggunaDummy[];
  tambahPengguna: (pengguna: PenggunaDummy) => void;
  hapusPengguna: (id: string) => void;
  ambilPenggunaBerdasarkanId: (id: string) => PenggunaDummy | undefined;
}

export const usePenggunaStore = create<PenggunaState>()((set, get) => ({
  daftarPengguna: daftarPenggunaDummy,
  tambahPengguna: (pengguna) => {
    const daftarBaru = [...get().daftarPengguna, pengguna];
    const idPengguna = pengguna.id;
    const jumlahDaftarPengguna = daftarBaru.length;
    log.info({ idPengguna, jumlahDaftarPengguna });
    set({ daftarPengguna: daftarBaru });
  },
  hapusPengguna: (id) => {
    const daftarBaru = get().daftarPengguna.filter((item) => item.id !== id);
    const jumlahDaftarPengguna = daftarBaru.length;
    log.info({ id, jumlahDaftarPengguna });
    set({ daftarPengguna: daftarBaru });
  },
  ambilPenggunaBerdasarkanId: (id) => {
    const pengguna = get().daftarPengguna.find((item) => item.id === id);
    const punyaPengguna = pengguna !== undefined;
    log.info({ id, punyaPengguna });
    return pengguna;
  },
}));
