import { Image } from 'expo-image';
import { router } from 'expo-router';
import { memo } from 'react';
import { StyleSheet, Pressable } from 'react-native';

import {
  Column,
  Row,
  ThemedText,
} from '../../shared_react_native/src/componen';
import { log } from '../../shared_react_native/src/log/logger';
import { Spacing } from '../../shared_react_native/src/tema/theme';
import { useTheme } from '../../shared_react_native/src/tema/use-theme';

import { LabelBintang } from '@/components/label-bintang';
import type { ApkDummy } from '@/dummy/apk-dummy';
import type { UlasanDummy } from '@/dummy/ulasan-dummy';

export function buatPetaRataRataBintang(
  daftarApk: ApkDummy[],
  daftarUlasan: UlasanDummy[]
): Map<string, string> {
  type TotalBintangPerApk = {
    jumlahUlasan: number;
    totalBintang: number;
  };

  const totalPerApk = new Map<string, TotalBintangPerApk>();
  for (const ulasan of daftarUlasan) {
    const totalLama = totalPerApk.get(ulasan.idApk);
    const totalBaru: TotalBintangPerApk =
      totalLama === undefined
        ? { jumlahUlasan: 1, totalBintang: ulasan.bintang }
        : {
            jumlahUlasan: totalLama.jumlahUlasan + 1,
            totalBintang: totalLama.totalBintang + ulasan.bintang,
          };
    totalPerApk.set(ulasan.idApk, totalBaru);
  }

  const hasil = new Map<string, string>();
  for (const apk of daftarApk) {
    const totalApk = totalPerApk.get(apk.id);
    const jumlahUlasan = totalApk?.jumlahUlasan ?? 0;
    const totalBintang = totalApk?.totalBintang ?? 0;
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
  const tema = useTheme();
  log.info({ nama, rataRataBintangTeks });

  const tanganiTekan = () => {
    log.info({ nama });
    log.info({ id });
    router.push({ pathname: '/detail-apk', params: { id } });
    padaTekan?.();
  };

  return (
    <Pressable
      onPress={tanganiTekan}
      style={({ pressed }: { pressed: boolean }) => [
        styles.tombol,
        { backgroundColor: tema.backgroundElement },
        pressed ? styles.tombolDitekan : undefined,
      ]}
    >
      <Image source={{ uri: logo }} style={styles.logo} />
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
    </Pressable>
  );
});

const styles = StyleSheet.create({
  tombol: {
    alignItems: 'center',
    borderRadius: Spacing.four,
    flexDirection: 'row',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
  },
  tombolDitekan: {
    opacity: 0.7,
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
