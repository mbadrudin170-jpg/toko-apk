export interface PenggunaDummy {
  id: string;
  nama: string;
  gambar?: string;
}

export const daftarPenggunaDummy: PenggunaDummy[] = [
  {
    id: '1',
    nama: 'Pengguna Satu',
    gambar: 'https://picsum.photos/seed/pengguna-satu/200/200',
  },
  {
    id: '2',
    nama: 'Pengguna Dua',
    gambar: 'https://picsum.photos/seed/pengguna-dua/200/200',
  },
  {
    id: '3',
    nama: 'Pengguna Tiga',
  },
];
