import { GoogleSignin } from '@react-native-google-signin/google-signin';
import { router } from 'expo-router';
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

  const buatAtauAmbilProfilLokal = (
    idProfil: string,
    namaMentah: string | null,
    gambarMentah: string | null,
    emailMentah: string
  ): void => {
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
      tambahPengguna({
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
      buatAtauAmbilProfilLokal(idPenggunaSupabase, null, null, emailRapi);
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
      buatAtauAmbilProfilLokal(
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
