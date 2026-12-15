import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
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
import { Ionicons } from '@expo/vector-icons';

export default function DetailApk() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { ambilApkBerdasarkanId } = useApkStore();
  const tema = useTheme();
  log.info({ id });
  const apk = id === undefined ? undefined : ambilApkBerdasarkanId(id);
  log.info({ id, apk });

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
          style={[
            styles.tombolInstall,
            { backgroundColor: tema.backgroundSelected },
          ]}
        >
          <Ionicons name='in'/>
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
    justifyContent: 'center',
    paddingHorizontal: Spacing.five,
    paddingVertical: Spacing.three,
  },
});
