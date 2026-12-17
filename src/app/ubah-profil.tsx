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

import type { PenggunaDummy } from '@/dummy/pengguna-dummy';
import { usePenggunaStore } from '@/store/pengguna-store';

function FormUbahProfil({ pengguna }: { pengguna: PenggunaDummy }) {
  const tema = useTheme();
  const [nama, setNama] = useState(pengguna.nama);
  const [gambar, setGambar] = useState(pengguna.gambar ?? '');
  const [gambarGagal, setGambarGagal] = useState(false);
  const [sedangMenyimpan, setSedangMenyimpan] = useState(false);
  const [sedangMemilihGambar, setSedangMemilihGambar] = useState(false);
  const ubahPengguna = usePenggunaStore((state) => state.ubahPengguna);
  const tampilkanGagal = useToastStore((state) => state.tampilkanGagal);

  const namaBaru = nama.trim();
  const gambarBaru = gambar;
  const punyaGambar = gambarBaru.length > 0;
  const namaBerubah = namaBaru !== pengguna.nama;
  const gambarBerubah = gambarBaru !== (pengguna.gambar ?? '');
  const adaPerubahan = namaBerubah || gambarBerubah;
  const bisaSimpan = namaBaru.length > 0 && adaPerubahan && !sedangMenyimpan;
  const pratinjauBerhasil = punyaGambar && !gambarGagal;

  const tanganiSimpan = async () => {
    log.info({ id: pengguna.id, namaBaru, punyaGambar });
    if (sedangMenyimpan || namaBaru.length === 0 || !adaPerubahan) {
      return;
    }

    setSedangMenyimpan(true);
    try {
      const perubahan: { nama: string; gambar?: string } = { nama: namaBaru };
      if (punyaGambar) {
        perubahan.gambar = gambarBaru;
      }
      await ubahPengguna(pengguna.id, perubahan);
    } catch (kesalahan) {
      const pesanKesalahan = ambilPesanKesalahan(kesalahan);
      log.error({ id: pengguna.id, pesanKesalahan });
      tampilkanGagal('Gagal menyimpan profil. Silakan coba lagi.');
      return;
    } finally {
      setSedangMenyimpan(false);
    }
    router.back();
  };

  const pilihGambarDariLokal = async () => {
    if (sedangMemilihGambar) {
      return;
    }
    setSedangMemilihGambar(true);
    try {
      const izin = await ImagePicker.requestMediaLibraryPermissionsAsync();
      const izinGaleri = izin.granted;
      if (!izinGaleri) {
        log.error({ izinGaleri });
        tampilkanGagal(
          'Izin galeri ditolak. Buka pengaturan aplikasi, izinkan akses foto, lalu coba lagi.'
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

      const uri = hasil.assets[0]?.uri;
      if (!uri) {
        log.warn({ punyaUri: false });
        tampilkanGagal('Gambar yang dipilih tidak valid. Coba lagi.');
        return;
      }

      setGambar(uri);
      setGambarGagal(false);
    } catch (kesalahan) {
      const pesanKesalahan = ambilPesanKesalahan(kesalahan);
      log.error({ pesanKesalahan });
      tampilkanGagal('Gambar tidak dapat dipilih. Coba lagi.');
    } finally {
      setSedangMemilihGambar(false);
    }
  };

  return (
    <>
      <InputTeks
        label="Nama"
        value={nama}
        onChangeText={setNama}
        placeholder="Nama pengguna"
        autoCapitalize="words"
        textContentType="name"
        autoComplete="name"
        returnKeyType="done"
        onSubmitEditing={() => {
          void tanganiSimpan();
        }}
      />
      <View style={styles.wadahGambar}>
        {pratinjauBerhasil ? (
          <View
            style={[
              styles.previewKontainer,
              { borderColor: tema.textSecondary },
            ]}
          >
            <Image
              source={{ uri: gambarBaru }}
              style={styles.previewGambar}
              contentFit="cover"
              onError={(kesalahan) => {
                const pesanKesalahan = ambilPesanKesalahan(kesalahan);
                log.warn({ pesanKesalahan });
                setGambarGagal(true);
              }}
            />
          </View>
        ) : null}
        {punyaGambar && gambarGagal ? (
          <View
            style={[
              styles.previewKontainer,
              styles.previewPesan,
              { borderColor: tema.textSecondary },
            ]}
          >
            <ThemedText type="small">Gambar tidak tersedia</ThemedText>
          </View>
        ) : null}
        <Pressable
          disabled={sedangMemilihGambar}
          onPress={pilihGambarDariLokal}
          style={({ pressed }) => [
            styles.tombolPilihGambar,
            { borderColor: tema.textSecondary },
            pressed ? styles.tombolDitekan : undefined,
            sedangMemilihGambar ? styles.tombolNonaktif : undefined,
          ]}
        >
          <Ionicons name="image-outline" size={20} color={tema.textSecondary} />
          <ThemedText type="small">
            {sedangMemilihGambar
              ? 'Membuka galeri...'
              : 'Pilih gambar dari lokal'}
          </ThemedText>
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
          !bisaSimpan ? styles.tombolSimpanNonaktif : undefined,
        ]}
      >
        <ThemedText type="smallBold">
          {sedangMenyimpan ? 'Menyimpan...' : 'Simpan'}
        </ThemedText>
      </Pressable>
    </>
  );
}

export default function UbahProfil() {
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const daftarPengguna = usePenggunaStore((state) => state.daftarPengguna);
  const sudahDimuatPengguna = usePenggunaStore(
    (state) => state.sudahDimuatPengguna
  );

  const pengguna =
    id === undefined
      ? undefined
      : daftarPengguna.find((item) => item.id === id);

  return (
    <SafeArea edgesTop={false}>
      <AppBar onKembali={() => router.back()} judul="Ubah Profil" />
      <Column style={styles.wadah}>
        {!sudahDimuatPengguna ? (
          <View style={styles.kontenerKeadaan}>
            <ThemedText>Memuat profil...</ThemedText>
          </View>
        ) : !pengguna ? (
          <View style={styles.kontenerKeadaan}>
            <ThemedText>Pengguna tidak ditemukan</ThemedText>
          </View>
        ) : (
          <FormUbahProfil key={pengguna.id} pengguna={pengguna} />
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
    paddingTop: Spacing.three,
  },
  wadahGambar: {
    gap: Spacing.two,
  },
  kontenerKeadaan: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewKontainer: {
    position: 'relative',
    width: 120,
    height: 120,
    borderRadius: Spacing.four,
    overflow: 'hidden',
    borderWidth: 1,
  },
  previewPesan: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.two,
  },
  previewGambar: {
    width: '100%',
    height: '100%',
  },
  tombolPilihGambar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    minHeight: 44,
    paddingVertical: Spacing.two,
    borderWidth: 1,
    borderRadius: Spacing.four,
    paddingHorizontal: Spacing.three,
  },
  tombolDitekan: {
    opacity: 0.7,
  },
  tombolNonaktif: {
    opacity: 0.5,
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
