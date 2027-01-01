# Roadmap

## Hjälp vid nekad platsåtkomst
- [x] Kortare texter på alla 22 språk, orange/grönt per sajt och tydliga steg; inställningar hopfällda vid svag signal.
- [x] Delad hjälpruta i QR-incheckning och Mina pass med telefonanpassade steg och Försök igen.
- [x] Nekad åtkomst skiljs från utebliven position; platskraven bevarade, 22 språk.
- [x] 13 regeltester och kodkontroll godkända; isolerat webbläsarprov av hjälpruta, språk, stängning, retry och appguide vid 1280/393/320 px.
- [ ] Verkliga telefoninställningar och full incheckning på fysisk telefon samt publicering väntar på Nicholas.

## Restaurangbokens granskningstexter
- [x] Handbok: ett abonnemang per ställe, rätt OB-fönster och nattillägg, filbaserat löneunderlag.
- [x] Öppen leverantörslista och separat driftinformation med noindex; Byggliggarens innehåll bevarat.
- [x] PDF: 10 sidor visuellt granskade, inga nya överlappningar. Webb provad på dator/mobil för båda sajterna; 32 OB-/abonnemangstester och kodkontroll godkända.
- [ ] Publicering och App Store-text väntar på Nicholas; färdigt textförslag finns i docs/restaurant-app-store/butikstext.md.

## Årsbokslut efter arkiverat år
- [x] Förvalt år hoppar över arkiverade år; manuellt årval finns kvar.
- [x] 25 regeltester godkända och senaste kodkontroll OK; Cloud bekräftar att 2026 är arkiverat.
- [ ] Inloggad kontroll av årval: tillfällig testsession kunde inte återställas i webbläsaren. Publicering och kontroll i Nicholas inloggade vy återstår.

## Årsstämmoprotokollets öresavrundning
- [x] Årets resultat och balanserat resultat visas på egna rader enligt årsredovisningen; avrundningen anges som inkluderad, inte en extra resultatpost.
- [x] 33 regeltester godkända; tvåsidig prov-PDF visuellt granskad. Beslutstexten hålls samman över sidbrytning. Provuppgifter sparades inte i bokföringen.
- [ ] Publicering och nytt protokoll från Nicholas.

## Fastställelseintyg utan sidnumrering
- [x] Intyget ligger sist i samma PDF men utanför innehållsförteckning och rapportens sidantal.
- [x] 31 tester godkända; nedladdad PDF kontrollerad: fem numrerade rapportsidor, intyget onumrerat och saknas i innehållsförteckningen. Intyget visuellt granskat.
- [ ] Publicering och ny PDF från Nicholas.

## Första årets öresavrundning
- [x] Avrundningsdifferensen hör till årets resultat i 2026 års helkronorsrapport, inte till balanserat resultat; bokföringen behåller örena.
- [x] Årsbokslut förväljer senaste avslutade året med bokföring.
- [x] 26 regeltester godkända; verklig 2026-PDF nedladdad utan skarp sparning, samma resultat i alla tre delar och balanssidor visuellt granskade. Årsval provat på dator/mobil.
- [ ] Publicering och ny PDF från Nicholas; bokförda belopp oförändrade.

## Årsredovisningens uppställning och intyg
- [x] Full räkenskapsperiod i resultaträkningen, balansgrupper med delsummor, VD utan suppleant i underskrift, kopieintyg och punkt i frivilliga noter.
- [x] 25 regeltester godkända; första årets sex PDF-sidor samt jämförelseårets resultat/balans visuellt kontrollerade. Periodrubriker ryms på två rader och tom Not-kolumn utelämnas. Formulärets anvisningar provade på dator/mobil utan sparning.
- [ ] Publicering och ny PDF av färdig bokföring; registrerade bolagsroller ska kontrolleras mot registreringsbeviset av Nicholas.

## Byggliggarens granskningstexter
- [x] Bokio på prissidan med konsekvent integrationsinformation.
- [x] In- och utcheckning utan täckning i manual-PDF och granskningstext; 11 sidor och sidlayout kontrollerad.
- [x] Öppen leverantörslista i villkoren, separat Cloud-information med noindex (bara den sidan).
- [x] Pris/villkor/Cloud-länk och noindex provade på dator/mobil; Cloud-sida 404 för övriga sajter, Restaurangbokens villkor oförändrade, Cloud-sidan inte i sitemap.
- [ ] Publicering för att ändringarna ska synas på den riktiga sajten.

## Årsstämmans roller och ansvarsfrihet
- [x] Lovisa som ledamot/justerare och Nicholas som VD/suppleant, redigerbara uppgifter och hela perioden i § 9.
- [x] 21 regeltester godkända; rollval och redigerbar jävsanteckning provade på dator/mobil, två PDF-nedladdningar och båda protokollsidor visuellt granskade utan layoutfel. Inga skarpa sparningar.

## Årsserier och årsarkiv
- [x] Årsvisa nummer med bevarade historiska nummer; 2027 V1/A00001, omstart även kommande år.
- [x] Privat ZIP-arkiv med verifikat-PDF/CSV, bilagor, återskapade kvitton, årsredovisning och protokoll; bekräftelse, årslås och avbrott av ofullständig arkivering.
- [x] 21 tester: lokala PostgreSQL-årsserier/årslås och PDF/CSV-paket; verklig förhandskontroll och årsfiltret provade inloggat på dator/mobil.
- [ ] Första skarpa arkiveringen väntar på avslutat år och färdiga handlingar; uppladdning/slutlås/nedladdning av skarpt arkiv inte körda. Publicering väntar på Nicholas.

## Superadmin: ny struktur (2026-12-29)
- [x] Sju menyval; Analytics, Konvertering, Marknadsföring och SEO & AI-sök borta ur menyn (sidorna finns kvar på sina adresser).
- [x] Leads: översikt med antal okontaktade per lista och sajt; Google Maps-listan flyttad till /admin/restaurangleads.
- [x] Varumärkesrisk: tre sajtkort med röd/gul/grön och "inom gränserna", hög risk först, senaste kontroll sparas i webbläsaren.
- [x] Mailmallar: 57 mejl per sajt och tillfälle med förhandsgranskning i rätt sajts utformning, inklusive A/B och uppföljningar.
- [x] Popuper & notiser: Webb/App/Båda, Entreprenadkoll som sajt, fyra utgångna popuper borttagna, butikstips och e-postpåminnelse styrs härifrån.
- [x] 28 regeltester godkända; meny, Leads, Mailmallar, notiser (utan att spara) och varumärkeskontroll för Entreprenadkoll provade inloggat i 1280 och 393 px.
- [ ] Varumärkeskontrollen hittade en röd punkt på entreprenadkoll.se/gdpr ("kontrollerar identitet"): väntar på besked om texten ska ändras.
- [ ] Recensionspopupens länk går fortfarande till Byggliggarens Google-sida; egen länk per sajt behöver adresserna från Nicholas.
- [ ] Publicering. Webb/App-valet är regeltestat men inte provat i installerad app.

## Exkludering vid fel verksamhet
- [x] Annika Arnströms adress spärrad i outreach_optouts och redovisningslistan, utan att påverka kundmejl.
- [x] Liknande svar om fel verksamhet fångas av gemensamma regler; vanliga frågor och citerade svar räknas inte som nej.
- [x] 80 regeltester och byggkontroll godkända; inga riktiga mejl skickade.
- [ ] Publicering för ny automatisk tolkning; inkorgskontrollen läser fortfarande bara INBOX.

## Avsändarnamn i mejl
- [x] Thomas i nya mejl och A/B-varianter, utan byte av konto/adress.
- [x] Nicholas kvar i äldre uppföljningar och citerade förstamejl; Thomas i nya uppföljningar.
- [x] 95 regeltester och byggkontroll godkända; inga riktiga mejl skickade.
- [ ] Publicering innan avsändarbytet gäller skarpa utskick.

## Månadsöversikt och Pizzaregistret
- [x] Ekonomi per månad flyttad från Besökare till Bokföring, oförändrat bokfört underlag.
- [x] Pizzaregistret exkluderas redan ur sajtval och besökslistor; inga historiska uppgifter raderas.
- [x] Pizzadomäner går direkt till Restaurangboken, med bevarade sidlänkar och undantag för driftanrop.
- [x] 8 regeltester och byggkontroll OK; Besökare/Bokföring samt årsbyte provade inloggat i 1280/393 px. Pizzaregistret saknas i sajtval och besöksvyn.
- [x] Domänregler testade; verkligt HTTP-domänprov i sandlådan blockeras av serverns tillåtna värdnamn och återstår efter publicering.
- [ ] Publicering innan domänomdirigeringen gäller på den riktiga sajten.

## Entreprenadkoll A/B-utskick
- [x] Två korta mejl med ny ämnesrad A; 120 per vardag och högst 60 per variant.
- [x] Sparad variant, korrekt ursprungsmejl i uppföljning och admin-RLS-aggregat för skickade/nej tack/registrerade; handskickade mejl behåller rätt mall.
- [x] 90 regeltester, återställd SQL-kontroll av atomisk 60/60-kvot och helgspärr, samt A/B-förhandsvisning och resultat på dator/mobil; inga mejl skickade.
- [ ] Publicering och val av sänddag innan körning.

## Officiella bilder för AI och sökmotorer (tre sajter)
- [x] Egna logotyper, delningsbilder och riktiga offentliga skärmbilder kopplade till startsidornas bildinformation.
- [x] Bildlänkar i llms.txt och facts.json, egna Entreprenadkoll-fakta på samtliga domänalias; pizza får fortsatt 404.
- [x] Entreprenadkolls offentliga fakta tillåtna för sökrobotar, privata sidor och API:er fortsatt avskilda.
- [x] Bildlänkar och startsidornas serverade information provade på alla tre sajter, Entreprenadkolls alias och pizza-404; sju regeltester godkända och byggkontroll OK. Riktiga offentliga inloggningsbilder och handbokens exempelbilder, inga kunduppgifter.
- [ ] Publicering väntar på Nicholas; AI-tjänsternas faktiska bildval styrs av respektive tjänst.

## Byggliggarens webb: gemensamt designspråk
- [x] Svart/vitt/orange, lugn Nytt projekt-knapp, rakare knappar och tunna kort utan ändrade menyer.
- [x] Företag, Personer, kompakt Kvalitetskontroll sist och hopfälld förklaring; enhetliga namn.
- [x] 1280/393/320 px: befintliga flikar, sektionsordning, utfällning och företags/import-formulär provade utan sparande; orange projektknapp och projektformulär, inställningsnamn, appblock samt restaurang/pizza-avgränsning kontrollerade. 15 tester godkända och byggkontroll OK.
- [ ] Publicering väntar på Nicholas.

## Byggliggarens app: tydligare Personer & företag
- [x] Företag, Personer och sist kompakt Kvalitetskontroll; förklaringar hopfällda.
- [x] Enhetliga knappar med Lägg till företag och Hämta på samma rad; webb och andra appar orörda.
- [x] 320/393/1280 px: ordning, knappar på samma rad, inget sidledsskroll, förklaringar öppnas/stängs och företag/person/import-formulär öppnas utan sparande. Webb, sparad webbapp och andra varumärken avgränsade; byggkontroll OK.
- [ ] Publicering och fysisk telefon väntar på Nicholas.

## Byggliggarens app: färg, namn och kompakta toppar
- [x] Lugn Nytt projekt-knapp, svart/orange även på undersidor och enhetligare hörn; tvåkolumnsmenyer kvar.
- [x] Guidens länknamn synkade med blocken, Roller & påminnelser skiljer inställningar från Skyddsrond, läsbar avstavning.
- [x] Projektnamn kompakt vid tillbakalänken på undersidor; byte via Alla projekt i appen. Större laddningslogga.
- [x] 320/393/1280 px: huvud- och undermenyer, kompakt projektkontext, avstavning, guidens namn och projektknappens befintliga formulär provade utan sparande. Startlogga 128 px och normal borttoning provade; webb/sparad webbapp och andra varumärkens avgränsning kontrollerade. 10 tester godkända och byggkontroll OK. Tom närvaro simulerad enbart för guideprovet.
- [ ] Publicering och fysisk telefon väntar på Nicholas.

## Byggliggarens enhetliga block (2026-12-27)
- [x] Större vita block med samma svarta ikoner, två per rad i huvud- och undermenyer; På plats och QR-skylt överst, inga färgöar eller kvarstående orange tryckram.
- [x] Huvudmeny och samtliga tre undermenyer provade vid 320/393/1280 px: två lika stora enhetliga block per rad, återgång och ingen sidledsskroll. Webb och sparad webbapp behåller flikarna.
- [ ] Publicering och fysisk telefon återstår.

## Byggliggarens appidentitet, förslag 1–9 (2026-12-27)
- [x] Större logga i oförändrad topplist; vita, skarpare block utan skuggor och upprepande undertexter. Svart-orange identitet med dagliga block markerade.
- [x] Kom igång hopfälld på aktiva projekt; projektuppgifter nås där utan extra ruta, och via enkel knapp när guiden inte visas. Befintligt redigeringsformulär återanvänds.
- [x] 320/393/1280 px: större logga i 69 px topp, mörka dagliga block, guide öppnas/stängs, redigeringsformulär nås utan dubblett och efter dold guide/omladdning. Underblock och återgång provade; webb/sparad webbapp och andra varumärkens avgränsning kontrollerade. Tom närvaro simulerad för guidekontrollen; inga projektuppgifter sparade. 10 tester godkända och byggkontroll OK.
- [ ] Publicering och fysisk telefon återstår.

## Tipsa en vän i Byggliggaren och Restaurangboken (2026-12-27)
- [x] Tumme i appens sidhuvud med orange/grön färg och egen tipssida med SMS, mejl, kopiering och butikernas betygslänkar.
- [x] 2 regeltester godkända; båda apparna provade i 320/393/1280 px med kontaktval, kopiering, betygslänkar, omladdning och tillbaka. Webb, sparad webbapp och Pizzaregistret saknar den nya tummen. Byggkontroll OK.
- [x] Nicholas har valt enbart tips och betyg, utan belöning; inga betalningsregler ändrade.
- [ ] Publicering och faktisk SMS/mejlöppning på fysisk telefon återstår.

## Byggliggarens app: enbart blockmenyer (2026-12-27)
- [x] Översikt och underblock för Tid & liggare, Arbetsmiljö & dagbok och Inställningar; QR-skylt direkt åtkomlig.
- [x] Alla huvud- och underflikrader dolda i riktiga appen, tillbaka ett steg upp; webb och Pizzaregistret orörda.
- [x] 9 regeltester godkända; block och underblock, rätt tillbakalänkar, QR-genväg, direktlänkar/omladdning och projektredigering utan sparande provade i 320/393/1280 px. Webb och sparad webbapp behåller flikarna; restaurangmenyer och pizzaflikar kontrollerade. Verkstad visar inget byggtillägg. Byggkontroll OK.
- [ ] Publicering och fysisk telefon återstår.

## Restaurangboken: personagenomgång punkt 1–4 (2026-12-27)
- [x] Rubriken Ny verksamhet i appen; gamla texter om att extra ställen ingår utan kostnad borttagna.
- [x] Löneunderlag med OB räknar på samma granskade pass som Arbetade timmar, med besked om stämplingar som väntar på granskning.
- [x] Incheckning & QR-skylt som eget block under Inställningar i appen.
- [x] Löneunderlag med OB under Tid & liggare även på webben; Schema länkar dit.
- [ ] Punkt 5 (status i verksamhetslistan, lugnande text vid paus) väntar på besked. Publicering och fysisk telefon återstår.

## Apparnas läsbarhet (2026-12-27)
- [x] Entreprenadkoll: tydligare sektionsrubriker, ramar och stödtext utan extra innehåll; endast riktiga appen.
- [x] Restaurangboken: dölj Ingår alltid i appens Funktioner och mörkgrön Ny verksamhet utan puls.
- [x] Mobil 320/393 och dator 1280: Mina jobb, jobbsida med osparat exempel, Företagsuppgifter och Abonnemang provade. Jobbsidan 30 px kortare på mobil; kontoradering öppnas/stängs utan radering. Restaurangknappens färg/44 px/öppning och Funktioner utan Ingår alltid provade; webbvarianter oförändrade. Senaste byggkontroll OK.
- [ ] Publicering och fysisk telefon återstår.

## Restaurangboken: kompakta undersidor i appen
- [x] Gemensam kompakt topp med verksamhetsnamn vid tillbakalänk; kort schema med Kopiera bredvid Pass och veckoväljare.
- [x] Löneunderlag med OB i eget block under Tid & liggare med befintliga funktioner; webben oförändrad.
- [x] Åtta appvyer provade i 320/393/1280 px; veckobyte, passformulär, löneunderlagets block/direktlänk/tillbaka och oförändrad webb/sparad webbapp kontrollerade. 38 tester godkända och build OK. Inga kunduppgifter ändrade; export av riktiga lönefiler inte provad.
- [ ] Publicering och fysisk telefon återstår.

## Restaurangboken: enhetliga appmenyer (2026-12-26)
- [x] Appens huvud- och underflikrader ersatta av blockmenyer för Tid & liggare och Inställningar, med tillbakalänk ett steg upp.
- [x] Neutral verksamhetsstatus utan köp, ingen dubblerad Verksamheter-länk i appens toppmeny; webb och övriga sajter orörda.
- [x] Alla åtta underblock, rätt tillbakalänk, direktöppning/omladdning, toppmeny, status utan pris och 320/393/1280 px provade utan dataändringar; webb och sparad webbapp behåller flikarna. 12 tester och build OK.
- [ ] Publicering och fysisk telefon återstår.

## Restaurangboken: renare appöversikt (2026-12-26)
- [x] QR-/surfplattekort och valet av incheckningssätt ligger under Inställningar → Funktioner enbart i riktiga appen, med snabblänk från Översikt.
- [x] Tom närvaro visas som en rad. Appens snabblänk, båda korten och ett enda incheckningsval provade vid 393 px; webbens översikt och funktioner oförändrade. 12 befintliga regeltester godkända och build OK.
- [ ] Publicering och fysisk telefon återstår.

