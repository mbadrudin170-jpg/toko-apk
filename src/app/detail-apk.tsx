import { useLocalSearchParams } from 'expo-router';
import { Header, HeaderBackButton } from 'expo-router/build/react-navigation/index.js';

import { Row, SafeArea } from '../../shared_react_native/src/componen';
import { log } from '../../shared_react_native/src/log/logger';

import { useApkStore } from '@/store/apk-store';

export default function DetailApk() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { ambilApkBerdasarkanId } = useApkStore();
  log.info({ id });
  const apk = id === undefined ? undefined : ambilApkBerdasarkanId(id);
  const punyaApk = apk !== undefined;
  log.info({ id, punyaApk });

  return (
    <SafeArea>
      <Row>
        <Header title={''}></Header>
        <HeaderBackButton />
      </Row>
    </SafeArea>
  );
}
