import { Ionicons } from '@expo/vector-icons';
import { LegendList } from '@legendapp/list/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import { File, Paths, type DownloadTask } from 'expo-file-system';
import {
  EncodingType,
  getContentUriAsync,
  readAsStringAsync,
} from 'expo-file-system/legacy';
import { Image } from 'expo-image';
import * as IntentLauncher from 'expo-intent-launcher';
import * as Network from 'expo-network';
import { router, useLocalSearchParams } from 'expo-router';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Keyboard,
  Modal,
  Pressable,
  StyleSheet,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import { z } from 'zod';

import {
  AppBar,
  Column,
  Row,
  SafeArea,
  SizedBox,
  ThemedText,
} from '../../shared_react_native/src/componen';
import { InputTeks } from '../../shared_react_native/src/componen/input-text/input-teks';
import { useToastStore } from '../../shared_react_native/src/componen/toast/toast-store';
import {
  jepitAngka,
  pemformatJumlahRingkas,
} from '../../shared_react_native/src/format';
import {
  ambilPesanKesalahan,
  log,
} from '../../shared_react_native/src/log/logger';
import { Spacing } from '../../shared_react_native/src/tema/theme';
import { useTheme } from '../../shared_react_native/src/tema/use-theme';

import { LabelBintang } from '@/components/label-bintang';
import type { ApkDummy } from '@/dummy/apk-dummy';
import type { KoleksiDummy } from '@/dummy/koleksi-dummy';
import type { UlasanDummy } from '@/dummy/ulasan-dummy';
import { useApkStore } from '@/store/apk-store';
import { useKoleksiStore } from '@/store/koleksi-store';
import { useSesiStore } from '@/store/sesi-store';
import { useUlasanStore } from '@/store/ulasan-store';

// ============================================================================
// Konstanta
// ============================================================================

// Rasio aspek default untuk gambar koleksi saat dimensi belum diketahui.
const RASIO_GAMBAR_AWAL = 9 / 16;

// Persentase maksimum untuk indikator progres unduhan.
const PERSEN_MAKSIMUM = 100;

// Tipe MIME berkas APK Android.
const TIPE_MIME_APK = 'application/vnd.android.package-archive';

// Aksi intent Android untuk membuka berkas dengan pemasang aplikasi sistem.
const AKSI_LIHAT_ANDROID = 'android.intent.action.VIEW';
// FLAG_GRANT_READ_URI_PERMISSION (1) agar pemasang APK dapat membaca berkas lewat content URI.
const FLAG_BACA_URI = 1;
// RESULT_OK (-1) berarti pemasangan berhasil diselesaikan pengguna.
const KODE_HASIL_BERHASIL = -1;

// Konstanta progres lingkaran unduhan.
const SUDUT_AWAL_PROGRES = -90;
const DIAMETER_LINGKARAN_PROGRES = 64;
const LEBAR_GARIS_PROGRES = 4;
const PADDING_LINGKARAN_PROGRES = 8;
const DIAMETER_KANVAS_PROGRES =
  DIAMETER_LINGKARAN_PROGRES + PADDING_LINGKARAN_PROGRES * 2;
const JARI_TOMBOL_PROGRES = 8;
const LEBAR_GARIS_TOMBOL_PROGRES = 2;

// Kunci penyimpanan progres unduhan per APK di AsyncStorage (lokal saja).
const KUNCI_PROGRES_UNDUHAN = 'unduhan_progres_v1';
const kunciProgres = (idApk: string) => `${KUNCI_PROGRES_UNDUHAN}:${idApk}`;

const ProgresUnduhanSchema = z.object({
  persenUnduhan: z.number(),
  byteTerunduh: z.number(),
  byteTotal: z.number(),
  urlApk: z.string(),
  namaApk: z.string(),
});

type ProgresUnduhanTersimpan = z.infer<typeof ProgresUnduhanSchema>;

// ============================================================================
// Hook: useDataUriGambar
// Mengonversi gambar berkas lokal (file://) menjadi Data URI agar dapat
// ditampilkan oleh komponen Image expo-image. Digunakan oleh BarisKoleksi
// dan modal koleksi di DetailApk.
// ============================================================================

interface HasilDataUriGambar {
  dataUri: string | null;
  gagalMuat: boolean;
}

function useDataUriGambar(
  gambar: string | undefined | null
): HasilDataUriGambar {
  const [dataUri, setDataUri] = useState<string | null>(null);
  const [gagalMuat, setGagalMuat] = useState<boolean>(false);

  useEffect(() => {
    const konversiKeDataUri = async () => {
      if (!gambar?.startsWith('file://')) {
        setDataUri(null);
        setGagalMuat(false);
        return;
      }
      try {
        const base64 = await readAsStringAsync(gambar, {
          encoding: EncodingType.Base64,
        });
        const tipeMime = gambar.endsWith('.png') ? 'image/png' : 'image/jpeg';
        const uriBaru = `data:${tipeMime};base64,${base64}`;
        log.debug({
          gambar,
          tipeMime,
          keterangan: 'gambar dikonversi ke data uri',
        });
        setDataUri(uriBaru);
        setGagalMuat(false);
      } catch (e) {
        const pesan = ambilPesanKesalahan(e);
        log.error({ gambar, pesanKesalahan: pesan });
        setDataUri(null);
        setGagalMuat(true);
      }
    };

    konversiKeDataUri().catch((e) => {
      const pesan = ambilPesanKesalahan(e);
      log.error({ gambar, pesanKesalahan: pesan });
      setDataUri(null);
      setGagalMuat(true);
    });
  }, [gambar]);

  return { dataUri, gagalMuat };
}

// ============================================================================
// Komponen: BagianDetailApk
// Menampilkan informasi detail APK (nama, subnama, bintang, ukuran, unduhan).
// ============================================================================

