import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import {
  AppBar,
  Column,
  InputTeks,
  SafeArea,
  ThemedText,
  useToastStore,
} from '../../shared_react_native/src/componen';
import {
  ambilPesanKesalahan,
  log,
} from '../../shared_react_native/src/log/logger';
import { Spacing } from '../../shared_react_native/src/tema/theme';
import { useTheme } from '../../shared_react_native/src/tema/use-theme';

import { usePenggunaStore } from '@/store/pengguna-store';

export default function UbahProfil() {
  const tema = useTheme();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const daftarPengguna = usePenggunaStore((state) => state.daftarPengguna);
  const ubahPengguna = usePenggunaStore((state) => state.ubahPengguna);
  const tampilkanGagal = useToastStore((state) => state.tampilkanGagal);

  const pengguna =
    id === undefined
      ? undefined
      : daftarPengguna.find((item) => item.id === id);
  const punyaPengguna = pengguna !== undefined;

  const [nama, setNama] = useState(pengguna?.nama ?? '');
  const [gambar, setGambar] = useState(pengguna?.gambar ?? '');

  const namaBaru = nama.trim();
  const bisaSimpan = punyaPengguna && namaBaru.length > 0;
  const labelSimpan = 'Simpan perubahan profil';

  const tanganiSimpan = async () => {
    const gambarBaru = gambar.trim();
    const punyaGambar = gambarBaru.length > 0;
    log.info({ id, namaBaru, punyaGambar });
    if (id === undefined || !punyaPengguna || namaBaru.length === 0) {
      return;
    }
    try {
      await ubahPengguna(id, {
        nama: namaBaru,
        gambar: punyaGambar ? gambarBaru : undefined,
      });
    } catch (kesalahan) {
      const pesanKesalahan = ambilPesanKesalahan(kesalahan);
      log.error({ id, pesanKesalahan });
      tampilkanGagal('Gagal menyimpan profil. Silakan coba lagi.');
      return;
    }
    router.back();
  };

  return (
    <SafeArea edgesTop={false}>
      <AppBar onKembali={() => router.back()} judul="Ubah Profil" />
      {pengguna ? (
        <Column style={styles.wadah}>
          <InputTeks
            label="Nama"
            value={nama}
            onChangeText={setNama}
            placeholder="Nama pengguna"
          />
          <InputTeks
            label="URL gambar (opsional)"
            value={gambar}
            onChangeText={setGambar}
            placeholder="https://example.com/gambar.jpg"
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={labelSimpan}
            accessibilityState={{ disabled: !bisaSimpan }}
            disabled={!bisaSimpan}
            onPress={() => {
              void tanganiSimpan();
            }}
            style={({ pressed }) => [
              styles.tombolSimpan,
              { backgroundColor: tema.backgroundElement },
              pressed ? styles.tombolSimpanDitekan : undefined,
              bisaSimpan ? undefined : styles.tombolSimpanNonaktif,
            ]}
          >
            <ThemedText type="smallBold">Simpan</ThemedText>
          </Pressable>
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
    gap: Spacing.three,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.three,
  },
  tombolSimpan: {
    alignItems: 'center',
    borderRadius: Spacing.four,
    justifyContent: 'center',
    minHeight: 44,
  },
  tombolSimpanDitekan: {
    opacity: 0.7,
  },
  tombolSimpanNonaktif: {
    opacity: 0.5,
  },
});
