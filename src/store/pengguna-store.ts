import { create } from 'zustand';

import { log } from '../../shared_react_native/src/log/logger';
import {
  ambilSemuaPengguna,
  hapusPengguna as hapusPenggunaDiRepo,
  tambahPengguna as tambahPenggunaDiRepo,
  ubahPengguna as ubahPenggunaDiRepo,
} from '../repo/pengguna-repo';

import type { PenggunaDummy } from '@/dummy/pengguna-dummy';
import { daftarPenggunaDummy } from '@/dummy/pengguna-dummy';

interface PenggunaState {
  daftarPengguna: PenggunaDummy[];
  ambilSemuaPengguna: () => Promise<void>;
  tambahPengguna: (pengguna: PenggunaDummy) => Promise<void>;
  ubahPengguna: (
    id: string,
    perubahan: { nama: string; gambar?: string }
  ) => Promise<void>;
  hapusPengguna: (id: string) => Promise<void>;
  ambilPenggunaBerdasarkanId: (id: string) => PenggunaDummy | undefined;
}

export const usePenggunaStore = create<PenggunaState>()((set, get) => ({
  daftarPengguna: daftarPenggunaDummy,
  ambilSemuaPengguna: async () => {
    const hasil = await ambilSemuaPengguna();
    const jumlahPengguna = hasil.length;
    log.info({ jumlahPengguna });
    set({ daftarPengguna: hasil });
  },
  tambahPengguna: async (pengguna) => {
    const penggunaTersimpan = await tambahPenggunaDiRepo(pengguna);
    const daftarBaru = [...get().daftarPengguna, penggunaTersimpan];
    const idPengguna = penggunaTersimpan.id;
    const jumlahDaftarPengguna = daftarBaru.length;
    log.info({ idPengguna, jumlahDaftarPengguna });
    set({ daftarPengguna: daftarBaru });
  },
  ubahPengguna: async (id, perubahan) => {
    const namaBaru = perubahan.nama;
    const gambarBaru = perubahan.gambar;
    const punyaGambar = gambarBaru !== undefined;
    const penggunaTersimpan = await ubahPenggunaDiRepo(id, perubahan);
    const daftarBaru = get().daftarPengguna.map((item) =>
      item.id === id ? penggunaTersimpan : item
    );
    log.info({ id, namaBaru, punyaGambar });
    set({ daftarPengguna: daftarBaru });
  },
  hapusPengguna: async (id) => {
    await hapusPenggunaDiRepo(id);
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
