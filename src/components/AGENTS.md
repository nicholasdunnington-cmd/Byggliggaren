# App Store shell structure

- Apple and Google login labels share 20.64px medium-weight system typography on web and in AppLoginScreen, matching the existing 48px Apple button sizing without changing provider actions.

- App Store shell layout is CSS on shared markup, never a second copy: form dialogs use `FormDialogContent` (full-screen view under `html.app-native`), the back link renders below the header (never inside it, so the logo is not pushed) with its target from `app-back.ts`, sign-out lives on Mitt konto, and file downloads go through `deliverFile` (phone share sheet in the shell) — so a field added on the web appears in the app automatically; web and home-screen web app stay unchanged.
- QR and ID scanning follow the same rule: one dialog markup, turned into a full-screen camera viewfinder under `html.app-native` (`.qr-scan-view`, `.id-scan-dialog`); the ID guide stays centred at 88 % so the OCR crop geometry is unchanged, and the torch button only renders when the camera reports it.
- The App Store shell measures nothing (`canTrack` is false there), so the cookie banner never renders in it; the login route detects the shell server-side from its user-agent tag (`requestIsNativeApp`, uncached routes only) so the app login is the first paint, and Apple and Google both sign in through the phone browser hand-off.

- Native camera dialogs disable inherited dialog animations as well as translation, because Safari can retain animation translation and crop full-screen views. The app browser hand-off route suppresses app-controlled tracking and cookie UI without changing ordinary web consent.

- The App Store shell re-applies `viewport-fit=cover` whenever the head changes (`applyNativeAppChrome` observer), because route head updates rewrite the viewport tag and drop the status-bar inset; `.app-form-view` disables inherited dialog animations like the camera views, since Safari keeps the animation translation and pushes the view off screen.

- In the shell, `deliverFile` first writes the file to the app's cache folder and shares that path through the injected Filesystem/Share plugins (web share is only the fallback for older builds), because files handed straight to the web share sheet can arrive empty in the receiving app. Legal pages swap the marketing header for `AppLegalBar` by CSS (`html.app-native`), since those routes are shared-cached and must not branch on the server.
- The check-in page stays free of overlays: cookie and install prompts never render on `/checkin`, and the worker review prompt is off in the shell.

- `AppLoginScreen` serves both store apps: Restaurangboken gets its own logo, theme and wording without construction terms through the `brand` prop, never a second screen; app form views take the site's colours from `data-site` on `FormDialogContent`, because dialogs render outside the page theme and would otherwise show Byggliggaren's colours.

- Web-only chrome on shared marketing layouts (login link, menu, footer extras) carries `app-web-only`, hidden by CSS under `html.app-native`, because those routes are shared-cached and the shell must never show web navigation or sales links.

- Both native login brands share compact spacing; body reserves the top safe inset once, so neither login reserves it again. Keep expanded forms and accessibility text scrollable, never hide overflow to force a fit.
- Restaurant AppShell menus omit email and receipts; native sign-out stays on the account page, while the admin shortcut remains role-gated, keeping staff navigation free of billing and accidental logout.
- Restaurant marketing pages share RestaurantIntroFilm with CDN asset pointers and preload="none", so the same introduction plays on the landing and draft without downloading video before playback.

- App Store availability is shown through `StoreBadges` with links from `app-store-links.ts` in the shared marketing footers (hidden in the shell via `app-web-only`); marketing menus carry no web-app install entry, so the store app is the single app message.
- StoreBadges keeps official artwork proportional at 40px height with 44px link targets; landing pages place the pair on its own row below primary actions, keeping store links visually secondary and consistent across public pages.

- Landing heroes use one `<img>` that is a block under the text below `lg` and an absolutely placed right-hand panel from `lg`, so the check-in photo is fetched once and the store badge row stays in the first mobile screen above the fixed signup bar.
- Restaurant landing's first start link stays visible at every viewport and uses the scoped restaurant-start tokens, so its stronger contrast does not recolour signed-in views or other public controls.

- `InstallAppPrompt` renders only on pizza domains, because Byggliggaren and Restaurangboken have store apps and must never show the save-to-home-screen prompt. Start buttons on Byggliggaren's public pages carry `cta-start`; the orange comes from `--cta-color`, set in `styles.css` only where `MarketingHeader` is on the page, so signed-in views and other brands keep their primary colour. `MarketingFooter` already includes the mobile signup bar, so pages never add a second one.

- ProjectAddressMap shares one map across web/native; lazy-load MapLibre with its Vite worker and OpenFreeMap attribution, disable map gestures until explicitly enabled, and keep address lookup on explicit clicks rather than autocomplete.

- `StickyMobileCta` stays hidden on Byggliggaren and Restaurangboken until the page's top start button (`data-start-cta`, or a scroll distance where none is marked) has left the screen, so two start buttons never show at once; pizza shows it immediately as before.
- In the native apps for Byggliggaren and Restaurangboken, `compliance`, `stale_checkin` and `contact_reminder` route to `NotificationBell` via `app-bell-notices.ts` instead of rendering as popups/banners; web keeps popups/banners and Entreprenadkoll has no bell yet.
