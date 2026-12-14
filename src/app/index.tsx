import { LegendList } from '@legendapp/list/react-native';
import { Image } from 'expo-image';
import { memo } from 'react';

import {
  Column,
  Row,
  SafeArea,
  SizedBox,
  ThemedText,
} from '../../shared_react_native/src/componen';
import { log } from '../../shared_react_native/src/log/logger';
import { Spacing } from '../../shared_react_native/src/tema/theme';

import type { ApkDummy } from '@/dummy/apk-dummy';
import { useApkStore } from '@/store/apk-store';

const BarisApk = memo(function BarisApk({ item }: { item: ApkDummy }) {
  const { logo, nama, subnama, ukuran } = item;
  log.info({ nama });

  return (
    <Row>
      <Image source={logo} style={{ width: 48, height: 48 }} />
      <Column>
        <ThemedText>{nama}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {subnama}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {ukuran}
        </ThemedText>
      </Column>
    </Row>
  );
});

export default function Index() {
  const daftarApk = useApkStore((state) => state.daftarApk);
  const jumlahDaftarApk = daftarApk.length;
  log.info({ jumlahDaftarApk });

  return (
    <SafeArea edgesBottom={false} edgesTop={true}>
      <LegendList
        style={{ flex: 1 }}
        data={daftarApk}
        keyExtractor={(apk) => apk.id}
        recycleItems
        estimatedItemSize={72}
        renderItem={({ item }) => <BarisApk item={item} />}
        ItemSeparatorComponent={() => <SizedBox height={Spacing.one} />}
      />
    </SafeArea>
  );
}
