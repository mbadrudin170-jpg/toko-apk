import { LegendList } from '@legendapp/list/react-native';

import { SafeArea, ThemedText } from '../../shared_react_native/src/componen';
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
        estimatedItemSize={24}
        renderItem={({ item }) => <ThemedText>{item.nama}</ThemedText>}
      />
    </SafeArea>
  );
}
