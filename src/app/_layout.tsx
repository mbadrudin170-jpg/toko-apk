import { NavigationBar } from 'expo-navigation-bar';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';

import {
  DialogKonfirmasiHost,
  Loading,
  Toast,
  useLoadingStore,
} from '../../shared_react_native/src/componen';
import {
  ambilPesanKesalahan,
  log,
} from '../../shared_react_native/src/log/logger';
import { useTemaStore } from '../../shared_react_native/src/tema/tema-store';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { useApkStore } from '@/store/apk-store';
import { useKoleksiStore } from '@/store/koleksi-store';
import { usePenggunaStore } from '@/store/pengguna-store';
import { useSesiStore } from '@/store/sesi-store';
import { useUlasanStore } from '@/store/ulasan-store';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const { mode, loadMode } = useTemaStore();
  const muatSesi = useSesiStore((state) => state.muatSesi);
  const muatApk = useApkStore((state) => state.muatApk);
  const muatUlasan = useUlasanStore((state) => state.muatUlasan);
  const muatPengguna = usePenggunaStore((state) => state.muatPengguna);
  const muatKoleksi = useKoleksiStore((state) => state.muatKoleksi);
  const loadingAktif = useLoadingStore((state) => state.aktif);
  const loadingPesan = useLoadingStore((state) => state.pesan);
  const temaEfektifGelap =
    mode === 'dark' || (mode === 'auto' && colorScheme === 'dark');

  useEffect(() => {
    void loadMode();
    void muatSesi();
    void muatApk();
    void muatUlasan();
    void muatPengguna();
    log.debug({ operasi: 'muatKoleksi' });
    void muatKoleksi();
  }, [loadMode, muatSesi, muatApk, muatUlasan, muatPengguna, muatKoleksi]);

  useEffect(() => {
    const sinkronkanBarSistem = async () => {
      try {
        await SystemUI.setBackgroundColorAsync(
          temaEfektifGelap ? '#000000' : '#ffffff'
        );
        log.info({ temaEfektifGelap });
      } catch (e) {
        const pesanKesalahan = ambilPesanKesalahan(e);
        log.error({ temaEfektifGelap, pesanKesalahan });
      }
    };
    void sinkronkanBarSistem();
  }, [temaEfektifGelap]);

  return (
    <ThemeProvider value={temaEfektifGelap ? DarkTheme : DefaultTheme}>
      <StatusBar style={temaEfektifGelap ? 'light' : 'dark'} />
      <NavigationBar style={temaEfektifGelap ? 'light' : 'dark'} />
      <AnimatedSplashOverlay />
      <Stack screenOptions={{ headerShown: false }} />
      <Toast />
      <DialogKonfirmasiHost />
      {loadingAktif ? (
        <Loading
          testID="loading-global"
          pesan={loadingPesan}
          overlay
          penuhLayar
        />
      ) : null}
    </ThemeProvider>
  );
}
