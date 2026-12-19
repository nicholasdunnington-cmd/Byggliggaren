# Entreprenadkoll app shell

- Only the files that differ from `mobile/` live here (Capacitor config, icon, fallback pages), as for Restaurangboken; its workflows copy them over `mobile/` at build time, so the shell code is shared and the other apps' builds never start from changes here.
- The Android workflow also starts on changes to these files (it only needs the shared upload key); the iOS workflow is started by hand only, because it fails until the app ID and app record exist at Apple.
