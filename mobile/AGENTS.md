# App shell builds

- The iOS TestFlight workflow runs on pushes to main that touch `mobile/` or the workflow itself, with a timestamp build number; web changes never trigger it because the app shell loads the live site.
- Archive unsigned and cloud-sign only during App Store export; this avoids device-bound development profiles while ensuring uploaded apps are signed.
- The build runs on the Intel runner label (`macos-15-intel`): GitHub reported capacity limits for its arm64 macOS runners and both `macos-15` and `macos-latest` timed out in the queue for hours.
- The workflow selects the newest installed Xcode 26+ before building, because App Store Connect rejects uploads built with an older iOS SDK and the runner's default Xcode lags behind.
- App links are added only when the live site serves the association file for this team's app ID and the capability can be enabled; the entitlement is applied to the unsigned archive by a local signature, and an untouched archive copy is uploaded if export rejects it, so a links problem never blocks a build.
