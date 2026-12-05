# Byggliggaren – underlag för App Store

Förberett 5 december 2026. Detta är publiceringsunderlag, inte en färdig iPhone-app eller en inskickad ansökan.

## Det som är klart
- Svenskt förslag till namn, beskrivning och sökord i `butikstext.json`.
- Appikon, 1024 × 1024 px PNG utan genomskinlighet, från Byggliggarens befintliga logga.
- Plan för granskningskonto, skärmbilder och praktiska kontroller.
- Befintlig webbapp, QR-incheckning, kunduppgifter, abonnemang och övriga varumärken är oförändrade.

## Nästa steg för Nicholas
1. Registrera Valverick AB som **organisation** på https://developer.apple.com/programs/enroll/. Företagets D-U-N-S-nummer och behörighet att företräda bolaget behövs. Apple anger 99 USD per medlemsår, med lokalt pris vid registreringen.
2. Välj e-postadress för ett separat granskningskonto. Kontot ska inte få superadminbehörighet eller åtkomst till riktiga kunder. Lösenord lämnas endast i App Store Connects privata granskningsuppgifter, aldrig i detta paket.
3. Låt en iOS-utvecklare paketera och testa appen i Mac/Xcode utifrån `teknisk-overlamning.md`. Lovable förbereder webbappen och materialet, men bygger eller signerar inte en native iOS-app här.
4. Kör appen på riktig iPhone via TestFlight. Ta därefter riktiga skärmbilder enligt `granskning-och-test.md`.
5. I App Store Connect: **My Apps → + → New App**. Registrera app-ID, ange butikstext, supportlänk och integritetspolicy. Åldersklassificering beslutas genom Apples frågeformulär, inte genom en förvald 4+-uppgift.
6. Fyll i App Privacy utifrån den faktiska iPhone-versionens databehandling och de bibliotek den använder. Ange EU-handlaruppgifter och kontaktuppgifter där Apple kräver dem.
7. Ladda upp den signerade appen, lägg till granskningskonto och instruktioner och skicka till granskning.

## Viktiga korrigeringar av tidigare besked
- En appbutiksversion innebär inte automatiskt permanent inloggning, Face ID, push eller vibration. Dessa delar måste implementeras och testas. Utloggning kan fortfarande krävas av säkerhetsskäl.
- En enkel inramning av webbplatsen kan nekas enligt Apples regel 4.2. Tydlig appnytta och stabila mobilfunktioner behövs.
- Vi kan återanvända huvuddelen av funktionerna och samma data, men iPhone-specifika integrationer behöver underhåll och ibland en ny butiksversion.
- Befintlig Stripe-betalning kan inte förutsättas vara tillåten i iOS-appen. Företagsundantag, målgrupp och betalningsupplägg måste bedömas mot Apples regler innan inskick.
- Google-inloggning kan utlösa krav enligt regel 4.8, exempelvis Sign in with Apple, om inget relevant undantag gäller.
- Ingen bestämd publiceringstid eller garanti om godkännande kan lämnas.

## Kvar att göra
- Permanent, begränsat granskningskonto och påhittat demonstrationsprojekt.
- Separat iOS-paketering, inloggningsåtergång, säker sessionslagring och telefonintegrationer.
- Beslut och implementation för iOS-betalning och inloggningsalternativ.
- Självservice för kontoradering om konton kan skapas i appen. Sökningen i befintlig kod hittade endast administratörens radering, inte en verifierad självraderingsfunktion.
- Riktiga skärmbilder, integritetsdeklaration, TestFlight och Apple-granskning.

## Officiella källor
- Registrering och avgift: https://developer.apple.com/programs/enroll/
- Regler, särskilt 2.1, 3.1, 4.2, 4.8 och 5.1.1(v): https://developer.apple.com/app-store/review/guidelines/
- Skärmbildsformat: https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications/
- Integritetsuppgifter: https://developer.apple.com/app-store/app-privacy-details/

Reglerna kontrollerades 5 december 2026 och ska kontrolleras igen före inskick.