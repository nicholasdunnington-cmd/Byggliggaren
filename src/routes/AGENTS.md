# User-facing errors and signed-in pages

- `toast.error` is wrapped once in `__root` so technical database/auth/network messages become plain Swedish via `user-error.ts`; app-written Swedish passes through and admin pages keep raw text for debugging.
- Signed-in top-level pages (projekt, kvitton, mina-pass, admin) use `ssr: false` because the session lives only in the browser; a server-side guard always bounced users via the login page.

# SCB personal start link

- Each SCB row has an unguessable invite token; `/start?t=` (restaurant-only) reads it client-side via a security-definer RPC exposing only name/address/org.nr/unblocked email, so mail-scanner previews never count as opens. The prefill waits in localStorage (30 days) and opens the existing "Ny verksamhet" form, keeping terms acceptance and project creation on the normal path; creation marks the row registered.
- Personnummer (enskild firma) never leaves the invite RPCs (`public_org_nr`) and `formatOrgNr` blanks it in prefills, including older stored ones; admin lists show "Enskild firma" instead, so a link holder or screen never sees an owner's personal ID.

# Restaurant onboarding and feature choice

- Restaurant feature definitions, defaults and guide steps live in browser-safe `restaurant-features.ts`; each toggle maps to an existing per-site project column (location goes through the owner-checked location server function), so Inställningar → Funktioner is the single place to change them and turning a feature off only hides it, never deletes data. The start guide is three steps (created, activate, check-in) with activation as the only primary action; feature choice and business details stay out of it so activation is never buried, and the App Store shell shows neutral text instead of price or activation.

# Restaurant user manual

- Restaurangboken's manual is a static PDF built from `scripts/restaurant_manual/` (HTML printed by Chromium, screenshots captured with example names); links use `RESTAURANT_MANUAL_PATH` so landing, /start, footer and mobile bar stay in sync, and the Byggliggaren manual stays separate.

# Restaurant startup pillar guide

- `/starta-restaurang` content lives in browser-safe `restaurant-startup-guide.ts`, shared by the page, copy guard test and IndexNow freshness list; llms.txt and facts.json summarize it so AI assistants get the same facts. Update `STARTUP_GUIDE_UPDATED` when facts change so the page is re-pinged.

# Restaurant leads (Apify)

- Admin starts Google Maps searches through the linked Apify connection as async runs with a server-side item and cost cap; the browser polls a refresh function that atomically claims a finished run before importing, so long scrapes never block a request and duplicate polls never double-import. Re-imports upsert by place ID without touching status, so outreach choices (including opt-outs) survive later searches; outreach drafts open the admin's own email app.

# SCB outreach

- After a weekly (non-baseline) SCB run, or from the admin contact-search button (SCB enrichment in small batches), new rows still without email, opt-outs or an earlier Google check go to one capped Apify Google Maps run excluding rows already in a running search; import marks every searched row checked so misses are not re-searched weekly, and the admin page imports finished runs via an atomic claim. Outreach mails open in the admin's own email app (promotional, not transactional), and follow-up is flagged after 7 days rather than auto-sent.

# Building-permit leads

- Admin → Bygglov reads granted permits for the largest municipalities listed in `permit-leads.ts` from bygglov.se (free, one browser-looped call per municipality), falls back to capped Google searches of the municipality's own notice board only where that source is stale, then finds the developer via Google + AI and verifies org.nr, activity, size, ad opt-out and email in SCB; only verified company leads with email reach stage `klar`, everything else keeps a reject reason. Each run has a hard USD cap split across sequential Apify stages, advanced by browser polling with atomic status claims so duplicate polls never double-import. The personal `/bygglov-start?t=` link (construction brand only) prefills "Nytt projekt" with the property as project name and the developer as byggherre.

# Trade contractor leads

- Roofing/facade/ground/installation contractor leads live in admin-only `trade_leads`, separate from `pm_leads`, because they are direct customers (own landing page per trade, first-month offer) rather than multipliers; SCB import keeps only known legal-entity size classes 2–5 and contact details are fetched in browser-looped batches.

# Accounting-firm partner leads

- Redovisningsbyråer (SCB 69201/69202, size cap in `accounting-leads.ts`) live in admin-only `accounting_leads`, cloned from the trade-leads flow; the partner email asks about need and never offers discounts, since firms are multipliers, not customers.

# Accounting-firm Google email lookup

- Admin → Redovisningsbyråer starts one capped Apify Google Maps contact run at a time (largest firms first, current län/bransch filter), tracked in admin-read-only `accounting_google_runs`; the page polls an import that atomically claims finished runs, prefers role addresses (info@, kontakt@) and marks every searched row checked so firms are never re-searched or charged twice; SCB enrichment never overwrites an email found on Google.

# Shared lead search and follow-up

- Admin → Utskick & uppföljning gathers first emails, automatic seven-day follow-ups and the shared lead search on one page; `/admin/uppfoljning` remains a redirect. Search reads every lead table through admin RLS using the source map in browser-safe `lead-followups.ts`, while scheduled follow-ups cannot also be sent manually from search. Original emails are quoted under follow-ups, telephone links remain available, and manual sending stamps only that table's follow-up column (with undo), so per-list pages stay in sync.

# Tender-award leads

