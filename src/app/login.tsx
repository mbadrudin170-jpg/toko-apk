import { GoogleSignin } from '@react-native-google-signin/google-signin';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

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
import { klienSupabase } from '@/lib/supabase';
import { usePenggunaStore } from '@/store/pengguna-store';
import { useSesiStore } from '@/store/sesi-store';

const PESAN_GOOGLE_BELUM_DIKONFIGURASI =
  'Login Google belum dikonfigurasi. Isi EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID lalu build ulang aplikasi.';
const PESAN_GOOGLE_GAGAL = 'Login Google gagal. Coba lagi nanti.';
const PESAN_SUPABASE_BELUM_DIKONFIGURASI =
  'Supabase belum dikonfigurasi. Isi EXPO_PUBLIC_SUPABASE_URL dan EXPO_PUBLIC_SUPABASE_ANON_KEY lalu build ulang aplikasi.';
const PESAN_EMAIL_KOSONG = 'Isi email dan kata sandi dulu.';
// Login Google memakai modul native Google Sign-In, bukan alur peramban,
// sehingga tidak ada alamat balik peramban yang perlu didaftarkan.

function ambilWebClientIdGoogle(): string {
  return process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID?.trim() ?? '';
}

// Logo "G" Google empat warna; ikon satu warna dari Ionicons tidak cukup
// untuk menandai tombol masuk Google secara langsung.
function IkonGoogleBerwarna() {
  return (
    <Svg height={20} viewBox="0 0 24 24" width={20}>
      <Path
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        fill="#4285F4"
      />
      <Path
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        fill="#34A853"
      />
      <Path
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
        fill="#FBBC05"
      />
      <Path
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
        fill="#EA4335"
      />
    </Svg>
  );
}