interface BagianDetailApkProps {
  apk: ApkDummy;
  rataRataBintangTeks: string;
  jumlahUlasanTeks: string;
  unduh: () => Promise<void>;
  onBerikanUlasan: () => void;
}

const BagianDetailApk = memo(function BagianDetailApk({
  apk,
  rataRataBintangTeks,
  jumlahUlasanTeks,
  unduh,
  onBerikanUlasan,
}: BagianDetailApkProps) {
  const tema = useTheme();
  const { logo, nama, subnama, tipeUkuran, ukuran, urlApk, jumlahUnduhan } =
    apk;
  const ukuranTeks = `${ukuran} ${tipeUkuran}`;
  const jumlahUnduhanTeks = pemformatJumlahRingkas.format(jumlahUnduhan);
  const punyaUrlApk = urlApk.length > 0;
  log.debug({
    nama,
    rataRataBintangTeks,
    jumlahUlasanTeks,
    ukuranTeks,
    jumlahUnduhanTeks,
    punyaUrlApk,
  });

  return (
    <Column>
      <Row>
        <Image contentFit="cover" source={{ uri: logo }} style={styles.logo} />
        <Column>
          <ThemedText>{nama}</ThemedText>
          <ThemedText>{subnama}</ThemedText>
        </Column>
      </Row>
      <Row style={styles.barStatistik}>
        <Column style={styles.kolomStatistik}>
          <LabelBintang rataRataBintangTeks={rataRataBintangTeks} />
          <ThemedText type="small" themeColor="textSecondary">
            {jumlahUlasanTeks} ulasan
          </ThemedText>
        </Column>
        <Column style={styles.kolomStatistik}>
          <Ionicons name="cube-sharp" size={20} color={tema.textSecondary} />
          <ThemedText type="small" themeColor="textSecondary">
            {ukuranTeks}
          </ThemedText>
        </Column>
        <Column style={styles.kolomStatistik}>
          <Ionicons
            name="download-sharp"
            size={20}
            color={tema.textSecondary}
          />
          <ThemedText type="small" themeColor="textSecondary">
            {jumlahUnduhanTeks}
          </ThemedText>
        </Column>
      </Row>
      <TouchableOpacity
        onPress={unduh}
        style={[
          styles.tombolInstall,
          { backgroundColor: tema.backgroundSelected },
        ]}
      >
        <Ionicons name="download-outline" size={20} color={tema.text} />
        <ThemedText>Install</ThemedText>
      </TouchableOpacity>
      <TouchableOpacity
        onPress={onBerikanUlasan}
        style={[
          styles.tombolInstall,
          { backgroundColor: tema.backgroundElement },
        ]}
      >
        <Ionicons name="chatbubble-outline" size={20} color={tema.text} />
        <ThemedText>Berikan Ulasan</ThemedText>
      </TouchableOpacity>
      {!punyaUrlApk && (
        <ThemedText
          type="small"
          themeColor="textSecondary"
          style={styles.teksKeterangan}
        >
          Berkas APK belum tersedia untuk aplikasi ini.
        </ThemedText>
      )}
    </Column>
  );
});

// ============================================================================
// Komponen: BagianMengunduh
// Menampilkan indikator progres unduhan dalam bentuk lingkaran SVG.
// ============================================================================

interface BagianMengunduhProps {
  apk: ApkDummy;
  batal: () => void;
  persenUnduhan: number;
}

const BagianMengunduh = memo(function BagianMengunduh({
  apk,
  batal,
  persenUnduhan,
}: BagianMengunduhProps) {
  const tema = useTheme();
  const { logo, nama, tipeUkuran, ukuran } = apk;
  log.debug({ nama });

  const persenTerjepit = jepitAngka(persenUnduhan, 0, PERSEN_MAKSIMUM);
  const ukuranUnduhanTeks = `${ukuran} ${tipeUkuran}`;

  // Perhitungan geometri lingkaran progres hanya bergantung pada konstanta
  // dan persenUnduhan, sehingga di-memoisasi untuk tidak diulang setiap render.
  const geometriProgres = useMemo(() => {
    const jariJari = (DIAMETER_LINGKARAN_PROGRES - LEBAR_GARIS_PROGRES) / 2;
    const titikPusat = DIAMETER_KANVAS_PROGRES / 2;
    const keliling = 2 * Math.PI * jariJari;
    const nilaiProgres = persenTerjepit / PERSEN_MAKSIMUM;
    const offsetProgres = keliling * (1 - nilaiProgres);
    const sudutProgres =
      ((SUDUT_AWAL_PROGRES + nilaiProgres * 360) * Math.PI) / 180;
    const posisiTombolX = titikPusat + jariJari * Math.cos(sudutProgres);
    const posisiTombolY = titikPusat + jariJari * Math.sin(sudutProgres);
    return {
      jariJari,
      titikPusat,
      keliling,
      offsetProgres,
      posisiTombolX,
      posisiTombolY,
    };
  }, [persenTerjepit]);

  const {
    jariJari,
    titikPusat,
    keliling,
    offsetProgres,
    posisiTombolX,
    posisiTombolY,
  } = geometriProgres;

  return (
    <Row style={styles.barMengunduh}>
      <View
        accessibilityValue={{
          max: PERSEN_MAKSIMUM,
          min: 0,
          now: persenTerjepit,
        }}
        style={styles.wadahLogoProgres}
      >
        <Svg
          height={DIAMETER_KANVAS_PROGRES}
          style={styles.lingkaranProgres}
          width={DIAMETER_KANVAS_PROGRES}
        >
          <Circle
            cx={titikPusat}
            cy={titikPusat}
            fill="none"
            r={jariJari}
            stroke={tema.backgroundElement}
            strokeWidth={LEBAR_GARIS_PROGRES}
          />
          <Circle
            cx={titikPusat}
            cy={titikPusat}
            fill="none"
            r={jariJari}
            stroke={tema.text}
            strokeDasharray={[keliling, keliling]}
            strokeDashoffset={offsetProgres}
            strokeWidth={LEBAR_GARIS_PROGRES}
            transform={`rotate(${SUDUT_AWAL_PROGRES} ${titikPusat} ${titikPusat})`}
          />
          <Circle
            cx={posisiTombolX}
            cy={posisiTombolY}
            fill={tema.text}
            r={JARI_TOMBOL_PROGRES}
            stroke={tema.background}
            strokeWidth={LEBAR_GARIS_TOMBOL_PROGRES}
          />
        </Svg>
        <Image
          contentFit="cover"
          source={{ uri: logo }}
          style={styles.logoProgres}
        />
      </View>
      <Column style={styles.kolomMengunduh}>
        <ThemedText>{nama}</ThemedText>
        <ThemedText type="small">
          {persenTerjepit}% dari {ukuranUnduhanTeks}
        </ThemedText>
      </Column>
      <TouchableOpacity
        onPress={batal}
        style={[
          styles.tombolBatal,
          { backgroundColor: tema.backgroundElement },
        ]}
      >
        <ThemedText themeColor="textSecondary">Batal</ThemedText>
      </TouchableOpacity>
    </Row>
  );
});

