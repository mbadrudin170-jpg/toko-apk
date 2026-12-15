import DummyScreen from '../../shared_react_native/src/dummy/dummy-screen';
import { log } from '../../shared_react_native/src/log/logger';

function tanganiTekanTombol(teks: string) {
  const tambahSemua = teks === 'Tambah semua';
  const hapusSemua = teks === 'Hapus semua';
  const reset = teks === 'Reset';
  const tidakDikenal = !tambahSemua && !hapusSemua && !reset;

  if (tambahSemua) {
    log.info({ teks, tambahSemua });
    return;
  }
  if (hapusSemua) {
    log.info({ teks, hapusSemua });
    return;
  }
  if (reset) {
    log.info({ teks, reset });
    return;
  }
  log.info({ teks, tidakDikenal });
}

export default function Dummy() {
  return <DummyScreen onPress={tanganiTekanTombol} />;
}
