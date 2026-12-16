import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import {
  AppBar,
  Column,
  SafeArea,
  ThemedText,
} from '../../shared_react_native/src/componen';
import { log } from '../../shared_react_native/src/log/logger';
import { Spacing } from '../../shared_react_native/src/tema/theme';
import { useTheme } from '../../shared_react_native/src/tema/use-theme';

import { useApkStore } from '@/store/apk-store';
import { useKoleksiStore } from '@/store/koleksi-store';

export default function DetailApkPengembang() {
  const tema = useTheme();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const ambilApkBerdasarkanId = useApkStore((s) => s.ambilApkBerdasarkanId);
  const ambilDaftarKoleksiBerdasarkanIdApk = useKoleksiStore(
    (s) => s.ambilDaftarKoleksiBerdasarkanIdApk
  );

  log.info({ id });
  const apk = id === undefined ? undefined : ambilApkBerdasarkanId(id);
  const punyaApk = apk !== undefined;
  log.info({ id, punyaApk });
  const namaApk = apk?.nama;
  const subnamaApk = apk?.subnama;
  const punyaSubnama = subnamaApk !== undefined && subnamaApk.length > 0;
  const applicationIdApk = apk?.applicationId;
  const ukuranApkTeks =
    apk === undefined ? undefined : `${apk.ukuran} ${apk.tipeUkuran}`;
  const alamatBerkasApk = apk?.urlApk;
  const punyaUrlApk =
    alamatBerkasApk !== undefined && alamatBerkasApk.length > 0;
  log.info({
    namaApk,
    punyaSubnama,
    applicationIdApk,
    ukuranApkTeks,
    punyaUrlApk,
  });
  const daftarKoleksiMentah =
    apk === undefined ? [] : ambilDaftarKoleksiBerdasarkanIdApk(apk.id);
  const daftarKoleksiApk = [...daftarKoleksiMentah].sort(
    (pertama, kedua) => pertama.nomor - kedua.nomor
  );
  const jumlahKoleksiApk = daftarKoleksiApk.length;
  const punyaKoleksi = jumlahKoleksiApk > 0;
  log.info({ id, jumlahKoleksiApk, punyaKoleksi });

  const tanganiEdit = () => {
    const idApk = apk?.id;
    log.info({ idApk });
    if (idApk === undefined) {
      return;
    }
    router.push({ pathname: '/form-apk', params: { idApk } });
  };

  return (
    <SafeArea edgesTop={false}>
      <AppBar
        onKembali={() => router.back()}
        judul="Detail APK Pengembang"
        aksiKanan={
          punyaApk ? (
            <Pressable onPress={tanganiEdit} style={styles.tombolUbah}>
              <Ionicons name="pencil" size={24} color={tema.text} />
            </Pressable>
          ) : undefined
        }
      />
      <ScrollView contentContainerStyle={styles.isiGulir}>
        <Image
          source={{ uri: apk?.logo }}
          contentFit="cover"
          accessibilityLabel={apk?.nama}
          style={[styles.logo, { backgroundColor: tema.backgroundElement }]}
        />
        {apk !== undefined ? (
          <Column style={styles.detailApk}>
            <ThemedText type="subtitle" style={styles.teksTengah}>
              {namaApk}
            </ThemedText>
            {punyaSubnama ? (
              <ThemedText
                type="small"
                themeColor="textSecondary"
                style={styles.teksTengah}
              >
                {subnamaApk}
              </ThemedText>
            ) : null}
            <Column style={styles.barisDetail}>
              <ThemedText type="smallBold">Application ID</ThemedText>
              <ThemedText style={styles.teksTengah}>
                {applicationIdApk}
              </ThemedText>
            </Column>
            <Column style={styles.barisDetail}>
              <ThemedText type="smallBold">Ukuran</ThemedText>
              <ThemedText style={styles.teksTengah}>{ukuranApkTeks}</ThemedText>
            </Column>
            <Column style={styles.barisDetail}>
              <ThemedText type="smallBold">Berkas APK</ThemedText>
              <ThemedText style={styles.teksTengah}>
                {punyaUrlApk ? 'Tersedia' : 'Belum tersedia'}
              </ThemedText>
            </Column>
          </Column>
        ) : (
          <Column style={styles.detailApk}>
            <ThemedText type="subtitle" style={styles.teksTengah}>
              APK tidak ditemukan
            </ThemedText>
            <ThemedText
              type="small"
              themeColor="textSecondary"
              style={styles.teksTengah}
            >
              Periksa kembali tautan atau pilih APK dari daftar.
            </ThemedText>
          </Column>
        )}
        {apk !== undefined ? (
          <Column style={styles.wadahKoleksi}>
            <ThemedText type="smallBold">Koleksi</ThemedText>
            {punyaKoleksi ? (
              daftarKoleksiApk.map((koleksi) => {
                const labelFoto = `Foto ${koleksi.nomor}`;
                const nomorUrut = koleksi.nomor;
                log.info({ nomorUrut, punyaKoleksi });
                return (
                  <View key={koleksi.id} style={styles.itemKoleksi}>
                    <Image
                      source={koleksi.gambar}
                      contentFit="cover"
                      style={[
                        styles.gambarKoleksi,
                        {
                          backgroundColor: tema.backgroundElement,
                        },
                      ]}
                    />
                    <ThemedText
                      type="small"
                      themeColor="textSecondary"
                      style={styles.teksTengah}
                    >
                      {labelFoto}
                    </ThemedText>
                  </View>
                );
              })
            ) : (
              <ThemedText
                type="small"
                themeColor="textSecondary"
                style={styles.teksTengah}
              >
                Belum ada koleksi
              </ThemedText>
            )}
          </Column>
        ) : null}
      </ScrollView>
    </SafeArea>
  );
}

const styles = StyleSheet.create({
  gambarKoleksi: {
    aspectRatio: 1,
    borderRadius: Spacing.two,
    width: '100%',
  },
  itemKoleksi: {
    alignSelf: 'stretch',
    gap: Spacing.one,
  },
  wadahKoleksi: {
    alignSelf: 'stretch',
    gap: Spacing.three,
    marginTop: Spacing.five,
  },
  barisDetail: {
    alignItems: 'center',
    alignSelf: 'stretch',
    gap: Spacing.half,
  },
  detailApk: {
    alignItems: 'center',
    alignSelf: 'stretch',
    gap: Spacing.three,
    marginTop: Spacing.four,
  },
  isiGulir: {
    alignItems: 'center',
    padding: Spacing.four,
  },
  logo: {
    aspectRatio: 1,
    borderRadius: Spacing.five,
    height: 120,
    width: 120,
  },
  teksTengah: {
    textAlign: 'center',
  },
  tombolUbah: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    minWidth: 44,
  },
});
