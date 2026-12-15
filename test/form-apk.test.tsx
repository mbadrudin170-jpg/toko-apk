/// <reference types="jest" />

import FormApk from '../src/app/form-apk';
import { TipeUkuran, type ApkDummy } from '../src/dummy/apk-dummy';
import type { KoleksiDummy } from '../src/dummy/koleksi-dummy';
import type { PenggunaDummy } from '../src/dummy/pengguna-dummy';

let mockParamId: string | string[] | undefined;
const mockPush = jest.fn((rute: string): void => {
  void rute;
});
const mockBack = jest.fn((): void => undefined);
const mockTambahApk = jest.fn(
  async (apk: ApkDummy, idPenambah: string): Promise<void> => {
    void apk;
    void idPenambah;
  }
);
const mockTambahKoleksi = jest.fn(
  async (koleksi: KoleksiDummy): Promise<void> => {
    void koleksi;
  }
);
const mockTampilkanToast = jest.fn(
  (pesan: string, tipe: string, subjudul?: string): void => {
    void pesan;
    void tipe;
    void subjudul;
  }
);
const mockTampilkanSukses = jest.fn((pesan: string): void => {
  void pesan;
});
let mockDaftarPenggunaLet: PenggunaDummy[] = [];
let mockDaftarApkLet: ApkDummy[] = [];
let mockDaftarKoleksiLet: KoleksiDummy[] = [];
let mockIdPenggunaMasukLet: string | undefined;

jest.mock('expo-image', () => ({
  Image: () => null,
}));

jest.mock('expo-image-picker', () => ({
  requestMediaLibraryPermissionsAsync: jest.fn(async () => ({
    granted: true,
  })),
  launchImageLibraryAsync: jest.fn(async () => ({
    canceled: true,
    assets: [],
  })),
}));

jest.mock('expo-router', () => ({
  router: {
    push: (rute: string) => {
      mockPush(rute);
    },
    back: () => mockBack(),
  },
  useLocalSearchParams: () => ({ id: mockParamId }),
}));

jest.mock('../shared_react_native/src/componen', () => ({
  AppBar: () => null,
  Column: () => null,
  InputTeks: () => null,
  SafeArea: () => null,
  ThemedText: () => null,
  useToastStore: (
    pemilih: (keadaan: {
      tampilkanToast: (pesan: string, tipe: string, subjudul?: string) => void;
      tampilkanSukses: (pesan: string) => void;
    }) => unknown
  ) =>
    pemilih({
      tampilkanToast: mockTampilkanToast,
      tampilkanSukses: mockTampilkanSukses,
    }),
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

jest.mock('../src/store/apk-store', () => ({
  useApkStore: (
    pemilih: (keadaan: {
      daftarApk: ApkDummy[];
      tambahApk: (apk: ApkDummy, idPenambah: string) => Promise<void>;
    }) => unknown
  ) =>
    pemilih({
      daftarApk: mockDaftarApkLet,
      tambahApk: mockTambahApk,
    }),
}));

jest.mock('../src/store/koleksi-store', () => ({
  useKoleksiStore: (
    pemilih: (keadaan: {
      daftarKoleksi: KoleksiDummy[];
      tambahKoleksi: (koleksi: KoleksiDummy) => Promise<void>;
    }) => unknown
  ) =>
    pemilih({
      daftarKoleksi: mockDaftarKoleksiLet,
      tambahKoleksi: mockTambahKoleksi,
    }),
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
    }) => string | undefined
  ) => pemilih({ idPenggunaMasuk: mockIdPenggunaMasukLet }),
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
const penggunaBolehTambah: PenggunaDummy = {
  id: 'pengguna-1',
  nama: 'Pengguna Satu',
  bolehTambahApk: true,
};

const penggunaTidakBoleh: PenggunaDummy = {
  id: 'pengguna-2',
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

function kumpulkanTeks(nilai: unknown, hasil: string[]): void {
  if (typeof nilai === 'string') {
    hasil.push(nilai);
    return;
  }
  if (Array.isArray(nilai)) {
    for (const anak of nilai) {
      kumpulkanTeks(anak, hasil);
    }
    return;
  }
  if (adalahPohonElemen(nilai)) {
    kumpulkanTeks(nilai.props?.children, hasil);
  }
}

function cariElemenBerteksTepat(
  pohon: unknown,
  teksDicari: string
): PohonElemen {
  const semuaElemen: PohonElemen[] = [];
  kumpulkanElemen(pohon, semuaElemen);
  const ditemukan = semuaElemen.find((elemen) => {
    const teks: string[] = [];
    kumpulkanTeks(elemen.props?.children, teks);
    return teks.length === 1 && teks[0] === teksDicari;
  });
  if (ditemukan === undefined) {
    throw new Error(`Elemen berteks ${teksDicari} tidak ditemukan`);
  }
  return ditemukan;
}

describe('FormApk', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockParamId = penggunaBolehTambah.id;
    mockDaftarPenggunaLet = [penggunaBolehTambah, penggunaTidakBoleh];
    mockDaftarApkLet = [];
    mockDaftarKoleksiLet = [];
    mockIdPenggunaMasukLet = penggunaBolehTambah.id;
  });

  test('pengguna tidak ditemukan menampilkan teks tidak ditemukan', () => {
    mockParamId = 'tidak-ada';

    const teks: string[] = [];
    kumpulkanTeks(FormApk(), teks);

    expect(teks).toContain('Pengguna tidak ditemukan');
  });

  test('pengguna tanpa izin menampilkan teks izin', () => {
    mockParamId = penggunaTidakBoleh.id;

    const teks: string[] = [];
    kumpulkanTeks(FormApk(), teks);

    expect(teks).toContain('Tidak memiliki izin menambah APK');
  });

  test('pengguna berizin menampilkan tombol simpan bertuliskan Simpan', () => {
    const pohon = FormApk();
    const tombolSimpan = cariElemenBerteksTepat(pohon, 'Simpan');
    const teks: string[] = [];
    kumpulkanTeks(tombolSimpan.props?.children, teks);

    expect(tombolSimpan.props?.disabled).toBe(true);
    expect(teks).toEqual(['Simpan']);
  });
});