## Restaurangboken: appens översikt med verksamhetskort (2026-12-26)
- [x] Mörkgrönt kort Aktuell verksamhet med status och byte vid flera verksamheter, rubriken Arbetsverktyg, kompakt Kom igång-rad tills första stämplingen; enbart i riktiga appen.
- [x] Provat i appvy 393/320 px: kort, sex verktyg, raden öppnas/stängs, byte av verksamhet, inaktiv verksamhet, undersidor och oförändrad webb. 8 regeltester godkända.
- [ ] Publicering och fysisk telefon återstår; att raden försvinner efter första stämplingen är bara regeltestat.

## Restaurangboken: blockmeny enbart i appen (2026-12-26)
- [x] Menyrutor först på Översikt enbart i riktiga appen; webben och sparad webbapp behåller tidigare översikt.
- [x] Flikraden kvar på webben och undersidorna, döljs bara på appens Restaurangöversikt; övriga sajter orörda.
- [x] Alla sex länkar, återgång från undersidorna, kontrollbesök, avstängda funktioner (simulerade), 320/393 px, appförhandsvisning och dator provade utan kundändringar; Byggliggarens flikrad kontrollerad. 19 befintliga tester godkända och build OK.
- [x] Webb och sparad webbapp utan blockmeny, app med block och flikar på undersidor provade i 393/1280 px. Build OK.
- [ ] Publicering och fysisk telefon återstår.

## Restaurangboken: provmånad och kontakttext (2026-12-26)
- [x] Äldre verksamheter H och U rättade till aktiv provperiod, exakt 30 dagar från skapande; nya verksamheters befintliga automatiska aktivering behålls.
- [x] Kontaktpåminnelsen förenklad till ”Lägg till en e-postadress så att vi kan kontakta dig”.
- [x] Mobilappsvy: aktiv provmånad före/efter omladdning och kontaktlänk kontrollerade; 22 regeltester godkända. U återläst aktiv till 8 januari 2027, men inte åtkomlig med kontrollkontot.
- [ ] Publicering av kontakttexten återstår; fysisk telefon och faktisk paus vid slutdatum inte provade.

## Mobilfel: crypto.randomUUID (2026-12-25)
- [x] Gemensam säker reservlösning i jobbformulär, jobbfoton, skyddsronder, incheckning och besöks-ID:n; sparade uppgifter och behörigheter oförändrade.
- [x] 64 tester godkända; inloggat jobbformulär och stegväxling utan randomUUID provade i mobil- och datorvy, även efter omladdning. Inga jobb sparade.
- [ ] Publicering och fysisk iPhone återstår.

## Entreprenadkoll: komplett offert (2026-12-24)
- [x] Firmans kontaktuppgifter, offertnummer, datum och 30 dagars giltighet högst upp i offerten och på kundens sida.
- [x] Frivillig garanti och ansvarsförsäkring under Villkor; korta standardtexter om ändrade tider och slutkontroll, enbart på nya offerter.
- [x] Underskriftsrader i PDF:en, med digitalt godkännande när det finns. Inget krav på jobbeskrivningens längd.
- [x] Regeltester godkända; nytt jobb, kontakt- och villkorsrutor, PDF och kundens sida provade i mobilvy med påhittade uppgifter, inget sparat.
- [ ] Publicering återstår. Texterna om garanti, slutkontroll och försening är inte juridiskt granskade. Betalningsplan med delbetalning och kryss för vad som ingår väntar på beslut.

## Entreprenadkoll: mobilbredd, tidig start och talade siffror
- [x] Prisfält och ROT-summering inom ramarna vid fokus: 320/393 px, 393×330 med tangentbordshöjd och 1280×1800.
- [x] Befintlig regel verifierad: rutan döljs efter 14-dagarsgränsen från godkännandet, informationen om ångerrätt behålls. Konsumentverkets vägledning kontrollerad.
- [x] Högre ljudkvalitet, tydligt vänteläge för mikrofon och sifferinstruktioner; renskrivning som ändrar 15 till sju återgår till transkriptionen. 21 tester godkända.
- [x] Mobil, dator och mikrofonens startläge (simulerat) kontrollerade; senaste byggkontroll OK.
- [ ] Publicering och fysisk iPhone-inspelning återstår: ingen riktig inspelning finns här för att verifiera om 15 hörs korrekt.

## Entreprenadkoll: pris och PDF-visning (2026-12-24)
- [x] Tydlig totalsummering och frivillig övrig kostnadsrad med sparande i offert och godkännande.
- [x] Övriga kostnader utanför ROT i kundvy, PDF och fakturaunderlag/export.
- [x] PDF inom skärmen med synlig stängknapp; öppna, förstora och stäng provat i webb och simulerad app vid 393/1280 px.
- [x] 79 regeltester godkända; mobil-/datorkontroller med fiktiva uppgifter utan riktiga jobb eller utskick.
- [ ] Publicering och kontroll i installerad iPhone-app återstår.

