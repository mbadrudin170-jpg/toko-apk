/// <reference types="jest" />

import type { ReactElement } from 'react';

import Login from '../src/app/login';
import type { PenggunaDummy } from '../src/dummy/pengguna-dummy';

const mockMasuk = jest.fn((idPengguna: string): void => {
  void idPengguna;
});
const mockReplace = jest.fn((rute: string): void => {
  void rute;
});
let mockDaftarPengguna: PenggunaDummy[] = [];

jest.mock('expo-router', () => ({
  router: {
    back: jest.fn(),
    replace: (rute: string) => {
      mockReplace(rute);
    },
  },
  useLocalSearchParams: () => ({}),
}));

jest.mock('../shared_react_native/src/componen', () => ({
  AppBar: () => null,
  Column: () => null,
  SafeArea: () => null,
  ThemedText: () => null,
}));

jest.mock('../shared_react_native/src/tema/use-theme', () => ({
  useTheme: () => ({
    text: '#000000',
    background: '#ffffff',
    backgroundElement: '#F0F0F3',
    backgroundSelected: '#E0E1E6',
    textSecondary: '#60646C',
  }),
}));

jest.mock('../shared_react_native/src/log/logger', () => ({
  log: {
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  },
  ambilPesanKesalahan: (kesalahan: unknown) => String(kesalahan),
}));

jest.mock('../src/store/pengguna-store', () => ({
  usePenggunaStore: (
    pemilih: (keadaan: { daftarPengguna: PenggunaDummy[] }) => PenggunaDummy[]
  ) => pemilih({ daftarPengguna: mockDaftarPengguna }),
}));

jest.mock('../src/store/sesi-store', () => ({
  useSesiStore: (
    pemilih: (keadaan: { masuk: (id: string) => void }) => unknown
  ) =>
    pemilih({
      masuk: mockMasuk,
    }),
}));

const penggunaSatu: PenggunaDummy = {
  id: '1',
  nama: 'Pengguna Satu',
  bolehTambahApk: true,
};

const penggunaDua: PenggunaDummy = {
  id: '2',
  nama: 'Pengguna Dua',
  bolehTambahApk: false,
};

type PohonElemen = {
  props?: Record<string, unknown>;
};

function adalahPohonElemen(nilai: unknown): nilai is PohonElemen {
  return (
    typeof nilai === 'object' &&
    nilai !== null &&
    'props' in nilai &&
    typeof nilai.props === 'object' &&
    nilai.props !== null
  );
}

function kumpulkanElemen(nilai: unknown, hasil: PohonElemen[]): void {
  if (Array.isArray(nilai)) {
    for (const anak of nilai) {
      kumpulkanElemen(anak, hasil);
    }
    return;
  }
  if (adalahPohonElemen(nilai)) {
    hasil.push(nilai);
    kumpulkanElemen(nilai.props?.children, hasil);
  }
}

function cariElemenBerlabel(pohon: unknown, labelDicari: string): PohonElemen {
  const semuaElemen: PohonElemen[] = [];
  kumpulkanElemen(pohon, semuaElemen);
  const ditemukan = semuaElemen.find(
    (elemen) => elemen.props?.accessibilityLabel === labelDicari
  );
  if (ditemukan === undefined) {
    throw new Error(`Elemen berlabel ${labelDicari} tidak ditemukan`);
  }
  return ditemukan;
}

type FungsiTekan = () => void;

function adalahFungsiTekan(nilai: unknown): nilai is FungsiTekan {
  return typeof nilai === 'function';
}

function ambilFungsiTekan(elemen: PohonElemen): FungsiTekan {
  const padaTekanMentah: unknown = elemen.props?.onPress;
  if (!adalahFungsiTekan(padaTekanMentah)) {
    throw new Error('onPress elemen bukan fungsi');
  }
  return padaTekanMentah;
}

function renderLogin(): ReactElement {
  return Login();
}

describe('Login', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockDaftarPengguna = [penggunaSatu, penggunaDua];
  });

  test('menampilkan satu tombol per pengguna terdaftar dengan label aksesibilitas', () => {
    const pohon = renderLogin();

    const tombolSatu = cariElemenBerlabel(pohon, 'Masuk sebagai Pengguna Satu');
    const tombolDua = cariElemenBerlabel(pohon, 'Masuk sebagai Pengguna Dua');

    expect(tombolSatu.props?.accessibilityRole).toBe('button');
    expect(tombolDua.props?.accessibilityRole).toBe('button');
  });

  test('menekan pengguna kedua memanggil masuk dan mengganti rute ke profil', () => {
    const pohon = renderLogin();
    const tombolDua = cariElemenBerlabel(pohon, 'Masuk sebagai Pengguna Dua');

    ambilFungsiTekan(tombolDua)();

    expect(mockMasuk).toHaveBeenCalledWith(penggunaDua.id);
    expect(mockReplace).toHaveBeenCalledWith('/(tabs)/profil');
  });
});
