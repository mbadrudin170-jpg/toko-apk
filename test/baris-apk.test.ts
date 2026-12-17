/// <reference types="jest" />

import { buatPetaRataRataBintang } from '../src/components/baris-apk';
import { TipeUkuran, type ApkDummy } from '../src/dummy/apk-dummy';
import type { UlasanDummy } from '../src/dummy/ulasan-dummy';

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
  Row: () => null,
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

function buatUlasan(id: string, idApk: string, bintang: number): UlasanDummy {
  return {
    id,
    idPengguna: 'pengguna-uji',
    idApk,
    ulasan: 'Ulasan uji',
    bintang,
  };
}

describe('buatPetaRataRataBintang', () => {
  test('APK tanpa ulasan menghasilkan teks 0,0', () => {
    const hasil = buatPetaRataRataBintang([apkSatu, apkDua], []);

    expect(hasil.get(apkSatu.id)).toBe('0,0');
    expect(hasil.get(apkDua.id)).toBe('0,0');
    expect(hasil.size).toBe(2);
  });

  test('satu ulasan menghasilkan bintang itu sendiri', () => {
    const hasil = buatPetaRataRataBintang(
      [apkSatu, apkDua],
      [buatUlasan('ulasan-1', apkSatu.id, 5)]
    );

    expect(hasil.get(apkSatu.id)).toBe('5,0');
    expect(hasil.get(apkDua.id)).toBe('0,0');
  });

  test('banyak ulasan menghasilkan rata-rata satu desimal berkoma', () => {
    const hasil = buatPetaRataRataBintang(
      [apkSatu],
      [
        buatUlasan('ulasan-1', apkSatu.id, 5),
        buatUlasan('ulasan-2', apkSatu.id, 4),
        buatUlasan('ulasan-3', apkSatu.id, 4),
      ]
    );

    expect(hasil.get(apkSatu.id)).toBe('4,3');
  });

  test('ulasan APK lain dan APK tanpa ulasan tidak saling memengaruhi', () => {
    const hasil = buatPetaRataRataBintang(
      [apkSatu, apkDua],
      [
        buatUlasan('ulasan-1', apkDua.id, 2),
        buatUlasan('ulasan-2', apkDua.id, 4),
        buatUlasan('ulasan-3', 'apk-tidak-terdaftar', 5),
      ]
    );

    expect(hasil.get(apkSatu.id)).toBe('0,0');
    expect(hasil.get(apkDua.id)).toBe('3,0');
    expect(hasil.has('apk-tidak-terdaftar')).toBe(false);
  });
});
