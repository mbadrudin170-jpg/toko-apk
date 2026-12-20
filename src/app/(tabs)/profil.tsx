import { Ionicons } from '@expo/vector-icons';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useCallback, useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  Column,
  SafeArea,
  ThemedText,
  useDialogKonfirmasiStore,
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

const JUDUL_KONFIRMASI_KELUAR = 'Keluar dari aplikasi?';
const PESAN_KONFIRMASI_KELUAR = 'Anda akan keluar dari akun ini.';

// Ikon dekoratif untuk baris yang dapat ditekan; label aksesibilitasnya
// sudah disampaikan oleh Pressable induk.
function IkonLanjut() {
  const tema = useTheme();

  return (
    <Ionicons
      name="chevron-forward"
      size={24}
      color={tema.textSecondary}
      accessible={false}
    />
  );
}

export default function Profil() {
  const tema = useTheme();
  const daftarPengguna = usePenggunaStore((state) => state.daftarPengguna);
  const idPenggunaMasuk = useSesiStore((state) => state.idPenggunaMasuk);
  const keluar = useSesiStore((state) => state.keluar);
  const tampilkanKonfirmasi = useDialogKonfirmasiStore(
    (state) => state.tampilkanKonfirmasi
  );
  const tutupKonfirmasi = useDialogKonfirmasiStore(
    (state) => state.tutupKonfirmasi
  );

  const sudahMasuk = idPenggunaMasuk !== undefined;
  const pengguna = useMemo(() => {
    if (!sudahMasuk) {
      return undefined;
    }
    return daftarPengguna.find((item) => item.id === idPenggunaMasuk);
  }, [daftarPengguna, idPenggunaMasuk, sudahMasuk]);

  const nama = pengguna?.nama ?? 'Pengguna';
  const gambar = pengguna?.gambar;
  const inisial = nama.charAt(0);

  const subJudulProfil =
    pengguna !== undefined
      ? 'Ketuk untuk mengubah profil'
      : sudahMasuk
        ? 'Data profil tidak ditemukan'
        : 'Masuk untuk mengelola profil dan APK Anda';

  const tanganiTekan = useCallback(() => {
    if (!sudahMasuk) {
      router.push('/login');
      return;
    }
    const idPengguna = pengguna?.id;
    if (idPengguna === undefined) {
      return;
    }
    router.push({ pathname: '/detail-profil', params: { id: idPengguna } });
  }, [sudahMasuk, pengguna]);

  const tanganiKonfirmasiKeluar = useCallback(async () => {
    try {
      await GoogleSignin.signOut();
    } catch (kesalahan) {
      const pesanKesalahan = ambilPesanKesalahan(kesalahan);
      log.warn({ pesanKesalahan });
    }
    if (klienSupabase !== null) {
      const hasilKeluar = await klienSupabase.auth.signOut();
      const adaGalatKeluar = hasilKeluar.error !== null;
      if (adaGalatKeluar) {
        const pesanKesalahan = ambilPesanKesalahan(hasilKeluar.error);
        log.error({ pesanKesalahan });
      }
    }
    keluar();
  }, [keluar]);

  const tanganiKeluar = useCallback(() => {
    tampilkanKonfirmasi({
      judul: JUDUL_KONFIRMASI_KELUAR,
      pesan: PESAN_KONFIRMASI_KELUAR,
      tombolBatal: { teks: 'Batal' },
      tombolBaik: {
        teks: 'Keluar',
        gaya: 'destructive',
        padaTekan: () => {
          tutupKonfirmasi();
          void tanganiKonfirmasiKeluar();
        },
      },
    });
  }, [tampilkanKonfirmasi, tutupKonfirmasi, tanganiKonfirmasiKeluar]);

  const tanganiTekanPengaturan = useCallback(() => {
    router.push({ pathname: '/pengaturan' });
  }, []);

  const tanganiTekanDummy = useCallback(() => {
    router.push({ pathname: '/dummy' });
  }, []);

  return (
    <SafeArea edgesBottom={false} edgesTop={true}>
      <Column style={styles.wadah}>
        <ThemedText type="subtitle">Profil</ThemedText>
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
          onPress={tanganiTekanPengaturan}
          style={({ pressed }) => [
            styles.barAksi,
            { backgroundColor: tema.backgroundElement },
            pressed ? styles.barisDitekan : undefined,
          ]}
        >
          <Ionicons
            name="settings"
            size={24}
            color={tema.textSecondary}
            accessible={false}
          />
          <ThemedText style={styles.teksAksi}>Pengaturan</ThemedText>
          <IkonLanjut />
        </Pressable>
        <Pressable
          onPress={() => router.push('/pembaruan-apk')}
          style={({ pressed }) => [
            styles.barAksi,
            { backgroundColor: tema.backgroundElement },
            pressed ? styles.barisDitekan : undefined,
          ]}
        >
          <Ionicons
            name="settings" // ubah icon nya
            size={24}
            color={tema.textSecondary}
            accessible={false}
          />
          <ThemedText style={styles.teksAksi}>Apk Terinstall</ThemedText>
          <IkonLanjut />
        </Pressable>
        {sudahMasuk ? (
          <Pressable
            onPress={tanganiKeluar}
            style={({ pressed }) => [
              styles.barAksi,
              { backgroundColor: tema.backgroundElement },
              pressed ? styles.barisDitekan : undefined,
            ]}
          >
            <Ionicons
              name="log-out-outline"
              size={24}
              color={WARNA_BERISIKO}
              accessible={false}
            />
            <ThemedText style={[styles.teksAksi, styles.teksKeluar]}>
              Keluar
            </ThemedText>
          </Pressable>
        ) : null}
        {__DEV__ && (
          <Pressable
            onPress={tanganiTekanDummy}
            style={({ pressed }) => [
              styles.barAksi,
              { backgroundColor: tema.backgroundElement },
              pressed ? styles.barisDitekan : undefined,
            ]}
          >
            <Ionicons
              name="flask-outline"
              size={24}
              color={tema.textSecondary}
              accessible={false}
            />
            <ThemedText style={styles.teksAksi}>Dummy</ThemedText>
            <IkonLanjut />
          </Pressable>
        )}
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
  teksAksi: {
    flex: 1,
  },
  teksKeluar: {
    color: WARNA_BERISIKO,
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
