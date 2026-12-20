import { PenggunaDummyId } from './pengguna-dummy';

export enum TipeUkuran {
  KB = 'KB',
  MB = 'MB',
  GB = 'GB',
}

export interface ApkDummy {
  id: string;
  idPenambah?: string;
  applicationId: string;
  nama: string;
  subnama: string;
  logo: string;
  urlApk: string;
  ukuran: number;
  tipeUkuran: TipeUkuran;
  jumlahUnduhan: number;
  versi?: string | null;
}

export class ApkDummyId {
  static readonly SATU = 'd4e5f6a7-b8c9-4012-8ef0-456789012345';
  static readonly DUA = 'e5f6a7b8-c9d0-4123-8f01-567890123456';
  static readonly TIGA = 'f6a7b8c9-d0e1-4234-8012-678901234567';
}

export const daftarApkDummy: ApkDummy[] = [
  {
    id: ApkDummyId.SATU,
    idPenambah: PenggunaDummyId.SATU,
    applicationId: 'com.toko.aplikasisatu',
    nama: 'Aplikasi Satu',
    subnama: 'Sosial',
    logo: 'https://picsum.photos/seed/aplikasi-satu/200/200',
    urlApk: '',
    ukuran: 12,
    tipeUkuran: TipeUkuran.MB,
    jumlahUnduhan: 0,
  },
  {
    id: ApkDummyId.DUA,
    idPenambah: PenggunaDummyId.SATU,
    applicationId: 'com.toko.aplikasidua',
    nama: 'Aplikasi Dua',
    subnama: 'Hiburan',
    logo: 'https://picsum.photos/seed/aplikasi-dua/200/200',
    urlApk: '',
    ukuran: 24,
    tipeUkuran: TipeUkuran.MB,
    jumlahUnduhan: 0,
  },
  {
    id: ApkDummyId.TIGA,
    idPenambah: PenggunaDummyId.SATU,
    applicationId: 'com.toko.aplikasitiga',
    nama: 'Aplikasi Tiga',
    subnama: 'Produktivitas',
    logo: 'https://picsum.photos/seed/aplikasi-tiga/200/200',
    urlApk: '',
    ukuran: 8,
    tipeUkuran: TipeUkuran.MB,
    jumlahUnduhan: 0,
  },
];
