/// <reference types="jest" />

import Index from '../src/app/(tabs)/index';
import { TipeUkuran, type ApkDummy } from '../src/dummy/apk-dummy';
import type { UlasanDummy } from '../src/dummy/ulasan-dummy';

let mockDaftarApkLet: ApkDummy[] = [];
let mockDaftarUlasanLet: UlasanDummy[] = [];
let mockSudahDimuatApk = true;
let mockSedangMemuatApk = false;
let mockGagalMuatApk = false;

jest.mock('expo-image', () => ({
  Image: () => null,
}));

jest.mock('expo-router', () => ({
  router: {
    push: jest.fn(),
  },
}));

jest.mock('../shared_react_native/src/componen', () => ({
  Column: () => null,
  SafeArea: () => null,
  SizedBox: () => null,
  ThemedText: () => null,
  Loading: () => null,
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

type KeadaanApkStore = {
  daftarApk: ApkDummy[];
  sudahDimuatApk: boolean;
  sedangMemuatApk: boolean;
  gagalMuatApk: boolean;
};

jest.mock('../src/store/apk-store', () => ({
  useApkStore: (pemilih: (keadaan: KeadaanApkStore) => unknown) =>
    pemilih({
      daftarApk: mockDaftarApkLet,
      sudahDimuatApk: mockSudahDimuatApk,
      sedangMemuatApk: mockSedangMemuatApk,
      gagalMuatApk: mockGagalMuatApk,
    }),
}));

jest.mock('../src/store/ulasan-store', () => ({
  useUlasanStore: (
    pemilih: (keadaan: { daftarUlasan: UlasanDummy[] }) => UlasanDummy[]
  ) => pemilih({ daftarUlasan: mockDaftarUlasanLet }),
}));

jest.mock('react', () => {
  const aktual: Record<string, unknown> = jest.requireActual('react');
  const hasilMock: Record<string, unknown> = { ...aktual };
  hasilMock.useMemo = <T,>(fabrik: () => T): T => fabrik();
  hasilMock.useCallback = (fabrik: unknown): unknown => fabrik;
  return hasilMock;
});

const apkSatu: ApkDummy = {
  id: 'apk-satu',
  applicationId: 'com.uji.aplikasi-satu',
  nama: 'Aplikasi Satu',
  subnama: 'Sosial',
  logo: 'https://example.invalid/logo-satu.png',
  urlApk: '',
  ukuran: 12,
  tipeUkuran: TipeUkuran.MB,
  jumlahUnduhan: 0,
};

const apkDua: ApkDummy = {
  id: 'apk-dua',
  applicationId: 'com.uji.aplikasi-dua',
  nama: 'Aplikasi Dua',
  subnama: 'Hiburan',
  logo: 'https://example.invalid/logo-dua.png',
  urlApk: '',
  ukuran: 24,
  tipeUkuran: TipeUkuran.MB,
  jumlahUnduhan: 0,
};

const ulasanSatu: UlasanDummy = {
  id: 'ulasan-1',
  idPengguna: 'pengguna-uji',
  idApk: apkSatu.id,
  ulasan: 'Ulasan uji',
  bintang: 4,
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
    throw new Error('Daftar beranda tidak ditemukan');
  }
  return propsDitemukan;
}

function ambilIdHasil(propsDaftar: Record<string, unknown>): string[] {
  const data: unknown = propsDaftar.data;
  if (!Array.isArray(data)) {
    throw new Error('Data daftar beranda bukan array');
  }
  const hasil: string[] = [];
  for (const item of data) {
    if (adalahObjekBerid(item)) {
      hasil.push(item.id);
    }
  }
  return hasil;
}

function ambilTeksKosong(propsDaftar: Record<string, unknown>): string[] {
  const teks: string[] = [];
  kumpulkanTeks(propsDaftar.ListEmptyComponent, teks);
  return teks;
}

function ambilTeks(pohon: unknown): string[] {
  const teks: string[] = [];
  kumpulkanTeks(pohon, teks);
  return teks;
}

describe('Index', () => {
  beforeEach(() => {
    mockDaftarApkLet = [apkSatu, apkDua];
    mockDaftarUlasanLet = [ulasanSatu];
    mockSudahDimuatApk = true;
    mockSedangMemuatApk = false;
    mockGagalMuatApk = false;
  });

  test('menampilkan daftar APK penuh dari store', () => {
    const propsDaftar = cariPropsDaftar(Index());

    expect(ambilIdHasil(propsDaftar)).toEqual([apkSatu.id, apkDua.id]);
  });

  test('menampilkan loading saat data awal belum dimuat', () => {
    mockSudahDimuatApk = false;
    mockSedangMemuatApk = true;

    const pohon = Index();
    const semuaElemen: PohonElemen[] = [];
    kumpulkanElemen(pohon, semuaElemen);
    const loading = semuaElemen.find(
      (elemen) => elemen.props?.testID === 'loading-beranda'
    );

    expect(loading).toBeDefined();
    expect(loading?.props?.pesan).toBe('Memuat APK...');
    expect(ambilTeks(pohon)).not.toContain('Belum ada APK');
  });

  test('menampilkan pesan gagal saat muat APK gagal', () => {
    mockSudahDimuatApk = false;
    mockSedangMemuatApk = false;
    mockGagalMuatApk = true;

    const pohon = Index();
    const semuaElemen: PohonElemen[] = [];
    kumpulkanElemen(pohon, semuaElemen);

    expect(ambilTeks(pohon)).toContain('Gagal memuat data');
    expect(ambilTeks(pohon)).toContain('Periksa koneksi lalu coba lagi.');
    expect(
      semuaElemen.some((elemen) => elemen.props?.testID === 'loading-beranda')
    ).toBe(false);
  });

  test('daftar kosong menampilkan teks kosong beranda', () => {
    mockDaftarApkLet = [];

    const propsDaftar = cariPropsDaftar(Index());
    const teksKosong = ambilTeksKosong(propsDaftar);

    expect(ambilIdHasil(propsDaftar)).toEqual([]);
    expect(teksKosong).toContain('Belum ada APK');
    expect(teksKosong).toContain('APK yang ditambahkan akan muncul di sini.');
  });
});
