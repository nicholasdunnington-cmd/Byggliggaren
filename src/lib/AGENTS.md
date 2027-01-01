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
- A project may require the card number (`projects.card_number_required`, off by default, rule in `requiresCardNumber`): enforced in the team form and server-side in QR self-registration, and listed in the project quality check; existing people are never blocked from check-in and it stays out of worker completion reminders, so the requirement cannot stop attendance.

# Documents add-on trial

- Construction diary uses the existing add-on entitlement and retention, private JPEGs, per-day optimistic writes and saved company-only attendance snapshots; only project owners/accepted admins edit, so it cannot alter ledger history or expose worker identities. The developer reads it through the existing viewer membership (no separate share links), and selectable days follow the project period via `diary-support.ts`, enforced again on save. Without the add-on the page shows only today's company-level attendance and weather as an offer preview.
- Sales price changes transfer only the add-on lookup key; subscription items are never repriced, and displays/reminders use their actual Stripe amount, so uninterrupted legacy subscriptions retain their rate.

- The add-on is either its own trial subscription (bought after activation) or an extra row on the project subscription when ticked at activation (`addon-bundle.ts`, charged directly, one invoice); a shared subscription is recognised by `documents_addon_subscription_id` equalling the project subscription, and cancelling the add-on alone removes only its row with access until the paid period ends, so the project is never cancelled by mistake. Trial dates/labels come from `addon-trial.ts`, with one `trial_will_end` reminder per subscription and trial end.
- Cancellation shares `project-cancellation.server.ts`; add-on first, retry via expiry to prevent orphan billing.

# Pizza editorial content

- Pizzaregistret SEO guides/comparisons are static content in `src/lib/pizza-articles.ts`, gated to pizza hosts by `requirePizzaPage`, and feed the pizza sitemap automatically, so Byggliggaren never serves them.

# Restaurant copy guard

- Restaurangboken guides, topic pages, FAQ and Google Ads texts are tested against `brand-risk.server.ts` (competitor brands and disparaging comparisons are red on every site); ad texts/keywords live in `restaurant-ad-copy.server.ts` so competitor negatives never ship to clients.

# Restaurant sites per subscription

- One subscription covers one restaurant location (`RESTAURANT_SITES_PER_SUBSCRIPTION`); the database trigger refuses new linked locations, so every new location is its own project with its own trial. `groupSites` and the sync triggers stay only so legacy linked rows keep rendering and mirroring their main project.
- A never-started restaurant project gets its free month through `startRestaurantTrial` (owner-checked, conditional service-role update, rule in `canStartRestaurantTrial`), because the activation guard trigger blocks signed-in users from setting trial or active state themselves; the app shows it without price or checkout.

# Restaurant OB and payroll

- OB split, schedule-vs-check-in deviations and payroll CSV live in the browser-safe `restaurant-ob.ts`, with per-project rules in `projects.ob_settings` (version 2: day windows that may run past midnight, additive night window, Swedish holidays/eves, half-hour rounding; older shapes parse to the agreement default); output is hours only (no pay rates) and check-ins are never altered, so customers keep their own payroll and can override the default rules.

# SCB restaurant register

- Weekly pg_cron hook fetches all active SCB AFR workplaces (SNI codes in `SCB_SNI_CODES`) and inserts only unseen CFAR numbers; the first run, and the first run after a code is added, is a baseline for that code so only later additions show as new in superadmin; rows whose SCB start date is older than the age limit become ej_intressant on enrichment, since they are re-registrations, not new venues. Contact details are fetched per row on demand to respect SCB's 5 calls/second limit.

# Outreach calendar and existing restaurants

- Red days and the three big eves block outreach in three places (planning in `outreach-schedule.ts`, the send run, and the database claim/follow-up functions via `swedish_red_day`), so a mail planned before the rule existed still cannot leave on such a day; both calendars must list the same days.
- Lead lists sharing a table declare `match` in `LEAD_SOURCES` (new vs. existing restaurants split on `is_baseline`); every read of a list applies `sourceMatch`, and planning skips addresses that already got a first mail from a sibling list, so a venue never receives the other list's mail and chains sharing one address get one mail.
- Contact details for existing restaurants are fetched by an admin-armed, self-unscheduling job through the ticketed hook, since ~31k SCB rows cannot be fetched in one request or a browser session; blocked rows are never fetched.

