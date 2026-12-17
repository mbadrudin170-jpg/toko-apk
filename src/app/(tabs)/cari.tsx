import { LegendList } from '@legendapp/list/react-native';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import {
  Column,
  InputTeks,
  Row,
  SafeArea,
  SizedBox,
  ThemedText,
} from '../../../shared_react_native/src/componen';
import { log } from '../../../shared_react_native/src/log/logger';
import { Spacing } from '../../../shared_react_native/src/tema/theme';
import { useTheme } from '../../../shared_react_native/src/tema/use-theme';

import { BarisApk, buatPetaRataRataBintang } from '@/components/baris-apk';
import { useApkStore } from '@/store/apk-store';
import { useUlasanStore } from '@/store/ulasan-store';

export default function Cari() {
  const tema = useTheme();
  const [kataCari, setKataCari] = useState('');

  const daftarApk = useApkStore((state) => state.daftarApk);
  const daftarUlasan = useUlasanStore((state) => state.daftarUlasan);

  log.debug({ daftarApk, daftarUlasan });

  const punyaKataCari = kataCari !== '';
  const kataCariRapi = kataCari.trim().toLowerCase();

  const daftarHasilCari = useMemo(
    () =>
      kataCariRapi === ''
        ? daftarApk
        : daftarApk.filter((item) => {
            const nama = item.nama;
            const subnama = item.subnama;
            return (
              nama.toLowerCase().includes(kataCariRapi) ||
              subnama.toLowerCase().includes(kataCariRapi)
            );
          }),
    [daftarApk, kataCariRapi]
  );

  const jumlahHasilCari = daftarHasilCari.length;
  log.debug({ kataCariRapi, jumlahHasilCari, daftarHasilCari });

  // Hanya hitung rata-rata bintang untuk APK yang tampil dalam hasil pencarian,
  // bukan seluruh daftar APK, agar tidak boros pada daftar besar.
  const rataRataBintangPerApk = useMemo(
    () => buatPetaRataRataBintang(daftarHasilCari, daftarUlasan),
    [daftarHasilCari, daftarUlasan]
  );

  const teksKosong = punyaKataCari
    ? 'Tidak ada APK yang cocok'
    : 'Belum ada APK';
  const teksPetunjukKosong = punyaKataCari
    ? 'Coba kata kunci lain.'
    : undefined;

  useEffect(() => {
    log.info({ kataCari, jumlahHasilCari });
  }, [kataCari, jumlahHasilCari]);

  const kosongkanKataCari = useCallback(() => {
    log.debug({ kataCari });
    setKataCari('');
  }, [kataCari]);

  const pemisahItem = useCallback(() => <SizedBox height={Spacing.one} />, []);

  return (
    <SafeArea>
      <Row style={styles.barCari}>
        <InputTeks
          label="Cari APK"
          accessibilityHint="Ketik nama atau subnama APK untuk menyaring daftar"
          kontainerStyle={styles.kontainerInput}
          placeholder="Cari"
          value={kataCari}
          onChangeText={setKataCari}
          ikonKiri="search"
          ikonKanan={punyaKataCari ? 'close-circle' : undefined}
          padaTekanIkonKanan={kosongkanKataCari}
          labelIkonKanan="Hapus kata cari"
        />
      </Row>
      <Column style={styles.kontainerDaftar}>
        <LegendList
          style={styles.daftar}
          data={daftarHasilCari}
          keyExtractor={(apk) => apk.id}
          recycleItems
          estimatedItemSize={80}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          renderItem={({ item }) => (
            <BarisApk
              item={item}
              rataRataBintangTeks={rataRataBintangPerApk.get(item.id) ?? '0,0'}
            />
          )}
          ItemSeparatorComponent={pemisahItem}
          ListEmptyComponent={
            <Column style={styles.kontainerKosong}>
              <ThemedText type="subtitle" style={styles.teksKosong}>
                {teksKosong}
              </ThemedText>
              {teksPetunjukKosong ? (
                <ThemedText type="small" themeColor="textSecondary">
                  {teksPetunjukKosong}
                </ThemedText>
              ) : null}
              {punyaKataCari ? (
                <Pressable
                  onPress={kosongkanKataCari}
                  style={({ pressed }) => [
                    styles.tombolKosongkan,
                    { backgroundColor: tema.backgroundElement },
                    pressed ? styles.tombolKosongkanDitekan : undefined,
                  ]}
                >
                  <ThemedText type="smallBold">Hapus kata cari</ThemedText>
                </Pressable>
              ) : null}
            </Column>
          }
        />
      </Column>
    </SafeArea>
  );
}

const styles = StyleSheet.create({
  barCari: {
    paddingHorizontal: Spacing.three,
  },
  kontainerInput: {
    flex: 1,
  },
  kontainerDaftar: {
    flex: 1,
    paddingHorizontal: Spacing.three,
  },
  daftar: {
    flex: 1,
  },
  kontainerKosong: {
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.two,
    paddingTop: Spacing.six,
  },
  teksKosong: {
    textAlign: 'center',
  },
  tombolKosongkan: {
    alignItems: 'center',
    borderRadius: Spacing.four,
    justifyContent: 'center',
    marginTop: Spacing.two,
    minHeight: 48,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
  },
  tombolKosongkanDitekan: {
    opacity: 0.7,
  },
});
