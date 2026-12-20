import { LegendList } from '@legendapp/list/react-native';
import { useCallback, useMemo } from 'react';
import { StyleSheet } from 'react-native';

import {
  Column,
  Loading,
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
  // Selektor store: nilai diambil dari state terbaru setiap render.
  const daftarApk = useApkStore((state) => state.daftarApk);
  log.debug({ daftarApk });
  const daftarUlasan = useUlasanStore((state) => state.daftarUlasan);
  const sudahDimuatApk = useApkStore((state) => state.sudahDimuatApk);
  const sedangMemuatApk = useApkStore((state) => state.sedangMemuatApk);
  const gagalMuatApk = useApkStore((state) => state.gagalMuatApk);

  // Nilai turunan dihitung sekali dan di-memo agar tidak diulang setiap render.
  const rataRataBintangPerApk = useMemo(
    () => buatPetaRataRataBintang(daftarApk, daftarUlasan),
    [daftarApk, daftarUlasan]
  );

  // Pemisah dan renderer baris di-memo agar referensi tetap stabil
  // saat LegendList mendaur ulang item, mencegah re-render yang tidak perlu.
  const pemisahBaris = useCallback(() => <SizedBox height={Spacing.one} />, []);
  const tampilkanBaris = useCallback(
    ({ item }: { item: NonNullable<typeof daftarApk>[number] }) => (
      <BarisApk
        item={item}
        rataRataBintangTeks={rataRataBintangPerApk.get(item.id) ?? '0,0'}
      />
    ),
    [rataRataBintangPerApk]
  );

  log.info({
    jumlahDaftarApk: daftarApk.length,
    jumlahRataRataBintang: rataRataBintangPerApk.size,
  });

  if (sedangMemuatApk || (!sudahDimuatApk && !gagalMuatApk)) {
    return (
      <SafeArea edgesBottom={false} edgesTop={true}>
        <Column style={styles.kontainerDaftar}>
          <Loading testID="loading-beranda" pesan="Memuat APK..." penuhLayar />
        </Column>
      </SafeArea>
    );
  }

  if (gagalMuatApk) {
    return (
      <SafeArea edgesBottom={false} edgesTop={true}>
        <Column style={styles.kontainerDaftar}>
          <Column style={styles.kontainerKosong}>
            <ThemedText type="subtitle" style={styles.judulKosong}>
              Gagal memuat data
            </ThemedText>
            <ThemedText
              type="small"
              themeColor="textSecondary"
              style={styles.petunjukKosong}
            >
              Periksa koneksi lalu coba lagi.
            </ThemedText>
          </Column>
        </Column>
      </SafeArea>
    );
  }

  return (
    <SafeArea edgesBottom={false} edgesTop={true}>
      <Column style={styles.kontainerDaftar}>
        <LegendList
          style={styles.daftar}
          data={daftarApk}
          keyExtractor={(apk) => apk.id}
          recycleItems
          estimatedItemSize={80}
          renderItem={tampilkanBaris}
          ItemSeparatorComponent={pemisahBaris}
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
