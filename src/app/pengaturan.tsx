import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';

import {
  AppBar,
  Row,
  SafeArea,
  ThemedText,
} from '../../shared_react_native/src/componen';
import { log } from '../../shared_react_native/src/log/logger';
import {
  Mode,
  useTemaStore,
  type ThemeMode,
} from '../../shared_react_native/src/tema/tema-store';
import { Spacing } from '../../shared_react_native/src/tema/theme';
import { useTheme } from '../../shared_react_native/src/tema/use-theme';

type OpsiTema = {
  nilai: ThemeMode;
  label: string;
  ikon: ReturnType<typeof Mode.getIcon>;
};

const opsiTema: OpsiTema[] = [
  {
    nilai: 'light',
    label: Mode.getLabel('light'),
    ikon: Mode.getIcon('light'),
  },
  { nilai: 'dark', label: Mode.getLabel('dark'), ikon: Mode.getIcon('dark') },
  { nilai: 'auto', label: Mode.getLabel('auto'), ikon: Mode.getIcon('auto') },
];

export default function Pengaturan() {
  const tema = useTheme();
  const mode = useTemaStore((state) => state.mode);
  const setMode = useTemaStore((state) => state.setMode);

  const tanganiPilihMode = (modePilihan: ThemeMode) => {
    log.info({ modePilihan });
    setMode(modePilihan);
  };

  return (
    <SafeArea edgesTop={false}>
      <AppBar onKembali={() => router.back()} judul="Pengaturan" />
      <Row style={[styles.wadah, { borderColor: tema.textSecondary }]}>
        {opsiTema.map((opsi) => {
          const terpilih = opsi.nilai === mode;
          return (
            <Pressable
              key={opsi.nilai}
              accessibilityRole="button"
              accessibilityLabel={opsi.label}
              accessibilityState={{ selected: terpilih }}
              onPress={() => tanganiPilihMode(opsi.nilai)}
              style={({ pressed }) => [
                styles.tombolTema,
                terpilih
                  ? { backgroundColor: tema.backgroundElement }
                  : undefined,
                pressed ? styles.tombolTemaDitekan : undefined,
              ]}
            >
              <Ionicons name={opsi.ikon} size={24} color={tema.text} />
              <ThemedText style={styles.labelTema}>{opsi.label}</ThemedText>
            </Pressable>
          );
        })}
      </Row>
    </SafeArea>
  );
}

const styles = StyleSheet.create({
  wadah: {
    borderRadius: Spacing.two,
    borderWidth: 1,
    gap: Spacing.two,
    marginHorizontal: Spacing.three,
    padding: Spacing.two,
    paddingTop: Spacing.two,
  },
  tombolTema: {
    alignItems: 'center',
    borderRadius: Spacing.four,
    flex: 1,
    flexDirection: 'column',
    gap: Spacing.one,
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.two,
  },
  tombolTemaDitekan: {
    opacity: 0.7,
  },
  labelTema: {
    textAlign: 'center',
  },
});
