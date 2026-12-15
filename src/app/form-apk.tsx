import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import {
  AppBar,
  Column,
  InputTeks,
  SafeArea,
  ThemedText,
  useToastStore,
} from '../../shared_react_native/src/componen';
import {
  ambilPesanKesalahan,
  log,
} from '../../shared_react_native/src/log/logger';
import { Spacing } from '../../shared_react_native/src/tema/theme';
import { useTheme } from '../../shared_react_native/src/tema/use-theme';

import { TipeUkuran } from '@/dummy/apk-dummy';
import { useApkStore } from '@/store/apk-store';
import { useKoleksiStore } from '@/store/koleksi-store';
import { usePenggunaStore } from '@/store/pengguna-store';
import { useSesiStore } from '@/store/sesi-store';

const daftarSatuan = [TipeUkuran.KB, TipeUkuran.MB, TipeUkuran.GB];
const MAKS_FOTO_KOLEKSI = 10;

export default function FormApk() {
  const tema = useTheme();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const daftarPengguna = usePenggunaStore((state) => state.daftarPengguna);
  const daftarApk = useApkStore((state) => state.daftarApk);
  const tambahApk = useApkStore((state) => state.tambahApk);
  const daftarKoleksi = useKoleksiStore((state) => state.daftarKoleksi);
  const tambahKoleksi = useKoleksiStore((state) => state.tambahKoleksi);
  const tampilkanToast = useToastStore((state) => state.tampilkanToast);
  const tampilkanSukses = useToastStore((state) => state.tampilkanSukses);
  const idPenggunaMasuk = useSesiStore((state) => state.idPenggunaMasuk);
  const sudahMasuk = idPenggunaMasuk !== undefined;

  const pengguna =
    id === undefined
      ? undefined
      : daftarPengguna.find((item) => item.id === id);
  const punyaPengguna = pengguna !== undefined;
  const bolehTambahApk = pengguna?.bolehTambahApk === true;
  log.info({ id, punyaPengguna, bolehTambahApk });

  const [applicationId, setApplicationId] = useState('');
  const [nama, setNama] = useState('');
  const [subnama, setSubnama] = useState('');
  const [logoTerpilih, setLogoTerpilih] = useState('');
  const [ukuranTeks, setUkuranTeks] = useState('');
  const [tipeUkuran, setTipeUkuran] = useState<TipeUkuran>(TipeUkuran.MB);
  const [galat, setGalat] = useState('');
  const [daftarFoto, setDaftarFoto] = useState<string[]>([]);

  const applicationIdBaru = applicationId.trim();
  const namaBaru = nama.trim();
  const subnamaBaru = subnama.trim();
  const logoDipilih = logoTerpilih.length > 0;
  const ukuranAngka = Number(ukuranTeks.trim());
  const ukuranValid = Number.isFinite(ukuranAngka) && ukuranAngka > 0;
  const bisaSimpan =
    bolehTambahApk &&
    applicationIdBaru.length > 0 &&
    namaBaru.length > 0 &&
    subnamaBaru.length > 0 &&
    logoDipilih &&
    ukuranValid;
  const labelSimpan = 'Simpan APK baru';
  const teksSimpan = 'Simpan';
  const labelSatuan = 'Satuan ukuran';
  const labelPilihLogo = 'Pilih Logo';
  const labelGantiLogo = 'Ganti Logo';
  const labelKoleksiFoto = 'Koleksi Foto';
  const labelTambahFoto = 'Tambah Foto';
  const labelTombolLogo = logoDipilih ? labelGantiLogo : labelPilihLogo;
  const kuotaFotoPenuh = daftarFoto.length >= MAKS_FOTO_KOLEKSI;
  const jumlahFotoTeks = `${daftarFoto.length} dari ${MAKS_FOTO_KOLEKSI}`;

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
      log.info({ izinGaleri, kuotaPilih });
      const hasil = await ImagePicker.launchImageLibraryAsync({
        allowsEditing: false,
        allowsMultipleSelection: kuotaPilih > 1,
        mediaTypes: ['images'],
        selectionLimit: kuotaPilih,
      });
      const dibatalkan = hasil.canceled;
      const jumlahBaru = hasil.assets?.length ?? 0;
      log.info({ dibatalkan, jumlahBaru });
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

  const tanganiPilihLogo = async () => {
    const daftarUri = await pilihUriGambar(1);
    const punyaLogoTerpilih = daftarUri.length > 0;
    log.info({ punyaLogoTerpilih });
    if (punyaLogoTerpilih) {
      const uriLogoBaru = daftarUri[0];
      setLogoTerpilih(uriLogoBaru);
      setGalat('');
    }
  };

  const tanganiTambahFoto = async () => {
    const sisaKuota = MAKS_FOTO_KOLEKSI - daftarFoto.length;
    const daftarUriBaru = await pilihUriGambar(sisaKuota);
    if (daftarUriBaru.length === 0) {
      return;
    }
    const daftarFotoBaru = [...daftarFoto, ...daftarUriBaru].slice(
      0,
      MAKS_FOTO_KOLEKSI
    );
    const jumlahFoto = daftarFotoBaru.length;
    log.info({ jumlahFoto });
    setDaftarFoto(daftarFotoBaru);
    setGalat('');
  };

  const tanganiHapusFoto = (indeksFoto: number) => {
    const daftarFotoBaru = [...daftarFoto];
    daftarFotoBaru.splice(indeksFoto, 1);
    const jumlahFotoSesudahHapus = daftarFotoBaru.length;
    log.info({ indeksFoto, jumlahFotoSesudahHapus });
    setDaftarFoto(daftarFotoBaru);
  };

  const tanganiSimpan = async () => {
    if (!sudahMasuk) {
      const alasanButuhLogin = 'belum masuk';
      log.info({ idPenggunaMasuk, alasanButuhLogin });
      router.push('/login');
      return;
    }
    const idSudahDipakai = daftarApk.some(
      (item) => item.applicationId === applicationIdBaru
    );
    log.info({ id, applicationIdBaru, idSudahDipakai });
    if (id === undefined || !bolehTambahApk || !bisaSimpan) {
      return;
    }
    if (idSudahDipakai) {
      setGalat('Application ID sudah dipakai.');
      return;
    }
    const idTerbesar = daftarApk.reduce((maks, item) => {
      const nomorId = Number(item.id);
      return Number.isFinite(nomorId) && nomorId > maks ? nomorId : maks;
    }, 0);
    const idApkBaru = String(idTerbesar + 1);
    try {
      await tambahApk(
        {
          id: idApkBaru,
          applicationId: applicationIdBaru,
          nama: namaBaru,
          subnama: subnamaBaru,
          logo: logoTerpilih,
          ukuran: ukuranAngka,
          tipeUkuran,
        },
        id
      );
    } catch (e) {
      const pesanKesalahan = ambilPesanKesalahan(e);
      log.error({ idApkBaru, pesanKesalahan });
      setGalat('Gagal menyimpan APK. Silakan coba lagi.');
      return;
    }
    const idKoleksiTerbesar = daftarKoleksi.reduce((maksimum, item) => {
      const nomorId = Number(item.id);
      return Number.isFinite(nomorId) && nomorId > maksimum
        ? nomorId
        : maksimum;
    }, 0);
    daftarFoto.forEach((gambar, indeks) => {
      tambahKoleksi({
        gambar,
        id: String(idKoleksiTerbesar + indeks + 1),
        idApk: idApkBaru,
        nomor: indeks + 1,
      });
    });
    const jumlahFotoKoleksi = daftarFoto.length;
    log.info({ idApkBaru, jumlahFotoKoleksi });
    tampilkanSukses('APK berhasil ditambahkan');
    router.back();
  };

  return (
    <SafeArea edgesTop={false}>
      <AppBar onKembali={() => router.back()} judul="Form APK" />
      {pengguna === undefined ? (
        <Column style={styles.wadah}>
          <ThemedText>Pengguna tidak ditemukan</ThemedText>
        </Column>
      ) : bolehTambahApk ? (
        <ScrollView contentContainerStyle={styles.wadah} style={styles.guliran}>
          <InputTeks
            label="Application ID"
            value={applicationId}
            onChangeText={setApplicationId}
            placeholder="com.toko.namaaplikasi"
            autoCapitalize="none"
            autoCorrect={false}
          />
          <InputTeks
            label="Nama"
            value={nama}
            onChangeText={setNama}
            placeholder="Nama aplikasi"
          />
          <InputTeks
            label="Subnama"
            value={subnama}
            onChangeText={setSubnama}
            placeholder="Kategori aplikasi"
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={labelTombolLogo}
            onPress={() => {
              void tanganiPilihLogo();
            }}
            style={({ pressed }) => [
              styles.tombolPemilih,
              { backgroundColor: tema.backgroundElement },
              pressed ? styles.tombolPemilihDitekan : undefined,
            ]}
          >
            <ThemedText type="smallBold">{labelTombolLogo}</ThemedText>
          </Pressable>
          {logoDipilih ? (
            <Image
              source={logoTerpilih}
              style={styles.thumbnail}
              contentFit="cover"
            />
          ) : null}
          <InputTeks
            label="Ukuran"
            value={ukuranTeks}
            onChangeText={setUkuranTeks}
            placeholder="12"
            keyboardType="decimal-pad"
          />
          <ThemedText type="smallBold">{labelSatuan}</ThemedText>
          <View style={styles.barSatuan}>
            {daftarSatuan.map((satuan) => {
              const terpilih = tipeUkuran === satuan;
              return (
                <Pressable
                  key={satuan}
                  accessibilityRole="button"
                  accessibilityLabel={satuan}
                  accessibilityState={{ selected: terpilih }}
                  onPress={() => setTipeUkuran(satuan)}
                  style={({ pressed }) => [
                    styles.chipSatuan,
                    terpilih
                      ? { backgroundColor: tema.backgroundElement }
                      : { borderColor: tema.textSecondary, borderWidth: 1 },
                    pressed ? styles.chipSatuanDitekan : undefined,
                  ]}
                >
                  <ThemedText type="smallBold">{satuan}</ThemedText>
                </Pressable>
              );
            })}
          </View>
          <ThemedText type="smallBold">{labelKoleksiFoto}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {jumlahFotoTeks}
          </ThemedText>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={labelTambahFoto}
            accessibilityState={{ disabled: kuotaFotoPenuh }}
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
            <ThemedText type="smallBold">{labelTambahFoto}</ThemedText>
          </Pressable>
          <View style={styles.wadahThumbnail}>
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
                    accessibilityRole="button"
                    accessibilityLabel={`Hapus foto ${nomorFoto}`}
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
          {galat.length > 0 ? <ThemedText>{galat}</ThemedText> : null}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={labelSimpan}
            accessibilityState={{ disabled: !bisaSimpan }}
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
            <ThemedText type="smallBold">{teksSimpan}</ThemedText>
          </Pressable>
        </ScrollView>
      ) : (
        <Column style={styles.wadah}>
          <ThemedText>Tidak memiliki izin menambah APK</ThemedText>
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
  barSatuan: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  chipSatuan: {
    alignItems: 'center',
    borderRadius: Spacing.two,
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: Spacing.three,
  },
  chipSatuanDitekan: {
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
