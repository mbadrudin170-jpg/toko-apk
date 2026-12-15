/// <reference types="jest" />

import { GoogleSignin } from '@react-native-google-signin/google-signin';
import type { ReactElement } from 'react';

import Login from '../src/app/login';
import type { PenggunaDummy } from '../src/dummy/pengguna-dummy';

const mockMasuk = jest.fn((idPengguna: string): void => {
  void idPengguna;
});
const mockReplace = jest.fn((rute: string): void => {
  void rute;
});
const mockTampilkanGagal = jest.fn((pesan: string): void => {
  void pesan;
});
function adalahMock<Fungsi extends (...args: never[]) => unknown>(
  nilai: Fungsi
): nilai is Fungsi & jest.Mock<ReturnType<Fungsi>, Parameters<Fungsi>> {
  return typeof nilai === 'function' && 'mock' in nilai;
}

const fungsiHasPlayServices = GoogleSignin.hasPlayServices;
const fungsiSignInGoogle = GoogleSignin.signIn;
const mockHasPlayServices = adalahMock(fungsiHasPlayServices)
  ? fungsiHasPlayServices
  : jest.fn<Promise<boolean>, [unknown]>(async () => true);
const mockSignInGoogle = adalahMock(fungsiSignInGoogle)
  ? fungsiSignInGoogle
  : jest.fn<Promise<unknown>, []>(async () => ({
      type: 'cancelled',
      data: null,
    }));
let mockDaftarPengguna: PenggunaDummy[] = [];

jest.mock('@react-native-google-signin/google-signin', () => ({
  GoogleSignin: {
    configure: jest.fn(),
    hasPlayServices: jest.fn(async () => true),
    signIn: jest.fn(async () => ({
      type: 'success',
      data: {
        user: {
          id: 'google-uji',
          name: 'Pengguna Google',
          email: 'pengguna.google@example.invalid',
          photo: null,
          familyName: null,
          givenName: 'Pengguna',
        },
        scopes: [],
        idToken: null,
        serverAuthCode: null,
      },
    })),
  },
  GoogleSigninButton: Object.assign(() => null, {
    Size: { Icon: 0, Standard: 1, Wide: 2 },
    Color: { Dark: 'dark', Light: 'light' },
  }),
  isErrorWithCode: (
    nilai: unknown
  ): nilai is { code: string; message: string } =>
    typeof nilai === 'object' &&
    nilai !== null &&
    'code' in nilai &&
    typeof Reflect.get(nilai, 'code') === 'string',
  statusCodes: {
    SIGN_IN_CANCELLED: 'SIGN_IN_CANCELLED',
    IN_PROGRESS: 'IN_PROGRESS',
    PLAY_SERVICES_NOT_AVAILABLE: 'PLAY_SERVICES_NOT_AVAILABLE',
    SIGN_IN_REQUIRED: 'SIGN_IN_REQUIRED',
    NULL_PRESENTER: 'NULL_PRESENTER',
  },
}));

jest.mock('react', () => {
  const aktual: Record<string, unknown> = jest.requireActual('react');
  const hasilMock: Record<string, unknown> = { ...aktual };
  hasilMock.useEffect = (efek: () => void): void => {
    efek();
  };
  hasilMock.useRef = <T,>(nilaiAwal: T): { current: T } => ({
    current: nilaiAwal,
  });
  hasilMock.useState = <T,>(nilaiAwal: T): [T, (nilai: T) => void] => [
    nilaiAwal,
    () => undefined,
  ];
  return hasilMock;
});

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
  useToastStore: (
    pemilih: (keadaan: { tampilkanGagal: (pesan: string) => void }) => unknown
  ) =>
    pemilih({
      tampilkanGagal: mockTampilkanGagal,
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

async function tekanLoginGoogle(): Promise<void> {
  const pohon = renderLogin();
  const tombolGoogle = cariElemenBerlabel(pohon, 'Masuk dengan Google');
  ambilFungsiTekan(tombolGoogle)();
  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();
}

describe('Login', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID = 'uji-client-id';
    mockDaftarPengguna = [penggunaSatu, penggunaDua];
    mockHasPlayServices.mockResolvedValue(true);
    mockSignInGoogle.mockResolvedValue({
      type: 'success',
      data: {
        user: {
          id: 'google-uji',
          name: 'Pengguna Google',
          email: 'pengguna.google@example.invalid',
          photo: null,
          familyName: null,
          givenName: 'Pengguna',
        },
        scopes: [],
        idToken: null,
        serverAuthCode: null,
      },
    });
  });

  test('menampilkan satu tombol per pengguna terdaftar dengan label aksesibilitas', () => {
    const pohon = renderLogin();

    const tombolSatu = cariElemenBerlabel(pohon, 'Masuk sebagai Pengguna Satu');
    const tombolDua = cariElemenBerlabel(pohon, 'Masuk sebagai Pengguna Dua');
    const tombolGoogle = cariElemenBerlabel(pohon, 'Masuk dengan Google');

    expect(tombolSatu.props?.accessibilityRole).toBe('button');
    expect(tombolDua.props?.accessibilityRole).toBe('button');
    expect(tombolGoogle.props?.disabled).toBe(false);
  });

  test('menekan pengguna kedua memanggil masuk dan mengganti rute ke profil', () => {
    const pohon = renderLogin();
    const tombolDua = cariElemenBerlabel(pohon, 'Masuk sebagai Pengguna Dua');

    ambilFungsiTekan(tombolDua)();

    expect(mockMasuk).toHaveBeenCalledWith(penggunaDua.id);
    expect(mockReplace).toHaveBeenCalledWith('/(tabs)/profil');
  });

  test('Google berhasil masuk sementara sebagai pengguna pertama', async () => {
    await tekanLoginGoogle();

    expect(mockHasPlayServices).toHaveBeenCalledWith({
      showPlayServicesUpdateDialog: true,
    });
    expect(mockSignInGoogle).toHaveBeenCalledTimes(1);
    expect(mockMasuk).toHaveBeenCalledWith(penggunaSatu.id);
    expect(mockReplace).toHaveBeenCalledWith('/(tabs)/profil');
  });

  test('Google batal tidak memanggil masuk lokal', async () => {
    mockSignInGoogle.mockResolvedValue({ type: 'cancelled', data: null });

    await tekanLoginGoogle();

    expect(mockMasuk).not.toHaveBeenCalled();
    expect(mockReplace).not.toHaveBeenCalledWith('/(tabs)/profil');
    expect(mockTampilkanGagal).not.toHaveBeenCalled();
  });

  test('Google gagal selain batal tidak memanggil masuk lokal', async () => {
    const kesalahan = Object.assign(new Error('gagal uji'), {
      code: 'DEVELOPER_ERROR',
    });
    mockSignInGoogle.mockRejectedValue(kesalahan);

    await tekanLoginGoogle();

    expect(mockMasuk).not.toHaveBeenCalled();
    expect(mockReplace).not.toHaveBeenCalledWith('/(tabs)/profil');
    expect(mockTampilkanGagal).toHaveBeenCalledWith(
      'Login Google gagal. Coba lagi nanti.'
    );
  });
});
