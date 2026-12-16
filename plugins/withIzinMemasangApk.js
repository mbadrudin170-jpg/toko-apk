const { withAndroidManifest } = require('@expo/config-plugins');

const IZIN_MEMASANG_APK = 'android.permission.REQUEST_INSTALL_PACKAGES';

function pasangIzinKeManifest(androidManifest) {
  const daftarIzin = androidManifest.manifest['uses-permission'] || [];
  const sudahAda = daftarIzin.some(
    (item) => item.$ && item.$['android:name'] === IZIN_MEMASANG_APK
  );
  if (!sudahAda) {
    daftarIzin.push({ $: { 'android:name': IZIN_MEMASANG_APK } });
    androidManifest.manifest['uses-permission'] = daftarIzin;
  }
  return androidManifest;
}

function withIzinMemasangApk(config) {
  return withAndroidManifest(config, (configMod) => {
    configMod.modResults = pasangIzinKeManifest(configMod.modResults);
    return configMod;
  });
}

module.exports = withIzinMemasangApk;