// ============================================================================
// Komponen: BarisKoleksi
// Baris item koleksi dalam daftar horizontal di layar detail APK.
// ============================================================================

interface BarisKoleksiProps {
  koleksi: KoleksiDummy;
  tinggiGambar: number;
  padaPilih: (koleksi: KoleksiDummy) => void;
}

const BarisKoleksi = memo(function BarisKoleksi({
  koleksi,
  tinggiGambar,
  padaPilih,
}: BarisKoleksiProps) {
  const [rasioDimuat, setRasioDimuat] = useState<{
    alamat: string;
    rasio: number;
  } | null>(null);
  const { gambar, nomor } = koleksi;
  const tema = useTheme();
  const [gagalMuatGambar, setGagalMuatGambar] = useState<boolean>(false);
  log.debug({ nomor, tinggiGambar, gambar });

  // Konversi file:// ke Data URI melalui hook bersama.
  const { dataUri, gagalMuat: gagalMuatKonversi } = useDataUriGambar(gambar);

  const tanganiMuatGambar = (lebar: number, tinggi: number) => {
    if (lebar > 0 && tinggi > 0) {
      setRasioDimuat({ alamat: gambar, rasio: lebar / tinggi });
      log.debug({ nomor, gambar, lebar, tinggi, rasio: lebar / tinggi });
    }
  };

  const tanganiGagalMuatGambar = () => {
    setGagalMuatGambar(true);
    log.warn({ nomor, gambar, keterangan: 'gagal memuat gambar koleksi' });
  };

  const rasioGambar =
    rasioDimuat?.alamat === gambar ? rasioDimuat.rasio : RASIO_GAMBAR_AWAL;

  const uriUntukDitampilkan = dataUri ?? gambar;
  const gagalTotal = gagalMuatGambar || gagalMuatKonversi;

  return (
    <Pressable onPress={() => padaPilih(koleksi)}>
      {gagalTotal ? (
        <View
          style={[
            styles.gambar,
            {
              height: tinggiGambar,
              aspectRatio: rasioGambar,
              backgroundColor: tema.backgroundElement,
            },
          ]}
        >
          <Ionicons name="image-outline" size={24} color={tema.textSecondary} />
        </View>
      ) : (
        <Image
          source={{ uri: uriUntukDitampilkan }}
          style={[
            styles.gambar,
            { height: tinggiGambar, aspectRatio: rasioGambar },
          ]}
          contentFit="cover"
          onLoad={(event) => {
            const lebar = event.source.width;
            const tinggi = event.source.height;
            tanganiMuatGambar(lebar, tinggi);
          }}
          onError={tanganiGagalMuatGambar}
        />
      )}
    </Pressable>
  );
});

// ============================================================================
// Komponen: BarisUlasan
// Menampilkan satu ulasan APK (nama pengguna, bintang, komentar).
// ============================================================================

interface BarisUlasanProps {
  ulasan: UlasanDummy;
}

const BarisUlasan = memo(function BarisUlasan({ ulasan }: BarisUlasanProps) {
  log.debug({
    idUlasan: ulasan.id,
    idApk: ulasan.idApk,
    bintang: ulasan.bintang,
  });

  const bintangTeks = '★'.repeat(ulasan.bintang);
  const kosongTeks = '☆'.repeat(5 - ulasan.bintang);

  return (
    <Column style={styles.barisUlasan}>
      <Row style={styles.barUlasanHeader}>
        <ThemedText type="small" themeColor="textSecondary">
          Pengguna {ulasan.idPengguna}
        </ThemedText>
        <ThemedText type="small" style={styles.teksBintang}>
          {bintangTeks}
          {kosongTeks}
        </ThemedText>
      </Row>
      <ThemedText type="small">{ulasan.ulasan}</ThemedText>
    </Column>
  );
});

// ============================================================================
// Komponen: FormulirUlasanModal
// Modal untuk menginput ulasan baru (bintang + komentar).
// ============================================================================

const BINTANG_PILIHAN = [1, 2, 3, 4, 5];

interface FormulirUlasanModalProps {
  visible: boolean;
  idApk: string;
  idPengguna: string | undefined;
  padaTutup: () => void;
  padaKirim: (ulasan: UlasanDummy) => Promise<void>;
}

