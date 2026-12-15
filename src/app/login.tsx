import {
  GoogleSignin,
  GoogleSigninButton,
  isErrorWithCode,
  statusCodes,
} from '@react-native-google-signin/google-signin';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import {
  AppBar,
  Column,
  SafeArea,
  ThemedText,
} from '../../shared_react_native/src/componen';
import {
  ambilPesanKesalahan,
  log,
} from '../../shared_react_native/src/log/logger';
import { Spacing } from '../../shared_react_native/src/tema/theme';
import { useTheme } from '../../shared_react_native/src/tema/use-theme';

import type { PenggunaDummy } from '@/dummy/pengguna-dummy';
import { usePenggunaStore } from '@/store/pengguna-store';
import { useSesiStore } from '@/store/sesi-store';

const PESAN_GOOGLE_BELUM_DIKONFIGURASI =
  'Login Google belum dikonfigurasi. Isi EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID lalu build ulang aplikasi.';
const PESAN_GOOGLE_GAGAL = 'Login Google gagal. Coba lagi nanti.';

function ambilWebClientIdGoogle(): string {
  return process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID?.trim() ?? '';
}

export default function Login() {
  const tema = useTheme();
  const daftarPengguna = usePenggunaStore((state) => state.daftarPengguna);
  const masuk = useSesiStore((state) => state.masuk);
  const [sedangLoginGoogle, setSedangLoginGoogle] = useState(false);
  const [pesanGoogle, setPesanGoogle] = useState('');
  const googleSudahDikonfigurasi = useRef(false);

  const jumlahPengguna = daftarPengguna.length;
  const webClientIdGoogle = ambilWebClientIdGoogle();
  const googleClientIdTerisi = webClientIdGoogle.length > 0;
  const labelMasukGoogle = 'Masuk dengan Google';
  log.info({ jumlahPengguna, googleClientIdTerisi });

  useEffect(() => {
    if (googleSudahDikonfigurasi.current) {
      return;
    }
    googleSudahDikonfigurasi.current = true;
    const webClientId = ambilWebClientIdGoogle();
    GoogleSignin.configure(webClientId ? { webClientId } : undefined);
    log.info({ googleClientIdTerisi });
  }, [googleClientIdTerisi]);

  const tanganiMasuk = (idPengguna: string) => {
    log.info({ idPengguna });
    masuk(idPengguna);
    router.replace('/(tabs)/profil');
  };

  const tanganiMasukGoogle = async () => {
    if (sedangLoginGoogle) {
      return;
    }
    const punyaWebClientId = ambilWebClientIdGoogle().length > 0;
    log.info({ punyaWebClientId });
    if (!punyaWebClientId) {
      setPesanGoogle(PESAN_GOOGLE_BELUM_DIKONFIGURASI);
      log.error({ punyaWebClientId });
      return;
    }
    setSedangLoginGoogle(true);
    setPesanGoogle('');
    try {
      const punyaPlayServices = await GoogleSignin.hasPlayServices({
        showPlayServicesUpdateDialog: true,
      });
      log.info({ punyaPlayServices });
      if (!punyaPlayServices) {
        setPesanGoogle(PESAN_GOOGLE_GAGAL);
        log.error({ punyaPlayServices });
        return;
      }
      const respons = await GoogleSignin.signIn();
      const berhasil = respons.type === 'success';
      log.info({ berhasil });
      if (!berhasil) {
        return;
      }
      const penggunaGoogle = respons.data.user;
      const emailGoogle = penggunaGoogle.email;
      const namaGoogle = penggunaGoogle.name;
      const punyaNamaGoogle = namaGoogle !== null && namaGoogle.trim() !== '';
      const punyaEmailGoogle = emailGoogle.trim() !== '';
      const idGoogle = penggunaGoogle.id;
      const punyaFotoGoogle = penggunaGoogle.photo !== null;
      log.info({
        emailGoogle,
        idGoogle,
        punyaEmailGoogle,
        punyaFotoGoogle,
        punyaNamaGoogle,
      });
      const ambilPenggunaPertama = (
        pengguna: PenggunaDummy
      ): PenggunaDummy | undefined => pengguna;
      const penggunaPertama: PenggunaDummy | undefined =
        daftarPengguna.map(ambilPenggunaPertama)[0];
      const idPenggunaSementara = penggunaPertama?.id;
      const adaPenggunaLokal = idPenggunaSementara !== undefined;
      log.info({ adaPenggunaLokal, idPenggunaSementara });
      if (!adaPenggunaLokal) {
        setPesanGoogle(PESAN_GOOGLE_GAGAL);
        log.error({ adaPenggunaLokal });
        return;
      }
      tanganiMasuk(idPenggunaSementara);
    } catch (e) {
      const kodeKesalahan = isErrorWithCode(e) ? e.code : undefined;
      const pesanKesalahan = ambilPesanKesalahan(e);
      log.error({ kodeKesalahan, pesanKesalahan });
      const dibatalkan = kodeKesalahan === statusCodes.SIGN_IN_CANCELLED;
      if (!dibatalkan) {
        setPesanGoogle(PESAN_GOOGLE_GAGAL);
      }
    } finally {
      setSedangLoginGoogle(false);
    }
  };

  return (
    <SafeArea edgesTop={false}>
      <AppBar onKembali={() => router.back()} judul="Masuk" />
      <Column style={styles.wadah}>
        <ThemedText type="small" themeColor="textSecondary">
          Pilih profil lokal untuk melanjutkan, atau masuk dengan Google.
        </ThemedText>
        {daftarPengguna.map((pengguna) => {
          const labelMasuk = `Masuk sebagai ${pengguna.nama}`;
          return (
            <Pressable
              key={pengguna.id}
              accessibilityRole="button"
              accessibilityLabel={labelMasuk}
              disabled={sedangLoginGoogle}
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
        <GoogleSigninButton
          accessibilityLabel={labelMasukGoogle}
          disabled={sedangLoginGoogle}
          onPress={() => {
            void tanganiMasukGoogle();
          }}
          size={GoogleSigninButton.Size.Wide}
          color={GoogleSigninButton.Color.Light}
          style={styles.tombolGoogle}
        />
        {pesanGoogle ? (
          <ThemedText type="small" themeColor="textSecondary">
            {pesanGoogle}
          </ThemedText>
        ) : null}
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
  tombolGoogle: {
    alignSelf: 'center',
    minHeight: 48,
  },
});
