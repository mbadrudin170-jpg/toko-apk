/// <reference types="jest" />

import FormApk from '../src/app/form-apk';
import { TipeUkuran, type ApkDummy } from '../src/dummy/apk-dummy';
import type { KoleksiDummy } from '../src/dummy/koleksi-dummy';
import type { PenggunaDummy } from '../src/dummy/pengguna-dummy';
import { formatUkuranDariNilai } from '../src/lib/ukuran-apk';

let mockParamId: string | string[] | undefined;
let mockParamIdApk: string | string[] | undefined;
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
const mockUbahApk = jest.fn(
  async (id: string, perubahan: Partial<ApkDummy>): Promise<void> => {
    void id;
    void perubahan;
  }
);
const mockTambahKoleksi = jest.fn(
  async (koleksi: KoleksiDummy): Promise<void> => {
    void koleksi;
  }
);
const mockHapusKoleksi = jest.fn(async (id: string): Promise<void> => {
  void id;
});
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
const mockTampilkanLoading = jest.fn((pesan?: string): void => {
  void pesan;
});
const mockSembunyikanLoading = jest.fn((): void => undefined);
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
  useLocalSearchParams: () => ({ id: mockParamId, idApk: mockParamIdApk }),
}));

jest.mock('../shared_react_native/src/componen', () => ({
  AppBar: () => null,
  Column: () => null,
  InputTeks: () => null,
  Loading: () => null,
  SafeArea: () => null,
  ThemedText: () => null,
  useToastStore: (
    pemilih: (keadaan: {
      tampilkanToast: (pesan: string, tipe: string, subjudul?: string) => void;
      tampilkanSukses: (pesan: string) => void;
      tampilkanGagal: (pesan: string) => void;
    }) => unknown
  ) =>
    pemilih({
      tampilkanToast: mockTampilkanToast,
      tampilkanSukses: mockTampilkanSukses,
      tampilkanGagal: jest.fn((pesan: string): void => {
        void pesan;
      }),
    }),
  useLoadingStore: (
    pemilih: (keadaan: {
      tampilkanLoading: (pesan?: string) => void;
      sembunyikanLoading: () => void;
    }) => unknown
  ) =>
    pemilih({
      tampilkanLoading: mockTampilkanLoading,
      sembunyikanLoading: mockSembunyikanLoading,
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

jest.mock('../src/store/apk-store', () => {
  console.log('DEBUG mock useApkStore dimuat');
  return {
    useApkStore: (
      pemilih: (keadaan: {
        daftarApk: ApkDummy[];
        tambahApk: (apk: ApkDummy, idPenambah: string) => Promise<void>;
        ubahApk: (id: string, perubahan: Partial<ApkDummy>) => Promise<void>;
      }) => unknown
    ) =>
      pemilih({
        daftarApk: mockDaftarApkLet,
        tambahApk: mockTambahApk,
        ubahApk: mockUbahApk,
      }),
  };
});

jest.mock('../src/store/koleksi-store', () => ({
  useKoleksiStore: (
    pemilih: (keadaan: {
      daftarKoleksi: KoleksiDummy[];
      tambahKoleksi: (koleksi: KoleksiDummy) => Promise<void>;
      hapusKoleksi: (id: string) => Promise<void>;
      sudahDimuatKoleksi: boolean;
    }) => unknown
  ) =>
    pemilih({
      daftarKoleksi: mockDaftarKoleksiLet,
      tambahKoleksi: mockTambahKoleksi,
      hapusKoleksi: mockHapusKoleksi,
      sudahDimuatKoleksi: true,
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
  hasilMock.useState = <T,>(
    nilaiAwal: T | (() => T)
  ): [T, (nilai: T) => void] => {
    const adalahPengisi = (
      kandidatNilai: T | (() => T)
    ): kandidatNilai is () => T => typeof kandidatNilai === 'function';
    const nilaiSaatIni = adalahPengisi(nilaiAwal) ? nilaiAwal() : nilaiAwal;
    return [nilaiSaatIni, () => undefined];
  };
  hasilMock.useRef = <T,>(nilaiAwal: T): { current: T } => ({
    current: nilaiAwal,
  });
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

const apkDiubah: ApkDummy = {
  id: 'apk-1',
  idPenambah: penggunaBolehTambah.id,
  applicationId: 'com.uji.aplikasi-satu',
  nama: 'Aplikasi Satu',
  subnama: 'Sosial',
  logo: 'https://example.invalid/logo-satu.png',
  urlApk:
    'https://github.com/bsmcoc1/aplikasi-satu/releases/download/v1/app.apk',
  ukuran: 12,
  tipeUkuran: TipeUkuran.MB,
};

const koleksiApkDiubah: KoleksiDummy = {
  id: 'koleksi-1',
  idApk: apkDiubah.id,
  gambar: 'https://example.invalid/koleksi-satu.png',
  nomor: 1,
};

const koleksiApkLain: KoleksiDummy = {
  id: 'koleksi-2',
  idApk: 'apk-lain',
  gambar: 'https://example.invalid/koleksi-lain.png',
  nomor: 1,
};

type PohonElemen = {
  props?: Record<string, unknown>;
};

type FungsiTekan = () => void;
type FungsiTekanAsync = () => Promise<void>;

function adalahFungsiTekan(nilai: unknown): nilai is FungsiTekan {
  return typeof nilai === 'function';
}

function adalahFungsiTekanAsync(nilai: unknown): nilai is FungsiTekanAsync {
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

function cariTombolBerteksTepat(
  pohon: unknown,
  teksDicari: string
): PohonElemen {
  const semuaElemen: PohonElemen[] = [];
  kumpulkanElemen(pohon, semuaElemen);
  const ditemukan = semuaElemen.find((elemen) => {
    const props = elemen.props;
    if (props === undefined || !('onPress' in props)) {
      return false;
    }
    const teks: string[] = [];
    kumpulkanTeks(props.children, teks);
    return teks.length === 1 && teks[0] === teksDicari;
  });
  if (ditemukan === undefined) {
    throw new Error(`Tombol berteks ${teksDicari} tidak ditemukan`);
  }
  return ditemukan;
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
    mockParamIdApk = undefined;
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

  test('mode ubah menampilkan apk terpilih dan foto lama', () => {
    mockParamId = apkDiubah.id;
    mockParamIdApk = apkDiubah.id;
    mockDaftarApkLet = [apkDiubah];
    mockDaftarKoleksiLet = [koleksiApkLain, koleksiApkDiubah];

    const pohon = FormApk();
    const semuaElemen: PohonElemen[] = [];
    kumpulkanElemen(pohon, semuaElemen);
    const nilaiKolom = semuaElemen
      .map((elemen) => elemen.props?.value)
      .filter((nilai) => typeof nilai === 'string' && nilai.length > 0);
    const sumberGambar = semuaElemen
      .map((elemen) => elemen.props?.source)
      .filter((nilai) => typeof nilai === 'string' && nilai.length > 0);
    const teks: string[] = [];
    kumpulkanTeks(pohon, teks);

    expect(nilaiKolom).toContain(apkDiubah.applicationId);
    expect(nilaiKolom).toContain(apkDiubah.nama);
    expect(nilaiKolom).toContain(apkDiubah.subnama);
    expect(teks).toContain(
      formatUkuranDariNilai(apkDiubah.ukuran, apkDiubah.tipeUkuran)
    );
    expect(teks).toContain('Koleksi Foto');
    expect(teks).toContain('Tambah Foto');
    expect(sumberGambar).toContain(koleksiApkDiubah.gambar);
    expect(sumberGambar).not.toContain(koleksiApkLain.gambar);
    expect(teks).not.toContain('Pengguna tidak ditemukan');
  });

  test('mode ubah tanpa apk menampilkan apk tidak ditemukan', () => {
    mockParamId = apkDiubah.id;
    mockParamIdApk = 'tidak-ada';
    mockDaftarApkLet = [apkDiubah];

    const teks: string[] = [];
    kumpulkanTeks(FormApk(), teks);

    expect(teks).toContain('APK tidak ditemukan');
    expect(teks).not.toContain(apkDiubah.applicationId);
  });

  test('mode ubah menyimpan lewat ubahApk tanpa menambah apk baru', async () => {
    mockParamId = apkDiubah.id;
    mockParamIdApk = apkDiubah.id;
    mockDaftarApkLet = [apkDiubah];

    const pohon = FormApk();
    const tombolSimpan = cariElemenBerteksTepat(pohon, 'Simpan');
    const padaTekanMentah: unknown = tombolSimpan.props?.onPress;

    expect(typeof padaTekanMentah).toBe('function');
    if (adalahFungsiTekanAsync(padaTekanMentah)) {
      await padaTekanMentah();
    } else if (adalahFungsiTekan(padaTekanMentah)) {
      padaTekanMentah();
      await new Promise((resolve) => {
        const mulai = Date.now();
        const cek = (): void => {
          if (
            mockSembunyikanLoading.mock.calls.length > 0 ||
            Date.now() - mulai > 2000
          ) {
            resolve(undefined);
            return;
          }
          setTimeout(cek, 0);
        };
        cek();
      });
    }

    expect(mockTampilkanLoading).toHaveBeenCalledWith('Menyimpan...');
    expect(mockUbahApk).toHaveBeenCalledTimes(1);
    expect(mockSembunyikanLoading).toHaveBeenCalled();
    expect(mockTambahApk).not.toHaveBeenCalled();
    expect(mockUbahApk).toHaveBeenCalledWith(apkDiubah.id, {
      applicationId: apkDiubah.applicationId,
      nama: apkDiubah.nama,
      subnama: apkDiubah.subnama,
      logo: apkDiubah.logo,
      urlApk: apkDiubah.urlApk,
      ukuran: apkDiubah.ukuran,
      tipeUkuran: apkDiubah.tipeUkuran,
    });
    expect(mockHapusKoleksi).not.toHaveBeenCalled();
    expect(mockTambahKoleksi).not.toHaveBeenCalled();
  });

  test('mode ubah tanpa sumber berkas memnonaktifkan tombol simpan', () => {
    const apkTanpaSumber: ApkDummy = { ...apkDiubah, urlApk: '' };
    mockParamId = apkTanpaSumber.id;
    mockParamIdApk = apkTanpaSumber.id;
    mockDaftarApkLet = [apkTanpaSumber];

    const pohon = FormApk();
    const tombolSimpan = cariElemenBerteksTepat(pohon, 'Simpan');

    expect(tombolSimpan.props?.disabled).toBe(true);
  });

  test('mode ubah menyembunyikan foto lama yang dihapus dari tampilan', () => {
    mockParamId = apkDiubah.id;
    mockParamIdApk = apkDiubah.id;
    mockDaftarApkLet = [apkDiubah];
    mockDaftarKoleksiLet = [koleksiApkDiubah, koleksiApkLain];

    const pohonAwal = FormApk();
    const tombolHapus = cariTombolBerteksTepat(pohonAwal, 'Hapus');
    const padaHapusMentah: unknown = tombolHapus.props?.onPress;

    expect(typeof padaHapusMentah).toBe('function');
    if (adalahFungsiTekan(padaHapusMentah)) {
      padaHapusMentah();
    }
    expect(mockHapusKoleksi).not.toHaveBeenCalled();
  });
});