- Admin → Tilldelade upphandlingar pulls Swedish construction contract awards from TED's free search API daily via the ticketed scheduled hook, one row per winner keyed by notice + org.nr so re-runs never reset outreach status; value cap, ID06 exclusion and the works-only rule (contract nature, main CPV 45 except 455, consultancy title words) live in browser-safe `tender-awards.ts` (tested), and re-runs delete only untouched rows that the rules now exclude. Each row has an invite token; `/upphandling-start?t=` (construction brand only) reads it via a security-definer RPC and prefills "Nytt projekt" with the contract as project, buyer as byggherre and winner as huvudentreprenör. The list joins the shared follow-up via `lead-followups.ts`.

# Simplified first-project start

- On Byggliggaren and Restaurangboken the new-project dialog shows only the name (plus industry on Byggliggaren, since it decides the workshop free month); other fields stay mounted but folded (`MoreFields`) so prefills and copied values still submit, and personal start links always unfold them for review. The dialog opens by itself once per browser session for users without projects and the terms box starts ticked (rules in browser-safe `project-start.ts`, tested), replacing the new-customer welcome popup so two dialogs never stack; Pizzaregistret keeps its full form.
- In the App Store shell the same form renders as a page under the normal AppShell header (`/projekt?ny=1`, `opensNewProjectAsPage`), because centred dialogs fight the phone keyboard; every `setOpen(true)` path is translated to that page, and the browser and home-screen web app keep the dialog.

# Admin receipt filtering

- Admin receipts filter by paying owner account (browser-safe helper over the already-loaded list), so one customer's projects group together even when company names differ.

# Visitor scroll depth

- Scroll depth rides on the existing cumulative `page_time` checkpoints (`meta.scroll_pct`, deepest point seen per page view) and is aggregated by browser-safe `visitor-scroll.ts`; older checkpoints without it are excluded rather than counted as 0 %, and measurement waits briefly after navigation so the previous page's scroll position is never attributed to the new page.

# Restaurangboken landing page

- The home page mirrors Byggliggaren's layout (image, heading and price box left; feature blocks right) with three equal parts: schedule, staff register, self-checks. The hero image is composed from real app screenshots with example names, and each keyword's owning topic page is linked from its block, so no location ticker, unnamed customer story or second hero button is used.

# Password sign-in

- Password sign-in is a discreet, construction-only link on the login page for accounts that set a password on `/konto` (needed for App Review, which cannot open email links); it never creates accounts and no password lives in code, so email link and Google stay the main paths.

# Store badges and landing draft

- Check-in shows the shared store badge pair at the bottom of the main view on web and home-screen web apps, only after app-mode detection and never in either native shell (including kiosk); keep pizza's existing install action unchanged.

- Apple/Google badges render only through `StoreBadges` (official artwork, unaltered) with links from `app-store-links.ts`; a missing link shows the badge unlinked, because a badge may only point to a live listing. `/startsida-utkast` is a noindex, construction-only draft of the new home page and stays out of sitemap and menus until it replaces `/`. `/restaurang-utkast` is the same kind of draft for Restaurangboken (restaurant hosts only, own store links, sage checks, a reserved film area driven by one `FILM_URL` constant) so the film and store links can be added without touching layout.

# Restaurant staff landing

- After sign-in on Restaurangboken, an account that is listed as staff but manages no business lands on Mina pass (`startsOnMyShifts` in `project-start.ts`, tested) and is never shown the new-business form by itself; owners and admins keep the business list, and the app login screen addresses both groups in all languages.

- Restaurant staff home uses four linked tiles and URL-backed details on Mina pass with a lightweight AppShell; reuse stamp/swap flows and the shared validated attendance pipeline for personal hours, so navigation and totals never fork.

- App browser hand-off uses AppLoadingMark while working, just like other route loading states, so it never invents a second restaurant loading identity.

# Restaurant project admin structure

- Restaurangboken's project tabs are Översikt, Schema, Personal, Tid & liggare (hours, stamps, control visit as sub-tabs) and Egenkontroll, with business details, features, checkout rules, access and subscription only under Inställningar; each thing has one home, so the overview shows only presence and the two check-in ways (own phone, shared tablet) with the allowed-method choice. Other brands keep their tabs, and the details form is the shared `ProjectDetailsCard`, never a restaurant copy.

- Restaurant leads link to the existing SCB new-workplace page, whose default URL-backed period is the last seven days of first_seen_at; keep new lead mail actions above the separate existing-restaurant lists so outreach sources and message builders remain unchanged.

# Entreprenadkoll

- Entreprenadkoll is a separate product on the shared backend: its own `ek_*` tables, routes (`/logga-in`, `/jobb`, `/a/$token`) and `ha-theme`, opened only on its own domain or preview hosts (`entreprenadkoll-host.ts`), so the three personnel-ledger brands never see or serve it. A customer's approval is written only by the token RPCs and approved content is locked by a database trigger, because the approval is the evidence the product sells.

# Entreprenadkoll licence

- The licence is per person (`ek_accounts`, created by `ek_ensure_account`), not per project: the trial/subscription rule lives in browser-safe `ek-billing.ts` and is enforced again by database triggers on new jobs, changes and sending, so the app shell can stay free of price and purchase UI; Stripe events carrying `metadata.product = entreprenadkoll` are handled before the project webhook paths and only the server writes subscription fields.
