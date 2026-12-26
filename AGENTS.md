# Project conventions

- Shared company fields/status follow src/lib/AGENTS.md to preserve lookup behavior.

- Construction projects store the developer identity in `byggherre_org_nr` separately from the main contractor's `org_nr`; never infer one from the other, and quality checks cover old projects without blocking creation or attendance.

- AppShell/admin reuse useHideOnScroll; ProjectTabs uses the measured --app-header-offset to avoid covering the returning header. Open admin menus stay visible.

- Admin finance uses paginated admin-RLS voucher lines, voucher dates and BAS 3–7.
- Admin weekly activation reuses period-end expiry and checks construction brand server-side; monthly activation is unchanged.

- Project-start reminders use short-lived, one-project scheduler tickets through the existing email send route; eligibility and deduplication are rechecked atomically before enqueue to prevent activation races and arbitrary recipients.

- Inspection CSV/PDF share a browser-safe builder: registered identities, second-precision timestamps, originals and append-only audits; empty fields stay empty and aggregates anonymous.

- Check-in styling uses scoped classes and semantic tokens; preserve shared buttons and attendance behavior.
- ID scan styling is brand-scoped in the existing dialog; its corner guide retains the OCR crop geometry, and manual entry returns to existing forms so identity handling stays unchanged.

- Aggregate PDFs are client-side, anonymous and prepared before iOS downloads; retain unresolved warnings and project/period.

- Attendance anomalies share one analysis across reports, schedule approvals and payroll exports; unresolved shifts never receive invented end times. Corrections/reviews are append-only audited actions restricted to owners and accepted project admins, never a global-admin bypass. Project session guards run client-side to support authenticated deep links.

- Error-log noise classification is shared by client reporting, server ingestion and admin reads; suppress only confirmed harmless cases with contextual evidence, retaining hydration, routing and payment failures for investigation.

- Visitor analytics refreshes on authenticated identity transitions, validates account IDs server-side, and resolves identities from all site-filtered activity; recent profiles without linked activity appear separately under all sites with unknown vertical, never as fabricated visits or confirmed logins.
- Visitor analytics uses a fixed-layout summary table with expandable per-visitor details so the overview stays narrow without discarding collected information; visit timestamps use Europe/Stockholm.
- Visitor overview selection is a browser-safe helper applied only to displayed rows, so display limits never truncate aggregate analytics or collected history.
- Analytics history is paginated with stable timestamp/ID ordering; visible page time uses cumulative per-page checkpoints (maximum per page), including the last page, while historical navigation estimates remain explicitly marked.

- Coupon popup campaigns persist site assignments in the existing coupon settings JSON and enforce domain-based selection server-side (preview override only on preview hosts); checkout redemption remains independent of popup visibility.

- Restaurant public branding and share assets use Restaurangboken; retain the internal `personalloggen` site key for existing data isolation, and declare share images on leaf routes only.

- Payment activation notifications use a shared brand-aware admin template and subscription/environment idempotency key; first positive paid invoices cover all verticals after trials, while zero-cost starts are labeled separately to avoid reporting them as payments.

- Restaurant checkout validates its catalog price, applies VAT to the charged total and uses the existing trial; restaurant receipts require a paid Stripe invoice and reuse the global numbering trigger, with the uploaded logo loaded from the trusted restaurant origin to prevent free-month receipts and cross-brand invoice branding.

- RestaurantBrand and RestaurantStartupMark share the uploaded restaurant wordmark and symbol; shared marketing NavMenu uses the same dropdown layout with each brand's own portal theme, while restaurant banner trigger styling stays opt-in to preserve brand identity.

- Restaurant staff reuse the existing company/employee relationship; a brand-scoped project creation trigger supplies the operating company so adding staff never requires choosing a company.
- Restaurant scheduling preferences persist on projects and the schedule route retains worked-hour approval when scheduling is disabled.
- Restaurant publication processes each shift as an individual employee event; the shared email sender validates project-management permission and derives recipient/content from that shift to prevent arbitrary-recipient notifications.
- Preview brand overrides apply only to localhost and ID preview hosts; production brands remain hostname-controlled to preserve vertical isolation.
- Restaurant form dialogs and Byggliggaren's new-project dialog follow the visual viewport so keyboard focus never moves the page; pizza dialogs stay unchanged.

- Restaurant email and Google logins return to the public login page on the requesting origin before navigating to protected content, so session hydration cannot race a protected-page redirect.

