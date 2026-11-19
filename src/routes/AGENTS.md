# User-facing errors and signed-in pages

- `toast.error` is wrapped once in `__root` so technical database/auth/network messages become plain Swedish via `user-error.ts`; app-written Swedish passes through and admin pages keep raw text for debugging.
- Signed-in top-level pages (projekt, kvitton, mina-pass, admin) use `ssr: false` because the session lives only in the browser; a server-side guard always bounced users via the login page.

# SCB personal start link

- Each SCB row has an unguessable invite token; `/start?t=` (restaurant-only) reads it client-side via a security-definer RPC exposing only name/address/org.nr/unblocked email, so mail-scanner previews never count as opens. The prefill waits in localStorage (30 days) and opens the existing "Ny verksamhet" form, keeping terms acceptance and project creation on the normal path; creation marks the row registered.
- Personnummer (enskild firma) never leaves the invite RPCs (`public_org_nr`) and `formatOrgNr` blanks it in prefills, including older stored ones; admin lists show "Enskild firma" instead, so a link holder or screen never sees an owner's personal ID.

# Restaurant onboarding and feature choice

- Restaurant feature definitions, defaults and guide steps live in browser-safe `restaurant-features.ts`; each toggle maps to an existing per-site project column (location goes through the owner-checked location server function), so the guide, overview and Inställningar → Funktioner share one source and turning a feature off only hides it, never deletes data.

# Restaurant user manual

- Restaurangboken's manual is a static PDF built from `scripts/restaurant_manual/` (HTML printed by Chromium, screenshots captured with example names); links use `RESTAURANT_MANUAL_PATH` so landing, /start, footer and mobile bar stay in sync, and the Byggliggaren manual stays separate.

# Restaurant startup pillar guide

- `/starta-restaurang` content lives in browser-safe `restaurant-startup-guide.ts`, shared by the page, copy guard test and IndexNow freshness list; llms.txt and facts.json summarize it so AI assistants get the same facts. Update `STARTUP_GUIDE_UPDATED` when facts change so the page is re-pinged.
