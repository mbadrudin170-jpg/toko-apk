import { Ionicons } from '@expo/vector-icons';
import { LegendList } from '@legendapp/list/react-native';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  AppBar,
  Column,
  SafeArea,
  SizedBox,
  ThemedText,
} from '../../shared_react_native/src/componen';
import { log } from '../../shared_react_native/src/log/logger';
import { Spacing } from '../../shared_react_native/src/tema/theme';
import { useTheme } from '../../shared_react_native/src/tema/use-theme';

import type { ApkDummy } from '@/dummy/apk-dummy';
import { useApkStore } from '@/store/apk-store';
import { usePenggunaStore } from '@/store/pengguna-store';

const BarisAplikasiProfil = memo(function BarisAplikasiProfil({
  item,
}: {
  item: ApkDummy;
}) {
  const { id, logo, nama, subnama, ukuran, tipeUkuran } = item;
  const tema = useTheme();
  const punyaSubnama = subnama.length > 0;

  const tanganiTekan = () => {
    log.info({ id });
    router.push({ pathname: '/detail-apk-pengembang', params: { id } });
  };

  return (
    <Pressable
      onPress={tanganiTekan}
      style={({ pressed }) => [
        styles.barisAplikasi,
        { backgroundColor: tema.backgroundElement },
        pressed ? styles.barisDitekan : undefined,
      ]}
    >
      <Image
        source={{ uri: logo }}
        style={styles.logoAplikasi}
        contentFit="cover"
      />
      <Column style={{ gap: Spacing.half }}>
        <ThemedText>{nama}</ThemedText>
        {punyaSubnama ? (
          <ThemedText type="small" themeColor="textSecondary">
            {subnama}
          </ThemedText>
        ) : null}
        <ThemedText type="small" themeColor="textSecondary">
          {ukuran} {tipeUkuran}
        </ThemedText>
      </Column>
    </Pressable>
  );
});

export default function DetailProfil() {
  const tema = useTheme();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const daftarPengguna = usePenggunaStore((state) => state.daftarPengguna);
  const daftarApk = useApkStore((state) => state.daftarApk);

  const pengguna =
    id === undefined
      ? undefined
      : daftarPengguna.find((item) => item.id === id);
  const punyaPengguna = pengguna !== undefined;
  log.info({ id, punyaPengguna });

  const nama = pengguna?.nama ?? 'Pengguna';
  const gambar = pengguna?.gambar;
  const inisial = nama.charAt(0);
  const bolehTambahApk = pengguna?.bolehTambahApk === true;
  const teksIzin = bolehTambahApk
    ? 'Boleh menambah APK'
    : 'Tidak boleh menambah APK';
  const idPenggunaProfil = pengguna?.id;
  const daftarAplikasiPengguna =
    idPenggunaProfil === undefined
      ? []
      : daftarApk.filter((item) => item.idPenambah === idPenggunaProfil);
  const jumlahAplikasiPengguna = daftarAplikasiPengguna.length;
  log.info({ idPenggunaProfil, jumlahAplikasiPengguna, bolehTambahApk });

  const tanganiEdit = () => {
    const idPengguna = pengguna?.id;
    log.info({ idPengguna });
    if (idPengguna === undefined) {
      return;
    }
    router.push({ pathname: '/ubah-profil', params: { id: idPengguna } });
  };

  const tanganiFormApk = () => {
    const idPengguna = pengguna?.id;
    log.info({ idPengguna, bolehTambahApk });
    if (idPengguna === undefined || !bolehTambahApk) {
      return;
    }
    router.push({ pathname: '/form-apk', params: { id: idPengguna } });
  };

  return (
    <SafeArea edgesTop={false}>
      <AppBar
        onKembali={() => router.back()}
        judul="Detail Profil"
        aksiKanan={
          pengguna ? (
            <Pressable onPress={tanganiEdit} style={styles.tombolUbah}>
              <Ionicons name="pencil" size={24} color={tema.text} />
            </Pressable>
          ) : undefined
        }
      />
      {pengguna ? (
        <Column style={styles.wadah}>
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
              <ThemedText type="subtitle">{inisial}</ThemedText>
            </View>
          )}
          <ThemedText type="subtitle">{nama}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {teksIzin}
          </ThemedText>
          {bolehTambahApk ? (
            <>
              <ThemedText type="smallBold">Kelola Aplikasi</ThemedText>
              <Pressable
                onPress={tanganiFormApk}
                style={({ pressed }) => [
                  styles.tombolTambahApk,
                  { backgroundColor: tema.backgroundElement },
                  pressed ? styles.tombolTambahApkDitekan : undefined,
                ]}
              >
                <Ionicons name="add" size={20} color={tema.text} />
                <ThemedText type="smallBold">Form APK</ThemedText>
              </Pressable>
              <LegendList
                style={styles.daftarAplikasi}
                data={daftarAplikasiPengguna}
                keyExtractor={(item) => item.id}
                recycleItems
                estimatedItemSize={72}
                renderItem={({ item }) => <BarisAplikasiProfil item={item} />}
                ItemSeparatorComponent={() => <SizedBox height={Spacing.one} />}
                ListEmptyComponent={
                  <ThemedText type="small" themeColor="textSecondary">
                    Belum ada APK yang diunggah
                  </ThemedText>
                }
              />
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
    flex: 1,
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.three,
  },
  barisAplikasi: {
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
  logoAplikasi: {
    borderRadius: Spacing.two,
    height: 48,
    width: 48,
  },
  daftarAplikasi: {
    flex: 1,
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
