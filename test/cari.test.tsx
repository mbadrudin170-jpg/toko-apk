/// <reference types="jest" />

import type { ReactElement } from 'react';

import Cari from '../src/app/(tabs)/cari';
import { TipeUkuran, type ApkDummy } from '../src/dummy/apk-dummy';
import type { UlasanDummy } from '../src/dummy/ulasan-dummy';

let mockKataCari = '';
const mockAturKataCari = (kataBaru: string): void => {
  mockKataCari = kataBaru;
};
let mockDaftarApkLet: ApkDummy[] = [];
let mockDaftarUlasanLet: UlasanDummy[] = [];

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
  InputTeks: () => null,
  Row: () => null,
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

jest.mock('react', () => {
  const aktual: Record<string, unknown> = jest.requireActual('react');
  const hasilMock: Record<string, unknown> = { ...aktual };
  hasilMock.useState = () => [mockKataCari, mockAturKataCari];
  hasilMock.useMemo = <T,>(fabrik: () => T): T => fabrik();
  hasilMock.useEffect = (): void => {};
  hasilMock.useCallback = (fabrik: () => unknown): unknown => fabrik();
  return hasilMock;
});

jest.mock('@legendapp/list/react-native', () => ({
  LegendList: () => null,
}));

jest.mock('../src/store/apk-store', () => ({
  useApkStore: (pemilih: (keadaan: { daftarApk: ApkDummy[] }) => ApkDummy[]) =>
    pemilih({ daftarApk: mockDaftarApkLet }),
}));

jest.mock('../src/store/ulasan-store', () => ({
  useUlasanStore: (
    pemilih: (keadaan: { daftarUlasan: UlasanDummy[] }) => UlasanDummy[]
  ) => pemilih({ daftarUlasan: mockDaftarUlasanLet }),
}));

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
  if (typeof nilai !== 'object' || nilai === null || !('id' in nilai)) {
    return false;
  }
  const idMentah: unknown = Reflect.get(nilai, 'id');
  return typeof idMentah === 'string';
}

type FungsiTanpaArgumen = () => void;

function adalahFungsiTanpaArgumen(nilai: unknown): nilai is FungsiTanpaArgumen {
  return typeof nilai === 'function';
}

type FungsiRenderItem = (info: { item: ApkDummy }) => ReactElement;

function adalahFungsiRenderItem(nilai: unknown): nilai is FungsiRenderItem {
  return typeof nilai === 'function';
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

function cariProps(
  pohon: unknown,
  predikat: (props: Record<string, unknown>) => boolean,
  konteks: string
): Record<string, unknown> {
  const semuaElemen: PohonElemen[] = [];
  kumpulkanElemen(pohon, semuaElemen);
  const ditemukan = semuaElemen.find((elemen) => {
    const props = elemen.props;
    return props !== undefined && predikat(props);
  });
  const propsDitemukan = ditemukan?.props;
  if (propsDitemukan === undefined) {
    throw new Error(`Elemen ${konteks} tidak ditemukan`);
  }
  return propsDitemukan;
}

function ambilPropsInput(pohon: unknown): Record<string, unknown> {
  return cariProps(
    pohon,
    (props) => props.placeholder === 'Cari',
    'input cari'
  );
}

function ambilPropsDaftar(pohon: unknown): Record<string, unknown> {
  return cariProps(
    pohon,
    (props) => 'data' in props && 'renderItem' in props,
    'daftar hasil cari'
  );
}

function ambilIdHasil(propsDaftar: Record<string, unknown>): string[] {
  const data: unknown = propsDaftar.data;
  if (!Array.isArray(data)) {
    throw new Error('Data daftar hasil cari bukan array');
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

describe('Cari', () => {
  beforeEach(() => {
    mockKataCari = '';
    mockDaftarApkLet = [apkSatu, apkDua];
    mockDaftarUlasanLet = [ulasanSatu];
  });

  test('kata kosong menampilkan daftar penuh', () => {
    const propsDaftar = ambilPropsDaftar(Cari());

    expect(ambilIdHasil(propsDaftar)).toEqual([apkSatu.id, apkDua.id]);
  });

  test('kata terisi menyaring nama tanpa membedakan huruf besar/kecil', () => {
    mockAturKataCari('  aplikasi SATU  ');

    const propsDaftar = ambilPropsDaftar(Cari());

    expect(ambilIdHasil(propsDaftar)).toEqual([apkSatu.id]);
  });

  test('kata terisi juga menyaring subnama', () => {
    mockAturKataCari('hiburan');

    const propsDaftar = ambilPropsDaftar(Cari());

    expect(ambilIdHasil(propsDaftar)).toEqual([apkDua.id]);
  });

  test('hasil kosong saat kata terisi menampilkan teks tidak cocok dan petunjuk', () => {
    mockAturKataCari('tidak-ada');

    const propsDaftar = ambilPropsDaftar(Cari());
    const teksKosong = ambilTeksKosong(propsDaftar);

    expect(ambilIdHasil(propsDaftar)).toEqual([]);
    expect(teksKosong).toContain('Tidak ada APK yang cocok');
    expect(teksKosong).toContain('Coba kata kunci lain.');
  });

  test('daftar memang kosong tanpa kata menampilkan teks belum ada APK', () => {
    mockDaftarApkLet = [];

    const propsDaftar = ambilPropsDaftar(Cari());
    const teksKosong = ambilTeksKosong(propsDaftar);

    expect(ambilIdHasil(propsDaftar)).toEqual([]);
    expect(teksKosong).toContain('Belum ada APK');
    expect(teksKosong).not.toContain('Coba kata kunci lain.');
  });

  test('kolom cari memakai label dan tombol hapus mengosongkan kata', () => {
    mockAturKataCari('abc');
    const labelDicari = 'Cari APK';
    const propsInput = ambilPropsInput(Cari());

    expect(propsInput.accessibilityHint).toBe(
      'Ketik nama atau subnama APK untuk menyaring daftar'
    );
    expect(propsInput.labelIkonKanan).toBe('Hapus kata cari');

    const padaTekanIkonKananMentah: unknown = propsInput.padaTekanIkonKanan;
    if (!adalahFungsiTanpaArgumen(padaTekanIkonKananMentah)) {
      throw new Error('padaTekanIkonKanan bukan fungsi');
    }
    padaTekanIkonKananMentah();

    expect(mockKataCari).toBe('');
  });

  test('renderItem meneruskan item dan teks rata-rata bintang', () => {
    const propsDaftar = ambilPropsDaftar(Cari());
    const renderItemMentah: unknown = propsDaftar.renderItem;
    if (!adalahFungsiRenderItem(renderItemMentah)) {
      throw new Error('renderItem daftar bukan fungsi');
    }
    const elemenBaris: unknown = renderItemMentah({ item: apkSatu });

    if (!adalahPohonElemen(elemenBaris)) {
      throw new Error('Hasil renderItem bukan elemen baris');
    }
    expect(elemenBaris.props?.item).toBe(apkSatu);
    expect(elemenBaris.props?.rataRataBintangTeks).toBe('4,0');
  });
});