## Entreprenadkoll: nytt iOS-försök (2026-12-24)
- [x] GitHub bekräftar att försök 2 avbröts utan tilldelad Mac och utan startade byggsteg.
- [x] Byt endast Entreprenadkolls iOS-flöde till macos-26, med befintlig signering och mikrofonbehörighet.
- [x] Ny GitHub-körning nr 4 startad och verifierad: köad med macos-26 (https://github.com/nicholasdunnington-cmd/Byggliggaren/actions/runs/51568796674).
- [ ] Körning nr 4 fick ingen macos-26-maskin (två försök); flödet bytt till macos-26-intel och nytt bygge startat 2026-12-24. Väntar på att GitHub tilldelar en Mac; därefter uppdatera i TestFlight och prova Tala in jobb.
- [ ] TestFlight-uppladdning väntar på GitHubs körning; mikrofonen behöver sedan provas på fysisk iPhone.

## Entreprenadkoll: kundstegets utformning (2026-12-24)
- [x] Hela kontaktfält på mobil, diskreta SMS/Mejl-markeringar, vita grupper och tydligare ROT-val.
- [x] Gata och Nr bredvid varandra med bibehållen hel adress och fokus på saknat nummer.
- [x] 15 regeltester godkända; mobil 393×665 och dator 1280×1800 provade utan att spara jobb. Gatval, nummerfokus, fullständig adress och Tillbaka bevarar uppgifterna; hela kundsteget syns ovanför bottenknapparna.
- [ ] Fysisk iPhone/installerad app och publicering återstår.


## Entreprenadkoll: adressval och offertvisning (2026-12-24)
- [x] Adressval med pekskärm och tangentbord provat; samma tryckhantering används för föreningar.
- [x] Köpare/säljare högst upp, tydliga punktlistor och helskärmsvisning med Stäng och Förstora.
- [x] Mobil/dator, stängning, förstoring och PDF-nedladdning provade med fiktiv offert; samtliga PDF-sidor granskade, 67 tester godkända.
- [ ] Fysisk iPhone och installerad app är inte provade.

## Entreprenadkoll: kundens offertbekräftelse
- [x] Bekräftelse med offertlänk efter godkännande, från befintligt One.com-konto på Entreprenadkoll.eu; privat sparad mottagare och separat dubblettskydd.
- [x] 64 regeltester godkända: kundmottagare, avsändardomän, dubbletter, saknad e-post, spärrar och osäker leverans; senaste byggkontroll OK.
- [ ] Verklig mottagning i Outlook och publicering återstår.

## Gemensam superadmin (2026-12-24)
- [x] Neutral enkelradig topp utan Byggliggarens logga, provad även vid 320 px.
- [x] Entreprenadkoll i sajtval, projekt/betalningsöversikter och varumärkesrisk; Pizzaregistret bort ur sajtval, data orörda.
- [x] Mobil/dator och Entreprenadkolls kontoöversikt provade som Nicholas; 39 regeltester godkända och build OK.

## Entreprenadkoll: 60-sekundersfilm (2026-12-23)
- [x] Slutövergång v3 granskad bildruta för bildruta: inga överlappande telefoner; separat understruken webbadress borttagen. Startsidan ersatt och uppspelning provad i mobil- och datorvy.
- [x] Godkänt manus och utformning: lugn manlig ElevenLabs-röst, ingen musik, gula SMS-bubblor och gul slutbild.
- [x] Kostnad godkänd; svensk ElevenLabs-röst skapad, 54,44 sekunder.
- [x] Riktiga appvyer fångade med simulerade exempeluppgifter, inga kundändringar.
- [x] Åtta sekunders AI-skapad öppningsscen färdig och granskad.
- [x] Slutfilm 60 s i 1920×1080 kontrollerad: gula SMS-bubblor, appbilder, gul slutbild och godkänd röst v3.
- [x] Samtalstonad öppningsröst (v3) godkänd av Nicholas och infogad; resten och tidsplaceringen behålls.
- [x] Appbilder med enbart fiktiva uppgifter och svenska textremsor förberedda.
- [x] Film och svenska textremsor på startsidan; uppspelning och slutbild provade i mobil- och datorvy. Ej publicerad.

## Entreprenadkoll: fakturaflik, export och påminnelser (2026-12-23)
- [x] Siffran i bottenmenyn borttagen; flikarna heter Offerter, Pågår, Att fakturera.
- [x] Kryssrutor och exportfil (CSV) som markerar jobben Fakturerat, med ångra; förfallen-markering; betalda hopfällda per månad. Provat i mobilvy med simulerade jobb.
- [x] Telefonens egna påminnelser (ofakturerat tre dagar, passerad betalningstid) med avstängning under Abonnemang; reglerna testade.
- [ ] Påminnelserna och delningsrutan är inte provade på fysisk telefon; inläsning av filen i ett visst bokföringsprogram är inte provad. Direktkoppling till Fortnox/Bokio/Spiris väntar på Entreprenadkolls egna nycklar.

## Entreprenadkoll: adressökning och kontaktfält
- [x] Mobil och e-post visas samtidigt; ett räcker, båda tillåts och kopiering utan kontakt behålls.
- [x] Photon har identifierande avsändare, 10 sekunders tidsgräns och ett begränsat återförsök vid tillfälliga fel. Misslyckade svar cachas inte som lyckade; Försök igen bevarar adressen. Ingen ny leverantör.
- [x] 15 regeltester godkända. Verkliga Photon-förslag och adressval, simulerat fel och verkligt återförsök, SMS/mejl/båda/kopiering samt 320/393/1280 px provade utan att spara jobb. Build OK.
- [ ] Publicering och fysisk telefon återstår; ursprungsfelet på den skarpa versionen är inte fastställt.

## Entreprenadkoll: tydlig raderingsväg och statistik (2026-12-21)
- [x] Offentligt avsnitt #radera-konto med mejlbegäran, identitetskontroll, självbetjäning, raderade uppgifter och undantag. IP-statistik och publikt Photon-uppslag förtydligade utan ändrad funktion.
- [x] Avsnitt, mejllänk, platsstatistik och Photon-text provade i webbläsare vid 393×665 och 1280×1800; build OK.
- [ ] Publicering väntar på beställning; fasta lagringstider för egen statistik, felloggar och säkerhetskopior behöver fastställas innan fullständiga tidslöften kan lämnas.

## Entreprenadkoll: egen blogg (2026-12-21)
- [x] Funktion borttagen ur Entreprenadkolls meny och sidfot; /funktion svarar 301 till startsidan på båda egna domänerna.
- [x] Egen blogg med tre källbelagda startartiklar om avtal, tillägg och fakturaunderlag/ROT; inga konkurrenter. Officiella externa källor, inga originalbilagor.
- [x] Egna metadata, interna länkar och sitemap. Elva regeltester godkända; verklig navigering, tre artiklar, meny, saknad artikel och omdirigering provade vid 393×665 och 1280×1800. SSR och sitemap provade på båda Entreprenadkoll-domänerna samt isolering på de tre andra varumärkena.

## Entreprenadkoll: extern källa för Hantverkarformuläret 17 (2026-12-21)
- [x] Original-PDF ersatt på Granska, jobbsidan och kundlänken med Konsumentverkets publikationssida; offerten hänvisar dit med klickbar länk, utan att lova en bilaga. Assetreferensen borttagen; gamla sparade avtal och godkännanden orörda.
- [x] Tio PDF-regeltester godkända. Kundlänk och jobbsida provade vid 393×665 och 1280×1800; Granska vid 393×665. Offert nedladdad och visuellt kontrollerad. Fiktiva uppgifter och simulerade anrop; inga jobb sparade.
- [ ] Publicering och öppnande av den externa sidan på fysisk iPhone återstår; inget inskick till Apple är gjort.

## Entreprenadkoll: Apples demokonto (2026-12-21)
- [x] Granskningskontot apple-review@entreprenadkoll.se skapat via Auths admin-API, bekräftat och utan superadminroll. Lösenord insamlat genom säker ruta med kopiering till Apple; inget lösenord i chatten eller projektfilerna.
- [x] Två tydligt fiktiva jobb på enbart demokontot: godkänd köksoffert med väntande ÄTA samt klart badrumsjobb med ROT och fakturaunderlag. ROT-numret 00000000-0000 är en uppenbart ogiltig platshållare, aldrig ett verkligt personnummer. Inga utskick eller betalningar gjorda.
- [x] Verklig lösenordsinloggning och jobblista provade i mobilwebbläsare; köksoffertens PDF, väntande ÄTA, ROT-visning och badrummets fakturaunderlags-PDF öppnade. Kontots ägarskap, godkännandesnapshots, ROT och avsaknad av adminroll återlästa.
- [x] Granskningskontot har permanent åtkomst utan betalning eller slutdatum och märks tydligt i inloggat läge och på abonnemangssidan.
- [ ] Nicholas klistrar in adress och lösenord i App Store Connect och provar på fysisk telefon. Inget App Store-inskick är beställt eller gjort.

## Entreprenadkoll: integritet och användarvillkor (2026-12-21)
- [x] Egna texter om personuppgifter, avtalsroller och sammanlagt ansvarstak på senaste 12 månadernas betalda avgifter, med undantag för tvingande lag.
- [x] Länkar från inloggning, Konto och sidfot; egen appvy med EK-logga och stängknapp; andra varumärken oförändrade.
- [x] Webbläsarprov: inloggning, båda juridiska sidor och stäng/återgång vid 320×568, 393×665 och 1280×1800; sidfot på webben och Konto med simulerade uppgifter. Byggliggarens originalsidor provade. Fem regeltester för domänval och isolering godkända.
- [ ] Juridisk granskning och publicering återstår.


## Entreprenadkoll: seriös offertutformning (2026-12-20)
- [x] Svartvitt affärshuvud, tvåspaltiga parter och tydlig prisspecifikation utan nya villkor eller ändrat fakturaunderlag.
- [x] Förhandsvisning och nedladdning provade vid 393×665 och 1280×1800 med fast och löpande pris; testdata, inga jobb sparade. Nio PDF-tester godkända inklusive långa beskrivningar; fakturaunderlag behåller sin layout.
- [ ] Publicering och fysisk telefon återstår.

## Entreprenadkoll: kundens e-post (2026-12-20)
- [x] Frivillig e-post sparas privat på jobbet; kontaktfält växlar mellan mobil och e-post utan att radera uppgifter.
- [x] Offert och tillägg öppnar eget mejlprogram med mottagare, ämne och kundlänk. Val mellan SMS och e-post när båda finns; kopiering utan kontaktuppgifter.
- [x] 40 regeltester godkända. Webbläsarprov 1280×1800, 393×665 och 320×568: frivillig e-post, val mellan SMS/mejl, utkast, redigering, direkt sändning, omsändning och tillägg. Rätt mottagare, ämne och kundlänk kontrollerade; grundstegen ryms utan sidskroll. Sparanrop simulerades, inga riktiga jobb eller mejl skickades.
- [x] Appens detaljsida reserverar nu plats ovanför nedersta menyn; redigering går att nå även när utskicksval visas.
- [ ] Publicering och öppnande av mejlprogram på riktig telefon återstår.

## Entreprenadkoll: offert-PDF och logotyp (2026-12-20)
- [x] Förhandsvisa och ladda ner offert-PDF före sändning, på sparade jobb och via kundlänken. Samma avtalstext, tydlig moms och materialpåslag.
- [x] Valfri PNG/JPG/WebP-logotyp, komprimerad till PNG, sparad per konto och kopierad/låst på varje avtal; inga nya uppgifter läggs på gamla avtal.
- [x] Tidigare originalbilaga ersatt 2026-12-21 med enbart extern länk till Konsumentverkets publikationssida (se aktuell uppgift överst). Version sparas fortsatt med jobb och kundgodkännande.
- [x] 34 regeltester; browserprov 1280×1800, 393×665 och 320×568: offert, logotyp, villkor, kundlänk och simulerat sparande, ingen kunddata skriven. Nedladdade offert- och villkors-PDF verifierade, offert visuellt granskad; felaktigt radbrytningstecken och mobilradbrytning rättade. Grundgranskningen ryms utan sidskroll.
- [ ] Publicering och riktig telefon/delning återstår; juridisk granskning av hur standardbestämmelserna används i det digitala avtalet återstår.

## Entreprenadkoll: meny med tre knappar, Granska, tidsram och förening (2026-12-20)
- [x] Appens nedermeny: Mina jobb, Nytt jobb i mitten och Konto (abonnemang, logga ut). Flikarna Avtal, Pågående och Fakturera överst i Mina jobb; utkast ligger under Avtal och listan öppnas där det finns något att göra.
- [x] Nytt jobb har fyra steg. Granska visar kund, bostad, jobb, tidsram, pris och firma med Ändra per del; Skicka till kund sparar, markerar som skickat och öppnar sms, Spara utkast sparar utan att skicka.
- [x] Frivillig tidsram (påbörjas, klart senast) i steget Jobb, på jobbet, i kundens avtal och i godkännandet. Slutdag före startdag stoppas.
- [x] Lägenhet: föreningens namn söks i SCB:s företagsregister, valet fyller i org.nr och namnet visas i kursiv vid fältet; föreningar på jobbets ort visas först. Org.nr kan fortfarande skrivas för hand.
- [x] 41 regeltester godkända. Webbläsarprov i 393×665, 320×568 och 1280×1800 utan sidskroll: meny och flikar, verklig föreningssökning, tidsram, spärr före Granska, ändra och tillbaka, utkast och skicka med simulerade sparanrop, jobbets sida och kundens sida. Inga jobb sparades.
- [ ] Ej byggt: förening direkt från adressen (ingen öppen källa kopplar adress till förening; möjlig väg är ett eget register över SCB:s cirka 34 000 föreningar matchat på postadress, med ofullständig täckning). Avtalstexten är inte omskriven efter Hantverkarformuläret 17. Publicering och fysisk telefon återstår; att sms-appen öppnas är inte provat.

## Entreprenadkoll: material och materialpåslag (2026-12-20)
- [x] Prisfliken: fast pris delas i arbete och material (påslag inbakat), löpande räkning får påslag 0/10/12/15 % eller eget med 12 % förvalt; belopp inkl. moms mot kund och exkl. moms som stöd för hantverkaren. Avtalstexten anger påslaget och vad det avser, och det sparas med kundens godkännande.
- [x] Fakturaunderlaget räknar påslaget på materialets inköpskostnad och visar arbete, material och påslag var för sig; äldre avtal behåller sin ordalydelse.
- [x] 32 regeltester godkända. Webbläsarprov i 320×568, 393×665 och 1280×1800 utan sidskroll: fast pris, kalkyl, löpande med 12 %, eget påslag, tomt eget påslag stoppas, simulerade sparanrop med rätt värden och kundens sida med påslagstexten. Inga jobb sparades.
- [ ] Ej byggt: materialbudget (ungefärlig eller bindande), materialrader med kvitto per inköp, sparat eget standardpåslag per firma. Avtalsformuleringen bör granskas juridiskt. Publicering och fysisk telefon återstår.

## Entreprenadkoll: adressförslag (2026-12-20)
- [x] Svenska adressförslag från Photon/OpenStreetMap i det delade formuläret för nya och redigerade jobb, manuell adress alltid möjlig; ROT-fälten lämnas oförändrade. Sök efter tre tecken, väntan och kortvarig cache i webbläsaren; endast adressökningen skickas till tjänsten.
- [x] Verkligt inloggat adressuppslag, val med tryck/tangentbord, bevarat värde mellan steg, korta/snabba ändringar, Escape och misslyckat sökanrop provade utan att spara jobb. 320×568, 393×665 och 1280×1800 utan växande sida; 24 adress- och jobbtester godkända.
- [ ] Publicering och fysisk telefon återstår; automatisk fastighetsbeteckning väntar på Lantmäteriet.

## Entreprenadkoll: luftiga mobilsteg med ROT (2026-12-20)
- [x] Renare topp, synliga bostadsuppgifter för ROT och prissteg utan dubbel sammanfattning; fria steg och sparande behållna. Kalkylen får en fokuserad vy med samma beräkning.
- [x] Grundvyer, kalkyl, långa texter, hus/lägenhet, prisval, första jobbets firma, slutkontroll och avbryt provade utan kundändringar. 320×568, 375×667, 393×665, 430×932 och 1280×1800 utan sidskroll; alla synliga fält och knappar nås. Simulerade sparanrop bevarar bostadsuppgifter och pris; 19 regeltester godkända.
- [ ] Publicering och fysisk telefon med tangentbord återstår; automatisk fastighetsbeteckning väntar fortsatt på Lantmäteriets åtkomst.

## Entreprenadkoll: friare steg och bostadsuppgifter (2026-12-20)
- [x] Alla tre steg är klickbara utan förhandskrav, med slutkontroll och färdigmarkering efter ifyllda uppgifter.
- [x] Frivillig fastighetsbeteckning respektive lägenhetsnummer/förening, sparande/redigering, avtalsvisning, godkännandesnapshot och förifyllt ROT-formulär; kundens personnummerflöde oförändrat.
- [x] 19 regeltester och webbläsarprov av fria steg, slutkontroll, bevarade uppgifter, kalkyl, hus/lägenhet, redigering och kundlänk godkända. Simulerade sparanrop utan ändrad kunddata; 320/393/430/1280 px provade. Appens nederlista döljs vid redigering och tillägg så sparknappar kan nås.
- [ ] Automatisk fastighetsbeteckning väntar på Valvericks konto och beställda API-behörighet hos Lantmäteriet; Nicholas har inget konto ännu.

## Entreprenadkoll: tre steg i Nytt jobb (2026-12-20)
- [x] Kund → Jobb → Pris med framsteg, tillbaka och bevarade uppgifter. Firma i sista steget, samma sparande och delade prisfält.
- [x] Tre steg, tillbaka med bevarade uppgifter/kalkyl, fast/löpande pris, tomma fält och avbryt provade i 320×568, 393×665, 430×932 och 1280×1800. Korrekt sparanrop fångat utan verklig skrivning; 17 befintliga regeltester godkända.
- [ ] Publicering och fysisk telefon återstår.


## Entreprenadkoll: appens bottenmeny (2026-12-20)
- [x] Frostad bottenmeny med Pågående, Väntar svar, Nytt jobb och Klara, endast i appvyn. Utkast finns kvar under Pågående; konto i toppen.
- [x] Fyra menyval, väntande tillägg, nytt jobb/avbryt, bevarat menyval vid omladdning och oförändrad webb provade med simulerade jobb i 320×568, 393×665 och 430×932. 14 regeltester godkända. Menyn döljs under nytt-jobb-formuläret så knappar inte täcks.
- [ ] Publicering och kontroll på fysisk telefon återstår.

## Entreprenadkoll: laddbild vid Apple och Google (2026-12-20)
- [x] Samma helgula laddningssida med svart EK och tunn ring för båda inloggningssätten, utan synlig text eller vit platta.
- [x] Mobilwebbläsare: båda laddningsvägarna provade utan skroll med simulerad väntan på inloggning; övriga sajters laddningsmärken behållna.
- [ ] Publicering och kontroll på fysisk iPhone krävs; riktig Google-/Apple-inloggning inte genomförd i provet.

## Entreprenadkoll: helgul appinloggning (2026-12-20)
- [x] Stor EK-symbol, knappar direkt på gul bakgrund och första vyn utan skroll; webbinloggningen behåller sin utformning.
- [x] Egen gul laddningsbild med EK-symbol, samma grundfärg på iOS/Android och laddningsbild i båda EK-byggflödena, även mörkt telefonläge.
- [x] 393×665, 375×667, 320×568 och dator provade i webbläsare, även med simulerad statusrad; ingen skroll i grundvyn, utökat lösenordsformulär åtkomligt. Tre Android-regeltester godkända och laddningsbildens storlek/färg verifierade.
- [ ] Fysisk telefon och övergång från laddningsbild till inloggning: kräver publicering och nytt TestFlight-/Android-bygge, inte startade i denna ändring.

## Entreprenadkoll: abonnemang, gemensam inloggning, superadmin och appbygge (2026-12-19)
- [x] Abonnemang: 30 dagars provperiod, 329 kr/mån exkl. moms per person på webben; appen visar varken pris eller köp. Provat i mobilstorlek med testkonto: provperiod, låsning efter provperiod (även direkt mot databasen), testköp 411,25 kr inkl. moms, aktivt abonnemang, hantera abonnemang. Testköpet är avslutat och testkontot borttaget.
- [x] Inloggning som övriga sajter: Google, Apple, mejllänk och lösenord; i appen via telefonens webbläsare och tillbaka. Knapparna kontrollerade i webbläsare; själva inloggningen hos Google/Apple på entreprenadkoll.se är inte provad.
- [x] Superadmin: sidan Entreprenadkoll i den gemensamma superadminen (konton, provperiod, abonnemang, antal jobb och klartecken), länk i kontomenyn för superadmin. Sidan öppnad som Nicholas.
- [x] Appbygge: byggflöden för Android (startar av sig självt) och iPhone (startas för hand). 9 byggregler godkända; själva byggena körs hos GitHub och är inte körda härifrån.
- [ ] Väntar på Nicholas: lägga in entreprenadkoll.se hos Apple för Apple-inloggningen, skapa appen se.entreprenadkoll.app hos Apple och i Google Play, publicera webbplatsen.
- [x] Inloggningsmejlen (alla sex) går i Entreprenadkolls gula utformning och Nicholas får notis vid tecknat abonnemang (provperiod pågår) och vid första betalning. Tester godkända, åtta testmejl skickade; själva flödet via inloggning och betalning på entreprenadkoll.se är inte provat och kräver publicering.
- [ ] Ej byggt: eget kvittomejl för Entreprenadkoll (kvitton hämtas under Hantera abonnemang), egen svarsadress (svar går till info@byggliggaren.com), SMS-utskick (avvaktas).

## Entreprenadkoll: egen domän (2026-12-19)
- [x] Egen startsida och metadata på entreprenadkoll.se och www, utan att ändra övriga sajters varumärkesval. Fortsatt tydlig förhandsvisning/noindex inför produktlanseringen.
- [x] Två regeltester godkända; webbläsaren visar Entreprenadkolls startsida, rätt titel, meny och kommande-inloggning på båda egna värdarna. Byggliggaren, Restaurangboken och Pizzaregistret behåller sina startsidor.
- [ ] Publicering krävs innan huvuddomänen visar nya startsidan; www inväntar extern DNS-verifiering hos Loopia.

## Entreprenadkoll: gul EK-identitet och kort säljande framsida (2026-12-19)
- [x] Logga och fullbleed appikon från Nicholas bild; egna gula/grafit/varmvita färger, isolerade från övriga sajter.
- [x] Samma liststruktur, Logga in och meny, tre korta nyttor, filmplats, butiksmärken under knapparna, kompakt pris och handbok/tre frågor.
- [x] Dator och 393×665 mobil kontrollerade: meny, kommande-inloggning/blogg, fyra exempelsteg med löpande pris, FAQ, favicon, film/handboksplatser och bottenlistens visning/döljning. Ingen sidledsskroll eller sidkrasch; lokal Cloudflare trace ger förväntat 404.
- [ ] Film, riktig PDF-handbok, blogg, inloggning, appar och butikslänkar inväntar produktutveckling/lansering; här endast tydligt markerade platser, inga kopplingar till andra varumärken.

## Entreprenadkoll: uppdaterat utkast (2026-12-18)
- [x] Sidhuvud med meny, sidfot och skrollstyrd mobilbottenlist efter Restaurangboken, med egna färger och exempelknapp tills lansering. Mobil/dator: meny, prisnavigering, exempelknapp, sidfot och bottenlistens visning/döljning kontrollerade.
- [x] Ombyggd direkt efter Restaurangbokens uppställning: fotografisk överdel, tre sakliga kort med röda bockar, priskort till vänster, fördelar till höger och samlade FAQ. Egna färger, avtal/ÄTA/fakturaunderlag och klickbart exempel behållna. Mobil/dator och exempelstegen kontrollerade.
- [x] Restaurangbokens lugna uppställning med egna färger: kompakt överdel, rundade knappar, tre funktionskort, pris till vänster och samlade frågor. Mobil, dator och klickbart exempel kontrollerade.
- [x] Namn och profil, 329 kr/mån exkl. moms per person; avtal med fast/löpande pris, SMS-länk, utläggsfoton, ROT och fakturaunderlag till bokföringsprogram.
- [x] Dator och mobil utan sidledsskroll samt fyra exempelsteg provade; fast/löpande pris, SMS-länk, ROT för två personer, inköpsunderlag och FAQ kontrollerade. Även gamla utkastslänken visar Entreprenadkoll.
- [ ] Skarp domänkoppling och lansering: kräver anslutning av entreprenadkoll.se, godkända villkor och riktiga tjänstekopplingar.

## Biträdesavtal och gallring (2026-12-18)
- [x] Personuppgiftsbiträdesavtal inskrivet i användarvillkoren (ny version 2026-12-18) och länkat från integritetspolicyn.
- [x] Automatisk radering: avslutade projekt raderas helt i den befintliga dagliga körningen när tre hela kalenderår gått efter året då de senast användes (Nicholas val). Aktiva projekt rörs aldrig, högst 25 per körning, kvitton ligger kvar. 6 tester godkända; ingen skarp radering har körts, den äldsta stämplingen är från 2026 så inget kan raderas före 2030.
- [x] Villkor, integritetspolicy och AI-info beskriver samma regel.
- [ ] Öppet: förteckning över underleverantörer som hanterar uppgifter behöver sammanställas; pågående verksamheter (restauranger) gallras inte löpande; säkerhetskopian täcker databasen i cirka 14 dagar men inte uppladdade filer.

## Restaurangbokens appmejl dagen efter start (2026-12-18)
- [x] Nytt mejl i Restaurangbokens utformning med länkar till App Store och Google Play; går automatiskt på förmiddagen dagen efter att en verksamhet skapats, högst ett per mottagare, i den befintliga dagliga påminnelsekörningen (inget nytt schemalagt jobb).
- [x] 12 tester godkända; mejlet granskat i dator- och mobilstorlek i webbläsare. Skickat för hand till Bristos ägare med kopia till Nicholas och antecknat i mejlloggen.
- [ ] Publicering krävs innan det automatiska utskicket börjar gälla; själva dagliga körningen är inte provad skarpt.

## Hantverkaravtalet: framsida och appexempel (2026-12-18)
- [x] Första sidan uppdaterad med mörkt verktygsstål, snickargult, egen vinkelhakssymbol och SMS-status i mobilen. Dator, mobil utan sidledsskroll och alla fyra exempelsteg kontrollerade; build OK.
- [x] Separat noindex-utkast på /hantverkaravtalet-utkast med egen grafit/gul profil, avtal/ÄTA/SMS/ROT, 289 kr/mån exkl. moms och planerad provperiod.
- [x] Klickbart exempel i fyra steg utan sparande, riktiga SMS eller personuppgifter. Befintliga startsidor och betalningar lämnas orörda.
- [x] Framsida och FAQ provade på dator; samtliga fyra exempelsteg, ändrad arbetsbeskrivning, tillbaka/stäng och mobilbredd utan sidledsskroll provade i webbläsaren. Build OK.
- [ ] Skarp lansering väntar på godkänd framsida, SMS-konto, granskade avtalsvillkor och anslutna tjänster; abonnemang och riktig app ingår inte i detta utkast.

## Restaurangbokens mejlmall (2026-12-17)
- [x] Restaurangbokens egna mejl (inloggning, registrering, inbjudan, lösenord, e-postbyte, kod, gratismånad, kvitto, publicerat pass) delar en mall med samma upplägg som Byggliggarens: ram, logga på mörk platta, grön linje, mörkgrön knapp med reservlänk, specifikation med totalsumma, sidfot med Valverick AB och org.nr. Delade mejl till restaurangkunder får samma färger.
- [x] 16 tester godkända; mejlen kontrollerade i dator- och mobilstorlek i webbläsare; 11 testmejl skickade till Nicholas.
- [ ] Nicholas granskar i Gmail, Apple Mail och Outlook (ej provat här) och publicerar.

## Gemensam mejlmall (2026-12-17)
- [x] Byggliggarens mejl delar en mall: vit, inramad, logga med orange linje, marinblå knapp med reservlänk, sidfot med Valverick AB och org.nr. Kvitton har specifikation med totalsumma, påminnelser numrerade steg; personliga brev behåller brevformen med ny sidfot.
- [x] Pizzaregistrets och Restaurangbokens egna mejl är oförändrade (jämförda tecken för tecken); delade mejl till dem får deras logga och färger. Svar på Byggliggarens mejl går till info@byggliggaren.com.
- [x] 20 testmejl skickade till Nicholas; mallarna kontrollerade i dator- och mobilstorlek i webbläsare, 10 tester godkända.
- [ ] Nicholas granskar i Gmail, Apple Mail och Outlook (ej provat här) och publicerar när utseendet är godkänt.

## Outreach: indirekta avböjanden (2026-12-17)
- [x] Bredda igenkänning av svar om saknat behov och att tjänsten inte är aktuell; behåll skydd för citerade mejl och intresserade svar.
- [x] 68 tester godkända för avböjanden, intresserade svar, citerade mejl, studsar och utskicksregler; build OK. Ingen riktig inkorgskörning eller mejlsändning gjord.
- [ ] Publicering krävs för skarpa utskick; äldre redan lästa svar och vidarebefordrade avböjanden har inte ombehandlats.

## Skatteverkets API för personalliggare (2026-12-16)
- [x] Testnycklarna sparade som hemligheter (SKV_TEST_OAUTH_CLIENT_ID/SECRET, SKV_TEST_APIGW_CLIENT_ID/SECRET).
- [x] Provat från arbetsmiljön (inte från appen): inloggning hos sysorgoauth2.test.skatteverket.se med Expisofts offentliga testcertifikat Bolag A gav åtkomst, och en påhittad liggare till api.test.skatteverket.se/kontroll/personalliggare/v1/personalliggare gav 201 med kvittens. Bara inloggningen kräver certifikat; själva inskicket går med vanliga anrop. Fältnamn enligt tjänstebeskrivningen fungerade (arbetsplats.naringsidkare utan å/ä/ö).
- [ ] Hinder: inloggningen kräver organisationscertifikat (mTLS), som appens server inte kan visa upp. Databastillägget http stöds inte i Lovable Cloud och nya edge-funktioner får inte skapas. Lösning måste väljas innan adminsidan byggs. Ingen databasändring är gjord.
- [ ] Ej byggt: intern testsida i superadmin, omvandling av verkliga stämplingar till Skatteverkets format, överföringslogg.
- [ ] Inför drift: Valverick behöver egen organisationslegitimation (serverlegitimation) från Expisoft och avtal med Skatteverket. Skicka aldrig verkliga personuppgifter till testmiljön.

## Google: filmer (2026-12-15)
- [x] VideoObject och videositemap på befintliga filmsidor; brandavskilt och med verkliga filuppladdningsdatum.
- [x] Webbläsarkontroll: metadata i SSR och sidhuvud, spelarnas filadresser, videositemap (bygg 2/restaurang 1/pizza 0), filmer och miniatyrbilder tillgängliga (200/206).
- [ ] Publicering krävs; Google avgör indexering, filmsida som huvudinnehåll kan behövas.

## Karta för projektadress (2026-12-15)
- [x] Gemensam ljusgrå karta med justerbar nål i uppgifter och radie i platskontroll; pizza orörd.
- [x] Tre regeltester godkända; verklig kartladdning, nålflytt och ny adress provade i dator/mobil och båda appvyerna. Radie, adressuppslagning och sparanrop kontrollerade med simulerade projektuppgifter och spärrat sparande; ingen kunddata ändrad. Fysisk iPhone/Android återstår.
- [ ] Publicering krävs för skarpa sajter och appar.

## Filmflagga i besöksstatistiken (2026-12-15)
- [x] Spåra faktisk filmstart på båda sajterna och visa diskret flagga med sajt i besöksdetaljer.
- [x] Tre regeltester godkända; riktig uppspelning på båda startsidorna och /funktion registreras en gång. Dator/mobilflagga och sajtdetalj provade med simulerade besök utan att spara falsk aktivitet.
- [ ] Publicering krävs för att samla nya filmstarter på skarpa sajter.

## Restaurangutskick automatiskt via befintligt konto (2026-12-15)
- [x] Restauranglistorna går att kryssa i och planera i Utskick; skickas via kontot som redan är inlagt, signerade Restaurangboken.
- [x] Automatisk uppföljning enbart för restaurangmejl som gått via utskicket; handskickade följs upp i listan.
- [ ] Behöver publiceras innan mejlen faktiskt går iväg.

## Restaurangoutreach: kortare mejl och stopp (2026-12-15)
- [x] Korta mejlet till befintliga restauranger utan personlig presentation; behåll funktioner, provmånad, förifylld länk, App Store och film.
- [x] Tydlig separat stoppknapp via befintlig pausfunktion och väg till utskick; 64 tester och inloggad mobil-/datorkontroll godkända. Ingen riktig hämtning startades/stoppades och inga mejl skickades i kontrollen. Behöver publiceras.

## Outreach: App Store och YouTube (2026-12-14)
- [x] Uppdatera förberedda första-mejl, uppföljningar, manuella utskick och medie-/partnermejl med respektive app och film, utan att ändra priser eller erbjudanden.
- [x] 119 tester godkända; sex mejlförhandsvisningar och Restaurangbokens partnerutkast kontrollerade inloggat i superadmin. Inga mejl skickade; ändringen behöver publiceras för skarpa utskick.

## Nya startsidor live (2026-12-14)
- [x] Ersätt Byggliggarens och Restaurangbokens startsidor med godkända utkast; Pizzaregistret lämnas orört.
- [x] Dölj Google Play-märket och webbappens installationsnotis på båda startsidorna.
- [x] Mobil/dator provade; publicering beställd och IndexNow accepterar båda startsidorna (HTTP 200). Slutförd driftsättning är inte bekräftad.

## Restaurangboken: presentationsfilm (2026-12-13)
- [x] Dubbla mobilvyer vid sekund 6–12 ersatta med en ren skärmbild. Version 5 provad på startsida och utkast i mobil/dator; 60 sekunder och identiskt ljud verifierade, övriga sekvenser behållna.
- [x] Öppningen kortad till fem sekunder i normal hastighet enligt Nicholas, därefter appbild innan befintliga funktionssekvenser. 60 sekunder och identiskt ljud verifierade; ny version på startsida och utkast.
- [x] Öppningen ersatt med AI-skapad nordisk restaurangsekvens utan text; resten av filmen behålls. 60 sekunder och identiskt ljudspår verifierade, ny version på startsida och utkast.
- [x] Slutreplik med uttryckliga svenska bokstavsnamn ”punkt ess e” skapad; slutbild görs för lansering med Google Play klart enligt Nicholas.
- [x] Första rösten underkänd av Nicholas: mer naturlig svenska och rätt uttal av Restaurangboken/personalliggare; nytt kort prov före slutklipp. Nicholas godkänner annan rösttjänst för naturlig svenska; manlig ElevenLabs-röst också välkommen om bättre. [Klart] Kortprov jämförda, Nicholas ändrar slutval till ”restaurangboken röstprov svenska” (Gemini Sulafat), som ersätter manliga ElevenLabs.
- [x] Verkliga appvyer med fiktiva uppgifter och skrollning inspelade utan kundändringar; slutröst Gemini Sulafat enligt Nicholas slutval.
- [x] 60.000 sekunder, 1920×1080 med vald svensk röst och korrekt slutreplik; samtliga scener och slutbild visuellt granskade.
- [x] Filmen finns på befintlig startsida och utkast; uppspelning, 60 sekunders längd och slutbild provade i 390/1280 px. Marknadsföringspublicering förutsätter att Google Play är klart enligt Nicholas.


## Restaurangboken: automatisk provmånad (2026-12-12)
- [x] Automatisk 30-dagarsperiod vid skapande, låst slutdatum och samma period för extra ställen.
- [x] Förlängning på webb, inga köpknappar i appen och ingen ny gratisperiod vid förlängning.
- [x] Verkligt skapande och extra ställe återlästa med 30 dagar; egna ändringar av slutdatum/abonnemang stoppade. Webbens kassa öppnad utan köp, appen utan köpknappar. 16 betalregeltester passerar. Tillfälliga verksamheter borttagna.


## Restaurangboken: renare projektadmin (2026-12-12)
- [x] Fem flikar med Tid & liggare som samlar timmar, stämplingar och kontrollbesök; verksamhetsuppgifter under Inställningar. Provat inloggat på mobil, dator och i appläge; Byggliggarens flikar oförändrade.
- [x] Två incheckningskort (egen mobil, gemensam surfplatta) med valet under; startguide i tre steg. Byte av incheckningssätt och själva aktiveringen klickades inte i provet (skulle ändra riktiga verksamheter).
- [ ] Restaurangbokens handbok (PDF) beskriver de gamla flikarna – behöver uppdateras med nya skärmbilder.

## Restaurangboken: första appsidan och laddning (2026-12-12)
- [x] Kompakt sidhuvud utan dubbelt avstånd till statusraden; första sidan provad utan skroll på 390×844 och 375×667 med simulerad statusrad, samt dator.
- [x] Gemensam laddningsdesign vid Apple/Google-handoff och mejllänk; handoff-vyn provad i mobilwebbläsare, 17 inloggningstester godkända. Fysisk telefon och verklig inloggning ej provade.

## Restaurangboken: personalens fyra boxar (2026-12-12)
- [x] Fyra boxar med riktiga uppgifter och tydlig tillbakaväg; återanvänd stämpling och passbyten.
- [x] Respektera verksamhetens schema- och stämpelklockinställningar; verifierat inloggat på mobil och dator.

## Företagsförslag från SCB (2026-12-11)
- [x] Namnsökning med valbara företag, ort och organisationsnummer i gemensamma företagsfält, även huvudentreprenör; befintliga manuella uppgifter bevaras tills ett förslag väljs.
- [x] Verklig SCB-sökning och namnval provat inloggat på webb och mobil, även tangentbordsval; inga projekt skapades i provet.

## Byggliggaren: hopfällbara vanliga frågor (2026-12-11)
- [x] Befintlig startsida och utkast använder samma stängda frågerutor som Restaurangboken.
- [x] Alla svar börjar dolda; öppna och stänga verifierat på båda sidorna i dator- och mobilbredd.

## Restaurangboken: utkast, schema i mobilen och lediga pass (2026-12-11)
- [x] Utkast på /restaurang-utkast: mörk grågrön hero, butiksmärken utan länk, reserverad yta för 60-sekundersfilmen, tre jämställda delar, prisruta och FAQ. Provat i dator- och mobilbredd
- [x] Schemat i mobilen: dagflikar och passkort med avdelningsfärger, snabbval Lunch/Kväll/Heldag; veckotabellen finns kvar på bredare skärm. Provat inloggat i Restaurangen Test (provpasset borttaget)
- [x] Lediga pass: chefen lägger ut och tar tillbaka ett publicerat pass; provat inloggat som chef. Att en anställd tar passet och notiserna är byggda men inte provade (testverksamheten har ingen anställd med inloggning)
- [x] Presentationsfilmen inlagd på utkast och befintlig startsida (2026-12-13).
- [ ] Länka butiksmärkena när Restaurangbokens appar är godkända (väntar på Apple/Google)
- [x] Nicholas godkänner utkastet som ny startsida (2026-12-14).
- [ ] Mina pass finns bara på svenska – väntar på besked om sidan ska översättas till alla 22 språk

## Stämpelklocka på surfplatta (2026-12-10)
- [x] Diskret länk och frågetecken under projektets QR-kod (webb och app)
- [x] Gemensamt incheckningsflöde med helskärm, vaken skärm där webbläsaren tillåter det och återställning för nästa person
- [x] Två regeltester; inloggat prov av projektlänk, förklaring, helskärm och tomt namnval efter inaktivitet, mobil utan sidledsrullning. Ingen stämpling skapades. Fysisk iPad och skärmlås behöver provas på enheten


## Arbete utan täckning (2026-12-10)
- [x] Entreprenaddagbok: osparad text och bilder sparas löpande i telefonen; Spara utan täckning lägger rapporten i kö och skickar den när täckningen är tillbaka. Provat inloggat i Exempelbygget med avstängt nät: osparad text kom tillbaka efter omladdning, rapporten skickades och låg kvar på servern (provraden borttagen). Bilder ingick inte i provet
- [x] Skyddsrond: checklista, avvikelser och start av ny rond fungerar utan täckning och skickas efteråt; godkännandet kräver täckning. Provat med avstängt nät: rond startad, en punkt OK och en avvikelse sparades i telefonen och skickades (provronden borttagen). Foto på avvikelse ingick inte i provet
- [ ] Skyddsrond för incheckad BAS-U/skyddsombud (utan konto): samma sparande i telefonen är byggt men inte provat (kräver incheckad enhet med rätt roll)
- [ ] Öppna sidorna helt utan täckning på alla tre sajterna (Nicholas val): felet som gjorde att sidorna aldrig sparades är rättat och kontrollerat i ett provbygge; gäller först efter publicering och kan bara provas på den publicerade sajten. Sidan måste ha öppnats en gång med täckning
- [ ] iPhone-appen: sparade sidor fungerar troligen inte i appens webbvy; det som skrivs sparas ändå så länge sidan är öppen – behöver provas på riktig iPhone
- [x] Skyddsrondens gröna bekräftelseruta borttagen enligt Nicholas besked

## Byggliggaren: ny startsida (2026-12-10)
- [x] Utkast på /startsida-utkast: mörk hero med dämpat byggfoto, butiksmärken (utan länk), 60-sekundersfilmen, handbok, två paket (299 kr + valfritt tillägg 229 kr), trygghet och FAQ
- [x] Nicholas godkänner utkastet som ny startsida (2026-12-14).
- [ ] Länka butiksmärkena när apparna är godkända i App Store och Google Play (väntar på Apple/Google)

## Byggliggaren: svar till Apple och publicering (2026-12-10)
- [x] Bytt Apple-/Google-inloggningens webbläsarfönster till helskärm även på iPad.
- [x] 17 regressionstester godkända; Apple och Google öppnar helskärm i simulerat iPad-test. Publicering startad (slutförd driftsättning ännu inte bekräftad).
- [x] Nytt granskningssvar hänvisar till redan inskickad video där ”delete” visas, utan att påstå fysisk iPad-verifiering.
- [ ] Verifiera Apple-inloggningen på fysisk iPad och fullständig kontoradering med separat testkonto (kräver Nicholas enhet och inskickad video).

## Byggliggaren: alla språk för arbetaren och länkar som öppnar appen (2026-12-08)
- [x] Språkbyte: appens inloggning, incheckningssidan, registrering, komplettering av egna uppgifter, påminnelse och arbetsplatsbyte finns på alla 22 språk (tidigare föll allt utom svenska tillbaka på engelska). Provat i mobilvy på polska och arabiska
- [ ] Ännu bara svenska/engelska: godkännandet av arbetsmiljöplanen; bara svenska: skyddsrond utan konto, telefonbok och dokument för arbetare, webbens installationsruta – väntar på Nicholas besked om de ska med
- [ ] Översättningarna är inte granskade av modersmålstalare
- [x] Länkar som öppnar appen är byggda: intyg på webbplatsen, QR-skyltens länk och inloggningsmejlets länk (via /mejl-inlogg), mottagning i appen och förberett appbygge med reservväg
- [ ] Publicera webbplatsen så att intyget ligger ute – väntar på Nicholas besked
- [ ] Därefter: starta nytt appbygge (ändra mobile/BUILD_REQUEST.txt) så att appen får behörigheten för länkarna – kan göras först efter publiceringen
- [ ] Riktig iPhone: kameran mot QR-skylten ska erbjuda appen; inloggningslänken i Mail ska öppna appen inloggad. Inget av detta går att prova härifrån, inte heller att Apple godtar behörigheten i bygget
- [ ] Inloggning i appen med mejllänkens kod är provad med simulerat svar, inte med en riktig länk
- [ ] Senare: knapp "Öppna i appen" när länken ändå hamnar i webbläsaren (t.ex. Gmail), och samma länkar för Android

## Byggliggaren: app och säkerhet (2026-12-07 kväll)
- [x] Appens designstruktur: formulären (person, företag, projektuppgifter, stämpling) är samma som på webben men visas som egen vy med stängknapp; tillbakapil i sidhuvudet; Logga ut under Mitt konto; avstånd till hem-strecket; QR-skylt och rapporter via telefonens delningsruta. Provat i mobilvy; formulären för stämpling och själva delningsrutan är inte provade (kräver riktig iPhone)
- [ ] Publicera så att appens nya utformning når telefonen (appen laddar byggliggaren.com) – väntar på Nicholas besked
- [ ] Förberedda PDF-länkar (dagbok, skyddsrond, arbetsmiljöplanens godkännanden, egenkontroll, kvitton, dokument-zip) går ännu inte via delningsrutan
- [x] Appen: Nytt projekt är en egen sida under det vanliga sidhuvudet med loggan (webben och sparad webbapp behåller rutan). Provat i mobilvy: sidan öppnas, fler uppgifter fälls ut, krysset går tillbaka; inget projekt skapat i provet
- [ ] Nytt appbygge till TestFlight startat 2026-12-07 kväll – resultatet går inte att läsa av härifrån; Nicholas ser det i TestFlight
- [x] Abonnemang, kundportal och uppsägning låsta till projektets ägare; kvitton knyts alltid till ägaren
- [x] Projekt och tillägg kan inte slås på direkt av ett inloggat konto (databasspärr, migrering 0072)
- [x] Formelskydd i CSV-exporterna (timmar, samlad rapport, löneunderlag, kontrollexport)
- [x] Namnet under appikonen: Byggliggaren (App Store-namnet sätts i App Store Connect)
- [x] Ingen sidfot under villkor och integritet i appen
- [ ] Google-inloggning i appen via telefonens webbläsare – byggd; kräver nytt TestFlight-bygge och prov på riktig iPhone
- [ ] Apple-inloggningen ska visa Valverick AB – kräver Nicholas egna Apple-uppgifter i inloggningsinställningarna
- [x] Rutan "Projektet är inte aktiverat" i appen: tunn och i dämpad blågrå (Nicholas val), gemensam med tilläggets besked
- [x] Appen: Arbetsmiljö, Entreprenaddagbok och Skyddsrond syns som vanligt utan tillägg men med låsta, ljusgrå fält och text om att tillägget aktiveras på byggliggaren.com; tilläggets inställningar döljs under Inställningar när tillägget inte är aktiverat

## Byggliggaren: direkta åtgärder enbart i appen (2026-12-07)
Gäller bara appskalet; vanliga webben och sparad webbapp är oförändrade tills Nicholas testat klart riktiga appen.
- [x] Sidhuvudet börjar under telefonens statusrad (logga och ikoner hamnade bakom klockan); fasta rader följer med. Provat i mobilvy med simulerad statusrad, inte på riktig iPhone
- [x] Ingen textmarkering vid långtryck i appen (textfält går fortfarande att markera)
- [x] Aktivering, priser och köp borta i appen: projektlista, projektsida, översikt, Nytt projekt, dagbok, dokument och arbetsmiljöplanens ruta visar neutral text om byggliggaren.com; kassan öppnas inte ens via direktlänk. Provat inloggat; webben har kvar Aktivera
- [x] Publicering begärd 2026-12-07 så att ändringarna når TestFlight-appen (appen laddar byggliggaren.com)
- [x] Återstående köpvägar dolda endast i appen: Kvitton, abonnemangssida, QR-utskriftens aktivering, skyddsrondens säljruta, återaktivering, betalningsbanner, prisnotis och rekommendation. Kvitton, projektsida och skyddsrond kontrollerade i mobilvy
- [ ] [FÖRB-01] Öppna i appen efter webbaktivering – avvaktar tillåtelse att ändra webben och konfiguration av verifierade applänkar; vanlig webb ska förbli orörd under testningen
- [x] [FÖRB-05] Bekräftat arbetsplatsbyte: säkra sessions-/identitetskontroller, idempotent atomisk ut- och incheckning med exakt samma tid; verkligt byte mellan två testprojekt verifierat
- [x] [FÖRB-07] Tillfällig fyrsiffrig kontroll-PIN: projektansvarig skapar, begärande enhet löser in; tio minuter, högst fem försök, engångskod; upplåsning mellan två enheter verifierad
- [x] [FÖRB-08/09] Separata ägartilldelade approller: byggherre läser dagsrapport/väder/godkända protokoll utan personallista; UE-chef ser eget företag och föranmäler personal. Inloggat mobilprov: sparning återläst efter omladdning, annat företag osynligt och återkallad behörighet nekad
- [x] [FÖRB-10] Avvikelsevarning före export i appens timvy med genväg till granskning; befintliga exportspärrar och originalhistorik bevarade. Tolv befintliga analys-/exporttester och elva appregeltester passerar
- [x] [FÖRB-03] Sparade uppgifter i appen: arbetaren kan kryssa i att namn, personnummer, telefon, yrke och företag sparas krypterat i telefonens nyckelförvar; registreringen på nästa arbetsplats fylls då i, med "Glöm mina uppgifter". Provat i mobilvy med simulerad telefon; inte på riktig iPhone. Face ID-spärr ingår inte
- [x] [FÖRB-04] Påminnelse om utcheckning i appen: telefonen visar själv notisen vid projektets tid med knappen "Checka ut"; trycket öppnar appen och checkar ut direkt (telefonen låses upp först). Samma regler som webbens påminnelse, först efter att arbetaren tackat ja. Provat i mobilvy med simulerad telefon; inte på riktig iPhone
- [ ] Riktig iPhone efter nytt TestFlight-bygge: spara/hämta uppgifter, notis vid vald tid och knappen "Checka ut" (även när appen varit helt stängd)
- [ ] Riktig iPhone: statusrad, tangentbord, PIN och arbetsplatsbyte återstår att verifiera efter publicering; webbläsarens mobilprov ersätter inte telefonprov

## Säkerhetsgenomgångens sex allvarliga anmärkningar (2026-12-07)
- [x] Dagboksbilder: den öppna läsregeln för bildlagringen borttagen (migrering 0071); bilder visas via serverns tillfälliga länkar. Provat: spara och visa bild i dagboken fungerar, direkt hämtning nekas även för projektets ägare
- [ ] Övriga fem: förklarade för Nicholas; inget ändras förrän han valt. Förslag: kör om den djupa genomgången för att se vilka som verkligen kvarstår

## Byggliggaren: app etapp 1 och 2
- [x] Appinloggning (sparad app/appskal): "På arbetsplatsen" med grön QR-knapp överst, "Hantera projekt" med Apple, Google, mejllänk och lösenord; inga priser, säljtexter eller installationsknappar. Provad i mobilvy; vanlig webbinloggning oförändrad
- [x] Installationsknappar och -rutor döljs i appläge via en gemensam kontroll (regeltest)
- [x] Kontrollbesök: länk på incheckningssidan, begäran, mejl + notis till ägare och administratörer, upplåsning i 2 timmar, kontrollantens vy med XML/CSV, logg och mobilnummer under Kontroll. Provat mot demoprojektet: låst utan giltig kod, upplåst med kod, annan mobil fortsatt låst, XML nedladdad; testdata borttagen
- [x] BAS-U/skyddsombud: "Starta skyddsrond" efter incheckning och skyddsrond utan konto på /rond; provat start, sparning, borttaget utkast och nekad åtkomst utan incheckning
- [x] Appskal i mobile/ (laddar byggliggaren.com, egen offline-sida, ikon) och GitHub-bygge till TestFlight; iPhone-projektet går att generera
- [ ] Apples logga på knappen "Fortsätt med Apple" – väntar på att Nicholas laddar upp Apples originalfil (knappen visar bara text tills dess)
- [ ] Apple-inloggningen är påslagen men inte provad hela vägen – kräver ett riktigt Apple-konto i publicerad sida/app
- [ ] Kontrollbesökets mejl är inte provat i en riktig inkorg (mejlet spärrades i testet för att inte gå till en adress som kanske saknas); mejltexten har eget test
- [ ] Sms-knappen kräver att mobilnummer läggs in per projekt under Kontroll; inte provad på riktig telefon
- [ ] Godkännande av en hel skyddsrond som incheckad BAS-U är inte provat hela vägen (start, sparning och borttagning är provade)
- [x] TestFlight: byggmaskinen är macos-15-intel (macos-15 och macos-latest fastnade i GitHubs kö); ändra till osignerad arkivering och Apple-signering vid export för att undvika krav på registrerad testtelefon
- [x] TestFlight: uppladdningen gick igenom 2026-12-07 (Intel-Mac, Xcode 26+, molnsignering vid export)
- [ ] Före App Review: dölj priser, aktivering och köp av tillägg i appskalet (visa "Aktiveras via byggliggaren.com")
- [ ] Senare: Google-inloggning och mejllänk inne i appskalet, notiser via Apple, platsbaserade påminnelser, Live Activity, "byt arbetsplats", projektväljare i topplisten, offline-kö för skyddsrond

## Byggliggaren: App Store-förberedelser
- [x] Ikon 1024 × 1024 RGB från befintlig logga, svenska butikstexter inom Apples teckengränser och nedladdningsbart ZIP-underlag; fem filer verifierade och nedladdning svarar 200
- [x] Gemensam webb/app-funktionalitet, Apples regler och kontrollista för riktig iPhone dokumenterade; befintlig inloggningssida fungerar utan sidfel, build OK
- [x] Granskningskontot info@byggliggaren.com skapat utan superadminroll; demoprojektet Exempelbygget – Appgranskning upplagt med påhittade företag, personer, stämplingar, två dagsrapporter och en godkänd skyddsrond; kontrollerat inloggat på mobil (projektlista, översikt, dagbokens sparade rapporter, skyddsrondens PDF)
- [x] Radera konto i appen (Mitt konto i sidhuvudet): konton utan egna projekt raderas efter bekräftelse; konton som äger projekt stoppas, och databasen vägrar ta bort ett konto som äger projekt så att stämplingar och uppgifter för Skatteverket aldrig följer med
- [ ] Radera konto: hela flödet inloggat (radering av ett riktigt testkonto) är inte provat – kräver ett inloggat testkonto
- [x] Lösenordsinloggning: diskret länk på Byggliggarens inloggningssida och valfritt lösenord under Mitt konto; inget lösenord i koden
- [ ] Granskningskontots lösenord: Nicholas loggar in med info@byggliggaren.com via mejllänk och väljer lösenord under Mitt konto – kräver publicering och hans inkorg; lösenordsinloggning med ett riktigt konto är inte provad
- [ ] iOS-paketering, TestFlight och App Store-publicering – kräver Apple Developer-konto och separat Mac/Xcode-miljö

## Skyddsrond: kompakt överdel och datumspärr
- [x] Kompaktare datum, ansvarig och skyddsombud med bibehållna namnförslag
- [x] Förhindra bakdatering av nya skyddsronder i datumfältet och vid sparning; redan sparade äldre datum bevaras
- [x] 16 tester passerar; inloggad mobil/dator: kompakt överdel, namnförslag kvar, ingen sidledsrullning och tidigare datum avvisas utan sparning

## Påminnelser, notiser, genvägar, vibration och ringlista
- [x] Påminnelse om utcheckning: på som standard, av/på och tid per projekt under Inställningar → Stämpelklocka; går bara till den som står kvar som incheckad och själv tackat ja på incheckningssidan (22 språk)
- [x] Klockan i sidhuvudet: inbjudningar, ändrat schema, godkända timmar, föreslagna uppgifter och kvar incheckade; en sajts notiser visas aldrig på en annan
- [x] Genvägar på appikonen (Stämpla, QR-kod, Egenkontroll) och vibration vid sparad stämpling
- [x] Ring upp i Utskick & uppföljning: fått mejl, minst 1 minut på sajten och klickat runt, med telefonnummer
- [x] 20 regeltester + 70 befintliga; inloggad kontroll av inställningen, klockan (mobil/dator, båda sajterna), genvägarna och fliken Ring upp; påminnelsekörningen provad mot testprojektet utan dubbletter; testdata borttagen
- [ ] Notisen i en riktig telefon och vibrationen är inte provade – kräver publicering och en mobil; iPhone får notiser först när sidan ligger på hemskärmen
- [ ] Ringlistan fylls först av mejl som går ut efter publicering (tidigare mejl saknar märkt länk)
- [x] Integritetspolicyn beskriver notisadresser, kopplingen mellan mejllänk och besök samt besöksstatistiken

## Automatiska momskonton för återkommande bokningar
- [x] Läs tidigare bokningar utan ändringar; välj omvänd moms från mallens konton och erbjud tidigare kostnadsbokningar som snabbval (inklusive Google)
- [x] 19 regeltester; inloggad Lovable 167,24 kr och Google 5 108,07 kr väljer automatiskt omvänd moms med 2614/2615 och balanserar; inga sidfel och build OK. Ingen bokning sparad eller ändrad.

## Återkommande kostnader i bokföringen
- [x] Belopp draget från konto och betalningsdatum, befintliga kostnadsmallar, valbar moms och redigerbart konteringsförslag; kvitto via befintlig uppladdning
- [x] 15 regeltester och inloggad kontroll med verkliga mallar: 1 250 kr med svensk moms, 1 000 kr med omvänd moms, datum och bilageval; ingen testbokning sparad i skarp bokföring. Automatisk kvittotolkning ingår inte.

## Restaurangboken: snabbare egenkontroll och kontrasterande nederlist
- [x] Snabbval för uppmätt temperatur, manuell inmatning, signerade raders färgstatus och framsteg; extra kontrollpunkter, tidpunkter och signering bevarade
- [x] Mörk fast mobilnederlist med ljus text och tydlig startknapp; andra varumärken oförändrade
- [x] 20 regeltester; inloggad extra testkyl +4, snabbval, manuell +3,7, avvikelsespärr och signering återläst efter omladdning; mobil/dator utan sidfel eller sidledsrullning, mörk nederlist kontrollerad. Testpunkten arkiverad med spårbar testlogg; personalens enhetsflöde ej provat på nytt

## Restaurangbokens prissida
- [x] Byggliggarens upplägg med bild och pris i två spalter, tre inkluderade delar, inga extraavgifter och korta prisfrågor; befintligt pris och andra sajter oförändrade
- [x] Mobil/dator: appbild, pris, egenkontrollslänk och start till login fungerar utan sidfel eller sidledsrullning; 11 innehållstester passerar, build OK

## Restaurangboken: tydligare startsida och kort start av ny verksamhet
- [x] Startsidan: en knapp, riktig appbild (incheckning och egenkontroll med exempelnamn), tre jämställda delar, prisruta med handbok; ortsraden, kundexemplet, appknappen och den långa textdelen borttagna, länkarna till ämnessidorna kvar
- [x] Ny verksamhet: bara namnet syns först, övrigt under "Fler uppgifter", rutan öppnas själv för konto utan verksamhet; Pizzaregistret orört
- [ ] Villkorsrutan är förkryssad som på Byggliggaren – väntar på Nicholas svar
- [ ] Riktig bild av schemat saknas på startsidan (testrestaurangen har inga pass att visa)

## Egenkontroll i Restaurangboken (ingår i 849 kr)
- [x] Kontrollpunkter med grundmall, egna punkter (t.ex. fler kylar), temperaturlogg, rutiner, avvikelse med obligatorisk åtgärd, signering med ett klick, frågetecken med krav och råd, månadsöversikt och PDF vid inspektion; kan stängas av under Funktioner
- [x] Ansvar för egenkontrollen kan läggas på ett pass i schemat; incheckad personal öppnar egenkontrollen från incheckningssidan
- [x] Startsida, ny sida /egenkontroll-restaurang, vanliga frågor, sitemap, AI-fakta och annonstexter i koden; 15 regeltester + textspärrar passerar
- [x] Inloggad mobilkontroll på testrestaurangen: mall, frågetecken, avvikelse kräver åtgärd, signering återläst efter omladdning, extra kyl, PDF nedladdad och läst, pass med ansvar sparat; provdata borttagen
- [ ] Personalens signering på egen mobil är inte provad hela vägen (kräver riktig incheckning på enheten); endast spärren utan incheckning är kontrollerad
- [ ] Publicera; därefter lägga in egenkontroll i Google Ads (sökord och annonser pekar på /egenkontroll-restaurang, som inte finns live före publicering) och skicka in sitemap
- [ ] Användarhandboken (PDF) beskriver ännu inte egenkontrollen

## Entreprenaddagbok: diskret väder från en station
- [x] Kort väderrad i app och PDF med endast närmaste stationens uppgifter och stationsnamn inom parentes; sparade rapporter bevaras
- [x] 11 tester passerar; inloggad Kålroten visar endast närmaste stationens uppgifter, mobil utan sidledsrullning; riktig PDF nedladdad med korrekt negativa temperaturer och utan längre stationsförklaringar
- [x] Byggliggarens logga uppe till vänster i nedladdad rapport, visuellt kontrollerad; inga sidfel

## Superadmin: synlig meny och besök som startsida
- [x] Visa hela menyn direkt på mobil och dator; öppna besökssidan som standard och behåll projektlistan som eget menyval
- [x] Inloggad kontroll på mobil och dator: /admin öppnar Besökare, alla 22 menyval syns utan menyknapp, Projekt öppnar projektlistan; inget sidfel eller sidledsrullning. Ett regeltest passerar; build OK

## Registrering efter sparat projekt och tydlig QR-incheckning
- [x] Flytta Google Ads-signalen Registrering från inloggningsklick till första sparade egna projektet; behåll köp, samtycke, budget och övriga varumärken
- [x] Visa QR-incheckning direkt på Byggliggarens inloggningssida utan extra steg för projektkunden
- [x] 15 regeltester; inloggat testprojekt sparat och återläst med exakt en Registrering och inget köp, testprojekt borttaget. Mobil/dator: mejlinloggning ger endast login_intent och QR-knappen öppnar kameravyn utan extra val
- [ ] Publicera och verifiera Google-mottagning (testsignaler fångade lokalt, ingen tillskriven Ads-konvertering verifierad)

## Enkel entreprenaddagbok och byggherredelning
- [x] SMHI-observationer per datum med station, avstånd och upplysning om ofullständig dag; månadskalender och tre bilder
- [x] Frivilliga hopfällda fält för hinder, tillbud, beställarinstruktioner/ÄTA och leveranser; närvarande namn visas bara internt
- [x] Återkallelig löpande läsdelning via dagbokens inställningar; byggherren ser företag och antal, inga namn eller personnummer; tillbud delas bara vid aktivt val
- [x] Saklig AB 04/ABT 06-text, startsidelyft, egen sida /entreprenaddagbok, vanliga frågor, sitemap och AI-fakta; tydligt valfritt tillägg 229 kr/mån
- [x] 20 regeltester passerar; inloggat sparad och återläst rapport med alla fält och tre bilder, PDF hämtad, delning läst utloggad och nekad efter avslut, mobil utan sidledsrullning; testuppgifter borttagna
- [ ] Publicera (väntar på publiceringsbesked); arkivväder äldre än ca fyra månader ej provat mot riktig data

## Gemensamt tillägg med entreprenaddagbok
- [x] Dagliga rapporter med arbeten, hinder, tre komprimerade bilder, sparad närvarosammanställning, valfri SMHI-prognos och PDF; projektägare/accepterade admins skriver, läsare läser, gemensam retention
- [x] Nytt tilläggspris 229 kr/mån exkl. moms i test och live; återläst befintligt liveabonnemang kvar på 149 kr. Nya försäljningspriser ändrar aldrig befintliga abonnemang
- [x] Riktig inloggad sparning → återläsning av text/bild → PDF hämtad; dator/mobil utan sidfel eller sidledsrullning. Testkassa öppnad med 14 dagars provperiod och 286,25 kr inkl. moms, inget köp genomfört. 55 regeltester passerar; testuppgifter borttagna
- [ ] Publicera dagboken (väntar på publiceringsbesked); ny skarp kundbetalning ännu inte genomförd

## Topprad vid uppscrollning
- [x] Återvisa toppraden i projektadmin och superadmin vid uppscrollning; projektflikar följer under loggan
- [x] Inloggad mobilkontroll: toppen återkommer i projekt och superadmin, projektflikar ligger under loggan, öppnad adminmeny kvar. Dator: superadminscroll verifierad, kort projektvy ryms utan scroll. Tre scrolltester passerar; build OK

## Mätning av skapat projekt och betalning (Byggliggaren)
- [x] Skicka skapat projekt och betald aktivering till Google; förkryssa villkorsrutan i Byggliggarens projektformulär
- [x] Nio mättester passerar (belopp 373,75 kr, en gång per faktura, ingen gratisstart, inga andra varumärken)
- [ ] Publicera, sedan slå på köp som mål i Google Ads när första köpet syns (väntar på publiceringsbesked)

## Enklare Arbetsmiljö & Dokument
- [x] Samla arbetsmiljöplan, uppladdning, kravbrytare och godkännanden utan underflikar; kompakta dokumentrader och kortare aktiveringsvy
- [x] Inloggad riktig dokumentvy på mobil/dator, godkännanderapport och Word-mall nedladdade, detaljer öppnade; inaktiv vy testad med tillfälligt visningssvar utan abonnemangsändring. 16 godkännande-/uppsägningstester passerar, inga sidfel eller sidledsrullning; build OK
- [ ] Publicera (väntar på uttryckligt publiceringsbesked)

## Dokumenttillägget följer projektets uppsägning
- [x] Koppla manuell uppsägning, slutdatum och avslut via betalportalen till tillägget; behåll separat uppsägning och 30 dagars nedladdning
- [x] Sju tester för båda/separata uppsägningar, fel/återförsök, Stripe-perioder och 30 dagars nedladdning passerar; inloggad dialog med tillfälligt visat tillägg kontrollerad på mobil/dator utan sidfel eller sidledsrullning; build OK
- [ ] Verifiera verklig uppsägning och återläst Stripe-status efter publicering (inget kundabonnemang avslutat under kontrollen)
- [ ] Publicera (väntar på uttryckligt publiceringsbesked)

## Organisationsnummer först vid företagsredigering
- [x] Visa organisationsnummer före företagsnamn i Byggliggarens ”Redigera företag”; hämta namn från befintligt företagsregister och behåll direkt redigering
- [x] Verklig SCB-hämtning, egen namnändring, sparning och återläsning kontrollerade inloggat på mobil/dator; testföretag återställt. 24 register-/kvalitetstester passerar; övriga varumärken oförändrade

## Diskret företagsstatus
- [x] Ersätt långa statusrader per företag med grön bock utan anmärkningar och rött kryss vid anmärkning; behåll registeruppgifter åtkomliga och skilj okänd status från kontrollerad
- [x] Inloggad grön/grå status och trycköppnade detaljer kontrollerade på mobil/dator; rött kryss och anmärkning verifierade med tillfälligt fångat testsvar utan databasändring. Inga sidfel eller sidledsrullning; build OK
- [ ] Publicera företagsformulär och statusmarkeringar (väntar på uttryckligt publiceringsbesked)

## Avskalad ID-skanning
- [x] Förenkla Byggliggarens och Restaurangbokens befintliga skanningsfönster med kort text, hörnmarkörer och tydligt manuellt alternativ; kamera, avläsning och andra varumärken bevaras
- [x] Inloggad automatisk kameraavläsning och fotoavläsning med påhittat kort för över korrekta, redigerbara uppgifter till befintliga person-/personalformulär; manuell ifyllnad, nekad kamera, oläsbart kort, omtag, tangentbordsfokus och mobil/dator kontrollerade utan sidfel. Sex avläsningstester passerar och build OK; ingen personal sparad. Fysisk iPhone/Safari ej provad.
- [ ] Publicera (väntar på uttryckligt publiceringsbesked)

## Sakligare prisspråk på Byggliggaren
- [x] Ersätt billig/billigt/billigare med prisvärd, fast pris eller saklig text på berörda sidor och i statiska bloggartiklar; priser och övriga varumärken oförändrade
- [x] Sju berörda sidor/guider kontrollerade på mobil och dator: ingen billig-formulering i visad text eller sökuppgifter, pris 299 kr kvar och prislänken fungerar; inga sidfel, 50 befintliga tester passerar och build OK

## Företagsuppgifter på äldre byggprojekt
- [x] Separata namn och org.nr för byggherre och huvudentreprenör, även i äldre projekt; befintliga värden bevaras
- [x] Kvalitetskontroll flaggar saknade uppgifter utan att blockera start eller stämpling; SCB-namn kan ändras
- [x] Äldre testprojekt sparat med tomma fält; SCB-hämtning och egna namn sparade/återlästa; fyra flaggor försvann efter komplettering. Mobil/dator utan sidfel, testprojekt återställt; 22 kvalitets- och exporttester passerar

## Enkel projektstart utan kravförklaringar
- [x] Ta bort SKV-kravförklaring och registreringsuppmaning ur byggformuläret; behåll frivilliga uppgifter och SCB-hämtning
- [x] Inloggad mobilkontroll: formuläret godtar tomma företags-/projektuppgifter, SKV-kravtext borttagen; inga projekt skapade eller mejl skickade

## Tydliga företagsuppgifter i Nytt projekt
- [x] Särskilj byggherre från huvudentreprenörens organisationsnummer och förklara SCB-hämtning med direkt redigerbart namn
- [x] Förklara vad personalliggaren ska innehålla och att SKV ID hör till byggarbetsplatsen; befintliga obligatoriska fält och kopieringsregler oförändrade
- [x] Inloggad mobil-/datorkontroll: SCB fyllde företagsnamnet, egen ändring låg kvar och inga sidfel; kopieringsregler oförändrade

## Diskret projektmeny på alla tre sajter
- [x] Tonad huvudflikrad som ligger kvar vid scroll; diskretare underflikar, oförändrade sajtval och funktioner
- [x] Kontrollerat inloggat på alla tre sajter på mobil och dator: 44 px menyband, fast vid mobilscroll, fungerande sidbyte, ingen sidledsrullning eller sidfel; build OK

## Tydligare projektstart
- [x] Flytta kvalitetskontrollen sist i Byggliggarens projektöversikt och lyft QR-skylten
- [x] Trestegsstart före första stämplingen; inloggad dator-/mobilkontroll, projektformulär, personalvy och QR-utskrift kontrollerade; sex kvalitetsregeltester passerar
- [ ] Publicera (väntar på uttryckligt publiceringsbesked)

## Senaste kompletteringspåminnelse
- [x] Spara senaste faktiskt visade påminnelse säkert och visa kursiv notis med svenskt datum under personen i projektadmin; tidigare datum gissas inte
- [x] Verifierat verklig incheckning → visad påminnelse → Senare → utcheckning → projektägarens kursiva datumrad på mobil/dator; 18 tester passerar och build OK
- [ ] Publicera nya påminnelsenotiser (väntar på uttryckligt publiceringsbesked)

## Komplettering och kvalitetskontroll
- [x] Visa säker kompletteringsruta efter incheckning utan att läsa ut personnummer; projektadmin godkänner föreslagna ändringar
- [x] Kvalitetskontroll över personer, företag och projekt i projektadmin, endast Byggliggaren
- [x] 13 tester passerar inklusive verkliga åtkomsträttigheter; incheckning → komplettering → projektägarens godkännande → sparad identitet återläst i personformulär. Dator/mobil kontrollerade utan sidfel eller sidledsrullning. Tillfälliga testpersoner borttagna.
- [ ] Publicera komplettering och kvalitetskontroll (väntar på uttryckligt publiceringsbesked)

## Godkännande av arbetsmiljöplan
- [x] Lägg till valbar spärr i projektadmin för Byggliggarens dokumenttillägg (korrigerat önskemål)
- [x] Visa planlänk och kräv sparat godkännande före incheckning, med fortsatt skydd för övriga dokument
- [x] Visa arbetare och godkännandetid i projektadmin; 31 tester passerar, planbyte kräver nytt godkännande, nästa besök utan planbyte går direkt. Inloggad projektadmin och arbetare genom hela flödet, historik på mobil/dator utan överflöde; build OK. Testprojekt återställt inaktivt utan tillägg/spärr; tydligt märkt testhistorik bevarad.
- [ ] Publicera kodändringar (väntar på uttryckligt publiceringsbesked)

## Veckoaktivering i Byggliggarens superadmin
- [x] Lägg till kostnadsfri sjudagarsaktivering i båda projektlistorna med befintlig adminbehörighet och spärr för andra varumärken
- [x] Fem regeltester passerar; inloggad sjudagarsaktivering återläst med korrekt slutdatum, testprojektets tidigare fria åtkomst återställd; build OK
- [ ] Publicera veckaktivering (väntar på uttryckligt publiceringsbesked)

## Gemensam start för Pizzaregistret och Restaurangboken
- [x] Samma e-post-/Google-upplägg i mobilens bottenlist och förenklad inloggningssida, med egna färger, verksamhetstexter och gratis första månad
- [x] Mobil/dator, QR-val och e-postbekräftelse/återställning kontrollerade för alla tre sajter utan sidfel/horisontell rullning; 8 tester passerar och build OK. Mejlanrop fångat för callbackkontroll, inget mejl skickat och ny Google-inloggning ej genomförd
- [x] Rapporterad dispatcher-krasch kunde inte återskapas med aktuell sida; routerfångade fel går direkt till befintlig engångsåterhämtning innan felvyn behöver köra hooks. 10 feltester och nya mobil-/datorkontroller passerar, build OK
- [ ] Publicera på uttryckligt besked; verklig mejlleverans och ny Google-inloggning kvar att verifiera

## Byggliggaren utan konkurrentjämförelser
- [x] Ta bort publika leverantörsjämförelser och marknadsrankningar, inklusive AI-information och blogg; gamla jämförelsesidor hänvisar till funktioner
- [x] Spärra konkurrentnamn i sökord, generering, manuell publicering och publika bloggläsningar; databasregel skyddar äldre publicering och 15 automatiska bygginlägg är dolda
- [x] Sex regeltester, verklig AI-granskning (egna fakta tillåtna, okänt konkurrentnamn nekat), databasens publicerings-/sökordsspärr och offentlig blogg/sidkarta kontrollerade; 144 sidor granskade och sista appsidesjämförelsen borttagen; build OK, inga sidfel; övriga varumärken oförändrade
- [ ] Publicera kodändringar (väntar på uttryckligt publiceringsbesked)

## Månadsekonomi i superadmin
- [x] Månadsstaplar och årsval i Analytics från gemensam bokföring; BAS 3–7 exklusive moms och finansiella poster, ej bokförda betalningar blandas inte in
- [x] Fyra beräkningstester passerar; autentiserad adminroll och RLS krävs, riktiga bokförda belopp och årsbyte kontrollerade inloggad, dator/mobil utan sidfel eller sidledsrullning; build OK

## Säkerhetsåtgärder 1 november
- [x] Endast valda fynd för expire-projects och send-renewal-reminders verifierade: befintligt engångsbiljettskydd nekar obehöriga i preview och live; 14 nya regressionstester passerar, dagens skarpa jobb har förbrukat giltiga biljetter och databasbehörigheter/RLS är kontrollerade
- [x] Testinloggningsgenväg borttagen och exponerat testlösenord bytt; schemalagda jobb använder projektspecifika engångsbiljetter med oförändrade tider
- [x] Telefonbok och arbetardokument kräver aktiv incheckning på aktuell enhet; projektets vanliga QR-incheckning behålls
- [x] Interna trigger-/mejlfunktioner och schemaläggare spärrade för anon/vanliga konton; avsedda användar-RPC behåller autentiserad åtkomst
- [x] 27 tester passerar; tio jobb nekar obehöriga anrop, giltig/felväg/utgången/återspelad biljett kontrollerad; verklig Test Projekt In→telefonbok/dokument→Ut verifierad inklusive nekad annan enhet; inloggad admin fungerar via vanlig navigering; build OK, basic scan utan fynd
- [ ] Publicera säkerhetsändringarna och verifiera nästa skarpa schemalagda körning; livejobb utfärdar redan biljetter, men publicerad kod återstår

## Fastighetsbolagens landningssida
- [x] Egen renoveringsbild, neutral /fastighetsbolag-länk och permanent hänvisning med bevarad mejlspårning från gammal länk, luftigare innehåll och orange bockar
- [x] En enda synlig projektstart på mobil respektive dator; bild laddar, ingen sidledsrullning eller sidfel och gammal mejllänk går rätt; inga kundmejl eller registreringar skickade

## Automatisk projektstartpåminnelse
- [x] Påminn projektägaren kl. 14 svensk tid dagen före start endast om byggprojektet är oaktiverat; projektbundna engångsbiljetter och atomisk aktiveringskontroll motverkar dubbla mejl
- [x] Tio datum-/regeltester passerar; obehöriga försök ger 401, mejlet renderat, schemaläggning och Gits oaktiverade start 2 november återlästa; inga kundmejl skickade
- [ ] Publicera före skarpa utskick (väntar på publiceringsbesked)

## Byggliggarens väg till projektstart
- [x] Förenkla inloggningssidan med tydlig registrering och diskret, tillgänglig QR-skanning
- [x] Direkt Google-/e-poststart på kravsidan och positiva testresultat; övriga varumärken oförändrade
- [x] Mobil/dator, QR-val, positiva testresultat/återställning och systersajters login kontrollerade utan sidfel; nio tester passerar, build OK; faktisk testinloggning visar aktivt Test Projekt
- [ ] Publicera på uttryckligt besked; ny Google-inloggning och leverans av mejllänk från direktstart ej genomförda (inga mejl skickade)

## Kompletta kontrollrapporter
- [x] Företag, organisationsnummer, personidentifiering, projektuppgifter, komplett bläddringsbar stämplingshistorik och rättelselogg i kontrollvy och CSV/PDF; inga nya påminnelser om tomma fält, även historikexporter använder samma kompletta underlag
- [x] Inloggad Test1-kontroll: CSV hämtad och PDF-utskrift genererad med projekt, originalvärden och åtta rättelser/tillägg; mobil utan sidledsrullning och inga sidfel; samlad avidentifierad rapport och SKV-XML oförändrade

## Incheckningssidans utformning
- [x] Kompakt överdel, mindre projektrubrik och liten språkväljare; enhetliga hörn utan att ändra In/Ut-logiken, färgerna eller tryckkänslan
- [x] Testprojekt fordonsservice kontrollerat på mobil och dator: språkval, namnval och appdialog fungerar, ingen sidledsrullning eller sidfel; båda knapparna 80 px höga med oförändrade färger/skuggor, 16 regeltester passerar och build OK

## Samlad rapport som PDF
- [x] PDF per dag och per timme med projekt, period, företag och varning för olösta pass utan personuppgifter
- [x] Båda PDF-knapparna nedladdade i inloggat Test1; giltiga A4-filer, sidornas innehåll visuellt granskat utan överlapp eller klippning; två beräkningstester passerar

## Avvikande pass per projekt
- [x] Begränsa justeringar, kompletteringar och granskningar till projektägaren och accepterade projektadministratörer; ingen separat superadmin-genväg
- [x] Projektrapport för avvikande pass med spårbara manuella rättelser och bevarade original
- [x] Kontrollera Skatteverkets krav, projektbehörighet, kontrollvy och konsekvens i tidsrapporter/export; ingen automatisk midnattskapning, gemensam passanalys och fullständiga paginerade kontrolluttag
- [x] Testa rättelse och återläsning inklusive historik och otillåten åtkomst; 16 regel/exporttester och ett integrerat behörighetstest passerar; separat TEST-person rättad till 8 h, logg och kontrollvy återlästa, granskning sparad, mobil/dator utan sidfel
- [ ] Publicera och verifiera på riktiga sajter (väntar på publiceringsbesked); faktisk kontroll hos Skatteverket är inte genomförd och ingen juridisk garanti lämnas

## Oskars incheckningsproblem
- [x] Timberäkningen behåller första incheckningen – en dubbel "In" är verkningslös (Oskars 5 okt och ca 30 andra personer rättas automatiskt i rapporten, ingen sparad data rörs)
- [x] Dubbeltryck ger textmeddelande "Du är redan incheckad/utcheckad" i stället för en ny stämpling (alla 22 språk, sv/en översatta, övriga engelsk reservtext)
- [x] Grön bock visas först när servern bekräftat sparningen – aldrig i förväg
- [x] Fyra nya timtester passerar, build OK
- [ ] Publicera rättningen (väntar på publiceringsbesked)

## Uppladdade fel 27 oktober
- [x] Filtrera bekräftat injicerad ethereum-tilldelning med inline-stack; behåll sajtens React- och routingfel
- [x] Ersatt manuell lazyRouteComponent med React.lazy och delad förladdning: bibliotekets villkorliga React.use gav startsidans återkommande varning; utseende och innehåll behålls
- [x] Åtta tester godkända; alla tre startsidor, login och språkval fungerar; inloggad fellogg visar inte ethereum-felet men behåller React/routeId-fel; build OK
- [x] Kontrollerat berörda Byggliggaren-sidor lokalt och publicerat utan reproducerbara sidkrascher; framtida console.error behåller även felstack när första argumentet är text
- [ ] React #418/#422/#520 och routeId/Seroval: inga säkert reproducerbara orsaker i kontrollerna; behåll tills ny fullständig stack eller reproduktion finns
- [ ] Publicera och verifiera rättning/filtrering på publika sajter (väntar på publiceringsbesked)

## Besöksstatistikens klick och tid
- [x] Hela periodens besök, händelser och registreringar hämtas sidvis med stabil ordning; tidigare 34 klick visas som de 83 som finns registrerade
- [x] Synlig besökstid mäts även på sista sidan med checkpoints som inte dubbelräknas; äldre uppskattningar markeras ≈ och långa glapp exkluderas; klick skickas med keepalive vid navigering
- [x] 14 regeltester passerar och build OK; inloggad översikt med 100 rader, 83 klick och nya verkligt insamlade testsidbyten /pris → /login visar 1 klick och uppmätt tid i detaljer; mobil utan sidledsrullning
- [ ] Publicera för att nya besökares synliga tid ska mätas på de publika sajterna (väntar på publiceringsbesked); äldre faktisk lästid kan inte återskapas

## Snabbare startsidor utan ändrad upplevelse
- [x] Separerat startsidornas innehåll, sökuppgifter och gemensamma menyer; vald startsida förladdas för oförändrat serverrenderat innehåll
- [x] Pizzans 404-länkar laddas separat; guide- och sidhuvuden importerar inte längre hela startsidor
- [x] Oförändrat sidinnehåll (förutom roterande ort), serverrendering och meny → pris → startsida → login kontrollerade för alla tre sajter; inga sidfel, 13 tester passerar, build OK; faktisk publicerad hastighetsvinst ännu inte mätt
- [ ] Mät publicerad laddning efter publicering (väntar på publiceringsbesked)

## Felloggens granskning
- [x] Granskat felloggen: verkliga React-, routing- och serialiseringsfel behålls; nekad kamerabehörighet och bekräftat injicerade verktygsfel filtreras
- [x] Gemensamt filter vid klientrapportering, servermottagning och adminvisning; historiken raderas inte
- [x] Rättat ogiltigt nästlat stycke på Pizzaregistrets startsida som reproducerade React #418 live; startsidan laddar nu utan fel med pizzadomän i lokal kontroll
- [x] Nio tester godkända, inloggad fellogg visar routingfel men inte kameranekanden/verktygsfel; offentlig och inloggad inloggningssida utan krasch; build OK
- [ ] Verifiera rättning och filtrering live efter publicering (väntar på publiceringsbesked)
- [ ] Äldre routeId-, Invariant- och Seroval-fel: inte reproducerbara i kontrollerna, behålls öppna tills nytt fullständigt felunderlag eller reproduktion finns; historiska kodpaket är inte längre tillgängliga

## Besöksstatistikens överblick
- [x] Klick och tid direkt i mobilöversikten, bokstavskvadrater i befintliga sajtfärger och högst senaste 100 rader; inloggad mobil-/datorkontroll med verkliga besök, detaljer öppnas/stängs, åtta tester passerar och build OK
- [x] Kompakt besökslista utan dubbla anonymnamn, med detaljer öppningsbara per besökare
- [x] Inloggad lista med 383 besökare kontrollerad på stor och liten skärm; detaljer öppnas och stängs, ingen mobil sidledsrullning

## Byggliggarens Google-mätning
- [x] Reproducera utebliven Google-trafik på publicerad inloggningssida efter cookie-godkännande; arrayformatet ignoreras, Arguments-formatet startar utgående trafik
- [x] Rätta kommandokön; fem tester passerar och Google-knappen skickar registreringssignalen med godkända cookies, inga Google-anrop med nekade cookies; Google svarar 204 och build OK (testsignaler, inte kundregistreringar)
- [ ] Publicera och verifiera mottagning i Google Analytics/Ads (kräver publiceringsbesked och mottagningskontroll; budget och kampanjer lämnas oförändrade)

## Identifierade besökare
- [x] Jerkers registrering kl. 12.25 visas utan kopplad besökshistorik under Alla sajter; sju regeltester och inloggad kontroll godkända, build OK (live kräver publicering)
- [x] Koppling uppdateras efter inloggning med verifierad kontoidentitet; registrerade utan projekt behålls och alla besök visas som standard
- [x] Åtta tester godkända; inloggad statistik visar identifierade besökare med e-post och öppningsbar besökshistorik; build OK
- [ ] Publicera och verifiera nästa verkliga registrering/inloggning på sajterna (väntar på publicering)

## Kupongkampanjer per sajt
- [x] Begränsa SPARA20 till Byggliggaren och lägg till sajtval per kupong i superadmin
- [x] Nio regeltester godkända; sparat sajtval verifierat i admin och databasen, SPARA20 visas endast på Byggliggaren i förhandsvisningen
- [ ] Publicera sajtfiltreringen (väntar på publiceringsbesked)

## Restaurangbokens innehållsgranskning
- [x] Sökordsnära startsida, mindre upprepning och tydliga Skatteverket-källor utan påhittade omdömen
- [x] Tre ämnessidor och kontakt, interna länkar samt restaurangens sitemap
- [x] Fem redaktionella guider över 400 ord i befintlig blogg, med synlig avsändare; automatisk blogg oförändrad
- [x] Verifierat SoftwareApplication 849 SEK, befintlig FAQPage och Organization, titlar högst 60 tecken och beskrivningar högst 160 tecken
- [x] Provat ämnessidor, blogg till guide till kontakt, mobilmeny och delningsbild; 15 tester passerar, systersajternas startsidor och sitemaps separata
- [ ] Liveändringar kräver nästa publicering; Search Console och PageSpeed-mätningar ej verifierade i denna åtgärd

## Restaurangbokens namn och länkförhandsvisning
- [x] Kontrollerat offentliga namn, sitemap och robots utan att ändra intern varumärkesidentifierare
- [x] Ny delningsbild med uppladdad Restaurangboken-logga; rätt namn och en bild verifierade i webbläsare och sökmotorernas sidinnehåll på startsida, Funktion, Pris, login och blogg
- [ ] Publicera ändringarna (väntar på publiceringsbesked)

## Aktiverings- och betalningsnotiser till Nicholas
- [x] Första positiva betalningen ger brandmärkt notis till Nicholas på alla tre vertikaler; gratisstart märks separat
- [x] 21 regeltester passerar och alla tre mejl förhandsrenderade; mottagaren är inte spärrad och mejlhanteringen är aktiv
- [ ] Publicera och verifiera mottagen notis vid nästa verkliga första betalning (väntar på publicering och kundbetalning)

## Restaurangbokens livebetalning och fakturor
- [x] Kontrollera liveanslutning och öppna verklig Stripe live-ruta: gratisperiod följd av 1 061,25 kr/mån inklusive moms
- [x] Kontrollera gemensam A-nummerserie i databasen och uppladdad Restaurangboken-logga i genererad PDF
- [x] Rätta moms, gratisperiodens fabricerade kvitto och fel varumärke i betalhändelser; 26 tester passerar
- [ ] Publicera rättningarna och verifiera slutförd gratisstart samt första verkliga faktura (kräver publicering och kundens kortbekräftelse; inget köp genomfört)

## Menyer på alla tre sajter
- [x] Använd samma professionella dropdown på Byggliggaren och Pizzaregistret, utan vänsterikoner på alla tre sajter
- [x] Kontrollera menyerna i förhandsvisningen

## Restaurangbokens logga och menyer
- [x] Använd uppladdad logga offentligt och inloggad
- [x] Gör symbolen till startanimation och flik-/appikon
- [x] Förfina Restaurangbokens dropdown och kontrollera mobil samt inloggad vy

## Restaurangbokens personalflöde
- [x] Förenkla mobilformulär för verksamhet och personal; återanvänd verksamhetens företag
- [x] Ta bort byggfält, behåll telefonbok och döp fliken till Personal
- [x] Valbar schemaläggning (standard på), med tidrapportering även utan schema
- [x] Valbar e-post till berörd personal vid schemapublicering
- [x] Testa regler och inloggat mobilflöde; lämna övriga sajter oförändrade
- [ ] Verifiera mottaget schemamejl efter publicering med ett riktigt personalpass (inget mejl skickat under testen)

## Restaurangbokens inloggning
- [x] Kontrollera mejllänk och session med riktig inloggning
- [x] Låt Restaurangbokens mejllänk återvända till inloggningssidan före verksamhetslistan
- [x] Visa återhämtning för förbrukade länkar och testa att andra sajters länkar är oförändrade
- [ ] Publicera rättningen och prova en ny mejllänk på restaurangboken.se (väntar på publicering)

## Pågående: Tredje vertikalen personalloggen.se
- [x] Varumärkesdetektion: personalloggen.se → brand "personalloggen" i site-brand.ts
- [x] Tema: .theme-loggen med briefens färger (salvia #788873, benvit #F7F5EF, oliv #343D31, sand #E9E3D7, gul #E6D99B) + Manrope/Inter via link
- [x] Logotyp: ordmärke "personalloggen.se" + appikon (loggbok/checklista, salviagrön)
- [x] Landingssida (hero, FAQ, pris 699 kr/mån, första månaden gratis) + Funktion + Pris-sidor
- [x] Favicons, manifest, og-bild, splash/laddningslogo, felsida
- [x] E-post: loggen-brand.server.ts + mallar loggen-free-start / loggen-payment-receipt
- [x] Betalflöde: Stripe-produkt personalloggen_verksamhet_monthly (699 kr/mån), gratismånad, webhook site_brand "personalloggen", kvitto-PDF med loggenlogga
- [x] Schema/tidrapportering: tabell shifts + sida /projects/$id/schema (veckovy, pass, schemalagt vs arbetat)
- [x] Admin: sajtfilter + Vertikal-kolumn visar Personalloggen
- [x] gtag: ingen Byggliggaren-konvertering på personalloggen.se (testad)
- [x] head-metadata per route (titel ≤60, beskrivning ≤160)
- [ ] Koppla domänen personalloggen.se till projektet (kräver domänåtkomst)
- [ ] Publicera
- [ ] Testa hela köpflödet på personalloggen.se efter publicering

## Tidigare öppet
- [ ] Publicera spårningsrättningen (väntar på publiceringsbesked) + verifiera mottagning hos Google
- [ ] Autoexperten-påminnelsen: skickas manuellt av användaren i admin
- [ ] Cecilia-påminnelse: väntar på mejladress
- [ ] Skatteverkets kontrollavgifter (12 500 + 2 500 kr) väntar på användarens bekräftelse
- [ ] Budgetregler i Google Ads: användaren ska stänga av gamla helg-/vardagsreglerna

## Restaurangbokens schema
- [x] Avdelningar, utkast/publicera, kopiera förra veckan, passbyten, godkänn timmar, Mina pass för personal
- [x] Valbar notis per publicerat personalpass; mottagare och behörighet kontrolleras på servern

## Byggutskick till gamla kunder
- [ ] Skicka byggmejlet till ca 1000 adresser från info@byggliggaren.com (väntar på Gmail-koppling och listan)

## Varumärkes- och integritetsrisk i superadmin
- [x] Överblick över andra varumärken, riskfyllda ID06-uttryck och felaktiga påståenden om tjänsten, med grön/gul/röd markering, sidlänk och åtgärd i Lovable; inloggad genomsökning av 147 sidor verifierad, 24 tester passerar
- [x] Sök även efter exponerade personuppgifter (personnummer, mejladresser, telefonnummer, registrerade namn/kunder) på sajten och i användarhandboken
- [ ] Publicera (väntar på uttryckligt publiceringsbesked)

## Aktivering efter QR-skylten
- [x] QR-skyltens sida: tillbaka-knapp, tydlig aktiveringsruta, sidhuvudet följer inte med på utskriften
- [x] Påminnelse kl. 06:45 på startdagen för oaktiverade byggprojekt
- [x] Projektägare som öppnar pausad QR-länk får knappen "Aktivera projektet"
- [ ] Publicera (morgonpåminnelsen och ändringarna fungerar först på riktiga sajten efter publicering)

## Andra projektet utan omtag
- [x] "Utgå från ett tidigare projekt" i Nytt projekt: kunden väljer företag/personal, inställningar och admins; huvudentreprenör och org.nr förifylls (endast Byggliggaren)
- [x] Text vid Nytt projekt-knappen som förklarar att det går snabbt andra gången
- [ ] Publicera

## Kortnummer och telefonbok för admin (Git)
- [x] Frivilligt fält "Kortnummer (ID06)" på personer, enbart Byggliggarens byggprojekt; visas i personlistan och följer med vid "Utgå från tidigare projekt"
- [x] Knapp "Telefonbok" under Personer & företag för admin, och förklarande text under Inställningar → Behörigheter
- [x] Fyra regeltester; i mobilvy provat lägg till → visa → ändra → telefonbok → ta bort testperson; build OK
- [ ] Publicera (väntar på uttryckligt publiceringsbesked)

## AI-synlighet och enhetligt pris (10 nov)
- [x] Släpp in Claude-User i robots.txt (endast Byggliggaren)
- [x] Koppla Byggliggaren till Valverick AB (org.nr) i strukturerad data, llms.txt och facts.json
- [x] AI-frågebank med 20 frågor och Ja/Nej-uppföljning under Admin → SEO och AI-sök
- [x] Tre nya guider: badrumsrenovering, enmansföretag, rätta personalliggaren i efterhand
- [x] Pris: bara 299 kr på Byggliggaren – ta bort 239 kr/"från 500 kr"/"1 000 kr"-uppgifter, rätta räkneexempel och kontrollavgifter (12 500 + 2 500 kr)
- [ ] Publicera (väntar på uttryckligt publiceringsbesked)
- [ ] Beslut: ska rabattkoden TESTA20 (20 % första månaden) fortsatt nämnas på sajten? (väntar på Nicholas)

## Arbetsmiljöverket som förstärkande argument
- [x] Saklig text om underlag vid Arbetsmiljöverkets inspektion på startsida, funktionssida, fastighetssida och kravsida; "ryggen fri" borttaget, tillägget märkt som valfritt
- [x] Varumärkesrisk-kontrollen larmar om "godkänd av Arbetsmiljöverket", löften om inspektionsutfall och AFS 1999:3; 28 tester passerar, sidor kontrollerade på dator/mobil
- [ ] Publicera (väntar på uttryckligt publiceringsbesked)

## Restaurangboken: ett abonnemang = en rad
- [x] Svart Restaurangboken-bricka i superadmin i stället för grön "Loggen"
- [x] Superadmin: en rad per abonnemang med utfällbara verksamhetsställen; nyckeltal räknar inte extra ställen
- [x] Kund: ett kort per abonnemang med ställechips; ställeväljare och "+ Nytt ställe" inne i verksamheten; 9 tester passerar
- [ ] Publicera (väntar på uttryckligt publiceringsbesked)

## Restaurangboken: kom igång-guide och funktionsval
- [x] Guide på översikten tills första incheckningen (uppgifter, funktioner, aktivering, personal, QR-skylt, schema) med förlopp; kan döljas och visas igen
- [x] Klickbara funktionskort (schema, OB/löneunderlag, telefonbok, platskontroll) i guiden och under Inställningar → Funktioner; 6 tester passerar, testat på dator och mobil
- [ ] Publicera (väntar på uttryckligt publiceringsbesked)

## Restaurangbokens användarhandbok
- [x] 10-sidig PDF i Restaurangbokens stil med skärmbilder (påhittade exempelnamn), länkad från startsidan, /start, sidfoten och mobilens bottenlist
- [ ] Publicera (väntar på uttryckligt publiceringsbesked)

- [x] Bygglovsleads i superadmin (Admin → Bygglov): 50 största kommunerna, byggherre + SCB-kontroll, mejl med förifylld länk, uppföljning efter 60 dagar. Behöver publiceras innan länkarna i mejlen fungerar.
- [x] Bygglovsleads utökade med kommun 51–80 (totalt 80 kommuner).
- [x] Bygglovsleads utökade med ytterligare 50 kommuner enligt SCB 2024 (totalt 130 kommuner).
- [x] Bygglovsleads utökade med resterande 160 kommuner (alla 290); Håbo läser nu rätt kommun i bygglovsregistret.
- [x] Utöka bygglovsurvalet med kontor, handel, samhällsfastigheter, hotell, idrott och grupphusprojekt; 17 regeltester passerar och alla nya filter kontrollerade inloggad i superadmin utan sidfel. Ingen ny betald sökning körd; kodändringen behöver publiceras.

## Gratismånad endast verkstäder och restauranger
- [x] Ta bort gratismånad ur mejlet till tak-, fasad- och markföretag (tester passerar)
- [x] Ta bort "Testa gratis i 14 dagar" på Byggliggarens sida om personalliggarsystem; kassan för byggprojekt tar redan betalt direkt
- [x] Verkstäder får 30 dagar gratis i Byggliggarens kassa; texter i projektvyn anpassade; verifierat inloggat att kassan visar gratisperiod
- [ ] Publicera (väntar på publiceringsbesked)

## Leadsök och gemensam uppföljning i superadmin
- [x] Sök företag över alla leadslistor
- [x] Gemensam uppföljningslista: dyker upp 7 dagar efter utskick (även bygglov), färdigt uppföljningsmejl med ursprungsmejlet längst ner
- [x] 41 tester passerar; inloggad sökning och listfrågor mot riktiga listor kontrollerade, uppföljningskort på dator/mobil
- [ ] Publicera (väntar på publiceringsbesked)

## Registerkontroll av underentreprenörer
- [x] Automatisk kontroll av F-skatt, konkurs, likvidation och avregistrering mot SCB för byggprojektens företag; anmärkningar i företagslistan, översikten och kvalitetskontrollen
- [x] Synliggjort på startsidan, /personalliggare-bygg och i vanliga frågor; 8 regeltester och inloggad mobil-/datorkontroll med testbygge
- [ ] Publicera (väntar på uttryckligt publiceringsbesked)

## Skatteverket-länk och datumrad i projektformulär
- [x] Flytta Skatteverket-länken till SKV ID-radens högra sida i både "Nytt projekt" och "Redigera projekt"; öppnas fortsatt i nytt fönster
- [x] Ge datumraden tydligt avstånd till "Tillsvidare" och användarvillkoren; inloggad mobilkontroll mätte 8 px mot tidigare 0 px mellan rutorna, build OK
- [x] Restaurangvarianten "Ny verksamhet" omkontrollerad: 12 px mellan datumrad, tillsvidare och villkor, ingen SKV ID-länk finns där; Byggliggarens oförändrade
- [x] Entreprenaddagbok: egen bekräftelseruta i stället för webbläsarens, väder hämtas automatiskt
- [x] Entreprenaddagbok: väderruta i väderapp-stil (plats, stor temperatur, högst/lägst, vind, nederbörd)

## Tillägg i samma betalning och namnbyte till Entreprenaddagbok
- [x] Kryssruta för tillägget vid Nytt projekt och i aktiveringsrutan; en Stripe-betalning med tillägget som egen rad (betalas direkt, ingen provperiod)
- [x] Uppsägning, kvitto och avslut fungerar för gemensamt abonnemang
- [x] Byt namn från det gamla dagboksnamnet till Entreprenaddagbok överallt, gammal adress leder vidare
- [x] 14 dagars provperiod nämns bara inloggat när projektet är aktiverat men tillägget inte är det; borta från öppna sidor och villkor
- [x] Tilläggets namn hos Stripe (live) bytt till Entreprenaddagbok så fakturaraden blir rätt
- [x] Nytt projekt: tydlig prisruta som växlar 299 → 528 kr/mån när tillägget kryssas i (provat inloggat i mobilstorlek)
- [ ] Publicera (väntar på publiceringsbesked)
- [x] Väderrutan: vädret först, station och avstånd i liten text under

## Entreprenaddagbok: delning, datum och vy utan tillägg
- [x] Byggherrens åtkomst styrs av Inställningar → Behörigheter (visningsbehörighet); separat delningssida och läslänkar borttagna
- [x] Dagbokens datum följer projektets start- och slutdatum; övriga dagar gråa i kalendern, spärr även vid sparande
- [x] Vy utan tillägg: förhandsvisning av dagens rapport med väder, närvaro, låsta fält och aktiveringsknapp

## Entreprenaddagbok: kompakt topp
- [x] Dubbla rubriker borta; vald dag är rubrik med kalender, pilar och ”Idag” på samma rad; visningsbehörighet som länk längst ner

## SEO: digital byggdagbok
- [x] Sökfrasen endast i titel och metabeskrivning på /entreprenaddagbok (ingen synlig text)
- [ ] Publicera och skicka in webbplatskartan till Google

## Tydligare väg för kollegor på Byggliggaren
- [x] Diskret hjälp i första projektstarten och tom projektlista: inbjudan via Behörigheter, QR för incheckning; inga extra steg
- [x] Valfri, stängbar kollegelänk efter bekräftad aktivering för projektägaren, utan nytt popupfönster
- [x] Inloggad mobilkontroll av projektstart, regeltester för kollegelänkens aktivering/ägare/sajt; ingen ny betalning genomförd

## Nej tack-svar stoppar uppföljning
- [x] Svar i avsändarkontots inkorg läses skrivskyddat när uppföljningen öppnas och före varje utskicksomgång; "nej tack" stryker leadet ur uppföljning och kommande utskick
- [ ] Riktigt nej tack-svar har inte kommit in än, så hela kedjan är bara provad med regeltester och läsning av inkorgen

## Automatiska uppföljningar i Schemalagda utskick
- [x] Samla leadsök, kontaktuppgifter och uppföljningar under Utskick & uppföljning; gamla adressen leder till rätt flik
- [x] Skicka automatiskt sju dagar efter första mejlet med separat kvot på 150 uppföljningar per vardag; förstamejlens 400-kvot och restauranglistornas tidigare kontakter påverkas inte
- [x] Kontrollera nej tack, spärrar och leadstatus före varje utskick; markera uppföljningen först efter godkänd sändning. Kontaktad-triggers täcker även manuella förstamejl och atomiska uttag hindrar kvotöverskridande vid samtidiga körningar
- [x] Visa både planerade uppföljningar och hela den skickade historiken med mottagare, tid, status, klickbar mejltext och telefonnummer; 436 befintliga byggrelaterade uppföljningar är fördelade på högst 150 per vardag
- [x] 31 regeltester passerar. Inloggad dator/mobil: flikar, originalmejl i uppföljning, leadsök och gammal genväg verifierade utan sidfel eller sidledsrullning. Transaktionstester bekräftar gammalt uttag stoppat, nytt uttag fungerar, exakt 150-dagstak och manuell kontakt skapar uppföljning; all testdata återställd/borttagen och inga leadmejl skickade
- [ ] Publicera före kl. 07 den 3 december så att den nya uppföljningsmotorn används; gamla versionen är databas-spärrad från att skicka uppföljningarna som förstamejl

## Appen: skanning, cookieruta och inloggning
- [x] Skanningens Safari-animation borttagen (QR och ID); QR fyller 390×844 i mobilprov. Webbläsarövergången visar en logga och ingen cookieruta; mätning avstängd där. Åtta regeltester passerar. Riktig iPhone återstår.
- [x] QR- och ID-skanning som kamerasökare över hela skärmen i appen (ett kryss, hörnvinklar, lampa, Välj bild/Skriv in kod); webben behåller rutan
- [x] Ingen cookieruta och ingen mätning i appen; appens inloggning visas direkt utan att webbens sida syns först
- [x] Apple-inloggning i appen går via telefonens webbläsare som Google
- [x] Apple godkänner returadressen för appvägen (båda Return URLs inlagda); hela inloggningen behöver provas på riktig iPhone
- [x] Publicerat Safari-placeringens och webbläsarövergångens rättelser; lampan och kameran behöver provas på riktig iPhone
- [x] Sidhuvudet hamnade under telefonens klocka efter första sidbytet (sidbytet skrev över statusradsinställningen); bevakas och sätts tillbaka, bekräftat med och utan rättningen
- [x] Formulärvyerna (person, företag m.fl.) fastnade halvt utanför skärmen i Safari; samma animationsrättning som kamerasökarna. Inforutan i oaktiverat projekt kortad till en mening
- [ ] Publicera och prova formulärvyerna på riktig iPhone (går inte att återskapa utanför Safari)
- [x] Tillbakalänken flyttad från sidhuvudet till under det ("Alla projekt" / "Tillbaka till projektet") så att loggan står orörd

## Appen: filer, integritetspolicy och ostörd incheckning
- [x] Filer (CSV, XML, PDF) sparas i appens mapp och delas därifrån via telefonens filfunktion; äldre appbygge delar som förut men med ren filtyp. Provat med simulerad telefon: hela innehållet följer med
- [x] Integritetspolicy och villkor som egen appvy med logga och kryss; länken från incheckningen stannar i appen
- [x] Ingen recensionsruta vid incheckning i appen; cookie- och installationsrutan visas aldrig på incheckningen
- [x] Genomgång i mobilvy: projektlista, 15 projektsidor, konto, kvitton, Nytt projekt, Lägg till person, incheckning, inloggning
- [ ] Nytt appbygge krävs för den nya filfunktionen; tom CSV är inte återskapad utanför en riktig iPhone

## App Store: inskick
- [x] Granskningskontots läsbehörighet till Kålroten borttagen; kontot ser enbart Exempelbygget – Appgranskning
- [x] Fem butiksbilder (1290 × 2796) från exempelprojektet sparade bland filerna; dagbok och skyddsrond märkta Valfritt tillägg
- [x] Kompletterande butiksbilder: fem iPhone Dynamic Island medium (1179 × 2556) och en iPad 13 tum (2048 × 2732); iPad visar ny fångst av appens surfplattevy, samtliga bilder visuellt kontrollerade
- [ ] Nicholas: lösenord på granskningskontot, ladda upp bilderna och skicka in i App Store Connect

## Google Play: lansering
- [x] Android-skal genereras från befintlig mobilapp; separat signerat AAB/APK-flöde och fyra krypterade GitHub-signeringar utan ändring av iOS
- [x] Förberedda Android-applänkar, endast byggdomäner och QR/mejl; 23 regeltester godkända och domänisolering provad
- [ ] Koppla applänkarna med Googles riktiga appsigneringscertifikat (Nicholas hämtar SHA-256 i Play Console efter första uppladdning)
- [x] Google Play-ikon, funktionsgrafik, fem nya Android-liknande telefonbilder och surfplattebild; alla visuellt kontrollerade och sparade i Files
- [x] Ifyllnadsguide och kodbaserat datasäkerhetsunderlag; verklig Android-insamling återstår att verifiera
- [x] Offentlig kontoraderingssida återanvänder befintlig radering och historikregler; provad på mobil/dator utan sidfel
- [ ] Signerad AAB/APK: andra körningen stoppades för att plattformspaketet heter android-37.0 hos Google; flödet provar nu båda namnen. Hela bygget provkört lokalt med testnyckel (AAB + APK signerade). GitHub-körningen med riktiga nyckeln startar efter kodsynk och är inte kontrollerad än.
- [ ] Telefonprov och inskick (Nicholas har Play Console och Android-telefon; ingen granskning kan garanteras)

## Restaurangboken: webb i nivå med Byggliggaren och egen app
- [x] Apple-knapp under Google på Restaurangbokens webbinloggning; Pizzaregistret oförändrat (provat)
- [x] Appens inloggning även för Restaurangboken med egen logga, färger och texter på alla 22 språk (provat i mobilvy)
- [x] Schemapass och kontrollpunkter som egna appvyer; löneunderlag, lönefil och egenkontroll-PDF via delningsrutan
- [x] Sparade uppgifter i telefonen även i Restaurangbokens app (utan arbetsgivare); tillbakalänken heter Alla verksamheter
- [x] Restaurangbokens appinställningar, ikon, reservsidor, eget byggflöde (startas för hand) och intyg för applänkar på restaurangboken.se
- [ ] Nicholas: byt namnet "Byggliggaren webb" hos Apple till ett neutralt namn innan Apple-knappen publiceras på Restaurangboken
- [ ] Nicholas: skapa appens ID se.restaurangboken.app och appen Restaurangboken hos Apple; därefter första bygget till TestFlight
- [ ] Restaurangbokens inloggningsmejl öppnar appen (väntar tills appen är publicerad); Android-app för Restaurangboken inte påbörjad
- [ ] Prov på riktig iPhone: statusraden mot det mörka sidhuvudet, delning av filer, sparade uppgifter

## Restaurangboken: Google Play (2026-12-09)
- [x] Separat manuellt Android-flöde med Restaurangbokens paket, ikon, webbplats och reservsidor; Byggliggarens filer och iOS oförändrade
- [x] Lanseringsguide och restaurangspecifik butikstext utan löfte om publicering
- [x] Sex regeltester godkända; GitHub-körning 48422767848 grön, signerad AAB/APK version 1.0.0/kod 1, verkligt paket och restaurangkonfiguration verifierade
- [ ] Telefonprov, butiksbilder, datasäkerhet och inskick i Play Console (kräver Nicholas Androidtelefon och Console-åtkomst)
- [ ] Verifierade restaurang-applänkar (kräver Googles appsigneringscertifikat efter uppladdning)

## Utskick: befintliga restauranger, röda dagar och sex veckor (2026-12-14)
- [x] Spärr för röda dagar och stora aftnar vid planering, sändning och uppföljning; planerade mejl på julafton och juldagen flyttade
- [x] Planering upp till sex veckor framåt
- [x] Egen lista och eget mejl för befintliga restauranger med uppföljning; bakgrundshämtning av kontaktuppgifter med start/paus
- [x] Befintliga restauranger mejlas för hand från e-postappen i en egen lista (Mejl 1, uppföljning, kopiera), som nya restauranger; inga automatiska restauranguppföljningar
- [ ] Nicholas: publicera, så att listan Mejla befintliga restauranger finns på den skarpa sidan

## Restaurangleads: nya senaste veckan (2026-12-16)
- [x] Tydlig ingång från Restaurangleads och nya SCB-ställen ovanför befintliga restauranger
- [x] Senaste sju dagarna som standard, med val att visa alla nytillkomna och bevarade mejlknappar
- [x] 24 regeltester och inloggad webbläsarkontroll: 3 ställen senaste veckan med aktiva mejlknappar, 396 totalt, befintliga kvar; inga mejl skickade

## Entreprenadkoll: inloggat läge och app (2026-12-19)
- [x] Helgul logga och appikon med svart EK, ritad som skarp vektorgrafik (webb, flikikon och appens ikonfil)
- [x] Inloggning (Google och mejllänk), Mina jobb, nytt jobb med fast pris eller löpande räkning
- [x] Skicka avtal och tillägg till kund: telefonens egen sms-app öppnas med kundens personliga länk
- [x] Kundens sida utan konto: läsa, godkänna och lämna ROT-uppgifter (en eller två personer)
- [x] Fakturaunderlag: godkända belopp, totala timmar och material, kvittofoton, dela underlaget
- [x] Appens grundfiler (namn, ikon, reservsidor) i mobile-entreprenadkoll
- [ ] Automatiskt SMS från gemensamt nummer och svar JA (väntar på 46elks-konto och nyckel från Nicholas)
- [ ] Abonnemang 329 kr/mån per person med 30 dagars prov på webben
- [ ] Appbygge till TestFlight och Google Play (kräver appens ID se.entreprenadkoll.app hos Apple och app i Play Console) samt Google/Apple-inloggning inne i appen
- [ ] Inloggningsmejl i Entreprenadkolls utformning (går i dag ut i Byggliggarens)
- [ ] Underlag som PDF och koppling till Fortnox/Bokio, röstinmatning, utkast utan täckning
- [ ] Juristgranskning av avtalsvillkor och ROT-text; villkor och integritetstext för Entreprenadkoll

## Entreprenadkoll: enklare flöde (2026-12-20)
- [x] Mejl till hantverkaren när kunden godkänner avtal eller tillägg, högst ett per godkännande
- [x] Tillägg sparas och skickas till kunden i ett tryck, med talinläsning; utkast går fortfarande att spara
- [x] Kunden får ROT-frågan öppen direkt efter godkännandet, med kända bostadsuppgifter förifyllda
- [x] Fakturaunderlag som PDF med godkända avtal och tillägg, timmar, material, ROT-uppgifter och kvittofoton
- [x] Regeltester och webbläsarprov i mobil- och datorstorlek utan riktiga jobb
- [ ] Nicholas: publicera och prova ett riktigt godkännande, så att mejlet till hantverkaren ses komma fram

## Entreprenadkoll: foton och fakturastatus (2026-12-21)
- [x] Foton på tillägg som kunden ser i länken, foton från jobbet, förminskade före uppladdning
- [x] Bockar Fakturerat och Betalt på klara jobb, uppdelad lista under Fakturera
- [ ] Nicholas: bestäm om foton ska rensas automatiskt en viss tid efter att jobbet är betalt (i dag sparas de tills jobbet eller kontot tas bort)

## Entreprenadkoll: kompakt jobblista och ROT 2027
- [x] Flytta provperiodsdagarna från jobblistan till Abonnemang, behåll viktiga varningar.
- [x] Spara Ja/Nej för underentreprenör eller bemanning på ROT-underlaget och ta med i PDF/text.
- [x] Regeltester och mobil-/datorprov, inklusive sparande och återläsning.
- [ ] Publicering och kontroll på fysisk telefon väntar på Nicholas.

## Entreprenadkoll: tipsa en vän
- [x] Gul konturtumme längst till höger i sidhuvudet; tipsruta med mobil, mejl, egen text och kopiering. Mottagaruppgifter stannar i formuläret.
- [x] Personlig länk och autentiserad koppling för nya EK-konton. En tipsare per kund; ingen självvärvning, demokonton eller testbetalningsbelöning. Kontoanknuten läsbehörighet och radering.
- [x] Första positiva livebetalningen tjänar in en månad automatiskt. Nästa EK-betalning skjuts fram en kalendermånad, alternativt förlängs provperiod utan abonnemang. Uppsagt/försenat abonnemang behåller belöningen väntande. Lås och sparad slutdag skyddar återförsök; inga andra varumärkens betalningar ändras.
- [x] 21 regeltester godkända, inklusive simulerad förlorad Stripe-respons, dubbla körningar och varumärkesgräns. Mobil/dator/app-liknande vy, riktig tipslänk, SMS/mejls innehåll och utloggad mottagarvy provade utan utskick.
- [ ] Publicering och fysisk telefon återstår. Ny kundregistrering hela vägen genom Google/Apple samt en riktig betalning med automatisk framflyttning är inte provade.

## Entreprenadkoll: tipssida och betyg
- [x] Popup ersatt av /jobb/tipsa från gula tummen; tillbakalänk, inbjudan och belöningsregler behållna.
- [x] Separat Google Play-betygsknapp till Entreprenadkolls paket; App Store-knapp inaktiv tills rätt butikslänk finns. Inga belöningar för betyg.
- [x] App Store-betygsknappen kopplad till Apple-ID 6849663364 (appen finns i svenska App Store enligt Apples uppslag). Öppnande i fysisk telefon inte provat.
- [x] Mobil/dator, inga popupdialoger, formulär, omladdning, tillbaka och Google Play-mål provade. 21 befintliga belönings-/inbjudningstester godkända; build OK. Inga betyg eller inbjudningar skickade.

## Entreprenadkoll: användarhandbok och SEO (2026-12-23)
- [x] Egen handbok på webben och som PDF, länk från startsidan och menyn; butikslänkarna kvar.
- [x] Handbok, PDF-nedladdning och sitemap kontrollerade i mobil- och datorvy; fem tester godkända.
- [ ] Pinga sökmotorerna för startsidan och handboken efter publicering; väntar på att den nya versionen ligger ute.

## Entreprenadkoll: handboksbilder och hantverkarutskick (2026-12-23)
- [x] Skärmbilder ur appen (påhittade exempeljobb) i handboken på webben och i PDF:en
- [x] Lista över små hantverksbolag ur SCB (1–4 anställda, inga enskilda firmor) med e-post, i superadmin
- [x] Utskick förberett för eget Entreprenadkoll.eu-konto: högst 100 per vardag, film och 30 dagar gratis utan kort i första mejlet; regeltester gröna, inget mejl skickat
- [x] Uppföljning sju vardagar efter första mejlet (Nicholas 2026-12-23), aldrig på röda dagar
- [ ] Nicholas: välj var brevlådan på entreprenadkoll.eu ska ligga (inte One.coms mejltillägg), lägg sedan in adress, lösenord och ev. servernamn
- [ ] Efter publicering: hämta listan i superadmin, skicka testmejl till dig själv och planera första dagen
- [ ] Koppla entreprenadkoll.eu för utskick utan One.coms mejltillägg: välj väg (se chatten) och lägg in DNS-poster

## Entreprenadkoll: företagsuppgifter och aktiva kunder (2026-12-24)
- [x] Egen sida Företagsuppgifter i kontomenyn; namn, org.nr och adress följer med till våra kvitton (ett namn som en annan tjänst lagt på samma betalkund skrivs inte över)
- [x] Superadmin: skapat jobb, skickat offert, fått klartecken och filter Alla/Aktiva/Betalande; mobil och dator provade
- [ ] Efter publicering: kontrollera att ett riktigt kvitto visar firmans uppgifter (inte provat mot betaltjänsten)

## Entreprenadkoll: artikel om appens nytta (2026-12-25)
- [x] Ett sakligt blogginlägg om offert, kundklartecken, ÄTA, ROT och fakturaunderlag; inga löften om registerhämtning som saknas
- [x] Artikel, datum och metadata kontrollerade i mobil- och datorvy; öppnad via bloggen, sidförteckningen kontrollerad och sex tester godkända
- [ ] Publicering: väntar på Nicholas; inga garantier om rekommendationer från AI-tjänster

## Entreprenadkoll: adressförslag och momsnummer
- [x] Adressförslag i företagsväljarens stil, utan söktjänstens namn; diskret obligatorisk upphovsrättslänk kvar
- [x] Frivilligt momsnummer med registerkontroll och kontofält; inga ändringar i befintliga offerter
- [x] 28 tester godkända; verklig momsuppslagning, sparbegäran utan ändring av riktiga uppgifter och adressval i mobil-/datorvy kontrollerade

## Restaurangboken: ett verksamhetsställe per abonnemang (2026-12-26)
- [x] Ett ställe per abonnemang i formulär, databasregel och alla texter (pris, vanliga frågor, villkor, utskick, AI-fakta)
- [x] Byte av ställe och nytt ställe enbart via Verksamheter; ingen bytesknapp i appen eller rullista på webben
- [x] Gratis provmånad kan startas i appen utan pris, kort eller köp
- [ ] Efter publicering: prova på fysisk telefon; Apples granskning avgör slutligt om upplägget godkänns

## Byggliggaren: bort med mallkänslan (2026-12-27)
- [x] Öppna sidor: ingen puls på startknappar, faktarutor utan ikoner, ingen ortsrad/tom etikett över foton, lugnt priskort
- [x] Inloggat läge: heldragna tomrutor, kantiga stegsiffror, lister utan oskärpa, pil i stället för blixt på Aktivera
- [x] Provat i 1280/393/320 px; Pizzaregistret och Restaurangboken oförändrade. Stegsiffrorna i Kom igång inte sedda på skärm (guiden dold på testprojektet)

## Bokföring: nytt år efter arkivering (2027-01-01)
- [x] Resultat & balans räknar balanskonton ackumulerat, så 2027 visar ingående balanser; 2026 visar verkligt resultat trots bokslutsverifikatet
- [x] Verifikatlistan förväljer öppet år; arkiverade år märkta i årsväljaren
- [x] 4 tester godkända och kontrollräknat mot riktiga bokföringen (19 647,25 kr, balanserar); inte sett i inloggat läge

## Incheckning: projektbyte och personval (2027-01-01)
- [x] Direkt QR-skanning och kompakt personval i appen, bibehållen surfplatta
- [x] Tre regeltester och mobil-/datorprov av personval och QR-navigation; nya texter på 22 språk. Språkgranskning fann kvarvarande undantag, bland annat arbetsmiljöplanens hjälpruta.