- Pizzeria marketing drafts in the admin email selector use the user's email app, not the managed transactional sender, because promotional outreach is not transactional email.

- Use `MarketingCheck` for checklist and positive comparison markers on public pages so the landing-page orange check remains consistent sitewide.
- Keep official personalliggare source URLs in `src/lib/skatteverket-links.ts` and render contextual citations with `SkatteverketSource` so public pages use consistent, industry-relevant sources.
- Blog content blocks may declare a `sourceTopic` rendered by `SkatteverketSource` beside the paragraph, keeping official citations centralized without embedding source URLs in article copy.
- Load Google tag (gtag) only via loadGoogleTag in src/lib/gtag.ts, gated by src/lib/consent.ts (regional cookie consent) — keeps ad/analytics measurement compliant.
- The Google tag command stub must enqueue the function's Arguments object, never a rest-parameter array, because gtag.js ignores array-shaped commands.
- Login emits only `login_intent`; `Registrering` fires after the first owned project is saved, once per owner, so workers never count as customers. Consent gates and pending guards prevent replay and duplicates.
- Client crashes that mean the running page holds two module graphs (missing hashed chunk, or React's `resolveDispatcher` nulling out) are healed by the one-shot reload in src/lib/error-reporter.ts — add new signatures to that pattern list rather than handling them per component.
- Install error reporting before root rendering and in router defaultOnCatch; recovery must not depend on an error screen's hooks.
- Auto-blog reads/writes and hooks stay site-scoped. Construction editorial policy gates keywords, generation, manual publishing and public reads; a database guard protects old deployments and AI review detects unlisted competitors.
- Restaurant editorial guides are static brand-scoped content merged into the existing blog and sitemap; dedicated restaurant topic routes reject other production brands to preserve vertical isolation.

- Landing metadata/FAQ/headers stay separate; landing-components.ts preloads the host-selected approved design for full SSR. Pizza is unchanged; construction/restaurant homepages hide Google Play badges and install prompts.
- Lazy UI uses React.lazy with shared preloading, not lazyRouteComponent which conditionally calls React.use.
- Pizza 404 guide links load only on the not-found view, keeping full editorial article data out of the shared startup graph.
- Acquisition pages reuse brand-aware QuickStartSignup and StickyMobileCta; browser login shares a compact layout with scoped themes and existing callbacks, preserving brand isolation and installed-app flows.
- The construction-only property page preserves outreach parameters on its permanent legacy redirect and uses only the shared mobile signup footer.

- Scheduled hooks require consumed, path-bound database tickets, not public keys; retain cron times.
- Worker phonebook/documents require an encrypted device session matching the latest saved In ID; recheck each read/download to prevent ID impersonation.
- Safety-plan consent is version-bound and append-only.
- Late-discovered router deps stay in vite `optimizeDeps.include` to avoid split-React dev crashes.
- Building-permit categories and classification share the browser-safe permit helper across both collection sources and admin filters; group housing requires explicit project form or multiple houses so expanding categories never admits individual private homes.

# Free first month scope

- Byggliggaren checkout grants a 30-day trial only to workshop projects via the browser-safe `workshop-free-month.ts` helper (shared by checkout, webhook and activation copy); all other construction projects are charged at activation, so outreach and site copy must not promise a free month to other segments.

- Restaurant auth emails use dedicated templates in `restaurant-auth.tsx`, chosen in the auth webhook when the link returns to a restaurant domain; other restaurant emails get the uploaded wordmark via `loggenBrandEmail`, so Byggliggaren and pizza emails stay untouched.

- Byggliggaren blog posts (static and auto) end with a keyword-link paragraph from browser-safe `blog-keyword-links.ts`; removed post URLs 301 to the same-topic page via `removedPostTarget`; link text naming a keyword points only at its owning page (tested), so rankings consolidate on one page per keyword.
- Restaurangboken blog posts (static and auto) end with a topic-aware keyword-link paragraph from browser-safe `restaurant-keyword-links.ts`, using each topic's `anchor` in `restaurant-topics.ts` (topic sections link to each other the same way), so every keyword has one owning page.

- Account contact details live on `profiles` (`contact_email`, `contact_phone`, `full_name`) via browser-safe `account-contact.ts`; Entreprenadkoll firm details only fill empty fields in either direction, and Apple relay addresses are filtered there so no page shows them. Pizza keeps its previous contact line.
