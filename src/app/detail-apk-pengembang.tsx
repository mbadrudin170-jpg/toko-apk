import { Ionicons } from '@expo/vector-icons';
import { EncodingType, readAsStringAsync } from 'expo-file-system/legacy';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import type { ComponentProps } from 'react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import {
  AppBar,
  Column,
  Row,
  SafeArea,
  ThemedText,
} from '../../shared_react_native/src/componen';
import {
  ambilPesanKesalahan,
  log,
} from '../../shared_react_native/src/log/logger';
import { Spacing } from '../../shared_react_native/src/tema/theme';
import { useTheme } from '../../shared_react_native/src/tema/use-theme';

import { useApkStore } from '@/store/apk-store';
import { useKoleksiStore } from '@/store/koleksi-store';

const RUTE_FORM_APK = '/form-apk';

export default function DetailApkPengembang() {
  const tema = useTheme();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const daftarApk = useApkStore((s) => s.daftarApk);
  const ambilDaftarKoleksiBerdasarkanIdApk = useKoleksiStore(
    (s) => s.ambilDaftarKoleksiBerdasarkanIdApk
  );

  const apk =
    id === undefined ? undefined : daftarApk.find((item) => item.id === id);
  const punyaApk = apk !== undefined;

  const namaApk = apk?.nama;
  const subnamaApk = apk?.subnama;
  const punyaSubnama = subnamaApk !== undefined && subnamaApk.length > 0;
  const applicationIdApk = apk?.applicationId;
  const ukuranApkTeks =
    apk === undefined ? undefined : `${apk.ukuran} ${apk.tipeUkuran}`;
  const alamatBerkasApk = apk?.urlApk;
  const punyaUrlApk =
    alamatBerkasApk !== undefined && alamatBerkasApk.length > 0;
  const logoApk = apk?.logo;
  const punyaLogoApk = logoApk !== undefined && logoApk.length > 0;

  const daftarKoleksiApk = useMemo(() => {
    if (apk === undefined) {
      return [];
    }
    const koleksiMentah = ambilDaftarKoleksiBerdasarkanIdApk(apk.id);
    return [...koleksiMentah].sort(
      (pertama, kedua) => pertama.nomor - kedua.nomor
    );
  }, [apk, ambilDaftarKoleksiBerdasarkanIdApk]);

  const jumlahKoleksiApk = daftarKoleksiApk.length;
  const punyaKoleksi = jumlahKoleksiApk > 0;

  const [dataUriKoleksiMap, setDataUriKoleksiMap] = useState<
    Record<string, string>
  >({});
  const [gagalMuatKoleksi, setGagalMuatKoleksi] = useState<
    Record<string, boolean>
  >({});

  // Log diagnostik setelah data siap, bukan pada setiap render.
  useEffect(() => {
    log.info({
      id,
      punyaApk,
      namaApk,
      punyaSubnama,
      applicationIdApk,
      ukuranApkTeks,
      punyaUrlApk,
      punyaLogoApk,
      logoApkPanjang: logoApk?.length ?? 0,
    });
    log.debug({ id, jumlahKoleksiApk, punyaKoleksi });
  }, [
    id,
    punyaApk,
    namaApk,
    punyaSubnama,
    applicationIdApk,
    ukuranApkTeks,
    punyaUrlApk,
    punyaLogoApk,
    logoApk,
    jumlahKoleksiApk,
    punyaKoleksi,
  ]);

  // Konversi gambar koleksi berkas lokal ke data URI saat daftar berubah.
  useEffect(() => {
    const konversiSemuaKeDataUri = async () => {
      const mapBaru: Record<string, string> = {};
      for (const koleksi of daftarKoleksiApk) {
        if (koleksi.gambar.startsWith('file://')) {
          try {
            const base64 = await readAsStringAsync(koleksi.gambar, {
              encoding: EncodingType.Base64,
            });
            const tipeMime = koleksi.gambar.endsWith('.png')
              ? 'image/png'
              : 'image/jpeg';
            mapBaru[koleksi.id] = `data:${tipeMime};base64,${base64}`;
          } catch (e) {
            const pesan = ambilPesanKesalahan(e);
            log.error({
              nomorUrut: koleksi.nomor,
              gambar: koleksi.gambar,
              pesanKesalahan: pesan,
            });
          }
        }
      }

      const kunciBaru = Object.keys(mapBaru).sort();
      const kunciLama = Object.keys(dataUriKoleksiMap).sort();
      const sama =
        kunciBaru.length === kunciLama.length &&
        kunciBaru.every((kunci, indeks) => kunci === kunciLama[indeks]);

      if (!sama) {
        setDataUriKoleksiMap(mapBaru);
        log.debug({
          jumlahKoleksi: daftarKoleksiApk.length,
          jumlahDataUri: kunciBaru.length,
        });
      }
    };

    konversiSemuaKeDataUri().catch((e) => {
      const pesan = ambilPesanKesalahan(e);
      log.error({ operasi: 'konversiSemuaKeDataUri', pesanKesalahan: pesan });
    });
  }, [daftarKoleksiApk, dataUriKoleksiMap]);

  const tanganiEdit = useCallback(() => {
    const idApk = apk?.id;
    if (idApk === undefined) {
      return;
    }
    router.push({ pathname: RUTE_FORM_APK, params: { idApk } });
  }, [apk?.id]);

  const renderBarisDetail = (
    ikon: ComponentProps<typeof Ionicons>['name'],
    label: string,
    nilai: string | number | undefined
  ) => (
    <Row style={[styles.barisDetail, { justifyContent: 'space-between' }]}>
      <Row style={styles.grupLabel}>
        <Ionicons name={ikon} size={16} color={tema.textSecondary} />
        <ThemedText type="smallBold">{label}</ThemedText>
      </Row>
      <ThemedText style={styles.nilaiDetail}>{nilai}</ThemedText>
    </Row>
  );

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
          key={`logo-${logoApk ?? ''}`}
          source={{ uri: logoApk }}
          contentFit="cover"
          accessibilityLabel={namaApk ?? 'Logo APK'}
          style={[styles.logo, { backgroundColor: tema.backgroundElement }]}
        />
        {punyaApk ? (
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
            <View
              style={[
                styles.kartuInfo,
                { backgroundColor: tema.backgroundElement },
              ]}
            >
              {renderBarisDetail(
                'code-outline',
                'Application ID',
                applicationIdApk
              )}
              {renderBarisDetail('cube-sharp', 'Ukuran', ukuranApkTeks)}
              {renderBarisDetail(
                'file-tray-sharp',
                'Berkas APK',
                punyaUrlApk ? 'Tersedia' : 'Belum tersedia'
              )}
            </View>
          </Column>
        ) : (
          <Column style={styles.wadahTidakDitemukan}>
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
        {punyaApk ? (
          <Column style={styles.wadahKoleksi}>
            <ThemedText type="smallBold">Koleksi</ThemedText>
            {punyaKoleksi ? (
              daftarKoleksiApk.map((koleksi) => {
                const labelFoto = `Foto ${koleksi.nomor}`;
                const uriGambar =
                  dataUriKoleksiMap[koleksi.id] ?? koleksi.gambar;
                return (
                  <View key={koleksi.id} style={styles.itemKoleksi}>
                    {gagalMuatKoleksi[koleksi.id] ? (
                      <View
                        style={[
                          styles.gambarKoleksi,
                          {
                            backgroundColor: tema.backgroundElement,
                          },
                        ]}
                      >
                        <Ionicons
                          name="image-outline"
                          size={24}
                          color={tema.textSecondary}
                        />
                      </View>
                    ) : (
                      <Image
                        source={{ uri: uriGambar }}
                        contentFit="cover"
                        style={[
                          styles.gambarKoleksi,
                          {
                            backgroundColor: tema.backgroundElement,
                          },
                        ]}
                        onError={() => {
                          setGagalMuatKoleksi((sebelumnya) => ({
                            ...sebelumnya,
                            [koleksi.id]: true,
                          }));
                          log.warn({
                            nomorUrut: koleksi.nomor,
                            gambar: koleksi.gambar,
                            keterangan:
                              'gagal memuat gambar koleksi pengembang',
                          });
                        }}
                      />
                    )}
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
  grupLabel: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: Spacing.two,
  },
  nilaiDetail: {
    fontWeight: '600',
  },
  kartuInfo: {
    borderRadius: Spacing.four,
    padding: Spacing.three,
    width: '100%',
    alignSelf: 'stretch',
    gap: Spacing.two,
  },
  detailApk: {
    alignItems: 'center',
    alignSelf: 'stretch',
    gap: Spacing.three,
    marginTop: Spacing.four,
  },
  wadahTidakDitemukan: {
    alignItems: 'center',
    gap: Spacing.two,
    marginTop: Spacing.four,
    paddingHorizontal: Spacing.four,
  },
  isiGulir: {
    alignItems: 'center',
    padding: Spacing.four,
  },
  logo: {
    aspectRatio: 1,
    borderRadius: Spacing.five,
    height: 150,
    width: 150,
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
