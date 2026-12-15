import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  Column,
  DialogKonfirmasi,
  SafeArea,
  ThemedText,
} from '../../../shared_react_native/src/componen';
import { log } from '../../../shared_react_native/src/log/logger';
import { Spacing } from '../../../shared_react_native/src/tema/theme';
import { useTheme } from '../../../shared_react_native/src/tema/use-theme';

import { usePenggunaStore } from '@/store/pengguna-store';
import { useSesiStore } from '@/store/sesi-store';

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
  const [konfirmasiKeluarTerlihat, setKonfirmasiKeluarTerlihat] =
    useState(false);
  const tema = useTheme();
  const daftarPengguna = usePenggunaStore((state) => state.daftarPengguna);
  const idPenggunaMasuk = useSesiStore((state) => state.idPenggunaMasuk);
  const keluar = useSesiStore((state) => state.keluar);
  const sudahMasuk = idPenggunaMasuk !== undefined;
  const pengguna = sudahMasuk
    ? daftarPengguna.find((item) => item.id === idPenggunaMasuk)
    : undefined;

  const judul = 'Profil';
  log.info({ judul });

  const nama = pengguna?.nama ?? 'Pengguna';
  const gambar = pengguna?.gambar;
  const inisial = nama.charAt(0);
  const labelProfil = sudahMasuk ? `Ubah profil ${nama}` : 'Masuk';
  const labelKeluar = 'Keluar';
  const labelPengaturan = 'Pengaturan';
  const judulKonfirmasiKeluar = 'Keluar dari aplikasi?';
  const pesanKonfirmasiKeluar = 'Anda akan keluar dari akun ini.';

  const tanganiTekan = () => {
    const punyaPenggunaMasuk = pengguna !== undefined;
    log.info({ nama, sudahMasuk, punyaPenggunaMasuk });
    if (!sudahMasuk) {
      router.push('/login');
      return;
    }
    const idPengguna = pengguna?.id;
    if (idPengguna === undefined) {
      return;
    }
    router.push({ pathname: '/detail-profil', params: { id: idPengguna } });
  };

  const tanganiKeluar = () => {
    log.info({ idPenggunaMasuk });
    setKonfirmasiKeluarTerlihat(true);
  };

  const tanganiKonfirmasiKeluar = () => {
    log.info({ idPenggunaMasuk });
    setKonfirmasiKeluarTerlihat(false);
    keluar();
  };

  const tanganiTutupKonfirmasiKeluar = () => {
    log.info({ idPenggunaMasuk });
    setKonfirmasiKeluarTerlihat(false);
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
            <ThemedText>{sudahMasuk ? nama : 'Masuk'}</ThemedText>
            {sudahMasuk ? null : (
              <ThemedText type="small" themeColor="textSecondary">
                Masuk untuk mengelola profil dan APK Anda
              </ThemedText>
            )}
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
        {sudahMasuk ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={labelKeluar}
            onPress={tanganiKeluar}
            style={({ pressed }) => [
              styles.barKeluar,
              pressed ? styles.barProfilDitekan : undefined,
            ]}
          >
            <Ionicons
              name="log-out-outline"
              size={24}
              color={tema.textSecondary}
            />
            <ThemedText style={styles.teksPengaturan}>{labelKeluar}</ThemedText>
          </Pressable>
        ) : null}
        <DialogKonfirmasi
          terlihat={konfirmasiKeluarTerlihat}
          judul={judulKonfirmasiKeluar}
          pesan={pesanKonfirmasiKeluar}
          tombolBatal={{
            teks: 'Batal',
            padaTekan: tanganiTutupKonfirmasiKeluar,
          }}
          tombolBaik={{
            teks: labelKeluar,
            padaTekan: tanganiKonfirmasiKeluar,
            gaya: 'destructive',
          }}
          padaTutup={tanganiTutupKonfirmasiKeluar}
        />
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
  barKeluar: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: Spacing.two,
    minHeight: 44,
    paddingHorizontal: Spacing.three,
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
