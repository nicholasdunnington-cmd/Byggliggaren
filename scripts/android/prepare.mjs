import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const APPLICATION_ID = 'com.byggliggaren.app';
export const LINK_HOSTS = ['byggliggaren.com', 'www.byggliggaren.com'];

export function releaseVersion(code, name) {
  if (!/^\d+$/.test(String(code)) || Number(code) < 1 || Number(code) > 2100000000) {
    throw new Error('Version code must be between 1 and 2100000000');
  }
  if (!/^\d+\.\d+\.\d+$/.test(name)) throw new Error('Version name must be major.minor.patch');
  return { code: Number(code), name };
}

export function configureManifest(source) {
  if (!source.includes('</activity>') || !source.includes('</manifest>')) throw new Error('Unexpected Android manifest');
  if (source.includes('<!-- Byggliggaren links -->')) return source;
  const links = LINK_HOSTS.map(host => `
            <intent-filter android:autoVerify="true">
                <action android:name="android.intent.action.VIEW" />
                <category android:name="android.intent.category.DEFAULT" />
                <category android:name="android.intent.category.BROWSABLE" />
                <data android:scheme="https" android:host="${host}" android:pathPrefix="/checkin/" />
                <data android:scheme="https" android:host="${host}" android:path="/mejl-inlogg" />
            </intent-filter>`).join('');
  return source.replace('android:allowBackup="true"', 'android:allowBackup="false"')
    .replace('</activity>', `<!-- Byggliggaren links -->
            <intent-filter>
                <action android:name="android.intent.action.VIEW" />
                <category android:name="android.intent.category.DEFAULT" />
                <category android:name="android.intent.category.BROWSABLE" />
                <data android:scheme="${APPLICATION_ID}" android:host="login" />
            </intent-filter>${links}
        </activity>`)
    .replace('</manifest>', `
    <uses-permission android:name="android.permission.CAMERA" />
    <uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
    <uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
    <uses-feature android:name="android.hardware.camera" android:required="false" />
    <uses-feature android:name="android.hardware.location.gps" android:required="false" />
</manifest>`);
}

export function configureGradle(source, code, name) {
  const version = releaseVersion(code, name);
  if (!source.includes('    buildTypes {')) throw new Error('Unexpected Android build file');
  if (source.includes('// Byggliggaren release signing')) return source;
  return source.replace(/versionCode \d+/, `versionCode ${version.code}`)
    .replace(/versionName "[^"]+"/, `versionName "${version.name}"`)
    .replace('    buildTypes {', `    // Byggliggaren release signing: credentials never enter source control.
    signingConfigs {
        release {
            def keyPath = System.getenv('ANDROID_KEYSTORE_PATH')
            if (keyPath == null || System.getenv('ANDROID_KEYSTORE_PASSWORD') == null || System.getenv('ANDROID_KEY_ALIAS') == null || System.getenv('ANDROID_KEY_PASSWORD') == null) {
                throw new GradleException('Android release signing secrets are missing')
            }
            storeFile file(keyPath)
            storePassword System.getenv('ANDROID_KEYSTORE_PASSWORD')
            keyAlias System.getenv('ANDROID_KEY_ALIAS')
            keyPassword System.getenv('ANDROID_KEY_PASSWORD')
        }
    }
    buildTypes {`)
    .replace('        release {\n            minifyEnabled', '        release {\n            signingConfig signingConfigs.release\n            minifyEnabled');
}

export async function prepareAndroid(root, code, name) {
  const manifest = resolve(root, 'app/src/main/AndroidManifest.xml');
  const gradle = resolve(root, 'app/build.gradle');
  await writeFile(manifest, configureManifest(await readFile(manifest, 'utf8')));
  await writeFile(gradle, configureGradle(await readFile(gradle, 'utf8'), code, name));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await prepareAndroid(resolve('mobile/android'), process.env['ANDROID_VERSION_CODE'] ?? '', process.env['ANDROID_VERSION_NAME'] ?? '1.0.0');
  console.log('Android release configuration prepared.');
}