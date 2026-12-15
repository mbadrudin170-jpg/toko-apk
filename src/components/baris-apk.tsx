import { Image } from 'expo-image';
import { router } from 'expo-router';
import { memo } from 'react';
import { StyleSheet, TouchableOpacity } from 'react-native';

import {
  Column,
  Row,
  ThemedText,
} from '../../shared_react_native/src/componen';
import { log } from '../../shared_react_native/src/log/logger';
import { Spacing } from '../../shared_react_native/src/tema/theme';

import { LabelBintang } from '@/components/label-bintang';
import type { ApkDummy } from '@/dummy/apk-dummy';
import type { UlasanDummy } from '@/dummy/ulasan-dummy';

export function buatPetaRataRataBintang(
  daftarApk: ApkDummy[],
  daftarUlasan: UlasanDummy[]
): Map<string, string> {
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
}

export const BarisApk = memo(function BarisApk({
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
    <TouchableOpacity
      onPress={tanganiTekan}
      style={styles.tombol}
      accessibilityRole="button"
      accessibilityLabel={`Lihat detail ${nama}`}
    >
      <Image source={logo} style={styles.logo} />
      <Column style={{ gap: Spacing.half }}>
        <ThemedText style={styles.nama}>{nama}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {subnama}
        </ThemedText>
        <Row style={{ alignItems: 'center', gap: Spacing.two }}>
          <LabelBintang rataRataBintangTeks={rataRataBintangTeks} />
          <ThemedText type="small" themeColor="textSecondary">
            {ukuran} {tipeUkuran}
          </ThemedText>
        </Row>
      </Column>
    </TouchableOpacity>
  );
});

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
