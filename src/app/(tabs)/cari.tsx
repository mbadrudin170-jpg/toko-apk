import { LegendList } from '@legendapp/list/react-native';
import { useMemo, useState } from 'react';
import { StyleSheet } from 'react-native';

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

import { BarisApk, buatPetaRataRataBintang } from '@/components/baris-apk';
import { useApkStore } from '@/store/apk-store';
import { useUlasanStore } from '@/store/ulasan-store';

export default function Cari() {
  const [kataCari, setKataCari] = useState('');

  const daftarApk = useApkStore((state) => state.daftarApk);
  const daftarUlasan = useUlasanStore((state) => state.daftarUlasan);

  const punyaKataCari = kataCari !== '';
  const kataCariRapi = kataCari.trim().toLowerCase();
  const daftarHasilCari = useMemo(
    () =>
      kataCariRapi === ''
        ? daftarApk
        : daftarApk.filter(
            (item) =>
              item.nama.toLowerCase().includes(kataCariRapi) ||
              item.subnama.toLowerCase().includes(kataCariRapi)
          ),
    [daftarApk, kataCariRapi]
  );
  const jumlahHasilCari = daftarHasilCari.length;
  const rataRataBintangPerApk = useMemo(
    () => buatPetaRataRataBintang(daftarApk, daftarUlasan),
    [daftarApk, daftarUlasan]
  );
  const teksKosong = punyaKataCari
    ? 'Tidak ada APK yang cocok'
    : 'Belum ada APK';
  const teksPetunjukKosong = punyaKataCari
    ? 'Coba kata kunci lain.'
    : undefined;
  log.info({ kataCari, jumlahHasilCari });

  const kosongkanKataCari = () => {
    const panjangKataCari = kataCari.length;
    log.info({ panjangKataCari });
    setKataCari('');
  };

  return (
    <SafeArea>
      <Row>
        <InputTeks
          accessibilityLabel="Cari APK"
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
          renderItem={({ item }) => (
            <BarisApk
              item={item}
              rataRataBintangTeks={rataRataBintangPerApk.get(item.id) ?? '0,0'}
            />
          )}
          ItemSeparatorComponent={() => <SizedBox height={Spacing.one} />}
          ListEmptyComponent={
            <Column style={styles.kontainerKosong}>
              <ThemedText>{teksKosong}</ThemedText>
              {teksPetunjukKosong ? (
                <ThemedText type="small" themeColor="textSecondary">
                  {teksPetunjukKosong}
                </ThemedText>
              ) : null}
            </Column>
          }
        />
      </Column>
    </SafeArea>
  );
}

const styles = StyleSheet.create({
  kontainerInput: {
    flex: 1,
  },
  kontainerDaftar: {
    flex: 1,
    paddingHorizontal: Spacing.one,
  },
  daftar: {
    flex: 1,
  },
  kontainerKosong: {
    alignItems: 'center',
    gap: Spacing.half,
    paddingTop: Spacing.two,
  },
});
