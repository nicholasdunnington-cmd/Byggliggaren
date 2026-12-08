import { describe, expect, it } from 'vitest';
import { androidAssetLinks } from './android-app-links';

describe('Android app links', () => {
  it('does not claim app links before the actual Play certificate is provided', () => {
    expect(androidAssetLinks()).toEqual([]);
    expect(androidAssetLinks(['placeholder', 'AA:BB'])).toEqual([]);
  });
  it('uses only validated full SHA-256 fingerprints and the existing app identity', () => {
    const cert = Array.from({ length: 32 }, (_, i) => i.toString(16).padStart(2, '0')).join(':');
    expect(androidAssetLinks([cert, cert.toUpperCase(), 'invalid'])).toEqual([{
      relation: ['delegate_permission/common.handle_all_urls'],
      target: { namespace: 'android_app', package_name: 'com.byggliggaren.app', sha256_cert_fingerprints: [cert.toUpperCase()] },
    }]);
  });
});