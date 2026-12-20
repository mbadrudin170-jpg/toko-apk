import { LegendList } from '@legendapp/list/react-native';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  RefreshControl,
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

interface HasilCekVersi {
  versiTerbaru?: string;
  perluUpdate: boolean;
}

type TabKunci = 'semua' | 'update';

const TABEL_TAB: ReadonlyArray<{ kunci: TabKunci; label: string }> = [
  { kunci: 'semua', label: 'Semua APK' },
  { kunci: 'update', label: 'Bisa Diupdate' },
];

const WARNA_PERINGATAN = '#d32f2f';

function cekVersiTerbaru(apk: ApkDummy): HasilCekVersi {
  if (!apk.urlApk || Platform.OS !== 'android') {
    return { versiTerbaru: undefined, perluUpdate: false };
  }

  const rute = parsingRuteGithub(apk.urlApk);
  if (!rute) {
    return { versiTerbaru: undefined, perluUpdate: false };
  }

  const versiTerbaru = rute.tag;
  const perluUpdate =
    apk.versi !== undefined && apk.versi !== '' && apk.versi !== versiTerbaru;

  return { versiTerbaru, perluUpdate };
}

function BarisPembaruanApk({ item }: { item: PembaruanApkItem }) {
  return (
    <View style={style.baris} key={item.id}>
      <View style={style.info}>
        <ThemedText type="smallBold">{item.nama}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {item.applicationId}
        </ThemedText>
      </View>
      <View style={style.versi}>
        {item.perluUpdate ? (
          <ThemedText type="small" style={{ color: WARNA_PERINGATAN }}>
            Update tersedia
          </ThemedText>
        ) : (
          <ThemedText type="small" themeColor="textSecondary">
            Versi: {item.versi ?? '-'}
          </ThemedText>
        )}
      </View>
    </View>
  );
}

function TabPembaruan({
  kunci,
  label,
  aktif,
  onTekan,
}: {
  kunci: TabKunci;
  label: string;
  aktif: boolean;
  onTekan: (kunci: TabKunci) => void;
}) {
  const tema = useTheme();
  return (
    <Pressable
      key={kunci}
      onPress={() => onTekan(kunci)}
      style={[
        style.tab,
        { borderBottomColor: aktif ? tema.text : 'transparent' },
      ]}
      testID={`tab-${kunci}`}
    >
      <ThemedText
        type="smallBold"
        style={{ color: aktif ? tema.text : tema.textSecondary }}
      >
        {label}
      </ThemedText>
    </Pressable>
  );
}

export default function PembaruanApk() {
  const [tabAktif, setTabAktif] = useState<TabKunci>('semua');
  const [daftar, setDaftar] = useState<PembaruanApkItem[]>([]);
  const [memuat, setMemuat] = useState(true);
  const [kesalahan, setKesalahan] = useState<string | null>(null);
  const [merefresh, setMerefresh] = useState(false);

  const muatData = useCallback(async (): Promise<void> => {
    try {
      log.debug({ operasi: 'muatPembaruanApk', status: 'memulai' });
      const semua = await ambilSemuaApk();

      log.debug({ operasi: 'muatPembaruanApk', jumlahDiterima: semua.length });

      const hasil: PembaruanApkItem[] = semua.map((apk) => {
        const cek = cekVersiTerbaru(apk);
        log.debug({
          operasi: 'cekVersiTerbaru',
          id: apk.id,
          nama: apk.nama,
          versiLokal: apk.versi,
          versiTerbaru: cek.versiTerbaru,
          perluUpdate: cek.perluUpdate,
        });
        return {
          ...apk,
          versiTerbaru: cek.versiTerbaru,
          perluUpdate: cek.perluUpdate,
        };
      });

      log.debug({ operasi: 'muatPembaruanApk', jumlahDiproses: hasil.length });

      setDaftar(hasil);
      setMemuat(false);
      setKesalahan(null);
    } catch (e) {
      const pesan = e instanceof Error ? e.message : String(e);
      const pesanTampilan = formatPesanKesalahan(pesan);
      setKesalahan(pesanTampilan);
      setMemuat(false);
      log.error({
        operasi: 'muatPembaruanApk',
        pesanKesalahan: pesan,
        pesanTampilan: pesanTampilan,
      });
    } finally {
      setMerefresh(false);
    }
  }, []);

  useEffect(() => {
    void (async () => {
      await muatData();
    })();
  }, [muatData]);

  const daftarDitampilkan = useMemo(() => {
    if (tabAktif === 'update') {
      return daftar.filter((item) => item.perluUpdate);
    }
    return daftar;
  }, [daftar, tabAktif]);

  const handlePilihTab = useCallback((kunci: TabKunci) => {
    setTabAktif(kunci);
  }, []);

  const handleCobaLagi = useCallback(() => {
    setKesalahan(null);
    setMemuat(true);
    setMerefresh(true);
    void muatData();
  }, [muatData]);

  if (memuat) {
    return (
      <SafeArea style={style.kontainer} testID="layar-pembaruan-muat">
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
      <SafeArea style={style.kontainer} testID="layar-pembaruan-kesalahan">
        <View style={style.pusat}>
          <ThemedText type="small" style={{ color: WARNA_PERINGATAN }}>
            Gagal memuat data: {kesalahan}
          </ThemedText>
          <Pressable
            onPress={handleCobaLagi}
            style={style.tombolCobaLagi}
            testID="tombol-coba-lagi"
          >
            <ThemedText type="smallBold" themeColor="text">
              Coba lagi
            </ThemedText>
          </Pressable>
        </View>
      </SafeArea>
    );
  }

  return (
    <SafeArea style={style.kontainer} testID="layar-pembaruan">
      <View style={style.header}>
        <ThemedText type="subtitle">Pembaruan APK</ThemedText>
      </View>

      <View style={style.tabBar}>
        {TABEL_TAB.map(({ kunci, label }) => (
          <TabPembaruan
            key={kunci}
            kunci={kunci}
            label={label}
            aktif={tabAktif === kunci}
            onTekan={handlePilihTab}
          />
        ))}
      </View>

      <View style={style.kontainer}>
        {daftarDitampilkan.length === 0 ? (
          <View style={style.kosong} testID="kosong-data">
            <ThemedText type="small" themeColor="textSecondary">
              {tabAktif === 'update'
                ? 'Tidak ada APK yang perlu update.'
                : 'Tidak ada data APK.'}
            </ThemedText>
          </View>
        ) : (
          <LegendList
            data={daftarDitampilkan}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => <BarisPembaruanApk item={item} />}
            ItemSeparatorComponent={() => <SizedBox height={Spacing.half} />}
            contentContainerStyle={style.daftar}
            refreshControl={
              <RefreshControl
                refreshing={merefresh}
                onRefresh={handleCobaLagi}
              />
            }
            testID="daftar-pembaruan"
            style={{ flex: 1 }}
            recycleItems
          />
        )}
      </View>
    </SafeArea>
  );
}

function formatPesanKesalahan(pesan: string): string {
  const rendah = pesan.toLowerCase();
  if (rendah.includes('network') || rendah.includes('fetch')) {
    return 'Tidak dapat terhubung ke jaringan. Periksa koneksi internet.';
  }
  if (rendah.includes('supabase') || rendah.includes('database')) {
    return 'Gagal mengambil data dari server. Silakan coba lagi.';
  }
  return 'Terjadi kesalahan saat memuat data. Silakan coba lagi.';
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
  tombolCobaLagi: {
    marginTop: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.one,
  },
});
