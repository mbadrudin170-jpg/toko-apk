const { withAppBuildGradle } = require('@expo/config-plugins');

const PENANDA_AWAL = '// === penandatanganan-keystore:toko-apk ===';
const PENANDA_AKHIR = '// === akhir penandatanganan-keystore:toko-apk ===';

// Blok signing config yang disuntikkan ke android/app/build.gradle hasil
// prebuild hanya bila seluruh variabel ANDROID_SIGNING_* tersedia, yaitu
// pada GitHub Actions yang menyiapkan keystore dari Secrets. Nilai kata
// sandi tidak ditulis ke berkas: blok Groovy membaca System.getenv saat
// Gradle berjalan. Tanpa variabel tersebut blok tidak disuntikkan dan
// build tetap memakai penandatanganan debug bawaan template.
const BLOK_SIGNING = [
  PENANDA_AWAL,
  'android {',
  '    signingConfigs {',
  '        tokoApk {',
  '            storeFile file(System.getenv("ANDROID_SIGNING_STORE_FILE"))',
  '            storePassword System.getenv("ANDROID_SIGNING_STORE_PASSWORD")',
  '            keyAlias System.getenv("ANDROID_SIGNING_KEY_ALIAS")',
  '            keyPassword System.getenv("ANDROID_SIGNING_KEY_PASSWORD")',
  '        }',
  '    }',
  '    buildTypes {',
  '        debug {',
  '            signingConfig signingConfigs.tokoApk',
  '        }',
  '        release {',
  '            signingConfig signingConfigs.tokoApk',
  '        }',
  '    }',
  '}',
  PENANDA_AKHIR,
  '',
].join(String.fromCharCode(10));

function withSigningKeystore(config) {
  config = withAppBuildGradle(config, (configMod) => {
    const semuaEnvTerisi =
      process.env.ANDROID_SIGNING_STORE_FILE &&
      process.env.ANDROID_SIGNING_STORE_PASSWORD &&
      process.env.ANDROID_SIGNING_KEY_ALIAS &&
      process.env.ANDROID_SIGNING_KEY_PASSWORD;
    if (!semuaEnvTerisi) {
      return configMod;
    }
    if (!configMod.modResults.contents.includes(PENANDA_AWAL)) {
      configMod.modResults.contents += BLOK_SIGNING;
    }
    return configMod;
  });
  return config;
}

module.exports = withSigningKeystore;