const FormulirUlasanModal = memo(function FormulirUlasanModal({
  visible,
  idApk,
  idPengguna,
  padaTutup,
  padaKirim,
}: FormulirUlasanModalProps) {
  const tema = useTheme();
  const tampilkanGagal = useToastStore((state) => state.tampilkanGagal);
  const [bintangTerpilih, setBintangTerpilih] = useState<number>(0);
  const [komentar, setKomentar] = useState<string>('');
  const [sedangMengirim, setSedangMengirim] = useState<boolean>(false);
  log.debug({ visible, idApk, idPengguna, bintangTerpilih, sedangMengirim });

  const tanganiPilihBintang = (bintang: number) => {
    setBintangTerpilih(bintang);
    log.debug({ bintangTerpilih: bintang });
  };

  const tanganiKirim = async () => {
    if (sedangMengirim) {
      log.warn({
        idApk,
        keterangan: 'pengiriman ulasan sedang berjalan, klik kirim diabaikan',
      });
      return;
    }
    if (idPengguna === undefined) {
      log.warn({ idApk, keterangan: 'pengguna belum masuk' });
      tampilkanGagal('Masuk dahulu untuk memberikan ulasan.');
      return;
    }
    if (bintangTerpilih === 0 || komentar.trim().length === 0) {
      log.warn({
        idApk,
        bintangTerpilih,
        komentarPanjang: komentar.length,
        keterangan:
          'tidak dapat mengirim ulasan karena bintang atau komentar kosong',
      });
      return;
    }
    const ulasanBaru: UlasanDummy = {
      id: Crypto.randomUUID(),
      idPengguna,
      idApk,
      ulasan: komentar,
      bintang: bintangTerpilih,
    };
    log.debug({ idApk, ulasanBaru });
    setSedangMengirim(true);
    try {
      await padaKirim(ulasanBaru);
      setBintangTerpilih(0);
      setKomentar('');
      setSedangMengirim(false);
      log.debug({
        idUlasan: ulasanBaru.id,
        idApk,
        keterangan: 'ulasan berhasil disimpan',
      });
      padaTutup();
    } catch (kesalahan) {
      const pesanKesalahan = ambilPesanKesalahan(kesalahan);
      setSedangMengirim(false);
      log.error({ idApk, idUlasan: ulasanBaru.id, pesanKesalahan });
      tampilkanGagal(pesanKesalahan);
    }
  };

  return (
    <Modal visible={visible} animationType="fade" onRequestClose={padaTutup}>
      <TouchableOpacity
        onPress={() => {
          Keyboard.dismiss();
          log.debug({
            keterangan:
              'keyboard ditutup saat backdrop formulir ulasan ditekan',
          });
          padaTutup();
          log.debug({
            keterangan: 'modal ulasan ditutup melalui backdrop luar',
          });
        }}
        style={[styles.wadahModalUlasan, { backgroundColor: tema.background }]}
      >
        <Pressable
          style={styles.kontenFormulirUlasan}
          onPress={() => {
            Keyboard.dismiss();
            log.debug({
              keterangan:
                'keyboard ditutup saat area kartu formulir ulasan ditekan',
            });
          }}
          onStartShouldSetResponder={() => true}
        >
          <View>
            <ThemedText type="subtitle">Berikan Ulasan</ThemedText>
            <Row style={styles.barBintang}>
              {BINTANG_PILIHAN.map((bintang) => (
                <Pressable
                  key={bintang}
                  onPress={() => tanganiPilihBintang(bintang)}
                  style={[
                    styles.tombolBintang,
                    bintang <= bintangTerpilih && styles.tombolBintangTerpilih,
                  ]}
                >
                  <Ionicons
                    name="star"
                    size={24}
                    color={
                      bintang <= bintangTerpilih
                        ? '#F5A623'
                        : tema.textSecondary
                    }
                  />
                </Pressable>
              ))}
            </Row>
            <InputTeks
              label="Komentar"
              value={komentar}
              onChangeText={setKomentar}
              kontainerStyle={styles.kontainerInputKomentar}
            />
            <Row style={styles.barTombolUlasan}>
              <TouchableOpacity
                onPress={padaTutup}
                style={[
                  styles.tombolBatalUlasan,
                  { backgroundColor: tema.backgroundElement },
                ]}
              >
                <ThemedText themeColor="textSecondary">Batal</ThemedText>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={tanganiKirim}
                disabled={sedangMengirim}
                style={[
                  styles.tombolKirimUlasan,
                  { backgroundColor: tema.backgroundSelected },
                  sedangMengirim && styles.tombolKirimUlasanMengirim,
                ]}
              >
                <ThemedText>
                  {sedangMengirim ? 'Mengirim...' : 'Kirim'}
                </ThemedText>
              </TouchableOpacity>
            </Row>
          </View>
        </Pressable>
      </TouchableOpacity>
    </Modal>
  );
});

// Helper: simpan progres unduhan per APK ke AsyncStorage (lokal saja).
const simpanProgresUnduhan = async (
  idApk: string,
  data: {
    persenUnduhan: number;
    byteTerunduh: number;
    byteTotal: number;
    urlApk: string;
    namaApk: string;
  }
): Promise<void> => {
  try {
    await AsyncStorage.setItem(kunciProgres(idApk), JSON.stringify(data));
    log.debug({ idApk, data, keterangan: 'progres unduhan disimpan ke lokal' });
  } catch (e) {
    log.warn({
      idApk,
      pesanKesalahan: ambilPesanKesalahan(e),
      keterangan: 'gagal menyimpan progres unduhan ke lokal',
    });
  }
};

