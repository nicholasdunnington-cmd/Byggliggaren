import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { configureManifest, configureGradle } from '../android/prepare.mjs';

export function configureRestaurantManifest(source) {
  if (source.includes('<!-- Restaurangboken links -->')) return source;
  return configureManifest(source)
    .replaceAll('com.byggliggaren.app', 'se.restaurangboken.app')
    .replaceAll('byggliggaren.com', 'restaurangboken.se')
    .replace('<!-- Byggliggaren links -->', '<!-- Restaurangboken links -->');
}

export async function prepareRestaurantAndroid(root, code, name) {
  const manifest = resolve(root, 'app/src/main/AndroidManifest.xml');
  const gradle = resolve(root, 'app/build.gradle');
  await writeFile(manifest, configureRestaurantManifest(await readFile(manifest, 'utf8')));
  await writeFile(gradle, configureGradle(await readFile(gradle, 'utf8'), code, name));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await prepareRestaurantAndroid(resolve('mobile/android'), process.env['ANDROID_VERSION_CODE'] ?? '', process.env['ANDROID_VERSION_NAME'] ?? '1.0.0');
  console.log('Restaurangboken Android release prepared.');
}
