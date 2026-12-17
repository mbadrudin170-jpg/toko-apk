import { Ionicons } from '@expo/vector-icons';
import { LegendList } from '@legendapp/list/react-native';
import { File, Paths, type DownloadTask } from 'expo-file-system';
import {
  EncodingType,
  getContentUriAsync,
  readAsStringAsync,
} from 'expo-file-system/legacy';
import { Image } from 'expo-image';
import * as IntentLauncher from 'expo-intent-launcher';
import { router, useLocalSearchParams } from 'expo-router';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';

import {
  AppBar,
  Column,
  Row,
  SafeArea,
  SizedBox,
  ThemedText,
} from '../../shared_react_native/src/componen';
import {
  jepitAngka,
  pemformatJumlahRingkas,
} from '../../shared_react_native/src/format';
import {
  ambilPesanKesalahan,
  log,
} from '../../shared_react_native/src/log/logger';
import { Spacing } from '../../shared_react_native/src/tema/theme';
import { useTheme } from '../../shared_react_native/src/tema/use-theme';

import { LabelBintang } from '@/components/label-bintang';
import type { ApkDummy } from '@/dummy/apk-dummy';
import type { KoleksiDummy } from '@/dummy/koleksi-dummy';
import { useApkStore } from '@/store/apk-store';
import { useKoleksiStore } from '@/store/koleksi-store';
import { useUlasanStore } from '@/store/ulasan-store';

// ApkDummy belum memiliki field jumlah unduhan, jadi nilainya terpusat di sini.
const jumlahUnduhanDetail = 100;
const jumlahUnduhanTeks = pemformatJumlahRingkas.format(jumlahUnduhanDetail);
const rasioGambarAwal = 9 / 16;
const persenMaksimum = 100;
const tipeMimeApk = 'application/vnd.android.package-archive';
const aksiLihatAndroid = 'android.intent.action.VIEW';
// FLAG_GRANT_READ_URI_PERMISSION (1) agar pemasang APK dapat membaca berkas lewat content URI.
// FLAG_ACTIVITY_NEW_TASK (0x10000000) diperlukan saat memulai layar pemasangan dari konteks React Native.
const flagBacaUri = 1;
const flagTugasBaru = 0x10000000;
// RESULT_OK (-1) berarti pemasangan berhasil diselesaikan pengguna.
const kodeHasilBerhasil = -1;
const sudutAwalProgres = -90;
const diameterLingkaranProgres = 64;
const lebarGarisProgres = 4;
const paddingLingkaranProgres = 8;
const diameterKanvasProgres =
  diameterLingkaranProgres + paddingLingkaranProgres * 2;
const jariTombolProgres = 8;
const lebarGarisTombolProgres = 2;

interface BagianDetailApkProps {
  apk: ApkDummy;
  rataRataBintangTeks: string;
  jumlahUlasanTeks: string;
  unduh: () => Promise<void>;
}

