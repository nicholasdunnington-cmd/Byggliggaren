# Plan: Bokio-integration (spegel av Fortnox)

## Mål
Bygga en Bokio-integration som speglar den befintliga Fortnox-integrationen: användaren kopplar sitt Bokio-företag via OAuth, hämtar kunder och skickar arbetade timmar från Byggliggaren till Bokio som **fakturautkast** (fakturaunderlag) eller **journalverifikat** (löne-/bokföringsunderlag). Fortnox behålls oförändrat – båda integrationsvalen ska finnas sida vid sida.

## Vad du fyller i Bokio Developer Portal nu
I fältet **Callback URLs** lägger du in (https krävs):
```
https://byggliggaren.com/api/public/bokio/callback
https://www.byggliggaren.com/api/public/bokio/callback
https://id-preview--ca279a98-57d0-4a6f-8a70-6bae21c10c38.lovable.app/api/public/bokio/callback
```
Lämna appen i **Test**-läge tills integrationen är byggd och testad. Spara sedan `client_id` och `client_secret` (behövs i steg 1).

## Bakgrund som styr designen (bekräftat via Bokios API-dokumentation)
- API-base: `https://api.bokio.se/v1`. OAuth Authorization Code grant, `/authorize` + `/token` med Basic auth `client_id:client_secret`.
- Token-svaret innehåller `tenant_id` (= Bokio-företagsid/companyId) som används i alla Company API-anrop: `/companies/{companyId}/...`.
- Refresh-token **roterar** vid varje förnyelse (ny refresh_token returneras) – måste sparas varje gång.
- Bokio har **ingen** tidrapports-/personalendpoint (till skillnad från Fortnox). Därför mappas Fortnox "Tidrapportering"-läge → Bokio **journalverifikat** (`journal-entries:write`) och "Fakturaunderlag" → Bokio **fakturautkast** (`invoices:write`).
- Scopes vi begär: `customers:read customers:write invoices:read invoices:write journal-entries:write company-information:read chart-of-accounts:read`.

## Steg för steg

### 1. Hemligheter (via add_secret)
Lägg till (användaren tillhandahåller värden från Bokio Developer Portal):
- `BOKIO_CLIENT_ID`
- `BOKIO_CLIENT_SECRET`
- `BOKIO_REDIRECT_URI` (default `https://byggliggaren.com/api/public/bokio/callback`)

### 2. Databasmigrering (spegel av Fortnox-tabeller, ny fil i `supabase/migrations/`)
- `public.bokio_connections`: `user_id` PK (ref auth.users), `access_token`, `refresh_token`, `tenant_id uuid` (Bokio-företag), `expires_at`, `scopes`, tidsstämplpar. RLS på (endast service_role).
- `public.bokio_oauth_states`: `state` PK, `user_id`, `project_id`, `created_at`. RLS på.
- `public.bokio_exports`: `id`, `project_id`, `user_id`, `mode`, `period_start`, `period_end`, `rows_count`, `result jsonb`, `created_at`. GRANT SELECT till authenticated + RLS-policy speglande Fortnox ("Owners can view their bokio exports"). Index på `(project_id, created_at desc)`.
- Varje `CREATE TABLE` följs av GRANT + `ENABLE ROW LEVEL SECURITY`.

### 3. Serverlib: `src/lib/bokio.server.ts` (server-only, speglar `fortnox.server.ts`)
- `BOKIO_SCOPES`, `bokioRedirectUri()`, `credentials()`, `buildAuthorizeUrl(state)`.
- `tokenRequest()` → Basic auth, hanterar roterande refresh_token.
- `storeTokens()` upsertar connection **inkl. tenant_id**.
- `exchangeCode()`, `getConnection()`, `disconnect()`.
- `accessToken(userId)`: förnyar om <60s kvar, sparar ny refresh_token.
- `bokioFetch<T>(userId, path, init)`: anropar `https://api.bokio.se/v1/companies/{tenantId}{path}` med `Authorization: Bearer`. Tydlig felhantering.

