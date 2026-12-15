import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { memo, useCallback, useState } from 'react';
import { StyleSheet, TouchableOpacity } from 'react-native';

import {
  AppBar,
  Column,
  Row,
  SafeArea,
  ThemedText,
} from '../../shared_react_native/src/componen';
import { log } from '../../shared_react_native/src/log/logger';
import { Spacing } from '../../shared_react_native/src/tema/theme';
import { useTheme } from '../../shared_react_native/src/tema/use-theme';

import type { ApkDummy } from '@/dummy/apk-dummy';
import { useApkStore } from '@/store/apk-store';

const BagianDetailApk = memo(function BagianDetailApk({
  logo,
  nama,
  subnama,
  unduh,
}: {
  logo: ApkDummy['logo'] | undefined;
  nama: ApkDummy['nama'] | undefined;
  subnama: ApkDummy['subnama'] | undefined;
  unduh: () => void;
}) {
  const tema = useTheme();
  log.info({ nama });

  return (
    <>
      <Row>
        <Image source={logo} style={styles.logo} />
        <Column>
          <ThemedText>{nama}</ThemedText>
          <ThemedText>{subnama}</ThemedText>
        </Column>
      </Row>
      <TouchableOpacity
        onPress={unduh}
        style={[
          styles.tombolInstall,
          { backgroundColor: tema.backgroundSelected },
        ]}
      >
        <Ionicons name="download-outline" size={20} color={tema.text} />
        <ThemedText>Install</ThemedText>
      </TouchableOpacity>
    </>
  );
});

const BagianMengunduh = memo(function BagianMengunduh({
  logo,
  nama,
  batal,
}: {
  logo: ApkDummy['logo'];
  nama: ApkDummy['nama'];
  batal: () => void;
}) {
  const tema = useTheme();
  log.info({ nama });

  return (
    <Row style={{ justifyContent: 'space-between' }}>
      <Image source={logo} style={styles.logo} />
      <Column style={{ flex: 1 }}>
        <ThemedText>{nama}</ThemedText>
        <ThemedText type="small">0% dari 1 GB</ThemedText>
      </Column>
      <TouchableOpacity
        onPress={batal}
        style={[
          styles.tombolBatal,
          { backgroundColor: tema.backgroundElement },
        ]}
      >
        <ThemedText themeColor="textSecondary">Batal</ThemedText>
      </TouchableOpacity>
    </Row>
  );
});

export default function DetailApk() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [mengunduh, setmengunduh] = useState(false);
  const { ambilApkBerdasarkanId } = useApkStore();
  log.info({ id });
  const apk = id === undefined ? undefined : ambilApkBerdasarkanId(id);
  log.info({ id, apk });

  const unduh = useCallback(() => {
    setmengunduh(true);
  }, []);

  const batal = useCallback(() => {
    setmengunduh(false);
  }, []);

  if (!apk) return <ThemedText>Apk tidak ditemukan</ThemedText>;

  return (
    <SafeArea edgesTop={false}>
      <AppBar
        onKembali={() => router.back}
        judul={<ThemedText type="subtitle">DetailApk</ThemedText>}
      />
      <Column style={{ flex: 1, paddingHorizontal: Spacing.one }}>
        {mengunduh ? (
          <BagianMengunduh logo={apk.logo} nama={apk.nama} batal={batal} />
        ) : (
          <BagianDetailApk
            logo={apk.logo}
            nama={apk.nama}
            subnama={apk.subnama}
            unduh={unduh}
          />
        )}
      </Column>
    </SafeArea>
  );
}

const styles = StyleSheet.create({
  logo: {
    width: 48,
    height: 48,
    borderRadius: Spacing.two,
  },
  tombolInstall: {
    alignItems: 'center',
    borderRadius: Spacing.four,
    flexDirection: 'row',
    gap: Spacing.two,
    justifyContent: 'center',
    paddingHorizontal: Spacing.five,
    paddingVertical: Spacing.three,
  },
  tombolBatal: {
    alignItems: 'center',
    borderRadius: Spacing.four,
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.two,
  },
});
