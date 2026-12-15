import { Ionicons } from '@expo/vector-icons';
import { LegendList } from '@legendapp/list/react-native';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { memo, useCallback, useEffect, useState } from 'react';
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
import { log } from '../../shared_react_native/src/log/logger';
import { Spacing } from '../../shared_react_native/src/tema/theme';
import { useTheme } from '../../shared_react_native/src/tema/use-theme';

import { LabelBintang } from '@/components/label-bintang';
import type { ApkDummy } from '@/dummy/apk-dummy';
import type { KoleksiDummy } from '@/dummy/koleksi-dummy';
import { useApkStore } from '@/store/apk-store';
import { useKoleksiStore } from '@/store/koleksi-store';
import { useUlasanStore } from '@/store/ulasan-store';

const BagianDetailApk = memo(function BagianDetailApk({
  apk,
  rataRataBintangTeks,
  jumlahUlasanTeks,
  unduh,
}: {
  apk: ApkDummy;
  rataRataBintangTeks: string;
  jumlahUlasanTeks: string;
  unduh: () => void;
}) {
  const tema = useTheme();
  const { logo, nama, subnama } = apk;
  log.info({ nama, rataRataBintangTeks, jumlahUlasanTeks });

  return (
    <Column>
      <Row>
        <Image source={logo} style={styles.logo} />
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
          <Ionicons
            name="download-sharp"
            size={20}
            color={tema.textSecondary}
          />
          <ThemedText type="small" themeColor="textSecondary">
            100
          </ThemedText>
        </Column>
        <Column style={styles.kolomStatistik}>
          <ThemedText>100</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Download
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
    </Column>
  );
});

