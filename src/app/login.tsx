import { useAuthRequest } from 'expo-auth-session/providers/google';
import * as WebBrowser from 'expo-web-browser';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import {
  AppBar,
  Column,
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
import { useSesiStore } from '@/store/sesi-store';

const PESAN_GOOGLE_BELUM_DIKONFIGURASI =
  'Login Google belum dikonfigurasi. Isi EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID lalu build ulang aplikasi.';
const PESAN_GOOGLE_GAGAL = 'Login Google gagal. Coba lagi nanti.';
// Redirect URI hasil login Google peramban; scheme tokoapk mengikuti app.json.
const REDIRECT_URI_GOOGLE = 'tokoapk:///oauthredirect';

function ambilWebClientIdGoogle(): string {
  return process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID?.trim() ?? '';
}

interface PenggunaGooglePeramban {
  id: string;
  email: string;
  nama: string | null;
  punyaFoto: boolean;
}

export default function Login() {
  const tema = useTheme();
  const daftarPengguna = usePenggunaStore((state) => state.daftarPengguna);
  const masuk = useSesiStore((state) => state.masuk);
  const tampilkanGagal = useToastStore((state) => state.tampilkanGagal);
  const [sedangLoginGoogle, setSedangLoginGoogle] = useState(false);
  const googleSudahDipicu = useRef(false);

  const jumlahPengguna = daftarPengguna.length;
  const webClientIdGoogle = ambilWebClientIdGoogle();
  const googleClientIdTerisi = webClientIdGoogle.length > 0;
  const labelMasukGoogle = 'Masuk dengan Google';
  log.info({ jumlahPengguna, googleClientIdTerisi });

  // ID klien web diteruskan sebagai clientId umum agar hook memakai nilai
  // itu di Android; tanpa itu hook mencari androidClientId (native).
  const [, responsGoogle, promptGoogle] = useAuthRequest(
    googleClientIdTerisi
      ? { clientId: webClientIdGoogle, redirectUri: REDIRECT_URI_GOOGLE }
      : undefined
  );

  useEffect(() => {
    WebBrowser.maybeCompleteAuthSession();
  }, []);

  useEffect(() => {
    const tipeRespons = responsGoogle?.type;
    log.info({ tipeRespons });
    if (tipeRespons === undefined || tipeRespons === 'success') {
      return;
    }
    if (tipeRespons === 'cancel' || tipeRespons === 'dismiss') {
      log.info({ tipeRespons });
      return;
    }
    const pesanRespons = responsGoogle.type === 'error' ? responsGoogle.error : undefined;
    log.error({ tipeRespons, pesanRespons });
    tampilkanGagal(PESAN_GOOGLE_GAGAL);
  }, [responsGoogle, tampilkanGagal]);

  const tanganiMasuk = (idPengguna: string) => {
    log.info({ idPengguna });
    masuk(idPengguna);
    router.replace('/(tabs)/profil');
  };

  const tanganiMasukGoogle = async () => {
    if (sedangLoginGoogle || googleSudahDipicu.current) {
      return;
    }
    const punyaWebClientId = ambilWebClientIdGoogle().length > 0;
    log.info({ punyaWebClientId });
    if (!punyaWebClientId) {
      tampilkanGagal(PESAN_GOOGLE_BELUM_DIKONFIGURASI);
      log.error({ punyaWebClientId });
      return;
    }
    googleSudahDipicu.current = true;
    setSedangLoginGoogle(true);
    log.info({ punyaWebClientId });
    try {
      const respons = await promptGoogle();
      const tipeRespons = respons.type;
      log.info({ tipeRespons });
      if (tipeRespons === 'cancel' || tipeRespons === 'dismiss') {
        log.info({ tipeRespons });
        return;
      }
      if (tipeRespons === 'error') {
        const pesanRespons = respons.error;
        log.error({ tipeRespons, pesanRespons });
        tampilkanGagal(PESAN_GOOGLE_GAGAL);
        return;
      }
      if (tipeRespons !== 'success') {
        log.info({ tipeRespons });
        return;
      }
      const tokenAkses = respons.authentication?.accessToken;
      const punyaTokenAkses =
        tokenAkses !== undefined && tokenAkses.length > 0;
      log.info({ punyaTokenAkses });
      if (!punyaTokenAkses) {
        log.error({ punyaTokenAkses });
        tampilkanGagal(PESAN_GOOGLE_GAGAL);
        return;
      }
      const responsProfil = await fetch(
        'https://openidconnect.googleapis.com/v1/userinfo',
        {
          headers: { Authorization: `Bearer ${tokenAkses}` },
        }
      );
      const statusProfil = responsProfil.status;
      log.info({ statusProfil });
      if (!responsProfil.ok) {
        log.error({ statusProfil });
        tampilkanGagal(PESAN_GOOGLE_GAGAL);
        return;
      }
      const profilMentah: unknown = await responsProfil.json();
      const emailGoogle =
        typeof profilMentah === 'object' &&
        profilMentah !== null &&
        'email' in profilMentah &&
        typeof Reflect.get(profilMentah, 'email') === 'string'
          ? Reflect.get(profilMentah, 'email')
          : '';
      const namaMentah =
        typeof profilMentah === 'object' &&
        profilMentah !== null &&
        'name' in profilMentah
          ? Reflect.get(profilMentah, 'name')
          : null;
      const namaGoogle = typeof namaMentah === 'string' ? namaMentah : null;
      const idMentah =
        typeof profilMentah === 'object' &&
        profilMentah !== null &&
        'sub' in profilMentah
          ? Reflect.get(profilMentah, 'sub')
          : null;
      const idGoogle = typeof idMentah === 'string' ? idMentah : '';
      const punyaFotoGoogle =
        typeof profilMentah === 'object' &&
        profilMentah !== null &&
        'picture' in profilMentah &&
        typeof Reflect.get(profilMentah, 'picture') === 'string';
      const penggunaGoogle: PenggunaGooglePeramban = {
        id: idGoogle,
        email: emailGoogle,
        nama: namaGoogle,
        punyaFoto: punyaFotoGoogle,
      };
      const punyaNamaGoogle =
        namaGoogle !== null && namaGoogle.trim() !== '';
      const punyaEmailGoogle = emailGoogle.trim() !== '';
      log.info({
        emailGoogle,
        idGoogle,
        punyaEmailGoogle,
        punyaFotoGoogle,
        punyaNamaGoogle,
        penggunaGoogle,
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
        tampilkanGagal(PESAN_GOOGLE_GAGAL);
        log.error({ adaPenggunaLokal });
        return;
      }
      tanganiMasuk(idPenggunaSementara);
    } catch (kesalahan) {
      const pesanKesalahan = ambilPesanKesalahan(kesalahan);
      log.error({ pesanKesalahan });
      tampilkanGagal(PESAN_GOOGLE_GAGAL);
    } finally {
      googleSudahDipicu.current = false;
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
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={labelMasukGoogle}
          disabled={sedangLoginGoogle}
          onPress={() => {
            void tanganiMasukGoogle();
          }}
          style={({ pressed }) => [
            styles.tombolGoogle,
            { backgroundColor: tema.backgroundElement },
            pressed ? styles.tombolGoogleDitekan : undefined,
          ]}
        >
          <ThemedText type="smallBold">{labelMasukGoogle}</ThemedText>
        </Pressable>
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
    alignItems: 'center',
    alignSelf: 'center',
    borderRadius: Spacing.four,
    justifyContent: 'center',
    minHeight: 48,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
  },
  tombolGoogleDitekan: {
    opacity: 0.7,
  },
});
