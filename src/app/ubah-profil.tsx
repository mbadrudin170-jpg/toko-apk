import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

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

  const pilihGambarDariLokal = async () => {
    try {
      const izin = await ImagePicker.requestMediaLibraryPermissionsAsync();
      const izinGaleri = izin.granted;
      if (!izinGaleri) {
        log.error({ izinGaleri });
        tampilkanGagal(
          'Izin galeri ditolak. Beri izin akses foto lalu coba lagi.'
        );
        return;
      }

      log.info({ izinGaleri });
      const hasil = await ImagePicker.launchImageLibraryAsync({
        allowsEditing: false,
        allowsMultipleSelection: false,
        mediaTypes: ['images'],
      });
      const dibatalkan = hasil.canceled;
      log.info({ dibatalkan });
      if (dibatalkan) {
        return;
      }
      if (hasil.assets.length > 0) {
        setGambar(hasil.assets[0].uri);
      }
    } catch (e) {
      const pesanKesalahan = ambilPesanKesalahan(e);
      log.error({ pesanKesalahan });
      tampilkanGagal('Gambar tidak dapat dipilih. Coba lagi.');
    }
  };

  return (
    <SafeArea edgesTop={false}>
      <AppBar onKembali={() => router.back()} judul="Ubah Profil" />
      <Column style={styles.wadah}>
        {pengguna ? (
          <>
            <InputTeks
              label="Nama"
              value={nama}
              onChangeText={setNama}
              placeholder="Nama pengguna"
            />
            <View style={styles.wadahGambar}>
              {gambar.length > 0 ? (
                <View
                  style={[
                    styles.previewKontainer,
                    { borderColor: tema.textSecondary },
                  ]}
                >
                  <Image
                    source={{ uri: gambar }}
                    style={styles.previewGambar}
                    contentFit="cover"
                  />
                  <Pressable
                    onPress={() => {
                      setGambar('');
                    }}
                    style={styles.tombolHapusGambar}
                  >
                    <Ionicons name="close" color={'#fff'} size={12} />
                  </Pressable>
                </View>
              ) : null}
              <Pressable
                onPress={pilihGambarDariLokal}
                style={[
                  styles.tombolPilihGambar,
                  { borderColor: tema.textSecondary },
                ]}
              >
                <Ionicons
                  name="image-outline"
                  size={20}
                  color={tema.textSecondary}
                />
                <ThemedText type="small">Pilih gambar dari lokal</ThemedText>
              </Pressable>
            </View>
            <Pressable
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
          </>
        ) : (
          <ThemedText>Pengguna tidak ditemukan</ThemedText>
        )}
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
  wadahGambar: {
    gap: Spacing.two,
  },
  previewKontainer: {
    position: 'relative',
    width: 120,
    height: 120,
    borderRadius: Spacing.four,
    overflow: 'hidden',
    borderWidth: 1,
  },
  previewGambar: {
    width: '100%',
    height: '100%',
  },
  tombolHapusGambar: {
    position: 'absolute',
    top: Spacing.one,
    right: Spacing.one,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    paddingHorizontal: Spacing.one,
    paddingVertical: Spacing.half,
    borderRadius: Spacing.two,
  },
  tombolPilihGambar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    paddingVertical: Spacing.two,
    borderWidth: 1,
    borderRadius: Spacing.four,
    paddingHorizontal: Spacing.three,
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