- Restaurant lists (SCB new/existing, Google Maps) can be sent by the scheduled queue or by hand from the admin's own mail app; `senderConfig` lends them the construction account when the restaurant brand has none of its own (sessions and inbox scans are keyed by `account`, so a shared account logs in and is read once), and the follow-up trigger plans an automatic follow-up only when the first mail left through the queue, so hand-sent mails are followed up by hand and never double-sent; the existing-restaurant list is paged and filtered in the database via `applyExistingListFilter` (tested) because it is far larger than one response.

# SCB workshop leads

- New vehicle workshops (SNI 2025 codes 95311–95313, 95320) live in their own admin-only `scb_workshops` table, separate from the restaurant register, and invite via Byggliggaren's `/verkstad-start?t=` (construction brand only) so Restaurangboken and pizza flows are untouched; the prefill opens "Nytt projekt" with fordonsservice preselected.

# KA and project-manager leads

- KA/byggledare/projektledare leads live in admin-only `pm_leads`: manual register entries plus the SCB register for chosen consultant SNI codes, limited to companies whose legal-entity size class is known and within the cap in `pm-leads.ts` (no ad-blocked rows; re-imports delete untouched rows of oversized firms); contact details are fetched in small browser-looped batches, largest firms first, to respect SCB's rate limit and worker time. The partner email links to `/fastighetsbolag` since these are multipliers, not single-site signups.

# Client report and payroll file

- The construction client report (PDF) is built in the browser from `client-report.ts` (company-level only, never personal identity numbers) with pdf-lib loaded on click; Restaurangboken's payroll import file is hours per person and wage type, no amounts, so customers keep their own pay rules.

# Company registry check (UE)

- Construction project companies are checked against SCB AFR (F-skatt, activity, Bolagsverket status) by a member-authorized server function that refreshes new, changed or week-old checks when the team page or overview opens, storing results in member-readable `company_registry_checks` written only by the service role; copy stays neutral (remarks, never approval) because the register updates weekly and responsibility stays with the customer.
- CompanyRegistryStatus reuses results with tap icons; unknown never means clear.

# Popup control