export default function Login() {
  const tema = useTheme();
  const daftarPengguna = usePenggunaStore((state) => state.daftarPengguna);
  const tambahPengguna = usePenggunaStore((state) => state.tambahPengguna);
  const masuk = useSesiStore((state) => state.masuk);
  const tampilkanGagal = useToastStore((state) => state.tampilkanGagal);
  const [sedangLoginGoogle, setSedangLoginGoogle] = useState(false);
  const [sedangLoginSupabase, setSedangLoginSupabase] = useState(false);
  const [emailSupabase, setEmailSupabase] = useState('');
  const [kataSandiSupabase, setKataSandiSupabase] = useState('');
  const [modeDaftarSupabase, setModeDaftarSupabase] = useState(false);

  const jumlahPengguna = daftarPengguna.length;
  const labelMasukGoogle = 'Masuk dengan Google';
  log.info({ jumlahPengguna });

  const tanganiMasuk = (idPengguna: string) => {
    log.info({ idPengguna });
    masuk(idPengguna);
    router.replace('/(tabs)/profil');
  };

  const buatAtauAmbilProfilLokal = async (
    idProfil: string,
    namaMentah: string | null,
    gambarMentah: string | null,
    emailMentah: string
  ): Promise<void> => {
    const profilAda = daftarPengguna.some((item) => item.id === idProfil);
    const namaRapi = namaMentah?.trim() ?? '';
    const emailRapiProfil = emailMentah.trim();
    const namaProfil =
      namaRapi.length > 0
        ? namaRapi
        : emailRapiProfil.length > 0
          ? emailRapiProfil
          : 'Pengguna';
    const gambarRapi = gambarMentah?.trim() ?? '';
    const punyaGambarProfil = gambarRapi.length > 0;
    log.info({ idProfil, profilAda, namaProfil, punyaGambarProfil });
    if (!profilAda) {
      await tambahPengguna({
        id: idProfil,
        nama: namaProfil,
        gambar: punyaGambarProfil ? gambarRapi : undefined,
        bolehTambahApk: true,
      });
    }
  };

  const tanganiMasukSupabase = async () => {
    if (sedangLoginSupabase) {
      return;
    }
    const emailRapi = emailSupabase.trim();
    const punyaEmail = emailRapi.length > 0;
    const punyaKataSandi = kataSandiSupabase.length > 0;
    log.info({ punyaEmail, punyaKataSandi });
    if (!punyaEmail || !punyaKataSandi) {
      log.error({ punyaEmail, punyaKataSandi });
      tampilkanGagal(PESAN_EMAIL_KOSONG);
      return;
    }
    if (klienSupabase === null) {
      log.error({ punyaEmail });
      tampilkanGagal(PESAN_SUPABASE_BELUM_DIKONFIGURASI);
      return;
    }
    setSedangLoginSupabase(true);
    log.info({ punyaEmail, punyaKataSandi, modeDaftarSupabase });
    try {
      const hasil = modeDaftarSupabase
        ? await klienSupabase.auth.signUp({
            email: emailRapi,
            password: kataSandiSupabase,
          })
        : await klienSupabase.auth.signInWithPassword({
            email: emailRapi,
            password: kataSandiSupabase,
          });
      const adaGalat = hasil.error !== null;
      const idPenggunaSupabase = hasil.data.user?.id;
      const punyaIdPengguna = idPenggunaSupabase !== undefined;
      log.info({ adaGalat, punyaIdPengguna, modeDaftarSupabase });
      if (adaGalat) {
        const pesanKesalahan = ambilPesanKesalahan(hasil.error);
        log.error({ pesanKesalahan, modeDaftarSupabase });
        tampilkanGagal(pesanKesalahan);
        return;
      }
      if (!punyaIdPengguna) {
        // Pendaftaran berhasil tetapi sesi belum ada (mis. konfirmasi email aktif).
        log.info({ modeDaftarSupabase });
        tampilkanGagal(
          'Pendaftaran berhasil. Cek email untuk konfirmasi, lalu masuk lagi.'
        );
        return;
      }
      await buatAtauAmbilProfilLokal(idPenggunaSupabase, null, null, emailRapi);
      tanganiMasuk(idPenggunaSupabase);
    } catch (kesalahan) {
      const pesanKesalahan = ambilPesanKesalahan(kesalahan);
      log.error({ pesanKesalahan });
      tampilkanGagal(pesanKesalahan);
    } finally {
      setSedangLoginSupabase(false);
    }
  };

  const tanganiMasukGoogle = async () => {
    if (sedangLoginGoogle) {
      return;
    }
    const webClientIdGoogle = ambilWebClientIdGoogle();
    const punyaWebClientId = webClientIdGoogle.length > 0;
    log.info({ punyaWebClientId });
    if (!punyaWebClientId) {
      log.error({ punyaWebClientId });
      tampilkanGagal(PESAN_GOOGLE_BELUM_DIKONFIGURASI);
      return;
    }
    if (klienSupabase === null) {
      log.error({ punyaWebClientId });
      tampilkanGagal(PESAN_SUPABASE_BELUM_DIKONFIGURASI);
      return;
    }
    setSedangLoginGoogle(true);
    try {
      GoogleSignin.configure({ webClientId: webClientIdGoogle });
      const layananGoogleSiap = await GoogleSignin.hasPlayServices({
        showPlayServicesUpdateDialog: true,
      });
      log.info({ layananGoogleSiap });
      if (!layananGoogleSiap) {
        log.error({ layananGoogleSiap });
        tampilkanGagal(PESAN_GOOGLE_GAGAL);
        return;
      }
      const responsGoogle = await GoogleSignin.signIn();
      const tipeRespons = responsGoogle.type;
      log.info({ tipeRespons });
      if (tipeRespons === 'cancelled') {
        return;
      }
      const idToken = responsGoogle.data.idToken;
      const punyaIdToken = idToken !== null && idToken.length > 0;
      log.info({ punyaIdToken });
      if (idToken === null || idToken.length === 0) {
        log.error({ punyaIdToken });
        tampilkanGagal(PESAN_GOOGLE_GAGAL);
        return;
      }
      const hasil = await klienSupabase.auth.signInWithIdToken({
        provider: 'google',
        token: idToken,
      });
      const adaGalat = hasil.error !== null;
      const idPenggunaSupabase = hasil.data.user?.id;
      const punyaIdPengguna = idPenggunaSupabase !== undefined;
      log.info({ adaGalat, punyaIdPengguna });
      if (adaGalat) {
        const pesanKesalahan = ambilPesanKesalahan(hasil.error);
        log.error({ pesanKesalahan });
        tampilkanGagal(pesanKesalahan);
        return;
      }
      if (!punyaIdPengguna) {
        log.error({ punyaIdPengguna });
        tampilkanGagal(PESAN_GOOGLE_GAGAL);
        return;
      }
      const penggunaGoogle = responsGoogle.data.user;
      await buatAtauAmbilProfilLokal(
        idPenggunaSupabase,
        penggunaGoogle.name,
        penggunaGoogle.photo,
        penggunaGoogle.email
      );
      tanganiMasuk(idPenggunaSupabase);
    } catch (kesalahan) {
      const pesanKesalahan = ambilPesanKesalahan(kesalahan);
      log.error({ pesanKesalahan });
      tampilkanGagal(PESAN_GOOGLE_GAGAL);
    } finally {
      setSedangLoginGoogle(false);
    }
  };

  return (
    <SafeArea edgesTop={false}>
      <AppBar onKembali={() => router.back()} judul="Masuk" />
      <Column style={styles.wadah}>
        <ThemedText type="small" themeColor="textSecondary">
          Pilih profil lokal untuk melanjutkan, atau masuk dengan Google, atau
          dengan email Supabase.
        </ThemedText>
        <InputTeks
          label="Email"
          accessibilityLabel="Email"
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          placeholder="nama@email.com"
          value={emailSupabase}
          onChangeText={setEmailSupabase}
          editable={!sedangLoginSupabase}
        />
        <InputTeks
          label="Kata sandi"
          accessibilityLabel="Kata sandi"
          autoCapitalize="none"
          autoCorrect={false}
          secureTextEntry
          placeholder="Minimal 6 karakter"
          value={kataSandiSupabase}
          onChangeText={setKataSandiSupabase}
          editable={!sedangLoginSupabase}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            modeDaftarSupabase
              ? 'Daftar dengan Supabase'
              : 'Masuk dengan Supabase'
          }
          disabled={sedangLoginSupabase}
          onPress={() => {
            void tanganiMasukSupabase();
          }}
          style={({ pressed }) => [
            styles.tombolSupabase,
            { backgroundColor: tema.backgroundElement },
            pressed ? styles.tombolSupabaseDitekan : undefined,
          ]}
        >
          <ThemedText type="smallBold">
            {modeDaftarSupabase
              ? 'Daftar dengan Supabase'
              : 'Masuk dengan Supabase'}
          </ThemedText>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            modeDaftarSupabase
              ? 'Sudah punya akun, beralih ke masuk'
              : 'Belum punya akun, beralih ke daftar'
          }
          disabled={sedangLoginSupabase}
          onPress={() => {
            const modeBerikutnya = !modeDaftarSupabase;
            log.info({ modeDaftarSupabase, modeBerikutnya });
            setModeDaftarSupabase(modeBerikutnya);
          }}
          style={({ pressed }) => [
            styles.tombolGantiMode,
            pressed ? styles.tombolSupabaseDitekan : undefined,
          ]}
        >
          <ThemedText type="small" themeColor="textSecondary">
            {modeDaftarSupabase
              ? 'Sudah punya akun? Masuk'
              : 'Belum punya akun? Daftar'}
          </ThemedText>
        </Pressable>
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
          <View
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            <IkonGoogleBerwarna />
          </View>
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
    flexDirection: 'row',
    gap: Spacing.two,
    justifyContent: 'center',
    minHeight: 48,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
  },
  tombolGoogleDitekan: {
    opacity: 0.7,
  },
  tombolSupabase: {
    alignItems: 'center',
    borderRadius: Spacing.four,
    justifyContent: 'center',
    minHeight: 48,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
  },
  tombolSupabaseDitekan: {
    opacity: 0.7,
  },
  tombolGantiMode: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
  },
});
