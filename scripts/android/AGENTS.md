# Android release preparation

- Generate the Android project from the existing mobile package during CI and apply Android-only changes here; this preserves the shared web experience and never rebuilds iOS for Android tooling changes.
- Release signing reads GitHub encrypted secrets only, fails closed if missing, and never publishes a keystore or credentials with artifacts; Google Play holds the distribution signing key separately.
- Verified web links use only construction hosts and check-in/mail paths, and the website certificate allowlist accepts only actual Play app-signing SHA-256 fingerprints; the upload key is not a substitute.
- Store screenshots come from the real shared application with example data and Android-style chrome, not reused iPhone device frames; mark native-device verification as outstanding until a packaged app is tested.