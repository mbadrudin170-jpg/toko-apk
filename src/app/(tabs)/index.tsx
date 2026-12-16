import { LegendList } from '@legendapp/list/react-native';
import { useMemo } from 'react';
import { StyleSheet } from 'react-native';

import {
  Column,
  SafeArea,
  SizedBox,
  ThemedText,
} from '../../../shared_react_native/src/componen';
import { log } from '../../../shared_react_native/src/log/logger';
import { Spacing } from '../../../shared_react_native/src/tema/theme';

import { BarisApk, buatPetaRataRataBintang } from '@/components/baris-apk';
import { useApkStore } from '@/store/apk-store';
import { useUlasanStore } from '@/store/ulasan-store';

export default function Index() {
  const daftarApk = useApkStore((state) => state.daftarApk);
  const daftarUlasan = useUlasanStore((state) => state.daftarUlasan);
  const rataRataBintangPerApk = useMemo(
    () => buatPetaRataRataBintang(daftarApk, daftarUlasan),
    [daftarApk, daftarUlasan]
  );
  const jumlahDaftarApk = daftarApk.length;
  log.info({ jumlahDaftarApk, jumlahRataRata: rataRataBintangPerApk.size });

  return (
    <SafeArea edgesBottom={false} edgesTop={true}>
      <Column style={styles.kontainerDaftar}>
        <LegendList
          style={styles.daftar}
          data={daftarApk}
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
              <ThemedText type="subtitle" style={styles.ikonKosong}>
                📦
              </ThemedText>
              <ThemedText type="subtitle" style={styles.judulKosong}>
                Belum ada APK
              </ThemedText>
              <ThemedText
                type="small"
                themeColor="textSecondary"
                style={styles.petunjukKosong}
              >
                APK yang ditambahkan akan muncul di sini.
              </ThemedText>
            </Column>
          }
        />
      </Column>
    </SafeArea>
  );
}

const styles = StyleSheet.create({
  kontainerDaftar: {
    flex: 1,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two,
  },
  daftar: {
    flex: 1,
  },
  kontainerKosong: {
    alignItems: 'center',
    flex: 1,
    gap: Spacing.three,
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
  },
  ikonKosong: {
    fontSize: 56,
    lineHeight: 64,
    textAlign: 'center',
  },
  judulKosong: {
    textAlign: 'center',
  },
  petunjukKosong: {
    lineHeight: 20,
    maxWidth: 280,
    textAlign: 'center',
  },
});
