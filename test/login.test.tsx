/// <reference types="jest" />

import {
  AuthError,
  TokenResponse,
  type AuthSessionResult,
} from 'expo-auth-session';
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
const mockSignInSupabase = jest.fn(
  async (_kredensial: { email: string; password: string }) => {
    void _kredensial;
    return {
      data: { user: { id: 'supabase-uji' } },
      error: null,
    };
  }
);
function adalahMock<Fungsi extends (...args: never[]) => unknown>(
  nilai: Fungsi
): nilai is Fungsi & jest.Mock<ReturnType<Fungsi>, Parameters<Fungsi>> {
  return typeof nilai === 'function' && 'mock' in nilai;
}

const tokenUji = new TokenResponse({ accessToken: 'token-uji' });
const hasilSuksesUji: AuthSessionResult = {
  type: 'success',
  errorCode: null,
  params: { code: 'kode-uji' },
  authentication: tokenUji,
  url: 'tokoapk:///oauthredirect?code=kode-uji',
};
const mockPromptGoogle = jest.fn<Promise<AuthSessionResult>, []>(
  async () => hasilSuksesUji
);
let mockDaftarPengguna: PenggunaDummy[] = [];

jest.mock('expo-auth-session/providers/google', () => ({
  useAuthRequest: () => [null, null, mockPromptGoogle],
}));

jest.mock('expo-web-browser', () => ({
  maybeCompleteAuthSession: jest.fn(),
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
  // Rantai async handler: prompt, fetch profil, lalu json profil.
  for (let langkah = 0; langkah < 10; langkah += 1) {
    await Promise.resolve();
  }
}

const mockAsliFetch = globalThis.fetch;

describe('Login', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID = 'uji-client-id';
    mockDaftarPengguna = [penggunaSatu, penggunaDua];
    mockPromptGoogle.mockResolvedValue(hasilSuksesUji);
    const fetchMock = jest.fn(
      async (_input: string | URL | Request, _init?: RequestInit) => {
        void _input;
        void _init;
        const responsUji: Response = new Response(
          JSON.stringify({
            sub: 'google-uji',
            name: 'Pengguna Google',
            email: 'pengguna.google@example.invalid',
            picture: 'https://example.invalid/foto.png',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
        return responsUji;
      }
    );
    jest.spyOn(globalThis, 'fetch').mockImplementation(fetchMock);
  });

  afterEach(() => {
    globalThis.fetch = mockAsliFetch;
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

    expect(mockPromptGoogle).toHaveBeenCalledTimes(1);
    expect(mockMasuk).toHaveBeenCalledWith(penggunaSatu.id);
    expect(mockReplace).toHaveBeenCalledWith('/(tabs)/profil');
  });

  test('Google batal tidak memanggil masuk lokal', async () => {
    mockPromptGoogle.mockResolvedValue({ type: 'cancel' });

    await tekanLoginGoogle();

    expect(mockMasuk).not.toHaveBeenCalled();
    expect(mockReplace).not.toHaveBeenCalledWith('/(tabs)/profil');
    expect(mockTampilkanGagal).not.toHaveBeenCalled();
  });

  test('Google gagal selain batal tidak memanggil masuk lokal', async () => {
    mockPromptGoogle.mockResolvedValue({
      type: 'error',
      errorCode: 'gagal_uji',
      error: new AuthError({ error: 'gagal_uji' }),
      params: {},
      authentication: null,
      url: 'tokoapk:///oauthredirect?error=gagal_uji',
    });

    await tekanLoginGoogle();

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
