# Restaurangboken – Google Play

Paketnamn: `se.restaurangboken.app`. Appnamn: Restaurangboken. Version: 1.0.0.

## Färdig version
Första Android-körningen är grön: https://github.com/nicholasdunnington-cmd/Byggliggaren/actions/runs/48422767848. Signerad AAB och APK är skapade, version 1.0.0, versionskod 1. Paketnamn och appens verkliga inställningar har kontrollerats i AAB. Signaturerna kontrollerades i GitHub med jarsigner och apksigner. Ingen publicering eller fysisk Androidtestning har genomförts.

## Bygg och signering
GitHub Actions → **Android Restaurangboken – bygg för Google Play** → Run workflow.
Flödet startas endast manuellt, återanvänder det gemensamma appskalet och krypterade Android-uppladdningsnyckeln. Restaurangbokens inställningar, ikon och reservsidor läggs på i den tillfälliga byggmiljön. Ingen Byggliggaren- eller iOS-körning startas.
Artefakten innehåller signerad AAB (Google Play) och APK (telefonprov), aldrig nyckeln.

## Inskick
1. Öppna play.google.com/console med Valverick AB-kontot och skapa appen Restaurangboken, svenska, app, gratis.
2. Kategori Företag. Kontakt/support: https://restaurangboken.se/kontakt. Integritet: https://restaurangboken.se/gdpr.
3. Fyll butikstext, skärmbilder, appåtkomst/granskningskonto och innehållsdeklarationerna. Säkerställ att kontot har åtkomst till en exempelverksamhet utan betalvägg.
4. Produktion → Skapa ny version → ladda upp AAB → spara och granska. Eventuella krav på testning och kontoverifiering styrs av Google för kontot.
5. Skicka för granskning när Console visar att allt är klart. En signerad fil är inte en publicerad app.

## Butikstext
Kort: Personalliggare, personalschema och egenkontroll för restauranger.

Restaurangboken samlar personalliggare, personalschema och egenkontroll i mobilen. Personal checkar in och ut med verksamhetens QR-kod. Ansvariga får överblick över närvaro, planerar pass och följer upp arbetade timmar. Temperaturkontroller, rutiner och avvikelser samlas i egenkontrollen. Rapporter och löneunderlag kan delas från appen. Ett befintligt konto används för administration. Abonnemang hanteras via restaurangboken.se.

## Utestående verifiering
- Paketet ska provas på fysisk Androidtelefon: start, Google/Apple/mejl/lösenord, kamera, QR, registrering, närvaro, schema, egenkontroll, filernas delning och kontoradering. Datorsimulering ersätter inte telefonprov.
- Datasäkerhet ska stämmas av mot faktisk insamling i paketet: kontakt-/identitetsuppgifter, närvaro, uppladdade bilder och eventuell platskontroll. Ingen deklaration är inskickad härifrån.
- Konto med ägd verksamhet kan inte raderas; personalliggarens bevaranderegler gäller. Kontrollera den offentliga raderingsinformationen för restaurangdomänen innan dess URL lämnas till Google.
- Verifierade Android-applänkar kräver Googles riktiga appsigneringscertifikat efter uppladdning. Restaurangdomänen gör ännu inget Android-anspråk; vanlig QR-webbincheckning fungerar fortsatt. Uppladdningsnyckeln är inte appsigneringscertifikatet.
- Ingen åtkomst till Google Play Console är ansluten här. Inskick och godkännande är inte verifierade.
