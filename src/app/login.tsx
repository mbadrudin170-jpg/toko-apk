import * as Application from 'expo-application';
import { useAuthRequest } from 'expo-auth-session/providers/google';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useEffect, useRef, useState } from 'react';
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
// Redirect URI hasil login Google peramban berbentuk Application ID
// native + :/oauthredirect, bentuk yang diterima Google Console.
const REDIRECT_URI_GOOGLE = `${Application.applicationId ?? 'com.toko.apk'}:/oauthredirect`;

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
  const [sedangLoginSupabase, setSedangLoginSupabase] = useState(false);
  const [emailSupabase, setEmailSupabase] = useState('');
  const [kataSandiSupabase, setKataSandiSupabase] = useState('');
  const [modeDaftarSupabase, setModeDaftarSupabase] = useState(false);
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
    if (responsGoogle === null) {
      return;
    }
    const tipeRespons = responsGoogle.type;
    log.info({ tipeRespons });
    if (
      tipeRespons === 'success' ||
      tipeRespons === 'cancel' ||
      tipeRespons === 'dismiss'
    ) {
      return;
    }
    if (tipeRespons === 'error') {
      const pesanRespons = ambilPesanKesalahan(responsGoogle.error);
      log.error({ tipeRespons, pesanRespons });
      tampilkanGagal(PESAN_GOOGLE_GAGAL);
    }
  }, [responsGoogle, tampilkanGagal]);

  const tanganiMasuk = (idPengguna: string) => {
    log.info({ idPengguna });
    masuk(idPengguna);
    router.replace('/(tabs)/profil');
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
        const pesanRespons = ambilPesanKesalahan(respons.error);
        log.error({ tipeRespons, pesanRespons });
        tampilkanGagal(PESAN_GOOGLE_GAGAL);
        return;
      }
      if (tipeRespons !== 'success') {
        log.info({ tipeRespons });
        return;
      }
      const tokenAkses = respons.authentication?.accessToken;
      const punyaTokenAkses = tokenAkses !== undefined && tokenAkses.length > 0;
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
      const adalahRekaman = (
        nilai: unknown
      ): nilai is Record<string, unknown> =>
        typeof nilai === 'object' && nilai !== null && !Array.isArray(nilai);
      const rekamanProfil: Record<string, unknown> = adalahRekaman(profilMentah)
        ? profilMentah
        : {};
      const emailMentah: unknown = Reflect.get(rekamanProfil, 'email');
      const emailGoogle = typeof emailMentah === 'string' ? emailMentah : '';
      const namaMentah: unknown = Reflect.get(rekamanProfil, 'name');
      const namaGoogle = typeof namaMentah === 'string' ? namaMentah : null;
      const idMentah: unknown = Reflect.get(rekamanProfil, 'sub');
      const idGoogle = typeof idMentah === 'string' ? idMentah : '';
      const fotoMentah: unknown = Reflect.get(rekamanProfil, 'picture');
      const punyaFotoGoogle = typeof fotoMentah === 'string';
      const penggunaGoogle: PenggunaGooglePeramban = {
        id: idGoogle,
        email: emailGoogle,
        nama: namaGoogle,
        punyaFoto: punyaFotoGoogle,
      };
      const punyaNamaGoogle = namaGoogle !== null && namaGoogle.trim() !== '';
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