const BagianDetailApk = memo(function BagianDetailApk({
  apk,
  rataRataBintangTeks,
  jumlahUlasanTeks,
  unduh,
}: BagianDetailApkProps) {
  const tema = useTheme();
  const { logo, nama, subnama, tipeUkuran, ukuran, urlApk } = apk;
  const ukuranTeks = `${ukuran} ${tipeUkuran}`;
  const punyaUrlApk = urlApk.length > 0;
  log.info({
    nama,
    rataRataBintangTeks,
    jumlahUlasanTeks,
    ukuranTeks,
    jumlahUnduhanTeks,
    punyaUrlApk,
  });

  return (
    <Column>
      <Row>
        <Image contentFit="cover" source={{ uri: logo }} style={styles.logo} />
        <Column>
          <ThemedText>{nama}</ThemedText>
          <ThemedText>{subnama}</ThemedText>
        </Column>
      </Row>
      <Row style={styles.barStatistik}>
        <Column style={styles.kolomStatistik}>
          <LabelBintang rataRataBintangTeks={rataRataBintangTeks} />
          <ThemedText type="small" themeColor="textSecondary">
            {jumlahUlasanTeks} ulasan
          </ThemedText>
        </Column>
        <Column style={styles.kolomStatistik}>
          <Ionicons name="cube-sharp" size={20} color={tema.textSecondary} />
          <ThemedText type="small" themeColor="textSecondary">
            {ukuranTeks}
          </ThemedText>
        </Column>
        <Column style={styles.kolomStatistik}>
          <Ionicons
            name="download-sharp"
            size={20}
            color={tema.textSecondary}
          />
          <ThemedText type="small" themeColor="textSecondary">
            {jumlahUnduhanTeks}
          </ThemedText>
        </Column>
      </Row>
      <TouchableOpacity
        onPress={unduh}
        style={[
          styles.tombolInstall,
          { backgroundColor: tema.backgroundSelected },
        ]}
      >
        <Ionicons name="download-outline" size={20} color={tema.text} />
        <ThemedText>Install</ThemedText>
      </TouchableOpacity>
      {punyaUrlApk ? null : (
        <ThemedText
          type="small"
          themeColor="textSecondary"
          style={styles.teksKeterangan}
        >
          Berkas APK belum tersedia untuk aplikasi ini.
        </ThemedText>
      )}
    </Column>
  );
});

interface BagianMengunduhProps {
  apk: ApkDummy;
  batal: () => void;
  persenUnduhan: number;
}

const BagianMengunduh = memo(function BagianMengunduh({
  apk,
  batal,
  persenUnduhan,
}: BagianMengunduhProps) {
  const tema = useTheme();
  const { logo, nama, tipeUkuran, ukuran } = apk;
  log.info({ nama });

  const persenTerjepit = jepitAngka(persenUnduhan, 0, persenMaksimum);
  const ukuranUnduhanTeks = `${ukuran} ${tipeUkuran}`;
  const jariJari = (diameterLingkaranProgres - lebarGarisProgres) / 2;
  const titikPusat = diameterKanvasProgres / 2;
  const keliling = 2 * Math.PI * jariJari;
  const nilaiProgres = persenTerjepit / persenMaksimum;
  const offsetProgres = keliling * (1 - nilaiProgres);
  const sudutProgres =
    ((sudutAwalProgres + nilaiProgres * 360) * Math.PI) / 180;
  const posisiTombolX = titikPusat + jariJari * Math.cos(sudutProgres);
  const posisiTombolY = titikPusat + jariJari * Math.sin(sudutProgres);
  return (
    <Row style={styles.barMengunduh}>
      <View
        accessibilityValue={{
          max: 100,
          min: 0,
          now: persenTerjepit,
        }}
        style={styles.wadahLogoProgres}
      >
        <Svg
          height={diameterKanvasProgres}
          style={styles.lingkaranProgres}
          width={diameterKanvasProgres}
        >
          <Circle
            cx={titikPusat}
            cy={titikPusat}
            fill="none"
            r={jariJari}
            stroke={tema.backgroundElement}
            strokeWidth={lebarGarisProgres}
          />
          <Circle
            cx={titikPusat}
            cy={titikPusat}
            fill="none"
            r={jariJari}
            stroke={tema.text}
            strokeDasharray={[keliling, keliling]}
            strokeDashoffset={offsetProgres}
            strokeWidth={lebarGarisProgres}
            transform={`rotate(${sudutAwalProgres} ${titikPusat} ${titikPusat})`}
          />
          <Circle
            cx={posisiTombolX}
            cy={posisiTombolY}
            fill={tema.text}
            r={jariTombolProgres}
            stroke={tema.background}
            strokeWidth={lebarGarisTombolProgres}
          />
        </Svg>
        <Image
          contentFit="cover"
          source={{ uri: logo }}
          style={styles.logoProgres}
        />
      </View>
      <Column style={styles.kolomMengunduh}>
        <ThemedText>{nama}</ThemedText>
        <ThemedText type="small">
          {persenTerjepit}% dari {ukuranUnduhanTeks}
        </ThemedText>
      </Column>
      <TouchableOpacity
        onPress={batal}
        style={[
          styles.tombolBatal,
          { backgroundColor: tema.backgroundElement },
        ]}
      >
        <ThemedText themeColor="textSecondary">Batal</ThemedText>
      </TouchableOpacity>
    </Row>
  );
});

