# Teknisk överlämning till iOS-utvecklare

## Utgångspunkt
Webbappen är TanStack Start med SSR och serverfunktioner. Den ska fortsätta vara den gemensamma källan till gränssnitt och verksamhetsregler; befintliga serverfunktioner, projektbehörigheter och datalagring återanvänds. Ingen separat kopia av dagbok, skyddsrond eller personalliggare ska byggas.

Ett vanligt statiskt Capacitor-paket kan inte köra TanStack Starts serverdel på telefonen. Gör därför en teknisk förstudie för antingen säkert fjärrladdat webbgränssnitt eller en särskild klientdistribution som delar samma källmoduler. Välj inte en generell `server.url`-lösning som färdig produkt utan att kontrollera Apples regel 4.2, nätbortfall, navigation och säkerhet. Ingen Capacitor-konfiguration eller iOS-binary har skapats i detta underlag.

## Appspecifika integrationer
- Säker sessionslagring i iOS Keychain och kontrollerad återhämtning vid tokenförnyelse. Förvara inga hemligheter i kod eller paket; kopiera inte webbens localStorage okritiskt till ett nytt native lager.
- E-postlänkar och OAuth via systemets godkända webbinloggning, med Universal Links och verifierade återgångsadresser. Vänta på bekräftad session före skyddad navigation. Länkar får aldrig användas för att kringgå projektbehörighet.
- Bedöm Sign in with Apple enligt 4.8 innan Google-knappen följer med. Ett eventuellt företagsundantag måste faktiskt passa appens konto- och distributionsmodell.
- Om Face ID erbjuds: lokal upplåsning av en redan giltig session, inte ersättning för identitetskontroll. Ha reservväg och respektera utloggning/återkallad åtkomst.
- Native push kräver APNs och separat tokenhantering; dagens webb-push är inte automatiskt native push. Återanvänd projektets av/på, tid, mottagarurval och spärr mot redan utcheckade.
- Haptik först efter bekräftad stämpling, inte före serverns svar. Vibration och push är inte färdigimplementerade av detta paket.
- Testa QR-kamera, fotoväljare, PDF-hämtning/delning, tangentbord, säkerhetsytor och djupa länkar på riktig telefon. Tillåt manuell inmatning när kamera nekas där befintligt flöde stöder det.
- Offline: visa sann sparstatus och återanvänd befintliga regler. Ändra inte närvarooriginal, tidsstämplar eller rättelseloggar. Kontrollera idempotens innan utökad återspelningsfunktion införs.

## Navigation och betalning
Appstart ska leda till inloggning eller projektlistan, inte en marknadsföringssida. Lås intern navigation till Byggliggarens betrodda ursprung; öppna externa länkar i systemets webbläsare. Behåll webbens QR-flöde och andra varumärken oförändrade.

Stripe-kassan och köplänkarna får inte bara följa med oförändrade. Bedöm 3.1.1 och ett eventuellt företagsundantag enligt 3.1.3(c), inklusive försäljning till enskilda användare. En kostnadsfri följeslagarapp utan köp är ett möjligt upplägg att bedöma, inte ett bekräftat undantag för denna tjänst. Regionala regler och eventuella externa köpbehörigheter måste kontrolleras. Ändra inte webbens betalning när iOS-anpassningen görs.

## Stabilitet och uppdateringar
Återanvänd samma funktionskod, tester och tjänster. iOS-anpassningar ska ligga bakom ett litet, avgränsat plattformslager som inte ändrar webbens beteende. Lägg en versionskontroll mellan webb och skal så en webbuppdatering inte kräver en native funktion som äldre installerade appar saknar. Testa tokenförnyelse, appåterstart, bakgrund/återgång och avbrutet nätverk. Visa återförsök och tydlig sparstatus i stället för tom skärm.

Webbfunktioner kan delas; native bibliotek, behörigheter och signering kräver ibland en ny App Store-version. Lova inte att varje framtida ändring automatiskt når alla installerade appar utan test eller butikssläpp.

## Säkerhet och integritet
Ingen superadminåtkomst i granskningskontot. Använd bara syntetiska uppgifter i demoprojektet. Självservice för kontoradering ska bedömas enligt 5.1.1(v); lagstadgad lagring av personalliggare måste skiljas från stängning av inloggningskonto. Deklarera native bibliotekens data, webbstatistik, samtycke, push och kopplingen mellan mejllänk och besök korrekt i App Privacy. Kontrollera privacy manifests för valda SDK:er.