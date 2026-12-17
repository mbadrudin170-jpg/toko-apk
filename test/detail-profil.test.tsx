/// <reference types="jest" />

import DetailProfil from '../src/app/detail-profil';
import { TipeUkuran, type ApkDummy } from '../src/dummy/apk-dummy';
import type { PenggunaDummy } from '../src/dummy/pengguna-dummy';

let mockParamId: string | string[] | undefined;
const mockPush = jest.fn(
  (rute: { pathname: string; params?: Record<string, string> }): void => {
    void rute;
  }
);
let mockDaftarPenggunaLet: PenggunaDummy[] = [];
let mockDaftarApkLet: ApkDummy[] = [];

jest.mock('expo-image', () => ({
  Image: () => null,
}));

jest.mock('expo-router', () => ({
  router: {
    back: jest.fn(),
    push: (rute: { pathname: string; params?: Record<string, string> }) => {
      mockPush(rute);
    },
  },
  useLocalSearchParams: () => ({ id: mockParamId }),
}));

jest.mock('../shared_react_native/src/componen', () => ({
  AppBar: () => null,
  Column: () => null,
  SafeArea: () => null,
  SizedBox: () => null,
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

jest.mock('@legendapp/list/react-native', () => ({
  LegendList: () => null,
}));

jest.mock('../src/store/apk-store', () => ({
  useApkStore: (pemilih: (keadaan: { daftarApk: ApkDummy[] }) => ApkDummy[]) =>
    pemilih({ daftarApk: mockDaftarApkLet }),
}));

jest.mock('../src/store/pengguna-store', () => ({
  usePenggunaStore: (
    pemilih: (keadaan: { daftarPengguna: PenggunaDummy[] }) => PenggunaDummy[]
  ) => pemilih({ daftarPengguna: mockDaftarPenggunaLet }),
}));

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

const apkMilikPengguna: ApkDummy = {
  id: 'apk-1',
  idPenambah: penggunaBolehTambah.id,
  applicationId: 'com.uji.aplikasi-satu',
  nama: 'Aplikasi Satu',
  subnama: 'Sosial',
  logo: 'https://example.invalid/logo-satu.png',
  urlApk: '',
  ukuran: 12,
  tipeUkuran: TipeUkuran.MB,
  jumlahUnduhan: 0,
};

const apkMilikLain: ApkDummy = {
  id: 'apk-2',
  idPenambah: penggunaTidakBoleh.id,
  applicationId: 'com.uji.aplikasi-dua',
  nama: 'Aplikasi Dua',
  subnama: 'Hiburan',
  logo: 'https://example.invalid/logo-dua.png',
  urlApk: '',
  ukuran: 24,
  tipeUkuran: TipeUkuran.MB,
  jumlahUnduhan: 0,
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

type ObjekBerid = {
  id: string;
};

function adalahObjekBerid(nilai: unknown): nilai is ObjekBerid {
  return (
    typeof nilai === 'object' &&
    nilai !== null &&
    'id' in nilai &&
    typeof Reflect.get(nilai, 'id') === 'string'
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

function cariPropsDaftar(pohon: unknown): Record<string, unknown> {
  const semuaElemen: PohonElemen[] = [];
  kumpulkanElemen(pohon, semuaElemen);
  const ditemukan = semuaElemen.find((elemen) => {
    const props = elemen.props;
    return props !== undefined && 'data' in props && 'renderItem' in props;
  });
  const propsDitemukan = ditemukan?.props;
  if (propsDitemukan === undefined) {
    throw new Error('Daftar aplikasi pengguna tidak ditemukan');
  }
  return propsDitemukan;
}

function ambilIdHasil(propsDaftar: Record<string, unknown>): string[] {
  const data: unknown = propsDaftar.data;
  if (!Array.isArray(data)) {
    throw new Error('Data daftar aplikasi bukan array');
  }
  const hasil: string[] = [];
  for (const item of data) {
    if (adalahObjekBerid(item)) {
      hasil.push(item.id);
    }
  }
  return hasil;
}

function ambilSemuaTeks(pohon: unknown): string[] {
  const teks: string[] = [];
  kumpulkanTeks(pohon, teks);
  return teks;
}

describe('DetailProfil', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockDaftarPenggunaLet = [penggunaBolehTambah, penggunaTidakBoleh];
    mockDaftarApkLet = [apkMilikPengguna, apkMilikLain];
    mockParamId = penggunaBolehTambah.id;
  });

  test('pengguna tidak ditemukan menampilkan teks tidak ditemukan', () => {
    mockParamId = 'tidak-ada';

    const teks = ambilSemuaTeks(DetailProfil());

    expect(teks).toContain('Pengguna tidak ditemukan');
  });

  test('pengguna berizin menampilkan hanya APK miliknya', () => {
    const pohon = DetailProfil();
    const propsDaftar = cariPropsDaftar(pohon);
    const teks = ambilSemuaTeks(pohon);

    expect(ambilIdHasil(propsDaftar)).toEqual([apkMilikPengguna.id]);
    expect(teks).toContain('Boleh menambah APK');
    expect(teks).toContain('Kelola Aplikasi');
  });

  test('pengguna tanpa izin menampilkan teks izin dan tanpa daftar aplikasi', () => {
    mockParamId = penggunaTidakBoleh.id;

    const pohon = DetailProfil();
    const teks = ambilSemuaTeks(pohon);

    expect(teks).toContain('Tidak boleh menambah APK');
    expect(() => cariPropsDaftar(pohon)).toThrow(
      'Daftar aplikasi pengguna tidak ditemukan'
    );
  });

  test('pengguna berizin tanpa APK menampilkan teks kosong daftar', () => {
    mockDaftarApkLet = [apkMilikLain];

    const propsDaftar = cariPropsDaftar(DetailProfil());
    const teksKosong: string[] = [];
    kumpulkanTeks(propsDaftar.ListEmptyComponent, teksKosong);

    expect(teksKosong).toContain('Belum ada APK yang diunggah');
  });
});
