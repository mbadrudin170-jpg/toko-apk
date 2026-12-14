import { LegendList } from '@legendapp/list/react-native';
import { Image } from 'expo-image';

import { Row, SafeArea, ThemedText } from '../../shared_react_native/src/componen';
import { log } from '../../shared_react_native/src/log/logger';

import { useApkStore } from '@/store/apk-store';

export default function Index() {
  const daftarApk = useApkStore((state) => state.daftarApk);
  const jumlahDaftarApk = daftarApk.length;
  log.info({ jumlahDaftarApk });

  return (
    <SafeArea edgesBottom={false} edgesTop={false}>
      <ThemedText>Oke</ThemedText>
      <LegendList
        style={{ flex: 1 }}
        data={daftarApk}
        keyExtractor={(apk) => apk.id}
        recycleItems
        estimatedItemSize={72}
        renderItem={({ item }) => (
          <Row>
            <Image source={item.gambar} style={{ width: 48, height: 48 }} />
            <ThemedText>{item.nama}</ThemedText>
          </Row>
        )}
      />
    </SafeArea>
  );
}
