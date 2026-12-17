import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';

import {
  SafeArea,
  SizedBox,
  ThemedText,
} from '../../shared_react_native/src/componen';
import { log } from '../../shared_react_native/src/log/logger';
import { Spacing } from '../../shared_react_native/src/tema/theme';
import { useTheme } from '../../shared_react_native/src/tema/use-theme';

import type { ApkDummy } from '@/dummy/apk-dummy';
import { parsingRuteGithub } from '@/lib/ukuran-apk';
import { ambilSemuaApk } from '@/repo/apk-repo';

interface PembaruanApkItem extends ApkDummy {
  versiTerbaru?: string;
  perluUpdate: boolean;
}

type TabKunci = 'semua' | 'update';

export default function PembaruanApk() {
  const tema = useTheme();
  const [tabAktif, setTabAktif] = useState<TabKunci>('semua');
  const [daftar, setDaftar] = useState<PembaruanApkItem[]>([]);
  const [memuat, setMemuat] = useState(true);
  const [kesalahan, setKesalahan] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const semua = await ambilSemuaApk();

        const hasil: PembaruanApkItem[] = [];

        for (const apk of semua) {
          let versiTerbaru: string | undefined;
          let perluUpdate = false;

          if (apk.urlApk && Platform.OS === 'android') {
            const rute = parsingRuteGithub(apk.urlApk);
            if (rute) {
              versiTerbaru = rute.tag;
              perluUpdate = apk.versi !== undefined && apk.versi !== rute.tag;
            }
          }

          hasil.push({ ...apk, versiTerbaru, perluUpdate });
        }

        setDaftar(hasil);
        setMemuat(false);
      } catch (e) {
        const pesan = e instanceof Error ? e.message : String(e);
        setKesalahan(pesan);
        setMemuat(false);
        log.error({ operasi: 'muatPembaruanApk', pesanKesalahan: pesan });
      }
    })();
  }, []);

  const daftarDitampilkan = useMemo(() => {
    if (tabAktif === 'update') {
      return daftar.filter((item) => item.perluUpdate);
    }
    return daftar;
  }, [daftar, tabAktif]);

  const renderTab = (kunci: TabKunci, label: string) => {
    const aktif = tabAktif === kunci;
    return (
      <Pressable
        onPress={() => setTabAktif(kunci)}
        style={[
          style.tab,
          aktif && style.tabAktif,
          { borderBottomColor: aktif ? tema.text : 'transparent' },
        ]}
      >
        <ThemedText
          type="smallBold"
          style={{
            color: aktif ? tema.text : tema.textSecondary,
          }}
        >
          {label}
        </ThemedText>
      </Pressable>
    );
  };

  const renderBaris = useCallback(
    ({ item }: { item: PembaruanApkItem }) => (
      <View style={style.baris}>
        <View style={style.info}>
          <ThemedText type="smallBold">{item.nama}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {item.applicationId}
          </ThemedText>
        </View>
        <View style={style.versi}>
          {item.perluUpdate ? (
            <ThemedText type="small" style={{ color: '#d32f2f' }}>
              Update tersedia
            </ThemedText>
          ) : (
            <ThemedText type="small" themeColor="textSecondary">
              Versi: {item.versi ?? '-'}
            </ThemedText>
          )}
        </View>
      </View>
    ),
    []
  );

  if (memuat) {
    return (
      <SafeArea style={style.kontainer}>
        <View style={style.pusat}>
          <ActivityIndicator size="large" />
          <ThemedText type="small" themeColor="textSecondary">
            Memuat data APK…
          </ThemedText>
        </View>
      </SafeArea>
    );
  }

  if (kesalahan) {
    return (
      <SafeArea style={style.kontainer}>
        <View style={style.pusat}>
          <ThemedText type="small" style={{ color: '#d32f2f' }}>
            Gagal memuat data: {kesalahan}
          </ThemedText>
        </View>
      </SafeArea>
    );
  }

  return (
    <SafeArea style={style.kontainer}>
      <View style={style.header}>
        <ThemedText type="subtitle">Pembaruan APK</ThemedText>
      </View>

      <View style={style.tabBar}>
        {renderTab('semua', 'Semua APK')}
        {renderTab('update', 'Bisa Diupdate')}
      </View>

      <View style={style.kontainer}>
        {daftarDitampilkan.length === 0 ? (
          <View style={style.kosong}>
            <ThemedText type="small" themeColor="textSecondary">
              {tabAktif === 'update'
                ? 'Tidak ada APK yang perlu update.'
                : 'Tidak ada data APK.'}
            </ThemedText>
          </View>
        ) : (
          <FlatList
            data={daftarDitampilkan}
            keyExtractor={(item) => item.id}
            renderItem={renderBaris}
            ItemSeparatorComponent={() => <SizedBox height={Spacing.half} />}
            contentContainerStyle={style.daftar}
          />
        )}
      </View>
    </SafeArea>
  );
}

const style = StyleSheet.create({
  kontainer: {
    flex: 1,
  },
  header: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  tabBar: {
    flexDirection: 'row',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.one,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: Spacing.one,
    borderBottomWidth: 2,
  },
  tabAktif: {},
  baris: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  info: {
    flex: 1,
  },
  versi: {
    minWidth: 120,
    alignItems: 'flex-end',
  },
  daftar: {
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.three,
  },
  pusat: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kosong: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
  },
});
