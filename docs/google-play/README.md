# Byggliggaren till Google Play

## Status

Google har godkänt Valverick AB:s organisationskonto (Nicholas). Android-flödet skapar ett signerat Android App Bundle och en APK för telefonprov. Inget har skickats till Google Play av dessa förberedelser. Ett nytt iOS-bygge behövs inte.

## Nästa steg – på dator

1. GitHub: öppna `https://github.com/nicholasdunnington-cmd/Byggliggaren/actions`, välj **Android – bygg för Google Play**. Den första körningen startar när dessa ändringar når main. Vid behov: **Run workflow → main → Run workflow**.
2. Öppna den gröna körningen. Under **Artifacts**, hämta **Byggliggaren-Google-Play-…** och packa upp ZIP-filen. `app-release.aab` är filen till Google. `app-release.apk` är för testinstallation på Android. Signeringsuppgifterna är redan sparade krypterat i GitHub; de får aldrig läggas i koden eller butiksfilerna.
3. Google Play Console → **Alla appar → Skapa app**: namn **Byggliggaren**, standardspråk **Svenska**, **App**, **Gratis**. Tjänstens projekt kan kräva abonnemang även om nedladdningen är gratis. Acceptera deklarationerna.
4. **Testa och publicera → Testning → Intern testning → Skapa ny version**. Aktivera **Play App Signing**, låt Google skapa och hantera appsigneringsnyckeln och ladda upp `app-release.aab`. Versionsnamn **1.0.0**, versionsinformation **Första Android-versionen av Byggliggaren.** Spara, granska och publicera intern testversion. Lägg till din egen e-postadress som testare och öppna testlänken på Android.
5. Prova Google/Apple/mejllänk hela vägen, QR-kamera, ID-skanning, registrera en exempelperson, platskontroll där den krävs, formulär med tangentbord, CSV/PDF-delning och utcheckningspåminnelse. Använd exempelprojektet, inte riktiga arbetare. Webbläsarproven ersätter inte dessa telefonprov.
6. **Butiksnärvaro → Huvudsaklig butiksinformation**: använd butikstexten och bilderna i Google Play-materialet. **Butiksinställningar**: App, kategori **Business / Näringsliv**, support **info@byggliggaren.com**, webbplats **https://byggliggaren.com**. `/kontakt` är restaurangspecifik i detta projekt och ska inte användas för Byggliggaren.
7. **Policy och program → Appinnehåll**: fyll integritet, appåtkomst, annonser, målgrupp, innehållsklassificering och datasäkerhet. Använd den separata guiden, inte automatiskt samma svar som Apple. Granskarna behöver ett fungerande lösenord till exempelkontot; kontrollera det själv och skriv det endast i Play Console.
8. **Appintegritet → Appsignering** (kan ligga under Testa och publicera): kopiera **SHA-256** under **Appsigneringscertifikat**, INTE uppladdningscertifikatet. Ge denna offentliga fingeravtryckssträng till Lovable så kopplas QR- och mejllänkar till Googles faktiska signering och webbplatsen publiceras. Utan detta fungerar appen, men Androids automatiska öppning av webblänkar är inte verifierad.
9. När telefonprovet och alla obligatoriska uppgifter är klara: **Produktion → Skapa ny version**, välj den internt testade versionen och **Skicka för granskning** via publiceringsöversikten. Välj Sverige som första land om det passar verksamheten. Play Console anger eventuella ytterligare krav.

Organisationskonto omfattas inte av det generella kravet för nya privata konton om 12 testare i 14 dagar. Google kan ändå kräva kompletteringar. Ingen bestämd granskningstid eller publiceringsdag kan garanteras.

## Tekniskt

- Gemensam appkonfiguration används oförändrad. Android-projektet genereras med Capacitor 9 under CI; bara `scripts/android/prepare.mjs` anpassar Android. Därför påverkar förberedelsen inte iOS-flödet.
- SDK och beroenden hämtas från den installerade Capacitor-mallen; vid denna förberedelse är target/compile API 37. SDK installeras från mallens faktiska versionsnummer. Googlekravet måste ändå verifieras från den färdiga AAB:n/Play Console.
- Java 21, Node 24, max två Gradle-arbetare. AAB och APK signeras med separat uppladdningsnyckel från fyra GitHub Secrets. Google hanterar sin distributionsnyckel via Play App Signing. Saknad signering stoppar körningen; inget debug-bygge laddas upp som release.
- Android kräver kamera och plats endast när användaren väljer funktionerna, aldrig bakgrundsplats. Bilder väljs genom systemets filväljare; ingen bred foto-/lagringsbehörighet läggs till. Backup av appdata är avstängd.
- Applänkar: endast byggliggaren.com / www.byggliggaren.com, `/checkin/*` och `/mejl-inlogg`. `src/lib/android-app-links.ts` avstår från verifiering tills ett verkligt Play-certifikat lagts in. Inga pizza-/restaurangdomäner påverkas.
- Offentlig kontoraderingssida: https://byggliggaren.com/radera-konto (kräver publicering av webbplatsändringen). Radering i appen finns sedan tidigare under Mitt konto. Inga historik- eller ägarregler har ändrats.

## Officiella källor

- https://support.google.com/googleplay/android-developer/answer/1078870 (butiksbilder)
- https://support.google.com/googleplay/android-developer/answer/10787469 (datasäkerhet)
- https://support.google.com/googleplay/android-developer/answer/13327111 (kontoradering)
- https://support.google.com/googleplay/android-developer/answer/14151465 (privata kontons testkrav)
- https://support.google.com/googleplay/android-developer/answer/11926878 (API-krav)
- https://developer.android.com/training/app-links/verify-android-applinks (applänkar)