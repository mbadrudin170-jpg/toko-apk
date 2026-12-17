import type { ApkDummy } from './apk-dummy';
import { ApkDummyId } from './apk-dummy';
import { PenggunaDummyId } from './pengguna-dummy';

export interface UlasanDummy {
  id: string;
  idPengguna: string;
  idApk: ApkDummy['id'];
  ulasan: string;
  bintang: number;
}

export class UlasanDummyId {
  static readonly SATU = 'd2e3f4a5-b6c7-4890-8678-234567890123';
  static readonly DUA = 'e3f4a5b6-c7d8-4901-8789-345678901234';
  static readonly TIGA = 'f4a5b6c7-d8e9-4012-8890-456789012345';
  static readonly EMPAT = 'a5b6c7d8-e9f0-4123-8901-567890123456';
  static readonly LIMA = 'b6c7d8e9-f0a1-4234-9012-678901234567';
  static readonly ENAM = 'c7d8e9f0-a1b2-4345-8123-789012345678';
  static readonly TUJUH = 'd8e9f0a1-b2c3-4456-8234-890123456789';
  static readonly DELAPAN = 'e9f0a1b2-c3d4-4567-8345-901234567890';
  static readonly SEMBILAN = 'f0a1b2c3-d4e5-4678-8456-012345678901';
}

export const daftarUlasanDummy: UlasanDummy[] = [
  {
    id: UlasanDummyId.SATU,
    idPengguna: PenggunaDummyId.SATU,
    idApk: ApkDummyId.SATU,
    ulasan: 'Aplikasinya ringan dan mudah dipakai setiap hari.',
    bintang: 5,
  },
  {
    id: UlasanDummyId.DUA,
    idPengguna: PenggunaDummyId.DUA,
    idApk: ApkDummyId.SATU,
    ulasan: 'Tampilannya bersih, tetapi ada satu fitur yang masih lambat.',
    bintang: 4,
  },
  {
    id: UlasanDummyId.TIGA,
    idPengguna: PenggunaDummyId.TIGA,
    idApk: ApkDummyId.SATU,
    ulasan: 'Cukup membantu untuk kebutuhan sehari-hari.',
    bintang: 4,
  },
  {
    id: UlasanDummyId.EMPAT,
    idPengguna: PenggunaDummyId.SATU,
    idApk: ApkDummyId.DUA,
    ulasan: 'Hiburannya seru dan tidak terasa berat saat dibuka.',
    bintang: 5,
  },
  {
    id: UlasanDummyId.LIMA,
    idPengguna: PenggunaDummyId.DUA,
    idApk: ApkDummyId.DUA,
    ulasan: 'Kontennya menarik, hanya perlu lebih sering diperbarui.',
    bintang: 4,
  },
  {
    id: UlasanDummyId.ENAM,
    idPengguna: PenggunaDummyId.TIGA,
    idApk: ApkDummyId.DUA,
    ulasan: 'Lumayan untuk mengisi waktu, tetapi iklannya agak mengganggu.',
    bintang: 3,
  },
  {
    id: UlasanDummyId.TUJUH,
    idPengguna: PenggunaDummyId.SATU,
    idApk: ApkDummyId.TIGA,
    ulasan: 'Sangat membantu untuk mengatur pekerjaan harian.',
    bintang: 5,
  },
  {
    id: UlasanDummyId.DELAPAN,
    idPengguna: PenggunaDummyId.DUA,
    idApk: ApkDummyId.TIGA,
    ulasan: 'Fiturnya lengkap dan pengingatnya berguna sekali.',
    bintang: 5,
  },
  {
    id: UlasanDummyId.SEMBILAN,
    idPengguna: PenggunaDummyId.TIGA,
    idApk: ApkDummyId.TIGA,
    ulasan: 'Bagus untuk produktivitas, meski tampilannya masih sederhana.',
    bintang: 4,
  },
];
