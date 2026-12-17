export interface PenggunaDummy {
  id: string;
  nama: string;
  gambar?: string;
  bolehTambahApk?: boolean;
}

export class PenggunaDummyId {
  static readonly SATU = 'a1b2c3d4-e5f6-4789-abcd-ef1234567890';
  static readonly DUA = 'b2c3d4e5-f6a7-4890-bcde-f23456789012';
  static readonly TIGA = 'c3d4e5f6-a7b8-4901-8def-345678901234';
}

export const daftarPenggunaDummy: PenggunaDummy[] = [
  {
    id: PenggunaDummyId.SATU,
    nama: 'Pengguna Satu',
    gambar: 'https://picsum.photos/seed/pengguna-satu/200/200',
    bolehTambahApk: true,
  },
  {
    id: PenggunaDummyId.DUA,
    nama: 'Pengguna Dua',
    gambar: 'https://picsum.photos/seed/pengguna-dua/200/200',
    bolehTambahApk: false,
  },
  {
    id: PenggunaDummyId.TIGA,
    nama: 'Pengguna Tiga',
    bolehTambahApk: false,
  },
];
