/** Public certificate fingerprints only. Fill from Google Play → App integrity → App signing key. */
export const PLAY_APP_SIGNING_SHA256: readonly string[] = [];
const SHA256 = /^(?:[A-Fa-f0-9]{2}:){31}[A-Fa-f0-9]{2}$/;

/** An empty allowlist deliberately makes no claim before the Play signing certificate exists. */
export function androidAssetLinks(fingerprints: readonly string[] = PLAY_APP_SIGNING_SHA256) {
  const valid = [...new Set(fingerprints.filter(value => SHA256.test(value)).map(value => value.toUpperCase()))];
  if (valid.length === 0) return [];
  return [{
    relation: ['delegate_permission/common.handle_all_urls'],
    target: {
      namespace: 'android_app',
      package_name: 'com.byggliggaren.app',
      sha256_cert_fingerprints: valid,
    },
  }];
}