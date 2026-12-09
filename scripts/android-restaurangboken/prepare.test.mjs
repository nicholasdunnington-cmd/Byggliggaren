import { it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { configureRestaurantManifest } from './prepare.mjs';
import { configureManifest } from '../android/prepare.mjs';
const source = '<manifest><application android:allowBackup="true"><activity></activity></application></manifest>';
it('uses the restaurant package and only restaurant check-in and mail hosts', () => {
  const xml = configureRestaurantManifest(source);
  assert.ok(xml.includes('android:scheme="se.restaurangboken.app" android:host="login"'));
  assert.ok(xml.includes('android:host="restaurangboken.se" android:pathPrefix="/checkin/"'));
  assert.ok(xml.includes('android:host="www.restaurangboken.se" android:path="/mejl-inlogg"'));
  assert.equal((xml.match(/android:autoVerify="true"/g) ?? []).length, 2);
  assert.ok(!/byggliggaren|pizzaregistret|personalloggen/.test(xml));
  assert.equal(configureRestaurantManifest(xml), xml);
});
it('keeps Byggliggaren unchanged', () => {
  const before = configureManifest(source);
  configureRestaurantManifest(source);
  assert.equal(configureManifest(source), before);
  assert.ok(before.includes('com.byggliggaren.app'));
  assert.ok(!before.includes('restaurangboken'));
});
it('matches the separate restaurant shell identity and live website', () => {
  const config = JSON.parse(readFileSync(new URL('../../mobile-restaurangboken/capacitor.config.json', import.meta.url), 'utf8'));
  assert.equal(config.appId, 'se.restaurangboken.app');
  assert.equal(config.appName, 'Restaurangboken');
  assert.equal(config.server.url, 'https://restaurangboken.se/login');
  assert.equal(config.appendUserAgent, 'RestaurangbokenApp/1');
});