### 4. Exportlib: `src/lib/bokio-export.server.ts` (speglar `fortnox-export.server.ts`)
- Återanvänder `loadProjectHours` från `fortnox-hours.server.ts` (redan generisk – räknar timmar ur in/ut-checkningar per person och företag).
- `runInvoiceExport()`: för varje företag som matchat en Bokio-kund, `POST /companies/{tenantId}/invoices` med lineItems (namn, period, `DeliveredQuantity`=timmar, `unitPrice`=timpris, valuta SEK). Skapar utkast. Loggar till `bokio_exports`.
- `runJournalExport()`: `POST /companies/{tenantId}/journal-entries` med ett verifikat per företag/period (debet/kredit-rad för arbetade timmar). Loggar till `bokio_exports`.
- `logExport()` gemensam hjälp.

### 5. Serverfunktioner: `src/lib/bokio.functions.ts` (spegel av `fortnox.functions.ts`)
Alla `.middleware([requireSupabaseAuth])`:
- `getBokioStatus` – connected + connectedAt.
- `startBokioConnect` – skapar oauth-state, returnerar authorize-URL.
- `disconnectBokio`.
- `listBokioCustomers` – `GET /companies/{tenantId}/customers?pageSize=100` → `{id, name, orgNr}` för matchning.
- `getProjectHours` – återanvänd befintlig (kan importera från `fortnox.functions.ts` eller flytta `getProjectHours` till en delad modul för tydlighet).
- `exportInvoicesToBokio`, `exportJournalToBokio`.
- `listBokioExports`.

### 6. Callback-route: `src/routes/api/public/bokio/callback.ts`
Speglar `fortnox/callback.ts`: validerar `code`+`state`, slår upp/rensar oauth-state inom 15 min, anropar `exchangeCode()`, omdirigerar till `/projects/{id}/bokio?bokio=ok|denied|error|expired`.

### 7. UI: `src/routes/projects.$id.bokio.tsx` (speglar `projects.$id.fortnox.tsx`)
- Rubrik "Integrationspartners" + kort som presenterar Bokio.
- Connect/Disconnect-knapp, status, toast vid `?bokio=`-param.
- Periodval + lägesväljare: "Fakturautkast per företag" / "Löne-/bokföringsunderlag (journal)".
- Timmar räknas automatiskt; tabell med företagsmatchning mot Bokio-kunder (auto-ifyll via org.nr).
- Timpris-fält (fakturaläge). Skicka-knapp. Export-historik.
- Lägg till Bokio-logga (enligt riktlinjer, oförändrad på vit yta) när logga finns.

### 8. Projekt-flikar: `src/components/ProjectTabs.tsx`
Ersätter nuvarande enda flik "Integrationspartners" med två: **Fortnox** (`/projects/$id/fortnox`) och **Bokio** (`/projects/$id/bokio`).

### 9. Marknads-/SEO-ytor (Bokio nämns bredvid Fortnox)
- Pris-chip på startsidan (`src/routes/index.tsx`): "Integration mot Bokio & Fortnox".
- FAQ (`src/data/landing-faq.tsx`): uppdatera Fortnox-svaret till att nämna både Bokio och Fortnox.
- `src/routes/api/public/facts.json.ts`: `accountingIntegration`/`invoicingIntegration` + lägg till Bokio i `integrations`-arrayen.
- `public/llms.txt`: lägg till Bokio som redovisnings-/faktureringsintegration.
- `src/routes/fortnox.tsx`-intro: ändra "fler är på väg" → nämna Bokio som tillgängligt alternativ.

## Verifiering
- Typecheck/build via plattformen (tsgo + build).
- Kontrollera migreringen innehåller GRANT + RLS på alla tre tabeller.
- Smoke-testa callback-routen (utan secrets → tydligt felmeddelande; kräver secrets för fullt flöde).
- Preview: navigera till `/projects/{id}/bokio`, verifiera connect-knapp renderar och att Fortnox-flödet är opåverkat.
- Bekräfta ProjectTabs visar båda flikarna utan horisontell scroll på mobil.

## Öppet / kräver användaren
- `BOKIO_CLIENT_ID` och `BOKIO_CLIENT_SECRET` från Bokio Developer Portal (läggs in som secrets).
- Godkännande av Bokio-appens scopes vid första inloggning i Test-läge.
