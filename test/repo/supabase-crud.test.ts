/// <reference types="jest" />

import { TipeUkuran } from '../../src/dummy/apk-dummy';
import {
  ambilApkBerdasarkanId,
  ambilSemuaApk,
  hapusApk,
  tambahApk,
  ubahApk,
} from '../../src/repo/apk-repo';
import {
  ambilKoleksiBerdasarkanIdApk,
  hapusKoleksi,
  tambahKoleksi,
  ubahKoleksi,
} from '../../src/repo/koleksi-repo';
import {
  ambilPenggunaBerdasarkanId,
  ambilSemuaPengguna,
  hapusPengguna,
  tambahPengguna,
  ubahPengguna,
} from '../../src/repo/pengguna-repo';
import {
  ambilUlasanBerdasarkanIdApk,
  hapusUlasan,
  tambahUlasan,
  ubahUlasan,
} from '../../src/repo/ulasan-repo';

interface HasilUji {
  data: unknown;
  error: { message: string } | null;
}

let hasilBerikutnya: HasilUji = { data: [], error: null };
const panggilanRantai: string[] = [];
const nilaiMasuk: unknown[] = [];
const nilaiUbah: unknown[] = [];

class PembangunUji implements PromiseLike<HasilUji> {
  select(kolom?: string): PembangunUji {
    if (kolom === undefined) {
      panggilanRantai.push('select');
    } else {
      panggilanRantai.push(`select:${kolom}`);
    }
    return this;
  }

  order(kolom: string): PembangunUji {
    panggilanRantai.push(`order:${kolom}`);
    return this;
  }

  eq(kolom: string, nilai: string): PembangunUji {
    panggilanRantai.push(`eq:${kolom}:${nilai}`);
    return this;
  }

  insert(nilai: unknown): PembangunUji {
    panggilanRantai.push('insert');
    nilaiMasuk.push(nilai);
    return this;
  }

  update(nilai: unknown): PembangunUji {
    panggilanRantai.push('update');
    nilaiUbah.push(nilai);
    return this;
  }

  delete(): PembangunUji {
    panggilanRantai.push('delete');
    return this;
  }

  maybeSingle(): Promise<HasilUji> {
    panggilanRantai.push('maybeSingle');
    return Promise.resolve(hasilBerikutnya);
  }

  single(): Promise<HasilUji> {
    panggilanRantai.push('single');
    return Promise.resolve(hasilBerikutnya);
  }

