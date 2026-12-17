/// <reference types="jest" />

import type { UlasanDummy } from '../../src/dummy/ulasan-dummy';
import {
  ambilSemuaUlasan as ambilSemuaUlasanDiRepo,
  tambahUlasan as tambahUlasanDiRepo,
} from '../../src/repo/ulasan-repo';
import { useUlasanStore } from '../../src/store/ulasan-store';

jest.mock('../../shared_react_native/src/log/logger', () => ({
  log: {
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  },
  ambilPesanKesalahan: (kesalahan: unknown) => String(kesalahan),
}));

jest.mock('../../src/repo/ulasan-repo', () => ({
  ambilSemuaUlasan: jest.fn(),
  tambahUlasan: jest.fn(),
}));

const mockAmbilSemuaUlasan = jest.mocked(ambilSemuaUlasanDiRepo);
const mockTambahUlasan = jest.mocked(tambahUlasanDiRepo);

const ulasanLokal: UlasanDummy = {
  id: 'id-lokal',
  idPengguna: 'pengguna-1',
  idApk: 'apk-1',
  ulasan: 'Ulasan uji.',
  bintang: 4,
};

const ulasanServer: UlasanDummy = {
  id: '8f1c2f0e-1111-4222-8333-444455556666',
  idPengguna: 'pengguna-1',
  idApk: 'apk-1',
  ulasan: 'Ulasan uji.',
  bintang: 4,
};

const ulasanLama: UlasanDummy = {
  id: 'ulasan-lama',
  idPengguna: 'pengguna-2',
  idApk: 'apk-1',
  ulasan: 'Ulasan lama.',
  bintang: 3,
};

beforeEach(() => {
  useUlasanStore.setState({ daftarUlasan: [], sudahDimuatUlasan: false });
  mockAmbilSemuaUlasan.mockReset();
  mockTambahUlasan.mockReset();
});

describe('tambahUlasan', () => {
  test('menyimpan ke repositori lalu menambahkan baris hasil ke daftar', async () => {
    mockTambahUlasan.mockResolvedValue(ulasanServer);

    const hasil = await useUlasanStore.getState().tambahUlasan(ulasanLokal);

    expect(mockTambahUlasan).toHaveBeenCalledTimes(1);
    expect(mockTambahUlasan).toHaveBeenCalledWith(ulasanLokal);
    expect(hasil).toBe(ulasanServer);
    expect(useUlasanStore.getState().daftarUlasan).toEqual([ulasanServer]);
  });

  test('melempar galat dan tidak menambahkan baris saat repositori gagal', async () => {
    mockTambahUlasan.mockRejectedValue(new Error('Gagal menyimpan ulasan.'));

    await expect(
      useUlasanStore.getState().tambahUlasan(ulasanLokal)
    ).rejects.toThrow('Gagal menyimpan ulasan.');

    expect(useUlasanStore.getState().daftarUlasan).toEqual([]);
  });

  test('menambahkan ke daftar yang sudah ada tanpa menghapus data lain', async () => {
    useUlasanStore.setState({ daftarUlasan: [ulasanLama] });
    mockTambahUlasan.mockResolvedValue(ulasanServer);

    await useUlasanStore.getState().tambahUlasan(ulasanLokal);

    expect(useUlasanStore.getState().daftarUlasan).toEqual([
      ulasanLama,
      ulasanServer,
    ]);
  });
});
