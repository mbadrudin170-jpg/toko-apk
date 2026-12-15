import { Ionicons } from '@expo/vector-icons';
import { LegendList } from '@legendapp/list/react-native';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { memo, useCallback, useEffect, useMemo, useState } from 'react';
import {
  Modal,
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
import { log } from '../../shared_react_native/src/log/logger';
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
const intervalUnduhanMs = 100;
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
  unduh: () => void;
}

const BagianDetailApk = memo(function BagianDetailApk({
  apk,
  rataRataBintangTeks,
  jumlahUlasanTeks,
  unduh,
}: BagianDetailApkProps) {
  const tema = useTheme();
  const { logo, nama, subnama, tipeUkuran, ukuran } = apk;
  const ukuranTeks = `${ukuran} ${tipeUkuran}`;
  log.info({
    nama,
    rataRataBintangTeks,
    jumlahUlasanTeks,
    ukuranTeks,
    jumlahUnduhanTeks,
  });

  return (
    <Column>
      <Row>
        <Image
          accessibilityLabel={`Logo ${nama}`}
          contentFit="cover"
          source={logo}
          style={styles.logo}
        />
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
        accessibilityLabel={`Install ${nama}`}
        accessibilityRole="button"
        onPress={unduh}
        style={[
          styles.tombolInstall,
          { backgroundColor: tema.backgroundSelected },
        ]}
      >
        <Ionicons name="download-outline" size={20} color={tema.text} />
        <ThemedText>Install</ThemedText>
      </TouchableOpacity>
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
        accessibilityLabel={`Mengunduh ${persenTerjepit}%`}
        accessibilityRole="progressbar"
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
          accessibilityLabel={`Logo ${nama}`}
          contentFit="cover"
          source={logo}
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
        accessibilityLabel={`Batalkan unduhan ${nama}`}
        accessibilityRole="button"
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
  const { gambar, nomor } = koleksi;
  log.info({ nomor, tinggiGambar });

  const rasioGambar =
    rasioDimuat?.alamat === gambar ? rasioDimuat.rasio : rasioGambarAwal;

  return (
    <TouchableOpacity
      accessibilityLabel={`Lihat gambar koleksi nomor ${nomor}`}
      accessibilityRole="button"
      onPress={() => padaPilih(koleksi)}
    >
      <Image
        source={gambar}
        style={[
          styles.gambar,
          { height: tinggiGambar, aspectRatio: rasioGambar },
        ]}
        contentFit="cover"
        onLoad={(event) => {
          const lebarAsli = event.source.width;
          const tinggiAsli = event.source.height;
          const alamatDimuat = event.source.url;
          log.info({ nomor, alamatDimuat, lebarAsli, tinggiAsli });
          if (alamatDimuat === gambar && lebarAsli > 0 && tinggiAsli > 0) {
            setRasioDimuat({
              alamat: alamatDimuat,
              rasio: lebarAsli / tinggiAsli,
            });
          }
        }}
      />
    </TouchableOpacity>
  );
});

export default function DetailApk() {
  const { height: tinggiLayar } = useWindowDimensions();
  const insetModal = useSafeAreaInsets();
  const paramIdMentah = useLocalSearchParams<{
    id?: string | string[];
  }>().id;
  const id = Array.isArray(paramIdMentah) ? paramIdMentah[0] : paramIdMentah;
  log.info({ id });

  const [mengunduh, setMengunduh] = useState(false);
  const [persenUnduhan, setPersenUnduhan] = useState(0);
  const [modalTampil, setModalTampil] = useState(false);
  const [koleksiDipilih, setKoleksiDipilih] = useState<KoleksiDummy>();

  const daftarApk = useApkStore((state) => state.daftarApk);
  const semuaKoleksi = useKoleksiStore((state) => state.daftarKoleksi);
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
      return [];
    }
    const hasil = semuaKoleksi.filter((item) => item.idApk === id);
    const jumlahHasil = hasil.length;
    log.info({ id, jumlahHasil });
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

  const unduh = useCallback(() => {
    log.info({ mengunduh, persenUnduhan });
    setPersenUnduhan(0);
    setMengunduh(true);
  }, [mengunduh, persenUnduhan]);

  const batal = useCallback(() => {
    log.info({ mengunduh, persenUnduhan });
    setPersenUnduhan(0);
    setMengunduh(false);
  }, [mengunduh, persenUnduhan]);

  const pilihKoleksi = useCallback((koleksi: KoleksiDummy) => {
    const idKoleksi = koleksi.id;
    log.info({ idKoleksi });
    setKoleksiDipilih(koleksi);
    setModalTampil(true);
  }, []);

  const tutupModal = useCallback(() => {
    log.info({ modalTampil });
    setModalTampil(false);
  }, [modalTampil]);

  useEffect(() => {
    if (!mengunduh) {
      return;
    }
    // Dimulai dari 0 karena unduh() selalu mereset persen sebelum mengaktifkan unduhan.
    let persenSaatIni = 0;
    const timer = setInterval(() => {
      persenSaatIni = Math.min(persenSaatIni + 1, persenMaksimum);
      setPersenUnduhan(persenSaatIni);
      if (persenSaatIni >= persenMaksimum) {
        clearInterval(timer);
      }
    }, intervalUnduhanMs);
    return () => {
      clearInterval(timer);
    };
  }, [mengunduh]);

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
          accessibilityLabel="Tutup gambar"
          accessibilityRole="button"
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
            <Image
              accessibilityLabel={`Gambar koleksi nomor ${koleksiDipilih.nomor}`}
              contentFit="contain"
              source={koleksiDipilih.gambar}
              style={styles.gambarModal}
            />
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
