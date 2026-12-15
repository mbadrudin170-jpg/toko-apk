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

describe('Pengaturan', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockModeLet = 'auto';
  });

  test('menampilkan tiga opsi tema dengan label dari Mode', () => {
    const pohon = Pengaturan();

    const opsiTerang = cariElemenBerlabel(pohon, 'light');
    const opsiGelap = cariElemenBerlabel(pohon, 'dark');
    const opsiOtomatis = cariElemenBerlabel(pohon, 'auto');

    expect(opsiTerang.props?.accessibilityRole).toBe('button');
    expect(opsiGelap.props?.accessibilityRole).toBe('button');
    expect(opsiOtomatis.props?.accessibilityRole).toBe('button');
  });

  test('mode aktif ditandai terpilih dan opsi lain tidak', () => {
    const pohon = Pengaturan();

    const opsiTerang = cariElemenBerlabel(pohon, 'light');
    const opsiOtomatis = cariElemenBerlabel(pohon, 'auto');

    expect(opsiOtomatis.props?.accessibilityState).toEqual({
      selected: true,
    });
    expect(opsiTerang.props?.accessibilityState).toEqual({
      selected: false,
    });
  });

  test('menekan opsi tema memanggil setMode dengan nilai opsi', () => {
    const pohon = Pengaturan();
    const opsiGelap = cariElemenBerlabel(pohon, 'dark');

    ambilFungsiTekan(opsiGelap)();

    expect(mockSetMode).toHaveBeenCalledWith('dark');
  });
});
