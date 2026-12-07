# App shell builds

- The iOS TestFlight workflow runs on pushes to main that touch `mobile/` or the workflow itself, with a timestamp build number; web changes never trigger it because the app shell loads the live site.
