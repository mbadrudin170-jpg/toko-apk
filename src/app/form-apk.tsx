import { Ionicons } from '@expo/vector-icons';
import * as Crypto from 'expo-crypto';
import { File, UploadType } from 'expo-file-system';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import {
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type TextInputInstance,
} from 'react-native';

import {
  AppBar,
  Column,
  InputTeks,
  SafeArea,
  ThemedText,
  useLoadingStore,
  useToastStore,
} from '../../shared_react_native/src/componen';
import type { TipeToast } from '../../shared_react_native/src/componen/toast/toast-store';
import {
  ambilPesanKesalahan,
  log,
} from '../../shared_react_native/src/log/logger';
import { Spacing } from '../../shared_react_native/src/tema/theme';
import { useTheme } from '../../shared_react_native/src/tema/use-theme';

import { TipeUkuran } from '@/dummy/apk-dummy';
import type { KoleksiDummy } from '@/dummy/koleksi-dummy';
import { klienSupabase, kunciAnonSupabase, urlSupabase } from '@/lib/supabase';
import {
  formatUkuranDariNilai,
  ukuranDariByte,
  ukuranDariUrl,
} from '@/lib/ukuran-apk';
import { useApkStore } from '@/store/apk-store';
import { useKoleksiStore } from '@/store/koleksi-store';
import { usePenggunaStore } from '@/store/pengguna-store';
import { useSesiStore } from '@/store/sesi-store';

const MAKS_FOTO_KOLEKSI = 10;

const BUKET_APK_BERKAS = 'apk-berkas';
const BUKET_LOGO = 'logo-apk';
const BUKET_KOLEKSI_FOTO = 'koleksi-foto';

const PESAN_ERROR_SIMPAN_APK = 'Gagal menyimpan APK. Silakan coba lagi.';
const PESAN_ERROR_SIMPAN_KOLEKSI =
  'Gagal menyimpan koleksi foto. Silakan coba lagi.';
const PESAN_ERROR_AMBIL_URL_LOGO = 'Gagal menyimpan APK. Silakan coba lagi.';
const PESAN_APPLICATION_ID_DIGUNAKAN = 'Application ID sudah dipakai.';
const PESAN_SUKSES_UBAH = 'APK berhasil diubah';
const PESAN_SUKSES_TAMBAH = 'APK berhasil ditambahkan';
const PESAN_IZIN_GALERI_DITOLAK = 'Izin galeri ditolak';
const PESAN_IZIN_GALERI_KETERANGAN = 'Beri izin akses foto lalu coba lagi.';
const PESAN_FOTO_TIDAK_DAPAT_DIPILIH = 'Foto tidak dapat dipilih';
const PESAN_FOTO_KETERANGAN = 'Coba lagi.';
const PESAN_BERKAS_TIDAK_DAPAT_DIPILIH = 'Berkas APK tidak dapat dipilih';
const PESAN_BERKAS_KETERANGAN = 'Coba lagi.';
const PESAN_TAUTAN_BELUM_DIISI = 'Tautan APK belum diisi.';
const PESAN_BERKAS_BELUM_DIPILIH = 'Berkas APK belum dipilih.';
const PESAN_SUPABASE_TIDAK_DIKONFIGURASI = 'Supabase belum dikonfigurasi.';
const PESAN_SESI_TIDAK_DAPAT_DIPERIKSA = 'Sesi pengguna tidak dapat diperiksa.';
const PESAN_MASUK_KEMBALI_SEBELUM_UNGGAH =
  'Silakan masuk kembali sebelum mengunggah berkas.';
const PESAN_GAGAL_MENDAPATKAN_URL_PUBLIK_LOGO =
  'Gagal mendapatkan URL publik logo.';

const mimePerEkstensi = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
} as const;

type EkstensiDukungan = keyof typeof mimePerEkstensi;

function adalahEkstensiDukungan(
  ekstensi: string
): ekstensi is EkstensiDukungan {
  return Object.hasOwn(mimePerEkstensi, ekstensi);
}

function ambilMimeType(ekstensi: string): string {
  if (!adalahEkstensiDukungan(ekstensi)) {
    throw new Error('Format tidak didukung.');
  }
  return mimePerEkstensi[ekstensi];
}

const ambilNamaBerkasDariUri = (uri: string): string => {
  return uri.split('/').pop() ?? uri;
};

const ekstrakJalurDariUrlPublik = (urlPublik: string): string | null => {
  const marker = '/storage/v1/object/public/';
  const idx = urlPublik.indexOf(marker);
  if (idx === -1) {
    return null;
  }
  const sisa = urlPublik.slice(idx + marker.length);
  const slashIdx = sisa.indexOf('/');
  if (slashIdx === -1) {
    return null;
  }
  return sisa.slice(slashIdx + 1);
};

const hapusBerkasDariSupabase = async (
  bucket: string,
  jalur: string
): Promise<void> => {
  if (klienSupabase === null) {
    return;
  }
  const hasil = await klienSupabase.storage.from(bucket).remove([jalur]);
  if (hasil.error) {
    log.warn({ bucket, jalur, pesanKesalahan: hasil.error.message });
  }
};

const hapusBerkasDariUrlPublik = async (
  urlPublik: string,
  bucket: string
): Promise<void> => {
  const jalur = ekstrakJalurDariUrlPublik(urlPublik);
  if (jalur === null) {
    log.warn({
      urlPublik,
      bucket,
      pesanKesalahan: 'Jalur tidak dapat diekstrak.',
    });
    return;
  }
  await hapusBerkasDariSupabase(bucket, jalur);
};

