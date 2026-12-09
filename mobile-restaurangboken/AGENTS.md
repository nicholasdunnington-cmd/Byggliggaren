# Restaurangboken app shell

- Only the files that differ from `mobile/` live here (Capacitor config, icon, fallback pages); the Restaurangboken workflow copies them over `mobile/` at build time, so the shell code is shared and Byggliggaren's path-triggered build never starts from changes here.
- The Restaurangboken workflow is started by hand only, because it fails until the app ID and app record exist at Apple and must never upload on its own.
