export interface KoleksiDummy {
  id: string;
  idApk: string;
  gambar: string;
  nomor: number;
}

export const daftarKoleksiDummy: KoleksiDummy[] = [
  {
    id: '1',
    idApk: '1',
    gambar: 'https://picsum.photos/seed/koleksi-satu/200/200',
    nomor: 1,
  },
  {
    id: '2',
    idApk: '2',
    gambar: 'https://picsum.photos/seed/koleksi-dua/200/200',
    nomor: 2,
  },
  {
    id: '3',
    idApk: '3',
    gambar: 'https://picsum.photos/seed/koleksi-tiga/200/200',
    nomor: 3,
  },
];
