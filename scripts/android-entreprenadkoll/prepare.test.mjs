import { it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { configureEntreprenadkollManifest } from './prepare.mjs';
import { configureManifest } from '../android/prepare.mjs';
const source = '<manifest><application android:allowBackup="true"><activity></activity></application></manifest>';
it('uses the Entreprenadkoll package and only its own hosts', () => {
  const xml = configureEntreprenadkollManifest(source);
  assert.ok(xml.includes('android:scheme="se.entreprenadkoll.app" android:host="login"'));
  assert.ok(!/byggliggaren|restaurangboken|pizzaregistret|personalloggen/.test(xml));
  assert.equal(configureEntreprenadkollManifest(xml), xml);
  assert.equal(xml.match(/android.permission.RECORD_AUDIO/g)?.length, 1);
});
it('keeps Byggliggaren unchanged', () => {
  const before = configureManifest(source);
  configureEntreprenadkollManifest(source);
  assert.equal(configureManifest(source), before);
  assert.ok(before.includes('com.byggliggaren.app'));
  assert.ok(!before.includes('entreprenadkoll'));
  assert.ok(!before.includes('RECORD_AUDIO'));
});
it('matches the separate shell identity and live website', () => {
  const config = JSON.parse(readFileSync(new URL('../../mobile-entreprenadkoll/capacitor.config.json', import.meta.url), 'utf8'));
  assert.equal(config.appId, 'se.entreprenadkoll.app');
  assert.equal(config.appName, 'Entreprenadkoll');
  assert.equal(config.server.url, 'https://entreprenadkoll.se/logga-in');
  assert.equal(config.appendUserAgent, 'EntreprenadkollApp/1');
});
