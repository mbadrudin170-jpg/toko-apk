/// <reference types="jest" />

import Pengaturan from '../src/app/pengaturan';

const mockSetMode = jest.fn((mode: string): void => {
  void mode;
});
let mockModeLet = 'auto';

jest.mock('expo-router', () => ({
  router: {
    back: jest.fn(),
  },
}));

jest.mock('../shared_react_native/src/componen', () => ({
  AppBar: () => null,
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

jest.mock('../shared_react_native/src/tema/tema-store', () => ({
  Mode: {
    getLabel: (mode: string) => mode,
    getIcon: (mode: string) => {
      void mode;
      return 'ellipse-outline';
    },
  },
  useTemaStore: (
    pemilih: (keadaan: {
      mode: string;
      setMode: (mode: string) => void;
    }) => unknown
  ) =>
    pemilih({
      mode: mockModeLet,
      setMode: mockSetMode,
    }),
}));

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

type FungsiGaya = (keadaan: { pressed: boolean }) => unknown;

function adalahFungsiGaya(nilai: unknown): nilai is FungsiGaya {
  return typeof nilai === 'function';
}

function punyaLatarTerpilih(elemen: PohonElemen): boolean {
  const gayaMentah: unknown = elemen.props?.style;
  if (!adalahFungsiGaya(gayaMentah)) {
    throw new Error('style elemen bukan fungsi');
  }
  const gaya: unknown = gayaMentah({ pressed: false });
  const daftarGaya: unknown[] = Array.isArray(gaya) ? gaya : [gaya];
  return daftarGaya.some(
    (item) =>
      typeof item === 'object' &&
      item !== null &&
      'backgroundColor' in item &&
      item.backgroundColor === '#F0F0F3'
  );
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

describe('Pengaturan', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockModeLet = 'auto';
  });

  test('tiga opsi tema ditampilkan', () => {
    const pohon = Pengaturan();

    const opsiTerang = cariElemenBerteksTepat(pohon, 'light');
    const opsiGelap = cariElemenBerteksTepat(pohon, 'dark');
    const opsiOtomatis = cariElemenBerteksTepat(pohon, 'auto');

    expect(opsiTerang).toBeDefined();
    expect(opsiGelap).toBeDefined();
    expect(opsiOtomatis).toBeDefined();
  });

  test('mode aktif ditandai terpilih dan opsi lain tidak', () => {
    const pohon = Pengaturan();

    const opsiTerang = cariElemenBerteksTepat(pohon, 'light');
    const opsiOtomatis = cariElemenBerteksTepat(pohon, 'auto');

    expect(punyaLatarTerpilih(opsiOtomatis)).toBe(true);
    expect(punyaLatarTerpilih(opsiTerang)).toBe(false);
  });

  test('menekan opsi tema memanggil setMode dengan nilai opsi', () => {
    const pohon = Pengaturan();
    const opsiGelap = cariElemenBerteksTepat(pohon, 'dark');

    ambilFungsiTekan(opsiGelap)();

    expect(mockSetMode).toHaveBeenCalledWith('dark');
  });
});
