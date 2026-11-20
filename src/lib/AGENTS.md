# Worker completion and quality checks

- Worker completion requires the latest encrypted device check-in session and never returns stored identity numbers; pure additions apply directly (history follows via employee id), while removals or replacements of stored data require project-owner or accepted-admin approval to prevent QR-based identity overwrites.
- Quality checks and completion are construction-only, with paginated source reads to preserve other brands and larger projects.
- Completion reminder timestamps record actual worker-dialog displays after device-session validation; project-admin reads remain project-scoped and never infer past reminders from check-ins.

# Brand and privacy risk scan

- Scanning fetches published sites server-side in small browser-driven batches; matching rules (including competitor names) stay in `brand-risk.server.ts` so names never ship to clients. The manual is scanned via `manual-text.server.ts`, regenerated with `scripts/build_manual_text.py` whenever the PDF changes.

# Copying from an earlier project

- New construction projects copy chosen companies, people, settings and invites from the owner's own earlier Byggliggaren project as new project-scoped rows under owner RLS; location checks are re-geocoded for the new address, and byggherre is never prefilled because it usually differs.

# Optional person card number

- The person card number is a construction-only, optional internal field kept out of Skatteverket exports and the worker register; it copies with people between projects and is never readable by anonymous visitors.

# Admin receipt filtering

- Admin receipts filter by paying owner account (browser-safe helper over the already-loaded list), so one customer's projects group together even when company names differ.

# Documents add-on trial

- The add-on is a separate trial subscription offered only after the main project payment, never bundled into the main checkout, keeping that checkout friction-free; trial dates/labels come from `addon-trial.ts`, with one `trial_will_end` reminder per subscription and trial end.

# Pizza editorial content

- Pizzaregistret SEO guides/comparisons are static content in `src/lib/pizza-articles.ts`, gated to pizza hosts by `requirePizzaPage`, and feed the pizza sitemap automatically, so Byggliggaren never serves them.

# Restaurant copy guard

- Restaurangboken guides, topic pages, FAQ and Google Ads texts are tested against `brand-risk.server.ts` (competitor brands and disparaging comparisons are red on every site); ad texts/keywords live in `restaurant-ad-copy.server.ts` so competitor negatives never ship to clients.

# Restaurant sites per subscription

- Extra restaurant locations link to a main project; database triggers cap them per subscription, block their own checkout state and mirror the main project's activation, so every payment, admin and expiry path stays in sync without per-path code.
- Lists show one row/card per subscription via `groupSites` (extra sites fold out under the main project; orphans stay visible) and admin counts skip extra sites, so a three-site customer never looks like three projects.

# Receipt attachments

- Byggliggaren receipt emails (activation and monthly) go through the linked Resend connection from its verified receipt subdomain with the PDF attached, because accounting inboxes cannot follow links; other brands and any Resend failure fall back to the existing link-based queue so receipts are never lost or sent from another brand's domain.

# Restaurant leads (Apify)

- Admin starts Google Maps searches through the linked Apify connection as async runs with a server-side item and cost cap; the browser polls a refresh function that atomically claims a finished run before importing, so long scrapes never block a request and duplicate polls never double-import. Re-imports upsert by place ID without touching status, so outreach choices (including opt-outs) survive later searches; outreach drafts open the admin's own email app.

# Restaurant OB and payroll

- OB split, schedule-vs-check-in deviations and payroll CSV live in the browser-safe `restaurant-ob.ts`, with per-project OB times in `projects.ob_settings`; output is hours only (no pay rates) and check-ins are never altered, so customers keep their own payroll and agreement rules.

# SCB restaurant register

- Weekly pg_cron hook fetches all active SCB AFR workplaces (SNI codes in `SCB_SNI_CODES`) and inserts only unseen CFAR numbers; the first run, and the first run after a code is added, is a baseline for that code so only later additions show as new in superadmin; rows whose SCB start date is older than the age limit become ej_intressant on enrichment, since they are re-registrations, not new venues. Contact details are fetched per row on demand to respect SCB's 5 calls/second limit.

# SCB outreach

- After a weekly (non-baseline) SCB run, or from the admin contact-search button (SCB enrichment in small batches), new rows still without email, opt-outs or an earlier Google check go to one capped Apify Google Maps run excluding rows already in a running search; import marks every searched row checked so misses are not re-searched weekly, and the admin page imports finished runs via an atomic claim. Outreach mails open in the admin's own email app (promotional, not transactional), and follow-up is flagged after 7 days rather than auto-sent.

# SCB workshop leads

- New vehicle workshops (SNI 2025 codes 95311–95313, 95320) live in their own admin-only `scb_workshops` table, separate from the restaurant register, and invite via Byggliggaren's `/verkstad-start?t=` (construction brand only) so Restaurangboken and pizza flows are untouched; the prefill opens "Nytt projekt" with fordonsservice preselected.