const ambilKonteksUnggahStorage = async (
  tipeKonten: string
): Promise<{
  idPengguna: string;
  headers: Record<string, string>;
}> => {
  if (klienSupabase === null) {
    throw new Error(PESAN_SUPABASE_TIDAK_DIKONFIGURASI);
  }
  const hasilSesi = await klienSupabase.auth.getSession();
  if (hasilSesi.error !== null) {
    const pesanKesalahan = ambilPesanKesalahan(hasilSesi.error);
    log.error({ pesanKesalahan, operasi: 'ambilKonteksUnggahStorage' });
    throw new Error(PESAN_SESI_TIDAK_DAPAT_DIPERIKSA);
  }
  const sesi = hasilSesi.data.session;
  const tokenAkses = sesi?.access_token;
  const idPengguna = sesi?.user.id;
  if (
    tokenAkses === undefined ||
    tokenAkses.length === 0 ||
    idPengguna === undefined
  ) {
    throw new Error(PESAN_MASUK_KEMBALI_SEBELUM_UNGGAH);
  }
  return {
    idPengguna,
    headers: {
      apikey: kunciAnonSupabase,
      Authorization: 'Bearer ' + tokenAkses,
      'Content-Type': tipeKonten,
      'x-upsert': 'true',
    },
  };
};

const unggahBerkasKeStorage = async (
  uriLokal: string,
  namaBucket: string,
  jalurDiDalamBucket: string,
  mimeType: string,
  idApkTujuan: string,
  konteksStorage: Awaited<ReturnType<typeof ambilKonteksUnggahStorage>>
): Promise<string> => {
  const berkasFile = new File(uriLokal);
  const urlUnggah = `${urlSupabase}/storage/v1/object/${namaBucket}/${jalurDiDalamBucket}`;
  const hasilUnggah = await berkasFile.upload(urlUnggah, {
    httpMethod: 'POST',
    uploadType: UploadType.BINARY_CONTENT,
    mimeType,
    headers: konteksStorage.headers,
  });
  if (hasilUnggah.status >= 400) {
    const pesanKesalahan = hasilUnggah.body || 'Unggahan berkas gagal.';
    log.error({ idApkTujuan, pesanKesalahan });
    throw new Error('Unggahan berkas gagal.');
  }
  if (klienSupabase === null) {
    throw new Error('Klien Supabase tidak tersedia.');
  }
  const hasilUrl = klienSupabase.storage
    .from(namaBucket)
    .getPublicUrl(jalurDiDalamBucket);
  const alamatPublik = hasilUrl.data.publicUrl;
  if (!alamatPublik) {
    throw new Error('Gagal mendapatkan URL publik.');
  }
  log.debug({ idApkTujuan, jalurDiDalamBucket, alamatPublik });
  return alamatPublik;
};

const pilihUriGambar = async (
  kuotaPilih: number,
  tampilkanToast: (pesan: string, tipe?: TipeToast, keterangan?: string) => void
): Promise<string[]> => {
  try {
    const izin = await ImagePicker.requestMediaLibraryPermissionsAsync();
    const izinGaleri = izin.granted;
    if (!izinGaleri) {
      log.error({ izinGaleri, kuotaPilih });
      tampilkanToast(
        PESAN_IZIN_GALERI_DITOLAK,
        'error',
        PESAN_IZIN_GALERI_KETERANGAN
      );
      return [];
    }
    const hasil = await ImagePicker.launchImageLibraryAsync({
      allowsEditing: false,
      allowsMultipleSelection: kuotaPilih > 1,
      mediaTypes: ['images'],
      selectionLimit: kuotaPilih,
    });
    const dibatalkan = hasil.canceled;
    if (dibatalkan) {
      return [];
    }
    return hasil.assets.map((aset) => aset.uri);
  } catch (e) {
    const pesanKesalahan = ambilPesanKesalahan(e);
    log.error({ pesanKesalahan });
    tampilkanToast(
      PESAN_FOTO_TIDAK_DAPAT_DIPILIH,
      'error',
      PESAN_FOTO_KETERANGAN
    );
    return [];
  }
};

const terapkanUkuranByte = (
  byte: number,
  setUkuranAngka: (v: number) => void,
  setTipeUkuran: (v: TipeUkuran) => void,
  setUkuranTidakDiketahui: (v: boolean) => void
): void => {
  const hasilUkuran = ukuranDariByte(byte);
  if (hasilUkuran === undefined) {
    setUkuranAngka(0);
    setUkuranTidakDiketahui(true);
    return;
  }
  setUkuranAngka(hasilUkuran.nilai);
  setTipeUkuran(hasilUkuran.satuan);
  setUkuranTidakDiketahui(false);
};

