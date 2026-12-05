# Granskning, skärmbilder och telefonkontroll

## Granskningskonto – inte skapat ännu
E-postadress väljs av Nicholas. Skapa ett separat konto med ett starkt unikt lösenord och enbart ett påhittat demonstrationsprojekt, utan superadminroll. Det måste gå att testa utan betalning eller åtkomst till en privat inkorg. Åtkomsten ska gälla under hela granskningen; den vanliga korta testperioden räcker inte säkert. Inget lösenord, token eller riktiga personuppgifter får finnas i detta paket eller på offentliga sidor.

Förbered exempelprojektet **Exempelbygget – Appgranskning** med syntetiska företag, personer, en dagboksanteckning och en skyddsrond. Använd inga verkliga personnummer. All användning ska följa vanliga behörighetskontroller; inga hårdkodade granskningsgenvägar eller undantag i inloggningen.

## Instruktion för App Review – utkast att komplettera
1. Logga in med uppgifterna i App Store Connects privata granskningsfält.
2. Öppna demonstrationsprojektet.
3. Kontrollera närvaro och historik.
4. Öppna Arbetsmiljö & Entreprenaddagbok → Entreprenaddagbok och visa exempelrapporten.
5. Öppna Skyddsrond, granska exempelprotokollet och ladda ner dess PDF.
6. Kamera och notiser är användarstyrda behörigheter. Ange den färdiga iOS-versionens verkliga reservvägar och hur QR-testet görs innan instruktionen skickas in.

Texten är inte en bekräftelse på att kontot, projektet eller native funktioner finns ännu.

## Skärmbilder – plan, inte färdiga bilder
Ta 4–5 bilder från den faktiska iOS-versionen, med endast syntetiska uppgifter:
1. Projektöversikt och närvaro.
2. QR-incheckning.
3. Entreprenaddagbok med exempeltext och foto.
4. Skyddsrond med kontrollpunkter och dokumenterade avvikelser.
5. Godkänt skyddsrondsprotokoll eller rapport.

Visa inga riktiga kundnamn, mejladresser, telefonnummer eller personidentifierare. Visa endast funktioner som finns i den inskickade appen. Märk tilläggsbilder som **Valfritt tillägg**. Använd inte webbskärmbilder som påstått färdiga native skärmbilder.

Apples aktuella tabell accepterar bland annat 1290 × 2796 eller 1320 × 2868 px i stående format för stora iPhone-modeller med Dynamic Island. Välj format efter den riktiga simulatorn/telefonen och kontrollera tabellen igen före uppladdning. Om appen stödjer iPad behövs även relevanta iPad-bilder och tester.

## Obligatoriska kontroller i TestFlight
- [ ] Första start: fungerar utan vit/tom skärm och utan onödiga behörighetsfrågor.
- [ ] E-postinloggning: länken återgår till appen och bekräftad session öppnar rätt sida.
- [ ] Google och eventuellt Apple: både avbruten och lyckad inloggning fungerar.
- [ ] Kallstart, bakgrund/återgång och tokenförnyelse: giltig session återhämtas.
- [ ] Utloggning och återkallad projektåtkomst: tidigare data går inte att öppna.
- [ ] QR-incheckning: nekad kamera, avbruten avläsning och riktig sparning fungerar.
- [ ] Dagbok: text/foto sparas, återläses efter omstart och PDF kan delas.
- [ ] Skyddsrond: avvikelse, godkännande, protokoll och dagbokskoppling fungerar.
- [ ] Nätbortfall: ingen falsk sparbekräftelse, tydligt återförsök och inga dubbla stämplingar.
- [ ] Push: av/på, samtycke, projekttid och endast kvar incheckade respekteras.
- [ ] Haptik: endast efter bekräftad stämpling, även när nätverket är långsamt.
- [ ] iOS-betalningsvägar följer det beslutade Apple-upplägget.
- [ ] Kontoradering kan initieras i appen om konton kan skapas där.
- [ ] Ingen sidledsrullning, dolda formulär bakom tangentbord eller osäker navigation.
- [ ] Webbappen och QR-incheckning i Safari fungerar oförändrat efter samma ändringar.

Ingen av dessa native kontroller är genomförd i denna förberedelse.