interface BarisKoleksiProps {
  koleksi: KoleksiDummy;
  tinggiGambar: number;
  padaPilih: (koleksi: KoleksiDummy) => void;
}

const BarisKoleksi = memo(function BarisKoleksi({
  koleksi,
  tinggiGambar,
  padaPilih,
}: BarisKoleksiProps) {
  const [rasioDimuat, setRasioDimuat] = useState<{
    alamat: string;
    rasio: number;
  } | null>(null);
  const [dataUri, setDataUri] = useState<string | null>(null);
  const { gambar, nomor } = koleksi;
  const tema = useTheme();
  const [gagalMuatGambar, setGagalMuatGambar] = useState<boolean>(false);
  log.info({ nomor, tinggiGambar, gambar });

  const tanganiMuatGambar = (lebar: number, tinggi: number) => {
    if (lebar > 0 && tinggi > 0) {
      setRasioDimuat({ alamat: gambar, rasio: lebar / tinggi });
      log.debug({ nomor, gambar, lebar, tinggi, rasio: lebar / tinggi });
    }
  };

  const tanganiGagalMuatGambar = () => {
    setGagalMuatGambar(true);
    log.warn({ nomor, gambar, keterangan: 'gagal memuat gambar koleksi' });
  };

  useEffect(() => {
    const konversiKeDataUri = async () => {
      if (gambar.startsWith('file://')) {
        try {
          const base64 = await readAsStringAsync(gambar, {
            encoding: EncodingType.Base64,
          });
          const tipeMime = gambar.endsWith('.png') ? 'image/png' : 'image/jpeg';
          setDataUri(`data:${tipeMime};base64,${base64}`);
        } catch (e) {
          const pesan = ambilPesanKesalahan(e);
          log.error({ nomor, gambar, pesanKesalahan: pesan });
          setDataUri(null);
        }
      } else {
        setDataUri(null);
      }
    };
    konversiKeDataUri().catch(() => {
      // Tangkap error yang tidak tertangani di dalam konversiKeDataUri
    });
  }, [gambar, nomor]);

  const rasioGambar =
    rasioDimuat?.alamat === gambar ? rasioDimuat.rasio : rasioGambarAwal;

  const uriUntukDitampilkan = dataUri ?? gambar;

  return (
    <Pressable onPress={() => padaPilih(koleksi)}>
      {gagalMuatGambar ? (
        <View
          style={[
            styles.gambar,
            {
              height: tinggiGambar,
              aspectRatio: rasioGambar,
              backgroundColor: tema.backgroundElement,
            },
          ]}
        >
          <Ionicons name="image-outline" size={24} color={tema.textSecondary} />
        </View>
      ) : (
        <Image
          source={{ uri: uriUntukDitampilkan }}
          style={[
            styles.gambar,
            { height: tinggiGambar, aspectRatio: rasioGambar },
          ]}
          contentFit="cover"
          onLoad={(event) => {
            const lebar = event.source.width;
            const tinggi = event.source.height;
            tanganiMuatGambar(lebar, tinggi);
          }}
          onError={tanganiGagalMuatGambar}
        />
      )}
    </Pressable>
  );
});

