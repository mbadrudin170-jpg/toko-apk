import { useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';

import { SafeArea, ThemedText } from '../../shared_react_native/src/componen';
import { log } from '../../shared_react_native/src/log/logger';

import { useApkStore } from '@/store/apk-store';

export default function DetailApk() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { ambilApkBerdasarkanId } = useApkStore();
  log.info({ id });

  useEffect(() => {
    if (id === undefined) {
      log.info({ id });
      return;
    }
    ambilApkBerdasarkanId(id);
  }, [ambilApkBerdasarkanId, id]);

  return (
    <SafeArea>
      <ThemedText>Oke</ThemedText>
      {id ? <ThemedText>{id}</ThemedText> : null}
    </SafeArea>
  );
}
