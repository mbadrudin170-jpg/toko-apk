const fs = require('fs');
const path = require('path');
const { withDangerousMod, withGradleProperties } = require('@expo/config-plugins');

const PENANDA_AWAL = '# === atur-proguard-r8:toko-apk ===';
const PENANDA_AKHIR = '# === akhir atur-proguard-r8:toko-apk ===';

// Blok keep khusus proyek. Repo ini belum memiliki modul native lokal
// (modules/) maupun library yang diakses via refleksi di luar keluarga
// Expo/React Native, yang aturan consumer-nya sudah menyertai library
// masing-masing (mis. expo-modules-core), sehingga blok ini saat ini hanya
// berisi penanda dan penjelasan. Bila kelak ada modul lokal, tambahkan
// aturan -keep eksplisit kelas modulnya di blok ini dengan komentar alasan
// di atasnya, karena tanpa aturan itu nama kelas modul lokal ter-obfuscation
// oleh R8 dan modul hilang hanya pada build release.
const ATURAN_TAMBAHAN = [
  PENANDA_AWAL,
  '# Aturan keep khusus proyek ditambahkan di blok ini bila ada modul native',
  '# lokal atau library yang diakses via refleksi; aturan consumer library',
  '# tidak diduplikasi di sini.',
  PENANDA_AKHIR,
  '',
].join(String.fromCharCode(10));

function tetapkanPropertiGradle(daftarProperti, kunci, nilai) {
  const propertiLama = daftarProperti.find(
    (item) => item.type === 'property' && item.key === kunci
  );
  if (propertiLama) {
    propertiLama.value = nilai;
  } else {
    daftarProperti.push({ type: 'property', key: kunci, value: nilai });
  }
}

function withProguardR8(config) {
  config = withGradleProperties(config, (configMod) => {
    tetapkanPropertiGradle(
      configMod.modResults,
      'android.enableMinifyInReleaseBuilds',
      'true'
    );
    tetapkanPropertiGradle(
      configMod.modResults,
      'android.enableShrinkResourcesInReleaseBuilds',
      'true'
    );
    tetapkanPropertiGradle(configMod.modResults, 'org.gradle.caching', 'true');
    return configMod;
  });

  config = withDangerousMod(config, [
    'android',
    async (configMod) => {
      const berkasAturan = path.join(
        configMod.modRequest.projectRoot,
        'android',
        'app',
        'proguard-rules.pro'
      );
      const isiLama = fs.existsSync(berkasAturan)
        ? await fs.promises.readFile(berkasAturan, 'utf8')
        : '';
      if (!isiLama.includes(PENANDA_AWAL)) {
        const akhirBaris = String.fromCharCode(10);
        const pemisah = isiLama.endsWith(akhirBaris) || isiLama === '' ? '' : akhirBaris;
        await fs.promises.writeFile(
          berkasAturan,
          isiLama + pemisah + ATURAN_TAMBAHAN,
          'utf8'
        );
      }
      return configMod;
    },
  ]);

  return config;
}

module.exports = withProguardR8;