export default function DetailApk() {
  const { height: tinggiLayar } = useWindowDimensions();
  const insetModal = useSafeAreaInsets();
  const tema = useTheme();
  const paramIdMentah = useLocalSearchParams<{
    id?: string | string[];
  }>().id;
  const id = Array.isArray(paramIdMentah) ? paramIdMentah[0] : paramIdMentah;
  log.info({ id });

  const [mengunduh, setMengunduh] = useState(false);
  const [persenUnduhan, setPersenUnduhan] = useState(0);
  const [modalTampil, setModalTampil] = useState(false);
  const [koleksiDipilih, setKoleksiDipilih] = useState<KoleksiDummy>();
  const [dataUriModal, setDataUriModal] = useState<string | null>(null);
  const [gagalMuatModal, setGagalMuatModal] = useState<boolean>(false);

  const daftarApk = useApkStore((state) => state.daftarApk);
  const semuaKoleksi = useKoleksiStore((state) => state.daftarKoleksiStore);
  const daftarUlasan = useUlasanStore((state) => state.daftarUlasan);

  const apk =
    id === undefined ? undefined : daftarApk.find((item) => item.id === id);
  log.info({ id, apk });

  const statistikUlasan = useMemo(() => {
    const daftarHasil =
      id === undefined ? [] : daftarUlasan.filter((item) => item.idApk === id);
    const jumlahHasil = daftarHasil.length;
    const totalBintang = daftarHasil.reduce(
      (total, item) => total + item.bintang,
      0
    );
    const rataRataMentah = jumlahHasil === 0 ? 0 : totalBintang / jumlahHasil;
    const rataRataBintang = Number.isFinite(rataRataMentah)
      ? rataRataMentah
      : 0;
    return { jumlahHasil, rataRataBintang };
  }, [daftarUlasan, id]);
  const rataRataBintangTeks = statistikUlasan.rataRataBintang
    .toFixed(1)
    .replace('.', ',');
  const jumlahUlasanTeks = pemformatJumlahRingkas.format(
    statistikUlasan.jumlahHasil
  );

  const daftarKoleksi = useMemo(() => {
    if (!id) {
      log.info({ id });
      log.debug({ id });
      return [];
    }
    const hasil = semuaKoleksi.filter((item) => item.idApk === id);
    const jumlahHasil = hasil.length;
    log.info({ id, jumlahHasil });
    log.debug({ id, jumlahHasil });
    return hasil;
  }, [id, semuaKoleksi]);

  const tinggiGambarKoleksi = tinggiLayar / 3;
  const perkiraanLebarItem = tinggiGambarKoleksi * rasioGambarAwal;

  const kembali = useCallback(() => {
    const bisaKembali = router.canGoBack();
    log.info({ bisaKembali });
    if (bisaKembali) {
      router.back();
    } else {
      router.replace('/');
    }
  }, []);

  const berkasUnduhanRef = useRef<DownloadTask | null>(null);
  const unduh = useCallback(async () => {
    const alamatBerkas = apk?.urlApk ?? '';
    const punyaAlamatBerkas = alamatBerkas.length > 0;
    log.info({ mengunduh, persenUnduhan, punyaAlamatBerkas });
    if (!punyaAlamatBerkas || apk === undefined) {
      return;
    }
    const idApk = apk.id;
    const namaUnduhan = `${idApk}.apk`;
    setPersenUnduhan(0);
    setMengunduh(true);
    let berhasilUnduh = false;
    try {
      const berkasTujuan = new File(Paths.document, namaUnduhan);
      const berkasSudahAda = berkasTujuan.exists;
      const sudahAdaBerkas = berkasSudahAda === true;
      log.info({ idApk, sudahAdaBerkas });
      if (sudahAdaBerkas) {
        berkasTujuan.delete();
      }
      const tugasUnduh = File.createDownloadTask(alamatBerkas, berkasTujuan, {
        onProgress: (kemajuan) => {
          const totalBaik = kemajuan.bytesWritten;
          const totalHarapan = kemajuan.totalBytes;
          const persenHitung =
            totalHarapan > 0
              ? Math.round((totalBaik / totalHarapan) * persenMaksimum)
              : 0;
          const persenBaru = jepitAngka(persenHitung, 0, persenMaksimum);
          log.info({ idApk, totalBaik, totalHarapan, persenBaru });
          setPersenUnduhan(persenBaru);
        },
      });
      berkasUnduhanRef.current = tugasUnduh;
      const berkasHasil = await tugasUnduh.downloadAsync();
      berhasilUnduh = berkasHasil !== null;
      log.info({ idApk, berhasilUnduh });
      if (!berhasilUnduh) {
        log.error({ idApk, alasan: 'unduhan tidak menghasilkan berkas' });
        return;
      }
      setPersenUnduhan(persenMaksimum);
      const alamatBerkasLokal: string = berkasTujuan.uri;
      log.info({
        idApk,
        alamatBerkasLokal,
        keterangan: 'berkas APK tersimpan di file lokal',
      });
      const alamatUntukPemasang = await getContentUriAsync(alamatBerkasLokal);
      log.info({
        idApk,
        punyaAlamatUntukPemasang: alamatUntukPemasang.length > 0,
      });
      const intentHasil = await IntentLauncher.startActivityAsync(
        aksiLihatAndroid,
        {
          data: alamatUntukPemasang,
          flags: flagBacaUri | flagTugasBaru,
          type: tipeMimeApk,
        }
      );
      const kodeHasil = intentHasil.resultCode;
      log.info({ idApk, kodeHasil });
      if (kodeHasil !== kodeHasilBerhasil) {
        log.error({
          idApk,
          kodeHasil,
          alasan: 'pemasangan APK dibatalkan atau gagal diselesaikan',
        });
      }
    } catch (e) {
      const pesanKesalahan = ambilPesanKesalahan(e);
      log.error({ idApk, pesanKesalahan });
    } finally {
      berkasUnduhanRef.current = null;
      setMengunduh(false);
    }
  }, [apk, mengunduh, persenUnduhan]);

  const batal = useCallback(() => {
    const tugasAktif = berkasUnduhanRef.current;
    const adaTugasAktif = tugasAktif !== null;
    log.info({ mengunduh, persenUnduhan, adaTugasAktif });
    tugasAktif?.pause();
    setPersenUnduhan(0);
    setMengunduh(false);
  }, [mengunduh, persenUnduhan]);

  const pilihKoleksi = useCallback((koleksi: KoleksiDummy) => {
    const idKoleksi = koleksi.id;
    log.info({ idKoleksi });
    setGagalMuatModal(false);
    setDataUriModal(null);
    setKoleksiDipilih(koleksi);
    setModalTampil(true);
  }, []);

  const tutupModal = useCallback(() => {
    log.info({ modalTampil });
    setModalTampil(false);
  }, [modalTampil]);

  useEffect(() => {
    if (!koleksiDipilih) return;
    const konversiKeDataUri = async () => {
      if (koleksiDipilih.gambar.startsWith('file://')) {
        try {
          const base64 = await readAsStringAsync(koleksiDipilih.gambar, {
            encoding: EncodingType.Base64,
          });
          const tipeMime = koleksiDipilih.gambar.endsWith('.png')
            ? 'image/png'
            : 'image/jpeg';
          setDataUriModal(`data:${tipeMime};base64,${base64}`);
        } catch (e) {
          const pesan = ambilPesanKesalahan(e);
          log.error({
            nomor: koleksiDipilih.nomor,
            gambar: koleksiDipilih.gambar,
            pesanKesalahan: pesan,
          });
          setDataUriModal(null);
        }
      } else {
        setDataUriModal(null);
      }
    };
    konversiKeDataUri().catch(() => {
      // Tangkap error yang tidak tertangani di dalam konversiKeDataUri
    });
  }, [koleksiDipilih]);

  useEffect(() => {
    if (mengunduh && persenUnduhan === persenMaksimum) {
      log.info({ persenUnduhan });
    }
  }, [mengunduh, persenUnduhan]);

  if (!apk) {
    return (
      <SafeArea edgesTop={false}>
        <AppBar
          onKembali={kembali}
          judul={<ThemedText type="subtitle">Detail APK</ThemedText>}
        />
        <Column style={styles.wadahTidakDitemukan}>
          <ThemedText>APK tidak ditemukan</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Periksa kembali tautan atau pilih APK dari daftar.
          </ThemedText>
        </Column>
      </SafeArea>
    );
  }

  return (
    <SafeArea edgesTop={false}>
      <AppBar
        onKembali={kembali}
        judul={<ThemedText type="subtitle">{apk.nama}</ThemedText>}
      />
      <Column style={styles.kontenUtama}>
        {mengunduh ? (
          <BagianMengunduh
            apk={apk}
            batal={batal}
            persenUnduhan={persenUnduhan}
          />
        ) : (
          <BagianDetailApk
            apk={apk}
            rataRataBintangTeks={rataRataBintangTeks}
            jumlahUlasanTeks={jumlahUlasanTeks}
            unduh={unduh}
          />
        )}
        <LegendList
          horizontal
          style={{ height: tinggiGambarKoleksi }}
          data={daftarKoleksi}
          keyExtractor={(item) => item.id}
          recycleItems
          estimatedItemSize={perkiraanLebarItem}
          renderItem={({ item }) => (
            <BarisKoleksi
              koleksi={item}
              tinggiGambar={tinggiGambarKoleksi}
              padaPilih={pilihKoleksi}
            />
          )}
          ItemSeparatorComponent={() => <SizedBox width={Spacing.one} />}
          ListEmptyComponent={
            <Column style={styles.wadahKoleksiKosong}>
              <ThemedText>Belum ada koleksi</ThemedText>
            </Column>
          }
        />
      </Column>

      <Modal
        visible={modalTampil}
        animationType="fade"
        onRequestClose={tutupModal}
      >
        <TouchableOpacity
          onPress={tutupModal}
          style={[
            styles.wadahModal,
            {
              paddingBottom: insetModal.bottom,
              paddingLeft: insetModal.left,
              paddingRight: insetModal.right,
              paddingTop: insetModal.top,
            },
          ]}
        >
          {koleksiDipilih ? (
            gagalMuatModal ? (
              <View style={styles.gambarModal}>
                <Ionicons
                  name="image-outline"
                  size={48}
                  color={tema.textSecondary}
                />
              </View>
            ) : (
              <Image
                contentFit="contain"
                source={{ uri: dataUriModal ?? koleksiDipilih.gambar }}
                style={styles.gambarModal}
                onError={() => {
                  setGagalMuatModal(true);
                  log.warn({
                    nomor: koleksiDipilih.nomor,
                    gambar: koleksiDipilih.gambar,
                    keterangan: 'gagal memuat gambar modal koleksi',
                  });
                }}
              />
            )
          ) : null}
        </TouchableOpacity>
      </Modal>
    </SafeArea>
  );
}

