/// <reference types="jest" />

import { File, type DownloadTask } from 'expo-file-system';
import { getContentUriAsync } from 'expo-file-system/legacy';
import { startActivityAsync } from 'expo-intent-launcher';

import DetailApk from '../src/app/detail-apk';
import { TipeUkuran, type ApkDummy } from '../src/dummy/apk-dummy';
import type { KoleksiDummy } from '../src/dummy/koleksi-dummy';
import type { UlasanDummy } from '../src/dummy/ulasan-dummy';

type PohonElemen = {
  props?: Record<string, unknown>;
};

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

function cariTombolInstall(pemilikPohon: unknown): PohonElemen | undefined {
  const semuaElemen = kumpulkanElemenTerluas(pemilikPohon);
  return semuaElemen.find((elemen) => {
    const props = elemen.props;
    if (props === undefined || !('onPress' in props)) {
      return false;
    }
    return anakMengandungTeks(props.children, 'Install');
  });
}

function ambilElemenRumah(nilai: unknown): PohonElemen | undefined {
  if (Array.isArray(nilai)) {
    for (const anak of nilai) {
      const hasil = ambilElemenRumah(anak);
      if (hasil !== undefined) {
        return hasil;
      }
    }
    return undefined;
  }
  if (adalahPohonElemen(nilai)) {
    return nilai;
  }
  return undefined;
}

let mockParamId: string | string[] | undefined;
const mockCanGoBack = jest.fn((): boolean => true);
const mockBack = jest.fn((): void => undefined);
const mockReplace = jest.fn((rute: string): void => {
  void rute;
});
let mockDaftarApkLet: ApkDummy[] = [];
let mockSemuaKoleksiLet: KoleksiDummy[] = [];
let mockDaftarUlasanLet: UlasanDummy[] = [];

jest.mock('@expo/vector-icons', () => ({
  Ionicons: () => null,
}));

jest.mock('expo-image', () => ({
  Image: () => null,
}));

jest.mock('expo-router', () => ({
  router: {
    canGoBack: () => mockCanGoBack(),
    back: () => mockBack(),
    replace: (rute: string) => {
      mockReplace(rute);
    },
  },
  useLocalSearchParams: () => ({ id: mockParamId }),
}));

jest.mock('expo-file-system', () => {
  class FileUji {
    readonly uri: string;
    exists = false;

    constructor(direktori: string, nama: string) {
      this.uri = `file://${direktori}/${nama}`;
    }

    delete(): void {
      this.exists = false;
    }

    static createDownloadTask = jest.fn();
  }

  return {
    File: FileUji,
    Paths: {
      cache: 'cache-uji',
    },
  };
});

jest.mock('expo-file-system/legacy', () => ({
  getContentUriAsync: jest.fn(
    async () => 'content://android-external/uji/apk.apk'
  ),
}));

jest.mock('expo-intent-launcher', () => ({
  startActivityAsync: jest.fn(async () => ({ resultCode: -1 })),
}));

jest.mock('react-native', () => ({
  Modal: () => null,
  Pressable: () => null,
  StyleSheet: {
    create: (gaya: Record<string, unknown>) => gaya,
  },
  TouchableOpacity: () => null,
  View: () => null,
  useWindowDimensions: () => ({ width: 390, height: 840 }),
}));

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

jest.mock('react-native-svg', () => ({
  __esModule: true,
  default: () => null,
  Circle: () => null,
}));

jest.mock('../shared_react_native/src/componen', () => ({
  AppBar: () => null,
  Column: () => null,
  Row: () => null,
  SafeArea: () => null,
  SizedBox: () => null,
  ThemedText: () => null,
}));

jest.mock('../shared_react_native/src/componen/input-text/input-teks', () => ({
  InputTeks: () => null,
}));

