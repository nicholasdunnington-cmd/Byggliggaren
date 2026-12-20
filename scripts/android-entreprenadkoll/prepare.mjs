import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { configureManifest, configureGradle } from '../android/prepare.mjs';

export function configureEntreprenadkollManifest(source) {
  if (source.includes('<!-- Entreprenadkoll links -->')) return source;
  return configureManifest(source)
    .replaceAll('com.byggliggaren.app', 'se.entreprenadkoll.app')
    .replaceAll('byggliggaren.com', 'entreprenadkoll.se')
    .replace('<!-- Byggliggaren links -->', '<!-- Entreprenadkoll links -->')
    // Mikrofonen behövs för att tala in vad som ska göras i ett jobb.
    .replace('</manifest>', `    <uses-permission android:name="android.permission.RECORD_AUDIO" />
    <uses-permission android:name="android.permission.MODIFY_AUDIO_SETTINGS" />
    <uses-feature android:name="android.hardware.microphone" android:required="false" />
</manifest>`);
}

export async function prepareEntreprenadkollAndroid(root, code, name) {
  const manifest = resolve(root, 'app/src/main/AndroidManifest.xml');
  const gradle = resolve(root, 'app/build.gradle');
  await writeFile(manifest, configureEntreprenadkollManifest(await readFile(manifest, 'utf8')));
  await writeFile(gradle, configureGradle(await readFile(gradle, 'utf8'), code, name));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await prepareEntreprenadkollAndroid(resolve('mobile/android'), process.env['ANDROID_VERSION_CODE'] ?? '', process.env['ANDROID_VERSION_NAME'] ?? '1.0.0');
  console.log('Entreprenadkoll Android release prepared.');
}
