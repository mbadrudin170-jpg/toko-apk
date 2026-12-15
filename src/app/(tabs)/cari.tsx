import { LegendList } from '@legendapp/list/react-native';
import { useMemo, useState } from 'react';

import {
  Column,
  InputTeks,
  Row,
  SafeArea,
  SizedBox,
  ThemedText,
} from '../../../shared_react_native/src/componen';
import { log } from '../../../shared_react_native/src/log/logger';
import { Spacing } from '../../../shared_react_native/src/tema/theme';

import { BarisApk, buatPetaRataRataBintang } from '@/components/baris-apk';
import { useApkStore } from '@/store/apk-store';
import { useUlasanStore } from '@/store/ulasan-store';

export default function Cari() {
  const [kataCari, setKataCari] = useState('');

  const daftarApk = useApkStore((state) => state.daftarApk);
  const daftarUlasan = useUlasanStore((state) => state.daftarUlasan);

  const punyaKataCari = kataCari !== '';
  const kataCariRapi = kataCari.trim().toLowerCase();
  const daftarHasilCari =
    kataCariRapi === ''
      ? daftarApk
      : daftarApk.filter(
          (item) =>
            item.nama.toLowerCase().includes(kataCariRapi) ||
            item.subnama.toLowerCase().includes(kataCariRapi)
        );
  const jumlahHasilCari = daftarHasilCari.length;
  const rataRataBintangPerApk = useMemo(
    () => buatPetaRataRataBintang(daftarApk, daftarUlasan),
    [daftarApk, daftarUlasan]
  );
  const teksKosong = punyaKataCari
    ? 'Tidak ada APK yang cocok'
    : 'Belum ada APK';
  const teksPetunjukKosong = punyaKataCari
    ? 'Coba kata kunci lain.'
    : undefined;
  log.info({ kataCari, jumlahHasilCari });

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
      <Column style={{ flex: 1, paddingHorizontal: Spacing.one }}>
        <LegendList
          style={{ flex: 1 }}
          data={daftarHasilCari}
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
          ListEmptyComponent={
            <Column
              style={{
                alignItems: 'center',
                gap: Spacing.half,
                paddingTop: Spacing.two,
              }}
            >
              <ThemedText>{teksKosong}</ThemedText>
              {teksPetunjukKosong ? (
                <ThemedText type="small" themeColor="textSecondary">
                  {teksPetunjukKosong}
                </ThemedText>
              ) : null}
            </Column>
          }
        />
      </Column>
    </SafeArea>
  );
}
