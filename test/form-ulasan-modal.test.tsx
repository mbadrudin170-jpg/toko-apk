/// <reference types="jest" />

import DetailApk from '../src/app/detail-apk';
import { TipeUkuran, type ApkDummy } from '../src/dummy/apk-dummy';
import type { KoleksiDummy } from '../src/dummy/koleksi-dummy';
import type { UlasanDummy } from '../src/dummy/ulasan-dummy';

type PohonElemen = {
  props: Record<string, unknown>;
};

type FungsiKomponen = (props: Record<string, unknown>) => unknown;

const mockKonteksHookUji: {
  hookIndeks: number;
  nilaiHook: unknown[];
} = {
  hookIndeks: 0,
  nilaiHook: [],
};

let mockParamId: string | string[] | undefined;
let mockIdPenggunaMasuk: string | undefined = 'uuid-pengguna-1';
let mockDaftarApkLet: ApkDummy[] = [];
let mockSemuaKoleksiLet: KoleksiDummy[] = [];
let mockDaftarUlasanLet: UlasanDummy[] = [];

const mockTambahUlasan = jest.fn(
  async (ulasan: UlasanDummy): Promise<UlasanDummy> => ({
    ...ulasan,
    id: 'ulasan-server-1',
  })
);
const mockTutupFormulir = jest.fn((): void => undefined);
const mockTampilkanGagal = jest.fn((): void => undefined);

jest.mock('@expo/vector-icons', () => ({
  Ionicons: () => null,
}));

jest.mock('expo-image', () => ({
  Image: () => null,
}));

