import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { configureManifest, configureGradle, releaseVersion } from './prepare.mjs';

describe('Android release', () => {
  it('keeps app identity and limits verified links to construction check-in and mail', () => {
    const xml = configureManifest('<manifest><application android:allowBackup="true"><activity></activity></application></manifest>');
    assert.equal((xml.match(/android:autoVerify="true"/g) ?? []).length, 2);
    assert.ok(xml.includes('android:scheme="com.byggliggaren.app" android:host="login"'));
    assert.ok(xml.includes('android:host="byggliggaren.com" android:pathPrefix="/checkin/"'));
    assert.ok(xml.includes('android:host="www.byggliggaren.com" android:path="/mejl-inlogg"'));
    assert.ok(!xml.includes('pizzaregistret') && !xml.includes('restaurangboken'));
    assert.ok(xml.includes('android:allowBackup="false"'));
    assert.equal(configureManifest(xml), xml);
  });
  it('uses release signing, not a debug key', () => {
    const gradle = configureGradle('versionCode 1\nversionName "1.0"\n    buildTypes {\n        release {\n            minifyEnabled true\n        }\n    }', '123', '1.0.0');
    assert.ok(gradle.includes('versionCode 123'));
    assert.ok(gradle.includes('signingConfig signingConfigs.release'));
    assert.ok(gradle.includes("throw new GradleException('Android release signing secrets are missing')"));
    assert.ok(!gradle.includes('signingConfigs.debug'));
  });
  it('rejects invalid, overflowing or injected versions', () => {
    for (const value of ['0', '-1', '2100000001', 'x']) assert.throws(() => releaseVersion(value, '1.0.0'));
    assert.throws(() => releaseVersion('1', '1.0.0"; evil'));
    assert.deepEqual(releaseVersion('1', '1.0.0'), { code: 1, name: '1.0.0' });
  });
});