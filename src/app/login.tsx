import { router } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';

import {
  AppBar,
  Column,
  SafeArea,
  ThemedText,
} from '../../shared_react_native/src/componen';
import { log } from '../../shared_react_native/src/log/logger';
import { Spacing } from '../../shared_react_native/src/tema/theme';
import { useTheme } from '../../shared_react_native/src/tema/use-theme';

import { usePenggunaStore } from '@/store/pengguna-store';
import { useSesiStore } from '@/store/sesi-store';

export default function Login() {
  const tema = useTheme();
  const daftarPengguna = usePenggunaStore((state) => state.daftarPengguna);
  const masuk = useSesiStore((state) => state.masuk);

  const jumlahPengguna = daftarPengguna.length;
  log.info({ jumlahPengguna });

  const tanganiMasuk = (idPengguna: string) => {
    log.info({ idPengguna });
    masuk(idPengguna);
    router.replace('/(tabs)/profil');
  };

  return (
    <SafeArea edgesTop={false}>
      <AppBar onKembali={() => router.back()} judul="Masuk" />
      <Column style={styles.wadah}>
        <ThemedText type="small" themeColor="textSecondary">
          Pilih profil untuk melanjutkan. Tahap ini belum memakai kata sandi.
        </ThemedText>
        {daftarPengguna.map((pengguna) => {
          const labelMasuk = `Masuk sebagai ${pengguna.nama}`;
          return (
            <Pressable
              key={pengguna.id}
              accessibilityRole="button"
              accessibilityLabel={labelMasuk}
              onPress={() => tanganiMasuk(pengguna.id)}
              style={({ pressed }) => [
                styles.tombolPengguna,
                { backgroundColor: tema.backgroundElement },
                pressed ? styles.tombolPenggunaDitekan : undefined,
              ]}
            >
              <ThemedText type="smallBold">{pengguna.nama}</ThemedText>
            </Pressable>
          );
        })}
      </Column>
    </SafeArea>
  );
}

const styles = StyleSheet.create({
  wadah: {
    gap: Spacing.three,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.three,
  },
  tombolPengguna: {
    alignItems: 'center',
    borderRadius: Spacing.four,
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
  },
  tombolPenggunaDitekan: {
    opacity: 0.7,
  },
});
