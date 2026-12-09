# Restaurant Android release
- Keep restaurant Android changes outside scripts/android and mobile; its manual workflow overlays mobile-restaurangboken in CI, so construction and iOS path-triggered builds stay unchanged.
- Reuse the existing fail-closed release signing; never include credentials in downloadable artifacts.
- Limit restaurant intents to its own package, hosts and check-in/mail paths; verified links remain pending until Google Play's actual app-signing certificate is configured.
