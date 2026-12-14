import { useState } from 'react';

import { InputTeks, Row, SafeArea } from '../../../shared_react_native/src/componen';
import { log } from '../../../shared_react_native/src/log/logger';

export default function Explore() {
  const [kataCari, setKataCari] = useState('');
  const punyaKataCari = kataCari !== '';

  const kosongkanKataCari = () => {
    const panjangKataCari = kataCari.length;
    log.info({ panjangKataCari });
    setKataCari('');
  };

  return (
    <SafeArea>
      <Row>
        <InputTeks
          kontainerStyle={{ flex: 1 }}
          placeholder="Cari"
          value={kataCari}
          onChangeText={setKataCari}
          ikonKiri="search"
          ikonKanan={punyaKataCari ? 'close-circle' : undefined}
          padaTekanIkonKanan={kosongkanKataCari}
        />
      </Row>
    </SafeArea>
  );
}
