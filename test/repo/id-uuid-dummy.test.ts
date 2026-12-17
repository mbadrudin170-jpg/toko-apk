/// <reference types="jest" />

import { daftarApkDummy, ApkDummyId } from '../../src/dummy/apk-dummy';
import {
  daftarKoleksiDummy,
  KoleksiDummyId,
} from '../../src/dummy/koleksi-dummy';
import {
  daftarPenggunaDummy,
  PenggunaDummyId,
} from '../../src/dummy/pengguna-dummy';
import { daftarUlasanDummy, UlasanDummyId } from '../../src/dummy/ulasan-dummy';
import { idUuidUntukInsert } from '../../src/repo/baris-supabase';

jest.mock('../../src/lib/supabase', () => ({
  klienSupabase: null,
}));

jest.mock('../../shared_react_native/src/log/logger', () => ({
  log: {
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  },
}));

interface NilaiIdDummy {
  nama: string;
  id: string;
}

const daftarNilaiIdDummy: NilaiIdDummy[] = [
  { nama: 'pengguna SATU', id: PenggunaDummyId.SATU },
  { nama: 'pengguna DUA', id: PenggunaDummyId.DUA },
  { nama: 'pengguna TIGA', id: PenggunaDummyId.TIGA },
  { nama: 'apk SATU', id: ApkDummyId.SATU },
  { nama: 'apk DUA', id: ApkDummyId.DUA },
  { nama: 'apk TIGA', id: ApkDummyId.TIGA },
  { nama: 'koleksi SATU', id: KoleksiDummyId.SATU },
  { nama: 'koleksi DUA', id: KoleksiDummyId.DUA },
  { nama: 'koleksi TIGA', id: KoleksiDummyId.TIGA },
  { nama: 'koleksi EMPAT', id: KoleksiDummyId.EMPAT },
  { nama: 'koleksi LIMA', id: KoleksiDummyId.LIMA },
  { nama: 'koleksi ENAM', id: KoleksiDummyId.ENAM },
  { nama: 'koleksi TUJUH', id: KoleksiDummyId.TUJUH },
  { nama: 'koleksi DELAPAN', id: KoleksiDummyId.DELAPAN },
  { nama: 'koleksi SEMBILAN', id: KoleksiDummyId.SEMBILAN },
  { nama: 'koleksi SEPULUH', id: KoleksiDummyId.SEPULUH },
  { nama: 'koleksi SEBELAS', id: KoleksiDummyId.SEBELAS },
  { nama: 'koleksi DUABELAS', id: KoleksiDummyId.DUABELAS },
  { nama: 'koleksi TIGABELAS', id: KoleksiDummyId.TIGABELAS },
  { nama: 'koleksi EMPATBELAS', id: KoleksiDummyId.EMPATBELAS },
  { nama: 'koleksi LIMABELAS', id: KoleksiDummyId.LIMABELAS },
  { nama: 'ulasan SATU', id: UlasanDummyId.SATU },
  { nama: 'ulasan DUA', id: UlasanDummyId.DUA },
  { nama: 'ulasan TIGA', id: UlasanDummyId.TIGA },
  { nama: 'ulasan EMPAT', id: UlasanDummyId.EMPAT },
  { nama: 'ulasan LIMA', id: UlasanDummyId.LIMA },
  { nama: 'ulasan ENAM', id: UlasanDummyId.ENAM },
  { nama: 'ulasan TUJUH', id: UlasanDummyId.TUJUH },
  { nama: 'ulasan DELAPAN', id: UlasanDummyId.DELAPAN },
  { nama: 'ulasan SEMBILAN', id: UlasanDummyId.SEMBILAN },
];

describe('ID dummy', () => {
  test.each(daftarNilaiIdDummy)(
    'ID $nama diterima oleh idUuidUntukInsert',
    ({ id }) => {
      expect(idUuidUntukInsert(id)).toBe(id);
    }
  );

  test('semua ID dummy unik di antara empat entitas', () => {
    const daftarIdDummy = daftarNilaiIdDummy.map((nilaiId) => nilaiId.id);
    expect(new Set(daftarIdDummy).size).toBe(daftarIdDummy.length);
  });

  test('setiap baris dummy dan kunci foreign memakai ID dummy yang tersedia', () => {
    const daftarIdDummy = daftarNilaiIdDummy.map((nilaiId) => nilaiId.id);
    const daftarIdBaris = [
      ...daftarPenggunaDummy.map((pengguna) => pengguna.id),
      ...daftarApkDummy.flatMap((apk) => [
        apk.id,
        ...(apk.idPenambah ? [apk.idPenambah] : []),
      ]),
      ...daftarKoleksiDummy.flatMap((koleksi) => [koleksi.id, koleksi.idApk]),
      ...daftarUlasanDummy.flatMap((ulasan) => [
        ulasan.id,
        ulasan.idPengguna,
        ulasan.idApk,
      ]),
    ];

    for (const idBaris of daftarIdBaris) {
      expect(daftarIdDummy).toContain(idBaris);
    }
  });

  test('UUID bukan versi 4 tidak diterima', () => {
    expect(
      idUuidUntukInsert('11111111-2222-1333-8444-555555555555')
    ).toBeUndefined();
  });
});
