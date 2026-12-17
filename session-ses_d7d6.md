# Review detail-apk-pengembang.tsx component

**Session ID:** ses_d7d69de8affeRqrm7DqoTS9hi6
**Created:** 12/17/2026, 6:00:06 AM
**Updated:** 12/17/2026, 6:00:21 AM

---

## User

src/app/detail-apk-pengembang.tsx:1-378
```
import { Ionicons } from '@expo/vector-icons';
import { EncodingType, readAsStringAsync } from 'expo-file-system/legacy';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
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

export default function DetailApkPengembang() {
  const tema = useTheme();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const daftarApk = useApkStore((s) => s.daftarApk);
  const { ambilDaftarKoleksiBerdasarkanIdApk } = useKoleksiStore();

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
  const daftarKoleksiApk = useMemo(() => {
    const koleksiMentah =
      apk === undefined ? [] : ambilDaftarKoleksiBerdasarkanIdApk(apk.id);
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
  log.debug({ id, jumlahKoleksiApk, punyaKoleksi });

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
    konversiSemuaKeDataUri().catch(() => {
      // Tangkap error yang tidak tertangani di dalam konversiSemuaKeDataUri
    });
  }, [daftarKoleksiApk, dataUriKoleksiMap]);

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
          key={`logo-${apk?.logo ?? ''}`}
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
            <View
              style={[
                styles.kartuInfo,
                { backgroundColor: tema.backgroundElement },
              ]}
            >
              <Row
                style={[
                  styles.barisDetail,
                  { justifyContent: 'space-between' },
                ]}
              >
                <Row style={styles.grupLabel}>
                  <Ionicons
                    name="code-outline"
                    size={16}
                    color={tema.textSecondary}
                  />
                  <ThemedText type="smallBold">Application ID</ThemedText>
                </Row>
                <ThemedText style={styles.nilaiDetail}>
                  {applicationIdApk}
                </ThemedText>
              </Row>
              <Row
                style={[
                  styles.barisDetail,
                  { justifyContent: 'space-between' },
                ]}
              >
                <Row style={styles.grupLabel}>
                  <Ionicons
                    name="cube-sharp"
                    size={16}
                    color={tema.textSecondary}
                  />
                  <ThemedText type="smallBold">Ukuran</ThemedText>
                </Row>
                <ThemedText style={styles.nilaiDetail}>
                  {ukuranApkTeks}
                </ThemedText>
              </Row>
              <Row
                style={[
                  styles.barisDetail,
                  { justifyContent: 'space-between' },
                ]}
              >
                <Row style={styles.grupLabel}>
                  <Ionicons
                    name="file-tray-sharp"
                    size={16}
                    color={tema.textSecondary}
                  />
                  <ThemedText type="smallBold">Berkas APK</ThemedText>
                </Row>
                <ThemedText style={styles.nilaiDetail}>
                  {punyaUrlApk ? 'Tersedia' : 'Belum tersedia'}
                </ThemedText>
              </Row>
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
        {apk !== undefined ? (
          <Column style={styles.wadahKoleksi}>
            <ThemedText type="smallBold">Koleksi</ThemedText>
            {punyaKoleksi ? (
              daftarKoleksiApk.map((koleksi) => {
                const labelFoto = `Foto ${koleksi.nomor}`;
                const nomorUrut = koleksi.nomor;
                log.info({ nomorUrut, punyaKoleksi, gambar: koleksi.gambar });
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
                        source={{
                          uri: dataUriKoleksiMap[koleksi.id] ?? koleksi.gambar,
                        }}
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
                            nomorUrut,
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

```

kode mana yang bagian menghapus dan menamabah koleksi

---

## Assistant

Tidak ada kode penambahan maupun penghapusan koleksi di `src/app/detail-apk-pengembang.tsx`. File itu hanya **membaca dan menampilkan** koleksi:

- `ambilDaftarKoleksiBerdasarkanIdApk` dari `useKoleksiStore()` dipakai di `daftarKoleksiApk` (baris 45–57) untuk mengambil dan mengurutkan koleksi.
- `tanganiEdit` (baris 111–119) hanya mengarahkan ke `/form-apk` untuk mengedit APK.

Penambahan dan penghapusan koleksi ada di `src/app/form-apk.tsx` (`tambahKoleksi`, `hapusKoleksi`, `tanganiHapusFotoLama`) dan `src/store/koleksi-store.ts`.

---