// Helper: muat progres unduhan per APK dari AsyncStorage.
const muatProgresUnduhan = async (
  idApk: string,
  setProgres: (nilai: ProgresUnduhanTersimpan | null) => void
): Promise<void> => {
  try {
    const tersimpan = await AsyncStorage.getItem(kunciProgres(idApk));
    if (tersimpan) {
      const hasil = ProgresUnduhanSchema.safeParse(JSON.parse(tersimpan));
      if (hasil.success) {
        setProgres(hasil.data);
        log.debug({
          idApk,
          data: hasil.data,
          keterangan: 'progres unduhan dimuat dari lokal',
        });
      } else {
        log.warn({
          idApk,
          keterangan: 'format progres unduhan tersimpan tidak valid, diabaikan',
        });
      }
    }
  } catch (e) {
    log.warn({
      idApk,
      pesanKesalahan: ambilPesanKesalahan(e),
      keterangan: 'gagal memuat progres unduhan dari lokal',
    });
  }
};

// Helper: hapus progres unduhan per APK dari AsyncStorage.
const hapusProgresUnduhan = async (
  idApk: string,
  setProgres: (nilai: ProgresUnduhanTersimpan | null) => void
): Promise<void> => {
  try {
    await AsyncStorage.removeItem(kunciProgres(idApk));
    setProgres(null);
    log.debug({ idApk, keterangan: 'progres unduhan dihapus dari lokal' });
  } catch (e) {
    log.warn({
      idApk,
      pesanKesalahan: ambilPesanKesalahan(e),
      keterangan: 'gagal menghapus progres unduhan dari lokal',
    });
  }
};

// ============================================================================
// Komponen: DetailApk
// Layar detail APK utama dengan navigasi, statistik ulasan, daftar koleksi,
// daftar ulasan, dan alur unduhan/pemasangan APK.
// ============================================================================

