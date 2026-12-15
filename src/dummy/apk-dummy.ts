export enum TipeUkuran {
  KB = 'KB',
  MB = 'MB',
  GB = 'GB',
}

export interface ApkDummy {
  id: string;
  nama: string;
  subnama: string;
  logo: string;
  ukuran: number;
  tipeUkuran: TipeUkuran;
}

export const daftarApkDummy: ApkDummy[] = [
  {
    id: '1',
    nama: 'Aplikasi Satu',
    subnama: 'Sosial',
    logo: 'https://picsum.photos/seed/aplikasi-satu/200/200',
    ukuran: 12,
    tipeUkuran: TipeUkuran.MB,
  },
  {
    id: '2',
    nama: 'Aplikasi Dua',
    subnama: 'Hiburan',
    logo: 'https://picsum.photos/seed/aplikasi-dua/200/200',
    ukuran: 24,
    tipeUkuran: TipeUkuran.MB,
  },
  {
    id: '3',
    nama: 'Aplikasi Tiga',
    subnama: 'Produktivitas',
    logo: 'https://picsum.photos/seed/aplikasi-tiga/200/200',
    ukuran: 8,
    tipeUkuran: TipeUkuran.MB,
  },
];
