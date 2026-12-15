import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, StyleSheet } from 'react-native';

import { AppBar, SafeArea } from '../../shared_react_native/src/componen';
import { log } from '../../shared_react_native/src/log/logger';
import { Spacing } from '../../shared_react_native/src/tema/theme';
import { useTheme } from '../../shared_react_native/src/tema/use-theme';

import { useApkStore } from '@/store/apk-store';

export default function DetailApkPengembang() {
  const tema = useTheme();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const ambilApkBerdasarkanId = useApkStore((s) => s.ambilApkBerdasarkanId);

  log.info({ id });
  const apk = id === undefined ? undefined : ambilApkBerdasarkanId(id);
  const punyaApk = apk !== undefined;
  log.info({ id, punyaApk });

  const tanganiEdit = () => {
    const idApk = apk?.id;
    log.info({ idApk });
    if (idApk === undefined) {
      return;
    }
    router.push({ pathname: '/form-apk', params: { id: idApk } });
  };

  return (
    <SafeArea edgesTop={false}>
      <AppBar
        onKembali={() => router.back()}
        judul="Detail APK Pengembang"
        aksiKanan={
          punyaApk ? (
            <Pressable onPress={tanganiEdit} style={styles.tombolUbah}>
              <Ionicons name="pencil" size={24} color={tema.text} />
            </Pressable>
          ) : undefined
        }
      />
      <ScrollView contentContainerStyle={styles.isiGulir}>
        <Image
          source={apk?.logo}
          contentFit="cover"
          accessibilityLabel={apk?.nama}
          style={[styles.logo, { backgroundColor: tema.backgroundElement }]}
        />
      </ScrollView>
    </SafeArea>
  );
}

const styles = StyleSheet.create({
  isiGulir: {
    alignItems: 'center',
    padding: Spacing.four,
  },
  logo: {
    aspectRatio: 1,
    borderRadius: Spacing.five,
    height: 120,
    width: 120,
  },
  tombolUbah: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    minWidth: 44,
  },
});
