import { LegendList } from '@legendapp/list/react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { memo } from 'react';
import { StyleSheet, TouchableOpacity } from 'react-native';

import {
  Column,
  SafeArea,
  SizedBox,
  ThemedText,
} from '../../../shared_react_native/src/componen';
import { log } from '../../../shared_react_native/src/log/logger';
import { Spacing } from '../../../shared_react_native/src/tema/theme';

import type { ApkDummy } from '@/dummy/apk-dummy';
import { useApkStore } from '@/store/apk-store';
import { useUlasanStore } from '@/store/ulasan-store';

const BarisApk = memo(function BarisApk({
  item,
  padaTekan,
}: {
  item: ApkDummy;
  padaTekan?: () => void;
}) {
  const { id, logo, nama, subnama, ukuran } = item;
  const hitungRataRataBintangBerdasarkanIdApk = useUlasanStore(
    (state) => state.hitungRataRataBintangBerdasarkanIdApk
  );
  const rataRataBintang = hitungRataRataBintangBerdasarkanIdApk(id);
  const rataRataBintangTeks = rataRataBintang.toFixed(1).replace('.', ',');
  log.info({ nama, rataRataBintangTeks });

  const tanganiTekan = () => {
    log.info({ nama });
    log.info({ id });
    router.push({ pathname: '/detail-apk', params: { id } });
    padaTekan?.();
  };

  return (
    <TouchableOpacity onPress={tanganiTekan} style={styles.tombol}>
      <Image source={logo} style={styles.logo} />
      <Column style={{ gap: Spacing.half }}>
        <ThemedText style={styles.nama}>{nama}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {subnama}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {rataRataBintangTeks} {ukuran}
        </ThemedText>
      </Column>
    </TouchableOpacity>
  );
});

export default function Index() {
  const daftarApk = useApkStore((state) => state.daftarApk);
  const jumlahDaftarApk = daftarApk.length;
  log.info({ jumlahDaftarApk });

  return (
    <SafeArea edgesBottom={false} edgesTop={true}>
      <Column style={{ flex: 1, paddingHorizontal: Spacing.one }}>
        <LegendList
          style={{ flex: 1 }}
          data={daftarApk}
          keyExtractor={(apk) => apk.id}
          recycleItems
          estimatedItemSize={80}
          renderItem={({ item }) => <BarisApk item={item} />}
          ItemSeparatorComponent={() => <SizedBox height={Spacing.one} />}
        />
      </Column>
    </SafeArea>
  );
}

const styles = StyleSheet.create({
  tombol: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: Spacing.two,
  },
  logo: {
    borderRadius: Spacing.two,
    height: 64,
    width: 64,
  },
  nama: {
    fontSize: 20,
    lineHeight: 28,
  },
});