const styles = StyleSheet.create({
  logo: {
    width: 48,
    height: 48,
    borderRadius: Spacing.two,
  },
  logoProgres: {
    borderRadius: Spacing.five,
    height: 48,
    width: 48,
  },
  gambar: {
    borderRadius: Spacing.two,
  },
  tombolInstall: {
    alignItems: 'center',
    borderRadius: Spacing.four,
    flexDirection: 'row',
    gap: Spacing.two,
    justifyContent: 'center',
    paddingHorizontal: Spacing.five,
    paddingVertical: Spacing.three,
  },
  teksKeterangan: {
    alignSelf: 'center',
  },
  tombolBatal: {
    alignItems: 'center',
    borderRadius: Spacing.four,
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.two,
  },
  barStatistik: {
    gap: Spacing.five,
    justifyContent: 'space-evenly',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  kolomStatistik: {
    alignItems: 'center',
    gap: Spacing.two,
  },
  wadahLogoProgres: {
    alignItems: 'center',
    height: diameterKanvasProgres,
    justifyContent: 'center',
    width: diameterKanvasProgres,
  },
  lingkaranProgres: {
    left: 0,
    position: 'absolute',
    top: 0,
  },
  barMengunduh: {
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  kolomMengunduh: {
    flex: 1,
  },
  kontenUtama: {
    flex: 1,
    paddingHorizontal: Spacing.one,
  },
  wadahTidakDitemukan: {
    alignItems: 'center',
    flex: 1,
    gap: Spacing.two,
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
  },
  wadahKoleksiKosong: {
    alignItems: 'center',
    paddingTop: Spacing.two,
  },
  wadahModal: {
    flex: 1,
  },
  gambarModal: {
    flex: 1,
  },
});
