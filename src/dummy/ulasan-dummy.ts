import type { ApkDummy } from '@/dummy/apk-dummy';
import { daftarApkDummy } from '@/dummy/apk-dummy';

export interface UlasanDummy {
  id: string;
  idPengguna: string;
  idApk: ApkDummy['id'];
  ulasan: string;
  bintang: number;
}

export const daftarUlasanDummy: UlasanDummy[] = [
  {
    id: '1',
    idPengguna: '1',
    idApk: daftarApkDummy[0].id,
    ulasan: 'Aplikasinya ringan dan mudah dipakai setiap hari.',
    bintang: 5,
  },
  {
    id: '2',
    idPengguna: '2',
    idApk: daftarApkDummy[0].id,
    ulasan: 'Tampilannya bersih, tetapi ada satu fitur yang masih lambat.',
    bintang: 4,
  },
  {
    id: '3',
    idPengguna: '3',
    idApk: daftarApkDummy[0].id,
    ulasan: 'Cukup membantu untuk kebutuhan sehari-hari.',
    bintang: 4,
  },
  {
    id: '4',
    idPengguna: '1',
    idApk: daftarApkDummy[1].id,
    ulasan: 'Hiburannya seru dan tidak terasa berat saat dibuka.',
    bintang: 5,
  },
  {
    id: '5',
    idPengguna: '2',
    idApk: daftarApkDummy[1].id,
    ulasan: 'Kontennya menarik, hanya perlu lebih sering diperbarui.',
    bintang: 4,
  },
  {
    id: '6',
    idPengguna: '3',
    idApk: daftarApkDummy[1].id,
    ulasan: 'Lumayan untuk mengisi waktu, tetapi iklannya agak mengganggu.',
    bintang: 3,
  },
  {
    id: '7',
    idPengguna: '1',
    idApk: daftarApkDummy[2].id,
    ulasan: 'Sangat membantu untuk mengatur pekerjaan harian.',
    bintang: 5,
  },
  {
    id: '8',
    idPengguna: '2',
    idApk: daftarApkDummy[2].id,
    ulasan: 'Fiturnya lengkap dan pengingatnya berguna sekali.',
    bintang: 5,
  },
  {
    id: '9',
    idPengguna: '3',
    idApk: daftarApkDummy[2].id,
    ulasan: 'Bagus untuk produktivitas, meski tampilannya masih sederhana.',
    bintang: 4,
  },
];
