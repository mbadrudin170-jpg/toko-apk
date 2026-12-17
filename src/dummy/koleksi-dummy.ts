import type { ApkDummy } from './apk-dummy';
import { ApkDummyId } from './apk-dummy';

export interface KoleksiDummy {
  id: string;
  idApk: ApkDummy['id'];
  gambar: string;
  nomor: number;
}

export class KoleksiDummyId {
  static readonly SATU = 'a7b8c9d0-e1f2-4345-0123-789012345678';
  static readonly DUA = 'b8c9d0e1-f2a3-4456-1234-890123456789';
  static readonly TIGA = 'c9d0e1f2-a3b4-4567-2345-901234567890';
  static readonly EMPAT = 'd0e1f2a3-b4c5-4678-3456-012345678901';
  static readonly LIMA = 'e1f2a3b4-c5d6-4789-4567-123456789012';
  static readonly ENAM = 'f2a3b4c5-d6e7-4890-5678-234567890123';
  static readonly TUJUH = 'a3b4c5d6-e7f8-4901-6789-345678901234';
  static readonly DELAPAN = 'b4c5d6e7-f8a9-4012-7890-456789012345';
  static readonly SEMBILAN = 'c5d6e7f8-a9b0-4123-8901-567890123456';
  static readonly SEPULUH = 'd6e7f8a9-b0c1-4234-9012-678901234567';
  static readonly SEBELAS = 'e7f8a9b0-c1d2-4345-0123-789012345678';
  static readonly DUABELAS = 'f8a9b0c1-d2e3-4456-1234-890123456789';
  static readonly TIGABELAS = 'a9b0c1d2-e3f4-4567-2345-901234567890';
  static readonly EMPATBELAS = 'b0c1d2e3-f4a5-4678-3456-012345678901';
  static readonly LIMABELAS = 'c1d2e3f4-a5b6-4789-4567-123456789012';
}

export const daftarKoleksiDummy: KoleksiDummy[] = [
  {
    id: KoleksiDummyId.SATU,
    idApk: ApkDummyId.SATU,
    gambar: 'https://picsum.photos/seed/koleksi-satu/200/200',
    nomor: 1,
  },
  {
    id: KoleksiDummyId.DUA,
    idApk: ApkDummyId.SATU,
    gambar: 'https://picsum.photos/seed/koleksi-dua/200/200',
    nomor: 2,
  },
  {
    id: KoleksiDummyId.TIGA,
    idApk: ApkDummyId.SATU,
    gambar: 'https://picsum.photos/seed/koleksi-tiga/200/200',
    nomor: 3,
  },
  {
    id: KoleksiDummyId.EMPAT,
    idApk: ApkDummyId.SATU,
    gambar: 'https://picsum.photos/seed/koleksi-empat/200/200',
    nomor: 4,
  },
  {
    id: KoleksiDummyId.LIMA,
    idApk: ApkDummyId.SATU,
    gambar: 'https://picsum.photos/seed/koleksi-lima/200/200',
    nomor: 5,
  },
  {
    id: KoleksiDummyId.ENAM,
    idApk: ApkDummyId.DUA,
    gambar: 'https://picsum.photos/seed/koleksi-enam/200/200',
    nomor: 1,
  },
  {
    id: KoleksiDummyId.TUJUH,
    idApk: ApkDummyId.DUA,
    gambar: 'https://picsum.photos/seed/koleksi-tujuh/200/200',
    nomor: 2,
  },
  {
    id: KoleksiDummyId.DELAPAN,
    idApk: ApkDummyId.DUA,
    gambar: 'https://picsum.photos/seed/koleksi-delapan/200/200',
    nomor: 3,
  },
  {
    id: KoleksiDummyId.SEMBILAN,
    idApk: ApkDummyId.DUA,
    gambar: 'https://picsum.photos/seed/koleksi-sembilan/200/200',
    nomor: 4,
  },
  {
    id: KoleksiDummyId.SEPULUH,
    idApk: ApkDummyId.DUA,
    gambar: 'https://picsum.photos/seed/koleksi-sepuluh/200/200',
    nomor: 5,
  },
  {
    id: KoleksiDummyId.SEBELAS,
    idApk: ApkDummyId.TIGA,
    gambar: 'https://picsum.photos/seed/koleksi-sebelas/200/200',
    nomor: 1,
  },
  {
    id: KoleksiDummyId.DUABELAS,
    idApk: ApkDummyId.TIGA,
    gambar: 'https://picsum.photos/seed/koleksi-duabelas/200/200',
    nomor: 2,
  },
  {
    id: KoleksiDummyId.TIGABELAS,
    idApk: ApkDummyId.TIGA,
    gambar: 'https://picsum.photos/seed/koleksi-tigabelas/200/200',
    nomor: 3,
  },
  {
    id: KoleksiDummyId.EMPATBELAS,
    idApk: ApkDummyId.TIGA,
    gambar: 'https://picsum.photos/seed/koleksi-empatbelas/200/200',
    nomor: 4,
  },
  {
    id: KoleksiDummyId.LIMABELAS,
    idApk: ApkDummyId.TIGA,
    gambar: 'https://picsum.photos/seed/koleksi-limabelas/200/200',
    nomor: 5,
  },
];
