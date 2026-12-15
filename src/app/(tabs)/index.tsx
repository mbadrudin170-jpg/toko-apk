import { LegendList } from '@legendapp/list/react-native';
import { useMemo } from 'react';

import {
  Column,
  SafeArea,
  SizedBox,
} from '../../../shared_react_native/src/componen';
import { log } from '../../../shared_react_native/src/log/logger';
import { Spacing } from '../../../shared_react_native/src/tema/theme';

import { BarisApk, buatPetaRataRataBintang } from '@/components/baris-apk';
import { useApkStore } from '@/store/apk-store';
import { useUlasanStore } from '@/store/ulasan-store';

export default function Index() {
  const daftarApk = useApkStore((state) => state.daftarApk);
  const daftarUlasan = useUlasanStore((state) => state.daftarUlasan);
  const rataRataBintangPerApk = useMemo(
    () => buatPetaRataRataBintang(daftarApk, daftarUlasan),
    [daftarApk, daftarUlasan]
  );
  const jumlahDaftarApk = daftarApk.length;
  log.info({ jumlahDaftarApk, jumlahRataRata: rataRataBintangPerApk.size });

  return (
    <SafeArea edgesBottom={false} edgesTop={true}>
      <Column style={{ flex: 1, paddingHorizontal: Spacing.one }}>
        <LegendList
          style={{ flex: 1 }}
          data={daftarApk}
          keyExtractor={(apk) => apk.id}
          recycleItems
          estimatedItemSize={80}
          renderItem={({ item }) => (
            <BarisApk
              item={item}
              rataRataBintangTeks={rataRataBintangPerApk.get(item.id) ?? '0,0'}
            />
          )}
          ItemSeparatorComponent={() => <SizedBox height={Spacing.one} />}
        />
      </Column>
    </SafeArea>
  );
}
