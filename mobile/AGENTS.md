# App shell builds

- The iOS TestFlight workflow runs on pushes to main that touch `mobile/` or the workflow itself, with a timestamp build number; web changes never trigger it because the app shell loads the live site.
- Archive unsigned and cloud-sign only during App Store export; this avoids device-bound development profiles while ensuring uploaded apps are signed.
- The build runs on the `macos-latest` runner label, not a pinned macOS version; a pinned label repeatedly timed out in GitHub's runner queue.
