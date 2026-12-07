# Byggliggarens app-skal (iPhone och Android)

Appen är ett tunt skal som visar samma Byggliggaren som på webben (`https://byggliggaren.com/login`).
Allt som ändras på webbplatsen syns därför direkt i appen – inget byggs dubbelt. Skalet behöver bara
byggas om när något i själva telefon-delen ändras (ikon, behörigheter, nya telefonfunktioner).

Webbplatsen känner igen appen på tillägget `ByggliggarenApp/1` i webbläsarens signatur och visar då
app-inloggningen, döljer "Installera appen" och Google-knappen (Google tillåter inte sin inloggning i en inbäddad vy).

## Telefonfunktioner i skalet

- `capacitor-secure-storage-plugin`: arbetarens egna uppgifter sparas krypterat i telefonens nyckelförvar och fyller i registreringen på nästa arbetsplats.
- `@capacitor/local-notifications`: påminnelsen om utcheckning visas av telefonen själv, med knappen "Checka ut". Ingen notistjänst hos Apple behöver ställas in.

Webbplatsen använder funktionerna bara när de finns i den installerade appversionen; äldre versioner fungerar som förut.

## Bygga iPhone-appen utan egen Mac (GitHub)

1. Apple Developer-kontot för Valverick AB måste vara godkänt.
2. I App Store Connect: skapa appen med Bundle ID `com.byggliggaren.app` och namnet "Byggliggaren – Personalliggare".
3. I App Store Connect → Users and Access → Integrations → App Store Connect API: använd en teamnyckel med rollen Admin och ladda ner `.p8`-filen. Apples molnhanterade distributionssignering kräver denna behörighet; App Manager räcker inte för den här byggmetoden.
4. I GitHub-projektet → Settings → Secrets and variables → Actions, lägg in fyra hemligheter:
   - `APPLE_TEAM_ID` – Team ID från developer.apple.com → Membership
   - `APPSTORE_KEY_ID` – nyckelns Key ID
   - `APPSTORE_ISSUER_ID` – Issuer ID på samma sida
   - `APPSTORE_PRIVATE_KEY` – hela innehållet i `.p8`-filen
5. GitHub → Actions → "iOS – bygg och skicka till TestFlight" → Run workflow. Behövs bara för hand i undantagsfall: bygget startar av sig självt när något under `mobile/` ändras, och byggnumret sätts automatiskt.
6. Efter några minuter finns bygget i App Store Connect → TestFlight.

Bygget arkiveras utan utvecklarsignering och signeras för App Store/TestFlight först vid export via Apple. Därför behöver ingen testtelefon registreras. Signering hoppas aldrig över för den uppladdade appen.

## Bygga lokalt på en Mac

```
cd mobile
npm install          # kräver Node 24 eller senare
npx cap add ios
npm run assets -- --ios
npx cap open ios
```

Lägg sedan till texterna för kamera, bilder och plats i Info.plist (samma som i `.github/workflows/ios-testflight.yml`).

## Att prova på en riktig telefon före granskning

- Fortsätt med Apple: hela vägen tillbaka till projektlistan.
- Inloggningslänk via mejl öppnas i Safari, inte i appen – använd lösenord eller Apple tills appen kan öppna länkar själv.
- Registrera dig på en arbetsplats med rutan "Spara mina uppgifter" ikryssad, öppna en annan arbetsplats: uppgifterna ska vara ifyllda.
- Tacka ja till påminnelsen efter incheckning; vid projektets tid ska notisen komma med knappen "Checka ut", som öppnar appen och checkar ut.
- QR-skanning med kameran, foto i dagbok och skyddsrond, nedladdning av PDF.
- Flygplansläge: sidan "Ingen uppkoppling" visas och appen kommer tillbaka när nätet är tillbaka.
- Aktivering och tillägg får inte visa pris eller betalning i appen (inte klart ännu – se roadmap.md).

## Google-inloggning och namnet under ikonen

- Namnet under ikonen är "Byggliggaren" (`appName` och `CFBundleDisplayName`). Namnet i App Store sätts i App Store Connect.
- Google-inloggningen öppnas i telefonens egen webbläsare ovanpå appen (`@capacitor/browser`) och kommer tillbaka via appens adress `com.byggliggaren.app://login` (`@capacitor/app`, registrerad i byggfilen). Äldre appversioner utan dessa delar visar ingen Google-knapp.
- Prova på riktig iPhone: Fortsätt med Google → välj konto → appen öppnas inloggad.

## Länkar som öppnar appen

- QR-skyltens adress (`byggliggaren.com/checkin/…`) och inloggningslänken i mejlet (`byggliggaren.com/mejl-inlogg`) öppnar appen när den är installerad. Utan appen öppnas samma adress i webbläsaren som förut.
- Webbplatsen intygar kopplingen på `byggliggaren.com/.well-known/apple-app-site-association`. Byggflödet lägger bara in behörigheten när intyget ligger ute och stämmer med appens team-ID; annars byggs appen som förut.
- Byggflödet slår själv på "Associated Domains" för appens ID hos Apple (`scripts/associated-domains.mjs`).
- Ordning: publicera webbplatsen först, starta sedan ett nytt appbygge.
- Prova på riktig iPhone: rikta kameran mot QR-skylten – den gula knappen ska visa "Byggliggaren"; tryck på inloggningslänken i Mail – appen ska öppnas inloggad.

