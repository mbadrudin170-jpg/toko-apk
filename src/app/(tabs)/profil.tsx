import { Ionicons } from '@expo/vector-icons';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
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
import {
  ambilPesanKesalahan,
  log,
} from '../../../shared_react_native/src/log/logger';
import { Spacing } from '../../../shared_react_native/src/tema/theme';
import { useTheme } from '../../../shared_react_native/src/tema/use-theme';

import { klienSupabase } from '@/lib/supabase';
import { usePenggunaStore } from '@/store/pengguna-store';
import { useSesiStore } from '@/store/sesi-store';

// Warna aksi berisiko, sama dengan gaya destruktif pada dialog konfirmasi
// keluar di bawah, agar tombol Keluar dapat dibedakan tanpa warna latar.
const WARNA_BERISIKO = '#FF3B30';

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
  const labelKeluar = 'Keluar';
  const labelPengaturan = 'Pengaturan';
  const labelDummy = 'Dummy';
  const judulKonfirmasiKeluar = 'Keluar dari aplikasi?';
  const pesanKonfirmasiKeluar = 'Anda akan keluar dari akun ini.';
  const subJudulProfil =
    pengguna !== undefined
      ? 'Ketuk untuk mengubah profil'
      : sudahMasuk
        ? 'Data profil tidak ditemukan'
        : 'Masuk untuk mengelola profil dan APK Anda';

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

  const tanganiKonfirmasiKeluar = async () => {
    log.info({ idPenggunaMasuk });
    setKonfirmasiKeluarTerlihat(false);
    try {
      await GoogleSignin.signOut();
    } catch (kesalahan) {
      const pesanKesalahan = ambilPesanKesalahan(kesalahan);
      log.error({ pesanKesalahan });
    }
    if (klienSupabase !== null) {
      const hasilKeluar = await klienSupabase.auth.signOut();
      const adaGalatKeluar = hasilKeluar.error !== null;
      log.info({ adaGalatKeluar });
      if (adaGalatKeluar) {
        const pesanKesalahan = ambilPesanKesalahan(hasilKeluar.error);
        log.error({ pesanKesalahan });
      }
    }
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

  const tanganiTekanDummy = () => {
    log.info({ labelDummy });
    router.push({ pathname: '/dummy' });
  };

  return (
    <SafeArea edgesBottom={false} edgesTop={true}>
      <Column style={styles.wadah}>
        <ThemedText type="subtitle">{judul}</ThemedText>
        <Pressable
          onPress={tanganiTekan}
          style={({ pressed }) => [
            styles.barProfil,
            { backgroundColor: tema.backgroundElement },
            pressed ? styles.barisDitekan : undefined,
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
            <ThemedText type="small" themeColor="textSecondary">
              {subJudulProfil}
            </ThemedText>
          </Column>
          <IkonLanjut />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={tanganiTekanPengaturan}
          style={({ pressed }) => [
            styles.barAksi,
            { backgroundColor: tema.backgroundElement },
            pressed ? styles.barisDitekan : undefined,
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
              styles.barAksi,
              { backgroundColor: tema.backgroundElement },
              pressed ? styles.barisDitekan : undefined,
            ]}
          >
            <Ionicons name="log-out-outline" size={24} color={WARNA_BERISIKO} />
            <ThemedText style={styles.teksKeluar}>{labelKeluar}</ThemedText>
          </Pressable>
        ) : null}
        <Pressable
          accessibilityRole="button"
          onPress={tanganiTekanDummy}
          style={({ pressed }) => [
            styles.barAksi,
            { backgroundColor: tema.backgroundElement },
            pressed ? styles.barisDitekan : undefined,
          ]}
        >
          <Ionicons name="flask-outline" size={24} color={tema.textSecondary} />
          <ThemedText style={styles.teksDummy}>{labelDummy}</ThemedText>
          <IkonLanjut />
        </Pressable>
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
            padaTekan: () => {
              void tanganiKonfirmasiKeluar();
            },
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
    gap: Spacing.three,
    paddingHorizontal: Spacing.three,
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
  barisDitekan: {
    opacity: 0.7,
  },
  barAksi: {
    alignItems: 'center',
    borderRadius: Spacing.four,
    flexDirection: 'row',
    gap: Spacing.two,
    minHeight: 48,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
  },
  teksPengaturan: {
    flex: 1,
  },
  teksDummy: {
    flex: 1,
  },
  teksKeluar: {
    color: WARNA_BERISIKO,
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
