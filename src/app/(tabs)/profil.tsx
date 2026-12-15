import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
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

// Ikon dekoratif untuk baris yang dapat ditekan; label aksesibilitasnya
// sudah disampaikan oleh Pressable induk, jadi ikon disembunyikan dari
// pembaca layar agar tidak diumumkan dua kali.
function IkonLanjut() {
  const tema = useTheme();

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Ionicons name="chevron-forward" size={24} color={tema.textSecondary} />
    </View>
  );
}

export default function Profil() {
  const tema = useTheme();
  const daftarPengguna = usePenggunaStore((state) => state.daftarPengguna);
  const pengguna = daftarPengguna.find((item) => item.id === '1');

  const judul = 'Profil';
  log.info({ judul });

  const nama = pengguna?.nama ?? 'Pengguna';
  const gambar = pengguna?.gambar;
  const inisial = nama.charAt(0);
  const labelProfil = `Ubah profil ${nama}`;
  const labelPengaturan = 'Pengaturan';

  const tanganiTekan = () => {
    log.info({ nama });
    const idPengguna = pengguna?.id;
    if (idPengguna === undefined) {
      return;
    }
    router.push({ pathname: '/detail-profil', params: { id: idPengguna } });
  };

  const tanganiTekanPengaturan = () => {
    log.info({ labelPengaturan });
    router.push({ pathname: '/pengaturan' });
  };

  return (
    <SafeArea edgesBottom={false} edgesTop={true}>
      <Column style={styles.wadah}>
        <ThemedText type="subtitle">{judul}</ThemedText>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={labelProfil}
          onPress={tanganiTekan}
          style={({ pressed }) => [
            styles.barProfil,
            { backgroundColor: tema.backgroundElement },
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
                { backgroundColor: tema.backgroundSelected },
              ]}
            >
              <ThemedText type="smallBold">{inisial}</ThemedText>
            </View>
          )}
          <Column style={styles.info}>
            <ThemedText>{nama}</ThemedText>
          </Column>
          <IkonLanjut />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={labelPengaturan}
          onPress={tanganiTekanPengaturan}
          style={({ pressed }) => [
            styles.barPengaturan,
            pressed ? styles.barPengaturanDitekan : undefined,
          ]}
        >
          <Ionicons name="settings" size={24} color={tema.textSecondary} />
          <ThemedText style={styles.teksPengaturan}>
            {labelPengaturan}
          </ThemedText>
          <IkonLanjut />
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
    borderRadius: Spacing.four,
    flexDirection: 'row',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
  },
  barProfilDitekan: {
    opacity: 0.7,
  },
  barPengaturan: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: Spacing.two,
    minHeight: 44,
  },
  barPengaturanDitekan: {
    opacity: 0.7,
  },
  teksPengaturan: {
    flex: 1,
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
