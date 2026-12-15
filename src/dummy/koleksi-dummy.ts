import { daftarApkDummy } from '@/dummy/apk-dummy';
import type { ApkDummy } from '@/dummy/apk-dummy';

export interface KoleksiDummy {
  id: string;
  idApk: ApkDummy['id'];
  gambar: string;
  nomor: number;
}

export const daftarKoleksiDummy: KoleksiDummy[] = [
  {
    id: '1',
    idApk: daftarApkDummy[0].id,
    gambar: 'https://picsum.photos/seed/koleksi-satu/200/200',
    nomor: 1,
  },
  {
    id: '2',
    idApk: daftarApkDummy[0].id,
    gambar: 'https://picsum.photos/seed/koleksi-dua/200/200',
    nomor: 2,
  },
  {
    id: '3',
    idApk: daftarApkDummy[0].id,
    gambar: 'https://picsum.photos/seed/koleksi-tiga/200/200',
    nomor: 3,
  },
  {
    id: '4',
    idApk: daftarApkDummy[0].id,
    gambar: 'https://picsum.photos/seed/koleksi-empat/200/200',
    nomor: 4,
  },
  {
    id: '5',
    idApk: daftarApkDummy[0].id,
    gambar: 'https://picsum.photos/seed/koleksi-lima/200/200',
    nomor: 5,
  },
  {
    id: '6',
    idApk: daftarApkDummy[1].id,
    gambar: 'https://picsum.photos/seed/koleksi-enam/200/200',
    nomor: 1,
  },
  {
    id: '7',
    idApk: daftarApkDummy[1].id,
    gambar: 'https://picsum.photos/seed/koleksi-tujuh/200/200',
    nomor: 2,
  },
  {
    id: '8',
    idApk: daftarApkDummy[1].id,
    gambar: 'https://picsum.photos/seed/koleksi-delapan/200/200',
    nomor: 3,
  },
  {
    id: '9',
    idApk: daftarApkDummy[1].id,
    gambar: 'https://picsum.photos/seed/koleksi-sembilan/200/200',
    nomor: 4,
  },
  {
    id: '10',
    idApk: daftarApkDummy[1].id,
    gambar: 'https://picsum.photos/seed/koleksi-sepuluh/200/200',
    nomor: 5,
  },
  {
    id: '11',
    idApk: daftarApkDummy[2].id,
    gambar: 'https://picsum.photos/seed/koleksi-sebelas/200/200',
    nomor: 1,
  },
  {
    id: '12',
    idApk: daftarApkDummy[2].id,
    gambar: 'https://picsum.photos/seed/koleksi-duabelas/200/200',
    nomor: 2,
  },
  {
    id: '13',
    idApk: daftarApkDummy[2].id,
    gambar: 'https://picsum.photos/seed/koleksi-tigabelas/200/200',
    nomor: 3,
  },
  {
    id: '14',
    idApk: daftarApkDummy[2].id,
    gambar: 'https://picsum.photos/seed/koleksi-empatbelas/200/200',
    nomor: 4,
  },
  {
    id: '15',
    idApk: daftarApkDummy[2].id,
    gambar: 'https://picsum.photos/seed/koleksi-limabelas/200/200',
    nomor: 5,
  },
];