export default function DetailApk() {
  const { height: tinggiLayar } = useWindowDimensions();
  const insetModal = useSafeAreaInsets();
  const tema = useTheme();
  const paramIdMentah = useLocalSearchParams<{
    id?: string | string[];
  }>().id;
  const id = Array.isArray(paramIdMentah) ? paramIdMentah[0] : paramIdMentah;
  log.debug({ id });

  // ==================== Kelompok useState ====================
  const [mengunduh, setMengunduh] = useState(false);
  const [persenUnduhan, setPersenUnduhan] = useState(0);
  const [modalTampil, setModalTampil] = useState(false);
  const [koleksiDipilih, setKoleksiDipilih] = useState<
    KoleksiDummy | undefined
  >(undefined);
  const [pesanKesalahanUnduhan, setPesanKesalahanUnduhan] = useState<
    string | null
  >(null);
  const [modalUlasanTampil, setModalUlasanTampil] = useState<boolean>(false);
  const [progresTersimpan, setProgresTersimpan] =
    useState<ProgresUnduhanTersimpan | null>(null);
  const [koneksiAktif, setKoneksiAktif] = useState<boolean | null>(null);

  // ==================== Kelompok useRef ====================
  const berkasUnduhanRef = useRef<DownloadTask | null>(null);
  const mengunduhRef = useRef(mengunduh);
  const persenUnduhanRef = useRef(persenUnduhan);
  const koneksiAktifRef = useRef(koneksiAktif);
  const progresTersimpanRef = useRef(progresTersimpan);

  // ==================== Selektor store ====================
  const daftarApk = useApkStore((state) => state.daftarApk);
  const semuaKoleksi = useKoleksiStore((state) => state.daftarKoleksiStore);
  const daftarUlasan = useUlasanStore((state) => state.daftarUlasan);
  const tambahUlasan = useUlasanStore((state) => state.tambahUlasan);
  const idPenggunaMasuk = useSesiStore((state) => state.idPenggunaMasuk);

  // ==================== Nilai turunan ====================
  const apk =
    id === undefined ? undefined : daftarApk.find((item) => item.id === id);
  log.debug({ id, apk });

  const statistikUlasan = useMemo(() => {
    const daftarHasil =
      id === undefined ? [] : daftarUlasan.filter((item) => item.idApk === id);
    const jumlahHasil = daftarHasil.length;
    const totalBintang = daftarHasil.reduce(
      (total, item) => total + item.bintang,
      0
    );
    const rataRataMentah = jumlahHasil === 0 ? 0 : totalBintang / jumlahHasil;
    const rataRataBintang = Number.isFinite(rataRataMentah)
      ? rataRataMentah
      : 0;
    return { jumlahHasil, rataRataBintang };
  }, [daftarUlasan, id]);
  const rataRataBintangTeks = statistikUlasan.rataRataBintang
    .toFixed(1)
    .replace('.', ',');
  const jumlahUlasanTeks = pemformatJumlahRingkas.format(
    statistikUlasan.jumlahHasil
  );

  const daftarKoleksi = useMemo(() => {
    if (id === undefined) {
      return [];
    }
    const hasil = semuaKoleksi.filter((item) => item.idApk === id);
    const jumlahHasil = hasil.length;
    log.debug({ id, jumlahHasil });
    return hasil;
  }, [id, semuaKoleksi]);

  const daftarUlasanTerfilter = useMemo(() => {
    if (id === undefined) {
      return [];
    }
    const hasil = daftarUlasan.filter((item) => item.idApk === id);
    const jumlahHasil = hasil.length;
    log.debug({ id, jumlahHasil });
    return hasil;
  }, [daftarUlasan, id]);

  const tinggiGambarKoleksi = tinggiLayar / 3;
  const perkiraanLebarItem = tinggiGambarKoleksi * RASIO_GAMBAR_AWAL;

  // ==================== Callback ====================
  const kembali = useCallback(() => {
    const bisaKembali = router.canGoBack();
    log.debug({ bisaKembali });
    if (bisaKembali) {
      router.back();
    } else {
      router.replace('/');
    }
  }, []);

  const unduh = useCallback(async () => {
    const alamatBerkas = apk?.urlApk ?? '';
    const punyaAlamatBerkas = alamatBerkas.length > 0;
    log.debug({
      mengunduh: mengunduhRef.current,
      persenUnduhan: persenUnduhanRef.current,
      punyaAlamatBerkas,
      progresTersimpan: progresTersimpanRef.current,
      koneksiAktif: koneksiAktifRef.current,
    });
    if (!punyaAlamatBerkas || apk === undefined) {
      return;
    }
    setPesanKesalahanUnduhan(null);
    const idApk = apk.id;
    const namaUnduhan = `${idApk}.apk`;
    setPersenUnduhan(0);
    setMengunduh(true);
    try {
      const berkasTujuan = new File(Paths.document, namaUnduhan);
      const sudahAdaBerkas = berkasTujuan.exists === true;
      log.debug({ idApk, sudahAdaBerkas });
      if (sudahAdaBerkas) {
        try {
          berkasTujuan.delete();
        } catch (eHapus) {
          const pesanHapus = ambilPesanKesalahan(eHapus);
          log.warn({
            idApk,
            pesanKesalahan: pesanHapus,
            keterangan: 'gagal menghapus berkas lama sebelum unduhan baru',
          });
        }
      }
      const tugasUnduh = File.createDownloadTask(alamatBerkas, berkasTujuan, {
        onProgress: (kemajuan) => {
          const totalBaik = kemajuan.bytesWritten;
          const totalHarapan = kemajuan.totalBytes;
          const persenHitung =
            totalHarapan > 0
              ? Math.round((totalBaik / totalHarapan) * PERSEN_MAKSIMUM)
              : 0;
          const persenBaru = jepitAngka(persenHitung, 0, PERSEN_MAKSIMUM);
          log.debug({ idApk, totalBaik, totalHarapan, persenBaru });
          setPersenUnduhan(persenBaru);
          void simpanProgresUnduhan(idApk, {
            persenUnduhan: persenBaru,
            byteTerunduh: totalBaik,
            byteTotal: totalHarapan,
            urlApk: alamatBerkas,
            namaApk: apk.nama,
          });
        },
      });
      berkasUnduhanRef.current = tugasUnduh;
      const berkasHasil = await tugasUnduh.downloadAsync();
      if (berkasHasil === null) {
        const pesan = 'Unduhan tidak menghasilkan berkas.';
        setPesanKesalahanUnduhan(pesan);
        log.error({ idApk, alasan: 'unduhan tidak menghasilkan berkas' });
        return;
      }
      await hapusProgresUnduhan(idApk, setProgresTersimpan);
      setPersenUnduhan(PERSEN_MAKSIMUM);
      const alamatBerkasLokal: string = berkasHasil.uri;
      log.debug({
        idApk,
        alamatBerkasLokal,
        keterangan: 'berkas APK tersimpan di file lokal',
      });
      const alamatUntukPemasang = await getContentUriAsync(alamatBerkasLokal);
      if (alamatUntukPemasang.length === 0) {
        const pesan = 'Gagal membuat alamat content URI untuk berkas APK.';
        setPesanKesalahanUnduhan(pesan);
        log.error({ idApk, alasan: 'content URI kosong' });
        return;
      }
      log.debug({
        idApk,
        punyaAlamatUntukPemasang: alamatUntukPemasang.length > 0,
      });
      const intentHasil = await IntentLauncher.startActivityAsync(
        AKSI_LIHAT_ANDROID,
        {
          data: alamatUntukPemasang,
          flags: FLAG_BACA_URI,
          type: TIPE_MIME_APK,
        }
      );
      const kodeHasil = intentHasil.resultCode;
      log.debug({ idApk, kodeHasil });
      if (kodeHasil !== KODE_HASIL_BERHASIL) {
        const pesan = 'Pemasangan APK dibatalkan atau gagal diselesaikan.';
        setPesanKesalahanUnduhan(pesan);
        log.error({
          idApk,
          kodeHasil,
          alasan: 'pemasangan APK dibatalkan atau gagal diselesaikan',
        });
      }
    } catch (e) {
      void simpanProgresUnduhan(apk.id, {
        persenUnduhan: persenUnduhanRef.current,
        byteTerunduh: 0,
        byteTotal: 0,
        urlApk: apk.urlApk,
        namaApk: apk.nama,
      });
      const pesanKesalahan = ambilPesanKesalahan(e);
      setPesanKesalahanUnduhan(pesanKesalahan);
      log.error({ idApk: apk.id, pesanKesalahan });
    } finally {
      berkasUnduhanRef.current = null;
      setMengunduh(false);
    }
  }, [apk]);

  const batal = useCallback(() => {
    const tugasAktif = berkasUnduhanRef.current;
    const adaTugasAktif = tugasAktif !== null;
    log.debug({
      mengunduh: mengunduhRef.current,
      persenUnduhan: persenUnduhanRef.current,
      adaTugasAktif,
    });
    if (tugasAktif !== null && apk !== undefined) {
      tugasAktif.pause();
      void hapusProgresUnduhan(apk.id, setProgresTersimpan);
    }
    berkasUnduhanRef.current = null;
    setPersenUnduhan(0);
    setMengunduh(false);
    setPesanKesalahanUnduhan(null);
    setProgresTersimpan(null);
  }, [apk]);

  useEffect(() => {
    if (apk !== undefined && !mengunduhRef.current) {
      void muatProgresUnduhan(apk.id, setProgresTersimpan);
    }
  }, [apk]);

  useEffect(() => {
    let subscription:
      ReturnType<typeof Network.addNetworkStateListener> | undefined;

    const inisialisasi = async () => {
      try {
        const state = await Network.getNetworkStateAsync();
        setKoneksiAktif(state.isConnected ?? false);
        log.debug({
          state,
          keterangan: 'status koneksi jaringan diinisialisasi',
        });
      } catch (e) {
        log.warn({
          pesanKesalahan: ambilPesanKesalahan(e),
          keterangan: 'gagal memeriksa status koneksi jaringan',
        });
      }
    };

    void inisialisasi();

    subscription = Network.addNetworkStateListener((state) => {
      const sebelumnya = koneksiAktifRef.current;
      const sekarang = state.isConnected ?? false;
      setKoneksiAktif(sekarang);
      koneksiAktifRef.current = sekarang;
      log.debug({
        sebelumnya,
        sekarang,
        state,
        keterangan: 'status koneksi jaringan berubah',
      });

      // Otomatis lanjutkan unduhan jika koneksi pulih dan ada progres tersimpan.
      if (
        !sebelumnya &&
        sekarang &&
        apk !== undefined &&
        !mengunduhRef.current &&
        progresTersimpanRef.current !== null &&
        progresTersimpanRef.current.persenUnduhan > 0 &&
        progresTersimpanRef.current.persenUnduhan < PERSEN_MAKSIMUM
      ) {
        log.debug({
          idApk: apk.id,
          keterangan: 'koneksi pulih, otomatis melanjutkan unduhan',
        });
        void unduh();
      }
    });

    return () => {
      subscription.remove();
      log.debug({ keterangan: 'listener koneksi jaringan dihapus' });
    };
  }, [apk, unduh]);

  useEffect(() => {
    mengunduhRef.current = mengunduh;
    persenUnduhanRef.current = persenUnduhan;
    koneksiAktifRef.current = koneksiAktif;
    progresTersimpanRef.current = progresTersimpan;
  });

  const pilihKoleksi = useCallback((koleksi: KoleksiDummy) => {
    const idKoleksi = koleksi.id;
    log.debug({ idKoleksi });
    setPesanKesalahanUnduhan(null);
    setKoleksiDipilih(koleksi);
    setModalTampil(true);
  }, []);

  const tutupModal = useCallback(() => {
    setModalTampil(false);
  }, []);

  const tampilkanFormulirUlasan = useCallback(() => {
    setModalUlasanTampil(true);
    log.debug({ keterangan: 'tampilkan formulir ulasan' });
  }, []);

  const tutupFormulirUlasan = useCallback(() => {
    setModalUlasanTampil(false);
    log.debug({ keterangan: 'tutup formulir ulasan' });
  }, []);

  const kirimUlasan = useCallback(
    async (ulasan: UlasanDummy): Promise<void> => {
      await tambahUlasan(ulasan);
      log.debug({
        idUlasan: ulasan.id,
        idApk: ulasan.idApk,
        keterangan: 'ulasan ditambahkan ke daftar',
      });
    },
    [tambahUlasan]
  );

  // Konversi gambar koleksi terpilih ke Data URI untuk modal.
  const { dataUri: dataUriModal, gagalMuat: gagalMuatKonversiModal } =
    useDataUriGambar(koleksiDipilih?.gambar ?? null);
  const [gagalMuatModal, setGagalMuatModal] = useState<boolean>(false);

  // ==================== Render: kondisi APK tidak ditemukan ====================
  if (apk === undefined) {
    return (
      <SafeArea edgesTop={false}>
        <AppBar
          onKembali={kembali}
          judul={<ThemedText type="subtitle">Detail APK</ThemedText>}
        />
        <Column style={styles.wadahTidakDitemukan}>
          <ThemedText>APK tidak ditemukan</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Periksa kembali tautan atau pilih APK dari daftar.
          </ThemedText>
        </Column>
      </SafeArea>
    );
  }

  // ==================== Render: layar detail APK ====================
  const tampilkanProgresTersimpan =
    progresTersimpan !== null &&
    progresTersimpan.persenUnduhan > 0 &&
    progresTersimpan.persenUnduhan < PERSEN_MAKSIMUM;

  const gagalGambar = gagalMuatModal || gagalMuatKonversiModal;

  return (
    <SafeArea edgesTop={false}>
      <AppBar
        onKembali={kembali}
        judul={<ThemedText type="subtitle">{apk.nama}</ThemedText>}
      />
      <Column style={styles.kontenUtama}>
        {mengunduh ? (
          <BagianMengunduh
            apk={apk}
            batal={batal}
            persenUnduhan={persenUnduhan}
          />
        ) : tampilkanProgresTersimpan ? (
          <Column style={styles.barMengunduh}>
            <ThemedText>{apk.nama}</ThemedText>
            <ThemedText type="small">
              {progresTersimpan.persenUnduhan}% tersimpan
            </ThemedText>
            <TouchableOpacity
              onPress={unduh}
              style={[
                styles.tombolBatal,
                { backgroundColor: tema.backgroundElement },
              ]}
            >
              <ThemedText themeColor="textSecondary">Lanjutkan</ThemedText>
            </TouchableOpacity>
          </Column>
        ) : (
          <BagianDetailApk
            apk={apk}
            rataRataBintangTeks={rataRataBintangTeks}
            jumlahUlasanTeks={jumlahUlasanTeks}
            unduh={unduh}
            onBerikanUlasan={tampilkanFormulirUlasan}
          />
        )}
        {pesanKesalahanUnduhan !== null ? (
          <ThemedText
            type="small"
            themeColor="textSecondary"
            style={styles.teksKesalahanUnduhan}
          >
            {pesanKesalahanUnduhan}
          </ThemedText>
        ) : null}
        <LegendList
          horizontal
          style={{ height: tinggiGambarKoleksi }}
          data={daftarKoleksi}
          keyExtractor={(item) => item.id}
          recycleItems
          estimatedItemSize={perkiraanLebarItem}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          renderItem={({ item }) => (
            <BarisKoleksi
              koleksi={item}
              tinggiGambar={tinggiGambarKoleksi}
              padaPilih={pilihKoleksi}
            />
          )}
          ItemSeparatorComponent={() => <SizedBox width={Spacing.one} />}
          ListEmptyComponent={
            <Column style={styles.wadahKoleksiKosong}>
              <ThemedText>Belum ada koleksi</ThemedText>
            </Column>
          }
        />
        <LegendList
          horizontal={false}
          style={{ maxHeight: 200 }}
          data={daftarUlasanTerfilter}
          keyExtractor={(item) => item.id}
          recycleItems
          estimatedItemSize={80}
          renderItem={({ item }) => <BarisUlasan ulasan={item} />}
          ItemSeparatorComponent={() => <SizedBox height={Spacing.one} />}
          ListEmptyComponent={
            <Column style={styles.wadahUlasanKosong}>
              <ThemedText type="small" themeColor="textSecondary">
                Belum ada ulasan untuk aplikasi ini.
              </ThemedText>
            </Column>
          }
        />
      </Column>

      <Modal
        visible={modalTampil}
        animationType="fade"
        onRequestClose={tutupModal}
      >
        <TouchableOpacity
          onPress={tutupModal}
          style={[
            styles.wadahModal,
            {
              paddingBottom: insetModal.bottom,
              paddingLeft: insetModal.left,
              paddingRight: insetModal.right,
              paddingTop: insetModal.top,
            },
          ]}
        >
          {koleksiDipilih === undefined ? null : gagalGambar ? (
            <View style={styles.gambarModal}>
              <Ionicons
                name="image-outline"
                size={48}
                color={tema.textSecondary}
              />
            </View>
          ) : (
            <Image
              contentFit="contain"
              source={{ uri: dataUriModal ?? koleksiDipilih.gambar }}
              style={styles.gambarModal}
              onError={() => {
                setGagalMuatModal(true);
                log.warn({
                  nomor: koleksiDipilih.nomor,
                  gambar: koleksiDipilih.gambar,
                  keterangan: 'gagal memuat gambar modal koleksi',
                });
              }}
            />
          )}
        </TouchableOpacity>
      </Modal>

      <FormulirUlasanModal
        visible={modalUlasanTampil}
        idApk={apk.id}
        idPengguna={idPenggunaMasuk}
        padaTutup={tutupFormulirUlasan}
        padaKirim={kirimUlasan}
      />
    </SafeArea>
  );
}

