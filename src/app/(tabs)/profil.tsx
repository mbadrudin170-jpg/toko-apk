import { StyleSheet } from 'react-native';

import {
  Column,
  SafeArea,
  ThemedText,
} from '../../../shared_react_native/src/componen';
import { log } from '../../../shared_react_native/src/log/logger';
import { Spacing } from '../../../shared_react_native/src/tema/theme';

export default function Profil() {
  const judul = 'Profil';
  const subjudul = 'Halaman profil masih kosong.';
  log.info({ judul, subjudul });

  return (
    <SafeArea edgesBottom={false} edgesTop={true}>
      <Column style={styles.wadah}>
        <ThemedText type="subtitle">{judul}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {subjudul}
        </ThemedText>
      </Column>
    </SafeArea>
  );
}

const styles = StyleSheet.create({
  wadah: {
    flex: 1,
    gap: Spacing.two,
    paddingHorizontal: Spacing.one,
    paddingTop: Spacing.two,
  },
});
