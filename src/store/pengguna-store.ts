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
    const jumlahPengguna = hasil.length;
    log.info({ jumlahPengguna });
    set({ daftarPengguna: hasil, sudahDimuatPengguna: true });
  },
  muatPengguna: async () => {
    const sudahDimuatPengguna = get().sudahDimuatPengguna;
    const daftarPenggunaSaatIni = get().daftarPengguna;
    const jumlahDaftarPengguna = daftarPenggunaSaatIni.length;
    log.info({ sudahDimuatPengguna, jumlahDaftarPengguna });
    if (sudahDimuatPengguna) {
      return;
    }
    try {
      const hasil = await ambilSemuaPenggunaDiRepo();
      const jumlahHasil = hasil.length;
      log.info({ jumlahHasil });
      set({ daftarPengguna: hasil, sudahDimuatPengguna: true });
    } catch (error) {
      const pesanKesalahan = ambilPesanKesalahan(error);
      log.error({ pesanKesalahan });
    }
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
