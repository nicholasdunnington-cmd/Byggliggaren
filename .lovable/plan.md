
Stort uppdrag uppdelat i fem block. Jag ber om godkännande innan jag bygger eftersom omfattningen är betydande och vissa val (t.ex. Search Console-koppling) påverkar vad som är möjligt.

## 1. Projektöversikt – användningsstatistik

Lägg till per projekt i `/admin`:
- Unika användare som loggat in (distinct `user_id` i `auth_audit`/sessioner per projekt)
- Totalt antal inloggningar
- Senaste inloggning
- Snitt inloggningar/användare
- Sorterbara kolumner

**Tekniskt problem:** Vi loggar idag inte "inloggning per projekt". `page_views` har `session_id`/`visitor_id` men inte `project_id` eller `user_id`. Två alternativ:
- **A (rekommenderas):** Tolka "inloggning i projekt" som projektmedlemmars besök på `/projects/$id/*`. Lägg till en lättviktig `project_visits`-tabell som loggas i `projects.$id.tsx` loader när en inloggad användare öppnar projektet. Snabbt och exakt framåt — historik blir tom tills data samlas in.
- **B:** Härled från `page_views` via path-matching `/projects/<uuid>` och korsa med `profiles`. Funkar retroaktivt men kräver att vi börjar skicka `user_id` i tracker (gör vi inte idag) → ger bara visitor_id, inte unika användare.

Jag föreslår **A** + visa "samlas in sedan X" tills data finns.

## 2. Rensa projektägare

Filtrera bort i `adminListProjects`:
- Projekt utan `owner_id`
- Projekt där ägarens e-post är `nicholas.dunnington@gmail.com`

(Datan raderas inte, bara dold i Super Admin.)

## 3. Bygg om Analytics-sidan

Nytt `/admin/analytics`:
- KPI: unika besökare, sessioner, sidvisningar, snittid, bounce, nya vs återkommande (per dag, intervallväxlare 7/30/90 dgr)
- Trafikkällor: parsa `referrer` → Google/Bing/DDG/Direct/Social/Referral
- Populärast: top sidor, top blogginlägg (filtrera path startsWith `/blogg/`), top landningssidor (första path per session)
- Trender: dag/vecka/månad (Recharts)
- Top 10-listor

**SEO-insikter (sökord/CTR/impressions/position):** kräver Google Search Console-data. Connector `GOOGLE_SEARCH_CONSOLE_API_KEY` finns redan som secret. Jag bygger en server-fn som hämtar via Search Analytics API (senaste 28 dagar, top queries + pages). Förutsätter att domänen är verifierad i GSC.

⚠️ **Verifiera:** Är `byggliggaren.com` verifierad property i Google Search Console under det konto API-nyckeln tillhör? Annars returnerar API:t tomt.

## 4. SEO – sökordsuppdatering

- Utöka `head()` (title/description/og) på relevanta routes med primära sökord: `personalliggare-bygg`, `digital-personalliggare`, `personalliggare`, `krav`, `index`
- Sekundära sökord (ID06, entreprenad, mark & anläggning, infrastruktur, närvaroregistrering) flätas in i H2/H3 + FAQ på samma sidor
- Lägg till FAQPage JSON-LD på `personalliggare-bygg` och `digital-personalliggare`
- Verifiera canonical + og:url på alla leaf-routes
- Sitemap.xml: redan dynamisk, OK
- robots.txt: redan OK
- Skapa en ny artikel-stub eller landningssida för "ID06 personalliggare"? **Bekräfta** om du vill ha en ny sida eller bara optimera befintliga.

## 5. Nollställ betalningsstatistik

`/admin/betalningar` dashboard:
- Sätt alla aggregat (totalt intag, MRR, etc.) till 0 — visa "Statistik nollställd YYYY-MM-DD. Räknar om från nästa betalning."
- Spara nollställnings-datum i en ny tabell `admin_settings` (key/value) så framtida statistik räknas från det datumet
- Receipts/subscriptions-data i DB rörs INTE
- Rogers projekt (`Jula Etapp 6`) påverkas inte (ingen ändring i `projects`-tabellen)

## Frågor innan jag börjar

1. **Inloggningsstatistik per projekt:** OK med alternativ A (samla in framåt, ingen historik)?
2. **Search Console:** Är `byggliggaren.com` verifierad i Google Search Console under det konto API-nyckeln tillhör? Om nej — vill du att jag bara bygger UI:t med tom data tills det är gjort?
3. **Ny landningssida för ID06** eller bara optimera befintliga sidor?
4. **Nollställ-datum för betalningar:** ska jag använda dagens datum (2026-06-19), eller ett specifikt datum?

Jag estimerar ~8-10 filer att skapa/ändra. Säg till om något ska prioriteras eller skjutas upp.
