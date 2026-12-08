# Android release preparation

- Generate the Android project from the existing mobile package during CI and apply Android-only changes here; this preserves the shared web experience and never rebuilds iOS for Android tooling changes.
- Install only platform-tools during Android setup; the action's default tools package was removed from Google's repository and stops CI before app generation.
- Release signing reads GitHub encrypted secrets only, fails closed if missing, and never publishes a keystore or credentials with artifacts; Google Play holds the distribution signing key separately.
- Verified web links use only construction hosts and check-in/mail paths, and the website certificate allowlist accepts only actual Play app-signing SHA-256 fingerprints; the upload key is not a substitute.
- Store screenshots come from the real shared application with example data and Android-style chrome, not reused iPhone device frames; mark native-device verification as outstanding until a packaged app is tested.
- Resolve the SDK platform package by trying the plain API name and then its `.0` form, and find apksigner by scanning installed build-tools; Google now publishes platforms with a minor version, so a hard-coded name stops CI.
