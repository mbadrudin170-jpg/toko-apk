/// <reference types="jest" />

import DetailApkPengembang from '../src/app/detail-apk-pengembang';
import { TipeUkuran, type ApkDummy } from '../src/dummy/apk-dummy';
import type { KoleksiDummy } from '../src/dummy/koleksi-dummy';

let mockParamId: string | undefined;
let mockDaftarApkLet: ApkDummy[] = [];
let mockDaftarKoleksiLet: KoleksiDummy[] = [];

jest.mock('@expo/vector-icons', () => ({
  Ionicons: () => null,
}));

jest.mock('expo-image', () => ({
  Image: () => null,
}));

const mockPush = jest.fn(
  (rute: { pathname: string; params?: Record<string, string> }): void => {
    void rute;
  }
);

jest.mock('react-native', () => ({
  Platform: {
    select: (pilihan: Record<string, unknown>) =>
      pilihan.default ?? Object.values(pilihan)[0],
  },
  Pressable: () => null,
  ScrollView: () => null,
  StyleSheet: {
    create: (gaya: Record<string, unknown>) => gaya,
  },
  View: () => null,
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
  Row: () => null,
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

jest.mock('../src/store/koleksi-store', () => ({
  useKoleksiStore: (
    pemilih: (keadaan: {
      ambilDaftarKoleksiBerdasarkanIdApk: (idApk: string) => KoleksiDummy[];
    }) => (idApk: string) => KoleksiDummy[]
  ) =>
    pemilih({
      ambilDaftarKoleksiBerdasarkanIdApk: (idApk: string) =>
        mockDaftarKoleksiLet.filter((item) => item.idApk === idApk),
    }),
}));

jest.mock('../src/store/apk-store', () => ({
  useApkStore: (
    pemilih: (keadaan: {
      ambilApkBerdasarkanId: (id: string) => ApkDummy | undefined;
    }) => (id: string) => ApkDummy | undefined
  ) =>
    pemilih({
      ambilApkBerdasarkanId: (id: string) =>
        mockDaftarApkLet.find((item) => item.id === id),
    }),
}));

const apkSatu: ApkDummy = {
  id: 'apk-1',
  applicationId: 'com.uji.aplikasi-satu',
  nama: 'Aplikasi Satu',
  subnama: 'Sosial',
  logo: 'https://example.invalid/logo-satu.png',
  urlApk: '',
  ukuran: 12,
  tipeUkuran: TipeUkuran.MB,
};

const apkTanpaSubnama: ApkDummy = {
  id: 'apk-2',
  applicationId: 'com.uji.aplikasi-dua',
  nama: 'Aplikasi Dua',
  subnama: '',
  logo: 'https://example.invalid/logo-dua.png',
  urlApk: '',
  ukuran: 24,
  tipeUkuran: TipeUkuran.MB,
};

const koleksiDuaApkSatu: KoleksiDummy = {
  id: 'koleksi-2',
  idApk: apkSatu.id,
  gambar: 'https://example.invalid/koleksi-dua.png',
  nomor: 2,
};

const koleksiSatuApkSatu: KoleksiDummy = {
  id: 'koleksi-1',
  idApk: apkSatu.id,
  gambar: 'https://example.invalid/koleksi-satu.png',
  nomor: 1,
};

const koleksiApkLain: KoleksiDummy = {
  id: 'koleksi-3',
  idApk: apkTanpaSubnama.id,
  gambar: 'https://example.invalid/koleksi-tiga.png',
  nomor: 1,
};

type PohonElemen = {
  props?: Record<string, unknown>;
};

type FungsiTekan = () => void;

function adalahFungsiTekan(nilai: unknown): nilai is FungsiTekan {
  return typeof nilai === 'function';
}

function adalahPohonElemen(nilai: unknown): nilai is PohonElemen {
  return (
    typeof nilai === 'object' &&
    nilai !== null &&
    'props' in nilai &&
    typeof nilai.props === 'object' &&
    nilai.props !== null
  );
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

function ambilSemuaTeks(pohon: unknown): string[] {
  const teks: string[] = [];
  kumpulkanTeks(pohon, teks);
  return teks;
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

function cariTombolUbah(pohon: unknown): PohonElemen | undefined {
  const semuaElemen: PohonElemen[] = [];
  kumpulkanElemen(pohon, semuaElemen);
  for (const elemen of semuaElemen) {
    const props = elemen.props;
    if (props === undefined || !('aksiKanan' in props)) {
      continue;
    }
    const aksiKanan: unknown = props.aksiKanan;
    const elemenAksi: PohonElemen[] = [];
    kumpulkanElemen(aksiKanan, elemenAksi);
    const tombol = elemenAksi.find((elemenDalam) => {
      const propsDalam = elemenDalam.props;
      return propsDalam !== undefined && 'onPress' in propsDalam;
    });
    if (tombol !== undefined) {
      return tombol;
    }
  }
  return undefined;
}

function kumpulkanSumberGambar(pohon: unknown): unknown[] {
  const semuaElemen: PohonElemen[] = [];
  kumpulkanElemen(pohon, semuaElemen);
  const sumber: unknown[] = [];
  for (const elemen of semuaElemen) {
    const props = elemen.props;
    if (props !== undefined && 'source' in props) {
      sumber.push(props.source);
    }
  }
  return sumber;
}

describe('DetailApkPengembang', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockDaftarApkLet = [apkSatu, apkTanpaSubnama];
    mockDaftarKoleksiLet = [
      koleksiDuaApkSatu,
      koleksiSatuApkSatu,
      koleksiApkLain,
    ];
    mockParamId = apkSatu.id;
  });

  test('apk ditemukan menampilkan detail di bawah logo', () => {
    const teks = ambilSemuaTeks(DetailApkPengembang());

    expect(teks).toContain(apkSatu.nama);
    expect(teks).toContain(apkSatu.subnama);
    expect(teks).toContain('Application ID');
    expect(teks).toContain(apkSatu.applicationId);
    expect(teks).toContain('Ukuran');
    expect(teks).toContain(`${apkSatu.ukuran} ${apkSatu.tipeUkuran}`);
    expect(teks).not.toContain('APK tidak ditemukan');
  });

  test('apk tanpa subnama tidak menampilkan baris subnama kosong', () => {
    mockParamId = apkTanpaSubnama.id;

    const teks = ambilSemuaTeks(DetailApkPengembang());

    expect(teks).toContain(apkTanpaSubnama.nama);
    expect(teks).toContain(apkTanpaSubnama.applicationId);
    expect(teks).not.toContain('');
  });

  test('apk ditemukan menampilkan daftar koleksi terurut nomor', () => {
    const pohon = DetailApkPengembang();
    const teks = ambilSemuaTeks(pohon);
    const sumber = kumpulkanSumberGambar(pohon);

    expect(teks).toContain('Koleksi');
    expect(teks).toContain('Foto 1');
    expect(teks).toContain('Foto 2');
    expect(teks.indexOf('Foto 1')).toBeLessThan(teks.indexOf('Foto 2'));
    expect(sumber).toContain(koleksiSatuApkSatu.gambar);
    expect(sumber).toContain(koleksiDuaApkSatu.gambar);
    expect(sumber).not.toContain(koleksiApkLain.gambar);
    expect(teks).not.toContain('Belum ada koleksi');
  });

  test('apk tanpa koleksi menampilkan keadaan koleksi kosong', () => {
    mockParamId = apkTanpaSubnama.id;
    mockDaftarKoleksiLet = [koleksiDuaApkSatu, koleksiSatuApkSatu];

    const teks = ambilSemuaTeks(DetailApkPengembang());

    expect(teks).toContain('Koleksi');
    expect(teks).toContain('Belum ada koleksi');
    expect(teks).not.toContain('Foto 1');
  });

  test('id tidak ditemukan menampilkan keadaan tidak ditemukan', () => {
    mockParamId = 'tidak-ada';

    const teks = ambilSemuaTeks(DetailApkPengembang());

    expect(teks).toContain('APK tidak ditemukan');
    expect(teks).not.toContain(apkSatu.nama);
    expect(teks).not.toContain('Koleksi');
  });

  test('tombol ubah membuka form dengan parameter idApk', () => {
    const pohon = DetailApkPengembang();
    const tombolUbah = cariTombolUbah(pohon);

    const padaTekanMentah: unknown = tombolUbah?.props?.onPress;
    expect(typeof padaTekanMentah).toBe('function');
    if (adalahFungsiTekan(padaTekanMentah)) {
      padaTekanMentah();
    }

    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/form-apk',
      params: { idApk: apkSatu.id },
    });
  });

  test('id kosong menampilkan keadaan tidak ditemukan', () => {
    mockParamId = undefined;

    const teks = ambilSemuaTeks(DetailApkPengembang());

    expect(teks).toContain('APK tidak ditemukan');
  });
});