# KA and project-manager leads

- KA/byggledare/projektledare leads live in admin-only `pm_leads`: manual register entries plus the SCB register for chosen consultant SNI codes, limited to companies whose legal-entity size class is known and within the cap in `pm-leads.ts` (no ad-blocked rows; re-imports delete untouched rows of oversized firms); contact details are fetched in small browser-looped batches, largest firms first, to respect SCB's rate limit and worker time. The partner email links to `/fastighetsbolag` since these are multipliers, not single-site signups.

# Building-permit leads

- Admin → Bygglov reads granted permits for the largest municipalities listed in `permit-leads.ts` from bygglov.se (free, one browser-looped call per municipality), falls back to capped Google searches of the municipality's own notice board only where that source is stale, then finds the developer via Google + AI and verifies org.nr, activity, size, ad opt-out and email in SCB; only verified company leads with email reach stage `klar`, everything else keeps a reject reason. Each run has a hard USD cap split across sequential Apify stages, advanced by browser polling with atomic status claims so duplicate polls never double-import. The personal `/bygglov-start?t=` link (construction brand only) prefills "Nytt projekt" with the property as project name and the developer as byggherre.

# Trade contractor leads

- Roofing/facade/ground/installation contractor leads live in admin-only `trade_leads`, separate from `pm_leads`, because they are direct customers (own landing page per trade, first-month offer) rather than multipliers; SCB import keeps only known legal-entity size classes 2–5 and contact details are fetched in browser-looped batches.

# Accounting-firm partner leads

- Redovisningsbyråer (SCB 69201/69202, size cap in `accounting-leads.ts`) live in admin-only `accounting_leads`, cloned from the trade-leads flow; the partner email asks about need and never offers discounts, since firms are multipliers, not customers.

# Accounting-firm Google email lookup

- Admin → Redovisningsbyråer starts one capped Apify Google Maps contact run at a time (largest firms first, current län/bransch filter), tracked in admin-read-only `accounting_google_runs`; the page polls an import that atomically claims finished runs, prefers role addresses (info@, kontakt@) and marks every searched row checked so firms are never re-searched or charged twice; SCB enrichment never overwrites an email found on Google.

# Visitor scroll depth

- Scroll depth rides on the existing cumulative `page_time` checkpoints (`meta.scroll_pct`, deepest point seen per page view) and is aggregated by browser-safe `visitor-scroll.ts`; older checkpoints without it are excluded rather than counted as 0 %, and measurement waits briefly after navigation so the previous page's scroll position is never attributed to the new page.

# Shared lead search and follow-up

- Admin → Leadsök & uppföljning reads every lead table through admin RLS using the source map in browser-safe `lead-followups.ts` (table, id, contacted/follow-up columns, opt-out flags), so adding a list means one entry there; the original email is regenerated from the same template and quoted under the follow-up, and sending only stamps that table's follow-up column (with undo), so per-list pages stay in sync.

# Client report and payroll file

- The construction client report (PDF) is built in the browser from `client-report.ts` (company-level only, never personal identity numbers) with pdf-lib loaded on click; Restaurangboken's payroll import file is hours per person and wage type, no amounts, so customers keep their own pay rules.

# Company registry check (UE)

- Construction project companies are checked against SCB AFR (F-skatt, activity, Bolagsverket status) by a member-authorized server function that refreshes new, changed or week-old checks when the team page or overview opens, storing results in member-readable `company_registry_checks` written only by the service role; copy stays neutral (remarks, never approval) because the register updates weekly and responsibility stays with the customer.

# Popup control

- Signed-in popups share one browser-safe catalog/rules module (`notice-settings.ts`, `notice-rules.ts`): admin settings per popup (sites limited to the content's allowed brands, Stockholm-date period, snooze/opt-out days, max showings) are combined server-side with the user's own logged responses, and the site comes from the request host (preview hosts may override), so answers follow the account across devices and one brand's popups never leak to another. One popup per session; catalog order is the priority.
- New-company forms on Byggliggaren (project creation's huvudentreprenör, team page's company dialog) put org.nr first via shared OrgNrCompanyFields: a user-typed valid org.nr suggests the SCB-registered name through an authenticated, cached lookup; names stay editable, prefilled values are never looked up and edit dialogs are untouched so existing data never changes.

# Safety roles and roll call

- BAS-U/BAS-P/Skyddsombud are tags in the existing employee role text (`safety-roles.ts`), so no schema change and older rows stay valid; the roll call (`muster.ts`, construction only) derives presence from check-ins and keeps tick-offs in the device's localStorage, never altering the ledger.
