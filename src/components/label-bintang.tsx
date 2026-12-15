import { Ionicons } from '@expo/vector-icons';
import { memo } from 'react';

import { Row, ThemedText } from '../../shared_react_native/src/componen';
import { log } from '../../shared_react_native/src/log/logger';
import { Spacing } from '../../shared_react_native/src/tema/theme';

interface LabelBintangProps {
  rataRataBintangTeks: string;
}

const LabelBintang = memo(function LabelBintang({
  rataRataBintangTeks,
}: LabelBintangProps) {
  log.info({ rataRataBintangTeks });

  return (
    <Row
      style={{
        justifyContent: 'center',
        alignItems: 'center',
        gap: Spacing.half,
      }}
    >
      <ThemedText> {rataRataBintangTeks}</ThemedText>
      <Ionicons name="star" size={12} />
    </Row>
  );
});

export default LabelBintang;
