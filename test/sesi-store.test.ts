/// <reference types="jest" />

import AsyncStorage from '@react-native-async-storage/async-storage';

import { useSesiStore } from '../src/store/sesi-store';

jest.mock(
  '@react-native-async-storage/async-storage',
  () => {
    const modulMentah: unknown = require('@react-native-async-storage/async-storage/jest/async-storage-mock');
    const modulMock: Record<string, unknown> =
      typeof modulMentah === 'object' && modulMentah !== null
        ? { ...modulMentah }
        : {};
    return modulMock;
  },
  { virtual: false }
);

jest.mock('../shared_react_native/src/log/logger', () => ({
  log: {
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  },
  ambilPesanKesalahan: (kesalahan: unknown) => String(kesalahan),
}));

describe('useSesiStore', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    useSesiStore.setState({ idPenggunaMasuk: undefined });
  });

  test('masuk menyimpan id pengguna ke state dan penyimpanan', async () => {
    useSesiStore.getState().masuk('2');
    const tersimpan = await AsyncStorage.getItem('toko_apk_sesi_pengguna_v1');

    expect(useSesiStore.getState().idPenggunaMasuk).toBe('2');
    expect(tersimpan).toBe('2');
  });

  test('keluar mengosongkan sesi dan menghapus simpanan', async () => {
    useSesiStore.getState().masuk('1');
    useSesiStore.getState().keluar();
    const tersimpan = await AsyncStorage.getItem('toko_apk_sesi_pengguna_v1');

    expect(useSesiStore.getState().idPenggunaMasuk).toBeUndefined();
    expect(tersimpan).toBeNull();
  });

  test('muatSesi memulihkan id tersimpan', async () => {
    await AsyncStorage.setItem('toko_apk_sesi_pengguna_v1', '3');

    await useSesiStore.getState().muatSesi();

    expect(useSesiStore.getState().idPenggunaMasuk).toBe('3');
  });

  test('muatSesi tanpa simpanan membiarkan sesi kosong', async () => {
    await useSesiStore.getState().muatSesi();

    expect(useSesiStore.getState().idPenggunaMasuk).toBeUndefined();
  });
});
