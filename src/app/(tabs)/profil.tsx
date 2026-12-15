import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  Column,
  SafeArea,
  ThemedText,
} from '../../../shared_react_native/src/componen';
import { log } from '../../../shared_react_native/src/log/logger';
import { Spacing } from '../../../shared_react_native/src/tema/theme';
import { useTheme } from '../../../shared_react_native/src/tema/use-theme';

import { usePenggunaStore } from '@/store/pengguna-store';

export default function Profil() {
  const tema = useTheme();
  const daftarPengguna = usePenggunaStore((state) => state.daftarPengguna);
  const pengguna = daftarPengguna.find((item) => item.id === '1');

  const judul = 'Profil';
  const subjudul = 'Halaman profil masih kosong.';
  log.info({ judul, subjudul });

  const nama = pengguna?.nama ?? 'Pengguna';
  const gambar = pengguna?.gambar;
  const inisial = nama.charAt(0);
  const labelProfil = `Ubah profil ${nama}`;

  const tanganiTekan = () => {
    log.info({ nama });
  };

  return (
    <SafeArea edgesBottom={false} edgesTop={true}>
      <Column style={styles.wadah}>
        <ThemedText type="subtitle">{judul}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {subjudul}
        </ThemedText>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={labelProfil}
          onPress={tanganiTekan}
          style={({ pressed }) => [
            styles.barProfil,
            pressed ? styles.barProfilDitekan : undefined,
          ]}
        >
          {gambar ? (
            <Image source={gambar} style={styles.avatar} contentFit="cover" />
          ) : (
            <View
              style={[
                styles.avatar,
                styles.avatarKosong,
                { backgroundColor: tema.backgroundElement },
              ]}
            >
              <ThemedText type="smallBold">{inisial}</ThemedText>
            </View>
          )}
          <Column style={styles.info}>
            <ThemedText>{nama}</ThemedText>
          </Column>
          <Ionicons
            name="arrow-up-right-box"
            size={24}
            color={tema.textSecondary}
          />
        </Pressable>
      </Column>
    </SafeArea>
  );
}

const styles = StyleSheet.create({
  wadah: {
    flex: 1,
    gap: Spacing.two,
    paddingHorizontal: Spacing.one,
    paddingTop: Spacing.two,
  },
  barProfil: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: Spacing.two,
  },
  barProfilDitekan: {
    opacity: 0.7,
  },
  avatar: {
    borderRadius: 24,
    height: 48,
    width: 48,
  },
  avatarKosong: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: {
    flex: 1,
  },
});
