/// <reference types="jest" />

import Profil from '../src/app/(tabs)/profil';
import type { PenggunaDummy } from '../src/dummy/pengguna-dummy';

const mockPush = jest.fn(
  (
    rute: { pathname: string; params?: Record<string, string> } | string
  ): void => {
    void rute;
  }
);
const mockKeluar = jest.fn((): void => undefined);
let mockDaftarPenggunaLet: PenggunaDummy[] = [];
let mockIdPenggunaMasukLet: string | undefined;

jest.mock('expo-image', () => ({
  Image: () => null,
}));

jest.mock('@react-native-google-signin/google-signin', () => ({
  GoogleSignin: {
    configure: jest.fn(),
    hasPlayServices: jest.fn(async () => true),
    signIn: jest.fn(async () => ({ type: 'cancelled', data: null })),
    signOut: jest.fn(async () => null),
  },
}));

jest.mock('../src/lib/supabase', () => ({
  klienSupabase: null,
}));

jest.mock('expo-router', () => ({
  router: {
    push: (
      rute: { pathname: string; params?: Record<string, string> } | string
    ) => {
      mockPush(rute);
    },
  },
}));

jest.mock('../shared_react_native/src/componen', () => ({
  Column: () => null,
  DialogKonfirmasi: () => null,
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
  ) => pemilih({ daftarPengguna: mockDaftarPenggunaLet }),
}));

jest.mock('../src/store/sesi-store', () => ({
  useSesiStore: (
    pemilih: (keadaan: {
      idPenggunaMasuk: string | undefined;
      keluar: () => void;
    }) => unknown
  ) =>
    pemilih({
      idPenggunaMasuk: mockIdPenggunaMasukLet,
      keluar: mockKeluar,
    }),
}));

jest.mock('react', () => {
  const aktual: Record<string, unknown> = jest.requireActual('react');
  const hasilMock: Record<string, unknown> = { ...aktual };
  hasilMock.useState = <T,>(nilaiAwal: T): [T, (nilai: T) => void] => [
    nilaiAwal,
    () => undefined,
  ];
  return hasilMock;
});

const penggunaSatu: PenggunaDummy = {
  id: 'pengguna-1',
  nama: 'Pengguna Satu',
  bolehTambahApk: true,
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

function anakMengandungTeks(nilai: unknown, teksDicari: string): boolean {
  if (typeof nilai === 'string') {
    return nilai === teksDicari;
  }
  if (Array.isArray(nilai)) {
    return nilai.some((anak) => anakMengandungTeks(anak, teksDicari));
  }
  if (adalahPohonElemen(nilai)) {
    return anakMengandungTeks(nilai.props?.children, teksDicari);
  }
  return false;
}

function cariTombolDenganTeks(pohon: unknown, teksDicari: string): PohonElemen {
  const semuaElemen: PohonElemen[] = [];
  kumpulkanElemen(pohon, semuaElemen);
  const ditemukan = semuaElemen.find(
    (elemen) =>
      adalahFungsiTekan(elemen.props?.onPress) &&
      anakMengandungTeks(elemen.props.children, teksDicari)
  );
  if (ditemukan === undefined) {
    throw new Error(`Tombol berteks ${teksDicari} tidak ditemukan`);
  }
  return ditemukan;
}

describe('Profil', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockDaftarPenggunaLet = [penggunaSatu];
    mockIdPenggunaMasukLet = undefined;
  });

  test('belum masuk menampilkan tombol Masuk dan Pengaturan tanpa tombol Keluar', () => {
    const pohon = Profil();

    const tombolMasuk = cariTombolDenganTeks(pohon, 'Masuk');
    const tombolPengaturan = cariTombolDenganTeks(pohon, 'Pengaturan');

    expect(tombolPengaturan.props?.accessibilityRole).toBe('button');
    expect(() => cariElemenBerlabel(pohon, 'Keluar')).toThrow(
      'Elemen berlabel Keluar tidak ditemukan'
    );
  });

  test('menekan Masuk saat belum masuk membuka rute login', () => {
    const pohon = Profil();
    const tombolMasuk = cariTombolDenganTeks(pohon, 'Masuk');

    ambilFungsiTekan(tombolMasuk)();

    expect(mockPush).toHaveBeenCalledWith('/login');
  });

  test('menekan Pengaturan membuka rute pengaturan', () => {
    const pohon = Profil();
    const tombolPengaturan = cariTombolDenganTeks(pohon, 'Pengaturan');

    ambilFungsiTekan(tombolPengaturan)();

    expect(mockPush).toHaveBeenCalledWith({ pathname: '/pengaturan' });
  });

  test('sudah masuk menampilkan tombol Keluar dan membuka detail profil saat ditekan', () => {
    mockIdPenggunaMasukLet = penggunaSatu.id;
    const pohon = Profil();

    const tombolKeluar = cariElemenBerlabel(pohon, 'Keluar');
    const tombolProfil = cariTombolDenganTeks(pohon, penggunaSatu.nama);

    expect(tombolKeluar.props?.accessibilityRole).toBe('button');

    ambilFungsiTekan(tombolProfil)();

    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/detail-profil',
      params: { id: penggunaSatu.id },
    });
  });
});