const styles = StyleSheet.create({
  // Logo aplikasi
  logo: {
    width: 48,
    height: 48,
    borderRadius: Spacing.two,
  },
  logoProgres: {
    borderRadius: Spacing.five,
    height: 48,
    width: 48,
  },
  // Gambar koleksi
  gambar: {
    borderRadius: Spacing.two,
  },
  // Tombol instalasi
  tombolInstall: {
    alignItems: 'center',
    borderRadius: Spacing.four,
    flexDirection: 'row',
    gap: Spacing.two,
    justifyContent: 'center',
    paddingHorizontal: Spacing.five,
    paddingVertical: Spacing.three,
  },
  teksKeterangan: {
    alignSelf: 'center',
  },
  teksKesalahanUnduhan: {
    alignSelf: 'center',
    color: 'red',
  },
  tombolBatal: {
    alignItems: 'center',
    borderRadius: Spacing.four,
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.two,
  },
  // Bar statistik (bintang, ukuran, unduhan)
  barStatistik: {
    gap: Spacing.five,
    justifyContent: 'space-evenly',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  kolomStatistik: {
    alignItems: 'center',
    gap: Spacing.two,
  },
  // Wadah lingkaran progres unduhan
  wadahLogoProgres: {
    alignItems: 'center',
    height: DIAMETER_KANVAS_PROGRES,
    justifyContent: 'center',
    width: DIAMETER_KANVAS_PROGRES,
  },
  lingkaranProgres: {
    left: 0,
    position: 'absolute',
    top: 0,
  },
  // Bar progres unduhan
  barMengunduh: {
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  kolomMengunduh: {
    flex: 1,
  },
  // Konten utama layar
  kontenUtama: {
    flex: 1,
    paddingHorizontal: Spacing.one,
  },
  // Kondisi APK tidak ditemukan
  wadahTidakDitemukan: {
    alignItems: 'center',
    flex: 1,
    gap: Spacing.two,
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
  },
  wadahKoleksiKosong: {
    alignItems: 'center',
    paddingTop: Spacing.two,
  },
  // Modal koleksi
  wadahModal: {
    flex: 1,
  },
  gambarModal: {
    flex: 1,
  },
  // Daftar ulasan
  barisUlasan: {
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.one,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  barUlasanHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.half,
  },
  teksBintang: {
    fontSize: 14,
  },
  // Modal formulir ulasan
  wadahModalUlasan: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  kontenFormulirUlasan: {
    backgroundColor: '#ffffff',
    borderRadius: Spacing.four,
    padding: Spacing.three,
    width: '85%',
    maxWidth: 400,
  },
  barBintang: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: Spacing.one,
    marginVertical: Spacing.two,
  },
  tombolBintang: {
    paddingVertical: Spacing.half,
  },
  tombolBintangTerpilih: {
    transform: [{ scale: 1.2 }],
  },
  kontainerInputKomentar: {
    marginVertical: Spacing.two,
  },
  barTombolUlasan: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: Spacing.two,
    marginTop: Spacing.one,
  },
  tombolBatalUlasan: {
    alignItems: 'center',
    borderRadius: Spacing.four,
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.two,
  },
  tombolKirimUlasan: {
    alignItems: 'center',
    borderRadius: Spacing.four,
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.two,
  },
  tombolKirimUlasanMengirim: {
    opacity: 0.6,
  },
  // Kosong ulasan
  wadahUlasanKosong: {
    alignItems: 'center',
    paddingVertical: Spacing.two,
  },
});
