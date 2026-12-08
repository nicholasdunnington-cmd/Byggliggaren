# Google Play – appinnehåll och datasäkerhet

Underlag från koden, inte ett slutligt intyg. Kontrollera den signerade appens verkliga beteende och Play Consoles aktuella frågor före inskick. Formuläret avser Android-appen och dess tjänsteleverantörer, inte besök på marknadswebbplatsen.

## Grunduppgifter

- Integritetspolicy: **https://byggliggaren.com/gdpr**.
- Kontoradering: **https://byggliggaren.com/radera-konto**, efter att den nya sidan publicerats.
- Appåtkomst: **Vissa delar kräver inloggning**. Ge granskarna exempelkontot och ett faktiskt verifierat lösenord; logga in med **Logga in med lösenord**. Kontot ska bara ha exempelprojektet. QR-incheckning kan användas utan ett administratörskonto.
- Annonser: **Nej**, inga annonser i appens gränssnitt.
- Målgrupp: **18 år och äldre** för detta arbetsplatsverktyg. Innehållsklassificering: svara utifrån faktiskt innehåll, inte genom att välja nej på allt. Användare kan lägga in text och bilder som är synliga för projektets behöriga personer, inte en offentlig social plattform.
- Samlar appen in data? **Ja**. HTTPS används för appens tjänsteanrop. Ingen allmän oberoende säkerhetscertifiering ska påstås.

## Datatyper att redovisa

| Google-typ | Faktiskt underlag / syfte | Frivillighet |
| --- | --- | --- |
| Personuppgifter: namn | Konton och arbetare, personalliggare och projektfunktioner | Krävs i de funktioner som används |
| Personuppgifter: e-post | Administratörskonto och inbjudningar | Krävs för konto, inte alla arbetare |
| Personuppgifter: telefonnummer | Valfria person- och kontaktfält | Valfri |
| Personuppgifter: användar-ID | Kontots ID och projekt-/personidentifierare | Krävs för respektive funktion |
| Personuppgifter: andra uppgifter | Personnummer/samordningsnummer eller annan identitet, roll och företag i personalliggaren | Identitet krävs där personalliggaren kräver den; kompletterande fält kan vara valfria |
| Plats: exakt och ungefärlig | Platskontroll och eventuellt sparade koordinater vid in-/utcheckning | Villkorad av projektinställning och telefonbehörighet; vissa projekt kräver platskontroll |
| Foton | Dagbok, skyddsrond och valda projektbilder | Valfri |
| Filer och dokument | Projektets uppladdade dokument | Valfri |
| Appaktivitet: annat användargenererat innehåll | Dagsrapporter, skyddsronder och projektanteckningar | Valfri |
| Appaktivitet: andra åtgärder | Registrerad in-/utcheckning och godkännanden | Krävs när respektive åtgärd utförs |
| Appinformation och prestanda: kraschloggar / diagnostik | Felrapportering har felmeddelanden, sida och tekniska felsökningsuppgifter; kontrollera faktisk Android-insamling | Automatisk om fel inträffar |

Syften: normalt **Appfunktioner** och **Kontohantering** där konton ingår; felrapporter **Analys / felsökning** samt säkerhet där relevant. Inte annonser eller personaliserad reklam. Ange aldrig att all arbetardata är kopplad till ett inloggat administratörskonto – arbetare har eget person-/projektflöde.

Telefonens kamera för QR-/ID-skanning innebär inte automatiskt att hela kamerabilden skickas eller sparas. ID-läsning och telefonens krypterade profil ska bedömas separat: bara data som faktiskt lämnar telefonen räknas som insamlad. Appen lägger inte till mikrofon, bakgrundsplats eller bred lagringsåtkomst.

Inköpshistorik/finansiella uppgifter: appen visar kvitton och projektabonnemang men hanterar inte betalkort i appen. Bedöm om kvittodata som visas i Android ska tas upp som köphistorik; deklarera inte kreditkortsnummer utan faktisk insamling.

## Delning, statistik och radering

- Data till driftleverantörer för vår räkning kan omfattas av Googles undantag för tjänsteleverantörer. Projektets behöriga användare får data genom användarstyrd funktionalitet. Kontrollera mottagare och undantag per datatyp; välj inte slentrianmässigt ”ingen delning” eller ”allt delas”.
- Appkontrollerad besöksmätning och Google Analytics/Ads är avstängda i native app enligt `canTrack`. Verifiera nätverk i den signerade Android-appen innan reklam-/enhetsidentifierare eller spårningsfrågor besvaras slutligt. Felrapportering är inte samma sak som besöksmätning.
- Utcheckningspåminnelser i appen är lokala telefonnotiser, inte i sig fjärrpush med insamlad push-token. Webbläsarens notisflöde är separat.
- Kontoradering tar bort kontoidentitet och behörigheter; lagstadgad personalliggare och bokföring kan bevaras. Konton med ägda projekt kan inte själv raderas direkt; offentlig begäran via e-post finns. Googles acceptans av denna begränsning måste bedömas i granskningen; lova inte att all data raderas.

Källa: https://support.google.com/googleplay/android-developer/answer/10787469