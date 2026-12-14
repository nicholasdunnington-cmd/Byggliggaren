import type { ReactNode } from "react";

// FAQ-innehåll för startsidan. Används både för visningen och för
// FAQPage-schemat (JSON-LD), så att svaren alltid är identiska.
export type FaqItem = { q: string; a: string; answer?: ReactNode };
export type FaqGroup = { title: string; items: FaqItem[] };

export const FAQ_GROUPS: FaqGroup[] = [
  {
    title: "Grundläggande",
    items: [
      {
        q: "Hur snabbt kommer man igång med Byggliggaren?",
        a: "Du skapar ett projekt på någon minut med e-post eller Google, utan kortuppgifter. Skriv ut QR-koden och sätt upp den på arbetsplatsen. Nya personer kan använda ID-skanning: mobilkameran läser namn och personnummer från ID-kort, körkort eller pass, och personen kontrollerar uppgifterna innan incheckning.",
      },
      {
        q: "Vad är en personalliggare?",
        a: "En personalliggare är en närvarolista över alla som är verksamma på en arbetsplats. Där framgår vilka personer och företag som är på plats samt när de har checkat in och ut. Syftet är att Skatteverket vid ett oannonserat kontrollbesök ska kunna se vilka som arbetar där just då.",
      },
      {
        q: "Vem måste ha personalliggare?",
        a: "På byggarbetsplatser ansvarar byggherren för att det finns en personalliggare och att den hålls tillgänglig. Varje företag som bedriver verksamhet på platsen ansvarar i sin tur för att den egna personalen registreras i liggaren.",
      },
      {
        q: "Vilka företag måste föra personalliggare?",
        a: "Alla företag som utför byggverksamhet på en byggarbetsplats där personalliggare krävs ska registrera sin personal – oavsett storlek. Det gäller både huvudentreprenör och underentreprenörer, svenska såväl som utländska företag.",
      },
      {
        q: "När krävs personalliggare?",
        a: "Personalliggare krävs på en byggarbetsplats när den sammanlagda kostnaden för byggverksamheten kan antas överstiga fyra prisbasbelopp. Liggaren ska föras från att byggverksamheten påbörjas till att den avslutas.",
      },
      {
        q: "Vilka branscher omfattas av personalliggare?",
        a: "Kravet gäller byggbranschen samt restaurang, frisör, tvätteri, fordonsserviceverkstäder, kropps- och skönhetsvård samt livsmedels- och tobaksgrosshandel. Byggliggaren är byggd för byggbranschens regler och arbetssätt.",
      },
      {
        q: "Hur fungerar en personalliggare?",
        a: "Varje person som börjar arbeta på arbetsplatsen skriver in sig, och skriver ut sig när arbetet avslutas. I en elektronisk personalliggare sker det digitalt – i Byggliggaren skannar arbetaren en QR-kod med mobilen och checkar in på några sekunder. Uppgifterna sparas löpande och kan visas direkt vid kontroll.",
      },
      {
        q: "Hur skaffar man personalliggare?",
        a: "Du väljer en tjänst för elektronisk personalliggare, anmäler byggarbetsplatsen till Skatteverket och ser till att liggaren finns tillgänglig på plats. I Byggliggaren skapar du projektet, lägger till företag och personer, aktiverar projektet för 299 kr/mån exkl. moms och skriver ut QR-koden i A4 – klart på några minuter.",
      },
      {
        q: "Måste personalliggaren vara elektronisk?",
        a: "I byggbranschen ska personalliggaren föras elektroniskt. En pappersliggare uppfyller inte kravet på byggarbetsplatser, till skillnad från i vissa andra branscher.",
      },
    ],
  },
  {
    title: "Personal",
    items: [
      {
        q: "Hjälper Byggliggaren till att kontrollera underentreprenörerna?",
        a: "Ja. När du lägger in ett företag med svenskt organisationsnummer kontrollerar Byggliggaren automatiskt mot SCB:s företagsregister om företaget är registrerat för F-skatt och om det är försatt i konkurs, likvidation eller avregistrerat. Kontrollen görs om minst en gång i veckan medan projektet används, och anmärkningar visas direkt i projektadmin. Registret uppdateras veckovis med uppgifter från Skatteverket och Bolagsverket, så stäm även av F-skatten i Skatteverkets tjänst Hämta företagsinformation innan du betalar en faktura.",
      },
      {
        q: "Finns det en återsamlingslista vid brand eller utrymning?",
        a: "Ja. Under På plats öppnar du Återsamlingslistan, som visar alla som är incheckade just nu med företag och telefonnummer. På återsamlingsplatsen prickar du av varje person i mobilen och ser direkt hur många som saknas, med en knapp för att ringa dem. Listan bygger på in- och utcheckningarna, så den som inte har checkat in syns inte – arbetsplatsens egen utrymningsrutin gäller alltid.",
      },
      {
        q: "Vilka ska skrivas in i personalliggaren?",
        a: "Alla som är verksamma i byggverksamheten på arbetsplatsen ska skrivas in med namn, personnummer eller samordningsnummer samt vilket företag de tillhör. Rena leveranser av material räknas normalt inte som byggverksamhet.",
      },
      {
        q: "Ska ägaren vara med i personalliggaren?",
        a: "Ja. Även företagets ägare eller egenföretagaren själv ska skriva in sig när hen deltar i byggverksamheten på arbetsplatsen.",
      },
      {
        q: "Ska familjemedlemmar vara med i personalliggaren?",
        a: "I byggbranschen ska även närstående som arbetar i byggverksamheten registreras. Undantaget för make, maka och barn under 16 år gäller andra branscher, inte byggarbetsplatser.",
      },
      {
        q: "Ska praktikanter skrivas in i personalliggaren?",
        a: "Ja. Praktikanter, lärlingar och andra som deltar i arbetet ska skrivas in i liggaren, även om de inte har lön.",
      },
      {
        q: "Ska oavlönad personal skrivas in?",
        a: "Ja. Det avgörande är att personen är verksam i byggverksamheten, inte om det betalas ut lön. Även oavlönade insatser ska registreras.",
      },
      {
        q: "Ska inhyrd personal vara med?",
        a: "Ja. Inhyrd personal och bemanningspersonal ska registreras, med uppgift om vilket företag de tillhör. Underentreprenörer registrerar sin egen personal.",
      },
      {
        q: "Ska barn skrivas in i personalliggaren?",
        a: "Om ett barn faktiskt deltar i byggverksamheten ska det registreras som alla andra. Undantaget för barn under 16 år gäller inte byggbranschen.",
      },
      {
        q: "Måste man skriva in sig om man arbetar ensam?",
        a: "Ja. Även ensamarbete och enmansföretag omfattas när byggarbetsplatsen kräver personalliggare. Kravet gäller arbetsplatsen, inte antalet personer.",
      },
    ],
  },
  {
    title: "Regler och praktiska situationer",
    items: [
      {
        q: "När ska man skriva in och ut sig?",
        a: "Incheckning ska ske när arbetet påbörjas och utcheckning direkt när arbetet avslutas för dagen. Liggaren ska alltid vara aktuell – uppgifterna ska stämma i samma stund som en kontroll sker.",
      },
      {
        q: "Kan man skriva in sig i efterhand?",
        a: "Nej, registreringen ska ske i samband med arbetet. Rättelser av felaktiga uppgifter är möjliga, men de ska framgå av liggaren – i Byggliggaren sparas ändringar med tidpunkt.",
      },
      {
        q: "Kan man fylla i personalliggaren i förväg?",
        a: "Nej. Liggaren får inte fyllas i på förhand med planerad närvaro, utan ska spegla den faktiska närvaron vid varje tidpunkt.",
      },
      {
        q: "Vad händer om man skriver fel i personalliggaren?",
        a: "Ett rent skrivfel kan rättas, men rättelsen ska dokumenteras så att både den ursprungliga uppgiften och ändringen syns. En elektronisk personalliggare ska logga ändringar – uppgifter får inte tas bort i efterhand.",
      },
      {
        q: "Hur länge måste personalliggaren sparas?",
        a: "Uppgifterna ska hållas tillgängliga för Skatteverket under pågående byggverksamhet och i två år efter att byggverksamheten på arbetsplatsen avslutats.",
      },
      {
        q: "Var ska personalliggaren förvaras?",
        a: "Liggaren ska finnas tillgänglig på byggarbetsplatsen. Med en elektronisk personalliggare räcker det att den kan visas direkt på plats, till exempel i mobilen eller på en dator med inloggning.",
      },
      {
        q: "Måste man ha en personalliggare per lokal?",
        a: "Personalliggaren förs per byggarbetsplats. Har du flera separata byggarbetsplatser behövs en liggare för varje – i Byggliggaren motsvarar det ett projekt per arbetsplats.",
      },
      {
        q: "Vad händer om Skatteverket gör en kontroll?",
        a: "Skatteverket kan komma oannonserat och begära att se personalliggaren direkt. Du visar då vilka som är incheckade just nu och historiken. I Byggliggaren öppnar du live-vyn i mobilen och kan exportera underlag till PDF, CSV eller XML.",
      },
    ],
  },
  {
    title: "Kontroll och kontrollavgift",
    items: [
      {
        q: "Vad händer om man saknar personalliggare?",
        a: "Saknas personalliggare, eller är den inte uppdaterad, kan Skatteverket besluta om kontrollavgift. Avgift kan tas ut både för att liggare saknas och för varje person som är på plats utan att vara registrerad.",
      },
      {
        q: "Hur hög är kontrollavgiften för personalliggare?",
        a: "Kontrollavgiften bestäms i skatteförfarandelagen och räknas på prisbasbeloppet, med ett grundbelopp när liggare saknas och ett lägre belopp per person som inte är registrerad. Eftersom beloppen ändras med prisbasbeloppet bör du kontrollera aktuella nivåer hos Skatteverket.",
      },
      {
        q: "När får man kontrollavgift?",
        a: "Typiska fall är att personalliggare helt saknas, att den inte hålls tillgänglig på arbetsplatsen, att den inte är aktuell eller att byggarbetsplatsen inte har anmälts till Skatteverket.",
      },
      {
        q: "Kan Skatteverket kontrollera personalliggaren?",
        a: "Ja. Skatteverket har rätt att göra oannonserade kontrollbesök på byggarbetsplatsen och begära att se personalliggaren och de uppgifter som registrerats.",
      },
      {
        q: "Hur ofta kontrollerar Skatteverket personalliggare?",
        a: "Det finns inget fast intervall – kontrollbesöken är oannonserade och sker löpande, oftare i områden och projekt som prioriteras av Skatteverket. Utgå därför från att liggaren alltid måste vara korrekt.",
      },
    ],
  },
  {
    title: "Elektronisk personalliggare",
    items: [
      {
        q: "Vad är en elektronisk personalliggare?",
        a: "En elektronisk personalliggare är en digital närvarolista för byggarbetsplatsen. Alla som arbetar checkar in och ut digitalt, oftast via QR-kod i mobilen, och uppgifterna sparas så att Skatteverket kan kontrollera dem direkt på plats.",
      },
      {
        q: "Vilka krav ställs på en elektronisk personalliggare?",
        a: "Liggaren ska innehålla företag, namn och personnummer samt tidpunkt för in- och utcheckning, vara aktuell, finnas tillgänglig på arbetsplatsen och kunna visas för Skatteverket. Uppgifter får inte ändras i efterhand utan att det framgår. Byggliggaren är byggd för dessa krav.",
      },
      {
        q: "Kan man ändra uppgifter i en elektronisk personalliggare?",
        a: "Felaktiga uppgifter får rättas, men ursprunglig uppgift ska fortsatt gå att se. Uppgifter får inte raderas eller skrivas över så att historiken försvinner.",
      },
      {
        q: "Måste en elektronisk personalliggare logga ändringar?",
        a: "Ja. Systemet ska kunna visa vad som ändrats och när, så att liggaren inte kan efterhandsredigeras utan spår. I Byggliggaren sparas alla registreringar och ändringar med tidsstämpel.",
      },
      {
        q: "Kan man ha både manuell och elektronisk personalliggare?",
        a: "På byggarbetsplatser ska liggaren föras elektroniskt. Du kan använda papperslistor som internt komplement, men den liggare som visas för Skatteverket ska vara den elektroniska.",
      },
      {
        q: "Vad kostar en elektronisk personalliggare hos Byggliggaren?",
        a: "299 kr per månad och aktivt projekt, exklusive moms. Obegränsat antal personer och företag ingår, liksom både webb och app samt integrationer mot Fortnox och Bokio. Ingen bindningstid – du betalar bara för de projekt som är aktiva.",
      },
      {
        q: "Har Byggliggaren integration mot redovisnings- och faktureringssystem?",
        a: "Ja. Byggliggaren har färdiga integrationer mot både Fortnox och Bokio – två av Sveriges vanligaste system för bokföring, fakturering och lön. Du kopplar ditt konto med BankID/inloggning och kan sedan föra över underlag från personalliggaren utan att fylla i uppgifterna manuellt. Integrationerna ingår i priset 299 kr/mån per projekt. Observera att integrationspartnern (Fortnox eller Bokio) kan ta ut en egen separat avgift för att använda deras system och kopplingen – den avgiften tillkommer utöver Byggliggarens pris.",
        answer: (
          <>
            Ja. Byggliggaren har färdiga integrationer mot både{" "}
            <a href="/fortnox" className="underline text-primary hover:text-primary/80">Fortnox</a> och Bokio –
            två av Sveriges vanligaste system för bokföring, fakturering och lön. Du kopplar ditt konto med
            BankID/inloggning och kan sedan föra över underlag från personalliggaren utan manuell inmatning.
            Integrationerna ingår i priset 299 kr/mån per projekt. Observera att integrationspartnern (Fortnox
            eller Bokio) kan ta ut en egen separat avgift för att använda deras system och kopplingen – den
            avgiften tillkommer utöver Byggliggarens pris.
          </>
        ),
      },
      {
        q: "Kan jag fakturera och bokföra utifrån personalliggaren?",
        a: "Ja. Arbetade timmar och närvaro i Byggliggaren kan användas som underlag för fakturering, lön och bokföring. Med integrationerna kan underlaget skickas vidare till Fortnox eller Bokio. Du kan även exportera till CSV, PDF eller SKV-XML om du använder ett annat redovisningssystem.",
      },
      {
        q: "Hur checkar arbetarna in och ut?",
        a: "Arbetaren skannar QR-koden på arbetsplatsen med mobilkameran och checkar in med ett tryck. Utcheckning fungerar likadant. Ingen inloggning eller app-installation krävs för arbetaren.",
      },
      {
        q: "Finns det en telefonbok för arbetsplatsen?",
        a: "Ja. Med funktionen Telefonbok, som aktiveras kostnadsfritt per projekt, hittar alla på projektet snabbt namn, roll och mobilnummer till övriga på samma arbetsplats. Arbetaren når telefonboken direkt från incheckningssidan, och varje arbetare godkänner att numret delas inom projektet.",
      },
      {
        q: "Kan jag samla obligatoriska dokument för byggprojektet i Byggliggaren?",
        a: "Ja. Med tillägget Arbetsmiljö & Entreprenaddagbok (229 kr/mån per projekt, exkl. moms) samlar du arbetsmiljöplan, riskbedömning, F-skattebevis, skyddsrondsprotokoll och entreprenaddagbok med dagsrapporter, bilder och PDF. Vid en oanmäld kontroll visar du dokumenten direkt i mobilen eller delar en tidsbegränsad läslänk via QR-kod eller e-post till kontrollanten. Befintliga aktiva tillägg behåller sitt tidigare pris tills de avslutas.",
      },
      {
        q: "Finns digital skyddsrond i Byggliggaren?",
        a: "Ja. Skyddsronden ingår i det valfria tillägget Arbetsmiljö & Entreprenaddagbok, 229 kr/mån per projekt exkl. moms. Gå ronden med en checklista i mobilen, fotografera avvikelser och ange ansvarig och datum. Det godkända protokollet sparas som PDF och förs automatiskt in i entreprenaddagboken, och BAS-U och skyddsombud kan få påminnelse inför nästa rond. Det är ett stöd för den regelbundna undersökning som AFS 2023:1 kräver; ansvaret för arbetsmiljön ligger kvar hos arbetsgivare, byggherre och BAS-U.",
      },
      {
        q: "Finns digital entreprenaddagbok och ingår den i grundpriset?",
        a: "Entreprenaddagboken ingår i det valfria gemensamma tillägget Arbetsmiljö & Entreprenaddagbok, 229 kr/mån per projekt exkl. moms – inte i personalliggarens grundpris 299 kr/mån. Samla närvaro, tillgängliga SMHI-observationer, korta anteckningar och tre bilder per dag. Använd kalendern, hämta PDF och dela sparade rapporter löpande med byggherren. Den stödjer löpande dokumentation där AB 04 eller ABT 06 gäller, men ersätter inte avtalets underrättelser, beställningar eller godkännanden.",
      },
      {
        q: "Behöver jag installera en app eller köpa hårdvara?",
        a: "Nej. Byggliggaren fungerar direkt i webbläsaren och finns som app i App Store om du vill – appen ingår i priset. Du behöver ingen terminal, inga kort och ingen annan hårdvara. Skriv ut QR-koden och kom igång.",
      },
      {
        q: "Stödjer personalliggaren flera språk?",
        a: "Ja, in- och utcheckning finns på 22 språk, bland annat polska, litauiska, tyska, engelska och ukrainska. Arbetaren väljer själv språk innan incheckning.",
      },
      {
        q: "Hur snabbt kan jag komma igång?",
        a: "På några minuter. Du skapar projektet, lägger till företag och personer, aktiverar projektet och skriver ut QR-koden i A4-format till arbetsplatsen.",
      },
      {
        q: "Kan Byggliggaren användas för andra branscher än bygg?",
        a: "Byggliggaren är optimerad för byggbranschen, men fungerar även för andra branscher där personalliggare krävs: restaurang, café och bar, frisör & skönhetsvård, fordonsservice, livsmedelsgrossist och tvätteri. Läs mer på respektive branschsida.",
        answer: (
          <>
            Byggliggaren är optimerad för byggbranschen, men fungerar även för andra branscher där personalliggare krävs:{" "}
            <a href="/personalliggare-for/restaurang" className="underline text-primary hover:text-primary/80">restaurang, café och bar</a>,{" "}
            <a href="/personalliggare-for/frisor" className="underline text-primary hover:text-primary/80">frisör &amp; skönhetsvård</a>,{" "}
            <a href="/personalliggare-for/fordonsservice" className="underline text-primary hover:text-primary/80">fordonsservice</a>,{" "}
            <a href="/personalliggare-for/livsmedelsgrossist" className="underline text-primary hover:text-primary/80">livsmedelsgrossist</a> och{" "}
            <a href="/personalliggare-for/tvatteri" className="underline text-primary hover:text-primary/80">tvätteri</a>.{" "}
            I dessa branscher kan du ange flera verksamhetsställen och anpassa fälten efter behov.
          </>
        ),
      },
    ],
  },
  {
    title: "Säkerhet, GDPR och drift",
    items: [
      {
        q: "Hur hanteras personuppgifter och GDPR i Byggliggaren?",
        a: "Personuppgifter behandlas enligt GDPR och används endast för att föra personalliggaren och de funktioner ni använder i tjänsten. Uppgifterna säljs aldrig vidare. Åtkomst begränsas till behöriga i respektive projekt, och samlade närvarorapporter kan tas ut avidentifierade utan namn eller personnummer.",
      },
      {
        q: "Var lagras data och hur säker är driften?",
        a: "Uppgifterna lagras inom EU och krypteras både under överföring och i vila. Tjänsten driftas i europeiska datacenter hos leverantörer som är certifierade enligt ISO 27001 och SOC 2. Driften skalar med antalet projekt och besökare, så tjänsten fungerar lika bra för ett enstaka projekt som för många samtidiga byggarbetsplatser.",
      },
      {
        q: "Hur hanteras betalningar och kortuppgifter?",
        a: "Betalningar och abonnemang hanteras av Stripe, som är certifierad enligt PCI DSS Level 1 – den högsta nivån för kortbetalningar. Byggliggaren lagrar aldrig dina kortuppgifter.",
      },
    ],
  },
];

export const FAQ_ITEMS: FaqItem[] = FAQ_GROUPS.flatMap((g) => g.items);
