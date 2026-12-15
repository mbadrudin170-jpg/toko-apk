import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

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

export default function DetailProfil() {
  const tema = useTheme();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const daftarPengguna = usePenggunaStore((state) => state.daftarPengguna);

  const pengguna =
    id === undefined
      ? undefined
      : daftarPengguna.find((item) => item.id === id);
  const punyaPengguna = pengguna !== undefined;
  log.info({ id, punyaPengguna });

  const nama = pengguna?.nama ?? 'Pengguna';
  const gambar = pengguna?.gambar;
  const inisial = nama.charAt(0);
  const labelGambar = `Foto profil ${nama}`;
  const labelUbahProfil = `Ubah profil ${nama}`;
  const bolehTambahApk = pengguna?.bolehTambahApk === true;
  const teksIzin = bolehTambahApk
    ? 'Boleh menambah APK'
    : 'Tidak boleh menambah APK';
  const labelKelolaAplikasi = 'Kelola Aplikasi';
  const labelTambahApk = 'Tambah APK';

  const tanganiEdit = () => {
    const idPengguna = pengguna?.id;
    log.info({ idPengguna });
    if (idPengguna === undefined) {
      return;
    }
    router.push({ pathname: '/ubah-profil', params: { id: idPengguna } });
  };

  const tanganiTambahApk = () => {
    const idPengguna = pengguna?.id;
    log.info({ idPengguna, bolehTambahApk });
    if (idPengguna === undefined || !bolehTambahApk) {
      return;
    }
    router.push({ pathname: '/tambah-apk', params: { id: idPengguna } });
  };

  return (
    <SafeArea edgesTop={false}>
      <AppBar
        onKembali={() => router.back()}
        judul="Detail Profil"
        aksiKanan={
          pengguna ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={labelUbahProfil}
              onPress={tanganiEdit}
              style={styles.tombolUbah}
            >
              <Ionicons name="pencil" size={24} color={tema.text} />
            </Pressable>
          ) : undefined
        }
      />
      {pengguna ? (
        <Column style={styles.wadah}>
          {gambar ? (
            <Image
              source={gambar}
              style={styles.avatar}
              contentFit="cover"
              accessibilityLabel={labelGambar}
            />
          ) : (
            <View
              style={[
                styles.avatar,
                styles.avatarKosong,
                { backgroundColor: tema.backgroundSelected },
              ]}
            >
              <ThemedText type="subtitle">{inisial}</ThemedText>
            </View>
          )}
          <ThemedText type="subtitle">{nama}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {teksIzin}
          </ThemedText>
          {bolehTambahApk ? (
            <>
              <ThemedText type="smallBold">{labelKelolaAplikasi}</ThemedText>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={labelTambahApk}
                onPress={tanganiTambahApk}
                style={({ pressed }) => [
                  styles.tombolTambahApk,
                  { backgroundColor: tema.backgroundElement },
                  pressed ? styles.tombolTambahApkDitekan : undefined,
                ]}
              >
                <Ionicons name="add" size={20} color={tema.text} />
                <ThemedText type="smallBold">{labelTambahApk}</ThemedText>
              </Pressable>
            </>
          ) : null}
        </Column>
      ) : (
        <Column style={styles.wadah}>
          <ThemedText>Pengguna tidak ditemukan</ThemedText>
        </Column>
      )}
    </SafeArea>
  );
}

const styles = StyleSheet.create({
  wadah: {
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.three,
  },
  avatar: {
    borderRadius: 48,
    height: 96,
    width: 96,
  },
  avatarKosong: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  tombolUbah: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    minWidth: 44,
  },
  tombolTambahApk: {
    alignItems: 'center',
    borderRadius: Spacing.four,
    flexDirection: 'row',
    gap: Spacing.two,
    justifyContent: 'center',
    minHeight: 44,
  },
  tombolTambahApkDitekan: {
    opacity: 0.7,
  },
});