const BagianMengunduh = memo(function BagianMengunduh({
  apk,
  batal,
  persenUnduhan,
}: {
  apk: ApkDummy;
  batal: () => void;
  persenUnduhan: number;
}) {
  const tema = useTheme();
  const { logo, nama, subnama } = apk;
  log.info({ nama });

  const persenTerjepit = Math.min(Math.max(persenUnduhan, 0), 100);
  const jariJari = (diameterLingkaranProgres - lebarGarisProgres) / 2;
  const titikPusat = diameterKanvasProgres / 2;
  const keliling = 2 * Math.PI * jariJari;
  const nilaiProgres = persenTerjepit / 100;
  const offsetProgres = keliling * (1 - nilaiProgres);
  const sudutProgres = ((-90 + nilaiProgres * 360) * Math.PI) / 180;
  const posisiTombolX = titikPusat + jariJari * Math.cos(sudutProgres);
  const posisiTombolY = titikPusat + jariJari * Math.sin(sudutProgres);

  return (
    <Row style={{ justifyContent: 'space-between', alignItems: 'center' }}>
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
            transform={`rotate(-90 ${titikPusat} ${titikPusat})`}
          />
          <Circle
            cx={posisiTombolX}
            cy={posisiTombolY}
            fill={tema.text}
            r={jariTombolProgres}
            stroke={tema.background}
            strokeWidth={2}
          />
        </Svg>
        <Image source={logo} style={styles.logoProgres} />
      </View>
      <Column style={{ flex: 1 }}>
        <ThemedText>{nama}</ThemedText>
        <ThemedText type="small">{persenTerjepit}% dari 1 GB</ThemedText>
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

const BarisKoleksi = memo(function BarisKoleksi({
  koleksi,
  ontap,
}: {
  koleksi: KoleksiDummy;
  ontap: () => void;
}) {
  const { height: tinggiLayar } = useWindowDimensions();
  const [rasioDimuat, setRasioDimuat] = useState<{
    alamat: string;
    rasio: number;
  } | null>(null);
  const tinggiGambar = tinggiLayar / 3;
  const { gambar, nomor } = koleksi;
  log.info({ nomor, tinggiGambar });

  const rasioGambar =
    rasioDimuat?.alamat === gambar ? rasioDimuat.rasio : 9 / 16;

  return (
    <TouchableOpacity onPress={ontap}>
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
  const { id } = useLocalSearchParams<{ id?: string }>();

  const [mengunduh, setmengunduh] = useState(false);
  const [persenUnduhan, setPersenUnduhan] = useState(0);
  const [modalVisible, setModalVisible] = useState(false);
  const [koleksiDipilih, setKoleksiDipilih] = useState<KoleksiDummy>();

  const { ambilApkBerdasarkanId } = useApkStore();
  const { ambilDaftarKoleksiBerdasarkanIdApk } = useKoleksiStore();
  const hitungRataRataBintangBerdasarkanIdApk = useUlasanStore(
    (state) => state.hitungRataRataBintangBerdasarkanIdApk
  );
  const ambilDaftarUlasanBerdasarkanIdApk = useUlasanStore(
    (state) => state.ambilDaftarUlasanBerdasarkanIdApk
  );

  const tinggiGambar = tinggiLayar / 2;
  const lebarGambar = (tinggiGambar * 9) / 16;
  const perkiraanLebarItem = lebarGambar;

  log.info({ id });
  const apk = id === undefined ? undefined : ambilApkBerdasarkanId(id);
  const rataRataBintang =
    id === undefined ? 0 : hitungRataRataBintangBerdasarkanIdApk(id);
  const rataRataBintangTeks = rataRataBintang.toFixed(1).replace('.', ',');
  const daftarUlasanApk =
    id === undefined ? [] : ambilDaftarUlasanBerdasarkanIdApk(id);
  const jumlahUlasan = daftarUlasanApk.length;
  const jumlahUlasanTeks = new Intl.NumberFormat('id-ID', {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(jumlahUlasan);
  log.info({ id, apk });

  const unduh = useCallback(() => {
    setPersenUnduhan(0);
    setmengunduh(true);
  }, []);

  const batal = useCallback(() => {
    setPersenUnduhan(0);
    setmengunduh(false);
  }, []);

  useEffect(() => {
    if (!mengunduh || persenUnduhan >= 100) {
      return;
    }
    const timer = setInterval(() => {
      setPersenUnduhan((sebelum) => Math.min(sebelum + 1, 100));
    }, 100);
    return () => {
      clearInterval(timer);
    };
  }, [mengunduh, persenUnduhan]);

  useEffect(() => {
    if (mengunduh && persenUnduhan === 100) {
      log.info({ persenUnduhan });
    }
  }, [mengunduh, persenUnduhan]);
  const daftarKoleksi = useCallback((): KoleksiDummy[] => {
    if (!id) {
      log.info({ id });
      return [];
    }
    const hasil = ambilDaftarKoleksiBerdasarkanIdApk(id);
    const jumlahHasil = hasil.length;
    log.info({ id, jumlahHasil });
    return hasil;
  }, [ambilDaftarKoleksiBerdasarkanIdApk, id]);

  if (!apk) return <ThemedText>Apk tidak ditemukan</ThemedText>;

  return (
    <SafeArea edgesTop={false}>
      <AppBar
        onKembali={() => router.back()}
        judul={<ThemedText type="subtitle">DetailApk</ThemedText>}
      />
      <Column style={{ flex: 1, paddingHorizontal: Spacing.one }}>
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
          style={{ height: tinggiGambar + 24 }}
          data={daftarKoleksi()}
          keyExtractor={(item) => item.id}
          recycleItems
          estimatedItemSize={perkiraanLebarItem}
          renderItem={({ item }) => (
            <BarisKoleksi
              koleksi={item}
              ontap={() => {
                setModalVisible(true);
                setKoleksiDipilih(item);
              }}
            />
          )}
          ItemSeparatorComponent={() => <SizedBox width={Spacing.one} />}
        />
      </Column>

      <Modal
        visible={modalVisible}
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}
      >
        <TouchableOpacity
          style={{
            flex: 1,
            paddingTop: insetModal.top,
            paddingBottom: insetModal.bottom,
            paddingLeft: insetModal.left,
            paddingRight: insetModal.right,
          }}
          onPress={() => setModalVisible(false)}
        >
          <Image
            source={koleksiDipilih?.gambar}
            style={{ flex: 1 }}
            contentFit="contain"
          />
        </TouchableOpacity>
      </Modal>
    </SafeArea>
  );
}

const diameterLingkaranProgres = 64;
const lebarGarisProgres = 4;
const paddingLingkaranProgres = 8;
const diameterKanvasProgres =
  diameterLingkaranProgres + paddingLingkaranProgres * 2;
const jariTombolProgres = 8;

const styles = StyleSheet.create({
  logo: {
    width: 48,
    height: 48,
    borderRadius: Spacing.two,
  },
  logoProgres: {
    borderRadius: 24,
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
    justifyContent: 'space-between',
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
});
