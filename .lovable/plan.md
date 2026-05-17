## Plan

### 1. Landing page (`/`) – ingen scroll
Ersätta nuvarande index med en tydlig hero som ryms i en viewport:
- Rubrik: "Sveriges smidigaste personalliggare för mindre byggprojekt"
- Underrubrik med värdeerbjudande + lagkrav (Skatteverket kräver elektronisk personalliggare på byggarbetsplatser där arbetet kostar > 4 prisbasbelopp)
- Pris tydligt: **199 kr/månad per projekt**
- Primär CTA: "Starta projekt" → till app/dashboard
- Sekundära länkar (footer-rad): "Krav på personalliggare" · "Om oss" · "Logga in"

### 2. Nya sidor
- `/krav` – kort sida som sammanfattar Skatteverkets krav (legal info-länk till skatteverket.se)
- `/om-oss` – kort om-oss-sida

### 3. Slå ihop anställd & underentreprenör
Idag har `companies.type` värdena `huvud`/`under`. Båda visas som "företag" och deras `employees` som "personer". Förenkling:
- Ta bort distinktionen `under`/`anställd` i UI – allt blir bara **"Personer"** kopplade till ett **företag** (huvudentreprenör eller underentreprenör – det är fortfarande ett företagsfält, men personer själva har ingen typ).
- Slå ihop "Företag"-fliken och "Anställda"-fliken till en flik **"Personer & företag"** med två sektioner på samma sida.
- Behåller `companies.type` i databasen (ingen migration) men gömmer från UI där det inte tillför värde.

### 4. Aktivering med Stripe (199 kr/mån per projekt)
- Lägg till kolumn `projects.active` (boolean, default false) och `projects.stripe_subscription_id`
- Ett nyskapat projekt är **inaktivt** → QR-check-in blockerad, banner "Aktivera för 199 kr/mån" syns överst
- "Aktivera projekt"-knapp → Stripe Checkout (subscription, 199 kr/mån)
- Webhook (`/api/public/stripe-webhook`) sätter `active=true` när prenumeration är aktiv
- Inaktiva projekt visar `/checkin/$token` ett meddelande "Projektet är inte aktivt" istället för incheckning

### 5. Steg-ordning
1. Stripe behöver aktiveras (jag kör `recommend_payment_provider` + sedan `enable_stripe_payments`). **Detta kräver Pro-plan och Lovable Cloud (redan på).**
2. DB-migration för `active` + `stripe_subscription_id`
3. Skapa produkt i Stripe (199 kr/mån)
4. Bygg landing page, /krav, /om-oss
5. Slå ihop personer/företag UI
6. Bygg checkout + webhook

### Frågor till dig
- **OK att jag använder Lovable's inbyggda Stripe-integration?** (Inget Stripe-konto behövs initialt – test-miljö skapas direkt, du verifierar ditt konto senare för att ta emot riktiga betalningar.)
- **Ska aktivering vara obligatorisk innan QR fungerar**, eller vill du ha en gratis testperiod (t.ex. 7 dagar)?
