import { Ionicons } from '@expo/vector-icons';
import { memo } from 'react';

import { Row, ThemedText } from '../../shared_react_native/src/componen';
import { log } from '../../shared_react_native/src/log/logger';
import { Spacing } from '../../shared_react_native/src/tema/theme';
import { useTheme } from '../../shared_react_native/src/tema/use-theme';

interface LabelBintangProps {
  rataRataBintangTeks: string;
}

const LabelBintang = memo(function LabelBintang({
  rataRataBintangTeks,
}: LabelBintangProps) {
  const tema = useTheme();
  log.info({ rataRataBintangTeks });

  return (
    <Row
      style={{
        alignSelf: 'flex-start',
        alignItems: 'center',
        backgroundColor: tema.backgroundElement,
        borderRadius: Spacing.four,
        gap: Spacing.half,
        paddingHorizontal: Spacing.two,
        paddingVertical: Spacing.half,
      }}
    >
      <Ionicons name="star" size={14} color="#F5A623" />
      <ThemedText type="smallBold">{rataRataBintangTeks}</ThemedText>
    </Row>
  );
});

export default LabelBintang;