jest.mock('../shared_react_native/src/tema/theme', () => ({
  Spacing: {
    half: 2,
    one: 4,
    two: 8,
    three: 16,
    four: 24,
    five: 32,
    six: 64,
  },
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

jest.mock('../src/store/koleksi-store', () => ({
  useKoleksiStore: (
    pemilih: (keadaan: { daftarKoleksiStore: KoleksiDummy[] }) => KoleksiDummy[]
  ) => pemilih({ daftarKoleksiStore: mockSemuaKoleksiLet }),
}));

jest.mock('../src/store/ulasan-store', () => ({
  useUlasanStore: (
    pemilih: (keadaan: {
      daftarUlasan: UlasanDummy[];
      tambahUlasan: (ulasan: UlasanDummy) => Promise<UlasanDummy>;
    }) => unknown
  ) => pemilih({ daftarUlasan: mockDaftarUlasanLet, tambahUlasan: jest.fn() }),
}));

jest.mock('../src/store/sesi-store', () => ({
  useSesiStore: (
    pemilih: (keadaan: {
      idPenggunaMasuk: string | undefined;
    }) => string | undefined
  ) => pemilih({ idPenggunaMasuk: 'uuid-penguji' }),
}));

jest.mock('../shared_react_native/src/componen/toast/toast-store', () => ({
  useToastStore: (
    pemilih: (keadaan: { tampilkanGagal: (pesan: string) => void }) => unknown
  ) => pemilih({ tampilkanGagal: jest.fn() }),
}));

jest.mock('expo-crypto', () => ({
  randomUUID: () => '11111111-2222-4333-8444-555555555555',
}));

jest.mock('react', () => {
  const aktual: Record<string, unknown> = jest.requireActual('react');
  const hasilMock: Record<string, unknown> = { ...aktual };
  hasilMock.useState = <T,>(nilaiAwal: T): [T, (nilai: T) => void] => [
    nilaiAwal,
    () => undefined,
  ];
  hasilMock.useMemo = <T,>(fabrik: () => T): T => fabrik();
  hasilMock.useCallback = <T,>(fungsi: T): T => fungsi;
  hasilMock.useEffect = (): void => undefined;
  hasilMock.useRef = <T,>(nilaiAwal: T): { current: T } => ({
    current: nilaiAwal,
  });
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

const apkDenganBerkas: ApkDummy = {
  ...apkSatu,
  id: 'apk-dua',
  urlApk: 'https://example.invalid/aplikasi-dua.apk',
};

const koleksiSatu: KoleksiDummy = {
  id: 'koleksi-1',
  idApk: apkSatu.id,
  gambar: 'https://example.invalid/koleksi-satu.png',
  nomor: 1,
};

const koleksiLain: KoleksiDummy = {
  id: 'koleksi-2',
  idApk: 'apk-lain',
  gambar: 'https://example.invalid/koleksi-lain.png',
  nomor: 1,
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

type FungsiTekan = () => void;

function adalahFungsiTekan(nilai: unknown): nilai is FungsiTekan {
  return typeof nilai === 'function';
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

function adalahTugasUnduh(nilai: unknown): nilai is DownloadTask {
  return (
    typeof nilai === 'object' &&
    nilai !== null &&
    'downloadAsync' in nilai &&
    typeof Reflect.get(nilai, 'downloadAsync') === 'function'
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

type FungsiKomponenUi = (props: Record<string, unknown>) => unknown;

const NAMA_SUBKOMPONEN_INTERNAL = new Set([
  'BagianDetailApk',
  'BagianMengunduh',
  'BarisKoleksi',
]);

function adalahFungsiKomponenUi(nilai: unknown): nilai is FungsiKomponenUi {
  return typeof nilai === 'function';
}

function adalahObjekRekam(nilai: unknown): nilai is Record<string, unknown> {
  return typeof nilai === 'object' && nilai !== null;
}

function ambilFungsiRender(nilai: unknown): FungsiKomponenUi | undefined {
  if (adalahFungsiKomponenUi(nilai)) {
    const namaFungsi: unknown = Reflect.get(nilai, 'name');
    if (
      typeof namaFungsi === 'string' &&
      NAMA_SUBKOMPONEN_INTERNAL.has(namaFungsi)
    ) {
      return nilai;
    }
    return undefined;
  }
  if (typeof nilai === 'object' && nilai !== null) {
    const tipeDalam: unknown = Reflect.get(nilai, 'type');
    if (adalahFungsiKomponenUi(tipeDalam)) {
      return ambilFungsiRender(tipeDalam);
    }
  }
  return undefined;
}

function renderKomponenUi(nilai: unknown): unknown {
  if (!adalahPohonElemen(nilai)) {
    return undefined;
  }
  const tipeMentah: unknown = Reflect.get(nilai, 'type');
  const fungsiRender = ambilFungsiRender(tipeMentah);
  if (fungsiRender === undefined) {
    return undefined;
  }
  const propsMentah: unknown = nilai.props;
  if (!adalahObjekRekam(propsMentah)) {
    return undefined;
  }
  return fungsiRender(propsMentah);
}

function kembangkanKomponenUi(nilai: unknown): unknown {
  let hasilRender: unknown = renderKomponenUi(nilai);
  let iterasi = 0;
  while (hasilRender !== undefined && iterasi < 5) {
    const hasilBerikut: unknown = renderKomponenUi(hasilRender);
    if (hasilBerikut === undefined) {
      break;
    }
    hasilRender = hasilBerikut;
    iterasi += 1;
  }
  return hasilRender;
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
    const hasilRender = kembangkanKomponenUi(nilai);
    if (hasilRender !== undefined) {
      kumpulkanTeks(hasilRender, hasil);
      return;
    }
    kumpulkanTeks(nilai.props?.children, hasil);
  }
}

function kumpulkanElemenTerluas(nilai: unknown): PohonElemen[] {
  const hasil: PohonElemen[] = [];
  const kumpulkan = (target: unknown, batas: number): void => {
    if (batas <= 0) {
      return;
    }
    if (Array.isArray(target)) {
      for (const anak of target) {
        kumpulkan(anak, batas);
      }
      return;
    }
    if (!adalahPohonElemen(target)) {
      return;
    }
    hasil.push(target);
    const hasilRender = kembangkanKomponenUi(target);
    if (hasilRender !== undefined) {
      kumpulkan(hasilRender, batas - 1);
      return;
    }
    kumpulkan(target.props?.children, batas);
  };
  kumpulkan(nilai, 6);
  return hasil;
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
    throw new Error('Daftar koleksi tidak ditemukan');
  }
  return propsDitemukan;
}

function ambilIdHasil(propsDaftar: Record<string, unknown>): string[] {
  const data: unknown = propsDaftar.data;
  if (!Array.isArray(data)) {
    throw new Error('Data daftar koleksi bukan array');
  }
  const hasil: string[] = [];
  for (const item of data) {
    if (adalahObjekBerid(item)) {
      hasil.push(item.id);
    }
  }
  return hasil;
}

describe('DetailApk', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(File.createDownloadTask).mockReset();
    mockParamId = apkSatu.id;
    mockDaftarApkLet = [apkSatu];
    mockSemuaKoleksiLet = [koleksiSatu, koleksiLain];
    mockDaftarUlasanLet = [];
  });

  test('unduhan APK dibuka dengan alamat content setelah diunduh', async () => {
    mockParamId = apkDenganBerkas.id;
    mockDaftarApkLet = [apkDenganBerkas];
    const tugasUnduh: unknown = {
      downloadAsync: jest.fn(async () => ({
        uri: 'file://cache-uji/apk-dua.apk',
      })),
    };
    jest.mocked(File.createDownloadTask).mockImplementation(() => {
      if (!adalahTugasUnduh(tugasUnduh)) {
        throw new Error('Tugas unduh tidak valid');
      }
      return tugasUnduh;
    });

    const pohon = ambilElemenRumah(DetailApk());
    const tombolInstall = cariTombolInstall(pohon);
    const padaTekan = tombolInstall?.props?.onPress;
    if (!adalahFungsiTekan(padaTekan)) {
      throw new Error('Handler tombol Install tidak ditemukan');
    }
    await padaTekan();

    expect(getContentUriAsync).toHaveBeenCalledWith(
      'file://cache-uji/apk-dua.apk'
    );
    expect(startActivityAsync).toHaveBeenCalledWith(
      'android.intent.action.VIEW',
      {
        data: 'content://android-external/uji/apk.apk',
        flags: 1,
        type: 'application/vnd.android.package-archive',
      }
    );
  });

  test('id tidak ditemukan menampilkan keadaan tidak ditemukan', () => {
    mockParamId = 'tidak-ada';

    const teks: string[] = [];
    kumpulkanTeks(DetailApk(), teks);

    expect(teks).toContain('APK tidak ditemukan');
  });

  test('id kosong menampilkan keadaan tidak ditemukan', () => {
    mockParamId = undefined;

    const teks: string[] = [];
    kumpulkanTeks(DetailApk(), teks);

    expect(teks).toContain('APK tidak ditemukan');
  });

  test('menampilkan hanya koleksi milik APK yang dipilih', () => {
    const propsDaftar = cariPropsDaftar(DetailApk());

    expect(ambilIdHasil(propsDaftar)).toEqual([koleksiSatu.id]);
  });

  test('tombol Install mempunyai handler tekan', () => {
    const pohon = ambilElemenRumah(DetailApk());
    if (pohon === undefined) {
      throw new Error('Root render DetailApk tidak ditemukan');
    }
    const tombolInstall = cariTombolInstall(pohon);
    const padaTekanMentah: unknown = tombolInstall?.props?.onPress;

    expect(padaTekanMentah).not.toBeUndefined();
    expect(adalahFungsiTekan(padaTekanMentah)).toBe(true);
  });

  test('apk tanpa alamat berkas menampilkan keterangan belum tersedia', () => {
    const teks: string[] = [];
    kumpulkanTeks(DetailApk(), teks);

    expect(teks).toContain('Berkas APK belum tersedia untuk aplikasi ini.');
  });

  test('apk dengan alamat berkas tidak menampilkan keterangan belum tersedia', () => {
    mockParamId = apkDenganBerkas.id;
    mockDaftarApkLet = [apkDenganBerkas];

    const teks: string[] = [];
    kumpulkanTeks(DetailApk(), teks);

    expect(teks).not.toContain('Berkas APK belum tersedia untuk aplikasi ini.');
  });

  test('statistik ukuran dan jumlah unduhan masing-masing tampil satu kali', () => {
    const teks: string[] = [];
    kumpulkanTeks(DetailApk(), teks);

    const ukuranDiharapkan = `${apkSatu.ukuran} ${apkSatu.tipeUkuran}`;
    const jumlahUkuranApk = teks.filter(
      (barisTeks) => barisTeks === ukuranDiharapkan
    ).length;
    const jumlahAngkaUnduhan = teks.filter(
      (barisTeks) => barisTeks === '100'
    ).length;

    expect(jumlahUkuranApk).toBe(1);
    expect(jumlahAngkaUnduhan).toBe(1);
  });
});
