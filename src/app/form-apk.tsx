import { Ionicons } from '@expo/vector-icons';
import * as Crypto from 'expo-crypto';
import { File, UploadType } from 'expo-file-system';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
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
  const hapusBanyakKoeleksi = useKoleksiStore(
    (state) => state.hapusBanyakKoeleksi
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
  const apkDiubah =
    idApk === undefined
      ? undefined
      : daftarApk.find((item) => item.id === idApk);
  const koleksiAsliApk =
    idApk === undefined
      ? []
      : [...daftarKoleksi.filter((item) => item.idApk === idApk)].sort(
          (pertama, kedua) => pertama.nomor - kedua.nomor
        );
  const nomorKoleksiTerakhir = koleksiAsliApk.reduce(
    (terbesar, item) => Math.max(terbesar, item.nomor),
    0
  );
  const idPenggunaAcuan = modeUbahApk ? idPenggunaMasuk : id;
  const pengguna =
    idPenggunaAcuan === undefined
      ? undefined
      : daftarPengguna.find((item) => item.id === idPenggunaAcuan);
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
  const namaBerkasApk =
    berkasApkTerpilih.length > 0
      ? (berkasApkTerpilih.split('/').pop() ?? berkasApkTerpilih)
      : '';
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
  const teksKeadaanTidakTersedia =
    modeUbahApk && apkDiubah === undefined
      ? 'APK tidak ditemukan'
      : !modeUbahApk && pengguna === undefined
        ? 'Pengguna tidak ditemukan'
        : undefined;
  const teksUkuran = sedangMengambilUkuran
    ? 'Mengambil ukuran...'
    : ukuranValid
      ? formatUkuranDariNilai(ukuranAngka, tipeUkuran)
      : 'Ukuran belum tersedia';

  const pilihUriGambar = async (kuotaPilih: number): Promise<string[]> => {
    try {
      const izin = await ImagePicker.requestMediaLibraryPermissionsAsync();
      const izinGaleri = izin.granted;
      if (!izinGaleri) {
        log.error({ izinGaleri, kuotaPilih });
        tampilkanToast(
          'Izin galeri ditolak',
          'error',
          'Beri izin akses foto lalu coba lagi.'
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
      tampilkanToast('Foto tidak dapat dipilih', 'error', 'Coba lagi.');
      return [];
    }
  };

  const terapkanUkuranByte = (byte: number) => {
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

  const tanganiPilihBerkasApk = async () => {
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
          terapkanUkuranByte(ukuranBerkas);
        } else {
          setUkuranAngka(0);
          setUkuranTidakDiketahui(true);
        }
      }
    } catch (e) {
      const pesanKesalahan = ambilPesanKesalahan(e);
      log.error({ pesanKesalahan });
      tampilkanToast('Berkas APK tidak dapat dipilih', 'error', 'Coba lagi.');
    }
  };

  const ambilUkuranDariTautan = async (alamat: string) => {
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
    terapkanUkuranByte(byte);
  };

  const tanganiGantiUrl = (teks: string): void => {
    setUrlApkTeks(teks);
    if (teks.trim() !== urlApkBaru) {
      permintaanUkuranRef.current = null;
      setSedangMengambilUkuran(false);
      setUkuranAngka(0);
      setUkuranTidakDiketahui(true);
    }
  };

  const pindaiModeSumber = (mode: 'file' | 'link') => {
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
    const jalur = sisa.slice(slashIdx + 1);
    return jalur;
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
      throw new Error('Supabase belum dikonfigurasi.');
    }
    const hasilSesi = await klienSupabase.auth.getSession();
    if (hasilSesi.error !== null) {
      const pesanKesalahan = ambilPesanKesalahan(hasilSesi.error);
      log.error({ pesanKesalahan, operasi: 'ambilKonteksUnggahStorage' });
      throw new Error('Sesi pengguna tidak dapat diperiksa.');
    }
    const sesi = hasilSesi.data.session;
    const tokenAkses = sesi?.access_token;
    const idPengguna = sesi?.user.id;
    if (
      tokenAkses === undefined ||
      tokenAkses.length === 0 ||
      idPengguna === undefined
    ) {
      throw new Error('Silakan masuk kembali sebelum mengunggah berkas.');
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

  const ambilUrlApk = async (
    idApkTujuan: string,
    urlApkLama?: string
  ): Promise<string> => {
    const alamatTautan = urlApkBaru;
    const punyaBerkas = berkasApkTerpilih.length > 0;
    const punyaTautan = alamatTautan.length > 0;
    if (modeSumber === 'link') {
      if (!punyaTautan) {
        throw new Error('Tautan APK belum diisi.');
      }
      return alamatTautan;
    }
    if (!punyaBerkas) {
      if (urlApkLama !== undefined) {
        return urlApkLama;
      }
      throw new Error('Berkas APK belum dipilih.');
    }
    if (klienSupabase === null) {
      throw new Error('Supabase belum dikonfigurasi.');
    }
    const berkasFile = new File(berkasApkTerpilih);
    const konteksStorage = await ambilKonteksUnggahStorage(
      'application/vnd.android.package-archive'
    );
    const jalurBerkas = konteksStorage.idPengguna + '/' + idApkTujuan + '.apk';
    const urlUnggah =
      urlSupabase + '/storage/v1/object/apk-berkas/' + jalurBerkas;
    const hasilUnggah = await berkasFile.upload(urlUnggah, {
      httpMethod: 'POST',
      uploadType: UploadType.BINARY_CONTENT,
      mimeType: 'application/vnd.android.package-archive',
      headers: konteksStorage.headers,
    });
    if (hasilUnggah.status >= 400) {
      const pesanKesalahan = hasilUnggah.body || 'Unggahan berkas APK gagal.';
      log.error({ idApkTujuan, pesanKesalahan });
      throw new Error('Unggahan berkas APK gagal.');
    }
    const hasilUrl = klienSupabase.storage
      .from('apk-berkas')
      .getPublicUrl(jalurBerkas);
    const alamatPublik = hasilUrl.data.publicUrl;
    if (!alamatPublik) {
      throw new Error('Gagal mendapatkan URL publik berkas APK.');
    }
    log.debug({ idApkTujuan, jalurBerkas, alamatPublik });
    return alamatPublik;
  };

  const ambilUrlLogo = async (
    idApkTujuan: string,
    logoLama?: string
  ): Promise<string> => {
    log.debug({
      operasi: 'ambilUrlLogoMasuk',
      idApkTujuan,
      logoTerpilihPanjang: logoTerpilih.length,
      logoLamaPanjang: logoLama?.length ?? 0,
    });
    if (logoTerpilih.length === 0) {
      log.debug({
        operasi: 'ambilUrlLogoCabang',
        idApkTujuan,
        cabang: 'tidakAdaLogoTerpilih',
        kembalikanLogoLama: !!logoLama,
      });
      return logoLama ?? '';
    }
    if (
      logoTerpilih.startsWith('http://') ||
      logoTerpilih.startsWith('https://')
    ) {
      log.debug({
        operasi: 'ambilUrlLogoCabang',
        idApkTujuan,
        cabang: 'logoSudahUrl',
        mengembalikanSebagaimanaAdanya: true,
      });
      return logoTerpilih;
    }
    if (klienSupabase === null) {
      throw new Error('Supabase belum dikonfigurasi.');
    }
    const berkasFile = new File(logoTerpilih);
    const ekstensi = logoTerpilih.split('.').pop() ?? 'png';
    const jalurLogo = `${idApkTujuan}-${Crypto.randomUUID()}.${ekstensi}`;
    const urlUnggah = `${urlSupabase}/storage/v1/object/logo-apk/${jalurLogo}`;
    const { data: sesi } = await klienSupabase.auth.getSession();
    const tokenAkses = sesi.session?.access_token ?? '';
    const hasilUnggah = await berkasFile.upload(urlUnggah, {
      httpMethod: 'POST',
      uploadType: UploadType.BINARY_CONTENT,
      mimeType: 'image/png',
      headers: {
        Authorization: `Bearer ${tokenAkses}`,
        'Content-Type': 'image/png',
        'x-upsert': 'true',
      },
    });
    if (hasilUnggah.status >= 400) {
      const pesanKesalahan = hasilUnggah.body || 'Unggahan logo gagal.';
      log.error({ idApkTujuan, pesanKesalahan });
      throw new Error('Unggahan logo gagal.');
    }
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
    const hasilUrl = klienSupabase.storage
      .from('logo-apk')
      .getPublicUrl(jalurLogo);
    const alamatPublik = hasilUrl.data.publicUrl;
    log.debug({
      operasi: 'ambilUrlLogoUploadSelesai',
      idApkTujuan,
      jalurLogo,
      alamatPublikPanjang: alamatPublik.length,
    });
    if (!alamatPublik) {
      throw new Error('Gagal mendapatkan URL publik logo.');
    }
    log.debug({
      operasi: 'ambilUrlLogoKembali',
      idApkTujuan,
      jalurLogo,
      alamatPublik,
    });
    return alamatPublik;
  };

  const ambilUrlKoleksiFoto = async (
    idApkTujuan: string,
    gambar: string,
    idKoleksiTujuan: string
  ): Promise<string> => {
    if (gambar.startsWith('http://') || gambar.startsWith('https://')) {
      return gambar;
    }
    if (klienSupabase === null) {
      throw new Error('Supabase belum dikonfigurasi.');
    }
    const berkasFile = new File(gambar);
    const ekstensi = (gambar.split('.').pop() ?? 'jpg').toLowerCase();
    const tipeMime = ekstensi === 'png' ? 'image/png' : 'image/jpeg';
    const jalurFoto = idApkTujuan + '/' + Crypto.randomUUID() + '.' + ekstensi;
    const urlUnggah =
      urlSupabase + '/storage/v1/object/koleksi-foto/' + jalurFoto;
    const konteksStorage = await ambilKonteksUnggahStorage(tipeMime);
    const hasilUnggah = await berkasFile.upload(urlUnggah, {
      httpMethod: 'POST',
      uploadType: UploadType.BINARY_CONTENT,
      mimeType: tipeMime,
      headers: konteksStorage.headers,
    });
    if (hasilUnggah.status >= 400) {
      const pesanKesalahan = hasilUnggah.body || 'Unggahan foto koleksi gagal.';
      log.error({ idApkTujuan, idKoleksiTujuan, pesanKesalahan });
      throw new Error('Unggahan foto koleksi gagal.');
    }
    const hasilUrl = klienSupabase.storage
      .from('koleksi-foto')
      .getPublicUrl(jalurFoto);
    const alamatPublik = hasilUrl.data.publicUrl;
    if (!alamatPublik) {
      throw new Error('Gagal mendapatkan URL publik foto koleksi.');
    }
    log.debug({ idApkTujuan, idKoleksiTujuan, jalurFoto, alamatPublik });
    return alamatPublik;
  };

  const tanganiPilihLogo = async () => {
    const daftarUri = await pilihUriGambar(1);
    const punyaLogoTerpilih = daftarUri.length > 0;
    if (punyaLogoTerpilih) {
      const uriLogoBaru = daftarUri[0];
      setLogoTerpilih(uriLogoBaru);
    }
  };

  const tanganiTambahFoto = async () => {
    const sisaKuota = MAKS_FOTO_KOLEKSI - jumlahFotoTampil;
    const daftarUriBaru = await pilihUriGambar(sisaKuota);
    if (daftarUriBaru.length === 0) {
      return;
    }
    const daftarFotoBaru = [...daftarFoto, ...daftarUriBaru].slice(
      0,
      MAKS_FOTO_KOLEKSI
    );
    setDaftarFoto(daftarFotoBaru);
  };

  const tanganiHapusFoto = (indeksFoto: number) => {
    const daftarFotoBaru = [...daftarFoto];
    daftarFotoBaru.splice(indeksFoto, 1);
    setDaftarFoto(daftarFotoBaru);
  };

  const [idKoleksiYangDihapus, setIdKoleksiYangDihapus] = useState<string[]>(
    []
  );

  const tanganiHapusFotoLama = (idKoleksi: string): void => {
    const itemDihapus = daftarFotoLama.find((item) => item.id === idKoleksi);
    const daftarFotoLamaBaru = daftarFotoLama.filter(
      (item) => item.id !== idKoleksi
    );
    const daftarIdDihapusBaru = idKoleksiYangDihapus.includes(idKoleksi)
      ? idKoleksiYangDihapus
      : [...idKoleksiYangDihapus, idKoleksi];
    setDaftarFotoLamaOverride(daftarFotoLamaBaru);
    setIdKoleksiYangDihapus(daftarIdDihapusBaru);
    log.debug({
      idKoleksi,
      gambar: itemDihapus?.gambar,
      tindakan: 'foto lama ditandai dihapus, storage dibersihkan saat simpan',
    });
  };

  const simpanKoleksiFoto = async (
    idApkTujuan: string,
    nomorAwal: number
  ): Promise<void> => {
    let jumlahFotoTerupload = 0;
    const koleksiBaru: KoleksiDummy[] = [];
    for (const gambar of daftarFoto) {
      const idKoleksiBaru = Crypto.randomUUID();
      const urlFoto = await ambilUrlKoleksiFoto(
        idApkTujuan,
        gambar,
        idKoleksiBaru
      );
      const nomor = nomorAwal + jumlahFotoTerupload;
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
      jumlahFotoTerupload += 1;
    }
    await tambahBanyakKoleksi(koleksiBaru);
    log.debug({ idApkTujuan, jumlahFotoTerupload });
  };

  const tanganiSimpanUbahApk = async (): Promise<boolean> => {
    if (idApk === undefined) {
      return false;
    }
    let urlLogoResolusi: string;
    log.debug({
      operasi: 'ubahApkForm',
      idApk,
      logoTerpilihPanjang: logoTerpilih.length,
      logoTerpilihAwal: logoTerpilih.slice(0, 60),
    });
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
      tampilkanGagal('Gagal menyimpan APK. Silakan coba lagi.');
      return false;
    }
    let urlApkResolusi: string;
    try {
      urlApkResolusi = await ambilUrlApk(idApk, apkDiubah?.urlApk);
    } catch (e) {
      const pesanKesalahan = ambilPesanKesalahan(e);
      log.error({ idApk, pesanKesalahan });
      tampilkanGagal('Gagal menyimpan APK. Silakan coba lagi.');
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
      tampilkanGagal('Gagal menyimpan APK. Silakan coba lagi.');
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
      await hapusBanyakKoeleksi(koleksiDihapus);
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
      tampilkanGagal('Gagal menyimpan koleksi foto. Silakan coba lagi.');
      return false;
    }
    for (const item of koleksiDihapus) {
      await hapusBerkasDariUrlPublik(item.gambar, 'koleksi-foto');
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
        await hapusBerkasDariUrlPublik(logoLama, 'logo-apk');
      }
    }
    tampilkanSukses('APK berhasil diubah');
    return true;
  };

  const tanganiSimpanTambahApk = async (): Promise<boolean> => {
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
      tampilkanGagal('Gagal menyimpan APK. Silakan coba lagi.');
      return false;
    }
    let urlApkResolusi: string;
    try {
      urlApkResolusi = await ambilUrlApk(idApkBaru);
    } catch (e) {
      const pesanKesalahan = ambilPesanKesalahan(e);
      log.error({ idApkBaru, pesanKesalahan });
      tampilkanGagal('Gagal menyimpan APK. Silakan coba lagi.');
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
        },
        id
      );
    } catch (e) {
      const pesanKesalahan = ambilPesanKesalahan(e);
      log.error({ idApkBaru, pesanKesalahan });
      tampilkanGagal('Gagal menyimpan APK. Silakan coba lagi.');
      return false;
    }
    try {
      await simpanKoleksiFoto(idApkBaru, 1);
    } catch (e) {
      const pesanKesalahan = ambilPesanKesalahan(e);
      log.error({ idApkBaru, pesanKesalahan });
      tampilkanGagal('Gagal menyimpan koleksi foto. Silakan coba lagi.');
      return false;
    }
    tampilkanSukses('APK berhasil ditambahkan');
    return true;
  };

  const tanganiSimpan = async () => {
    if (!sudahMasuk) {
      router.push('/login');
      return;
    }
    const idSudahDipakai = daftarApk.some(
      (item) => item.applicationId === applicationIdBaru && item.id !== idApk
    );
    const tanpaIdPenggunaTambah = !modeUbahApk && id === undefined;
    const tanpaIdApkUbah = modeUbahApk && idApk === undefined;
    const validasiGagal =
      tanpaIdPenggunaTambah || tanpaIdApkUbah || !bolehTambahApk || !bisaSimpan;
    if (validasiGagal) {
      return;
    }
    if (idSudahDipakai) {
      tampilkanGagal('Application ID sudah dipakai.');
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
  };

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
            onPress={() => {
              void tanganiPilihLogo();
            }}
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
              source={{ uri: logoTerpilih || apkDiubah?.logo || '' }}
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
              onPress={() => {
                pindaiModeSumber('file');
              }}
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
              onPress={() => {
                pindaiModeSumber('link');
              }}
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
                onPress={() => {
                  void tanganiPilihBerkasApk();
                }}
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
            onPress={() => {
              void tanganiTambahFoto();
            }}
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
                    onPress={() => {
                      void tanganiHapusFotoLama(idKoleksi);
                    }}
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
            onPress={() => {
              void tanganiSimpan();
            }}
            style={({ pressed }) => [
              styles.tombolSimpan,
              { backgroundColor: tema.backgroundElement },
              pressed ? styles.tombolSimpanDitekan : undefined,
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
  tombolSimpanDitekan: {
    opacity: 0.7,
  },
  tombolSimpanNonaktif: {
    opacity: 0.5,
  },
});