jest.mock('expo-router', () => ({
  router: {
    canGoBack: () => true,
    back: () => undefined,
    replace: () => undefined,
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

jest.mock('expo-crypto', () => ({
  randomUUID: () => '11111111-2222-4333-8444-555555555555',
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
  ambilPesanKesalahan: (kesalahan: unknown) =>
    kesalahan instanceof Error
      ? kesalahan.message || kesalahan.name
      : String(kesalahan),
}));

jest.mock('../shared_react_native/src/componen/toast/toast-store', () => ({
  useToastStore: (
    pemilih: (keadaan: { tampilkanGagal: (pesan: string) => void }) => unknown
  ) => pemilih({ tampilkanGagal: mockTampilkanGagal }),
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
  ) =>
    pemilih({
      daftarUlasan: mockDaftarUlasanLet,
      tambahUlasan: mockTambahUlasan,
    }),
}));

jest.mock('../src/store/sesi-store', () => ({
  useSesiStore: (
    pemilih: (keadaan: {
      idPenggunaMasuk: string | undefined;
    }) => string | undefined
  ) => pemilih({ idPenggunaMasuk: mockIdPenggunaMasuk }),
}));

jest.mock('react', () => {
  const aktual: Record<string, unknown> = jest.requireActual('react');
  const hasilMock: Record<string, unknown> = { ...aktual };

  hasilMock.useState = <T,>(nilaiAwal: T) => {
    const indeks = mockKonteksHookUji.hookIndeks;
    mockKonteksHookUji.hookIndeks += 1;
    if (mockKonteksHookUji.nilaiHook[indeks] === undefined) {
      mockKonteksHookUji.nilaiHook[indeks] = nilaiAwal;
    }
    const nilaiSaatIni: unknown = mockKonteksHookUji.nilaiHook[indeks];
    const setter = (nilai: T): void => {
      mockKonteksHookUji.nilaiHook[indeks] = nilai;
    };
    return [nilaiSaatIni, setter];
  };
  hasilMock.useRef = <T,>(nilaiAwal: T): { current: T } => ({
    current: nilaiAwal,
  });
  hasilMock.useEffect = (): void => undefined;
  hasilMock.useMemo = <T,>(fabrik: () => T): T => fabrik();
  hasilMock.useCallback = <T,>(fungsi: T): T => fungsi;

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

function mulaiHook(): void {
  mockKonteksHookUji.hookIndeks = 0;
  mockKonteksHookUji.nilaiHook = [];
}

function lanjutHook(): void {
  mockKonteksHookUji.hookIndeks = 0;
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

function kumpulkanElemen(nilai: unknown, hasil: PohonElemen[]): void {
  if (Array.isArray(nilai)) {
    for (const anak of nilai) {
      kumpulkanElemen(anak, hasil);
    }
    return;
  }
  if (adalahPohonElemen(nilai)) {
    hasil.push(nilai);
    kumpulkanElemen(nilai.props.children, hasil);
  }
}

function cariElemenDenganProperti(
  pohon: unknown,
  namaProperti: string
): PohonElemen | undefined {
  const semuaElemen: PohonElemen[] = [];
  kumpulkanElemen(pohon, semuaElemen);
  return semuaElemen.find((elemen) => namaProperti in elemen.props);
}

function adalahFungsiKomponen(nilai: unknown): nilai is FungsiKomponen {
  return typeof nilai === 'function';
}

function ambilKomponen(elemen: PohonElemen): FungsiKomponen {
  const tipe: unknown = Reflect.get(elemen, 'type');
  if (adalahFungsiKomponen(tipe)) {
    return tipe;
  }
  if (tipe !== null && typeof tipe === 'object') {
    const tipeDalam: unknown = Reflect.get(tipe, 'type');
    if (adalahFungsiKomponen(tipeDalam)) {
      return tipeDalam;
    }
  }
  throw new Error('Komponen formulir ulasan tidak ditemukan');
}

function anakMengandungTeks(nilai: unknown, teksDicari: string): boolean {
  if (typeof nilai === 'string') {
    return nilai === teksDicari;
  }
  if (Array.isArray(nilai)) {
    return nilai.some((anak) => anakMengandungTeks(anak, teksDicari));
  }
  if (adalahPohonElemen(nilai)) {
    return anakMengandungTeks(nilai.props.children, teksDicari);
  }
  return false;
}

function cariTombolTersarang(
  nilai: unknown,
  teks: string
): PohonElemen | undefined {
  if (Array.isArray(nilai)) {
    for (const anak of nilai) {
      const ditemukan = cariTombolTersarang(anak, teks);
      if (ditemukan !== undefined) {
        return ditemukan;
      }
    }
    return undefined;
  }
  if (!adalahPohonElemen(nilai)) {
    return undefined;
  }
  const dariAnak = cariTombolTersarang(nilai.props.children, teks);
  if (dariAnak !== undefined) {
    return dariAnak;
  }
  if (
    typeof nilai.props.onPress === 'function' &&
    anakMengandungTeks(nilai.props.children, teks)
  ) {
    return nilai;
  }
  return undefined;
}

function ikonBintangLangsung(nilai: unknown): boolean {
  return (
    adalahPohonElemen(nilai) && Reflect.get(nilai.props, 'name') === 'star'
  );
}

function cariTombolBintang(pohon: unknown): PohonElemen | undefined {
  const semuaElemen: PohonElemen[] = [];
  kumpulkanElemen(pohon, semuaElemen);
  return semuaElemen.find(
    (elemen) =>
      typeof elemen.props.onPress === 'function' &&
      ikonBintangLangsung(elemen.props.children)
  );
}

function cariInputKomentar(pohon: unknown): PohonElemen | undefined {
  const semuaElemen: PohonElemen[] = [];
  kumpulkanElemen(pohon, semuaElemen);
  return semuaElemen.find(
    (elemen) => typeof elemen.props.onChangeText === 'function'
  );
}

function adalahFungsiTekan(
  nilai: unknown
): nilai is () => void | Promise<void> {
  return typeof nilai === 'function';
}

function ambilOnPress(elemen: PohonElemen): () => void | Promise<void> {
  const padaTekan = elemen.props.onPress;
  if (!adalahFungsiTekan(padaTekan)) {
    throw new Error('Elemen tidak memiliki onPress');
  }
  return padaTekan;
}

function siapkanFormulirUlasan(): {
  komponen: FungsiKomponen;
  props: Record<string, unknown>;
} {
  mulaiHook();
  const elemenModal = cariElemenDenganProperti(DetailApk(), 'padaKirim');
  if (elemenModal === undefined) {
    throw new Error('Modal formulir ulasan tidak ditemukan');
  }
  const propsElemen = elemenModal.props;
  return {
    komponen: ambilKomponen(elemenModal),
    props: {
      visible: true,
      idApk: 'apk-satu',
      idPengguna: 'uuid-pengguna-1',
      padaTutup: mockTutupFormulir,
      padaKirim: propsElemen.padaKirim,
    },
  };
}

function adalahFungsiTeks(nilai: unknown): nilai is (nilai: string) => void {
  return typeof nilai === 'function';
}

function isiFormulirUlasan(
  komponen: FungsiKomponen,
  props: Record<string, unknown>
): unknown {
  lanjutHook();
  const hasil = komponen(props);
  const tombolBintang = cariTombolBintang(hasil);
  if (tombolBintang === undefined) {
    throw new Error('Tombol bintang tidak ditemukan');
  }
  void ambilOnPress(tombolBintang)();
  const inputKomentar = cariInputKomentar(hasil);
  if (inputKomentar === undefined) {
    throw new Error('Input komentar tidak ditemukan');
  }
  const onChangeText = inputKomentar.props.onChangeText;
  if (!adalahFungsiTeks(onChangeText)) {
    throw new Error('Handler perubahan komentar tidak valid');
  }
  onChangeText('Ulasan uji modal');
  lanjutHook();
  return komponen(props);
}

beforeEach(() => {
  jest.clearAllMocks();
  mockParamId = apkSatu.id;
  mockIdPenggunaMasuk = 'uuid-pengguna-1';
  mockDaftarApkLet = [apkSatu];
  mockSemuaKoleksiLet = [];
  mockDaftarUlasanLet = [];
  mockTambahUlasan.mockReset();
  mockTambahUlasan.mockImplementation(async (ulasan: UlasanDummy) => ({
    ...ulasan,
    id: 'ulasan-server-1',
  }));
  mockTutupFormulir.mockClear();
  mockTampilkanGagal.mockClear();
});

describe('FormulirUlasanModal', () => {
  test('kirim ulasan memakai id pengguna login dan UUID, lalu menutup modal', async () => {
    const { komponen, props } = siapkanFormulirUlasan();
    const hasil = isiFormulirUlasan(komponen, props);
    const tombolKirim = cariTombolTersarang(hasil, 'Kirim');
    if (tombolKirim === undefined) {
      throw new Error('Tombol Kirim tidak ditemukan');
    }

    await ambilOnPress(tombolKirim)();

    expect(mockTambahUlasan).toHaveBeenCalledTimes(1);
    const ulasan = mockTambahUlasan.mock.calls[0][0];
    expect(ulasan.idPengguna).toBe('uuid-pengguna-1');
    expect(ulasan.idApk).toBe('apk-satu');
    expect(ulasan.ulasan).toBe('Ulasan uji modal');
    expect(ulasan.bintang).toBe(1);
    expect(ulasan.id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
    );
    expect(mockTutupFormulir).toHaveBeenCalledTimes(1);
  });

  test('gagal menyimpan menampilkan toast dan mempertahankan isi formulir', async () => {
    mockTambahUlasan.mockRejectedValueOnce(
      new Error('Gagal menyimpan ulasan.')
    );
    const { komponen, props } = siapkanFormulirUlasan();
    const hasil = isiFormulirUlasan(komponen, props);
    const tombolKirim = cariTombolTersarang(hasil, 'Kirim');
    if (tombolKirim === undefined) {
      throw new Error('Tombol Kirim tidak ditemukan');
    }

    await ambilOnPress(tombolKirim)();

    expect(mockTutupFormulir).not.toHaveBeenCalled();
    expect(mockTampilkanGagal).toHaveBeenCalledWith('Gagal menyimpan ulasan.');

    lanjutHook();
    const hasilSetelahGagal = komponen(props);
    const inputSetelahGagal = cariInputKomentar(hasilSetelahGagal);
    expect(inputSetelahGagal?.props.value).toBe('Ulasan uji modal');
  });

  test('kirim dua kali saat proses berjalan hanya mengirim satu ulasan', async () => {
    let keluarkanKirim: (ulasan: UlasanDummy) => void = () => undefined;
    mockTambahUlasan.mockImplementationOnce(
      () =>
        new Promise<UlasanDummy>((resolve) => {
          keluarkanKirim = resolve;
        })
    );
    const { komponen, props } = siapkanFormulirUlasan();
    const hasil = isiFormulirUlasan(komponen, props);
    const tombolKirim = cariTombolTersarang(hasil, 'Kirim');
    if (tombolKirim === undefined) {
      throw new Error('Tombol Kirim tidak ditemukan');
    }
    const padaKirim = ambilOnPress(tombolKirim);

    void padaKirim();
    lanjutHook();
    const hasilSedangMengirim = komponen(props);
    const tombolSedangMengirim = cariTombolTersarang(
      hasilSedangMengirim,
      'Mengirim...'
    );
    if (tombolSedangMengirim === undefined) {
      throw new Error('Tombol pengiriman sedang berjalan tidak ditemukan');
    }
    void ambilOnPress(tombolSedangMengirim)();
    expect(mockTambahUlasan).toHaveBeenCalledTimes(1);

    keluarkanKirim({
      id: 'ulasan-server-1',
      idPengguna: 'uuid-pengguna-1',
      idApk: 'apk-satu',
      ulasan: 'Ulasan uji modal',
      bintang: 1,
    });
    await new Promise((resolve) => setImmediate(resolve));

    expect(mockTambahUlasan).toHaveBeenCalledTimes(1);
    expect(mockTutupFormulir).toHaveBeenCalledTimes(1);
  });
});
