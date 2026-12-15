import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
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

import { useApkStore } from '@/store/apk-store';

export default function DetailApk() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [mengunduh, setmengunduh] = useState(false);
  const { ambilApkBerdasarkanId } = useApkStore();
  const tema = useTheme();
  log.info({ id });
  const apk = id === undefined ? undefined : ambilApkBerdasarkanId(id);
  log.info({ id, apk });

  const unduh = useCallback(() => {
    setmengunduh(true);
  }, []);

  const batal = useCallback(() => {
    setmengunduh(false);
  }, []);
  return (
    <SafeArea edgesTop={false}>
      <AppBar
        onKembali={() => router.back}
        judul={<ThemedText type="subtitle">DetailApk</ThemedText>}
      />
      <Column style={{ flex: 1, paddingHorizontal: Spacing.one }}>
        <Row>
          <Image source={apk?.logo} style={styles.logo} />
          <Column>
            <ThemedText>{apk?.nama}</ThemedText>
            <ThemedText>{apk?.subnama}</ThemedText>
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
});
