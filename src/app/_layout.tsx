import { NavigationBar } from 'expo-navigation-bar';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';

import { Toast } from '../../shared_react_native/src/componen';
import {
  ambilPesanKesalahan,
  log,
} from '../../shared_react_native/src/log/logger';
import { useTemaStore } from '../../shared_react_native/src/tema/tema-store';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { useSesiStore } from '@/store/sesi-store';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const { mode, loadMode } = useTemaStore();
  const muatSesi = useSesiStore((state) => state.muatSesi);
  const temaEfektifGelap =
    mode === 'dark' || (mode === 'auto' && colorScheme === 'dark');

  useEffect(() => {
    void loadMode();
    void muatSesi();
  }, [loadMode, muatSesi]);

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
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="login" />
        <Stack.Screen name="detail-apk" />
        <Stack.Screen name="detail-profil" />
        <Stack.Screen name="form-apk" />
        <Stack.Screen name="pengaturan" />
        <Stack.Screen name="ubah-profil" />
      </Stack>
      <Toast />
    </ThemeProvider>
  );
}