- Signed-in popups share one browser-safe catalog/rules module (`notice-settings.ts`, `notice-rules.ts`): admin settings per popup (sites limited to the content's allowed brands, Stockholm-date period, snooze/opt-out days, max showings) are combined server-side with the user's own logged responses, and the site comes from the request host (preview hosts may override), so answers follow the account across devices and one brand's popups never leak to another. One popup per session; catalog order is the priority.
- Byggliggaren's company fields reuse OrgNrCompanyFields with company/developer name first, SCB suggestions that fill the following org.nr field on selection, and an authenticated, cached org.nr lookup; the team edit dialog opts into replacing the saved name after org.nr entry, while mount preserves saved values and manual edits win over pending lookups to prevent silent overwrites. Other brands stay unchanged.

# Safety roles and roll call

- BAS-U/BAS-P/Skyddsombud are tags in the existing employee role text (`safety-roles.ts`), so no schema change and older rows stay valid; the roll call (`muster.ts`, construction only) derives presence from check-ins and keeps tick-offs in the device's localStorage, never altering the ledger.

# Ads conversion events

- Byggliggaren reports `project_created` and `purchase` through the existing consent-gated `gtagEvent`; purchase fires only for a paid invoice returned by the receipt sync, with the invoice id as transaction id and its actual amount, so free starts and other brands never count as sales.

# Restaurant food self-check (egenkontroll)

- Restaurangboken-only and included in the base price: points and append-only signed logs live in `selfcheck_points`/`selfcheck_logs` (insert policies require the restaurant brand; a trigger stores the limit in force and decides ok, so history survives later limit changes and a new reading never overwrites an old one). Rules, template and help texts are in browser-safe `selfcheck.ts` (tested); staff sign via the same checked-in device session as the phonebook, with the date set by the server; the inspection PDF is built in the browser.

# Stripe costs in bookkeeping

- The revenue journal and the Stripe reconciliation both sum Stripe costs through browser-safe `revenue-journal-fees.ts` (card `fee` plus separate fee-type balance transactions such as `stripe_fee`), so account 1941/6571 match Stripe's balance; posted journals keep their stored amounts and past differences are fixed with a correction voucher, never by editing vouchers.

# Voucher numbers

- Voucher numbers are assigned by `assign_voucher_number` within the voucher date’s fiscal year (year-scoped advisory lock and unique year/number); receipt numbers use the issue timestamp in Europe/Stockholm and restart at A00001 from 2027. Existing numbers stay unchanged; writers read assigned numbers back, and saved rows cannot move across annual series.

# Bank statement import

- Bank CSV rows live in admin-only `bookkeeping_bank_rows` (unique fingerprint from the bank's transaction id when the file has one, so re-imports and overlapping exports are no-ops; a row that is part of a larger voucher is linked by hand via `voucher_id`); browser-safe `bank-import.ts` matches each row to at most one voucher by bank-account amount and date and drafts postings from earlier bookings, saving through the same voucher insert path, so the ledger is never edited by matching and unknown texts get no guessed account.

# Removing suggested leads

- Removing a suggested lead sets `dismissed_at` via `DismissLeadButton` instead of deleting, because imports skip existing keys and a deleted row would return; every lead list, follow-up, search and paid lookup filters on it.

# Outreach add-on copy

- Construction outreach emails take their add-on sentence from the shared constants in `construction-addon.ts`, so name and sales price stay in step with checkout and never say "byggdagbok".

# Trade-media pitches

- Media pitch emails are static in browser-safe `media-pitches.ts` and open in the admin's own email app (not the transactional sender, since they are outreach); the copy test bans other brands, offers and unverified "new rules" claims.

# Critical error alerts

- Critical-error emails are decided by the browser-safe `error-alert-policy.ts` and sent from the two error-log write paths via `error-alert.server.ts`; the `error_alerts` primary key allows one email per error type and Stockholm day, so new alert rules go in the policy (with a test), never per call site.

# Scheduled outreach

- First emails and automatic seven-day follow-ups use admin-only `outreach_queue` and the owner's SMTP mailbox (`smtp.server.ts`), never the transactional sender. Browser-safe `outreach-schedule.ts` owns selection, pacing and list patches, reusing `LEAD_SOURCES` and the original/follow-up builders; eligibility is rechecked at send time and stuck mid-send rows are never auto-resent. Contacted-at triggers cover scheduled and manual first emails. `claim_outreach_batch` atomically enforces separate daily caps of 400 first emails and 150 weekday follow-ups. Mail previews regenerate text with the same builders instead of storing copies.
- The queue's cron job is armed by a trigger when rows are planned and unschedules itself when none remain, so there is no permanent poller.
- Outreach overflow beyond the daily cap is placed on following weekdays by `planDays`/`fillDays` in `outreach-schedule.ts`, shared by the server plan and the page preview so both always agree; queue reads paginate because one query returns at most 1,000 rows.
- Replies are read from the sender mailbox over read-only IMAP (`imap.server.ts`, EXAMINE + PEEK so nothing is marked read) when the follow-up page opens and before each send run; a decline (rules in browser-safe `reply-optout.ts`, tested against every list's own opt-out footer) sets the list's declined status, cancels planned rows and stores the address in `outreach_optouts`, kept apart from `suppressed_emails` so a later customer still gets receipts.
- Hard bounces share that stop path (`outreach-bounce.ts`, reason `studs`): only permanent delivery reports (Action failed, 5.x.x) for an address with a sent queue row count, so delays and forged reports never strike a lead.

# Lead email sender identity

- Lead email signatures end with `SENDER_LEGAL_LINE` and name greetings go through `greetingFirstName` (both in browser-safe `sender-identity.ts`), so every mailing names the legal sender and placeholder names never reach the greeting; scheduled outreach skips sole traders via `isPrivatePersonOrgNr` because unsolicited email to natural persons needs consent.

# Google-found contact details

- Contact details from Google Maps lookups (accounting and restaurant leads) are stored only when the hit's name passes `company-name-match.ts` against the lead's own name, because Google returns a neighbour at the same address when the company is missing and outreach emails name the lead.
- Before each scheduled outreach send, `sharedAddressConflict` skips a lead whose address is also held by an unrelated company in the same list (same chain or a name visible in the address domain passes), so a mail never names a company the address does not belong to.

# Checkout reminder and web push

- Reminders use standard Web Push (`web-push.server.ts`; sender key derived from `WEB_PUSH_VAPID_SEED`, own `/push-sw.js` at scope `/push/`, separate from the app-shell worker), so no external push account is needed; endpoints are limited to known push hosts and saving one requires the checked-in device session.
- The reminder runs inside the existing 15-minute auto-checkout hook (no extra scheduled job); per-project on/off and time live on `projects` (empty time = brand default in browser-safe `checkout-reminder.ts`) and one claim row per project and day prevents repeats.

# In-app notifications

- `user_notifications` rows are written only by database triggers or the service role through `notify_user` (never by clients), carry `site_brand` so one brand's notices never show on another, and every trigger swallows its own errors so a notice can never block the underlying save.

# Warm leads

- Scheduled outreach tags own-domain links with the queue row id (`m=`); the tracker logs one `lead_visit` event per session and admin "Ring upp" joins it to page-time and click events with the rules in browser-safe `warm-leads.ts`, so the threshold lives in one tested place.

# App icon shortcuts

- Manifest shortcuts point at `/genvag/$till`, which resolves from the check-in token and project remembered on the device (`app-shortcuts.ts`), because manifest URLs are static and cannot name a project.

# Safety rounds (skyddsrond)

- Construction-only part of the documents add-on: rules, checklist template and reminder logic live in browser-safe `safety-round.ts` (tested); rounds, deviations and settings are project-scoped tables whose RLS uses `construction_addon_state`, so access follows the add-on and its 30-day retention like the diary.
- Signing is a database-guarded state change: signed rounds and their deviation content are immutable, only "resolved" may change afterwards, and the signer's account, name and time are stamped server-side so the PDF's approval tick is trustworthy.
- Reminders run inside the existing 15-minute auto-checkout hook (no extra cron), are off by default, deduplicate with one `safety_round_reminder_runs` row per project and day, and go by email (transactional template) and in-app notice to admins and people tagged BAS-U/Skyddsombud.

# Safety-round name suggestions

- Safety-round name suggestions (responsible, rep, participants) come from browser-safe `roundSuggestions`: tagged project people, then the last signed round, then the signed-in user; both draft prefill and editor chips use it so they never disagree.

# Safety round in the diary and public copy

- Signed safety rounds are read into the diary by round date through browser-safe `diarySafetyRounds`/`diarySafetyRoundLine` (screen and PDF share the line); nothing is copied into diary rows, so drafts never appear and the diary's saved entries stay untouched.
- Public legal wording for the safety round lives in `SAFETY_ROUND_LEGAL_TEXT`; `/skyddsrond` owns the keyword and other pages link to it.

- Add-on customer codes stay server-side in `construction-addon.server.ts` and pick their own recurring add-on price, so the project price and existing subscriptions never change.

# Account deletion

- Users delete their own account on `/konto` via `account.functions.ts` (rules in browser-safe `account-deletion.ts`, tested); accounts owning projects are refused and `projects.owner_id` is ON DELETE RESTRICT, so no account removal path (self-service, admin purge or backend) can cascade away attendance history that must be kept for Skatteverket. Only the account's own traces (profile, memberships, notifications) are removed.

# App mode, control visits and worker safety round

- App mode (home-screen install or store shell) is detected only through `src/lib/app-mode.ts`; install offers, the marketing login and (in the shell) the Google button key off it, so the browser QR flow never changes. Preview hosts may force it with `?app=1|native|0`.
- Control-visit access (`control-access*.ts`) never returns ledger data without an approved, unexpired request bound to the requesting device's key; the emailed link carries the only one-click approval code, while links that pass through the inspector's phone require a signed-in owner/admin, so a sign scanner can never approve their own request.
- Safety-round rules live in `safety-round.server.ts` and are shared by the signed-in functions and the worker functions; the worker path rechecks the device check-in session and BAS-U/Skyddsombud role on every call and records the signer in `signed_by_employee`.
- The safety round UI is `components/safety-round/SafetyRoundView` with an injected API, so `/projects/$id/skyddsrond` and `/rond/$token` never diverge.
- The store shell lives in the root `mobile/` folder with its own package.json and loads the published site by URL; never add Capacitor packages to the web app, so web builds and other brands stay untouched. Native projects are generated in CI, not committed.

# App shell

- App-shell-only behaviour (status-bar inset, no text selection, no activation/prices/checkout) is gated on `useAppMode().native` with the shared `APP_WEB_MANAGED_TEXT`, never on `installed`, so the browser and home-screen web app stay unchanged.
- Limited app project access uses its own owner-managed invitation table and server projections after confirmed identity validation; builder responses contain no worker identities, contractor responses are scoped to the assigned organisation number, and revoked access is rechecked on every call so existing web memberships remain unchanged.
- App worksite switches validate the encrypted source session, destination identity, location and safety consent before one idempotent database transaction writes both events at the same instant; temporary control PINs are request-bound, hashed, expiring and attempt-limited so neither feature replaces the browser flow.
- Phone-only features (encrypted saved worker details, checkout reminder with action button) call the shell's injected bridge through `native-bridge.ts`, which returns null in browsers and older shell builds, so the web flow never depends on them; the reminder is a local phone notification mirroring the web reminder rules, and its button opens the app before stamping so a locked screen can never check anyone out.

# App sign-in, billing guards and CSV

- Google sign-in in the app shell runs in the phone's own browser (`/app-login`) and returns a single-use code through the app's URL scheme; the code is redeemable only with a secret kept in the app (`app-browser-login.ts`, `app-login.server.ts`), because Google blocks embedded web views and a remotely started sign-in must never hand a session to someone else.
- Subscription, portal and cancellation server functions call `assertProjectOwner`, and receipts always use the project's `owner_id`; invited members can read a project but must not change or take over its billing.
- `projects.active` and `documents_addon_active` can only be switched on by the service role (trigger `guard_project_activation`); keep activation paths on `supabaseAdmin` after verifying the caller.
- CSV exports quote cells with `csvCell` from `csv-safe.ts` so names starting with formula characters open as text in Excel.
- In the app shell without the add-on, add-on pages render their fields inside `AppAddonLocked` (disabled, lighter grey, no prices) and neutral notices use `AppNotice`; the web keeps its offer views.

# Worker languages and app links

- Worker-facing copy (app login, check-in page, own-details completion, reminder, worksite switch) comes from `worker-i18n.ts` with every picker language (tested for completeness and placeholders); never add `lang === "sv" ? … : …` there, because any other chosen language then falls back to English.
- Links that open the installed app are limited to the check-in link and the sign-in email (`app-links.ts`, association file served only on the construction hosts); the email link goes through `/mejl-inlogg`, which forwards browsers to the unchanged auth link and verifies in the shell, so users without the app and other brands see no difference.


# Restaurangboken app (second store app)

- Each store app is one entry in browser-safe `app-identity.ts` (name, site, app ID/URL scheme, link hosts); user-agent detection, the browser sign-in return address, app-link certificates and the "managed on the website" texts all derive from it, so a host only ever opens or names its own app and Pizzaregistret (no app) keeps Byggliggaren's defaults.
- Sign-in mail links are rewritten for the app only on Byggliggaren hosts; Restaurangboken's mails stay untouched until its app is published, so its live sign-in cannot break before the app exists.

# Receipt address and Stripe

- Saving a project's receipt address also updates the owner's Stripe customer email (`syncReceiptEmailToStripe`, address read from the database, owner only, falls back to the login address), so Stripe's own invoices follow the customer's choice; a failed sync never blocks the save.

# Work without coverage

- Diary and safety-round writes that fail on the network are kept on the device (`offline-store.ts` IndexedDB, rules in browser-safe `offline-work.ts`, tested) under a per-account scope and resent by `offline-sync.ts` on reconnect with the version they were written against; a server rejection keeps the text and records the reason, never drops or overwrites, so optimistic per-day writes and the no-backdating rule still hold. Signing a round always needs the server.
- The app-shell worker is generated by `vite-plugin-pwa` with `outDir: "dist/client"` and no navigation fallback (SSR has no index.html); the default output dir precaches `/client/…` URLs that 404, and the worker then never installs.

# Restaurant schedule and open shifts

- Department colours, quick shift times and the open-shift rule live in browser-safe `restaurant-shifts.ts` (tested), shared by the manager's Schema page and Mina pass; colours are CSS tokens on `.shift-card[data-dept]`, and phones get a day-by-day card view while the week table stays for wider screens, so both read the same shifts.
- An open shift is a `shift_swaps` row flagged `open_by_manager`, created and withdrawn only through member-checked RPCs; taking it reassigns the shift at once (overlap-checked), while colleague-to-colleague swaps still need manager approval, and the original holder cannot cancel a manager's posting. Notifications come from one trigger on `shift_swaps`, so every path notifies the same way.

# Restaurant check-in method

- The per-site choice (`projects.checkin_method`, rules in browser-safe `checkin-method.ts`, tested) is enforced in `recordCheckIn`, not only by hiding buttons; a tablet counts as the shared clock only with the project's `kiosk_key`, handed over once in the owner's kiosk link and kept on that device, so the kiosk address alone cannot bypass a tablet-only choice. Other brands always resolve to both ways.
- Mina pass stamps through the same `recordCheckIn` path as the QR page (position helpers shared in `checkin-position.ts`), so location and attendance rules live in one place.

- Restaurant creation trials are assigned and locked by the projects insert guard for 30 days; web checkout reuses their immutable deadline, never grants a second month, and native views expose no checkout controls. Legacy and other-brand periods stay unchanged.

- Prepared outreach uses browser-safe `outreach-media.ts` for brand-specific App Store and YouTube links; plain-text builders and React Email share these links, while HTML renderers label them separately from project-start links to preserve correct destinations. Receipts and sign-in templates do not inherit this marketing block.

# Visitor film flags

- Film flags use consent-allowed `onPlaying` events in existing players, persisted in the existing visitor event history and mirrored to native analytics; `startedFilmSites` requires matching site/target, so clicks and historic guesses never count as playback.

# Video search metadata

- `video-seo.ts` derives VideoObject and sitemap video entries from existing asset pointers and upload timestamps, only for pages with an actual player; keep brand origins separate and never infer Google indexation from valid markup.

# Ledger retention

- Ended projects are deleted whole by the daily `expire-projects` hook once the retention in browser-safe `ledger-retention.ts` (tested) has passed, counted in calendar years from the latest stamp, end date or creation; active projects are never touched, each run is capped, and receipts stay, so the legal two-year minimum and bookkeeping are never cut short. Terms, privacy policy and llms.txt state the same period.

# Entreprenadkoll new job

- Voice input goes through the Lovable AI Gateway SDK in `ek-voice.server.ts` (speech to text, then a tidy-up that falls back to the spoken words); the caps live in browser-safe `ek-jobs.ts` and are counted per job/draft and per day in `ek_voice_uses` before the AI call, so a shared AI cost cannot run away. Neither sound nor text is stored.
- The firm's org.nr is kept only when it is a company number (`companyOrgNr`, plus a database check on `ek_accounts` and `ek_jobs`), because a sole trader's number is a personal identity number the service does not need; the firm and last hourly rate live on `ek_accounts` so the next job is prefilled on any device.

- Address suggestions ask Photon straight from the browser first (`fetchEkAddressesDirect`, cancelled when typed past) with the server route only as fallback, because Photon refuses connections from the hosting network (521 on the published site) and the extra hop made every lookup slow; the privacy page states both routes, so keep them in step. A chosen suggestion fills street, postcode and locality, and the list opens under the field (in the page flow on phones, moved above the keyboard via the visual viewport).
- The customer's amount after ROT (`rotEstimate`, `rotHourlyRate`) is shown only when the job is stated to give ROT and never on an addition, since the yearly ceiling is shared with the agreement; page and PDF read the same helpers.

# Entreprenadkoll housing cooperative lookup

- The cooperative's org.nr is found by name through SCB's prefix-only name search (`ek-brf.ts`, tested): the typed name is tried behind the usual opening words in one rate-limited batch and only legal form 53 is kept, because no open source maps an address to a cooperative; the field always accepts a hand-typed number.


# Entreprenadkoll quote documents

- Quote previews and customer PDFs share `ek-quote-pdf.ts`; logo and terms version are job snapshots protected by the existing sent/approved guard, while the account only prefills future jobs. The unmodified official terms remain a separate document, never a fabricated or silently filled standard contract.
- The quote PDF follows the lettered headings of Hantverkarformuläret 17 and leaves out headings without saved information; change, payment and the firm's own terms come from `quoteTerms` (form defaults unless the job's own payment days, oral-addition limit or extra terms are set; only for `hf17` agreements, also shown on the customer page) so the PDF never states more than the customer approves. Those three are job snapshots locked by the sent/approved guard; the account only keeps the last payment days and extra terms as a prefill and a suggestion.

- Standard wording added later (validity, changed times, final walkthrough) is gated on the job's `terms_rev`, which the database defaults to 1 and only the current form raises, so quotes made by older app versions or already approved never gain terms; firm contact details, warranty and insurance are job snapshots under the same sent/approved guard, printed only when filled in, and the quote number is set per owner by a database trigger and never by the client.

- Consumer terms (right of withdrawal, withdrawal form, complaints) are printed only when the job's `withdrawal` choice is set, so agreements sent before it never gain terms; the customer's early-start request is written only by the approval RPC and locked with the approval.

# Entreprenadkoll approval notice and invoice basis

- The owner's approval mail is requested by the customer page through a public server function that takes only the link code; `ek-approval-notice.server.ts` reads recipient and content from the stored item, requires a fresh approval and claims the item in `ek_approval_notices` first, so a link holder can never choose a recipient or cause a second mail.
- The invoice-basis PDF (`ek-basis-pdf.ts`) shares `renderEkPdf` with the quote and lists only approved items; personal identity numbers are masked unless the craftsman ticks them in, and receipt photos are re-encoded to JPEG in the browser because phones save formats the PDF library cannot embed.

# Entreprenadkoll craft outreach

- A/B variants persist on queue and lead rows; atomic database assignment/claiming caps each variant, shared builders preserve follow-up quotes, and incomplete inbox scans pause only Entreprenadkoll, so retries cannot change the test or ignore declines.

- Small craft companies for Entreprenadkoll live in their own admin-only `craft_leads` (SCB legal entities in the smallest employee class, never sole proprietors) and are sent as queue group `entreprenadkoll`: own mailbox secrets with no fallback to another brand's account, own weekday-only daily quota and a workday-based follow-up, enforced in the database claim/follow-up functions as well as in planning, so the list can never borrow another brand's sender or consume the other lists' quotas.
- A craft lead becomes `registrerad` and its planned mails are cancelled by database triggers (on `ek_accounts` and on `craft_leads`) when an Entreprenadkoll account has the same email or organisation number, so every send path stops without per-path code; declines and bounces use the shared inbox scan.

# Account contact details

- Account contact details live on `profiles` (`contact_email`, `contact_phone`, `full_name`) via browser-safe `account-contact.ts`; Entreprenadkoll firm details only fill empty fields in either direction, and Apple relay addresses are filtered there so no page shows them. Pizza keeps its previous contact line.

# Superadmin structure

- Menu sections, sub-pages and lead lists live in browser-safe `admin-nav.ts` (tested against `LEAD_SOURCES`) and the admin layout renders from it, so a new admin page or lead list is added there and never as a hard-coded link; pages outside it stay reachable by address only.
- Every registered mail template must be listed in browser-safe `email-catalog.ts` with its site and send occasion (a test fails otherwise; Pizzaregistret templates are listed as excluded), so Mailmallar always shows everything that is sent.
- Popup placement (`platform`: web, app or both) is decided server-side from the device the client reports; retired popups are forced off in `normalizeNoticeSettings`, and device-local notices (store tip, contact reminder) read the same settings, so no popup lives outside Popuper & notiser. Every reader resolves a popup through `noticeForSite` (per-site values in `per_site` override the shared ones) and the admin page edits one site at a time through `setNoticeSiteEnabled`/`patchNoticeSite`, so changing one site never changes another.


# Annual closing

- Annual closing figures come only from the browser-safe `k2-report.ts` (K2 line mapping, VAT settlement and closing postings, tested); both PDFs share `formal-pdf.ts`, and moms/bokslut vouchers are prefilled into the ordinary voucher form, so nothing is posted without review and the VAT report excludes `voucher_type = 'moms'` settlements.

# Location requirement

- The enforced-location verdict lives in browser-safe `location-check.ts` (tested) and is used by the check-in page, the server check-in and the worksite switch, so phone and server never disagree; the phone's reported accuracy counts in the worker's favour, capped by the radius and a fixed maximum, and enforced checks read a fresh high-accuracy fix via `getPrecisePosition` (coarse fresh fix as fallback) so indoor GPS loss does not block attendance.