export default function FormApk() {
  const tema = useTheme();
  const { id, idApk: idApkDariParam } = useLocalSearchParams<{
    id?: string;
    idApk?: string;
  }>();
  const daftarPengguna = usePenggunaStore((state) => state.daftarPengguna);
  const daftarApk = useApkStore((state) => state.daftarApk);
  const daftarKoleksi = useKoleksiStore((state) => state.daftarKoleksiStore);
  const sudahDimuatKoleksi = useKoleksiStore(
    (state) => state.sudahDimuatKoleksi
  );
  const idPenggunaMasuk = useSesiStore((state) => state.idPenggunaMasuk);

  const tambahApk = useApkStore((state) => state.tambahApk);
  const ubahApk = useApkStore((state) => state.ubahApk);
  const tambahBanyakKoleksi = useKoleksiStore(
    (state) => state.tambahBanyakKoleksi
  );
  const hapusBanyakKoleksi = useKoleksiStore(
    (state) => state.hapusBanyakKoleksi
  );
  const tampilkanToast = useToastStore((state) => state.tampilkanToast);
  const tampilkanSukses = useToastStore((state) => state.tampilkanSukses);
  const tampilkanGagal = useToastStore((state) => state.tampilkanGagal);
  const tampilkanLoading = useLoadingStore((state) => state.tampilkanLoading);
  const sembunyikanLoading = useLoadingStore(
    (state) => state.sembunyikanLoading
  );

  const sudahMasuk = idPenggunaMasuk !== undefined;

  const modeUbahApk = idApkDariParam !== undefined;
  const idApk = idApkDariParam;

  const apkDiubah = useMemo(() => {
    if (idApk === undefined) {
      return undefined;
    }
    return daftarApk.find((item) => item.id === idApk);
  }, [daftarApk, idApk]);

  const koleksiAsliApk = useMemo(() => {
    if (idApk === undefined) {
      return [];
    }
    return [...daftarKoleksi.filter((item) => item.idApk === idApk)].sort(
      (pertama, kedua) => pertama.nomor - kedua.nomor
    );
  }, [daftarKoleksi, idApk]);

  const nomorKoleksiTerakhir = useMemo(() => {
    return koleksiAsliApk.reduce(
      (terbesar, item) => Math.max(terbesar, item.nomor),
      0
    );
  }, [koleksiAsliApk]);

  const idPenggunaAcuan = modeUbahApk ? idPenggunaMasuk : id;
  const pengguna = useMemo(() => {
    if (idPenggunaAcuan === undefined) {
      return undefined;
    }
    return daftarPengguna.find((item) => item.id === idPenggunaAcuan);
  }, [daftarPengguna, idPenggunaAcuan]);

  const bolehTambahApk = pengguna?.bolehTambahApk === true;

  const [applicationId, setApplicationId] = useState(
    () => apkDiubah?.applicationId ?? ''
  );
  const [nama, setNama] = useState(() => apkDiubah?.nama ?? '');
  const [subnama, setSubnama] = useState(() => apkDiubah?.subnama ?? '');
  const [logoTerpilih, setLogoTerpilih] = useState('');
  const [urlApkTeks, setUrlApkTeks] = useState(() => apkDiubah?.urlApk ?? '');
  const [modeSumber, setModeSumber] = useState<'file' | 'link'>(() =>
    apkDiubah !== undefined && apkDiubah.urlApk.length > 0 ? 'link' : 'file'
  );
  const [berkasApkTerpilih, setBerkasApkTerpilih] = useState('');
  const [ukuranAngka, setUkuranAngka] = useState(() => apkDiubah?.ukuran ?? 0);
  const [tipeUkuran, setTipeUkuran] = useState<TipeUkuran>(
    () => apkDiubah?.tipeUkuran ?? TipeUkuran.MB
  );
  const [sedangMengambilUkuran, setSedangMengambilUkuran] = useState(false);
  const [ukuranTidakDiketahui, setUkuranTidakDiketahui] = useState(false);
  const [daftarFoto, setDaftarFoto] = useState<string[]>([]);
  const [daftarFotoLamaOverride, setDaftarFotoLamaOverride] = useState<
    KoleksiDummy[] | null
  >(null);
  const daftarFotoLama = daftarFotoLamaOverride ?? koleksiAsliApk;
  const refApplicationId = useRef<TextInputInstance>(null);
  const refNama = useRef<TextInputInstance>(null);
  const refSubnama = useRef<TextInputInstance>(null);
  const refUrlApk = useRef<TextInputInstance>(null);
  const permintaanUkuranRef = useRef<string | null>(null);

  const applicationIdBaru = applicationId.trim();
  const namaBaru = nama.trim();
  const subnamaBaru = subnama.trim();
  const urlApkBaru = urlApkTeks.trim();
  const logoTersedia =
    logoTerpilih.length > 0 || (apkDiubah?.logo.length ?? 0) > 0;
  const namaBerkasApk = ambilNamaBerkasDariUri(berkasApkTerpilih);
  const ukuranValid = ukuranAngka > 0 && Number.isFinite(ukuranAngka);
  const sumberValid =
    modeSumber === 'file'
      ? berkasApkTerpilih.length > 0
      : urlApkBaru.length > 0;
  const koleksiSiapDisimpan = !modeUbahApk || sudahDimuatKoleksi;
  const bisaSimpan =
    koleksiSiapDisimpan &&
    bolehTambahApk &&
    applicationIdBaru.length > 0 &&
    namaBaru.length > 0 &&
    subnamaBaru.length > 0 &&
    logoTersedia &&
    ukuranValid &&
    !sedangMengambilUkuran &&
    sumberValid;
  const jumlahFotoTampil = daftarFotoLama.length + daftarFoto.length;
  const kuotaFotoPenuh = jumlahFotoTampil >= MAKS_FOTO_KOLEKSI;
  const teksIzinDitolak = modeUbahApk
    ? 'Tidak memiliki izin mengubah APK'
    : 'Tidak memiliki izin menambah APK';
  const teksKeadaanTidakTersedia = useMemo(() => {
    if (modeUbahApk && apkDiubah === undefined) {
      return 'APK tidak ditemukan';
    }
    if (!modeUbahApk && pengguna === undefined) {
      return 'Pengguna tidak ditemukan';
    }
    return undefined;
  }, [modeUbahApk, apkDiubah, pengguna]);
  const teksUkuran = sedangMengambilUkuran
    ? 'Mengambil ukuran...'
    : ukuranValid
      ? formatUkuranDariNilai(ukuranAngka, tipeUkuran)
      : 'Ukuran belum tersedia';

  const tanganiPilihLogo = useCallback(async () => {
    const daftarUri = await pilihUriGambar(1, tampilkanToast);
    const punyaLogoTerpilih = daftarUri.length > 0;
    if (punyaLogoTerpilih) {
      setLogoTerpilih(daftarUri[0]);
    }
  }, [tampilkanToast]);

  const tanganiTambahFoto = useCallback(async () => {
    const sisaKuota = MAKS_FOTO_KOLEKSI - jumlahFotoTampil;
    const daftarUriBaru = await pilihUriGambar(sisaKuota, tampilkanToast);
    if (daftarUriBaru.length === 0) {
      return;
    }
    const daftarFotoBaru = [...daftarFoto, ...daftarUriBaru].slice(
      0,
      MAKS_FOTO_KOLEKSI
    );
    setDaftarFoto(daftarFotoBaru);
  }, [daftarFoto, jumlahFotoTampil, tampilkanToast]);

  const tanganiHapusFoto = useCallback((indeksFoto: number) => {
    setDaftarFoto((sebelumnya) =>
      sebelumnya.filter((_, i) => i !== indeksFoto)
    );
  }, []);

  const [idKoleksiYangDihapus, setIdKoleksiYangDihapus] = useState<string[]>(
    []
  );

  const tanganiHapusFotoLama = useCallback(
    (idKoleksi: string): void => {
      const itemDihapus = daftarFotoLama.find((item) => item.id === idKoleksi);
      setDaftarFotoLamaOverride((sebelumnya) =>
        (sebelumnya ?? koleksiAsliApk).filter((item) => item.id !== idKoleksi)
      );
      setIdKoleksiYangDihapus((sebelumnya) =>
        sebelumnya.includes(idKoleksi) ? sebelumnya : [...sebelumnya, idKoleksi]
      );
      log.debug({
        idKoleksi,
        gambar: itemDihapus?.gambar,
        tindakan: 'foto lama ditandai dihapus, storage dibersihkan saat simpan',
      });
    },
    [daftarFotoLama, koleksiAsliApk]
  );

  const simpanKoleksiFoto = useCallback(
    async (idApkTujuan: string, nomorAwal: number): Promise<void> => {
      const koleksiBaru: KoleksiDummy[] = [];
      const jalurUploadBerhasil: string[] = [];

      for (const gambar of daftarFoto) {
        const idKoleksiBaru = Crypto.randomUUID();
        const namaBerkas = gambar.split(/[?#]/, 1)[0] ?? '';
        const ekstensi = namaBerkas.split('.').pop()?.toLowerCase() ?? '';
        const tipeMime = ambilMimeType(ekstensi);

        const konteksStorage = await ambilKonteksUnggahStorage(tipeMime);
        const jalurFoto =
          konteksStorage.idPengguna +
          '/' +
          idApkTujuan +
          '/' +
          Crypto.randomUUID() +
          '.' +
          ekstensi;

        try {
          const urlFoto = await unggahBerkasKeStorage(
            gambar,
            BUKET_KOLEKSI_FOTO,
            jalurFoto,
            tipeMime,
            idApkTujuan,
            konteksStorage
          );
          jalurUploadBerhasil.push(jalurFoto);
          const nomor = nomorAwal + koleksiBaru.length;

          log.debug({
            idApkTujuan,
            nomor,
            idKoleksi: idKoleksiBaru,
            urlFoto,
          });
          koleksiBaru.push({
            gambar: urlFoto,
            id: idKoleksiBaru,
            idApk: idApkTujuan,
            nomor,
          });
        } catch (e) {
          const pesanKesalahan = ambilPesanKesalahan(e);
          log.error({
            idApkTujuan,
            idKoleksi: idKoleksiBaru,
            gambar,
            pesanKesalahan,
          });

          for (const jalur of jalurUploadBerhasil) {
            await hapusBerkasDariSupabase(BUKET_KOLEKSI_FOTO, jalur);
          }
          log.warn({
            operasi: 'simpanKoleksiFotoBatal',
            idApkTujuan,
            jumlahJalurDihapus: jalurUploadBerhasil.length,
          });
          throw e;
        }
      }

      await tambahBanyakKoleksi(koleksiBaru);
      log.debug({ idApkTujuan, jumlahFotoTerupload: koleksiBaru.length });
    },
    [daftarFoto, tambahBanyakKoleksi]
  );

  const ambilUrlApk = useCallback(
    async (idApkTujuan: string, urlApkLama?: string): Promise<string> => {
      const alamatTautan = urlApkBaru;
      const punyaBerkas = berkasApkTerpilih.length > 0;
      const punyaTautan = alamatTautan.length > 0;
      if (modeSumber === 'link') {
        if (!punyaTautan) {
          throw new Error(PESAN_TAUTAN_BELUM_DIISI);
        }
        return alamatTautan;
      }
      if (!punyaBerkas) {
        if (urlApkLama !== undefined) {
          return urlApkLama;
        }
        throw new Error(PESAN_BERKAS_BELUM_DIPILIH);
      }
      if (klienSupabase === null) {
        throw new Error(PESAN_SUPABASE_TIDAK_DIKONFIGURASI);
      }
      const konteksStorage = await ambilKonteksUnggahStorage(
        'application/vnd.android.package-archive'
      );
      const jalurBerkas =
        konteksStorage.idPengguna + '/' + idApkTujuan + '.apk';
      const alamatPublik = await unggahBerkasKeStorage(
        berkasApkTerpilih,
        BUKET_APK_BERKAS,
        jalurBerkas,
        'application/vnd.android.package-archive',
        idApkTujuan,
        konteksStorage
      );
      return alamatPublik;
    },
    [modeSumber, urlApkBaru, berkasApkTerpilih]
  );

  const ambilUrlLogo = useCallback(
    async (idApkTujuan: string, logoLama?: string): Promise<string> => {
      if (logoTerpilih.length === 0) {
        return logoLama ?? '';
      }

      if (
        logoTerpilih.startsWith('http://') ||
        logoTerpilih.startsWith('https://')
      ) {
        return logoTerpilih;
      }

      const namaBerkas = logoTerpilih.split(/[?#]/, 1)[0] ?? '';
      const ekstensi = namaBerkas.split('.').pop()?.toLowerCase() ?? '';
      const tipeMime = ambilMimeType(ekstensi);

      const konteksStorage = await ambilKonteksUnggahStorage(tipeMime);
      const jalurLogo =
        konteksStorage.idPengguna +
        '/' +
        idApkTujuan +
        '-' +
        Crypto.randomUUID() +
        '.' +
        ekstensi;
      const alamatPublik = await unggahBerkasKeStorage(
        logoTerpilih,
        BUKET_LOGO,
        jalurLogo,
        tipeMime,
        idApkTujuan,
        konteksStorage
      );

      if (logoLama !== undefined && logoLama.length > 0) {
        const jalurLama = ekstrakJalurDariUrlPublik(logoLama);
        const samaDenganBaru = jalurLama !== null && jalurLama === jalurLogo;
        log.debug({
          operasi: 'hapusLogoLamaDibandingkan',
          idApkTujuan,
          jalurLogo,
          jalurLama,
          samaDenganBaru,
        });
      }

      if (!alamatPublik) {
        throw new Error(PESAN_GAGAL_MENDAPATKAN_URL_PUBLIK_LOGO);
      }

      log.debug({
        operasi: 'ambilUrlLogoKembali',
        idApkTujuan,
        jalurLogo,
        alamatPublik,
      });
      return alamatPublik;
    },
    [logoTerpilih]
  );

  const tanganiSimpanUbahApk = useCallback(async (): Promise<boolean> => {
    if (idApk === undefined) {
      return false;
    }
    log.debug({
      operasi: 'ubahApkForm',
      idApk,
      logoTerpilihPanjang: logoTerpilih.length,
      logoTerpilihAwal: logoTerpilih.slice(0, 60),
    });

    let urlLogoResolusi: string;
    try {
      urlLogoResolusi = await ambilUrlLogo(idApk, apkDiubah?.logo);
      log.debug({
        operasi: 'ambilUrlLogoHasil',
        idApk,
        urlLogoResolusiPanjang: urlLogoResolusi.length,
        urlLogoResolusiAwal: urlLogoResolusi.slice(0, 80),
      });
    } catch (e) {
      const pesanKesalahan = ambilPesanKesalahan(e);
      log.error({ idApk, pesanKesalahan });
      tampilkanGagal(PESAN_ERROR_AMBIL_URL_LOGO);
      return false;
    }

    let urlApkResolusi: string;
    try {
      urlApkResolusi = await ambilUrlApk(idApk, apkDiubah?.urlApk);
    } catch (e) {
      const pesanKesalahan = ambilPesanKesalahan(e);
      log.error({ idApk, pesanKesalahan });
      tampilkanGagal(PESAN_ERROR_SIMPAN_APK);
      return false;
    }

    try {
      await ubahApk(idApk, {
        applicationId: applicationIdBaru,
        nama: namaBaru,
        subnama: subnamaBaru,
        logo: urlLogoResolusi,
        urlApk: urlApkResolusi,
        ukuran: ukuranAngka,
        tipeUkuran,
      });
    } catch (e) {
      const pesanKesalahan = ambilPesanKesalahan(e);
      log.error({ idApk, pesanKesalahan });
      tampilkanGagal(PESAN_ERROR_SIMPAN_APK);
      return false;
    }

    const idKoleksiTetap = new Set(daftarFotoLama.map((item) => item.id));
    const idKoleksiDihapusDariTampil = koleksiAsliApk
      .filter((item) => !idKoleksiTetap.has(item.id))
      .map((item) => item.id);
    const idKoleksiDihapus = [
      ...new Set([...idKoleksiDihapusDariTampil, ...idKoleksiYangDihapus]),
    ];
    const jumlahKoleksiDihapus = idKoleksiDihapus.length;
    const jumlahFotoBaru = daftarFoto.length;
    const koleksiDihapus = koleksiAsliApk.filter((item) =>
      idKoleksiDihapus.includes(item.id)
    );

    try {
      await hapusBanyakKoleksi(koleksiDihapus);
      const koleksiTetap = koleksiAsliApk.filter(
        (item) => !idKoleksiDihapus.includes(item.id)
      );
      const nomorKoleksiTerakhirTetap = koleksiTetap.reduce(
        (terbesar, item) => Math.max(terbesar, item.nomor),
        0
      );
      log.debug({
        idApk,
        nomorKoleksiTerakhir,
        nomorKoleksiTerakhirTetap,
        jumlahKoleksiDihapus: idKoleksiDihapus.length,
      });
      await simpanKoleksiFoto(idApk, nomorKoleksiTerakhirTetap + 1);
    } catch (e) {
      const pesanKesalahan = ambilPesanKesalahan(e);
      log.error({
        idApk,
        jumlahKoleksiDihapus,
        jumlahFotoBaru,
        pesanKesalahan,
      });
      tampilkanGagal(PESAN_ERROR_SIMPAN_KOLEKSI);
      return false;
    }

    for (const item of koleksiDihapus) {
      await hapusBerkasDariUrlPublik(item.gambar, BUKET_KOLEKSI_FOTO);
    }

    const logoLama = apkDiubah?.logo;
    if (logoLama !== undefined && logoLama.length > 0) {
      const jalurLogoLama = ekstrakJalurDariUrlPublik(logoLama);
      const jalurLogoBaru = ekstrakJalurDariUrlPublik(urlLogoResolusi);
      const logoLamaBerbeda =
        jalurLogoLama !== null &&
        jalurLogoBaru !== null &&
        jalurLogoLama !== jalurLogoBaru;
      log.debug({
        operasi: 'bersihkanLogoLamaSetelahUpdate',
        idApk,
        logoLamaBerbeda,
      });
      if (logoLamaBerbeda) {
        await hapusBerkasDariUrlPublik(logoLama, BUKET_LOGO);
      }
    }

    tampilkanSukses(PESAN_SUKSES_UBAH);
    return true;
  }, [
    idApk,
    apkDiubah,
    logoTerpilih,
    applicationIdBaru,
    namaBaru,
    subnamaBaru,
    ukuranAngka,
    tipeUkuran,
    daftarFotoLama,
    koleksiAsliApk,
    idKoleksiYangDihapus,
    daftarFoto.length,
    nomorKoleksiTerakhir,
    tampilkanGagal,
    tampilkanSukses,
    ambilUrlLogo,
    ambilUrlApk,
    ubahApk,
    hapusBanyakKoleksi,
    simpanKoleksiFoto,
  ]);

  const tanganiSimpanTambahApk = useCallback(async (): Promise<boolean> => {
    if (id === undefined) {
      return false;
    }
    const idApkBaru = Crypto.randomUUID();

    let urlLogoResolusi: string;
    try {
      urlLogoResolusi = await ambilUrlLogo(idApkBaru);
    } catch (e) {
      const pesanKesalahan = ambilPesanKesalahan(e);
      log.error({ idApkBaru, pesanKesalahan });
      tampilkanGagal(PESAN_ERROR_AMBIL_URL_LOGO);
      return false;
    }

    let urlApkResolusi: string;
    try {
      urlApkResolusi = await ambilUrlApk(idApkBaru);
    } catch (e) {
      const pesanKesalahan = ambilPesanKesalahan(e);
      log.error({ idApkBaru, pesanKesalahan });
      tampilkanGagal(PESAN_ERROR_SIMPAN_APK);
      return false;
    }

    try {
      await tambahApk(
        {
          id: idApkBaru,
          applicationId: applicationIdBaru,
          nama: namaBaru,
          subnama: subnamaBaru,
          logo: urlLogoResolusi,
          urlApk: urlApkResolusi,
          ukuran: ukuranAngka,
          tipeUkuran,
          jumlahUnduhan: 0,
        },
        id
      );
    } catch (e) {
      const pesanKesalahan = ambilPesanKesalahan(e);
      log.error({ idApkBaru, pesanKesalahan });
      tampilkanGagal(PESAN_ERROR_SIMPAN_APK);
      return false;
    }

    try {
      await simpanKoleksiFoto(idApkBaru, 1);
    } catch (e) {
      const pesanKesalahan = ambilPesanKesalahan(e);
      log.error({ idApkBaru, pesanKesalahan });
      tampilkanGagal(PESAN_ERROR_SIMPAN_KOLEKSI);
      return false;
    }

    tampilkanSukses(PESAN_SUKSES_TAMBAH);
    return true;
  }, [
    id,
    applicationIdBaru,
    namaBaru,
    subnamaBaru,
    ukuranAngka,
    tipeUkuran,
    tampilkanGagal,
    tampilkanSukses,
    ambilUrlLogo,
    ambilUrlApk,
    tambahApk,
    simpanKoleksiFoto,
  ]);

  const tanganiSimpan = useCallback(async () => {
    if (!sudahMasuk) {
      router.push('/login');
      return;
    }

    const idSudahDipakai = daftarApk.some(
      (item) => item.applicationId === applicationIdBaru && item.id !== idApk
    );
    const tanpaIdPenggunaTambah =
      !modeUbahApk && (id === undefined || id !== idPenggunaMasuk);
    const tanpaIdApkUbah = modeUbahApk && idApk === undefined;
    const validasiGagal =
      tanpaIdPenggunaTambah || tanpaIdApkUbah || !bolehTambahApk || !bisaSimpan;
    if (validasiGagal) {
      return;
    }

    if (idSudahDipakai) {
      tampilkanGagal(PESAN_APPLICATION_ID_DIGUNAKAN);
      return;
    }

    tampilkanLoading('Menyimpan...');
    log.debug({ id, idApk, modeUbahApk, mulai: true });
    let simpanBerhasil = false;
    try {
      if (modeUbahApk) {
        simpanBerhasil = await tanganiSimpanUbahApk();
      } else {
        simpanBerhasil = await tanganiSimpanTambahApk();
      }
      log.debug({ id, idApk, modeUbahApk, simpanBerhasil });
      if (simpanBerhasil) {
        router.back();
      }
    } finally {
      sembunyikanLoading();
    }
  }, [
    sudahMasuk,
    id,
    idPenggunaMasuk,
    idApk,
    modeUbahApk,
    daftarApk,
    applicationIdBaru,
    bolehTambahApk,
    bisaSimpan,
    tampilkanGagal,
    tampilkanLoading,
    sembunyikanLoading,
    tanganiSimpanUbahApk,
    tanganiSimpanTambahApk,
  ]);

  const tanganiPilihBerkasApk = useCallback(async () => {
    try {
      const hasil = await File.pickFileAsync({
        mimeTypes: ['application/vnd.android.package-archive'],
        multipleFiles: false,
      });
      const uriBerkas = hasil.canceled ? undefined : hasil.result.uri;
      const ukuranBerkas = hasil.canceled ? 0 : hasil.result.size;
      const punyaBerkas = uriBerkas !== undefined && uriBerkas.length > 0;
      if (punyaBerkas) {
        setBerkasApkTerpilih(uriBerkas);
        if (ukuranBerkas > 0) {
          terapkanUkuranByte(
            ukuranBerkas,
            setUkuranAngka,
            setTipeUkuran,
            setUkuranTidakDiketahui
          );
        } else {
          setUkuranAngka(0);
          setUkuranTidakDiketahui(true);
        }
      }
    } catch (e) {
      const pesanKesalahan = ambilPesanKesalahan(e);
      log.error({ pesanKesalahan });
      tampilkanToast(
        PESAN_BERKAS_TIDAK_DAPAT_DIPILIH,
        'error',
        PESAN_BERKAS_KETERANGAN
      );
    }
  }, [tampilkanToast]);

  const ambilUkuranDariTautan = useCallback(async (alamat: string) => {
    if (alamat.length === 0) {
      setUkuranAngka(0);
      setUkuranTidakDiketahui(false);
      setSedangMengambilUkuran(false);
      return;
    }
    permintaanUkuranRef.current = alamat;
    setSedangMengambilUkuran(true);
    setUkuranTidakDiketahui(false);
    const byte = await ukuranDariUrl(alamat);
    if (permintaanUkuranRef.current !== alamat) {
      return;
    }
    setSedangMengambilUkuran(false);
    if (byte === null) {
      setUkuranAngka(0);
      setUkuranTidakDiketahui(true);
      log.warn({ alamat: alamat.split('?')[0] });
      return;
    }
    terapkanUkuranByte(
      byte,
      setUkuranAngka,
      setTipeUkuran,
      setUkuranTidakDiketahui
    );
  }, []);

  const tanganiGantiUrl = useCallback(
    (teks: string): void => {
      setUrlApkTeks(teks);
      if (teks.trim() !== urlApkBaru) {
        permintaanUkuranRef.current = null;
        setSedangMengambilUkuran(false);
        setUkuranAngka(0);
        setUkuranTidakDiketahui(true);
      }
    },
    [urlApkBaru]
  );

  const pindaiModeSumber = useCallback(
    (mode: 'file' | 'link') => {
      setModeSumber(mode);
      if (mode === 'link') {
        if (urlApkBaru.length > 0) {
          void ambilUkuranDariTautan(urlApkBaru);
        } else {
          setUkuranAngka(0);
          setUkuranTidakDiketahui(true);
        }
      } else if (berkasApkTerpilih.length === 0) {
        setUkuranAngka(0);
        setUkuranTidakDiketahui(true);
      }
    },
    [urlApkBaru, berkasApkTerpilih, ambilUkuranDariTautan]
  );

  return (
    <SafeArea edgesTop={false}>
      <AppBar
        onKembali={() => router.back()}
        judul={modeUbahApk ? 'Ubah APK' : 'Form APK'}
      />
      {teksKeadaanTidakTersedia !== undefined ? (
        <Column style={styles.wadah}>
          <ThemedText>{teksKeadaanTidakTersedia}</ThemedText>
        </Column>
      ) : bolehTambahApk ? (
        <ScrollView contentContainerStyle={styles.wadah} style={styles.guliran}>
          <InputTeks
            ref={refApplicationId}
            label="Application ID"
            value={applicationId}
            onChangeText={setApplicationId}
            placeholder="com.toko.namaaplikasi"
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => {
              refNama.current?.focus();
            }}
          />
          <InputTeks
            ref={refNama}
            label="Nama"
            value={nama}
            onChangeText={setNama}
            placeholder="Nama aplikasi"
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => {
              refSubnama.current?.focus();
            }}
          />
          <InputTeks
            ref={refSubnama}
            label="Subnama"
            value={subnama}
            onChangeText={setSubnama}
            placeholder="Kategori aplikasi"
            returnKeyType="done"
            submitBehavior="blurAndSubmit"
          />
          <Pressable
            onPress={tanganiPilihLogo}
            style={({ pressed }) => [
              styles.tombolPemilih,
              { backgroundColor: tema.backgroundElement },
              pressed ? styles.tombolPemilihDitekan : undefined,
            ]}
          >
            <ThemedText type="smallBold">
              {logoTersedia ? 'Ganti Logo' : 'Pilih Logo'}
            </ThemedText>
          </Pressable>
          {logoTersedia ? (
            <Image
              source={{
                uri:
                  logoTerpilih.length > 0
                    ? logoTerpilih
                    : (apkDiubah?.logo ?? ''),
              }}
              style={styles.thumbnail}
              contentFit="cover"
            />
          ) : null}
          <ThemedText type="smallBold">Ukuran</ThemedText>
          <ThemedText>{teksUkuran}</ThemedText>
          {ukuranTidakDiketahui ? (
            <ThemedText type="small" themeColor="textSecondary">
              Ukuran tidak dapat dibaca. Periksa sumbernya lalu coba lagi.
            </ThemedText>
          ) : null}
          <ThemedText type="smallBold">Sumber Berkas APK</ThemedText>
          <View style={styles.baraSumber}>
            <Pressable
              onPress={() => pindaiModeSumber('file')}
              style={({ pressed }) => [
                styles.chipSumber,
                modeSumber === 'file'
                  ? { backgroundColor: tema.backgroundElement }
                  : undefined,
                pressed ? styles.chipSumberDitekan : undefined,
              ]}
            >
              <ThemedText type="smallBold">Berkas APK</ThemedText>
            </Pressable>
            <Pressable
              onPress={() => pindaiModeSumber('link')}
              style={({ pressed }) => [
                styles.chipSumber,
                modeSumber === 'link'
                  ? { backgroundColor: tema.backgroundElement }
                  : undefined,
                pressed ? styles.chipSumberDitekan : undefined,
              ]}
            >
              <ThemedText type="smallBold">Tautan GitHub</ThemedText>
            </Pressable>
          </View>
          <ThemedText type="small" themeColor="textSecondary">
            Pilih satu sumber: unggah berkas .apk ke Supabase Storage atau isi
            tautan langsung ke file .apk, misalnya dari GitHub Releases. Pada
            mode ubah, pilih file baru untuk mengganti berkas lama.
          </ThemedText>
          {modeSumber === 'file' ? (
            <>
              <Pressable
                onPress={tanganiPilihBerkasApk}
                style={({ pressed }) => [
                  styles.tombolPemilih,
                  { backgroundColor: tema.backgroundElement },
                  pressed ? styles.tombolPemilihDitekan : undefined,
                ]}
              >
                <ThemedText type="smallBold">
                  {berkasApkTerpilih.length > 0
                    ? 'Ganti Berkas APK'
                    : 'Pilih Berkas APK'}
                </ThemedText>
              </Pressable>
              {berkasApkTerpilih.length > 0 && (
                <ThemedText type="small" themeColor="textSecondary">
                  {namaBerkasApk}
                </ThemedText>
              )}
            </>
          ) : (
            <InputTeks
              ref={refUrlApk}
              label="Tautan APK (GitHub Releases)"
              value={urlApkTeks}
              onChangeText={tanganiGantiUrl}
              onBlur={() => {
                if (urlApkBaru.length === 0) {
                  setUkuranAngka(0);
                  setUkuranTidakDiketahui(false);
                  return;
                }
                if (urlApkBaru === (apkDiubah?.urlApk ?? '') && ukuranValid) {
                  return;
                }
                void ambilUkuranDariTautan(urlApkBaru);
              }}
              placeholder="https://github.com/…/releases/…/app.apk"
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="done"
              onSubmitEditing={() => {
                if (bisaSimpan) {
                  void tanganiSimpan();
                } else if (urlApkBaru.length > 0) {
                  void ambilUkuranDariTautan(urlApkBaru);
                } else {
                  Keyboard.dismiss();
                }
              }}
            />
          )}
          <ThemedText type="smallBold">Koleksi Foto</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {jumlahFotoTampil} dari {MAKS_FOTO_KOLEKSI}
          </ThemedText>
          <Pressable
            disabled={kuotaFotoPenuh}
            onPress={tanganiTambahFoto}
            style={({ pressed }) => [
              styles.tombolPemilih,
              { backgroundColor: tema.backgroundElement },
              pressed ? styles.tombolPemilihDitekan : undefined,
              kuotaFotoPenuh ? styles.tombolPemilihNonaktif : undefined,
            ]}
          >
            <ThemedText type="smallBold">Tambah Foto</ThemedText>
          </Pressable>
          <View style={styles.wadahThumbnail}>
            {daftarFotoLama.map((koleksi) => {
              const idKoleksi = koleksi.id;
              return (
                <View key={idKoleksi} style={styles.itemFoto}>
                  <Image
                    source={koleksi.gambar}
                    style={styles.thumbnail}
                    contentFit="cover"
                  />
                  <Pressable
                    onPress={() => tanganiHapusFotoLama(idKoleksi)}
                    style={styles.tombolHapusFoto}
                  >
                    <Ionicons name="close" size={20} color={tema.text} />
                    <ThemedText type="smallBold">Hapus</ThemedText>
                  </Pressable>
                </View>
              );
            })}
            {daftarFoto.map((gambar, indeks) => {
              const nomorFoto = indeks + 1;
              return (
                <View key={`${gambar}-${nomorFoto}`} style={styles.itemFoto}>
                  <Image
                    source={gambar}
                    style={styles.thumbnail}
                    contentFit="cover"
                  />
                  <Pressable
                    onPress={() => tanganiHapusFoto(indeks)}
                    style={styles.tombolHapusFoto}
                  >
                    <Ionicons name="close" size={20} color={tema.text} />
                    <ThemedText type="smallBold">Hapus</ThemedText>
                  </Pressable>
                </View>
              );
            })}
          </View>
          <Pressable
            disabled={!bisaSimpan}
            onPress={tanganiSimpan}
            style={[
              styles.tombolSimpan,
              { backgroundColor: tema.backgroundElement },
              bisaSimpan ? undefined : styles.tombolSimpanNonaktif,
            ]}
          >
            <ThemedText type="smallBold">Simpan</ThemedText>
          </Pressable>
        </ScrollView>
      ) : (
        <Column style={styles.wadah}>
          <ThemedText>{teksIzinDitolak}</ThemedText>
        </Column>
      )}
    </SafeArea>
  );
}

const styles = StyleSheet.create({
  wadah: {
    gap: Spacing.three,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.three,
  },
  guliran: {
    flex: 1,
  },
  tombolPemilih: {
    alignItems: 'center',
    borderRadius: Spacing.four,
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: Spacing.three,
  },
  tombolPemilihDitekan: {
    opacity: 0.7,
  },
  tombolPemilihNonaktif: {
    opacity: 0.5,
  },
  thumbnail: {
    borderRadius: Spacing.two,
    height: 80,
    width: 80,
  },
  wadahThumbnail: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  itemFoto: {
    gap: Spacing.one,
  },
  tombolHapusFoto: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: Spacing.half,
    minHeight: 44,
    paddingHorizontal: Spacing.two,
  },
  baraSumber: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  chipSumber: {
    alignItems: 'center',
    borderRadius: Spacing.two,
    flex: 1,
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: Spacing.three,
  },
  chipSumberDitekan: {
    opacity: 0.7,
  },
  tombolSimpan: {
    alignItems: 'center',
    borderRadius: Spacing.four,
    justifyContent: 'center',
    minHeight: 44,
  },
  tombolSimpanNonaktif: {
    opacity: 0.5,
  },
});
