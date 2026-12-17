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
}

export const daftarApkDummy: ApkDummy[] = [
  {
    id: '1',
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
    id: '2',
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
    id: '3',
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
