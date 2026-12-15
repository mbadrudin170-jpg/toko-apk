/// <reference types="jest" />

import type { SignInResponse } from '@react-native-google-signin/google-signin';
import type { ReactElement } from 'react';

import Login from '../src/app/login';
import type { PenggunaDummy } from '../src/dummy/pengguna-dummy';

const mockMasuk = jest.fn((idPengguna: string): void => {
  void idPengguna;
});
const mockReplace = jest.fn((rute: string): void => {
  void rute;
});
const mockTampilkanSukses = jest.fn((pesan: string): void => {
  void pesan;
});
const mockTampilkanGagal = jest.fn((pesan: string): void => {
  void pesan;
});
const mockSignInSupabase = jest.fn(
  async (_kredensial: { email: string; password: string }) => {
    void _kredensial;
    return {
      data: { user: { id: 'supabase-uji' } },
      error: null,
    };
  }
);
const mockSignInWithIdToken = jest.fn(
  async (_kredensial: { provider: string; token: string }) => {
    void _kredensial;
    return {
      data: { user: { id: 'supabase-google-uji' } },
      error: null,
    };
  }
);
const mockTambahPengguna = jest.fn(
  async (pengguna: PenggunaDummy): Promise<void> => {
    void pengguna;
  }
);
const mockConfigureGoogle = jest.fn((opsi: { webClientId: string }): void => {
  void opsi;
});
const mockHasPlayServices = jest.fn(
  async (_opsi: { showPlayServicesUpdateDialog: boolean }) => {
    void _opsi;
    return true;
  }
);
function adalahMock<Fungsi extends (...args: never[]) => unknown>(
  nilai: Fungsi
): nilai is Fungsi & jest.Mock<ReturnType<Fungsi>, Parameters<Fungsi>> {
  return typeof nilai === 'function' && 'mock' in nilai;
}

const hasilGoogleSukses: SignInResponse = {
  type: 'success',
  data: {
    idToken: 'token-id-google-uji',
    serverAuthCode: null,
    scopes: [],
    user: {
      id: 'google-sub-uji',
      name: 'Pengguna Google',
      email: 'pengguna.google@example.invalid',
      photo: 'https://example.invalid/foto.png',
      familyName: null,
      givenName: null,
    },
  },
};
const mockSignInGoogle = jest.fn<Promise<SignInResponse>, []>(
  async () => hasilGoogleSukses
);
let mockDaftarPengguna: PenggunaDummy[] = [];

jest.mock('@react-native-google-signin/google-signin', () => ({
  GoogleSignin: {
    configure: (opsi: { webClientId: string }) => mockConfigureGoogle(opsi),
    hasPlayServices: (opsi: { showPlayServicesUpdateDialog: boolean }) =>
      mockHasPlayServices(opsi),
    signIn: () => mockSignInGoogle(),
    signOut: jest.fn(async () => null),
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

jest.mock('../src/lib/supabase', () => ({
  klienSupabase: {
    auth: {
      signInWithPassword: (kredensial: { email: string; password: string }) =>
        mockSignInSupabase(kredensial),
      signUp: (kredensial: { email: string; password: string }) =>
        mockSignInSupabase(kredensial),
      signInWithIdToken: (kredensial: { provider: string; token: string }) =>
        mockSignInWithIdToken(kredensial),
    },
  },
}));

jest.mock('../shared_react_native/src/componen', () => ({
  AppBar: () => null,
  Column: () => null,
  InputTeks: () => null,
  SafeArea: () => null,
  ThemedText: () => null,
  useToastStore: (
    pemilih: (keadaan: {
      tampilkanSukses: (pesan: string) => void;
      tampilkanGagal: (pesan: string) => void;
    }) => unknown
  ) =>
    pemilih({
      tampilkanSukses: mockTampilkanSukses,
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
    pemilih: (keadaan: {
      daftarPengguna: PenggunaDummy[];
      tambahPengguna: (pengguna: PenggunaDummy) => Promise<void>;
    }) => unknown
  ) =>
    pemilih({
      daftarPengguna: mockDaftarPengguna,
      tambahPengguna: mockTambahPengguna,
    }),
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
  // Rantai async handler native dan Supabase yang singkat.
  for (let langkah = 0; langkah < 10; langkah += 1) {
    await Promise.resolve();
  }
}

describe('Login', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID = 'uji-client-id';
    mockDaftarPengguna = [penggunaSatu, penggunaDua];
    mockSignInGoogle.mockResolvedValue(hasilGoogleSukses);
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

  test('Google berhasil membuat profil lokal dari akun Google dan masuk dengan id Supabase', async () => {
    await tekanLoginGoogle();

    expect(mockSignInGoogle).toHaveBeenCalledTimes(1);
    expect(mockSignInWithIdToken).toHaveBeenCalledWith({
      provider: 'google',
      token: 'token-id-google-uji',
    });
    expect(mockTambahPengguna).toHaveBeenCalledWith({
      id: 'supabase-google-uji',
      nama: 'Pengguna Google',
      gambar: 'https://example.invalid/foto.png',
      bolehTambahApk: true,
    });
    expect(mockMasuk).toHaveBeenCalledWith('supabase-google-uji');
    expect(mockReplace).toHaveBeenCalledWith('/(tabs)/profil');
  });

  test('Google batal tidak memanggil signInWithIdToken maupun masuk lokal', async () => {
    mockSignInGoogle.mockResolvedValue({ type: 'cancelled', data: null });

    await tekanLoginGoogle();

    expect(mockSignInWithIdToken).not.toHaveBeenCalled();
    expect(mockMasuk).not.toHaveBeenCalled();
    expect(mockReplace).not.toHaveBeenCalledWith('/(tabs)/profil');
    expect(mockTampilkanGagal).not.toHaveBeenCalled();
  });

  test('Google gagal native tidak memanggil masuk lokal', async () => {
    mockSignInGoogle.mockRejectedValue(new Error('gagal uji native'));

    await tekanLoginGoogle();

    expect(mockSignInWithIdToken).not.toHaveBeenCalled();
    expect(mockMasuk).not.toHaveBeenCalled();
    expect(mockReplace).not.toHaveBeenCalledWith('/(tabs)/profil');
    expect(mockTampilkanGagal).toHaveBeenCalledWith(
      'Login Google gagal. Coba lagi nanti.'
    );
  });

  test('tombol Supabase tampil dan tertekan tanpa email menampilkan pesan isi dulu', async () => {
    const pohon = renderLogin();
    const tombolSupabase = cariElemenBerlabel(pohon, 'Masuk dengan Supabase');

    expect(tombolSupabase.props?.accessibilityRole).toBe('button');
    ambilFungsiTekan(tombolSupabase)();
    await Promise.resolve();

    expect(mockTampilkanGagal).toHaveBeenCalledWith(
      'Isi email dan kata sandi dulu.'
    );
    expect(mockSignInSupabase).not.toHaveBeenCalled();
  });
});
