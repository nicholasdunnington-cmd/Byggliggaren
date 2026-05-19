## Mål

Stänga 7 luckor i betalflödet utan att ändra pris eller momsstrategi (199 kr exkl moms, ingen automatisk moms).

## Vad som ska byggas

### 1. Koppla Stripe-Customer till user (kritisk fix)
Vid checkout: slå upp eller skapa en Stripe-Customer som bär `metadata.userId` + e-post. Återanvänd samma kund för alla användarens projekt. Detta gör att kundportalen och kvitto-mail från Stripe fungerar.

### 2. Kundportal — "Hantera prenumeration"
Ny knapp på projektsidan när projektet är **aktivt**: öppnar Stripe Billing Portal i ny flik. Användaren kan:
- Säga upp prenumerationen (träder i kraft vid periodens slut)
- Byta betalkort
- Se och ladda ner alla fakturor
- Uppdatera fakturaadress

### 3. Visa uppsägningsstatus
Lägg till kolumn `cancel_at_period_end` (boolean) + `current_period_end` (timestamptz) på `projects`. Webhook fyller dem. På projektsidan:
- Om uppsagd men fortfarande inom period: visa gul banner "Uppsagd – aktiv till {datum}" + knapp **"Återaktivera"** (anropar serverfunktion som sätter `cancel_at_period_end=false` i Stripe).

### 4. Fixa aktiverings-race
Efter `?checkout=success` på projektsidan: polla `projects.active` var 1,5 s i upp till 30 s istället för att invalidera en gång efter 1,5 s. Visar "Bearbetar betalning…" tills webhooken hunnit fram.

### 5. Säkerställ kvittomail
Stripe skickar automatiskt kvitto till Customer.email — det fungerar gratis när #1 är på plats.

## Teknisk implementation (för referens)

**Schemaändring** (`projects`-tabellen):
- Lägg till `cancel_at_period_end boolean default false`
- Lägg till `current_period_end timestamptz`

**`src/utils/payments.functions.ts`**:
- Lägg till `resolveOrCreateCustomer(stripe, { email, userId })` enligt Stripe-bibliotekets standardmönster.
- `createProjectCheckoutSession` tar emot `userId` + `customerEmail`, anropar `resolveOrCreateCustomer`, skickar `customer: customerId`.
- Ny `createBillingPortalSession({ projectId, returnUrl, environment })` skyddad av `requireSupabaseAuth`. Slår upp `stripe_customer_id` från projektet (RLS verifierar ägarskap), skapar portal-session, returnerar URL.
- Ny `reactivateProjectSubscription({ projectId, environment })` skyddad av `requireSupabaseAuth`. Kallar `stripe.subscriptions.update(id, { cancel_at_period_end: false })`.

**`src/components/StripeEmbeddedCheckout.tsx`**:
- Skicka med `userId` + `email` från `supabase.auth.getUser()` till serverfunktionen.

**`src/routes/api/public/payments/webhook.ts`**:
- I `applySubscription`: spara även `cancel_at_period_end` och `current_period_end` på projektet.

**`src/routes/projects.$id.tsx`**:
- Lägg till knapp **"Hantera prenumeration"** bredvid statusbadge (visas när `active=true`).
- Polling-effekt vid `?checkout=success`.
- Banner med "Återaktivera"-knapp när `cancel_at_period_end=true`.

## Hur du testar i preview

Förhandsvisningen kör mot Stripes testmiljö (orange banner visas högst upp). Använd dessa testkort i checkout-dialogen — utgångsdatum: valfritt framtida datum (t.ex. `12/30`), CVC: valfri 3 siffror, postnummer: valfritt:

| Scenario | Kortnummer |
|---|---|
| ✅ Lyckad betalning | `4242 4242 4242 4242` |
| ❌ Nekat kort | `4000 0000 0000 0002` |
| 🔐 3D Secure krävs | `4000 0025 0000 3155` |

**Testflöde:**

1. **Skapa projekt** → klicka **"Aktivera projekt"** → betala med `4242…` → vänta tills bannern försvinner och statusen blir "Aktiv" (max 30 s).
2. **Klicka "Hantera prenumeration"** → ny flik med Stripe-portalen öppnas → klicka "Säg upp prenumeration".
3. **Tillbaka i appen**: efter ca 5 s ska gul banner "Uppsagd – aktiv till {datum}" dyka upp.
4. **Klicka "Återaktivera"** → bannern försvinner.
5. **Skapa ett andra projekt** och aktivera. Verifiera i Stripe-portalen att **samma kund** har två prenumerationer (inte två separata kunder).
6. **Kvitton-sidan** (`/kvitton`): efter aktivering ska en rad dyka upp inom någon minut.

**Obs**: Stripe Customer Portal kan inte visas inuti Lovables preview-iframe — öppna alltid förhandsvisningen i egen flik innan du testar portalen.
