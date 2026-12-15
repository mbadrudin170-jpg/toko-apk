import { Ionicons } from '@expo/vector-icons';
import { LegendList } from '@legendapp/list/react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { memo, useMemo } from 'react';
import { StyleSheet, TouchableOpacity } from 'react-native';

import {
  Column,
  Row,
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
  rataRataBintangTeks,
  padaTekan,
}: {
  item: ApkDummy;
  rataRataBintangTeks: string;
  padaTekan?: () => void;
}) {
  const { id, logo, nama, subnama, ukuran, tipeUkuran } = item;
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
        <Row style={{ alignItems: 'center', gap: Spacing.two }}>
          <Row
            style={{
              justifyContent: 'center',
              alignItems: 'center',
              gap: Spacing.half,
            }}
          >
            <ThemedText> {rataRataBintangTeks}</ThemedText>
            <Ionicons name="star" size={12} />
          </Row>
          <ThemedText type="small" themeColor="textSecondary">
            {ukuran} {tipeUkuran}
          </ThemedText>
        </Row>
      </Column>
    </TouchableOpacity>
  );
});

export default function Index() {
  const daftarApk = useApkStore((state) => state.daftarApk);
  const daftarUlasan = useUlasanStore((state) => state.daftarUlasan);
  const rataRataBintangPerApk = useMemo(() => {
    const hasil = new Map<string, string>();
    for (const apk of daftarApk) {
      const ulasanApk = daftarUlasan.filter((item) => item.idApk === apk.id);
      const jumlahUlasan = ulasanApk.length;
      const totalBintang = ulasanApk.reduce(
        (total, item) => total + item.bintang,
        0
      );
      const rataRataBintang =
        jumlahUlasan === 0 ? 0 : totalBintang / jumlahUlasan;
      const rataRataBintangTeks = rataRataBintang.toFixed(1).replace('.', ',');
      hasil.set(apk.id, rataRataBintangTeks);
    }
    return hasil;
  }, [daftarApk, daftarUlasan]);
  const jumlahDaftarApk = daftarApk.length;
  log.info({ jumlahDaftarApk, jumlahRataRata: rataRataBintangPerApk.size });

  return (
    <SafeArea edgesBottom={false} edgesTop={true}>
      <Column style={{ flex: 1, paddingHorizontal: Spacing.one }}>
        <LegendList
          style={{ flex: 1 }}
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