  then<TResult1 = HasilUji, TResult2 = never>(
    onfulfilled?:
      ((value: HasilUji) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null
  ): PromiseLike<TResult1 | TResult2> {
    return Promise.resolve(hasilBerikutnya).then(
      onfulfilled ?? undefined,
      onrejected ?? undefined
    );
  }
}

const mockFrom = jest.fn((tabel: string): PembangunUji => {
  panggilanRantai.push(`from:${tabel}`);
  return new PembangunUji();
});
const mockKlienUji = { from: mockFrom };

jest.mock('../../src/lib/supabase', () => ({
  get klienSupabase(): { from: typeof mockFrom } {
    return mockKlienUji;
  },
}));

jest.mock('../../shared_react_native/src/log/logger', () => ({
  log: {
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  },
  ambilPesanKesalahan: (kesalahan: unknown) => String(kesalahan),
}));

const barisApkSatu: Record<string, unknown> = {
  id: 'apk-1',
  id_penambah: 'pengguna-1',
  application_id: 'com.toko.satu',
  nama: 'Aplikasi Satu',
  subnama: 'Sosial',
  logo: 'https://example.invalid/logo.png',
  url_apk: '',
  ukuran: 12,
  tipe_ukuran: TipeUkuran.MB,
  jumlah_unduhan: 0,
};

const barisPenggunaSatu: Record<string, unknown> = {
  id: 'pengguna-1',
  nama: 'Pengguna Satu',
  gambar: 'https://example.invalid/pengguna.png',
  boleh_tambah_apk: true,
};

const barisKoleksiSatu: Record<string, unknown> = {
  id: 'koleksi-1',
  id_apk: 'apk-1',
  gambar: 'https://example.invalid/koleksi.png',
  nomor: 1,
};

const barisUlasanSatu: Record<string, unknown> = {
  id: 'ulasan-1',
  id_pengguna: 'pengguna-1',
  id_apk: 'apk-1',
  ulasan: 'Bagus sekali.',
  bintang: 5,
};

beforeEach(() => {
  hasilBerikutnya = { data: [], error: null };
  panggilanRantai.length = 0;
  nilaiMasuk.length = 0;
  nilaiUbah.length = 0;
  mockFrom.mockClear();
});

describe('ambil daftar', () => {
  test('ambilSemuaApk memetakan baris dan melewati baris tidak valid', async () => {
    const barisRusak: Record<string, unknown> = {
      id: 'apk-rusak',
      id_penambah: null,
      application_id: '',
      nama: '',
      subnama: '',
      logo: '',
      ukuran: 'besar',
      tipe_ukuran: 'TB',
    };
    hasilBerikutnya = {
      data: [barisApkSatu, barisRusak],
      error: null,
    };

    const hasil = await ambilSemuaApk();

    expect(hasil).toHaveLength(1);
    expect(hasil[0]?.applicationId).toBe('com.toko.satu');
    expect(hasil[0]?.tipeUkuran).toBe(TipeUkuran.MB);
    expect(hasil[0]?.idPenambah).toBe('pengguna-1');
    expect(panggilanRantai).toContain('from:apk');
    expect(panggilanRantai).toContain(
      'select:id, id_penambah, application_id, nama, subnama, logo, url_apk, ukuran, tipe_ukuran'
    );
    expect(panggilanRantai).not.toContain('select:*');
    expect(panggilanRantai).toContain('order:created_at');
  });

  test('ambilSemuaPengguna memetakan gambar null menjadi undefined', async () => {
    const baris: Record<string, unknown> = {
      ...barisPenggunaSatu,
      gambar: null,
      boleh_tambah_apk: false,
    };
    hasilBerikutnya = { data: [baris], error: null };

    const hasil = await ambilSemuaPengguna();

    expect(hasil[0]?.gambar).toBeUndefined();
    expect(hasil[0]?.bolehTambahApk).toBe(false);
    expect(panggilanRantai).toContain(
      'select:id, nama, gambar, boleh_tambah_apk'
    );
    expect(panggilanRantai).not.toContain('select:*');
  });

  test('daftar koleksi terurut nomor lewat rantai eq dan order', async () => {
    hasilBerikutnya = { data: [barisKoleksiSatu], error: null };

    const hasil = await ambilKoleksiBerdasarkanIdApk('apk-1');

    expect(hasil[0]?.nomor).toBe(1);
    expect(panggilanRantai).toContain('select:id, id_apk, gambar, nomor');
    expect(panggilanRantai).toContain('eq:id_apk:apk-1');
    expect(panggilanRantai).toContain('order:nomor');
  });

  test('daftar ulasan terambil berdasarkan id apk', async () => {
    hasilBerikutnya = { data: [barisUlasanSatu], error: null };

    const hasil = await ambilUlasanBerdasarkanIdApk('apk-1');

    expect(hasil[0]?.bintang).toBe(5);
    expect(hasil[0]?.ulasan).toBe('Bagus sekali.');
    expect(panggilanRantai).toContain(
      'select:id, id_pengguna, id_apk, ulasan, bintang'
    );
  });
});

describe('ambil satu baris', () => {
  test('ambilApkBerdasarkanId mengembalikan apk valid', async () => {
    hasilBerikutnya = { data: barisApkSatu, error: null };

    const hasil = await ambilApkBerdasarkanId('apk-1');

    expect(hasil.nama).toBe('Aplikasi Satu');
    expect(panggilanRantai).toContain(
      'select:id, id_penambah, application_id, nama, subnama, logo, url_apk, ukuran, tipe_ukuran'
    );
    expect(panggilanRantai).not.toContain('select:*');
    expect(panggilanRantai).toContain('eq:id:apk-1');
    expect(panggilanRantai).toContain('maybeSingle');
  });

  test('ambilApkBerdasarkanId melempar bila data kosong', async () => {
    hasilBerikutnya = { data: null, error: null };

    await expect(ambilApkBerdasarkanId('tidak-ada')).rejects.toThrow(
      'tidak valid'
    );
  });

  test('ambilPenggunaBerdasarkanId mengembalikan pengguna valid', async () => {
    hasilBerikutnya = { data: barisPenggunaSatu, error: null };

    const hasil = await ambilPenggunaBerdasarkanId('pengguna-1');

    expect(hasil.nama).toBe('Pengguna Satu');
    expect(hasil.bolehTambahApk).toBe(true);
  });
});

describe('tambah data', () => {
  test('tambahApk mengirim baris snake_case dan memetakan hasil', async () => {
    hasilBerikutnya = { data: barisApkSatu, error: null };

    await tambahApk({
      id: '',
      applicationId: 'com.toko.satu',
      nama: 'Aplikasi Satu',
      subnama: 'Sosial',
      logo: 'https://example.invalid/logo.png',
      urlApk: '',
      ukuran: 12,
      tipeUkuran: TipeUkuran.MB,
      jumlahUnduhan: 0,
    });

    const nilaiPertama: unknown = nilaiMasuk[0];
    expect(nilaiPertama).toMatchObject({
      application_id: 'com.toko.satu',
      tipe_ukuran: TipeUkuran.MB,
      id_penambah: null,
    });
    expect(panggilanRantai).toContain('insert');
  });

  test('tambahApk dengan id lokal numerik tidak mengirim id ke database', async () => {
    hasilBerikutnya = { data: barisApkSatu, error: null };

    await tambahApk({
      id: '4',
      applicationId: 'com.kopi.ko',
      nama: 'Kopi',
      subnama: 'Minuman',
      logo: 'https://example.invalid/logo.png',
      urlApk: '',
      ukuran: 10,
      tipeUkuran: TipeUkuran.MB,
      jumlahUnduhan: 0,
    });

    const nilaiPertama: unknown = nilaiMasuk[0];
    expect(nilaiPertama).toMatchObject({
      application_id: 'com.kopi.ko',
      id: undefined,
    });
  });

  test('tambahApk dengan id uuid sah mengirim id apa adanya', async () => {
    hasilBerikutnya = { data: barisApkSatu, error: null };
    const idUuidUji = '11111111-2222-4333-8444-555555555555';

    await tambahApk({
      id: idUuidUji,
      applicationId: 'com.kopi.ko',
      nama: 'Kopi',
      subnama: 'Minuman',
      logo: 'https://example.invalid/logo.png',
      urlApk: '',
      ukuran: 10,
      tipeUkuran: TipeUkuran.MB,
      jumlahUnduhan: 0,
    });

    const nilaiPertama: unknown = nilaiMasuk[0];
    expect(nilaiPertama).toMatchObject({
      application_id: 'com.kopi.ko',
      id: idUuidUji,
    });
  });

  test('tambahApk dengan id uuid non-v4 tidak mengirim id ke database', async () => {
    hasilBerikutnya = { data: barisApkSatu, error: null };

    await tambahApk({
      id: '11111111-2222-1333-8444-555555555555',
      applicationId: 'com.kopi.ko',
      nama: 'Kopi',
      subnama: 'Minuman',
      logo: 'https://example.invalid/logo.png',
      urlApk: '',
      ukuran: 10,
      tipeUkuran: TipeUkuran.MB,
      jumlahUnduhan: 0,
    });

    const nilaiPertama: unknown = nilaiMasuk[0];
    expect(nilaiPertama).toMatchObject({
      application_id: 'com.kopi.ko',
      id: undefined,
    });
  });

  test('tambahPengguna memakai nilai bawaan false untuk bolehTambahApk', async () => {
    hasilBerikutnya = { data: barisPenggunaSatu, error: null };

    await tambahPengguna({ id: '', nama: 'Pengguna Satu' });

    const nilaiPertama: unknown = nilaiMasuk[0];
    expect(nilaiPertama).toMatchObject({
      nama: 'Pengguna Satu',
      boleh_tambah_apk: false,
    });
  });

  test('tambahKoleksi dan tambahUlasan mengirim baris lengkap', async () => {
    hasilBerikutnya = { data: barisKoleksiSatu, error: null };
    const koleksiBaru = await tambahKoleksi({
      id: '',
      idApk: 'apk-1',
      gambar: 'https://example.invalid/koleksi.png',
      nomor: 1,
    });
    expect(koleksiBaru.nomor).toBe(1);

    hasilBerikutnya = { data: barisUlasanSatu, error: null };
    const ulasanBaru = await tambahUlasan({
      id: '',
      idPengguna: 'pengguna-1',
      idApk: 'apk-1',
      ulasan: 'Bagus sekali.',
      bintang: 5,
    });
    expect(ulasanBaru.bintang).toBe(5);
    expect(nilaiMasuk).toHaveLength(2);
  });
});

describe('ubah dan hapus data', () => {
  test('ubahApk hanya mengirim field yang diberikan', async () => {
    hasilBerikutnya = { data: barisApkSatu, error: null };

    await ubahApk('apk-1', { nama: 'Aplikasi Satu Baru' });

    const nilaiPertama: unknown = nilaiUbah[0];
    expect(nilaiPertama).toMatchObject({ nama: 'Aplikasi Satu Baru' });
    expect(nilaiPertama).not.toHaveProperty('application_id');
    expect(panggilanRantai).toContain('update');
  });

  test('ubahPengguna, ubahKoleksi, dan ubahUlasan mengirim field parsial', async () => {
    hasilBerikutnya = { data: barisPenggunaSatu, error: null };
    await ubahPengguna('pengguna-1', { nama: 'Nama Baru' });

    hasilBerikutnya = { data: barisKoleksiSatu, error: null };
    await ubahKoleksi('koleksi-1', { nomor: 2 });

    hasilBerikutnya = { data: barisUlasanSatu, error: null };
    await ubahUlasan('ulasan-1', { bintang: 4 });

    expect(nilaiUbah).toHaveLength(3);
  });

  test('hapusApk, hapusPengguna, hapusKoleksi, dan hapusUlasan memanggil delete per id', async () => {
    hasilBerikutnya = { data: null, error: null };

    await hapusApk('apk-1');
    await hapusPengguna('pengguna-1');
    await hapusKoleksi('koleksi-1');
    await hapusUlasan('ulasan-1');

    const jumlahDelete = panggilanRantai.filter(
      (panggilan) => panggilan === 'delete'
    ).length;
    expect(jumlahDelete).toBe(4);
    expect(panggilanRantai).toContain('eq:id:apk-1');
    expect(mockFrom).toHaveBeenCalledWith('ulasan');
  });
});

describe('kegagalan', () => {
  test('galat Supabase dilempar sebagai Error berisi pesan server', async () => {
    hasilBerikutnya = {
      data: null,
      error: { message: 'duplicate key value violates unique constraint' },
    };

    await expect(ambilSemuaApk()).rejects.toThrow('duplicate key');
  });

  test('respons bukan daftar untuk ambil daftar dilempar sebagai Error', async () => {
    hasilBerikutnya = { data: { bukan: 'daftar' }, error: null };

    await expect(ambilSemuaPengguna()).rejects.toThrow('bukan daftar baris');
  });
});
