import { create } from 'zustand';

import {
  ambilPesanKesalahan,
  log,
} from '../../shared_react_native/src/log/logger';
import {
  ambilSemuaPengguna as ambilSemuaPenggunaDiRepo,
  hapusPengguna as hapusPenggunaDiRepo,
  tambahPengguna as tambahPenggunaDiRepo,
  ubahPengguna as ubahPenggunaDiRepo,
} from '../repo/pengguna-repo';

import type { PenggunaDummy } from '@/dummy/pengguna-dummy';

interface PenggunaState {
  daftarPengguna: PenggunaDummy[];
  sudahDimuatPengguna: boolean;
  ambilSemuaPengguna: () => Promise<void>;
  muatPengguna: () => Promise<void>;
  tambahPengguna: (pengguna: PenggunaDummy) => Promise<void>;
  ubahPengguna: (
    id: string,
    perubahan: { nama: string; gambar?: string }
  ) => Promise<void>;
  hapusPengguna: (id: string) => Promise<void>;
  ambilPenggunaBerdasarkanId: (id: string) => PenggunaDummy | undefined;
}

export const usePenggunaStore = create<PenggunaState>()((set, get) => ({
  daftarPengguna: [],
  sudahDimuatPengguna: false,
  ambilSemuaPengguna: async () => {
    const hasil = await ambilSemuaPenggunaDiRepo();
    set({ daftarPengguna: hasil, sudahDimuatPengguna: true });
  },
  muatPengguna: async () => {
    const sudahDimuatPengguna = get().sudahDimuatPengguna;
    if (sudahDimuatPengguna) {
      return;
    }
    try {
      const hasil = await ambilSemuaPenggunaDiRepo();
      set({ daftarPengguna: hasil, sudahDimuatPengguna: true });
    } catch (error) {
      const pesanKesalahan = ambilPesanKesalahan(error);
      log.error({ pesanKesalahan });
    }
  },
  tambahPengguna: async (pengguna) => {
    await tambahPenggunaDiRepo(pengguna);
    const daftarBaru = [...get().daftarPengguna, pengguna];
    log.debug({
      operasi: 'tambahPenggunaStore',
      id: pengguna.id,
      nama: pengguna.nama,
    });
    set({ daftarPengguna: daftarBaru });
  },
  ubahPengguna: async (id, perubahan) => {
    await ubahPenggunaDiRepo(id, perubahan);
    const daftarBaru = get().daftarPengguna.map((item) =>
      item.id === id ? { ...item, ...perubahan } : item
    );
    log.debug({ operasi: 'ubahPenggunaStore', id, namaBaru: perubahan.nama });
    set({ daftarPengguna: daftarBaru });
  },
  hapusPengguna: async (id) => {
    await hapusPenggunaDiRepo(id);
    const daftarBaru = get().daftarPengguna.filter((item) => item.id !== id);
    set({ daftarPengguna: daftarBaru });
  },
  ambilPenggunaBerdasarkanId: (id) => {
    const pengguna = get().daftarPengguna.find((item) => item.id === id);
    return pengguna;
  },
}));
