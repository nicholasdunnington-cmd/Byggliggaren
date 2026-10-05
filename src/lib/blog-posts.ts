import ogBranches2026 from "@/assets/og-blog-branches-personalliggare-2026.jpg";
import ogElektroniskSemester from "@/assets/og-blog-elektronisk-personalliggare-semester-opt.jpg";
import ogSmidigApp from "@/assets/og-blog-smidig-app-personalliggare.jpg";
import type { SkatteverketTopic } from "@/lib/skatteverket-links";


export type BlogPost = {
  slug: string;
  title: string;
  date: string; // ISO yyyy-mm-dd
  updatedAt?: string; // ISO yyyy-mm-dd
  excerpt: string;
  keywords?: string[];
  /** Absolute or site-relative URL to a 1200x630 share image. */
  ogImage?: string;
  content: { type: "p" | "h2"; text: string; sourceTopic?: SkatteverketTopic }[];
  faq?: { q: string; a: string }[];
};

export const BLOG_POSTS: BlogPost[] = [
  {
    slug: "personalliggare-app-branschguide",
    title: "Personalliggare-app: välj rätt för din bransch",
    date: "2026-10-05",
    updatedAt: "2026-10-05",
    excerpt: "Personalliggare-app för bygg, restaurang, frisör, fordonsservice, tvätteri och livsmedelsgrossist. Branschguide med QR-incheckning och Skatteverkets regler.",
    keywords: [
      "personalliggare app", "personalliggare app bygg", "personalliggare app restaurang",
      "personalliggare frisör", "personalliggare fordonsservice", "personalliggare tvätteri",
      "personalliggare livsmedelsgrossist", "personalliggare i mobilen", "digital personalliggare",
    ],
    content: [
      { type: "p", text: "En personalliggare-app samlar uppgifter om vilka som arbetar och när deras arbetspass börjar och slutar. Med Byggliggaren använder personalen mobilen för QR-incheckning, medan ansvarig följer närvaro och historik i appen eller webbläsaren. Tjänsten täcker bygg och anläggning, restaurang, café och bar, frisör och skönhetsvård, fordonsservice, tvätteri samt livsmedelsgrossist. Här får du en praktisk guide till vad du bör kontrollera innan du väljer lösning för just din arbetsplats. Läs också om [Byggliggarens personalliggare-app](/personalliggare-app)." },
      { type: "h2", text: "Börja med branschens regler – inte med appbutiken" },
      { type: "p", text: "Kravet på personalliggare beror på verksamheten och eventuella undantag, inte på vilken telefon personalen har. I byggbranschen ska liggaren vara elektronisk. I de andra berörda branscherna kan den föras manuellt eller elektroniskt enligt Skatteverkets regler. En app är alltså ett sätt att hantera dokumentationen, inte ett generellt lagkrav för alla företag. Kontrollera vem som ska registreras, vilket arbetsställe liggaren avser och hur uppgifterna ska kunna visas vid kontroll. Använd gärna [testet: behöver jag personalliggare?](/behover-jag-personalliggare) som första vägledning och kontrollera sedan reglerna för din verksamhet.", sourceTopic: "general" },
      { type: "h2", text: "Personalliggare-app för bygg och anläggning" },
      { type: "p", text: "På ett bygge kan flera företag arbeta samtidigt. Välj därför en lösning där arbetsplatsen, företagen och personerna hålls ihop, samtidigt som varje projekt har egen närvarolista och historik. I Byggliggaren får projektet en QR-kod som sätts upp på arbetsplatsen. Personalen skannar den med mobilen när arbetet börjar och när det avslutas. Det passar även när underentreprenörer kommer in under projektets gång: registreringen sker på samma arbetsplats utan att nya kortläsare behöver installeras." },
      { type: "p", text: "Vi har särskilda sidor om [personalliggare för bygg](/personalliggare-bygg), [snickare](/personalliggare-snickare), [elektriker](/personalliggare-elektriker), [VVS-företag](/personalliggare-vvs) och [mark och anläggning](/personalliggare-mark-anlaggning). Byggbranschens regler innehåller undantag, och byggherrens respektive entreprenörens skyldigheter måste bedömas för det aktuella arbetet. Appen ersätter inte en eventuell anmälan av byggarbetsplatsen till Skatteverket.", sourceTopic: "construction" },
      { type: "h2", text: "Personalliggare-app för restaurang, café och bar" },
      { type: "p", text: "I restaurangen behöver rutinen fungera även vid korta pass och personalbyten mellan lunch och kväll. Placera QR-koden där personalen naturligt passerar före arbetet, snarare än där gästerna köar. Bestäm vem som följer upp att dagens registreringar är korrekta. Byggliggaren kan användas som [digital personalliggare för restaurang, café och bar](/personalliggare-for/restaurang), med in- och utcheckning i mobilen. Kontrollera vilka personer och verksamheter som omfattas av restaurangreglerna; alla som ska dokumenteras är inte nödvändigtvis tillsvidareanställda.", sourceTopic: "restaurant" },
      { type: "h2", text: "Personalliggare för frisör och skönhetsvård" },
      { type: "p", text: "För en salong är det viktigt att skilja bokade kundbesök från personalens faktiska arbetstid. En kalender med behandlingar är inte samma sak som en personalliggare. Lägg därför incheckningen i öppningsrutinen och utcheckningen när arbetet avslutas. Byggliggaren täcker [frisör och skönhetsvård](/personalliggare-for/frisor). Om flera företag arbetar i samma lokal behöver ni också reda ut vem som ansvarar för respektive verksamhets dokumentation. Skatteverkets branschsida beskriver vilka verksamheter som räknas som kropps- och skönhetsvård och vilka undantag som finns.", sourceTopic: "beauty" },
      { type: "h2", text: "Personalliggare-app för fordonsservice" },
      { type: "p", text: "Fordonsservice omfattar fler verksamheter än en traditionell bilverkstad. Våra sidor täcker [fordonsservice](/personalliggare-for/fordonsservice), [fordonsverkstad](/personalliggare-for/fordonsservice/fordonsverkstad), [däckverkstad](/personalliggare-for/fordonsservice/dackverkstad), [bilvård](/personalliggare-for/fordonsservice/bilvard) samt [plåt- och lackverkstad](/personalliggare-for/fordonsservice/plat-och-lackverkstad). Vid exempelvis däckskifte med extra personal är en tydlig incheckningsrutin särskilt värdefull. Sätt QR-koden vid personalingången och följ upp registreringen under dagen. Använd reglerna för fordonsservice för att bedöma just er verksamhet, även om företaget har flera typer av tjänster.", sourceTopic: "vehicle" },
      { type: "h2", text: "Personalliggare för tvätteri" },
      { type: "p", text: "På ett tvätteri kan arbetet vara uppdelat mellan mottagning, sortering, tvätt och efterbehandling. Personalliggaren ska dokumentera de personer som omfattas av kravet, inte bara dem som står vid kunddisken. För [personalliggare i tvätteri](/personalliggare-for/tvatteri) kan en gemensam QR-kod vid personalingången göra rutinen lättare att följa. Säkerställ att registreringen passar skiftbyten och att ansvarig kan ta fram liggaren vid kontroll. Kontrollera Skatteverkets definition av tvätteriverksamhet om ni också erbjuder uthyrning eller andra textiltjänster.", sourceTopic: "laundry" },
      { type: "h2", text: "Personalliggare för livsmedelsgrossist" },
      { type: "p", text: "För grossistverksamhet är ett tydligt arbetsställe och en fungerande rutin för lagerpersonalen viktiga utgångspunkter. Vår sida om [personalliggare för livsmedelsgrossist](/personalliggare-for/livsmedelsgrossist) visar hur QR-incheckning kan användas i vardagen. Skatteverkets regler gäller livsmedels- och tobaksgrossister, men innebär inte att alla lager och all grossisthandel automatiskt omfattas. Bedöm verksamhetens inriktning och vilka personer som ska dokumenteras innan ni inför rutinen. Har företaget flera arbetsställen behöver ni planera hur rätt liggare hålls tillgänglig på varje plats.", sourceTopic: "wholesale" },
      { type: "h2", text: "Så använder ni appen under en vanlig arbetsdag" },
      { type: "p", text: "Börja med att skapa ett konto och lägga upp projektet eller arbetsstället med rätt bransch. Skriv ut dess QR-kod och sätt den där personalen passerar. Varje person skannar koden och registrerar sig enligt anvisningarna när arbetet börjar. När passet avslutas skannas koden igen för utcheckning. Ansvarig följer närvaron och kontrollerar att liggaren stämmer med verkligheten. Arbetarna behöver inte ladda ner en app från App Store eller Google Play för QR-incheckningen; den öppnas i mobilens webbläsare. Den som vill kan lägga Byggliggaren på hemskärmen som en installerbar webbapp." },
      { type: "h2", text: "Det här bör du kontrollera innan du väljer" },
      { type: "p", text: "Prova hela arbetsflödet, inte bara första incheckningen. Kan en ny person registreras på rätt företag och arbetsplats? Kan personalen checka ut lika enkelt? Kan ansvarig visa både aktuell närvaro och tidigare registreringar? Fungerar rutinen med de telefoner och den uppkoppling ni har på plats? Bestäm också vem som hanterar missade registreringar och hur ni säkerställer att uppgifterna bevaras enligt reglerna. En personalliggare behöver föras korrekt varje arbetsdag; den blir inte korrekt enbart för att tjänsten finns installerad. Se [funktionerna i Byggliggaren](/funktion) och prova rutinen innan ni börjar använda den i verksamheten." },
      { type: "h2", text: "Vad kostar Byggliggarens personalliggare-app?" },
      { type: "p", text: "Byggliggaren kostar 299 kr per månad och aktivt projekt, exklusive moms. App och webb samt obegränsat antal personer och företag ingår, utan bindningstid. Kontrollera [aktuell prisinformation](/pris) när du planerar hur många projekt eller arbetsställen ni behöver. Börja på sidan för [din bransch](/personalliggare-for), eller [registrera dig och skapa ett projekt](/login) för att komma igång." },
    ],
    faq: [
      { q: "Vilka branscher täcker Byggliggarens personalliggare-app?", a: "Bygg och anläggning, restaurang, café och bar, frisör och skönhetsvård, fordonsservice, tvätteri samt livsmedelsgrossist. Vilka verksamheter och personer som måste dokumenteras beror på respektive branschs regler och undantag." },
      { q: "Måste personalen ladda ner en app för att checka in?", a: "Nej. Med Byggliggaren öppnar QR-koden incheckningen i mobilens webbläsare. Tjänsten kan även läggas på hemskärmen som en installerbar webbapp." },
      { q: "Är elektronisk personalliggare ett krav i alla branscher?", a: "Nej. I byggbranschen ska personalliggaren vara elektronisk. I de andra berörda branscherna kan den föras manuellt eller elektroniskt enligt Skatteverkets regler." },
      { q: "Är ett bokningssystem samma sak som en personalliggare?", a: "Nej. Kundbokningar eller planerade pass ersätter inte dokumentationen av vilka personer som faktiskt arbetar och när arbetspassen börjar och slutar." },
      { q: "Vad kostar Byggliggarens app?", a: "299 kr per månad och aktivt projekt exklusive moms. App och webb samt obegränsat antal personer och företag ingår, utan bindningstid." },
    ],
  },
  {
    slug: "brf-ansvarig-personalliggare-stambyte",
    title: "Är vår BRF ansvarig för personalliggaren vid stambyte?",
    date: "2026-09-29",
    updatedAt: "2026-09-29",
    excerpt:
      "Ska er bostadsrättsförening göra stambyte? Då är föreningen byggherre – och därmed ansvarig för personalliggaren. Så fungerar reglerna, när ansvaret kan överlåtas och vad styrelsen bör göra innan första rivningsdagen.",
    keywords: [
      "brf personalliggare",
      "personalliggare stambyte",
      "bostadsrättsförening personalliggare",
      "byggherre brf",
      "stambyte personalliggare ansvar",
      "överlåta personalliggare",
      "e-liggare brf",
    ],
    content: [
      { type: "p", text: "Kort svar: ja. När en bostadsrättsförening beställer ett stambyte är föreningen byggherre, och byggherren ansvarar enligt skatteförfarandelagen för att det finns en elektronisk personalliggare på byggarbetsplatsen. Ansvaret kan överlåtas skriftligt till entreprenören – men görs inget avtal ligger det kvar hos styrelsen. Här går vi igenom vad det betyder i praktiken. Läs även vår sida om [personalliggare för bostadsrättsföreningar](/personalliggare-brf)." },
      { type: "h2", text: "Varför är BRF:en byggherre vid ett stambyte?" },
      { type: "p", text: "Byggherre är den som för egen räkning utför eller låter utföra byggarbeten. Vid ett stambyte är det föreningen som äger fastigheten och beställer arbetet, alltså är föreningen byggherre – även om entreprenören sköter allt på plats. Till skillnad från privatpersoner som renoverar sin egen bostad omfattas bostadsrättsföreningar fullt ut av kravet på personalliggare." },
      { type: "h2", text: "När gäller kravet?" },
      { type: "p", text: "Kravet gäller när den totala byggkostnaden överstiger fyra prisbasbelopp exklusive moms – 236 800 kr år 2026. Ett stambyte i ett flerbostadshus kostar i regel flera miljoner, så gränsen passeras nästan alltid. Samma sak gäller ofta fasadrenovering, takbyte och fönsterbyte. Osäker? Gör [testet: behöver jag personalliggare?](/behover-jag-personalliggare) eller läs om [Skatteverkets krav](/krav)." },
      { type: "h2", text: "Vad innebär byggherrens ansvar?" },
      { type: "p", text: "Byggherren ska anmäla byggstart till Skatteverket innan arbetet börjar, hålla en elektronisk personalliggare tillgänglig på byggarbetsplatsen och spara uppgifterna i två år. Varje arbetsgivare på plats – rivare, rörmokare, [plattsättare](/personalliggare-plattsattare), elektriker och [snickare](/personalliggare-snickare) – ansvarar för att deras egna anställda registreras varje dag. Saknas liggaren kan Skatteverket ta ut kontrollavgift på 12 500 kr, plus 2 500 kr för varje person som inte är registrerad." },
      { type: "h2", text: "Kan styrelsen överlåta ansvaret till entreprenören?" },
      { type: "p", text: "Ja. Byggherren kan genom skriftligt avtal överlåta skyldigheterna att anmäla byggstart och tillhandahålla personalliggaren till den entreprenör som fått uppdraget. Det är vanligt vid stambyten med totalentreprenad. Viktigt: avtalet ska vara skriftligt, och styrelsen bör kontrollera att entreprenören faktiskt har en fungerande elektronisk liggare på plats från första rivningsdagen. Saknas ett skriftligt avtal är det föreningen som bär ansvaret om Skatteverket kommer på kontroll." },
      { type: "h2", text: "Checklista för styrelsen inför stambytet" },
      { type: "p", text: "1. Bestäm om föreningen själv ska ansvara för liggaren eller överlåta ansvaret – skriv in det i entreprenadavtalet. 2. Se till att byggstart anmäls till Skatteverket innan första arbetsdagen. 3. Kontrollera att det finns en elektronisk personalliggare som alla på plats kan använda, även [rivningsföretag](/personalliggare-rivning) och underentreprenörer. 4. Be om att få se liggaren då och då under projektet. 5. Säkerställ att uppgifterna sparas i två år efter att stambytet är klart." },
      { type: "h2", text: "Så enkelt kan det vara med Byggliggaren" },
      { type: "p", text: "Med Byggliggaren skapar föreningen eller entreprenören ett projekt, skriver ut QR-koden och sätter upp den i trapphuset. Alla som arbetar checkar in och ut med mobilen – inga ID06-kort eller kortläsare behövs. Styrelsen kan få egen åtkomst och se i realtid vilka som är på plats. Vid kontroll visas liggaren direkt i mobilen, och den kan exporteras i Skatteverkets XML-format. Priset är 299 kr per månad och projekt exklusive moms, utan bindningstid. [Kom igång med Byggliggaren](/login) eller se [priset](/pris). Byggliggaren hjälper föreningen att möta Skatteverkets krav – enkelt och utan hårdvara." },
    ],
    faq: [
      { q: "Är BRF:en ansvarig för personalliggaren vid stambyte?", a: "Ja. Föreningen är byggherre och ansvarar för personalliggaren, om inte ansvaret skriftligt har överlåtits till entreprenören." },
      { q: "Kan vi överlåta ansvaret till entreprenören?", a: "Ja, genom ett skriftligt avtal kan byggherren överlåta skyldigheten att anmäla byggstart och tillhandahålla personalliggaren till entreprenören." },
      { q: "Vad kostar det om liggaren saknas?", a: "Skatteverket kan ta ut kontrollavgift på 12 500 kr för byggherren, plus 2 500 kr för varje person som inte är registrerad." },
      { q: "Gäller kravet även vid fasadrenovering eller takbyte?", a: "Ja, om den totala byggkostnaden överstiger fyra prisbasbelopp – 236 800 kr exklusive moms år 2026." },
      { q: "Behöver de boende checka in?", a: "Nej. Endast de som utför byggarbete på arbetsplatsen ska registreras, inte boende i fastigheten." },
    ],
  },
  {
    slug: "e-liggare-alternativ-2026",
    title: "E-liggare – så väljer du rätt elektronisk personalliggare 2026",
    date: "2026-09-29",
    updatedAt: "2026-09-29",
    excerpt:
      "Letar du efter e-liggare eller elektronisk personalliggare? Här går vi igenom vad lagen kräver, vad en e-liggare ska klara och vad som skiljer alternativen åt – från kortsystem till QR-incheckning i mobilen från 299 kr/mån.",
    keywords: [
      "e-liggare",
      "eliggare",
      "e liggare",
      "elektronisk personalliggare",
      "e-liggare bygg",
      "e-liggare pris",
      "e-liggare alternativ",
      "personalliggare app",
    ],
    content: [
      { type: "p", text: "E-liggare (elektronisk personalliggare) är den digitala ersättningen för pappersliggaren på byggarbetsplatsen. Skatteverket kräver att byggherren för en personalliggare över alla som arbetar på platsen, och en e-liggare gör det enkelt att uppfylla kraven utan papper, kort eller kortläsare. Hos [Byggliggaren](/pris) kostar en e-liggare 299 kr per månad och aktivt projekt, exklusive moms, med incheckning via QR-kod i mobilen. Läs mer om [elektronisk personalliggare](/elektronisk-personalliggare)." },
      { type: "h2", text: "Vad är en e-liggare?" },
      { type: "p", text: "En e-liggare är en elektronisk personalliggare där varje person som arbetar på arbetsplatsen checkar in och ut digitalt. Liggaren uppdateras i realtid, kan visas direkt vid Skatteverkets kontroll och sparas i minst två år. Kravet gäller normalt byggprojekt där byggkostnaden överstiger fyra prisbasbelopp – 236 800 kr år 2026 – och ansvaret vilar på byggherren. Osäker på om ditt projekt omfattas? Gör [testet: behöver jag personalliggare?](/behover-jag-personalliggare)." },
      { type: "h2", text: "Vad ska en e-liggare klara?" },
      { type: "p", text: "Oavsett vilken leverantör du väljer ska e-liggaren klara fyra saker: 1. Registrera in- och utcheckning direkt när arbetet börjar och avslutas. 2. Visa vilka som är på plats just nu – vid ett [oanmält besök från Skatteverket](/blogg/skatteverket-ovantade-besok-byggarbetsplatser-2026) räcker det inte med att skriva ut en lista i efterhand. 3. Spara uppgifterna i två år efter att projektet avslutats. 4. Hantera alla på platsen – egna anställda, inhyrd personal och underentreprenörer. En saknad eller felaktig liggare riskerar kontrollavgift på 12 500 kr plus tillägg per odokumenterad person." },
      { type: "h2", text: "Kortsystem eller QR-incheckning?" },
      { type: "p", text: "Den största skillnaden mellan e-liggare-alternativen är hur personalen checkar in. Kortbaserade system kräver en kortläsare per arbetsplats och ett kort per person – ofta 500–1 000 kr per månad och arbetsplats plus kort- och läsarkostnader, och vanligen 12 månaders bindningstid. Med QR-incheckning skannar varje person en QR-kod med sin egen mobil: ingen hårdvara, inga tappade kort och ingen extra avgift när en ny underentreprenör kommer till projektet. Läs mer om [QR-incheckning på byggarbetsplatsen](/blogg/qr-incheckning-bygg-arbetsplats-2026)." },
      { type: "h2", text: "Vad kostar en e-liggare 2026?" },
      { type: "p", text: "Prisbilden 2026: Byggliggaren kostar 299 kr per månad och aktivt projekt exklusive moms (373,75 kr inkl. moms), med obegränsat antal personer och företag, utan bindningstid, startavgift eller hårdvara. Kortbaserade system ligger ofta på cirka 500–1 000 kr per månad och arbetsplats plus avgifter per kort och läsare. Du betalar bara för projekt som pågår – avslutade projekt kostar inget men historiken finns kvar. Se hela [jämförelsen av personalliggare](/jamfor)." },
      { type: "h2", text: "Export till Skatteverket och integrationer" },
      { type: "p", text: "En bra e-liggare ska kunna exportera uppgifterna i de format som behövs vid kontroll. Byggliggaren exporterar till Skatteverkets XML-format samt Excel/CSV och PDF, och har färdig integration mot både [Fortnox](/fortnox) och Bokio så att närvarouppgifter och underlag följer med till bokföringen utan dubbelregistrering. Integrationerna ingår från Byggliggarens sida – integrationspartnern kan ta ut en egen avgift." },
      { type: "h2", text: "Kom igång på under tio minuter" },
      { type: "p", text: "Skapa kontot, starta projektet, skriv ut QR-koden och låt första personen checka in – allt på under tio minuter. [Kom igång med Byggliggaren](/login) eller läs mer om [personalliggare för bygg](/personalliggare-bygg). Byggliggaren hjälper dig att möta Skatteverkets krav på personalliggare – enkelt, utan hårdvara och utan bindningstid." },
    ],
    faq: [
      { q: "Vad är en e-liggare?", a: "En e-liggare är en elektronisk personalliggare där alla som arbetar på arbetsplatsen checkar in och ut digitalt. Liggaren uppdateras i realtid, kan visas vid Skatteverkets kontroll och sparas i två år." },
      { q: "Vad kostar en e-liggare?", a: "Byggliggaren kostar 299 kr per månad och aktivt projekt exklusive moms (373,75 kr inkl. moms), med obegränsat antal personer och företag. Ingen bindningstid, startavgift eller hårdvara. Kortbaserade system kostar ofta cirka 500–1 000 kr per månad och arbetsplats plus kort- och läsaravgifter." },
      { q: "Behövs ID06-kort eller kortläsare med en e-liggare?", a: "Nej, inte med Byggliggaren. Incheckningen sker genom att personen skannar en QR-kod med sin egen mobil, så du slipper kostnaden för kort per person och kortläsare per arbetsplats." },
      { q: "Vem ansvarar för att personalliggaren förs?", a: "Byggherren ansvarar för att personalliggaren förs på byggarbetsplatsen. Saknas liggaren, eller är den felaktig, riskerar byggherren kontrollavgift på 12 500 kr plus tillägg per odokumenterad person." },
      { q: "Kan en e-liggare exporteras till Skatteverket?", a: "Ja. Byggliggaren exporterar liggaren till Skatteverkets XML-format samt Excel/CSV och PDF, och liggaren kan visas direkt i mobilen vid en kontroll." },
      { q: "Fungerar e-liggaren för underentreprenörer?", a: "Ja. Alla företag och personer på arbetsplatsen skannar samma QR-kod och anger sitt företag vid incheckningen. Antalet personer och företag per projekt är obegränsat." },
    ],
  },
  {
    slug: "qr-incheckning-bygg-arbetsplats-2026",
    title: "QR-incheckning på byggarbetsplatsen – så fungerar det",
    date: "2026-09-17",
    updatedAt: "2026-09-17",
    excerpt:
      "QR-incheckning på byggarbetsplatsen: personalen skannar en QR-kod vid grinden med sin egen mobil – inga kort, inga läsare, inga startavgifter. Så uppfyller du Skatteverkets krav på personalliggare från 299 kr/mån per aktivt projekt.",
    keywords: [
      "QR incheckning bygg arbetsplats",
      "QR incheckning bygg",
      "incheckning byggarbetsplats",
      "QR-kod personalliggare",
      "QR personalliggare bygg",
      "incheckning bygg app",
      "elektronisk personalliggare QR",
    ],
    content: [
      { type: "p", text: "QR-incheckning på byggarbetsplatsen betyder att varje person som arbetar på platsen skannar en QR-kod med sin egen mobil när arbetet börjar och avslutas. Det ersätter ID06-kort, kortläsare och manuella liggare – och uppfyller Skatteverkets krav på personalliggare från 299 kr/mån per aktivt projekt hos [Byggliggaren](/pris). Läs mer om [elektronisk personalliggare för bygg](/personalliggare-bygg)." },
      { type: "h2", text: "Så fungerar QR-incheckning steg för steg" },
      { type: "p", text: "1. Byggföretaget skapar projektet i appen eller webben – tar under tio minuter. 2. En färdig A4-skylt med projektets QR-kod skrivs ut och sätts upp vid entrén eller i boden. 3. Varje person skannar koden med mobilens kamera när arbetet börjar. 4. Personen fyller i namn, företag och personnummer – på över 20 språk – direkt i telefonen. 5. Vid slutet av dagen skannas koden igen för utcheckning. Liggaren uppdateras i realtid och du ser direkt vilka som är inne. Läs mer om hur [QR-incheckning och personalliggare fungerar](/digital-personalliggare)." },
      { type: "h2", text: "Varför QR istället för kort och läsare?" },
      { type: "p", text: "Kortbaserade system kräver en kortläsare per arbetsplats och ett kort per person – ofta 500–1 000 kr per månad och arbetsplats plus kort- och läsarkostnader, och vanligen 12 månaders bindningstid. Med QR-incheckning har alla redan det som behövs i fickan: mobilen. Ingen hårdvara, ingen väntan på kort, inga tappade kort och ingen extra avgift när en ny underentreprenör kommer till projektet." },
      { type: "h2", text: "Uppfyller QR-incheckning lagkraven?" },
      { type: "p", text: "Ja. En elektronisk personalliggare förs enligt Skatteverkets krav när varje incheckning och utcheckning registreras direkt och uppgifterna kan visas vid kontroll samt sparas i två år. Vid Skatteverkets [oanmälda besök](/blogg/skatteverket-ovantade-besok-byggarbetsplatser-2026) visar du liggaren direkt i mobilen, eller exporterar till Skatteverkets XML-format, Excel/CSV eller PDF. En saknad eller felaktig liggare riskerar kontrollavgift på 12 500 kr plus tillägg per odokumenterad person." },
      { type: "h2", text: "Vem checkar in?" },
      { type: "p", text: "Alla som arbetar på byggarbetsplatsen – egna anställda, inhyrd personal och underentreprenörer. Varje företag på plats får rätt insyn i liggaren, och antalet personer och företag per projekt är obegränsat. Det finns även stöd för GPS-incheckning och geo-fencing för dig som vill att incheckningen ska kunna ske automatiskt inom arbetsplatsens område." },
      { type: "h2", text: "Integration med Fortnox och Bokio" },
      { type: "p", text: "Byggliggaren har färdig integration mot både [Fortnox](/fortnox) och Bokio. Närvarouppgifter och underlag följer med till ditt bokföringsprogram utan dubbelregistrering. Integrationerna ingår från Byggliggarens sida – integrationspartnern kan ta ut en egen avgift." },
      { type: "h2", text: "Vad kostar QR-incheckning?" },
      { type: "p", text: "299 kr per månad och aktivt projekt, exklusive moms (373,75 kr inkl. moms). Obegränsat antal personer och företag, app och webb, QR-skylt för A4-utskrift, export till Skatteverket och lagring i molnet ingår. Ingen bindningstid, ingen startavgift – avslutade projekt kostar inget men historiken finns kvar. Se hela [prislistan och jämförelsen](/jamfor)." },
      { type: "h2", text: "Kom igång idag" },
      { type: "p", text: "Skapa kontot, starta projektet, skriv ut QR-koden och låt första personen checka in – allt på under tio minuter. [Kom igång med Byggliggaren](/login). Osäker på om ditt projekt omfattas? Gör [testet: behöver jag personalliggare?](/behover-jag-personalliggare)." },
    ],
    faq: [
      { q: "Hur fungerar QR-incheckning på en byggarbetsplats?", a: "En A4-skylt med projektets QR-kod sätts upp vid entrén. Varje person skannar koden med sin egen mobil när arbetet börjar och avslutas, anger namn, företag och personnummer, och personalliggaren uppdateras i realtid. Inga kort eller kortläsare behövs." },
      { q: "Uppfyller QR-incheckning Skatteverkets krav på personalliggare?", a: "Ja, förutsatt att incheckning och utcheckning registreras direkt, att uppgifterna kan visas vid kontroll och att liggaren sparas i två år. Byggliggaren uppfyller dessa krav och stödjer export till Skatteverkets XML-format." },
      { q: "Behövs ID06-kort med QR-incheckning?", a: "Nej. QR-incheckningen sker med personens egen mobil, så du slipper kostnaden för kort per person och kortläsare per arbetsplats." },
      { q: "Vad händer om personalen glömmer att checka ut?", a: "Du ser i realtid vilka som är inne och kan hantera utcheckning i projektvyn. Liggaren ska återspegla närvaron korrekt, så rätta utcheckningar samma dag." },
      { q: "Vad kostar QR-incheckning för bygg?", a: "Byggliggaren kostar 299 kr per månad och aktivt projekt exklusive moms (373,75 kr inkl. moms), med obegränsat antal personer och företag. Ingen bindningstid, ingen startavgift och ingen hårdvara." },
      { q: "Kan underentreprenörer använda samma QR-kod?", a: "Ja. Alla företag och personer på arbetsplatsen skannar samma QR-kod och anger sitt företag vid incheckningen. Varje företag får rätt insyn i sin del av liggaren." },
    ],
  },
  {
    slug: "elektronisk-personalliggare-bygg-pris-2026",
    title: "Elektronisk personalliggare bygg – pris 2026 (299 kr/mån)",
    date: "2026-09-17",
    updatedAt: "2026-09-17",
    excerpt:
      "Vad kostar en elektronisk personalliggare för bygg 2026? Här är hela prisbilden: månadskostnad, dolda avgifter, kort och hårdvara – och priset hos Byggliggaren, 299 kr/mån per aktivt projekt exkl. moms med Fortnox- och Bokio-integration.",
    keywords: [
      "elektronisk personalliggare bygg pris",
      "personalliggare pris",
      "vad kostar personalliggare bygg",
      "billig elektronisk personalliggare",
      "personalliggare pris 2026",
      "personalliggare utan bindningstid",
      "personalliggare Fortnox",
      "personalliggare Bokio",
    ],
    content: [
      { type: "p", text: "Kort svar: en elektronisk personalliggare för bygg kostar 2026 typiskt mellan 299 kr och drygt 1 000 kr per månad. Hos Byggliggaren är priset 299 kr per månad och aktivt projekt, exklusive moms, med obegränsat antal personer och företag, ingen bindningstid och ingen hårdvara. Se hela [prislistan](/pris) eller läs mer om [elektronisk personalliggare för bygg](/personalliggare-bygg)." },
      { type: "h2", text: "Vad påverkar priset på en elektronisk personalliggare?" },
      { type: "p", text: "Prisbilden i byggbranschen styrs av fyra saker: hur många projekt du har igång, hur många personer som ska checka in, om lösningen kräver hårdvara och om du binder upp dig på ett år. Kortbaserade system tar ofta en fast månadsavgift per arbetsplats plus avgift per kort, per läsare och per användare. Det är där kostnaden springer iväg för små byggföretag som bara har ett eller två projekt igång samtidigt." },
      { type: "h2", text: "Prisjämförelse 2026 – vad du faktiskt betalar" },
      { type: "p", text: "Byggliggaren: 299 kr/mån per aktivt projekt exkl. moms. Obegränsat antal personer och underentreprenörer ingår, QR-incheckning i mobilen, app och webb ingår, ingen bindningstid och ingen startavgift. Kortbaserade system: ofta från cirka 500–1 000 kr/mån per arbetsplats, plus kortläsare, ID06-kort per person och normalt 12 månaders bindningstid. Gratisappar: räcker sällan för lagkravet, eftersom uppgifterna ska kunna visas direkt vid Skatteverkets kontroll och sparas i två år. Se en detaljerad [jämförelse av personalliggare](/jamfor)." },
      { type: "h2", text: "Betala bara för projekt som pågår" },
      { type: "p", text: "Den största skillnaden är att du hos Byggliggaren betalar per aktivt projekt. Ett avslutat projekt kostar ingenting – historiken finns kvar och kan exporteras, men abonnemanget löper bara medan bygget pågår. För ett företag som kör tre projekt om året med två månaders byggtid var blir det cirka 1 800 kr per år i stället för ett årsabonnemang på tio tusen kronor." },
      { type: "h2", text: "Integration med Fortnox och Bokio ingår" },
      { type: "p", text: "Byggliggaren har färdig integration mot både [Fortnox](/fortnox) och Bokio. Du kopplar projektet till ditt bokföringsprogram och slipper mata in samma uppgifter två gånger: närvarotimmar och underlag följer med, och fakturor och verifikat hamnar där du redan gör din bokföring. Integrationerna ingår i priset från Byggliggarens sida – observera att integrationspartnern kan ta ut en egen avgift för sin tjänst. Det gör att den totala kostnaden för administration blir lägre än priset på personalliggaren i sig, eftersom timmar och underlag inte behöver hanteras manuellt." },
      { type: "h2", text: "Vad ingår i 299 kr per månad?" },
      { type: "p", text: "I priset ingår elektronisk personalliggare enligt Skatteverkets krav, QR-incheckning utan kort och läsare, obegränsat antal personer och företag per projekt, app och webbläsare, incheckning på 25+ språk, GPS- och geo-fencing-alternativ, export till Skatteverkets XML-format samt Excel/CSV och PDF, lagring av liggaren i molnet, samt integration mot Fortnox och Bokio. Läs mer om [vad som ingår och vad som är tillägg](/funktion)." },
      { type: "h2", text: "Moms, faktura och uppsägning" },
      { type: "p", text: "299 kr är exklusive moms, vilket motsvarar 373,75 kr inklusive moms för dig som inte är momsregistrerad. Fakturan skickas automatiskt via e-post varje månad och betalningen sker med kort. Det finns ingen bindningstid: du säger upp när projektet är klart och betalar inget mer efter den påbörjade perioden." },
      { type: "h2", text: "Är det värt priset jämfört med kontrollavgiften?" },
      { type: "p", text: "Kontrollavgiften vid en kontroll där liggaren saknas eller är felaktig är 12 500 kr, plus ett tillägg per person som är på plats utan att vara dokumenterad. En månad med Byggliggaren kostar mindre än 2,5 procent av en enda kontrollavgift. Läs om [Skatteverkets kontroll av personalliggare](/blogg/skatteverket-kontroll-personalliggare-bygg-2026) och om vad som händer när [liggaren saknas](/blogg/hantverkare-missade-personalliggare-konsekvenser-tillsyn)." },
      { type: "h2", text: "Osäker på om du behöver personalliggare?" },
      { type: "p", text: "Kravet gäller normalt byggprojekt där byggkostnaden överstiger fyra prisbasbelopp, 236 800 kr år 2026. Gör [testet: behöver jag personalliggare?](/behover-jag-personalliggare) så får du svar på under en minut. Vill du komma igång direkt tar det under tio minuter att [skapa projektet](/login), skriva ut QR-koden och låta första personen checka in." },
    ],
    faq: [
      { q: "Vad kostar en elektronisk personalliggare för bygg 2026?", a: "Byggliggaren kostar 299 kr per månad och aktivt projekt, exklusive moms (373,75 kr inkl. moms). Obegränsat antal personer och företag ingår, utan bindningstid, startavgift eller hårdvara. Kortbaserade system i byggbranschen kostar ofta från cirka 500–1 000 kr per månad och arbetsplats plus kort- och läsaravgifter." },
      { q: "Finns det någon gratis personalliggare för bygg?", a: "Det finns gratisappar, men de uppfyller sällan Skatteverkets krav på att liggaren ska föras i realtid, kunna visas direkt vid kontroll och sparas i två år. Risken är en kontrollavgift på 12 500 kr, vilket blir betydligt dyrare än en abonnemangsavgift." },
      { q: "Behöver jag betala för projekt som är avslutade?", a: "Nej. Du betalar bara per aktivt projekt. När projektet avslutas upphör månadsavgiften, men historiken finns kvar och kan exporteras till XML, Excel eller PDF." },
      { q: "Ingår integration med Fortnox och Bokio i priset?", a: "Ja, Byggliggaren har färdig integration mot både Fortnox och Bokio och den ingår i månadspriset. Integrationspartnern kan däremot ta ut en egen avgift för sin egen tjänst." },
      { q: "Krävs ID06-kort eller kortläsare?", a: "Nej. Incheckning sker genom att personen skannar en QR-kod med sin egen mobil, så du slipper kostnaden för kort per person och kortläsare per arbetsplats." },
      { q: "Är det bindningstid på abonnemanget?", a: "Nej, det finns ingen bindningstid. Du säger upp när du vill och betalar inget efter den påbörjade månaden." },
    ],
  },
  {
    slug: "skatteverket-ovantade-besok-byggarbetsplatser-2026",
    title: "Skatteverket gör oanmälda besök på byggarbetsplatser – så är du förberedd",
    date: "2026-09-07",
    updatedAt: "2026-09-07",
    excerpt:
      "Skatteverket satsar på oanmälda kontrollbesök på byggarbetsplatser. Så ser du till att din elektroniska personalliggare håller vid ett oväntat besök.",
    keywords: [
      "Skatteverket kontroll byggarbetsplats",
      "oanmält besök Skatteverket bygg",
      "elektronisk personalliggare kontroll",
      "personalliggare bygg 2026",
      "kontrollavgift personalliggare",
    ],
    content: [
      { type: "p", text: "Skatteverket har dragit igång en ny satsning där byggarbetsplatser får oanmälda besök. Tidningen Byggnadsarbetaren rapporterar om satsningen i artikeln [Skatteverket i ny satsning: byggarbetsplatser får oväntade besök](https://www.byggnadsarbetaren.se/skatteverket-i-ny-satsning-byggarbetsplatser-far-ovantade-besok/). Poängen med ett oanmält besök är just att liggaren ska vara korrekt hela tiden – inte städas till i efterhand." },
      { type: "h2", text: "Vad kontrolleras vid ett besök?" },
      { type: "p", text: "Kontrollanterna jämför vilka som faktiskt är på plats med vilka som är incheckade i personalliggaren. De tittar också på att byggarbetsplatsen är anmäld, att varje företag på plats har en egen liggare och att uppgifterna kan visas direkt vid besöket. Läs mer om [lagkraven](/krav) och om [Skatteverkets kontroll av personalliggare](/blogg/skatteverket-kontroll-personalliggare-bygg-2026)." },
      { type: "h2", text: "Vad kostar ett fel?" },
      { type: "p", text: "Saknas liggaren eller är den inte uppdaterad kan kontrollavgift tas ut, med ytterligare avgift per person som inte är dokumenterad. Det blir snabbt dyrare än att ha ordning från start – och de vanligaste misstagen är enkla att undvika, se [5 vanliga misstag vid Skatteverkets kontroll](/blogg/5-vanliga-misstag-skatteverkets-kontroll-bygg-2026)." },
      { type: "h2", text: "Så är du förberedd" },
      { type: "p", text: "Med en elektronisk personalliggare checkar personalen in genom att skanna en QR-kod med mobilen, och du ser i realtid vilka som är inne. Vid ett besök visar du liggaren direkt i mobilen eller exporterar till Skatteverkets XML-format, CSV eller PDF. Är du byggherre – kom ihåg att [anmäla byggarbetsplatsen](/blogg/anmala-byggarbetsplats-skatteverket-steg-for-steg-2026) innan byggandet startar." },
      { type: "h2", text: "Kom igång innan besöket" },
      { type: "p", text: "Skapa projektet, skriv ut QR-koden och låt personalen checka in – det tar under tio minuter. [Kom igång med Byggliggaren](/login) för 299 kr/mån per aktivt projekt, exkl. moms, utan bindningstid." },
    ],
    faq: [
      { q: "Måste Skatteverket meddela ett kontrollbesök i förväg?", a: "Nej. Skatteverket får göra oanmälda kontrollbesök på byggarbetsplatser, vilket innebär att personalliggaren måste vara korrekt förd vid varje tidpunkt." },
      { q: "Vad händer om personalliggaren inte är uppdaterad?", a: "Skatteverket kan besluta om kontrollavgift, med ett tillägg per person som är på plats men inte dokumenterad i liggaren." },
      { q: "Hur visar jag liggaren vid ett besök?", a: "Med en elektronisk personalliggare visar du incheckade personer direkt i mobilen och kan exportera underlag till Skatteverkets XML-format, CSV eller PDF." },
    ],
  },
  {

    slug: "sa-registrerar-du-och-kommer-igang-med-personalliggare-2026",
    title: "Så registrerar du och kommer igång med en personalliggare 2026",
    date: "2026-08-25",
    updatedAt: "2026-08-25",
    excerpt:
      "Steg för steg: så registrerar du dig och kommer igång med en elektronisk personalliggare på under tio minuter – för bygg, restaurang, café och bar, frisör och skönhetsvård, fordonsservice, tvätteri och livsmedelsgrossist.",
    keywords: [
      "registrera personalliggare",
      "komma igång med personalliggare",
      "elektronisk personalliggare 2026",
      "digital personalliggare registrering",
      "skapa personalliggare",
      "personalliggare QR-kod",
      "personalliggare bygg restaurang frisör",
    ],
    content: [
      { type: "p", text: "Att komma igång med en personalliggare tar några minuter – inte några dagar. Här är hela vägen från registrering till att första personen checkar in med sin mobil. Vill du först veta vad kravet innebär kan du läsa vår [guide till personalliggare](/personalliggare)." },
      { type: "h2", text: "Steg 1 – Registrera konto" },
      { type: "p", text: "Gå till [inloggnings- och registreringssidan](/login) och skapa ett konto med din e-postadress eller med Google. Ingen installation, inget kort krävs för att registrera dig och du kan skapa ditt första projekt direkt." },
      { type: "h2", text: "Steg 2 – Skapa projekt eller arbetsställe" },
      { type: "p", text: "Skapa ett projekt per arbetsplats eller verksamhetsställe. Du väljer bransch i en dropdown, anger adress, startdatum och antingen slutdatum eller \"tillsvidare\". För övriga branscher kan du lägga till flera verksamhetsställen i samma flöde, och fält som byggherre och huvudentreprenör visas bara när de är relevanta." },
      { type: "h2", text: "Steg 3 – Skriv ut QR-koden" },
      { type: "p", text: "Varje projekt får en färdig utskriftsvy anpassad för A4. Sätt upp QR-koden vid entrén, i bodén eller i personalutrymmet. Läs mer om hur [QR-incheckning fungerar](/digital-personalliggare)." },
      { type: "h2", text: "Steg 4 – Låt personalen checka in" },
      { type: "p", text: "Personalen skannar QR-koden med sin egen mobilkamera och checkar in på under fem sekunder – ingen app att installera och stöd för 25+ språk. Du ser vilka som är inne i realtid och kan exportera till CSV, PDF eller Skatteverkets XML-format inför en kontroll." },
      { type: "h2", text: "Steg 5 – Aktivera projektet" },
      { type: "p", text: "När projektet ska vara skarpt aktiverar du det för 299 kr per månad och aktivt projekt, exklusive moms. Obegränsat antal personer och företag ingår, ingen bindningstid, och fakturan kommer automatiskt via e-post varje månad." },
      { type: "h2", text: "Registrering per bransch – välj din" },
      { type: "p", text: "Byggliggaren fungerar för alla branscher med lagkrav på personalliggare. Läs mer om just din verksamhet: [personalliggare för bygg och anläggning](/personalliggare-bygg), [restaurang, café och bar](/personalliggare-for/restaurang), [frisör och skönhetsvård](/personalliggare-for/frisor), [fordonsservice och bilverkstad](/personalliggare-for/fordonsservice), [livsmedels- och tobaksgrossist](/personalliggare-for/livsmedelsgrossist) och [tvätteri och textilservice](/personalliggare-for/tvatteri). En översikt av alla branscher finns på [personalliggare för fler branscher](/personalliggare-for) och en full lista över lagkraven i inlägget [vilka branscher har lagkrav på personalliggare 2026](/blogg/vilka-branscher-har-lagkrav-pa-personalliggare-2026)." },
      { type: "h2", text: "Inom bygg: anmäl byggarbetsplatsen först" },
      { type: "p", text: "Är du byggherre ska byggarbetsplatsen anmälas till Skatteverket innan byggandet startar. Vi har en steg-för-steg-guide för [hur du anmäler byggarbetsplatsen](/blogg/anmala-byggarbetsplats-skatteverket-steg-for-steg-2026), och du kan läsa om [lagkraven](/krav) samt testa om ditt projekt omfattas i vårt [1-minutstest](/behover-jag-personalliggare)." },
      { type: "h2", text: "Kom igång nu" },
      { type: "p", text: "Registrera dig, skapa projektet och skriv ut QR-koden – du kan vara igång innan kaffet är klart. [Kom igång med Byggliggaren](/login) för 299 kr/mån per aktivt projekt, exkl. moms, utan bindningstid." },
    ],
    faq: [
      { q: "Hur registrerar jag en personalliggare?", a: "Skapa ett konto på byggliggaren.com, lägg upp ett projekt eller verksamhetsställe med adress och datum, skriv ut QR-koden och låt personalen checka in med sin mobil. Det tar under tio minuter." },
      { q: "Behöver jag installera en app?", a: "Nej. Byggliggaren är webbaserad. Personalen skannar QR-koden med mobilkameran och checkar in direkt i webbläsaren." },
      { q: "Vilka branscher kan registrera sig?", a: "Bygg och anläggning, restaurang, café och bar, frisör och kropps- och skönhetsvård, fordonsservice, tvätteri samt livsmedels- och tobaksgrossist." },
      { q: "Vad kostar det att komma igång?", a: "299 kr per månad och aktivt projekt, exklusive moms. Obegränsat antal personer och företag ingår och det finns ingen bindningstid." },
      { q: "Måste jag anmäla byggarbetsplatsen till Skatteverket?", a: "Ja, inom byggbranschen ska byggherren anmäla byggarbetsplatsen till Skatteverket innan det faktiska byggandet påbörjas." },
    ],
  },
  {

    slug: "vilka-branscher-har-lagkrav-pa-personalliggare-2026",
    title: "Vilka branscher har lagkrav på personalliggare 2026 (full lista)?",
    date: "2026-08-24",
    updatedAt: "2026-08-24",
    excerpt:
      "Full lista 2026: vilka branscher och verksamheter måste föra personalliggare enligt Skatteverket? Bygg, restaurang, frisör, fordonsservice, skönhetsvård, tvätteri och livsmedelsgrossist – med detaljerade undergrupper.",
    keywords: [
      "vilka branscher har lagkrav på personalliggare",
      "personalliggare branscher 2026",
      "personalliggare lagkrav",
      "vilka företag måste ha personalliggare",
      "personalliggare bygg restaurang frisör",
      "Skatteverket personalliggare branscher",
      "elektronisk personalliggare branscher",
      "personalliggare fordonsservice",
      "personalliggare livsmedelsgrossist",
      "personalliggare tvätteri",
    ],
    ogImage: ogBranches2026,
    content: [
      { type: "p", text: "Personalliggare är ett lagkrav i flera branscher i Sverige, men vilka gäller det egentligen? Här går vi igenom vilka branscher och verksamheter som måste föra personalliggare. Är du osäker på vad en personalliggare är kan du läsa vår [enkla guide till personalliggare](/personalliggare) först." },
      { type: "h2", text: "Vad är en personalliggare?" },
      { type: "p", text: "En personalliggare är en dokumentation över vilka personer som arbetar i en verksamhet och när de är på plats. Syftet är att motverka svartarbete och säkerställa rättvis konkurrens mellan företag." },
      { type: "h2", text: "Branscher med krav på personalliggare" },
      { type: "p", text: "Enligt Skatteverket gäller lagkravet på personalliggare för följande branscher: byggbranschen (elektronisk personalliggare), restaurang och café, fordonsservice, frisör/hårvård, kropps- och skönhetsvård, tvätteribranschen samt livsmedels- och tobaksgrossist. Driver du verksamhet inom någon av dessa branscher måste du föra en korrekt och uppdaterad personalliggare." },
      { type: "h2", text: "Personalliggare för byggbranschen" },
      { type: "p", text: "I byggbranschen ska personalliggaren föras elektroniskt. Du som är byggherre ska anmäla varje byggarbetsplats till Skatteverket innan det faktiska byggandet startar. Byggliggaren är en elektronisk personalliggare för bygg som fungerar direkt i webbläsaren och appen. Läs mer i inlägget [personalliggare bygg regler 2026](/personalliggare-bygg)." },
      { type: "h2", text: "Personalliggare för restaurang och café" },
      { type: "p", text: "Kravet på personalliggare omfattar restaurangverksamhet i bred bemärkelse. Det inkluderar gatukök, kaféer, personalmatsalar, cateringverksamhet, centralkök, pizzabutiker och liknande ställen där man kan hämta mat. Med Byggliggaren kan du enkelt skapa en [digital personalliggare för restaurang, café och bar](/personalliggare-for/restaurang)." },
      { type: "h2", text: "Personalliggare för fordonsservice" },
      { type: "p", text: "Som fordonsservice räknas underhåll och reparationer av motordrivna fordon som avses i lagen (2001:559) om vägtrafikdefinitioner. Med motordrivet fordon avses ett fordon som för framdrivande är försett med motor, dock inte ett sådant eldrivet fordon som är att anse som cykel. Exempel på åtgärder som ingår är bilverkstad och reparationer, däckservice, lackering, plåtarbeten, glasarbeten, tvätt och rekonditionering, hjulskifte och däckservice. Läs mer om [personalliggare för fordonsservice](/personalliggare-for/fordonsservice)." },
      { type: "h2", text: "Personalliggare för frisör och hårvård" },
      { type: "p", text: "Alla olika typer av hårvård omfattas av kravet på personalliggare. Det gäller frisörsalonger, hårvårdsverksamhet och andra verksamheter inom hårvård. Läs mer om [personalliggare för frisör och skönhetsvård](/personalliggare-for/frisor)." },
      { type: "h2", text: "Personalliggare för kropps- och skönhetsvård" },
      { type: "p", text: "Kropps- och skönhetsvårdsbranschen omfattas också av personalliggarkravet. Detaljerade exempel är hudvård, makeup, manikyr, pedikyr, massage, piercing, solsprayning, tandblekning och tatuering. Dessa verksamheter kan också använda [personalliggare för frisör och skönhetsvård](/personalliggare-for/frisor)." },
      { type: "h2", text: "Personalliggare för tvätteri" },
      { type: "p", text: "Med tvätteriverksamhet avses rengöring av textilier eller jämförbara material samt uthyrning, färgning, lagning eller ändring av textilier i samband med sådan verksamhet. Läs mer om [personalliggare för tvätteri](/personalliggare-for/tvatteri)." },
      { type: "h2", text: "Personalliggare för livsmedels- och tobaksgrossist" },
      { type: "p", text: "Partihandel med livsmedel, drycker och tobak omfattas av kravet på personalliggare. Det gäller grossistverksamhet där varorna lagras och säljs vidare till andra företag. Läs mer om [personalliggare för livsmedelsgrossist](/personalliggare-for/livsmedelsgrossist)." },
      { type: "h2", text: "Kom igång med Byggliggaren för din bransch" },
      { type: "p", text: "Oavsett om du driver verksamhet inom bygg, restaurang, fordonsservice, frisör, skönhetsvård, tvätteri eller livsmedelsgrossist kan du använda Byggliggaren. Skapa ett projekt per arbetsställe, skriv ut QR-koden och låt personalen checka in på några sekunder. [Kom igång med Byggliggaren](/login) för 299 kr per månad och aktivt projekt, exklusive moms." },
    ],
    faq: [
      { q: "Vilka branscher har lagkrav på personalliggare 2026?", a: "Byggbranschen, restaurang och café, fordonsservice, frisör och hårvård, kropps- och skönhetsvård, tvätteri samt livsmedels- och tobaksgrossist." },
      { q: "Måste personalliggaren vara elektronisk i alla branscher?", a: "I byggbranschen ska personalliggaren föras elektroniskt enligt Skatteverkets krav. I vissa andra branscher kan pappersliggare vara tillåtna, men en digital personalliggare är smidigare och säkrare." },
      { q: "Vad ingår i fordonsservice?", a: "Bilverkstad, reparationer, däckservice, lackering, plåtarbeten, glasarbeten, tvätt och rekonditionering samt hjulskifte." },
      { q: "Vad ingår i kropps- och skönhetsvård?", a: "Hudvård, makeup, manikyr, pedikyr, massage, piercing, solsprayning, tandblekning och tatuering." },
      { q: "Vad kostar en digital personalliggare hos Byggliggaren?", a: "299 kr per månad och aktivt projekt, exklusive moms. Obegränsat antal personer och företag ingår. Ingen bindningstid." },
    ],
  },
  {
    slug: "vilken-personalliggare-litet-byggforetag-2026",

    title: "Vilken personalliggare ska ett litet byggföretag välja 2026?",
    date: "2026-07-18",
    updatedAt: "2026-07-18",
    excerpt:
      "Guide för små byggföretag som ska välja personalliggare 2026. Vi jämför enkla lösningar för småföretag med stora system för större entreprenader – och visar när Byggliggaren är rätt val.",
    keywords: [
      "personalliggare litet byggföretag",
      "bästa personalliggare små byggfirmor",
      "personalliggare småföretag",
      "enkel personalliggare bygg",
      "personalliggare pris",
      "personalliggare utan ID06",
      "digital personalliggare små projekt",
      "personalliggare bygg 2026",
    ],
    content: [
      { type: "p", text: "Är du snickare, elektriker eller egen företagare med ett par anställda? Då behöver du sällan samma tunga system som ett byggbolag med 500 anställda. Ändå är [Skatteverkets krav på personalliggare](/krav) desamma – oavsett om ni är två eller tvåhundra på plats. Här går vi igenom hur du väljer rätt lösning för ett litet byggföretag 2026, och varför [digital personalliggare för byggarbetsplatser](/personalliggare-bygg) nästan alltid slår både papper och tunga företagssystem." },
      { type: "h2", text: "Små företag – välj enkelhet framför funktioner" },
      { type: "p", text: "För ett litet byggföretag är tid det mest värdefulla. Du vill inte lägga en halv arbetsdag på att lära dig ett system, konfigurera roller eller boka utbildning. Välj en lösning som du kan starta själv på 10 minuter, som fungerar direkt i mobilen via QR-kod och som inte kräver ID06-brickor eller extra hårdvara. Byggliggaren är byggd exakt för det scenariot." },
      { type: "h2", text: "Stora entreprenader – när det motiverar ett större system" },
      { type: "p", text: "På riktigt stora byggarbetsplatser med grindar, passersystem och hundratals underentreprenörer finns skäl att titta på tyngre plattformar som Infobric. Där ingår ofta ID06-integration, hårdvaruläsare vid grindar och avancerad rapportering. Nackdelen: högre pris, längre uppstart och mer administration. För småföretag är det oftast överdimensionerat." },
      { type: "h2", text: "Vad kostar det i praktiken?" },
      { type: "p", text: "Byggliggaren kostar [299 kr per projekt och månad](/pris) utan bindningstid – app och webb ingår. Tyngre system landar ofta på tusenlappar per månad plus startavgifter och hårdvara. För ett litet byggföretag med enstaka projekt gör det stor skillnad över ett år." },
      { type: "h2", text: "Så väljer du rätt personalliggare för ditt lilla byggföretag" },
      { type: "p", text: "1. Har du 1–20 personer på plats åt gången? Välj en app-baserad lösning som Byggliggaren. 2. Behöver du grindsystem eller ID06-integration? Titta på Infobric. 3. Vill du bara ha lagens minimum? Se vår [jämförelse av personalliggare](/jamfor). Läs också om [regler kring personalliggare](/krav) innan du bestämmer dig. Se även [så fungerar Byggliggaren steg för steg](/funktion)." },
    ],
    faq: [
      { q: "Behöver ett litet byggföretag verkligen personalliggare?", a: "Ja, om byggkostnaden överstiger fyra prisbasbelopp (ca 240 000 kr 2026). Skatteverkets krav på personalliggare gäller oavsett företagets storlek." },
      { q: "Kan jag använda samma personalliggare för flera små projekt?", a: "Ja. Med Byggliggaren skapar du ett projekt per byggarbetsplats och betalar 299 kr/månad per projekt – utan bindningstid." },
      { q: "Måste små byggföretag ha ID06?", a: "Nej. ID06 är inte ett lagkrav från Skatteverket. En personalliggare med namn, personnummer, arbetsgivare och tider räcker." },
    ],
  },
  {
    slug: "personalliggare-bygg-komplett-guide-entreprenorer-2026",
    title: "Personalliggare bygg: komplett guide för entreprenörer 2026",
    date: "2026-07-18",
    updatedAt: "2026-07-18",
    excerpt:
      "Komplett guide för entreprenörer 2026: När krävs personalliggare på bygget? Vem ansvarar? Vad ska registreras? Hur går Skatteverkets kontroll till? Allt du behöver veta – förklarat enkelt.",
    keywords: [
      "personalliggare bygg",
      "personalliggare guide entreprenör",
      "personalliggare krav 2026",
      "byggherre ansvar personalliggare",
      "Skatteverkets kontroll personalliggare",
      "vad registreras personalliggare",
      "elektronisk personalliggare bygg",
      "personalliggare regler",
    ],
    content: [
      { type: "p", text: "Den här guiden är för dig som är entreprenör, byggherre eller ansvarig arbetsledare och vill förstå [personalliggare bygg](/personalliggare-bygg) från grunden. Vi går igenom när kravet gäller, vem som bär ansvaret, vad som ska registreras och hur en kontroll från Skatteverket faktiskt går till – uppdaterat för 2026." },
      { type: "h2", text: "När krävs personalliggare på bygget?" },
      { type: "p", text: "En personalliggare krävs på byggarbetsplatser där den sammanlagda kostnaden överstiger fyra prisbasbelopp – ungefär 240 000 kr under 2026. Kravet gäller från första spadtaget tills projektet är slutbesiktigat. Det spelar ingen roll om det är nybyggnation, renovering eller rivning. Fördjupa dig i [lagkraven för personalliggare](/krav)." },
      { type: "h2", text: "Vem ansvarar?" },
      { type: "p", text: "Byggherren är ytterst ansvarig för att personalliggare finns och används korrekt. Byggherren kan dock delegera det praktiska ansvaret till huvudentreprenören genom skriftligt avtal. Varje företag på arbetsplatsen ansvarar sedan för att just deras personal registrerar sig korrekt." },
      { type: "h2", text: "Vad ska registreras?" },
      { type: "p", text: "Personalliggaren ska innehålla: namn och personnummer (eller motsvarande utländskt id) på varje person, vilket företag personen tillhör, samt tidpunkt då personen påbörjade och avslutade arbetet den dagen. Uppgifterna ska sparas i minst två år efter att projektet är slutfört." },
      { type: "h2", text: "Hur fungerar Skatteverkets kontroll?" },
      { type: "p", text: "Skatteverket gör oanmälda kontrollbesök. Handläggaren begär att få se personalliggaren för aktuell dag och stämmer av att alla på plats finns registrerade. Saknas personalliggare eller är den bristfällig kan Skatteverket ta ut kontrollavgift på 25 000 kr, plus 2 500 kr per oregistrerad person – och avgiften kan upprepas vid nya kontroller." },
      { type: "h2", text: "Vår rekommendation som entreprenör" },
      { type: "p", text: "Välj en [digital personalliggare för byggarbetsplatser](/personalliggare-bygg) som är enkel att sätta upp och som personalen förstår direkt. Byggliggaren fungerar via QR-kod i mobilen, kostar [299 kr per projekt och månad](/pris) och arkiverar allt i två år automatiskt. Se även [så fungerar Byggliggaren steg för steg](/funktion)." },
    ],
    faq: [
      { q: "När krävs personalliggare på bygget?", a: "När byggkostnaden överstiger fyra prisbasbelopp (ca 240 000 kr 2026). Kravet gäller från byggstart till slutbesiktning." },
      { q: "Vem är ansvarig för personalliggaren?", a: "Byggherren är ytterst ansvarig men kan delegera det praktiska ansvaret till huvudentreprenören via skriftligt avtal." },
      { q: "Vad händer om personalliggaren saknas vid kontroll?", a: "Skatteverket kan ta ut 25 000 kr i kontrollavgift plus 2 500 kr per oregistrerad person. Avgiften kan upprepas vid ny kontroll." },
      { q: "Hur länge ska personalliggaren sparas?", a: "Minst två år efter att byggprojektet är slutfört. En digital personalliggare som Byggliggaren arkiverar detta automatiskt." },
    ],
  },
  {
    slug: "behover-man-id06-for-personalliggare-2026",
    title: "Behöver man ID06 för personalliggare? Så ligger det till 2026",
    date: "2026-07-18",
    updatedAt: "2026-07-18",
    excerpt:
      "Nej – ID06 är inget lagkrav för personalliggare. Vi förklarar skillnaden mellan Skatteverkets krav och ID06 som branschstandard, och när det räcker med en digital personalliggare utan ID06.",
    keywords: [
      "id06 personalliggare",
      "personalliggare utan id06",
      "id06 krav",
      "id06 lagkrav",
      "personalliggare bygg id06",
      "byggliggaren id06",
      "elektronisk personalliggare utan id06",
    ],
    content: [
      { type: "p", text: "En av de vanligaste frågorna vi får är: måste vi ha ID06 för att uppfylla kraven på personalliggare? Det korta svaret är nej. Här går vi igenom varför – och när ID06 ändå kan vara motiverat. Vill du bara ha en enkel [digital personalliggare för byggarbetsplatser](/personalliggare-bygg)? Byggliggaren fungerar helt utan ID06." },
      { type: "h2", text: "ID06 är inte ett lagkrav" },
      { type: "p", text: "ID06 är en branschstandard som drivs av Byggföretagen, inte ett krav från staten. [Skatteverkets krav på personalliggare](/krav) säger enbart att namn, personnummer, arbetsgivare och tider ska registreras – hur det görs är upp till dig." },
      { type: "h2", text: "När kräver beställaren ändå ID06?" },
      { type: "p", text: "Stora byggbolag och offentliga beställare skriver ofta in ID06-krav i sina avtal. Är du underentreprenör på ett sådant projekt behöver du sannolikt ID06-kort, men det är alltså ett avtalskrav – inte ett lagkrav." },
      { type: "h2", text: "När räcker personalliggare utan ID06?" },
      { type: "p", text: "På de flesta små och medelstora byggen – villor, tillbyggnader, renoveringar, mindre kommersiella projekt – räcker det utmärkt med en digital personalliggare utan ID06. Byggliggaren identifierar personalen via namn och personnummer, precis så som Skatteverket vill ha det." },
      { type: "h2", text: "Fördelar med att slippa ID06" },
      { type: "p", text: "Ingen kortkostnad, ingen administration av utgångsdatum, inga glömda brickor hemma. Underentreprenörer kan börja jobba samma dag utan att först beställa och vänta på ett fysiskt kort. Spontana besök av inhyrd personal blir smidiga. Se även [så fungerar Byggliggaren steg för steg](/funktion). Läs mer om [pris 299 kr per projekt och månad](/pris)." },
    ],
    faq: [
      { q: "Är ID06 ett lagkrav?", a: "Nej. ID06 är en branschstandard från Byggföretagen. Skatteverkets krav på personalliggare kräver inte ID06." },
      { q: "Kan jag använda Byggliggaren utan ID06?", a: "Ja. Byggliggaren fungerar helt utan ID06 – personalen identifieras via namn och personnummer vid QR-incheckning." },
      { q: "När behöver jag ändå ID06?", a: "När beställaren eller huvudentreprenören kräver det i sitt avtal, typiskt på större byggen." },
    ],
  },
  {
    slug: "personalliggare-rot-foretag-2026",
    title: "Personalliggare för ROT-företag – detta behöver du veta 2026",
    date: "2026-07-18",
    updatedAt: "2026-07-18",
    excerpt:
      "Jobbar du med ROT-uppdrag? Så här fungerar personalliggare för ROT-företag 2026 – när kravet gäller, hur du kombinerar det med ROT-avdraget och varför en digital personalliggare underlättar allt.",
    keywords: [
      "personalliggare rot",
      "personalliggare rot-företag",
      "rot-avdrag personalliggare",
      "personalliggare hantverkare",
      "personalliggare renovering",
      "digital personalliggare rot",
      "byggliggaren rot",
    ],
    content: [
      { type: "p", text: "ROT-företag jobbar ofta på små och mellanstora projekt hos privatpersoner – och där gäller [Skatteverkets krav på personalliggare](/krav) precis som på vilket bygge som helst så snart kostnaden överstiger fyra prisbasbelopp. Här går vi igenom vad du behöver veta." },
      { type: "h2", text: "När krävs personalliggare på ROT-projekt?" },
      { type: "p", text: "Personalliggare krävs så fort den totala byggkostnaden överstiger fyra prisbasbelopp – ca 240 000 kr 2026. Många renoveringar och tillbyggnader hamnar över den gränsen. Räkna med kostnaden inklusive material och arbete, före ROT-avdraget." },
      { type: "h2", text: "Vem ansvarar – hantverkaren eller kunden?" },
      { type: "p", text: "Privatpersonen som anlitar hantverkaren räknas som byggherre och är formellt ansvarig. I praktiken förväntas hantverkaren hjälpa till med den digitala lösningen – det blir en tydlig konkurrensfördel om du kan erbjuda en färdig [digital personalliggare för byggarbetsplatser](/personalliggare-bygg)." },
      { type: "h2", text: "Personalliggare + ROT-avdrag hänger ihop" },
      { type: "p", text: "Skatteverket kan använda personalliggaren för att stämma av att den arbetade tiden matchar det som ROT-avdraget söks för. En välskött personalliggare skyddar alltså både dig och kunden vid en granskning." },
      { type: "h2", text: "Så väljer ROT-företag rätt personalliggare" },
      { type: "p", text: "Välj en lösning som du kan sätta upp på en kvart, som funkar utan ID06 och som fungerar för din kund. Byggliggaren kostar [299 kr per projekt och månad](/pris), och du kan lägga in kostnaden i offerten till kunden. Se även [så fungerar Byggliggaren steg för steg](/funktion)." },
    ],
    faq: [
      { q: "Måste ROT-företag ha personalliggare?", a: "Ja, om byggkostnaden överstiger fyra prisbasbelopp (ca 240 000 kr 2026). Många renoveringar och tillbyggnader ligger över gränsen." },
      { q: "Vem är byggherre vid ROT-jobb?", a: "Privatpersonen som anlitar hantverkaren räknas som byggherre. Hantverkaren hjälper i praktiken till med lösningen." },
      { q: "Påverkar personalliggaren ROT-avdraget?", a: "Skatteverket kan använda den för att stämma av arbetad tid mot begärt ROT-avdrag. En korrekt personalliggare gör granskningen enklare." },
    ],
  },
  {
    slug: "qr-baserad-personalliggare-byggarbetsplats-2026",
    title: "Så fungerar en QR-baserad personalliggare på en byggarbetsplats",
    date: "2026-07-18",
    updatedAt: "2026-07-18",
    excerpt:
      "QR-baserad personalliggare gör incheckningen på bygget till en 5-sekundersaffär. Så här fungerar det steg för steg – och varför QR slår både papperslistor och ID06 för de flesta byggen 2026.",
    keywords: [
      "qr-kod personalliggare",
      "qr personalliggare bygg",
      "qr baserad incheckning",
      "personalliggare qr byggarbetsplats",
      "digital personalliggare qr",
      "byggliggaren qr",
      "personalliggare app qr",
    ],
    content: [
      { type: "p", text: "En QR-baserad personalliggare är den enklaste vägen till korrekt incheckning på ett bygge. Personalen tar upp mobilen, skannar QR-koden, väljer språk och checkar in. Klart på under fem sekunder – utan ID06, utan inloggning, utan hårdvara. Se hur det fungerar i [vår lösning för personalliggare på bygget](/personalliggare-bygg)." },
      { type: "h2", text: "Steg 1 – Skapa projektet" },
      { type: "p", text: "Byggherren eller huvudentreprenören skapar ett projekt i Byggliggaren, fyller i adress och startdatum och skriver ut en unik QR-kod." },
      { type: "h2", text: "Steg 2 – Sätt upp QR-koden på arbetsplatsen" },
      { type: "p", text: "QR-koden sätts upp vid entrén, i boden eller vid grinden – gärna både utomhus och inne i personalutrymmet. Använd väderskyddad ficka." },
      { type: "h2", text: "Steg 3 – Personalen skannar och checkar in" },
      { type: "p", text: "Hantverkaren öppnar mobilkameran, riktar mot QR-koden, väljer språk och fyller i namn, personnummer och arbetsgivare första gången. Nästa dag räcker det med två klick." },
      { type: "h2", text: "Steg 4 – Realtidsöversikt för byggherren" },
      { type: "p", text: "Byggherren ser i mobil eller webb vilka som är på plats just nu, historik per dag och all data redo för Skatteverkets kontroll enligt [reglerna kring personalliggare](/krav)." },
      { type: "h2", text: "Varför QR slår papper och ID06" },
      { type: "p", text: "Papper tappas bort, blir oläsligt eller glöms hemma. ID06-brickor kostar pengar och kräver administration. QR-koden är alltid uppsatt, alltid tillgänglig och kräver bara mobilen som alla ändå har med sig. Se även [så fungerar Byggliggaren steg för steg](/funktion). Läs mer om [pris 299 kr per projekt och månad](/pris)." },
    ],
    faq: [
      { q: "Uppfyller en QR-baserad personalliggare Skatteverkets krav?", a: "Ja. Skatteverket godkänner inte enskilda leverantörer eller tekniker, men ställer krav på vad en personalliggare ska innehålla. En QR-baserad liggare uppfyller kraven när namn, personnummer, arbetsgivare och tider registreras och kan visas upp vid kontroll." },
      { q: "Behöver personalen ladda ner en app?", a: "Nej. QR-koden öppnar en webbsida som fungerar direkt i mobilen. Den som vill kan lägga till Byggliggaren på hemskärmen som PWA." },
      { q: "Fungerar QR-incheckning utan mobiltäckning?", a: "Byggliggaren har offline-stöd och synkar när mobilen får täckning igen." },
    ],
  },
  {
    slug: "5-vanliga-misstag-skatteverkets-kontroll-bygg-2026",
    title: "5 vanliga misstag vid Skatteverkets kontroll av byggarbetsplatser",
    date: "2026-07-18",
    updatedAt: "2026-07-18",
    excerpt:
      "Undvik kontrollavgift på 25 000 kr. Här är de 5 vanligaste misstagen som fäller entreprenörer när Skatteverket dyker upp oanmält på byggarbetsplatsen 2026 – och hur du undviker dem.",
    keywords: [
      "skatteverkets kontroll bygg",
      "vanliga misstag personalliggare",
      "kontrollavgift personalliggare",
      "skatteverket bygg kontroll 2026",
      "personalliggare fel",
      "byggarbetsplats kontroll",
      "digital personalliggare skatteverket",
    ],
    content: [
      { type: "p", text: "Skatteverkets kontrollbesök på byggarbetsplatser är oanmälda och kan ge 25 000 kr i kontrollavgift plus 2 500 kr per oregistrerad person. Här är de fem vanligaste misstagen – och hur du undviker dem med en [digital personalliggare för byggarbetsplatser](/personalliggare-bygg)." },
      { type: "h2", text: "1. Personal på plats som inte är incheckad" },
      { type: "p", text: "Det vanligaste felet: en underentreprenör dyker upp för att leverera material, går in på bygget och glöms bort. Skatteverket räknar hen som oregistrerad. Lösning: tydliga skyltar och QR-kod redan vid grinden." },
      { type: "h2", text: "2. Personalliggaren är oåtkomlig vid kontroll" },
      { type: "p", text: "Ligger personalliggaren i en pärm hos platschefen som är på semester? Det räknas som saknad. Enligt [Skatteverkets krav på personalliggare](/krav) ska den kunna visas upp direkt vid begäran." },
      { type: "h2", text: "3. Felaktiga eller ofullständiga personnummer" },
      { type: "p", text: "Handskrivna listor har ofta oläsliga siffror eller fel. Digital personalliggare tvingar fram giltiga uppgifter." },
      { type: "h2", text: "4. Utcheckningar som saknas" },
      { type: "p", text: "Om personalen glömmer checka ut när de går hem ser det ut som att de fortfarande är på plats. Vid nästa kontroll kan Skatteverket räkna avvikelser som fel." },
      { type: "h2", text: "5. Personalliggaren är inte sparad två år" },
      { type: "p", text: "Kravet är minst två år efter slutbesiktning. Papperslistor försvinner ofta långt tidigare. Byggliggaren arkiverar automatiskt. Se även [så fungerar Byggliggaren steg för steg](/funktion). Läs mer om [pris 299 kr per projekt och månad](/pris)." },
    ],
    faq: [
      { q: "Hur mycket är kontrollavgiften?", a: "25 000 kr per tillfälle plus 2 500 kr per oregistrerad person. Avgiften kan upprepas vid nya kontroller." },
      { q: "Vad kollar Skatteverket vid ett besök?", a: "Att personalliggaren finns, att alla på plats är registrerade och att uppgifterna är korrekta." },
      { q: "Hur ofta gör Skatteverket kontroller?", a: "Skatteverket har intensifierat kontrollerna 2026. Räkna med att det kan hända när som helst." },
    ],
  },
  {
    slug: "personalliggare-underentreprenorer-ansvar-regler-2026",
    title: "Personalliggare för underentreprenörer – ansvar och regler 2026",
    date: "2026-07-18",
    updatedAt: "2026-07-18",
    excerpt:
      "Är du underentreprenör? Så här fungerar personalliggare 2026 – vem som ansvarar för att just din personal registreras, vilka regler som gäller och hur du undviker att bli fällskyldig vid kontroll.",
    keywords: [
      "underentreprenör personalliggare",
      "personalliggare ue",
      "personalliggare underentreprenör ansvar",
      "personalliggare regler underentreprenör",
      "personalliggare bygg ue",
      "byggliggaren underentreprenör",
    ],
    content: [
      { type: "p", text: "Som underentreprenör är du en del av någon annans byggprojekt – men du har fortfarande ett eget ansvar för att din personal registreras korrekt i [personalliggaren på bygget](/personalliggare-bygg). Här går vi igenom vad som gäller 2026." },
      { type: "h2", text: "Byggherre, huvudentreprenör och underentreprenör – vem gör vad?" },
      { type: "p", text: "Byggherren är ytterst ansvarig för att en personalliggare finns. Huvudentreprenören sköter oftast själva systemet. Underentreprenören ansvarar för att just deras personal registrerar sig – både vid ankomst och när de går hem." },
      { type: "h2", text: "Vad ska registreras för underentreprenörer?" },
      { type: "p", text: "Samma som för alla andra: namn, personnummer (eller motsvarande), arbetsgivare (ditt UE-företag) och tider. Se hela listan i våra genomgångar av [lagkrav för personalliggare](/krav)." },
      { type: "h2", text: "Vanliga fallgropar" },
      { type: "p", text: "Underentreprenörer som gör snabba leveranser eller enstaka besök glöms ofta bort. Se till att alla dina anställda vet hur QR-incheckningen fungerar innan de kliver in på arbetsplatsen." },
      { type: "h2", text: "Så skyddar du ditt UE-företag" },
      { type: "p", text: "Kräv att huvudentreprenören har en digital lösning som funkar direkt i mobilen. Byggliggaren stödjer obegränsat antal företag och personer per projekt utan extra kostnad. Se även [så fungerar Byggliggaren steg för steg](/funktion). Läs mer om [pris 299 kr per projekt och månad](/pris)." },
    ],
    faq: [
      { q: "Vem ansvarar för underentreprenörens personal?", a: "Underentreprenören ansvarar för att den egna personalen registrerar sig, men byggherren är ytterst ansvarig för att systemet finns." },
      { q: "Kan underentreprenören få kontrollavgift?", a: "Ja, om personalen är oregistrerad kan Skatteverket rikta avgiften mot arbetsgivaren – dvs. UE-företaget." },
      { q: "Krävs ID06 för underentreprenörer?", a: "Inte enligt lag, men huvudentreprenören kan kräva det i avtalet." },
    ],
  },
  {
    slug: "elektronisk-personalliggare-eller-pappersliggare-2026",
    title: "Elektronisk personalliggare eller pappersliggare – vad gäller 2026?",
    date: "2026-07-18",
    updatedAt: "2026-07-18",
    excerpt:
      "Får man fortfarande använda pappersliggare på bygget 2026? Så här är det – och varför [elektronisk personalliggare](/elektronisk-personalliggare) är det självklara valet för entreprenörer som vill undvika kontrollavgifter.",
    keywords: [
      "elektronisk personalliggare",
      "pappersliggare bygg",
      "digital personalliggare vs papper",
      "personalliggare papper eller digital",
      "personalliggare bygg 2026",
      "byggliggaren elektronisk",
    ],
    content: [
      { type: "p", text: "En vanlig fråga: får jag använda pappersliggare på bygget 2026? Kort svar: ja, det är fortfarande tillåtet – men i praktiken är [digital personalliggare för byggarbetsplatser](/personalliggare-bygg) nästan alltid det bättre valet. Här är varför." },
      { type: "h2", text: "Vad säger lagen?" },
      { type: "p", text: "[Skatteverkets krav på personalliggare](/krav) är teknikneutrala. Papper är tillåtet så länge namn, personnummer, arbetsgivare och tider registreras korrekt och kan visas upp vid kontroll." },
      { type: "h2", text: "Problemen med papper" },
      { type: "p", text: "Papper blir blött, försvinner, glöms hemma eller har oläslig handstil. Det är svårt att arkivera i två år. Vid en oanmäld kontroll kan även ett litet fel kosta 25 000 kr i kontrollavgift." },
      { type: "h2", text: "Fördelar med elektronisk personalliggare" },
      { type: "p", text: "Alltid tillgänglig, alltid läsbar, automatisk arkivering, realtidsöversikt och möjlighet till QR-incheckning på 25+ språk. Byggliggaren kostar [299 kr per projekt och månad](/pris)." },
      { type: "h2", text: "När kan papper räcka?" },
      { type: "p", text: "På väldigt små projekt med bara en eller två personer och kort byggtid kan papper fungera. Men så fort du har flera underentreprenörer eller byggtiden sträcker sig över veckor blir elektronisk lösning smidigare. Se även [så fungerar Byggliggaren steg för steg](/funktion)." },
    ],
    faq: [
      { q: "Är pappersliggare lagligt?", a: "Ja. Skatteverket kräver inte en specifik teknik, bara att uppgifterna finns och kan visas upp." },
      { q: "Varför välja elektronisk personalliggare?", a: "Färre fel, automatisk arkivering, realtidsöversikt och enklare för personalen via QR-kod." },
      { q: "Vad kostar det att gå från papper till digitalt?", a: "Byggliggaren kostar 299 kr/månad per projekt – app och webb ingår, ingen bindningstid." },
    ],
  },
  {
    slug: "basta-personalliggaren-sma-byggfirmor-2026",
    title: "Bästa personalliggaren för små byggfirmor 2026",
    date: "2026-07-18",
    updatedAt: "2026-07-18",
    excerpt:
      "Guide till bästa personalliggaren för små byggfirmor 2026. Vi jämför pris, användarvänlighet och funktioner – och visar varför Byggliggaren är ett naturligt val för snickare, elektriker och små entreprenörer.",
    keywords: [
      "bästa personalliggaren små byggfirmor",
      "personalliggare små företag",
      "personalliggare bygg små",
      "billig personalliggare bygg",
      "byggliggaren små byggfirmor",
      "personalliggare app små bygg",
    ],
    content: [
      { type: "p", text: "Små byggfirmor har andra behov än stora byggbolag: enklare hantering, lägre pris och en lösning som fungerar direkt utan konsultstöd. Här är vår guide till [bästa personalliggaren för byggprojekt](/personalliggare-bygg) 2026 – med fokus på små byggfirmor." },
      { type: "h2", text: "Vad ska man kolla efter?" },
      { type: "p", text: "Pris per projekt, om app ingår, ID06-krav, språkstöd, arkivering och hur snabbt du kan komma igång. Läs också om [regler kring personalliggare](/krav) så att du vet vilka krav lösningen måste klara." },
      { type: "h2", text: "Byggliggaren – gjort för små byggfirmor" },
      { type: "p", text: "Byggliggaren är byggd med den lilla byggfirman i åtanke. [299 kr per projekt och månad](/pris), ingen bindningstid, ingen uppstartsavgift. Du skapar projektet på 10 minuter, skriver ut QR-koden och är igång. Inget ID06 krävs, och stöd finns för 25+ språk vilket är guld för underentreprenörer." },
      { type: "h2", text: "Alternativ på marknaden" },
      { type: "p", text: "Infobric är kraftfullt men överdimensionerat för små bygg. e-liggare är billigt men appen är enklare. Chronox riktar sig till bolag som vill kombinera med lönesystem. Se hela [jämförelsen](/jamfor)." },
      { type: "h2", text: "Vår rekommendation" },
      { type: "p", text: "För snickare, elektriker, VVS-installatörer, målare och andra små byggfirmor är Byggliggaren det tydliga förstahandsvalet 2026. Se även [så fungerar Byggliggaren steg för steg](/funktion)." },
    ],
    faq: [
      { q: "Vilken personalliggare är billigast för små byggfirmor?", a: "Byggliggaren – 299 kr/månad per projekt utan bindningstid. App och webb ingår." },
      { q: "Behöver små byggfirmor ID06?", a: "Nej. ID06 är inget lagkrav. Byggliggaren fungerar helt utan." },
      { q: "Hur snabbt kan en liten byggfirma komma igång?", a: "På under 10 minuter. Skapa projekt, skriv ut QR-kod, sätt upp på bygget – klart." },
    ],
  },
  {
    slug: "personalliggare-app-eller-webblosning-vad-ar-bast-2026",
    title: "Personalliggare app eller webblösning – vad är bäst 2026?",
    date: "2026-07-18",
    updatedAt: "2026-07-18",
    excerpt:
      "App eller webblösning för personalliggare? Vi går igenom skillnaderna, för- och nackdelarna – och varför du inte behöver välja när du kör Byggliggaren, där båda ingår.",
    keywords: [
      "personalliggare app eller webb",
      "personalliggare app",
      "personalliggare webblösning",
      "digital personalliggare app webb",
      "byggliggaren app webb",
      "personalliggare bygg app",
    ],
    content: [
      { type: "p", text: "Ska du välja app eller webblösning för personalliggaren? Frågan dyker upp ofta – och sanningen är att båda har sina styrkor. Med rätt [digital personalliggare för byggarbetsplatser](/personalliggare-bygg) får du båda i samma paket." },
      { type: "h2", text: "Fördelar med app" },
      { type: "p", text: "Snabb åtkomst från hemskärmen, offline-stöd, push-notiser och en upplevelse anpassad för mobilen. Byggliggaren är en PWA – installeras utan appbutik och funkar direkt på iPhone och Android." },
      { type: "h2", text: "Fördelar med webblösning" },
      { type: "p", text: "Ingen installation krävs för personalen som checkar in – bara skanna QR-koden och kör igång. För administration i mobil, dator eller läsplatta funkar samma webblösning." },
      { type: "h2", text: "Så gör Byggliggaren – båda ingår" },
      { type: "p", text: "Med Byggliggaren får du både app (PWA) och webblösning för [299 kr per projekt och månad](/pris). Byggherren administrerar i webben eller appen, hantverkarna checkar in via QR-kod på webben eller lägger till som app. Läs mer om [lagkraven för personalliggare](/krav) som båda uppfyller." },
      { type: "h2", text: "När är app viktigast?" },
      { type: "p", text: "När du vill ha snabb inloggning på flera projekt eller sköta administration direkt från bygget. När personalen ska checka in räcker webben via QR. Se även [så fungerar Byggliggaren steg för steg](/funktion)." },
    ],
    faq: [
      { q: "Ska personalen ha en app?", a: "Nej, det räcker att skanna QR-koden. De som vill kan lägga till Byggliggaren på hemskärmen." },
      { q: "Behöver byggherren installera en app?", a: "Nej, allt fungerar i webben. Men med PWA-appen får du snabbare åtkomst." },
      { q: "Kostar app och webb extra?", a: "Nej. Byggliggarens 299 kr/månad per projekt inkluderar både app och webb." },
    ],
  },
  {
    slug: "smidig-app-personalliggare-varde-2026",
    title: "Värdet av en smidig app för personalliggare – slipp stressen på bygget 2026",
    date: "2026-07-18",
    updatedAt: "2026-07-18",
    excerpt:
      "En smidig app för personalliggare sparar tid, minskar fel och håller byggherren på rätt sida om Skatteverkets krav. Upptäck fördelarna med Byggliggaren – från QR-incheckning till full kontroll i mobilen.",
    keywords: [
      "smidig app personalliggare",
      "personalliggare app",
      "personalliggare enkel",
      "fördelar personalliggare app",
      "digital personalliggare app",
      "personalliggare bygg app",
      "Byggliggaren app",
      "personalliggare qr-kod app",
      "personalliggare snabb incheckning",
      "personalliggare värde",
    ],
    ogImage: ogSmidigApp,
    content: [
      {
        type: "p",
        text: "Många byggherrar och entreprenörer ser personalliggaren som ett nödvändigt ont – något Skatteverket kräver och som gärna ska vara över så snabbt som möjligt. Men sanningen är att rätt personalliggare kan vara en riktig konkurrensfördel. Med en [smidig app för personalliggare](/personalliggare-bygg) slipper du papperslistor, krångliga ID06-flöden och manuella rättningar sent på kvällen. Istället får du enkel incheckning, full kontroll och mer tid över till det som faktiskt bygger värde.",
      },
      { type: "h2", text: "Varför en smidig app sparar mer än du tror" },
      {
        type: "p",
        text: "Tiden är den dyraste resursen på ett bygge. Varje minut som personalen står och väntar vid en grind, letar efter ett ID06-kort eller fyller i ett papper är en minut som inte skapar värde. En modern app för personalliggare tar bort friktionen. Med Byggliggaren checkar hantverkare in på under fem sekunder med mobilens kamera och en QR-kod. Ingen app-installation krävs, men den som vill kan självklart lägga till Byggliggaren på hemskärmen och använda den som en PWA-app. Oavsett väg är upplevelsen densamma: snabb, tydlig och på över 25 språk.",
      },
      { type: "h2", text: "Från pappersblock till QR-kod på under fem sekunder" },
      {
        type: "p",
        text: "Traditionella personalliggare kräver ofta att någon skriver ner namn, personnummer och tider för hand – eller att personalen bär runt på brickor och kort. Det skapar både flaskhalsar och felkällor. Med en digital personalliggare app sker incheckningen direkt på plats. Byggliggaren skapar en unik QR-kod per projekt, som du skriver ut och sätter upp vid arbetsplatsen. Personalen skannar, väljer språk och fyller i sina uppgifter. Klart. Du som byggherre ser allt i realtid från mobilen eller datorn.",
      },
      { type: "h2", text: "Färre misstag och bättre kontroll för byggherren" },
      {
        type: "p",
        text: "När incheckningen sker digitalt minskar risken för felaktiga personnummer, dubbla registreringar och borttappade listor. Du får en tydlig historik över vilka som har varit på plats, när de checkade in och ut, och vilka arbetsgivare de tillhör. Det är inte bara bra inför Skatteverkets krav – det ger dig också bättre överblick över projektets bemanning och gör det enklare att fakturera och följa upp underentreprenörer.",
      },
      { type: "h2", text: "Skatteverkets krav utan krångel" },
      {
        type: "p",
        text: "Byggliggaren är byggd för att uppfylla [Skatteverkets krav på personalliggare](/krav) på ett så enkelt sätt som möjligt. Personalliggaren ska innehålla namn, personnummer, arbetsgivare och tider för närvaro – och sparas i minst två år. Allt detta hanteras automatiskt i appen och i webbversionen. Du behöver inte bygga egna rutiner eller oroa dig för om listorna är sparade på rätt sätt. Och ja, du kan uppfylla kraven helt utan ID06-bricka.",
      },
      { type: "h2", text: "Se hur smidigt det fungerar i praktiken" },
      {
        type: "p",
        text: "I den här korta filmsnutten ser du hur Byggliggaren fungerar som app för personalliggare på en riktig byggarbetsplats: [Se Byggliggaren.com på YouTube Shorts](https://m.youtube.com/shorts/Xzxy1X4DxvE?ra=m). Filmen visar hur snabbt en hantverkare kan checka in och hur byggherren får koll på närvaron – utan krångel, utan bindningstid och utan extra hårdvara.",
      },
      { type: "h2", text: "Vad kostar en smidig personalliggare app?" },
      {
        type: "p",
        text: "Byggliggaren kostar 299 kr per månad och projekt. I det priset ingår både webb och app, obegränsat antal personer och företag, automatisk arkivering i två år, samt fullt stöd för [Skatteverkets krav på personalliggare](/krav). Det är betydligt billigare än kontrollavgifterna Skatteverket kan ta ut – 25 000 kr för en utebliven eller felaktig personalliggare, plus 2 500 kr per oregistrerad person.",
      },
      { type: "h2", text: "Kom igång med Byggliggaren på 10 minuter" },
      {
        type: "p",
        text: "Det tar längre tid att göra kaffe än att komma igång med Byggliggaren. Skapa projektet, skriv ut QR-koden och sätt upp den på arbetsplatsen. Därefter kan hantverkarna börja checka in direkt. Vill du se mer om funktionerna? Läs om [vår digitala personalliggare för byggarbetsplatser](/personalliggare-bygg) eller gå till [funktionssidan](/funktion) för en full översikt. Läs mer om [pris 299 kr per projekt och månad](/pris).",
      },
    ],
    faq: [
      {
        q: "Vad är värdet med en smidig app för personalliggare?",
        a: "En smidig app sparar tid, minskar fel och gör incheckningen enkel för både personal och byggherre. Den hjälper dig också att uppfylla Skatteverkets krav utan krångel och undvika dyra kontrollavgifter.",
      },
      {
        q: "Behöver personalen ladda ner en app för att checka in?",
        a: "Nej. Byggliggaren fungerar direkt i webbläsaren via QR-kod. Personalen kan också välja att lägga till Byggliggaren på hemskärmen som en PWA-app för ännu snabbare åtkomst.",
      },
      {
        q: "Fungerar personalliggaren utan ID06?",
        a: "Ja. Skatteverket kräver inte ID06-bricka. Byggliggaren identifierar personalen med namn och personnummer via mobilen, vilket räcker enligt lag.",
      },
      {
        q: "Vad kostar Byggliggaren?",
        a: "Byggliggaren kostar 299 kr per månad och projekt. I priset ingår webb, app, obegränsat antal personer och företag, samt automatisk arkivering i två år.",
      },
      {
        q: "Hur snabbt kan vi komma igång?",
        a: "Du kan vara igång på under 10 minuter. Skapa projekt, skriv ut QR-koden och sätt upp den på byggarbetsplatsen. Personalen checkar in direkt med mobilen.",
      },
    ],
  },
  {
    slug: "basta-personalliggare-bygg-2026-jamforelse",
    title: "Bästa personalliggare för bygg 2026 – jämförelse av Byggliggaren, Infobric, e-liggare och Chronox",
    date: "2026-07-16",
    updatedAt: "2026-07-16",
    excerpt:
      "Vilken personalliggare är bäst för bygg 2026? Vi jämför Byggliggaren, Infobric, e-liggare och Chronox på pris, användarvänlighet, ID06-krav, app, språkstöd och Skatteverkets krav. Byggliggaren står ut som det smidigaste och mest prisvärda valet – utan bindningstid och utan ID06.",
    keywords: [
      "bästa personalliggare bygg 2026",
      "jämförelse personalliggare",
      "Byggliggaren vs Infobric",
      "Byggliggaren vs e-liggare",
      "Byggliggaren vs Chronox",
      "personalliggare app bygg",
      "elektronisk personalliggare pris",
      "personalliggare utan ID06",
      "personalliggare bygg jämförelse",
      "digital personalliggare 2026",
    ],
    content: [
      {
        type: "p",
        text: "Att välja rätt personalliggare kan spara både tid och tusenlappar under ett byggprojekt. I den här jämförelsen tittar vi på fyra av de mest kända lösningarna på den svenska marknaden 2026 – Byggliggaren, Infobric, e-liggare och Chronox – och går igenom pris, användarvänlighet, ID06-krav, appstöd, språkstöd och hur väl de matchar Skatteverkets krav. Vill du gå direkt till en snabböverblick? Se vår [jämförelsesida](/jamfor).",
      },
      { type: "h2", text: "Kort sammanfattning: vilken är bäst?" },
      {
        type: "p",
        text: "Byggliggaren är för de flesta små och medelstora byggprojekt det snabbaste, billigaste och mest flexibla valet. Du betalar 299 kr/månad per projekt, får både webb och app kostnadsfritt, och du binder dig inte. Personalen checkar in via QR-kod på under fem sekunder utan ID06-bricka och på 25+ språk. Infobric passar större byggbolag med redan etablerade ID06-flöden, e-liggare fyller lagens minimikrav till lågt pris men saknar smidig app, och Chronox riktar sig mot företag som vill kombinera personalliggare med tidrapportering och lön. Vill du testa själv? [Starta ett projekt gratis](/skapa-projekt).",
      },
      { type: "h2", text: "Byggliggaren – enkel, prisvärd och byggd för Skatteverket" },
      {
        type: "p",
        text: "Byggliggaren är utvecklad specifikt för att uppfylla Skatteverkets krav på ett så friktionsfritt sätt som möjligt. Du skapar projekt på några minuter, skriver ut en QR-kod och sätter upp på arbetsplatsen. Hantverkare skannar med mobilen och väljer språk – inloggning eller ID06-bricka behövs inte. All data sparas strukturerat och exportklart precis som Skatteverket vill ha det, och arkiveras automatiskt i två år. Priset ligger på 299 kr/månad per projekt, med obegränsat antal personer och företag. Ingen bindningstid, inga uppstartsavgifter. Läs mer om [funktionerna](/funktion) eller kolla in vår [prissida](/pris).",
      },
      { type: "h2", text: "Infobric – för de stora byggbolagen" },
      {
        type: "p",
        text: "Infobric är ett välkänt namn bland större byggbolag och används ofta i kombination med ID06 och grindsystem. Lösningen är kraftfull men också betydligt dyrare – ofta med startavgifter, hårdvarukostnader och månadskostnader som växer snabbt med projektets storlek. För en villabyggare eller mindre entreprenör är Infobric ofta överdimensionerad, både funktionsmässigt och prismässigt. Kravet på ID06-bricka gör också att spontana besök av underentreprenörer kan bli krångliga.",
      },
      { type: "h2", text: "e-liggare – budgetalternativet" },
      {
        type: "p",
        text: "e-liggare är prisvärt och täcker lagens absoluta minimikrav. Men användarupplevelsen är enklare: mobilappen är mindre polerad, språkstödet är begränsat och det finns färre stödfunktioner för byggherrar som vill följa upp närvaro i realtid. För enstaka småprojekt kan det räcka, men saknar du en modern app och QR-flöde blir det snabbt en flaskhals när flera underentreprenörer rör sig på arbetsplatsen.",
      },
      { type: "h2", text: "Chronox – tidrapportering med personalliggare på köpet" },
      {
        type: "p",
        text: "Chronox är i första hand ett tidrapporterings- och lönesystem, där personalliggaren är en delfunktion. Det passar bolag som redan vill investera i ett större system för lön, tid och projekt. Om du bara behöver en personalliggare för ett eller några projekt blir Chronox både dyrare och mer komplicerat än nödvändigt. Uppstart tar också längre tid eftersom systemet ska konfigureras för anställda, avtal och löneperioder.",
      },
      { type: "h2", text: "Jämförelse: pris, app och krav" },
      {
        type: "p",
        text: "På pris ligger Byggliggaren tydligt lägst för små och medelstora projekt: 299 kr/månad per projekt, utan bindningstid. Infobric och Chronox har paketpriser som ofta landar i tusenlappar per månad. e-liggare är prisvärt men saknar samma användarupplevelse. App ingår kostnadsfritt hos Byggliggaren – både för byggherren som administrerar och för hantverkarna som checkar in via QR. ID06 krävs inte hos Byggliggaren eller e-liggare, medan Infobric ofta kräver det i praktiken. Alla fyra uppfyller Skatteverkets grundkrav – men bara Byggliggaren gör det på under fem minuter från registrering till första incheckning. Se hela tabellen på [jämförelsesidan](/jamfor).",
      },
      { type: "h2", text: "Vilken bör du välja?" },
      {
        type: "p",
        text: "Om du är byggherre, snickare, elektriker, VVS-installatör eller mindre entreprenör som vill uppfylla Skatteverkets krav utan krångel – välj Byggliggaren. Om du redan är en del av ett stort ID06-flöde och har ett byggbolag med hundratals anställda – Infobric kan vara motiverat. Om du bara vill ha lagens minimum och accepterar en enklare app – e-liggare fungerar. Om du behöver kombinera personalliggare med lön och tidrapportering – titta på Chronox. För majoriteten av svenska byggprojekt 2026 är Byggliggaren dock det tydliga förstavalet.",
      },
      {
        type: "p",
        text: "Vill du komma igång direkt? [Skapa ditt projekt här](/skapa-projekt) – du är redo att ta emot första incheckningen inom 10 minuter. Läs också vår guide om [elektronisk personalliggare efter semestern](/blogg/elektronisk-personalliggare-efter-semestern-2026) eller om [Skatteverkets krav](/krav).",
      },
    ],
    faq: [
      {
        q: "Vilken är den bästa personalliggaren för bygg 2026?",
        a: "För de flesta små och medelstora byggprojekt är Byggliggaren det bästa valet. Den är billigast (299 kr/månad per projekt), enklast att komma igång med, kräver ingen ID06-bricka och innehåller både webb och app utan extra kostnad.",
      },
      {
        q: "Vad är skillnaden mellan Byggliggaren och Infobric?",
        a: "Byggliggaren är byggd för snabb uppstart utan hårdvara och ID06, med 299 kr/månad per projekt. Infobric riktar sig mot större byggbolag och kombinerar personalliggare med grindsystem och ID06 – det innebär högre kostnader och längre uppstartstid.",
      },
      {
        q: "Krävs ID06 för att uppfylla Skatteverkets krav?",
        a: "Nej. Skatteverket kräver inte ID06. Det räcker att personerna kan identifieras med namn, personnummer och arbetsgivare. Byggliggaren löser det via QR-kod och mobil, helt utan ID06-bricka.",
      },
      {
        q: "Vad kostar en personalliggare 2026?",
        a: "Priset varierar kraftigt. Byggliggaren kostar 299 kr/månad per projekt utan bindningstid. Infobric och Chronox har paketpriser som ofta landar på flera tusen kronor per månad. e-liggare är prisvärt men har enklare app och mindre språkstöd.",
      },
      {
        q: "Kan jag byta personalliggare mitt i ett projekt?",
        a: "Ja. Så länge du sparar tidigare data i minst två år (Skatteverkets arkivkrav) kan du byta system. Byggliggaren exporterar alla närvaroposter i strukturerat format så att övergången blir smidig.",
      },
    ],
  },
  {
    slug: "byggherren-ansvar-personalliggare-lagkrav-2026",
    title: "Byggherrens ansvar för personalliggare – vad lagen kräver 2026",
    date: "2026-07-05",
    updatedAt: "2026-07-05",
    excerpt:
      "Som byggherre är du skyldig att säkerställa personalliggare på byggprojekt som överstiger fyra prisbasbelopp. Läs vad ansvaret innebär, när det gäller, hur du delegerar det – och vad som händer om du missar det.",
    keywords: [
      "byggherre ansvar personalliggare",
      "byggherre personalliggare",
      "personalliggare ansvar",
      "säkerställa personalliggare",
      "personalliggare lagkrav",
      "personalliggare byggherre",
      "byggherre delegera personalliggare",
      "personalliggare sanktionsavgift",
      "Skatteverket personalliggare byggherre",
      "byggherre krav 2026",
    ],
    content: [
      {
        type: "p",
        text: "Som byggherre är du inte bara den som beställer och betalar bygget – du är också den som bär huvudansvaret för att Skatteverkets krav på personalliggare följs. När ett projekt passerar fyra prisbasbelopp (240 400 kr år 2026, exklusive moms) måste det finnas en personalliggare på byggarbetsplatsen från första arbetsdagen. I den här guiden går vi igenom vad lagen säger, när ansvaret aktiveras, hur du kan delegera det och vilka fallgropar du bör undvika. Vill du ha en praktisk checklista? Läs vårt inlägg [Starta byggprojekt 2026 – checklistan för byggherren](/blogg/starta-byggprojekt-checklista-byggherre-personalliggare-2026).",
      },
      { type: "h2", text: "Vad säger lagen om byggherrens ansvar?" },
      {
        type: "p",
        text: "Byggherren är den som i slutändan ansvarar för att en personalliggare finns på plats och att den är tillgänglig för Skatteverket. Det innebär att alla som arbetar på byggarbetsplatsen – anställda, underentreprenörer, egenföretagare och till och med praktikanter – ska registreras. Personalliggaren ska visa vem som arbetar, när de arbetar och vilken arbetsgivare de tillhör. Läs mer om de exakta reglerna på vår sida om [Skatteverkets krav på personalliggare](/krav).",
      },
      { type: "h2", text: "När gäller ansvaret?" },
      {
        type: "p",
        text: "Kravet aktiveras när den sammanlagda kostnaden för bygget överstiger fyra prisbasbelopp exklusive moms. Det gäller nybyggnation, ombyggnation, tillbyggnad och rivning inom bygg- och anläggningsbranschen. Är du osäker på om ditt projekt når upp till tröskeln? Testa med vårt verktyg [Behöver jag personalliggare?](/behover-jag-personalliggare).",
      },
      { type: "h2", text: "Kan ansvaret delegeras till en entreprenör?" },
      {
        type: "p",
        text: "Ja, men bara om överlåtelsen är skriftlig. Många byggherrar överlåter det praktiska ansvaret till en generalentreprenör eller huvudentreprenör. Även då ligger det yttersta ansvaret kvar hos byggherren, och det är du som måste se till att den som faktiskt håller personalliggaren sköter den på rätt sätt. Ha alltid ett skriftligt avtal som beskriver vem som ansvarar för personalliggaren, hur den ska uppdateras och vem som tar kontakten med Skatteverket vid en kontroll.",
      },
      { type: "h2", text: "Vad krävs av personalliggaren?" },
      {
        type: "p",
        text: "En personalliggare som uppfyller kraven ska innehålla personernas namn och personnummer, arbetsgivarens namn och organisationsnummer, samt tider för närvaro. Den ska vara lättillgänglig för Skatteverket vid kontroll och sparas i minst två år efter projektets slut. En [digital personalliggare](/digital-personalliggare) uppfyller alla krav och gör dessutom incheckningen enkel för personalen – de checkar in med mobilen via QR-kod, utan ID06-bricka.",
      },
      { type: "h2", text: "Vad händer om ansvaret inte fullgörs?" },
      {
        type: "p",
        text: "Skatteverket kan utfärda sanktionsavgifter om personalliggaren saknas eller är bristfällig. Basavgiften är 25 000 kr för utebliven eller felaktig personalliggare, och 2 500 kr per person som inte är registrerad. Vid upprepade eller allvarliga brister kan avgifterna bli högre. Det är därför viktigt att personalliggaren är igång från första dagen, inte först när Skatteverket dyker upp.",
      },
      { type: "h2", text: "Så säkerställer du personalliggaren i praktiken" },
      {
        type: "p",
        text: "Börja med att anmäla byggarbetsplatsen till Skatteverket i god tid innan arbetet startar. Välj sedan en personalliggare som är enkel att använda, både för dig och för personalen. Med Byggliggaren skapar du projektet på några minuter, skriver ut QR-koden och kan följa närvaron i realtid. Läs mer om hur det fungerar på [funktionssidan](/funktion). Behöver du hjälp med anmälan? Vi har också en guide om att [anmäla byggarbetsplatsen till Skatteverket steg för steg](/blogg/anmala-byggarbetsplats-skatteverket-steg-for-steg-2026). Läs mer om [pris 299 kr per projekt och månad](/pris).",
      },
    ],
    faq: [
      {
        q: "Vad är en byggherre?",
        a: "En byggherre är den som beställer och bekostar ett byggprojekt. Det kan vara en privatperson, ett företag, en bostadsrättsförening eller en kommun. Byggherren är också den som har huvudansvaret för att Skatteverkets krav på personalliggare följs.",
      },
      {
        q: "Är det alltid byggherren som ansvarar för personalliggaren?",
        a: "Ja, i första hand. Byggherren kan dock skriftligen överlåta ansvaret till en entreprenör, men det yttersta ansvaret ligger kvar hos byggherren. Det är därför viktigt att kontrollera att entreprenören verkligen sköter personalliggaren.",
      },
      {
        q: "När måste personalliggaren finnas på projektet?",
        a: "När projektets totala kostnad överstiger fyra prisbasbelopp (240 400 kr år 2026) exklusive moms. Personalliggaren ska vara igång från första arbetsdagen på byggarbetsplatsen.",
      },
      {
        q: "Måste byggherren ha ID06 för att personalliggaren ska gälla?",
        a: "Nej. Skatteverket kräver inte ID06-bricka. Det räcker med att personerna kan identifieras med namn och personnummer. En digital personalliggare som Byggliggaren använder QR-kod och mobil, vilket räcker enligt lag.",
      },
      {
        q: "Hur länge ska byggherren spara personalliggaren?",
        a: "Minst två år efter det kalenderår då arbetet avslutades. För bokföringsändamål rekommenderas att du sparar underlaget i sju år.",
      },
      {
        q: "Vad kostar det att inte ha personalliggare?",
        a: "Skatteverket kan ta ut 25 000 kr i kontrollavgift om personalliggaren saknas eller är felaktig, plus 2 500 kr per person som inte är registrerad. Det är därför betydligt billigare – och tryggare – att säkerställa en fungerande personalliggare från start.",
      },
    ],
  },

  {
    slug: "starta-byggprojekt-checklista-byggherre-personalliggare-2026",
    title: "Starta byggprojekt 2026 – checklistan för byggherren (inkl. personalliggare)",
    date: "2026-07-04",
    updatedAt: "2026-07-04",
    excerpt:
      "Ska du dra igång ett byggprojekt? Som byggherre har du huvudansvaret för personalliggaren när projektet passerar fyra prisbasbelopp. Här är checklistan med allt du behöver tänka på – från anmälan till Skatteverket till val av digital personalliggare.",
    keywords: [
      "starta byggprojekt",
      "byggherre ansvar",
      "byggherre personalliggare",
      "checklista byggprojekt",
      "personalliggare byggherre",
      "anmäla byggarbetsplats",
      "personalliggare krav",
      "digital personalliggare",
      "personalliggare bygg",
      "fyra prisbasbelopp bygg",
    ],
    content: [
      {
        type: "p",
        text: "Att starta ett byggprojekt handlar om mycket mer än ritningar och offerter. Som byggherre bär du det juridiska huvudansvaret – och när projektet passerar fyra prisbasbelopp (240 400 kr år 2026, exkl. moms) tillkommer krav från Skatteverket. Missar du dem kan det kosta 25 000 kr i sanktionsavgift plus 2 500 kr per oregistrerad person. Här är checklistan som tar dig från idé till första arbetsdag utan fallgropar. För en fördjupning kan du också läsa vår guide om [Skatteverkets krav på personalliggare](/krav).",
      },
      { type: "h2", text: "1. Definiera projektets omfattning och budget" },
      {
        type: "p",
        text: "Räkna igenom totalkostnaden inklusive material, arbete, maskiner och underentreprenader. Passerar du fyra prisbasbelopp aktiveras både anmälningsplikt och krav på personalliggare. Är du osäker – räkna hellre för högt. Använd vårt verktyg [Behöver jag personalliggare?](/behover-jag-personalliggare) för att snabbt få svar utifrån ditt projekt.",
      },
      { type: "h2", text: "2. Utse ansvarig och skriv avtal" },
      {
        type: "p",
        text: "Byggherren är alltid huvudansvarig, men ansvaret för att hålla personalliggaren tillgänglig kan skriftligt överlåtas till en entreprenör – exempelvis generalentreprenören. Skriv in det i entreprenadavtalet innan arbetet startar. Utan skriftligt avtal ligger ansvaret kvar hos dig som byggherre.",
      },
      { type: "h2", text: "3. Kontrollera bygglov, startbesked och försäkring" },
      {
        type: "p",
        text: "Innan spadtaget: säkerställ att bygglov är beviljat, att kommunen gett startbesked, att byggherreförsäkring och entreprenadförsäkring är på plats, och att kontrollplan enligt PBL är upprättad. Utan startbesked räknas arbetet som olovligt och Skatteverkets kontroller blir det minsta bekymret.",
      },
      { type: "h2", text: "4. Anmäl byggarbetsplatsen till Skatteverket" },
      {
        type: "p",
        text: "Anmälan görs via Skatteverkets e-tjänst innan arbetet börjar. Du behöver adress, fastighetsbeteckning, byggherrens uppgifter, beräknat start- och slutdatum samt vem som ansvarar för personalliggaren. Se vår detaljerade guide: [Så anmäler du byggarbetsplatsen till Skatteverket](/blogg/anmala-byggarbetsplats-skatteverket-steg-for-steg-2026).",
      },
      { type: "h2", text: "5. Välj personalliggare – digital eller pappersbunden" },
      {
        type: "p",
        text: "Papperspärmen fungerar juridiskt men är omständlig, försvinner lätt och kräver manuell hantering vid kontroll. En [digital personalliggare](/digital-personalliggare) kostar från 299 kr per projekt och månad, aktiveras på minuter och ger dig loggen exportklar när Skatteverket knackar på. Ingen ID06-bricka behövs – personalen checkar in med QR-kod och mobil.",
      },
      { type: "h2", text: "6. Informera entreprenörer och personal" },
      {
        type: "p",
        text: "Alla som arbetar på platsen – anställda, underentreprenörer, egenföretagare, praktikanter – ska registreras i personalliggaren. Skicka ut information om hur incheckning fungerar i god tid, så slipper du diskussioner första arbetsdagen. Med Byggliggaren skickas en QR-kod eller länk direkt till respektive företag.",
      },
      { type: "h2", text: "7. Planera arbetsmiljö och samordningsansvar" },
      {
        type: "p",
        text: "Byggherren utser BAS-P (planering) och BAS-U (utförande) enligt Arbetsmiljöverkets föreskrifter. Samordningsansvaret kan delegeras till entreprenören men måste vara skriftligt. Arbetsmiljöplan krävs vid arbete över 30 dagar med minst 20 personer samtidigt, eller om projektet överstiger 500 persondagar.",
      },
      { type: "h2", text: "8. Starta personalliggaren från dag 1" },
      {
        type: "p",
        text: "Personalliggaren ska vara igång från första arbetsdagen – inte när Skatteverket kommer på besök. Med Byggliggaren skapar du projektet, skriver ut QR-koden och personalen checkar in direkt via mobilen. Loggen sparas i sju år enligt lag. Se hur det funkar på [funktionssidan](/funktion).",
      },
      { type: "h2", text: "9. Håll koll på förändringar under projektet" },
      {
        type: "p",
        text: "Byts entreprenör, förlängs projektet eller ändras totalbudgeten? Uppdatera anmälan i Skatteverkets e-tjänst och se till att personalliggarens ansvarig fortfarande stämmer. Ändringar under gång är den vanligaste källan till sanktionsavgifter.",
      },
      { type: "h2", text: "10. Avsluta korrekt och spara dokumentationen" },
      {
        type: "p",
        text: "När projektet är slut: markera det som avslutat i Skatteverkets anmälan, ladda ner en export av personalliggaren och spara den i sju år. Byggliggaren exporterar direkt i Skatteverkets XML-format och som PDF – redo att lämnas över vid slutbesiktning eller kontroll. Läs mer om [pris 299 kr per projekt och månad](/pris).",
      },
    ],
    faq: [
      {
        q: "Vad är byggherrens ansvar för personalliggare?",
        a: "Byggherren är huvudansvarig för att en personalliggare finns och hålls tillgänglig på byggarbetsplatsen när projektets totalkostnad överstiger fyra prisbasbelopp (240 400 kr år 2026, exkl. moms). Ansvaret kan skriftligt överlåtas till en entreprenör, men själva anmälan till Skatteverket görs alltid av byggherren.",
      },
      {
        q: "När behöver ett byggprojekt en personalliggare?",
        a: "När den sammanlagda byggkostnaden överstiger fyra prisbasbelopp exklusive moms. Det gäller såväl nybyggnation som ombyggnad, tillbyggnad och rivning inom bygg- och anläggningsbranschen.",
      },
      {
        q: "Vad kostar det att missa personalliggaren?",
        a: "Skatteverket kan påföra 25 000 kr i kontrollavgift för utebliven anmälan eller saknad personalliggare, plus 2 500 kr per person som inte är registrerad. Vid upprepade brister höjs avgiften.",
      },
      {
        q: "Måste jag använda ID06 för personalliggaren?",
        a: "Nej. Skatteverket kräver ingen ID06-bricka – bara att personalen kan identifieras med namn och personnummer. Digitala lösningar som Byggliggaren använder QR-kod och mobil incheckning istället.",
      },
      {
        q: "När ska personalliggaren vara igång?",
        a: "Från första arbetsdagen på byggarbetsplatsen. Det räcker inte att aktivera den när Skatteverket dyker upp – då anses den saknas och sanktionsavgift utgår.",
      },
      {
        q: "Hur länge ska personalliggaren sparas?",
        a: "Personalliggaren och underlaget ska sparas i minst två år efter det kalenderår då arbetet avslutades. För bokföringsändamål gäller sjuårig arkivering – spara därför säkerhets skull i sju år.",
      },
    ],
  },

  {
    slug: "anmala-byggarbetsplats-skatteverket-steg-for-steg-2026",
    title: "Så anmäler du byggarbetsplatsen till Skatteverket – steg för steg",
    date: "2026-07-01",
    updatedAt: "2026-07-01",
    excerpt:
      "Komplett guide 2026: när du måste anmäla byggarbetsplatsen till Skatteverket, vilka uppgifter som krävs, hur du gör anmälan via e-tjänsten – och hur du kopplar den till din digitala personalliggare.",
    keywords: [
      "anmäla byggarbetsplats skatteverket",
      "anmälan byggarbetsplats",
      "skatteverket byggarbetsplats",
      "personalliggare anmälan",
      "byggherre anmälan",
      "personalliggare bygg",
      "digital personalliggare",
      "skatteverket e-tjänst bygg",
      "id06 anmälan",
      "krav personalliggare 2026",
    ],
    content: [
      {
        type: "p",
        text: "Innan första spadtaget tas ska byggherren anmäla byggarbetsplatsen till Skatteverket. Det är ett lagkrav som gäller alla byggprojekt där den sammanlagda kostnaden överstiger fyra prisbasbelopp (240 400 kr år 2026) exklusive moms. Här får du en steg-för-steg-guide som fungerar oavsett om du är byggherre, entreprenör eller hantverkare – och hur du direkt kopplar anmälan till en [digital personalliggare för byggarbetsplatser](/personalliggare-bygg).",
      },
      { type: "h2", text: "Steg 1: Kontrollera om projektet omfattas" },
      {
        type: "p",
        text: "Anmälningsplikten gäller när den totala byggkostnaden överstiger fyra prisbasbelopp. Räkna in material, arbete, maskiner och underentreprenader. Är du osäker – anmäl ändå. Det är gratis och sanktionsavgiften för utebliven anmälan är 25 000 kr. Läs mer om [Skatteverkets krav på personalliggare](/krav) för att se vad som gäller din typ av projekt.",
      },
      { type: "h2", text: "Steg 2: Samla in uppgifterna du behöver" },
      {
        type: "p",
        text: "Innan du loggar in i e-tjänsten behöver du: byggherrens namn och organisationsnummer, projektets adress och fastighetsbeteckning, beräknat start- och slutdatum, samt uppgifter om vem som ansvarar för personalliggaren om det inte är byggherren själv. Ha också en uppskattning av totalkostnaden till hands.",
      },
      { type: "h2", text: "Steg 3: Logga in på Skatteverkets e-tjänst" },
      {
        type: "p",
        text: "Gå till skatteverket.se och sök efter \"Anmäl byggarbetsplats\". Logga in med BankID. Tjänsten är öppen dygnet runt och du kan spara utkast om du behöver återkomma. Företrädare för byggherren (VD, firmatecknare eller ombud med fullmakt) kan göra anmälan.",
      },
      { type: "h2", text: "Steg 4: Fyll i uppgifterna om byggarbetsplatsen" },
      {
        type: "p",
        text: "Ange projektets namn, adress, fastighetsbeteckning och kommun. Om arbetet sker på flera adresser inom samma projekt registrerar du varje plats för sig. Fyll i uppskattad start och slutdatum – dessa går att justera senare om projektet drar ut på tiden.",
      },
      { type: "h2", text: "Steg 5: Bekräfta ansvar för personalliggaren" },
      {
        type: "p",
        text: "Byggherren är huvudansvarig, men ansvaret kan skriftligt överlåtas till en entreprenör (till exempel generalentreprenören). I anmälan anger du vem som håller personalliggaren tillgänglig på plats. Se till att avtalet finns skriftligt innan du fyller i uppgiften.",
      },
      { type: "h2", text: "Steg 6: Skicka in – och spara kvittensen" },
      {
        type: "p",
        text: "Efter granskning skickar du in anmälan och får en digital kvittens. Spara den – Skatteverket kan begära den vid kontroll. Uppdatera anmälan om projektet förlängs, byter ansvarig eller avslutas i förtid.",
      },
      { type: "h2", text: "Steg 7: Starta personalliggaren samma dag som arbetet börjar" },
      {
        type: "p",
        text: "Personalliggaren ska vara igång från första arbetsdagen – inte när första kontrollen dyker upp. Med Byggliggaren skapar du projektet på minuter, skriver ut QR-koden och låter personalen checka in med mobilen. Ingen ID06-bricka krävs. Läs mer om [lagkrav för personalliggare](/krav) och hur du kommer igång på [funktionssidan](/funktion).",
      },
      { type: "h2", text: "Vanliga misstag att undvika" },
      {
        type: "p",
        text: "De tre vanligaste misstagen är: att glömma anmäla mindre projekt som ändå överskrider tröskeln, att inte uppdatera anmälan när entreprenör byts ut, och att blanda ihop anmälningsplikt (byggherrens ansvar) med personalliggarplikt (som gäller varje arbetsgivare på platsen). Ta båda skyldigheterna på allvar – sanktionsavgifterna räknas snabbt upp. Läs mer om [pris 299 kr per projekt och månad](/pris).",
      },
    ],
    faq: [
      {
        q: "När måste jag anmäla byggarbetsplatsen till Skatteverket?",
        a: "När den sammanlagda byggkostnaden överstiger fyra prisbasbelopp (240 400 kr år 2026) exklusive moms. Anmälan ska göras innan arbetet påbörjas.",
      },
      {
        q: "Vem ansvarar för anmälan?",
        a: "Byggherren – det vill säga den som beställer och bekostar bygget. Ansvaret för personalliggaren kan skriftligt överlåtas till en entreprenör, men själva anmälan gör byggherren.",
      },
      {
        q: "Vad händer om jag glömmer anmäla?",
        a: "Skatteverket kan påföra en kontrollavgift på 25 000 kr för utebliven anmälan. Anmäl hellre för tidigt än för sent – tjänsten är gratis.",
      },
      {
        q: "Måste jag ha personalliggare direkt efter anmälan?",
        a: "Ja. Personalliggaren ska vara igång från första arbetsdagen på platsen. En digital personalliggare som Byggliggaren aktiveras på minuter.",
      },
      {
        q: "Kan jag ändra uppgifterna efter anmälan?",
        a: "Ja. Logga in i Skatteverkets e-tjänst igen och uppdatera anmälan om projektet förlängs, avslutas i förtid eller om ansvarig entreprenör ändras.",
      },
    ],
  },

  {
    slug: "elektronisk-personalliggare-efter-semestern-2026",
    title: "Elektronisk personalliggare efter semestern – kom igång på 10 minuter",
    date: "2026-06-28",
    updatedAt: "2026-06-28",
    ogImage: ogElektroniskSemester,
    excerpt:
      "Semestern är här och byggarbetsplatserna ligger stilla. Så sätter du igång en elektronisk personalliggare snabbt och smidigt när entreprenaderna startar igen – utan krångel, bindningstid eller ID06.",
    keywords: [
      "elektronisk personalliggare",
      "starta personalliggare",
      "personalliggare efter semester",
      "komma igång personalliggare",
      "digital personalliggare bygg",
      "personalliggare app",
      "personalliggare utan id06",
      "personalliggare enkelt",
      "elektronisk personalliggare bygg",
      "Skatteverket personalliggare",
    ],
    content: [
      {
        type: "p",
        text: "Sommaren är semestertid för många byggföretag. Entreprenader står stilla, personalen är ledig och skrivbordslådan fylls av allt som ska göras när verksamheten drar igång igen. Ett av de enklaste – och mest lukrativa – besluten du kan fatta inför hösten är att byta till en [elektronisk personalliggare för bygg- och anläggningsbranschen](/personalliggare-bygg). Det tar tio minuter att komma igång, kostar 299 kr per projekt och månad, och ger dig full koll på alla Skatteverkets krav.",
      },
      { type: "h2", text: "Varför just nu är rätt tidpunkt att starta" },
      {
        type: "p",
        text: "När projekten startar om efter semestern ska ny personal in, nya underentreprenörer kopplas på och byggarbetsplatsen ska vara redo för Skatteverkets kontroll. Att då stå med en tom pappersliggare eller ett gammalt system som krånglar är ingen bra start. Med en elektronisk personalliggare slipper du både papperskaos och manuella listor – allt finns i molnet och personalen checkar in med mobilen.",
      },
      { type: "h2", text: "Steg 1: Skapa projektet på några minuter" },
      {
        type: "p",
        text: "I Byggliggaren skapar du ett nytt projekt genom att ange projektnamn, adress och byggherre. Systemet är förinställt för att följa [lagkrav för personalliggare](/krav), så du behöver inte konfigurera något själv. Du kan också lägga till flera arbetsgivare, vilket är viktigt om både egna anställda och underentreprenörer arbetar på samma plats.",
      },
      { type: "h2", text: "Steg 2: Lägg in personal och arbetsgivare" },
      {
        type: "p",
        text: "Varje person som arbetar på platsen behöver registreras med namn och personnummer eller samordningsnummer samt vilken arbetsgivare hen tillhör. Det är exakt samma uppgifter som Skatteverket begär vid en kontroll. När personerna är inlagda kan de checka in och ut direkt via QR-kod, utan att du behöver dela ut kort eller brickor.",
      },
      { type: "h2", text: "Steg 3: Skriv ut QR-koden och sätt upp den på arbetsplatsen" },
      {
        type: "p",
        text: "När projektet är klart genererar du en QR-kod som du skriver ut och sätter upp vid entrén eller i boden. Personalen checkar in och ut med sin mobil på några sekunder. Ingen app-installation krävs, och inget ID06-kort behövs. Det betyder att du kan komma igång redan samma dag som entreprenaden startar igen.",
      },
      { type: "h2", text: "Steg 4: Visa liggaren direkt vid Skatteverkets kontroll" },
      {
        type: "p",
        text: "Skatteverket ska kunna se personalliggaren omedelbart vid ett besök. Med Byggliggaren loggar du in på mobilen eller surfplattan och visar realtidsstatus för vilka som är på plats, när de checkade in och vilken arbetsgivare de tillhör. Uppgifterna kan också exporteras till Skatteverkets XML-format om du behöver skicka in en fil.",
      },
      { type: "h2", text: "Steg 5: Arkivera säkert i två år" },
      {
        type: "p",
        text: "Enligt Skatteverkets regler ska personalliggaren sparas i minst två år efter projektets slut. I en elektronisk personalliggare ligger allt sparade och sökbart – du behöver inte lägga pärmar på vinden eller oroa dig för att papper försvinner. Även när projektet är avslutat och inaktiverat finns historiken kvar.",
      },
      { type: "h2", text: "Vanliga fallgropar efter semestern" },
      {
        type: "p",
        text: "Många byggföretag väntar för länge med att starta personalliggaren och drabbas av oanmäld kontroll. Andra förlitar sig på Excel eller papperslistor som inte räknas som en giltig elektronisk personalliggare. Ett tredje misstag är att glömma bort underentreprenörer och inhyrda hantverkare. Alla som bedriver byggverksamhet på platsen ska finnas med, oavsett anställningsform.",
      },
      { type: "h2", text: "Så mycket kostar det att vänta" },
      {
        type: "p",
        text: "En personalliggare som saknas eller är ofullständig kan ge en kontrollavgift på 14 800 kronor 2026, plus 1 184 kronor per oregistrerad person. Det är betydligt dyrare än ett helt års användning av en digital lösning. Genom att starta nu, innan projekten drar igång på allvar, slipper du både stress och onödiga kostnader.",
      },
      { type: "h2", text: "Starta innan entreprenaderna drar igång på allvar" },
      {
        type: "p",
        text: "Semestern är perfekt tid att förbereda hösten. Skapa dina projekt, lägg in personalen och skriv ut QR-koderna redan nu. När den första arbetaren är tillbaka på bygget är allt klart. Vill du veta mer om vad en [personalliggare för bygg- och anläggningsbranschen](/personalliggare-bygg) kan göra för just ditt företag? Jämför vår tjänst på [jämför-sidan](/jamfor) eller testa om du behöver personalliggare via [vår guide](/behover-jag-personalliggare). Se även [så fungerar Byggliggaren steg för steg](/funktion). Läs mer om [pris 299 kr per projekt och månad](/pris).",
      },
    ],
    faq: [
      {
        q: "Hur snabbt kan jag komma igång med en elektronisk personalliggare?",
        a: "Med Byggliggaren tar det cirka 10 minuter att skapa ett projekt, lägga in personal och skriva ut QR-koden. Därefter kan personalen checka in direkt med mobilen.",
      },
      {
        q: "Krävs ID06 för elektronisk personalliggare?",
        a: "Nej. Skatteverkets krav är att personalliggaren ska innehålla personnummer/samordningsnummer, in- och utcheckningstider och arbetsgivare. ID06 är inte ett lagkrav, och Byggliggaren fungerar utan det.",
      },
      {
        q: "Vad kostar en elektronisk personalliggare?",
        a: "Byggliggaren kostar 299 kr per projekt och månad. Inga startavgifter, inga bindningstider och ingen extra kostnad per användare.",
      },
      {
        q: "Kan jag starta personalliggaren mitt under ett projekt?",
        a: "Ja. Det är bäst att starta från första arbetsdagen, men du kan börja använda en elektronisk personalliggare när som helst under projektets gång. Det viktiga är att den är igång innan Skatteverket kommer på kontroll.",
      },
      {
        q: "Hur länge ska en elektronisk personalliggare sparas?",
        a: "Skatteverket kräver att personalliggaren sparas i minst två år efter projektets slut. Byggliggaren arkiverar data automatiskt även för inaktiva projekt.",
      },
    ],
  },

  {
    slug: "darfor-vaxer-byggliggaren-snabbast-personalliggare-2026",
    title: "Därför är Byggliggaren den snabbast växande personalliggaren 2026",
    date: "2026-06-22",
    excerpt:
      "Allt fler byggföretag byter till Byggliggaren. Här är de konkreta skälen till varför vår digitala personalliggare växer snabbast på marknaden – pris, enkelhet, mobil incheckning utan ID06 och full koll på Skatteverkets krav.",
    keywords: [
      "byggliggaren",
      "snabbast växande personalliggare",
      "bästa personalliggare 2026",
      "digital personalliggare bygg",
      "personalliggare utan id06",
      "billig personalliggare",
      "personalliggare app",
      "jämför personalliggare",
      "byta personalliggare",
      "personalliggare recension",
    ],
    content: [
      {
        type: "p",
        text: "Byggliggaren är just nu den snabbast växande tjänsten för elektronisk personalliggare i Sverige. Under första halvåret 2026 har vi sett en kraftig ökning av byggföretag som byter från äldre, dyrare och mer komplicerade system. Den här artikeln går igenom de konkreta skälen – inte marknadsföringssnack, utan vad verkliga byggare uppger som anledning när de väljer vår [digitala personalliggare för byggarbetsplatser](/personalliggare-bygg).",
      },
      { type: "h2", text: "1. Priset – 299 kr per projekt och månad" },
      {
        type: "p",
        text: "Den vanligaste anledningen till bytet är priset. Traditionella personalliggarsystem kostar ofta tusentals kronor per månad med bindningstider, installationsavgifter och hårdvarukrav. Byggliggaren kostar 299 kr per projekt och månad – utan bindningstid, utan startavgift och utan extra kostnad per användare. För ett halvårsprojekt är det mindre än vad en enda kontrollavgift från Skatteverket skulle kosta.",
      },
      { type: "h2", text: "2. Ingen ID06 krävs – incheckning via QR-kod i mobilen" },
      {
        type: "p",
        text: "Många mindre byggfirmor och underentreprenörer har inte ID06 – och behöver det inte heller enligt lag. Byggliggaren bygger på enkel [QR-kod-incheckning direkt i mobilen](/blogg/qr-kod-personalliggare-bygg-smidig-incheckning), så personalen kan checka in på två sekunder utan kortläsare eller dyra brickor. Det är ett av de starkaste skälen till att vi växer snabbast bland småföretagare i bygg- och anläggningsbranschen. Läs mer om varför ID06 inte är ett lagkrav i artikeln [ID06 är inget krav för personalliggare](/blogg/id06-inget-krav-for-personalliggare).",
      },
      { type: "h2", text: "3. Uppfyller alla Skatteverkets krav – från första dagen" },
      {
        type: "p",
        text: "Byggliggaren är byggd exakt efter Skatteverkets krav på personalliggare: personnummer/samordningsnummer, in- och utcheckningstider, arbetsgivare per person, möjlighet att visa liggaren omedelbart vid kontroll, samt export till Skatteverkets XML-format. Allt finns sammanfattat på sidan om [lagkrav för personalliggare](/krav) – och systemet är förinställt för att uppfylla varje punkt utan att du behöver konfigurera något.",
      },
      { type: "h2", text: "4. Kommer igång på under fem minuter" },
      {
        type: "p",
        text: "Konkurrenter kräver ofta installation, konsulttimmar och utbildning. Hos oss skapar du ett projekt, skriver ut QR-koden och är igång. Inga möten, ingen \"onboarding\", ingen tvingande utbildningskurs. Den här enkelheten är en återkommande feedback från kunder som tidigare betalat tiotusentals kronor för system de aldrig fick i gång ordentligt.",
      },
      { type: "h2", text: "5. Fungerar offline – även där mobilnätet inte når" },
      {
        type: "p",
        text: "Många byggarbetsplatser ligger i källare, gränsmiljöer eller på landsbygd där täckningen är dålig. Byggliggaren registrerar incheckningar lokalt på enheten och synkar automatiskt när nätet kommer tillbaka. Personalen kan alltid checka in – och liggaren är alltid komplett vid Skatteverkets kontroll.",
      },
      { type: "h2", text: "6. Transparenta priser utan dolda avgifter" },
      {
        type: "p",
        text: "Vi publicerar all prisinformation öppet på [jämför-sidan](/jamfor). Inga \"kontakta säljare\"-knappar, inga prisförhandlingar, inga rabatter som försvinner efter år ett. Det skapar tillit – särskilt för småföretagare som inte vill bli inlåsta i långa avtal med oklar totalkostnad.",
      },
      { type: "h2", text: "7. Byggd i Sverige – med svensk support" },
      {
        type: "p",
        text: "Byggliggaren utvecklas i Sverige och supporten svarar på svenska samma dag. När en byggare står med Skatteverket på plats och behöver hjälp att exportera liggaren behövs snabb support – inte ett ticket-system i ett annat tidszon.",
      },
      { type: "h2", text: "8. Modern teknik – fungerar på alla enheter" },
      {
        type: "p",
        text: "Hela tjänsten är webbaserad, kräver ingen nedladdning och fungerar på telefon, surfplatta och dator. Platschefer ser realtidsstatus på sin enhet, personalen checkar in via QR i mobilen, och Skatteverket kan visas liggaren direkt på plats. Inget tungt klientprogram, inga uppdateringar att hålla reda på.",
      },
      { type: "h2", text: "9. Snabbt växande just nu – vad det betyder för dig" },
      {
        type: "p",
        text: "När en tjänst växer snabbt får den också snabbare förbättringar, fler integrationer och mer feedback från verkliga byggare. Vi släpper nya funktioner varje vecka baserat på vad våra kunder faktiskt behöver – inte vad en produktchef gissar. Den här tempot är svår att matcha för äldre system med tunga IT-arkitekturer.",
      },
      { type: "h2", text: "Slutsats: varför Byggliggaren är förstavalet 2026" },
      {
        type: "p",
        text: "Lågt pris, ingen ID06 krävs, enkel uppstart, full Skatteverk-efterlevnad och svensk support – det är skälen till att vi är den snabbast växande personalliggaren just nu. Vill du jämföra med andra system? Se vår öppna [jämförelse av personalliggarsystem](/jamfor). Vill du veta om just ditt projekt behöver en personalliggare? Testa via [behöver jag personalliggare?](/behover-jag-personalliggare). Se även [så fungerar Byggliggaren steg för steg](/funktion). Läs mer om [pris 299 kr per projekt och månad](/pris).",
      },
    ],
    faq: [
      {
        q: "Varför växer Byggliggaren snabbast bland personalliggare?",
        a: "De främsta skälen är pris (299 kr/projekt/månad utan bindningstid), enkel QR-kod-incheckning utan ID06-krav, full efterlevnad av Skatteverkets krav, snabb uppstart på under fem minuter och svensk support.",
      },
      {
        q: "Krävs ID06 för att använda Byggliggaren?",
        a: "Nej. Byggliggaren använder QR-kod-incheckning direkt i mobilen, vilket uppfyller Skatteverkets krav på personalliggare utan att personalen behöver ID06-kort.",
      },
      {
        q: "Vad kostar Byggliggaren?",
        a: "299 kr per projekt och månad. Inga startavgifter, ingen bindningstid och ingen extra kostnad per användare på projektet.",
      },
      {
        q: "Uppfyller Byggliggaren Skatteverkets krav?",
        a: "Skatteverket godkänner inte enskilda leverantörer, men ställer krav på vad en personalliggare ska innehålla. Byggliggaren är byggd exakt efter dessa krav och innehåller alla obligatoriska fält samt export i Skatteverkets XML-format.",
      },
      {
        q: "Kan jag byta från ett annat personalliggarsystem mitt i ett projekt?",
        a: "Ja. Du startar Byggliggaren för det pågående projektet, skriver ut QR-koden och fortsätter registrera personal från dagen du byter. Tidigare data exporterar du från det gamla systemet och arkiverar.",
      },
    ],
  },
  {
    slug: "hantverkare-missade-personalliggare-konsekvenser-tillsyn",
    title: "Hantverkaren som missade personalliggaren – så slutade Skatteverkets tillsyn",
    date: "2026-06-18",
    excerpt:
      "En verklighetsnära fallstudie: så gick det när en mindre byggfirma slarvade med personalliggaren och fick oanmäld kontroll av Skatteverket. Kontrollavgifter, ryktet och kunden – allt påverkades.",
    keywords: [
      "personalliggare konsekvenser",
      "kontrollavgift personalliggare exempel",
      "skatteverket tillsyn bygg",
      "missad personalliggare bygg",
      "personalliggare böter",
      "oanmäld kontroll personalliggare",
      "fallstudie personalliggare",
      "personalliggare bygg konsekvenser",
      "skatteverket kontrollavgift bygg",
      "personalliggare brister",
    ],
    content: [
      {
        type: "p",
        text: "Det här är historien om \"Anders\" – en erfaren byggare i Mellansverige som driver en mindre firma med tre anställda. Vi har anonymiserat namn och plats, men siffrorna är verkliga och bygger på Skatteverkets regler för personalliggare i byggbranschen 2026. Fallet visar hur snabbt en slarvigt förd personalliggare kan bli dyrare än ett helt års prenumeration på ett digitalt system.",
      },
      { type: "h2", text: "Bakgrund: ett \"litet\" jobb som blev större" },
      {
        type: "p",
        text: "Anders firma tog ett uppdrag åt en näringsfastighetsägare – renovering av en lokal som beräknades kosta runt 180 000 kronor. Eftersom det var under fyra prisbasbelopp (236 800 kronor 2026) gjorde han bedömningen att personalliggare inte behövdes. När jobbet växte och två underentreprenörer kopplades in landade slutsumman på drygt 310 000 kronor. Personalliggare borde då ha förts från den dag man insåg att gränsen skulle passeras – men ingen anmälde byggarbetsplatsen till Skatteverket och ingen liggare startades. Läs mer om [vem som räknas som byggherre och när personalliggare krävs](/krav).",
      },
      { type: "h2", text: "Den oanmälda kontrollen" },
      {
        type: "p",
        text: "En tisdag förmiddag dök två tjänstemän från Skatteverket upp på arbetsplatsen. De legitimerade sig, frågade efter personalliggaren och bad om att få se den \"omedelbart\" – vilket är det krav som gäller enligt skatteförfarandelagen. Anders kunde inte visa någon liggare alls. Två av personerna på plats var dessutom underentreprenörer som han inte ens hade fullständiga personnummer för. Kontrollanterna noterade fem personer på arbetsplatsen, varav ingen var registrerad.",
      },
      { type: "h2", text: "Så räknades kontrollavgiften ut" },
      {
        type: "p",
        text: "Skatteverkets kontrollavgifter för personalliggare i byggbranschen är 2026 baserade på prisbasbeloppet (59 200 kr). Saknas personalliggare helt landar grundavgiften på en fjärdedels prisbasbelopp – 14 800 kronor. Därutöver tillkommer 2 % av prisbasbeloppet (1 184 kr) per person som arbetar på platsen utan att vara registrerad. För Anders fem oregistrerade personer blev tillägget 5 × 1 184 kr = 5 920 kronor. Total kontrollavgift vid första besöket: 20 720 kronor. Aktuella avgifter och bestämmelser finns i [Skatteverkets information om personalliggare](https://www.skatteverket.se/foretag/arbetsgivare/personalliggare/personalliggarebyggbranschen.4.361dc8c15312eff6fd6ba7.html).",
      },
      { type: "h2", text: "Återbesöket – och avgiften som dubblades" },
      {
        type: "p",
        text: "Anders fick fjorton dagar på sig att rätta till bristerna och påbörja en personalliggare. Han laddade ner en gratis-app, registrerade personalen sporadiskt men missade att checka ut folk vid lunch och dagens slut. När Skatteverket återkom tre veckor senare var liggaren ofullständig och två tillfälligt inhyrda hantverkare saknades helt. Ny grundavgift togs ut, plus avgift per oregistrerad person. Den här gången blev notan 22 500 kronor – och Skatteverket markerade att fortsatt slarv kunde leda till löpande kontroller.",
      },
      { type: "h2", text: "De \"osynliga\" kostnaderna kring tillsynen" },
      {
        type: "p",
        text: "Utöver kontrollavgifterna förlorade Anders en halv dags arbete vid varje kontrollbesök och fick lägga kvällar på att rekonstruera närvarodata för bokföringen. Beställaren av jobbet – som själv var byggherre och därmed solidariskt ansvarig – krävde dokumentation, bytte sedan entreprenör inför nästa projekt och nämnde händelsen för en branschkollega. Anders egen bedömning i efterhand: kostnaden för det dåliga ryktet och förlorade nästa uppdrag översteg själva kontrollavgifterna.",
      },
      { type: "h2", text: "Vad Skatteverket faktiskt tittar på vid kontroll" },
      {
        type: "p",
        text: "Kontrollanterna kontrollerar att personalliggaren kan visas omedelbart, att den innehåller namn och personnummer/samordningsnummer på alla som bedriver byggverksamhet, in- och utcheckningstider för varje arbetspass samt vilken arbetsgivare varje person tillhör. De jämför också uppgifterna mot personer som faktiskt befinner sig på arbetsplatsen. En noggrann genomgång av kontrollmomenten finns i vår guide [Skatteverkets kontroll av personalliggare](/blogg/skatteverket-kontroll-personalliggare-bygg-2026).",
      },
      { type: "h2", text: "Lärdomar – och hur det kunde ha undvikits" },
      {
        type: "p",
        text: "Anders tre största misstag var att avvakta med att starta personalliggaren när kostnaden närmade sig fyra prisbasbelopp, att förlita sig på minnesnoteringar i stället för digital incheckning, och att inte registrera underentreprenörerna med korrekt arbetsgivare. Med ett digitalt system där varje person checkar in via QR-kod hade kontrollen klarats av på två minuter och kontrollavgifterna helt undvikits. Vår [mobila personalliggare-app utan ID06](/blogg/personalliggare-app-bygg-utan-id06-2026) registrerar personal direkt i telefonen och liggaren kan visas på plats för Skatteverket.",
      },
      { type: "h2", text: "Räkneexempel: kostnaden för att skippa kontra att ha personalliggare" },
      {
        type: "p",
        text: "Två kontroller med brister kostade Anders 43 220 kronor i rena avgifter. En aktiv [digital personalliggare för bygg](/personalliggare-bygg) hos Byggliggaren kostar 299 kronor per projekt och månad. För ett halvårsprojekt motsvarar det 1 494 kronor – mindre än 4 % av kontrollavgifterna. Lägger man till tappade kunder och tid blir skillnaden ännu större. Faktauppgifterna i artikeln är kontrollerade mot Skatteverkets regler och prisbasbeloppet för 2026 (59 200 kronor). Se även [så fungerar Byggliggaren steg för steg](/funktion). Läs mer om [pris 299 kr per projekt och månad](/pris).",
      },
    ],
    faq: [
      {
        q: "Hur stor är kontrollavgiften om personalliggare saknas?",
        a: "Grundavgiften 2026 är en fjärdedels prisbasbelopp (14 800 kronor). Per oregistrerad person tillkommer 2 % av prisbasbeloppet (1 184 kronor). Avgiften kan tas ut på nytt vid återbesök om bristerna kvarstår.",
      },
      {
        q: "Vad händer om personalliggaren förs slarvigt?",
        a: "Skatteverket kan ta ut tilläggsavgift för varje person som inte är korrekt registrerad. Vid upprepade brister kan kontrollbesöken bli tätare och avgifterna återkomma vid varje tillfälle.",
      },
      {
        q: "Kan jag bli ansvarig som byggherre även om en entreprenör sköter liggaren?",
        a: "Ja. Byggherren har huvudansvaret för att personalliggare finns och förs korrekt, även om uppgiften delegerats genom avtal. Ansvaret kvarstår solidariskt om delegationen inte är giltig.",
      },
      {
        q: "Vad räknas som att liggaren kan visas \"omedelbart\"?",
        a: "Liggaren ska kunna visas direkt vid kontroll, antingen på en skärm på arbetsplatsen eller via mobil/dator där den uppdateras i realtid. Det räcker inte att hämta en PDF i efterhand.",
      },
      {
        q: "Hur kan jag undvika kontrollavgifter?",
        a: "Anmäl byggarbetsplatsen i tid, för en elektronisk personalliggare från första arbetsdagen, registrera alla personer (även underentreprenörer) med rätt arbetsgivare och säkerställ att in- och utcheckningar verkligen sker.",
      },
    ],
  },
  {
    slug: "personalliggare-bygg-privatpersoner-vad-galler-2026",
    title: "Personalliggare vid privat bygge 2026",
    date: "2026-06-13",
    excerpt:
      "Behöver privatpersoner personalliggare vid renovering eller husbygge? Se reglerna för privatbostad, näringsfastighet och dödsbo 2026.",
    keywords: [
      "personalliggare bygg privatpersoner",
      "personalliggare privat bygge",
      "personalliggare privatbostad",
      "personalliggare bygga eget hus",
      "när behövs personalliggare bygg",
      "personalliggare renovering privatperson",
      "byggherre privatperson personalliggare",
      "personalliggare näringsfastighet",
      "personalliggare dödsbo",
      "personalliggare fyra prisbasbelopp 2026",
    ],
    content: [
      {
        type: "p",
        text: "Planerar du att bygga hus, renovera villan eller anlita hantverkare som privatperson? Då är det lätt att tro att reglerna om elektronisk personalliggare alltid gäller så snart flera entreprenörer arbetar på platsen. Huvudregeln är dock att arbete på en privatbostad, där byggherren är en fysisk person, normalt är undantaget. Det finns samtidigt viktiga gränsfall som kan göra att en personalliggare ändå behövs.",
      },
      { type: "h2", text: "Behöver privatpersoner personalliggare vid ett bygge?" },
      {
        type: "p",
        text: "Normalt nej. Skatteverket anger att personalliggare vanligtvis inte behövs när arbetet utförs på en privatbostad och ägaren som är byggherre är en privatperson. Det gäller exempelvis ett privat husbygge, en tillbyggnad eller en renovering av den egna bostaden. Det avgörande är hur fastigheten och byggnationen används – inte bara vem som beställer arbetet.",
      },
      { type: "h2", text: "Tre situationer där personalliggare ändå kan behövas" },
      {
        type: "p",
        text: "Personalliggare kan behövas om bygget sker på en näringsfastighet, om en del av privatbostaden används i näringsverksamhet och byggnationen utförs för verksamheten, eller om ett dödsbo är byggherre. Samma sak gäller när en privatperson driver byggprojektet inom en enskild näringsverksamhet. Bedöm alltid projektets faktiska syfte och vem som juridiskt är byggherre.",
      },
      { type: "h2", text: "Beloppsgränsen 2026: 236 800 kronor" },
      {
        type: "p",
        text: "När reglerna är tillämpliga finns ett undantag för mindre arbeten. Fyra prisbasbelopp år 2026 är 236 800 kronor, eftersom prisbasbeloppet är 59 200 kronor. Det är den sammanlagda kostnaden för byggverksamheten på byggarbetsplatsen som bedöms. Om kostnaden först uppskattas ligga under gränsen men senare väntas överstiga den ska arbetsplatsen anmälas och personalliggare börja föras från den tidpunkten. Läs vår fullständiga genomgång av [kraven för personalliggare](/krav).",
      },
      { type: "h2", text: "Vem räknas som byggherre?" },
      {
        type: "p",
        text: "Byggherre är den som för egen räkning utför eller låter utföra byggarbete. Vid en försäkringsskada är det normalt fastighetsägaren som är byggherre även om försäkringsbolaget upphandlar reparationen. Om ett byggföretag tar över byggherrens skyldigheter genom ett giltigt avtal måste ansvarsfördelningen vara tydlig. Ett dödsbo är inte samma sak som en fysisk person och kan därför omfattas av reglerna.",
      },
      { type: "h2", text: "Checklista för dig som bygger privat" },
      {
        type: "p",
        text: "Kontrollera först om fastigheten är en privatbostadsfastighet eller näringsfastighet. Fastställ därefter vem som är byggherre, om någon del av projektet hör till näringsverksamhet och om den totala byggkostnaden kan överstiga 236 800 kronor under 2026. Är du osäker kan du använda vårt test [Behöver jag personalliggare?](/behover-jag-personalliggare) och stämma av bedömningen med Skatteverket innan byggstart.",
      },
      { type: "h2", text: "Om projektet omfattas – välj en enkel digital lösning" },
      {
        type: "p",
        text: "Om ditt projekt omfattas ska alla som bedriver byggverksamhet registreras elektroniskt och liggaren kunna visas omedelbart vid kontroll. Med [digital personalliggare för bygg](/personalliggare-bygg) kan hantverkare och underentreprenörer checka in via QR-kod i mobilen utan app eller ID06-läsare. Byggliggaren kostar 299 kronor per aktivt projekt och månad och sparar uppgifterna i två år. Faktauppgifterna i guiden är kontrollerade mot [Skatteverkets frågor och svar](https://www.skatteverket.se/foretag/arbetsgivare/personalliggare/personalliggarebyggbranschen/fragorochsvarompersonalliggareibyggbranschen.4.361dc8c15312eff6fd6ba7.html) och det officiella prisbasbeloppet för 2026. Se även [så fungerar Byggliggaren steg för steg](/funktion). Läs mer om [pris 299 kr per projekt och månad](/pris).",
      },
    ],
    faq: [
      {
        q: "Behöver jag personalliggare när jag bygger ett eget hus?",
        a: "Normalt inte om huset är din privatbostad och du som fysisk person är byggherre. Undantag kan uppstå om fastigheten eller byggnationen hör till näringsverksamhet.",
      },
      {
        q: "Behöver jag personalliggare när jag renoverar villan?",
        a: "Normalt inte vid renovering av en privatbostad där ägaren är en privatperson. Kontrollera särskilt om någon del används i näringsverksamhet.",
      },
      {
        q: "Vilken beloppsgräns gäller för personalliggare 2026?",
        a: "Fyra prisbasbelopp är 236 800 kronor år 2026. Gränsen bygger på ett prisbasbelopp på 59 200 kronor och avser den sammanlagda byggkostnaden.",
      },
      {
        q: "Behöver ett dödsbo personalliggare vid renovering?",
        a: "Det kan behövas. Skatteverkets undantag för en privatperson som byggherre gäller inte automatiskt när ett dödsbo är byggherre.",
      },
      {
        q: "Behövs personalliggare på en näringsfastighet?",
        a: "Ja, reglerna kan gälla när byggverksamhet utförs på en näringsfastighet och kostnaden överstiger fyra prisbasbelopp.",
      },
    ],
  },
  {
    slug: "skatteverket-kontroll-personalliggare-bygg-2026",
    title: "Skatteverkets kontroll av personalliggare – så klarar du besöket 2026",
    date: "2026-06-10",
    excerpt:
      "Skatteverket gör oanmälda kontroller av personalliggaren på byggarbetsplatser. Här går vi igenom vad kontrollanten tittar på, vilka kontrollavgifter som gäller 2026 och hur du säkrar att din digitala personalliggare alltid är redo.",
    keywords: [
      "skatteverket kontroll personalliggare",
      "personalliggare kontrollavgift",
      "oanmäld kontroll byggarbetsplats",
      "skatteverket besök bygg",
      "personalliggare bygg kontroll",
      "kontrollavgift personalliggare 2026",
      "personalliggare underentreprenör ansvar",
      "byggherre ansvar personalliggare",
      "skatteverket xml personalliggare",
      "digital personalliggare bygg",
      "personalliggare 2026",
      "byggliggare kontroll",
    ],
    content: [
      {
        type: "p",
        text: "Skatteverket gör varje år tusentals oanmälda kontroller av personalliggare på svenska byggarbetsplatser. Kontrollanten dyker upp utan förvarning, ber att få se liggaren direkt och jämför uppgifterna med de personer som faktiskt befinner sig på platsen. Klarar du inte kontrollen kan kontrollavgiften snabbt landa på tiotusentals kronor – per tillfälle. Här går vi igenom exakt vad som händer vid ett besök 2026 och hur du gör för att alltid vara redo.",
      },
      { type: "h2", text: "Så går en oanmäld kontroll till" },
      {
        type: "p",
        text: "En handläggare från Skatteverket kommer till byggarbetsplatsen, legitimerar sig och ber att få se personalliggaren omedelbart. Du som byggherre eller entreprenör ska kunna visa liggaren digitalt på plats – via mobil, surfplatta eller dator. Kontrollanten går sedan runt och stämmer av att alla som arbetar är registrerade med rätt namn, personnummer och incheckningstid. Den som inte finns i liggaren räknas som oregistrerad.",
      },
      { type: "h2", text: "Kontrollavgifter 2026 – så mycket kostar det" },
      {
        type: "p",
        text: "Om personalliggaren saknas helt tar Skatteverket ut en kontrollavgift på 12 500 kr. Därutöver tillkommer 2 500 kr för varje person som arbetar på platsen utan att vara registrerad. Vid en ny kontroll inom ett år dubbleras grundavgiften till 25 000 kr. För ett medelstort projekt med tio man på plats kan en miss alltså kosta 37 500 kr vid första kontrollen – och 50 000 kr vid nästa.",
      },
      { type: "h2", text: "Underentreprenörer – det vanligaste felet" },
      {
        type: "p",
        text: "Det absolut vanligaste felet vid en kontroll är att underentreprenörer inte är registrerade. Som byggherre eller huvudentreprenör är du ansvarig för att alla på platsen finns i liggaren – även personal från företag du inte direkt anlitat. Lösningen är att använda en [digital personalliggare för byggarbetsplatser](/personalliggare-bygg) där underentreprenörer kan checka in själva med mobilen vid ankomst, utan att du behöver förregistrera dem eller dela ut kort. Läs mer om [Skatteverkets krav på personalliggare](/krav) för att se exakt vilka uppgifter som måste finnas.",
      },
      { type: "h2", text: "Checklista: så är du alltid redo för kontroll" },
      {
        type: "p",
        text: "Säkerställ att personalliggaren är aktiv från projektets första arbetsdag, att alla underentreprenörer känner till hur de checkar in, att QR-koden eller incheckningspunkten är synligt uppsatt vid infarten, att du när som helst kan visa liggaren digitalt på plats och att du kan exportera data till Skatteverkets XML-format på under en minut. Med Byggliggaren sköts allt det automatiskt – inklusive lagring i två år och realtidsöversikt över vilka som är på plats just nu.",
      },
      { type: "h2", text: "Vad händer om du får en kontrollavgift?" },
      {
        type: "p",
        text: "Skatteverket skickar ett beslut om kontrollavgift som du har 60 dagar på dig att betala eller överklaga. Du kan begära omprövning om du har en giltig förklaring – exempelvis tekniskt fel som du åtgärdat omedelbart. Att rätta felet i efterhand påverkar dock inte avgiften för själva kontrolltillfället. Det är därför billigare att investera i ett pålitligt system i förväg än att hoppas att kontrollen aldrig kommer.",
      },
      { type: "h2", text: "Säkra kontrollen med en modern digital personalliggare" },
      {
        type: "p",
        text: "Med Byggliggaren får du en digital personalliggare för 299 kr per månad och projekt, utan bindningstid. QR-kod vid infarten, mobilincheckning utan app, automatisk lagring och direkt export till Skatteverkets XML-format. Du loggar in på mobilen och visar liggaren för kontrollanten direkt på plats – så enkelt ska det vara att klara en oanmäld kontroll 2026. Se även [så fungerar Byggliggaren steg för steg](/funktion). Läs mer om [pris 299 kr per projekt och månad](/pris).",
      },
    ],
    faq: [
      {
        q: "Hur ofta kommer Skatteverket på oanmäld kontroll?",
        a: "Skatteverket gör tusentals kontroller varje år och prioriterar branscher med hög risk för svartarbete. Det finns ingen given frekvens – en byggarbetsplats kan få besök både flera gånger per år och inte alls.",
      },
      {
        q: "Vad är kontrollavgiften om personalliggare saknas 2026?",
        a: "Grundavgiften är 12 500 kr om liggaren saknas, plus 2 500 kr per person som arbetar oregistrerad. Vid återkommande kontroll inom ett år dubbleras grundavgiften till 25 000 kr.",
      },
      {
        q: "Vem är ansvarig om en underentreprenör inte är registrerad?",
        a: "Byggherren eller den som tagit över ansvaret via avtal (oftast huvudentreprenören) är ansvarig för att alla på platsen finns i personalliggaren – även underentreprenörer och inhyrd personal.",
      },
      {
        q: "Måste jag kunna visa personalliggaren direkt på plats?",
        a: "Ja. Liggaren ska kunna visas digitalt omedelbart vid kontrollen, exempelvis via mobil eller surfplatta. Det räcker inte att den finns i ett system du måste åka tillbaka till kontoret för att öppna.",
      },
      {
        q: "Hur exporterar jag personalliggaren till Skatteverket?",
        a: "Skatteverket använder ett standardiserat XML-format. En modern personalliggare som Byggliggaren exporterar hela liggaren till det formatet med ett klick, så kontrollanten kan ta med sig filen direkt.",
      },
    ],
  },
  {
    slug: "vad-ar-personalliggare-komplett-guide-2026",
    title: "Vad är en personalliggare? Komplett guide 2026",
    date: "2026-06-07",
    excerpt:
      "En personalliggare är en daglig närvarolista över alla som arbetar på en byggarbetsplats, restaurang eller frisörsalong. Här förklarar vi vad personalliggare är, vem som behöver en och hur den fungerar enligt Skatteverkets krav 2026.",
    keywords: [
      "vad är personalliggare",
      "vad är en personalliggare",
      "personalliggare",
      "personalliggare betyder",
      "personalliggare definition",
      "personalliggare skatteverket",
      "[elektronisk personalliggare](/elektronisk-personalliggare)",
      "digital personalliggare",
      "personalliggare bygg",
      "personalliggare restaurang",
      "personalliggare frisör",
      "hur fungerar personalliggare",
      "vem behöver personalliggare",
      "personalliggare 2026",
    ],
    content: [
      {
        type: "p",
        text: "En personalliggare är en daglig förteckning över alla personer som arbetar på en arbetsplats. Den ska föras elektroniskt, innehålla namn, personnummer och in- och utcheckningstider, och kunna visas upp direkt vid en oanmäld kontroll från Skatteverket. Kravet på personalliggare gäller sedan 2007 i restaurang- och frisörbranschen, och utökades 2016 till byggbranschen, samt 2018 till tvätterier och bilverkstäder.",
      },
      { type: "h2", text: "Vad betyder personalliggare i praktiken?" },
      {
        type: "p",
        text: "I praktiken innebär en personalliggare att varje arbetare checkar in när de börjar arbetsdagen och ut när de slutar. Det görs idag nästan alltid digitalt – via en app, QR-kod eller kortläsare. Syftet är enkelt: att motverka svartarbete, säkerställa att alla på platsen är registrerade hos en arbetsgivare, och ge Skatteverket möjlighet att kontrollera vem som faktiskt arbetar var.",
      },
      { type: "h2", text: "Vem behöver en personalliggare?" },
      {
        type: "p",
        text: "Du behöver en personalliggare om du driver en restaurang, frisörsalong, skönhetssalong, tvätteri, bilverkstad – eller om du är byggherre, huvudentreprenör eller underentreprenör på en byggarbetsplats där byggkostnaden överstiger fyra prisbasbelopp (236 800 kr 2026), om inget annat undantag gäller. På byggprojekt har byggherren huvudansvaret, men ansvaret kan i avtal överlåtas till en totalentreprenör.",
      },
      { type: "h2", text: "Hur fungerar en elektronisk personalliggare?" },
      {
        type: "p",
        text: "En modern personalliggare fungerar via en app eller webbtjänst där projektansvarig skapar ett projekt och får en unik QR-kod. Koden sätts upp vid infarten till byggarbetsplatsen. När arbetare anländer skannar de koden med mobilen, fyller i namn och personnummer, och checkar in. Vid arbetsdagens slut skannar de koden igen för utcheckning. All data sparas elektroniskt i minst två år och kan exporteras till Skatteverkets XML-format vid en kontroll.",
      },
      { type: "h2", text: "Personalliggare bygg – det här gäller 2026" },
      {
        type: "p",
        text: "På en byggarbetsplats ska personalliggaren finnas på plats från första arbetsdagen. Den ska inkludera alla – egna anställda, inhyrd personal, underentreprenörer och deras anställda. Även en ensamentreprenör som arbetar själv ska föra liggare över sin egen närvaro. Se vår sammanfattning av [lagkrav för personalliggare](/krav) och vår guide till [personalliggare bygg](/personalliggare-bygg). Skatteverket gör oanmälda kontroller och kan ta ut en kontrollavgift på 12 500 kr om liggaren saknas, plus 2 500 kr per oregistrerad person.",
      },
      { type: "h2", text: "Vad kostar en personalliggare?" },
      {
        type: "p",
        text: "Priset varierar kraftigt. Traditionella ID06-baserade system med fysiska kort och kortläsare kostar ofta flera tusen kronor per månad och projekt. Moderna app-baserade lösningar utan ID06-kort kostar betydligt mindre – Byggliggaren kostar exempelvis 299 kr per månad och projekt, utan bindningstid och utan hårdvara. För små byggföretag och underentreprenörer är detta ofta den smidigaste vägen att uppfylla lagkravet.",
      },
      { type: "h2", text: "Kom igång med personalliggare på under 5 minuter" },
      {
        type: "p",
        text: "Vill du komma igång direkt? Skapa ett projekt i Byggliggaren, skriv ut QR-koden och sätt upp den vid byggarbetsplatsens infart. Personalen checkar in med mobilen utan att ladda ner någon app. Du som projektansvarig ser närvaron i realtid och kan när som helst exportera personalliggaren till Skatteverkets format. Det är så enkelt en elektronisk personalliggare ska vara 2026. Se även [så fungerar Byggliggaren steg för steg](/funktion). Läs mer om [pris 299 kr per projekt och månad](/pris).",
      },
    ],
    faq: [
      {
        q: "Vad är en personalliggare?",
        a: "En personalliggare är en elektronisk förteckning över alla som arbetar på en byggarbetsplats, restaurang, frisörsalong, tvätteri eller bilverkstad. Den ska föras dagligen och innehålla namn, personnummer och in- och utcheckningstider.",
      },
      {
        q: "Vem behöver föra personalliggare?",
        a: "Byggherrar och entreprenörer på byggprojekt över fyra prisbasbelopp, samt företag inom restaurang, frisör, skönhetsvård, tvätteri och bilverkstad. Även ensamentreprenörer ska registrera sin egen närvaro.",
      },
      {
        q: "Hur länge måste personalliggaren sparas?",
        a: "Personalliggaren ska sparas i minst två år efter att projektet avslutats och kunna visas upp för Skatteverket vid en kontroll.",
      },
      {
        q: "Behöver jag ID06 för att ha en personalliggare som uppfyller Skatteverkets krav?",
        a: "Nej. Skatteverket kräver inte ID06 specifikt – bara att närvaron registreras elektroniskt med namn, personnummer och tider. App-baserade lösningar med QR-kod uppfyller lagkravet.",
      },
      {
        q: "Vad kostar det om jag inte har personalliggare?",
        a: "Skatteverket tar ut en kontrollavgift på 12 500 kr om personalliggare saknas, plus 2 500 kr per person som inte är registrerad. Avgiften kan tas ut vid varje kontrolltillfälle.",
      },
      {
        q: "Kan jag använda mobilen som personalliggare?",
        a: "Ja. En mobiltelefon med en app eller QR-kodlösning räcker för att uppfylla lagkraven på elektronisk personalliggare. Det är ofta snabbare och billigare än fysiska ID06-kort.",
      },
    ],
  },
  {
    slug: "qr-kod-personalliggare-bygg-smidig-incheckning",
    title: "QR-kod personalliggare bygg – så fungerar smidig incheckning på byggarbetsplatsen",
    date: "2026-06-05",
    excerpt:
      "QR-kod personalliggare bygg är det snabbaste sättet att få personal och underentreprenörer att checka in. Här förklarar vi hur digital incheckning via mobil fungerar och varför det slår ID06-kort.",
    keywords: [
      "qr kod personalliggare",
      "personalliggare qr kod",
      "incheckning byggarbetsplats",
      "digital incheckning bygg",
      "personalliggare app bygg",
      "mobil incheckning bygg",
      "personalliggare utan kort",
      "närvaroregistrering bygg",
      "byggarbetsplats närvaro",
      "personalliggare bygg smidig",
      "elektronisk incheckning bygg",
      "byggliggare qr kod",
      "personalliggare system bygg",
      "checka in byggarbetsplats",
    ],
    content: [
      {
        type: "p",
        text: "Att få personal att checka in på byggarbetsplatsen ska inte vara krångligt. Med en QR-kod personalliggare bygg räcker det att arbetarna skannar en kod med mobilen – ingen app att ladda ner, inget ID06-kort att hämta ut, inga köer vid läsaren. I den här guiden går vi igenom hur digital incheckning via QR-kod fungerar, varför det är smidigare än traditionella system och hur du kommer igång på några minuter.",
      },
      { type: "h2", text: "Hur fungerar QR-kod personalliggare på byggarbetsplatsen?" },
      {
        type: "p",
        text: "Processen är enkel: projektansvariga skapar en unik QR-kod i systemet, skriver ut den och sätter upp den vid infarten eller porten. När en arbetare kommer till platsen öppnar de kameran på mobilen, skannar koden och fyller i sina uppgifter – namn, personnummer och företag. Incheckningen är klar på under tio sekunder. Vid utcheckning skannar de samma kod igen eller checkar ut via en länk.",
      },
      { type: "h2", text: "Varför QR-kod slår ID06-kort och läsare" },
      {
        type: "p",
        text: "ID06-system kräver att varje arbetare har ett fysiskt kort, att byggarbetsplatsen har en läsare och att någon ansvarar för att korten fungerar. Kort glöms hemma, läsare krånglar och nya underentreprenörer måste vänta på att få sina kort utskrivna. Med QR-kod personalliggare bygg slipper du allt det. Underentreprenörer kan checka in direkt vid ankomst, även om de aldrig varit på platsen förut. Det sparar tid, administration och irritation för både dig och personalen.",
      },
      { type: "h2", text: "Så här ser en dag ut med digital incheckning på byggarbetsplatsen" },
      {
        type: "p",
        text: "På morgonen kommer teamet till platsen, skannar QR-koden vid dörren och checkar in. Förmannen ser i realtid vilka som är på plats och när de kom. Vid lunch checkar några ut och tillbaka in. På eftermiddagen anländer en underentreprenör för första gången, skannar koden, fyller i sina uppgifter och är registrerad direkt. När dagen är slut checkar alla ut. Som projektansvarig har du en komplett personalliggare med tider, namn och företag – redo att exporteras till Skatteverket vid en kontroll.",
      },
      { type: "h2", text: "Säkerhet och lagkrav vid QR-kod incheckning" },
      {
        type: "p",
        text: "En vanlig fråga är om QR-kod personalliggare verkligen räcker för att möta Skatteverkets krav. Svaret är ja – se vår genomgång av [regler kring personalliggare](/krav). Lagen kräver att närvaron registreras elektroniskt med namn, personnummer och tider – inte att det görs via ett specifikt system eller med fysiska kort. QR-kod incheckning uppfyller alla krav så länge uppgifterna sparas säkert och kan visas upp vid en oanmäld kontroll. Byggliggaren sparar dessutom data i två år och exporterar direkt till Skatteverkets XML-format. Se hela [vår lösning för personalliggare på bygget](/personalliggare-bygg).",
      },
      { type: "h2", text: "Kom igång med QR-kod personalliggare idag" },
      {
        type: "p",
        text: "Med Byggliggaren skapar du ett projekt på under en minut, får en unik QR-kod och kan skriva ut den direkt. Sätt upp den vid infarten och låt personalen checka in med mobilen. Kostnaden är 299 kr per månad och projekt – inga kort, inga läsare, ingen bindningstid. Det är den snabbaste vägen till en kravuppfyllande digital personalliggare på din byggarbetsplats. Se även [så fungerar Byggliggaren steg för steg](/funktion). Läs mer om [pris 299 kr per projekt och månad](/pris).",
      },
    ],
    faq: [
      {
        q: "Krävs det en app för att checka in via QR-kod?",
        a: "Nej. Arbetaren öppnar bara kameran på sin mobil, skannar QR-koden och fyller i sina uppgifter i webbläsaren. Ingen app behöver laddas ner.",
      },
      {
        q: "Uppfyller en QR-kod personalliggare Skatteverkets krav?",
        a: "Ja. Skatteverket godkänner inte enskilda system, men kräver att närvaron registreras elektroniskt med namn, personnummer och tider – inte att det görs med ett specifikt system eller ID06-kort.",
      },
      {
        q: "Hur fungerar det om underentreprenörer kommer för första gången?",
        a: "De skannar QR-koden och fyller i sina uppgifter direkt på plats. Ingen förregistrering eller utskick av kort behövs.",
      },
      {
        q: "Vad händer om mobilen inte har täckning?",
        a: "Inchecknings­data kan sparas lokalt och synkas när uppkopplingen återkommer, så registreringen tappas inte.",
      },
    ],
  },
  {
    slug: "personalliggare-app-bygg-utan-id06-2026",
    title: "Personalliggare-app bygg utan ID06 (2026)",
    date: "2026-06-03",
    updatedAt: "2026-09-26",
    excerpt:
      "Slipp ID06-kort och kortläsare: personalen checkar in med mobilen via QR-kod. Uppfyller Skatteverkets krav. 299 kr/mån per projekt, igång på 5 minuter.",
    keywords: [
      "personalliggare app bygg",
      "personalliggare bygg app",
      "digital personalliggare bygg",
      "mobil personalliggare",
      "[elektronisk personalliggare](/elektronisk-personalliggare) bygg",
      "personalliggare bygg pris",
      "bästa personalliggaren bygg",
      "personalliggare små byggföretag",
      "personalliggare för entreprenörer",
      "personalliggare utan ID06",
      "system för personalliggare bygg",
      "kan man använda mobilen som personalliggare",
      "skatteverket personalliggare bygg",
      "incheckning byggarbetsplats",
      "närvaroregistrering bygg",
      "byggliggare",
    ],
    content: [
      {
        type: "p",
        text: "En personalliggare bygg app låter personalen checka in med mobilen utan ID06-kort eller kortläsare. Många små entreprenörer tror att ett ID06-system krävs för att uppfylla reglerna, men Skatteverket kräver inte ett visst varumärke eller en viss teknik. Här jämför vi vad en digital personalliggare för bygg ska klara, vad den kostar och när den krävs.",
      },
      { type: "h2", text: "När krävs personalliggare på ett bygge?" },
      {
        type: "p",
        text: "Personalliggare krävs normalt när byggverksamheten omfattas av reglerna och den sammanlagda kostnaden överstiger fyra prisbasbelopp, vilket är 236 800 kronor under 2026. Arbeten där en fysisk person bygger för privat bruk är normalt undantagna. Läs hela genomgången av [Skatteverkets krav på personalliggare](/krav).",
      },
      { type: "h2", text: "Vad kräver Skatteverket egentligen?" },
      {
        type: "p",
        text: "Skatteverket kräver att alla som arbetar på byggarbetsplatsen registreras dagligen med namn, personnummer och tider för in- och utcheckning. Uppgifterna ska vara elektroniska, kunna visas upp vid oanmäld kontroll och sparas i två år. Lagen säger inget om vilket system du måste använda – bara att informationen ska finnas och vara korrekt. Vi har sammanfattat [Skatteverkets krav på personalliggare](/krav) på en egen sida.",
      },
      { type: "h2", text: "Mobil personalliggare – kan man använda telefonen?" },
      {
        type: "p",
        text: "Ja. Med en mobil personalliggare checkar varje arbetare in och ut direkt i telefonens webbläsare, exempelvis via en QR-kod på byggarbetsplatsen. Det kräver ingen särskild kortläsare och fungerar för både egenföretagare och team med underentreprenörer.",
      },
      { type: "h2", text: "Digital personalliggare bygg – funktioner att jämföra" },
      {
        type: "p",
        text: "En bra digital personalliggare för bygg ska vara enkel att starta, hantera underentreprenörer, visa närvaron direkt vid kontroll och erbjuda tydlig export och prissättning. Kontrollera också hur lösningen hanterar svag mobiltäckning och hur länge uppgifterna sparas.",
      },
      { type: "h2", text: "Personalliggare bygg pris – vad är rimligt?" },
      {
        type: "p",
        text: "Traditionella ID06-lösningar kan kosta flera tusen kronor per månad när du räknar in kort, läsare och systemavgifter. För små byggföretag och entreprenörer är det ofta överdrivet. Byggliggaren är en [personalliggare för bygg- och anläggningsbranschen](/personalliggare-bygg) som kostar 299 kr per månad och projekt – inga kort, ingen hårdvara, ingen bindningstid. Det räcker för att uppfylla Skatteverkets krav på personalliggare bygg.",
      },
      { type: "h2", text: "App utan ID06 vs ID06-system – ärlig jämförelse" },
      {
        type: "p",
        text: "ID06 är branschstandard på stora byggen och ställs ibland som krav i upphandlingar. Men för det juridiska kravet på personalliggare räcker det med en elektronisk registrering som uppfyller Skatteverkets lagkrav. Skillnaden i praktiken: ett ID06-system innebär kortbeställning, läsare, administration och flera tusen kronor per månad. En personalliggare-app som Byggliggaren ger dig samma lagstiftade registrering – namn, personnummer, tider, elektroniskt sparad i två år – direkt i telefonen från 299 kr per månad och projekt. Om en beställare uttryckligen kräver ID06-kort ska du följa det, men för de allra flesta små och medelstora projekt är appen ett fullgott och billigare alternativ.",
      },
      { type: "h2", text: "Checklista: uppfyller din lösning lagkraven?" },
      {
        type: "p",
        text: "1) Daglig registrering av alla på plats – inklusive underentreprenörer och inhyrd personal. 2) Uppgifter om namn, personnummer och arbetsgivare. 3) Registrerade tider för in- och utcheckning. 4) Elektronisk lagring i minst två år. 5) Liggaren ska kunna visas upp omedelbart vid oanmält besök från Skatteverket. 6) Byggherren ansvarar – delegera ansvaret skriftligt om en entreprenör driver liggaren. Alla sex punkter täcks av en digital personalliggare i mobilen.",
      },
      { type: "h2", text: "Så checkar personalen in med QR-kod" },
      {
        type: "p",
        text: "Du skriver ut en QR-kod på vanligt A4-papper och sätter upp den vid infarten. Arbetaren skannar koden med telefonens kamera, fyller i namn, personnummer och företag – och är registrerad. Vid utcheckning skannar hen koden igen. Ingen app behöver laddas ner av arbetaren, inga inlogg delas ut och inga kort skickas med posten. Du ser i realtid vem som är på plats och kan ta fram hela liggaren på sekunder om Skatteverket kommer på oanmält besök.",
      },
      { type: "h2", text: "Koppling till bokföring – Fortnox och Bokio" },
      {
        type: "p",
        text: "Byggliggaren har integrationer mot Fortnox och Bokio, så abonnemang och kunduppgifter flyter in i bokföringen utan dubbelregistrering. För dig som byggföretagare betyder det en papperslös kedja: personalen checkar in via QR, du fakturerar och bokför i samma flöde. Det sparar administrationstid varje månad.",
      },
      { type: "h2", text: "Vanliga missuppfattningar om personalliggare utan ID06" },
      {
        type: "p",
        text: "Många tror att lagen kräver ID06 – det gör den inte. Andra tror att en app-lösning inte duger vid kontroll – fel, lagen kräver att uppgifterna är elektroniska och tillgängliga, inte en viss teknik. En tredje missuppfattning är att systemet måste köras av byggherren själv – ansvaret kan delegeras till entreprenören, men skriftligt. Slutligen: kontrollavgiften vid bruten lag är betydligt dyrare än ett års abonnemang, så ekonomin talar tydligt för att ordna liggaren direkt.",
      },
      { type: "h2", text: "Underentreprenörer och inhyrd personal" },
      {
        type: "p",
        text: "Det vanligaste felet vid Skatteverkets kontroller är att underentreprenörernas personal saknas i liggaren. Med en app utan ID06 behöver underentreprenören inte beställa kort eller installera något: deras personal skannar samma QR-kod, anger sin arbetsgivare och syns direkt i närvarovyn. Du ser vilka företag som är på plats och kan exportera liggaren per företag om kontrollanten frågar.",
      },
      { type: "h2", text: "Dålig mobiltäckning på bygget?" },
      {
        type: "p",
        text: "Källare, schakt och landsbygd har ofta svag täckning. Byggliggaren sparar in- och utcheckningar i telefonen när uppkopplingen saknas och skickar dem automatiskt när den kommer tillbaka – med den tid då personen faktiskt checkade in. Liggaren blir därför korrekt även där nätet är ojämnt.",
      },
      { type: "h2", text: "Vad kostar det att inte ha en personalliggare?" },
      {
        type: "p",
        text: "Saknas liggare eller är den ofullständig vid ett oanmält besök kan Skatteverket ta ut kontrollavgift: 12 500 kr per kontrolltillfälle och 2 500 kr för varje person som arbetar men inte är registrerad. Fem oregistrerade personer ger alltså 25 000 kr – ungefär sju års abonnemang för ett projekt i Byggliggaren.",
      },
      { type: "h2", text: "Vem passar en app utan ID06 för?" },
      {
        type: "p",
        text: "Appen passar särskilt enskilda firmor och små byggföretag med 1–30 personer, ROT-entreprenörer, hantverkare som elektriker och VVS-montörer samt mark- och anläggningsföretag med många korta projekt. Där betalar du bara för de projekt som pågår, utan kort, läsare eller bindningstid. Kräver en stor beställare ID06-kort på ett visst projekt kan du följa det kravet där och ändå använda appen på övriga jobb.",
      },
      { type: "h2", text: "Kom igång på 5 minuter" },
      {
        type: "p",
        text: "Skapa ett projekt, skriv ut QR-koden och sätt upp den vid infarten till byggarbetsplatsen. Personalen skannar och checkar in – klart. Du som projektansvarig ser närvaron i realtid, kan lägga till underentreprenörer och ta fram hela personalliggaren vid en kontroll. Se även [Skatteverkets information om personalliggare i byggbranschen](https://www.skatteverket.se/foretag/arbetsgivare/personalliggare/personalliggarebyggbranschen.4.3810a01c150939e893f19c.html). Se även [så fungerar Byggliggaren steg för steg](/funktion). Läs mer om [pris 299 kr per projekt och månad](/pris).",
      },
    ],
    faq: [
      {
        q: "Är ID06 ett krav för personalliggare bygg?",
        a: "Nej. Skatteverket kräver elektronisk registrering med namn, personnummer och tider – inte ett specifikt system. Lösningar utan ID06-kort uppfyller också lagkravet.",
      },
      {
        q: "Vad kostar en personalliggare app utan ID06?",
        a: "Moderna app-lösningar utan ID06-kort kostar från cirka 299 kr per månad och projekt, mot flera tusen kronor för traditionella ID06-system med kort och läsare.",
      },
      {
        q: "Fungerar en app-baserad personalliggare offline?",
        a: "Byggliggaren sparar incheckningar i telefonen när uppkopplingen saknas och skickar dem automatiskt med rätt tid när nätet är tillbaka. Kontrollera hur andra leverantörer hanterar detta.",
      },
      {
        q: "När krävs personalliggare på ett bygge 2026?",
        a: "Normalt när reglerna gäller och den sammanlagda byggkostnaden överstiger fyra prisbasbelopp, 236 800 kronor år 2026. Undantag finns bland annat för vissa privata byggen.",
      },
      {
        q: "Duger en personalliggare-app vid Skatteverkets kontroll?",
        a: "Ja, så länge lösningen registrerar namn, personnummer, arbetsgivare och tider elektroniskt, sparar uppgifterna i två år och kan visa liggaren direkt på plats. Byggliggaren uppfyller samtliga krav.",
      },
      {
        q: "Behöver arbetarna ladda ner en app?",
        a: "Nej. Arbetaren skannar en QR-kod vid infarten och checkar in direkt i telefonens webbläsare – ingen nedladdning, inga inlogg och inga fysiska kort.",
      },
      {
        q: "Kan personalliggaren kopplas till Fortnox eller Bokio?",
        a: "Ja. Byggliggaren har integrationer mot både Fortnox och Bokio så att kund- och abonnemangsuppgifter flödar in i bokföringen automatiskt.",
      },
    ],
  },
  {
    slug: "varfor-behovs-elektronisk-personalliggare-bygg",
    title: "Varför behövs elektronisk personalliggare inom bygg?",
    date: "2026-05-27",
    excerpt:
      "Elektronisk personalliggare är ett lagkrav på svenska byggarbetsplatser. Här förklarar vi varför den behövs, vem som har ansvaret och hur en smart digital lösning underlättar vardagen.",
    keywords: [
      "elektronisk personalliggare",
      "digital personalliggare",
      "personalliggare bygg",
      "personalliggare skatteverket krav",
      "byggherre personalliggare",
      "personalliggare entreprenör",
      "svartarbete bygg",
      "personalliggare app",
      "personalliggare byggbranschen",
      "byggliggare",
    ],
    content: [
      {
        type: "p",
        text: "På svenska byggarbetsplatser är elektronisk personalliggare ett lagkrav på de flesta projekt. Läs mer om [vad lagen säger om personalliggare](/krav). Syftet med reglerna är att skapa tydlig kontroll över vilka som befinner sig på arbetsplatsen, stärka ordning och säkerhet samt motverka svartarbete och osund konkurrens inom byggbranschen.",
      },
      {
        type: "p",
        text: "Byggherren har huvudansvaret för att personalliggaren finns på plats, men ansvaret kan i praktiken överlåtas till en entreprenör som driver projektet.",
      },
      { type: "h2", text: "Vem ska registreras?" },
      {
        type: "p",
        text: "Alla som arbetar på byggarbetsplatsen, inklusive anställda, underentreprenörer och inhyrd personal, ska registrera sin närvaro dagligen. En elektronisk lösning gör detta smidigt genom in- och utcheckning via mobil, app eller kort, samtidigt som uppgifterna uppdateras i realtid och blir enkla att ta fram vid en kontroll från Skatteverket.",
      },
      { type: "h2", text: "Det behöver inte vara dyrt eller komplext" },
      {
        type: "p",
        text: "En elektronisk personalliggare behöver inte, som många tror, vara komplex och dyr. Med smarta och användarvänliga lösningar kan både små och stora byggföretag komma igång snabbt – se [vår digitala personalliggare för byggarbetsplatser](/personalliggare-bygg).",
      },
      {
        type: "p",
        text: "Läs mer på Byggliggaren.com. Se även [så fungerar Byggliggaren steg för steg](/funktion). Läs mer om [pris 299 kr per projekt och månad](/pris).",
      },
    ],
    faq: [
      {
        q: "Vem har ansvar för personalliggaren på en byggarbetsplats?",
        a: "Byggherren har huvudansvaret enligt lag, men ansvaret kan i avtal överlåtas till en totalentreprenör som driver projektet.",
      },
      {
        q: "Vilka ska registreras i den elektroniska personalliggaren?",
        a: "Alla som arbetar på byggarbetsplatsen – egna anställda, inhyrd personal, underentreprenörer och deras anställda. Även en ensamentreprenör ska registrera sin egen närvaro.",
      },
      {
        q: "Vad är syftet med kravet på elektronisk personalliggare?",
        a: "Att motverka svartarbete, säkerställa ordning och säkerhet på byggarbetsplatsen och stärka konkurrensen mellan seriösa byggföretag.",
      },
    ],
  },
  {
    slug: "personalliggare-i-bygg-vad-galler",
    title: "Personalliggare i bygg – vad gäller?",
    date: "2026-05-26",
    excerpt:
      "Personalliggare i bygg är ett lagkrav i de flesta projekt. Här reder vi ut vad som gäller, vanliga fel och hur du undviker kontrollavgifter från Skatteverket.",
    keywords: [
      "personalliggare i bygg",
      "personalliggare bygg",
      "elektronisk personalliggare",
      "digital personalliggare",
      "personalliggare skatteverket krav",
      "kontrollavgift personalliggare",
      "behöver jag personalliggare",
      "byggarbetsplats personalliggare",
      "personalliggare byggbranschen",
    ],
    content: [
      {
        type: "p",
        text: "I byggbranschen är [personalliggare bygg](/personalliggare-bygg) ett lagkrav i de flesta bygg-, rivnings- och markprojekt. Syftet är att säkerställa att alla som arbetar på en byggarbetsplats är registrerade och att minska risken för svartarbete. Här sammanfattar vi [krav på personalliggare 2026](/krav).",
      },
      {
        type: "p",
        text: "Du behöver i regel en personalliggare så snart arbete pågår på en byggarbetsplats, oavsett om du är huvudentreprenör eller underentreprenör. Alla som är på plats ska checkas in och ut med namn och tid, och uppgifterna ska kunna visas upp vid kontroll.",
      },
      {
        type: "p",
        text: "Kravet gäller enligt Skatteverket, och brister kan leda till kontrollavgifter.",
      },
      { type: "h2", text: "Vanliga fel att undvika" },
      {
        type: "p",
        text: "Vanliga fel är att personal glömmer att registrera sig eller att underentreprenörer inte loggas korrekt. Därför är det viktigt att ha ett smidigt system som alla faktiskt använder.",
      },
      { type: "h2", text: "Testa om du behöver personalliggare" },
      {
        type: "p",
        text: "För att snabbt förstå om ditt projekt omfattas och undvika fel kan du använda Byggliggaren, som hjälper dig testa om du behöver personalliggare och säkerställa att du uppfyller kraven. Se även [så fungerar Byggliggaren steg för steg](/funktion). Läs mer om [pris 299 kr per projekt och månad](/pris).",
      },
    ],
    faq: [
      {
        q: "När behöver jag personalliggare i bygg?",
        a: "Personalliggare krävs normalt på byggarbetsplatser där den sammanlagda byggkostnaden överstiger fyra prisbasbelopp (236 800 kr 2026), från första arbetsdagen. Särskilda undantag kan gälla.",
      },
      {
        q: "Vad är de vanligaste felen som leder till kontrollavgift?",
        a: "Att liggaren saknas vid kontroll, att underentreprenörer inte loggas, eller att personal glömmer checka in. Använd ett system som alla faktiskt använder dagligen.",
      },
      {
        q: "Hur stor är kontrollavgiften om personalliggare saknas?",
        a: "Skatteverket tar ut 12 500 kr i grundavgift plus 2 500 kr per person som inte är registrerad, vid varje kontrolltillfälle.",
      },
    ],
  },
  {
    slug: "id06-inget-krav-for-personalliggare",
    title: "ID06 är inget krav – så uppfyller du Skatteverkets krav på personalliggare",
    date: "2026-05-24",
    excerpt:
      "ID06 är inget lagkrav för personalliggare bygg. Vi reder ut personalliggare Skatteverket krav, kontrollavgift personalliggare och hur du håller låg personalliggare kostnad på byggarbetsplatsen.",
    keywords: [
      "personalliggare skatteverket krav",
      "ID06 personalliggare",
      "personalliggare utan ID06",
      "[elektronisk personalliggare](/elektronisk-personalliggare)",
      "digital personalliggare",
      "kontrollavgift personalliggare",
      "personalliggare kostnad",
      "billig personalliggare bygg",
      "personalliggare app",
      "personalliggare byggbranschen",
    ],
    content: [
      {
        type: "p",
        text: "Många tror att ID06 är ett krav för att ha en personalliggare som uppfyller Skatteverkets krav, främst eftersom stora byggarbetsplatser och många entreprenörer använder systemet. Det har nästan blivit synonymt med digital personalliggare i byggbranschen.",
      },
      {
        type: "p",
        text: "Men Skatteverket kräver egentligen inte ID06 i sig, utan att personalliggaren uppfyller reglerna kring registrering och närvaro. Se vår sammanfattning av [lagkrav för personalliggare](/krav). Därför finns det idag flera enklare och billigare digitala lösningar som uppfyller personalliggare Skatteverket krav utan dyra kort, läsare eller abonnemang.",
      },
      { type: "h2", text: "Vad säger personalliggare Skatteverket krav egentligen?" },
      {
        type: "p",
        text: "Lagen om elektronisk personalliggare gäller på byggarbetsplatser där den sammanlagda byggkostnaden överstiger fyra prisbasbelopp. Kravet är att alla som arbetar på platsen registreras dagligen med namn, personnummer och tider – inte att registreringen sker via ett specifikt system som ID06.",
      },
      { type: "h2", text: "Kontrollavgift personalliggare – vad kostar det att slarva?" },
      {
        type: "p",
        text: "Vid ett oanmält kontrollbesök tar Skatteverket ut en kontrollavgift personalliggare direkt på plats om liggaren saknas, är ofullständig eller inte är elektronisk. Avgiften gäller per kontrolltillfälle och kan snabbt bli betydligt dyrare än en hel årsavgift för en digital personalliggare.",
      },
      { type: "h2", text: "Personalliggare kostnad utan ID06" },
      {
        type: "p",
        text: "Den största fördelen med att välja en personalliggare app utan ID06 är priset. Du slipper kortavgifter, läsare och bindningstid. [Byggliggaren för byggprojekt](/personalliggare-bygg) kostar 299 kr per månad och projekt och hjälper små entreprenörer att möta Skatteverkets krav på personalliggare på ett smidigt sätt – utan onödig administration och med ett system som fungerar även för mindre team. Se även [så fungerar Byggliggaren steg för steg](/funktion). Läs mer om [pris 299 kr per projekt och månad](/pris).",
      },
    ],
    faq: [
      {
        q: "Måste jag använda ID06 för att möta Skatteverkets krav?",
        a: "Nej. ID06 är ett branschsystem, inte ett lagkrav. Skatteverket kräver endast att närvaron registreras elektroniskt med namn, personnummer och tider.",
      },
      {
        q: "Hur stor är kontrollavgiften vid bristfällig personalliggare?",
        a: "12 500 kr per kontrolltillfälle plus 2 500 kr per oregistrerad person – ofta dyrare än ett helt års abonnemang på en digital personalliggare.",
      },
      {
        q: "Vad kostar en personalliggare utan ID06?",
        a: "Byggliggaren kostar 299 kr per månad och projekt utan bindningstid och hårdvara, mot flera tusen kronor per månad för traditionella ID06-lösningar.",
      },
    ],
  },
  {
    slug: "nya-krav-byggliggare-personalliggare-2027",
    title: "Personalliggare nya krav 2027 – så påverkar de skärpta kraven din byggarbetsplats",
    date: "2026-05-20",
    excerpt:
      "Från 1 januari 2027 väntar skärpta krav personalliggare 2027. Här är vad personalliggare nya krav 2027 betyder för byggherrar, entreprenörer och personalliggare kostnad.",
    keywords: [
      "personalliggare nya krav 2027",
      "skärpt krav personalliggare 2027",
      "personalliggare skatteverket krav",
      "kontrollavgift personalliggare",
      "personalliggare kostnad",
      "elektronisk personalliggare",
      "digital personalliggare",
      "byggherre personalliggare",
      "huvudentreprenör personalliggare",
      "personalliggare byggbranschen",
    ],
    content: [
      {
        type: "p",
        text: "Från den 1 januari 2027 föreslås skärpta krav personalliggare 2027 på svenska byggarbetsplatser. De nya reglerna ska ge Skatteverket bättre kontroll och motverka svartarbete i byggbranschen. Se nuvarande [Skatteverkets krav på personalliggare](/krav) för att jämföra med de skärpta reglerna.",
      },
      { type: "h2", text: "Vad innebär personalliggare nya krav 2027?" },
      {
        type: "p",
        text: "För företag innebär förslaget bland annat tydligare krav på registrering av personal, identifiering av arbetsgivare och ökad användning av digital personalliggare i byggbranschen. Byggherren får ett utökat ansvar för att en elektronisk personalliggare finns på plats från första arbetsdagen.",
      },
      { type: "h2", text: "Skärpt krav personalliggare 2027 – högre kontrollavgift" },
      {
        type: "p",
        text: "Med de skärpta reglerna förväntas också höjda nivåer för kontrollavgift personalliggare vid bristande efterlevnad. Det gör skillnaden mellan att ha en fungerande personalliggare app och att ligga efter ännu dyrare än idag.",
      },
      { type: "h2", text: "Förbered dig redan nu – håll personalliggare kostnad nere" },
      {
        type: "p",
        text: "För byggherrar, totalentreprenörer och underentreprenörer blir det viktigt att använda ett system för byggliggare som uppfyller personalliggare Skatteverket krav både idag och inför 2027. [Vår digitala personalliggare för byggarbetsplatser](/personalliggare-bygg) erbjuder en smidig och prisvärd elektronisk personalliggare som hjälper företag att uppfylla kraven från Skatteverket – utan ID06-kort, utan bindningstid och med transparent personalliggare kostnad. Se även [så fungerar Byggliggaren steg för steg](/funktion). Läs mer om [pris 299 kr per projekt och månad](/pris).",
      },
    ],
    faq: [
      {
        q: "Vad ändras med personalliggare nya krav 2027?",
        a: "Förslaget innebär tydligare krav på registrering av personal och arbetsgivare, utökat byggherreansvar från första arbetsdagen, och högre kontrollavgifter vid brister.",
      },
      {
        q: "När träder de nya kraven i kraft?",
        a: "De skärpta kraven på personalliggare föreslås träda i kraft den 1 januari 2027.",
      },
      {
        q: "Hur förbereder jag mig som byggherre eller entreprenör?",
        a: "Välj ett digitalt system som redan idag uppfyller Skatteverkets krav, har låga driftskostnader och kan skalas till fler projekt utan bindningstid.",
      },
    ],
  },

  // === Auto-generated FAQ blog series (April–July 2026) ===
  { slug: `vad-ar-personalliggare-byggbranschen`, title: `Vad är en personalliggare i byggbranschen?`, date: `2026-04-19`, updatedAt: `2026-04-19`, excerpt: `Personalliggare i byggbranschen är en daglig närvarolista som Skatteverket kräver på byggarbetsplatser. Så fungerar den – och när du måste ha den.`, keywords: [`personalliggare byggbranschen`, `personalliggare`, `personalliggare bygg`, `Byggliggaren`, `digital personalliggare`, `Skatteverket personalliggare`], content: [{ type: `p`, text: `Personalliggare i byggbranschen är en daglig närvarolista som Skatteverket kräver på byggarbetsplatser. Så fungerar den – och när du måste ha den. I den här artikeln går vi igenom svaret i detalj – och kopplar det till [Skatteverkets krav på personalliggare](/krav) och hur en modern [digital personalliggare](/digital-personalliggare) förenklar vardagen på bygget.` }, { type: `h2`, text: `Kort svar` }, { type: `p`, text: `Personalliggare i byggbranschen är en daglig närvarolista som Skatteverket kräver på byggarbetsplatser. Så fungerar den – och när du måste ha den.` }, { type: `h2`, text: `Vad säger reglerna?` }, { type: `p`, text: `Skatteverket kräver personalliggare på byggarbetsplatser där den sammanlagda byggkostnaden överstiger fyra prisbasbelopp (ca 240 000 kr under 2026). Kravet gäller från byggstart till slutbesiktning – oavsett om det är nybyggnation, renovering, [ROT-arbete](/personalliggare-rot-id06) eller [mark- och anläggningsarbete](/personalliggare-mark-anlaggning). Läs mer under [personalliggare bygg](/personalliggare-bygg).` }, { type: `h2`, text: `Så gör du i praktiken` }, { type: `p`, text: `Med en [digital personalliggare](/digital-personalliggare) som Byggliggaren skapar du ett projekt, sätter upp en QR-kod vid ingången och låter personal och underentreprenörer checka in via mobilen. Uppgifterna arkiveras automatiskt i två år – vilket är minimikravet från Skatteverket. Det kostar [299 kr per projekt och månad](/pris) utan bindningstid, och både [webb och app](/personalliggare-app) ingår.` }, { type: `h2`, text: `Varför Byggliggaren?` }, { type: `p`, text: `Byggliggaren är byggd för att vara enkel: inga ID06-brickor behövs, inga installationer i grindar, ingen utbildning krävs. Se hur vi står oss i vår [jämförelse av personalliggare](/jamfor), eller testa direkt i [funktionsöversikten](/funktion). Är du osäker på om ditt projekt kräver personalliggare kan du använda [vår guide](/behover-jag-personalliggare).` }], faq: [{ q: `Vad är en personalliggare i byggbranschen?`, a: `Personalliggare i byggbranschen är en daglig närvarolista som Skatteverket kräver på byggarbetsplatser. Så fungerar den – och när du måste ha den.` }, { q: `Vad kostar en digital personalliggare?`, a: `Byggliggaren kostar 299 kr/månad per projekt utan bindningstid. Både webbversion och mobilapp ingår, liksom automatisk arkivering i minst två år.` }, { q: `Behöver jag ID06 för att uppfylla Skatteverkets krav?`, a: `Nej. ID06 är en branschstandard, inte ett lagkrav. En digital personalliggare med namn, personnummer, arbetsgivare och tider räcker för att klara Skatteverkets kontroll.` }, { q: `Hur länge måste personalliggaren sparas?`, a: `Minst två år efter att byggprojektet är slutfört. Med en digital personalliggare sker arkiveringen automatiskt.` }] },
  { slug: `ar-personalliggare-obligatoriskt-bygg`, title: `Är personalliggare obligatoriskt för bygg?`, date: `2026-04-21`, updatedAt: `2026-04-21`, excerpt: `Ja – personalliggare är obligatorisk på byggarbetsplatser där kostnaden överstiger fyra prisbasbelopp. Vi förklarar exakt vad som gäller 2026.`, keywords: [`personalliggare obligatoriskt bygg`, `personalliggare`, `personalliggare bygg`, `Byggliggaren`, `digital personalliggare`, `Skatteverket personalliggare`], content: [{ type: `p`, text: `Ja – personalliggare är obligatorisk på byggarbetsplatser där kostnaden överstiger fyra prisbasbelopp. Vi förklarar exakt vad som gäller 2026. I den här artikeln går vi igenom svaret i detalj – och kopplar det till [Skatteverkets krav på personalliggare](/krav) och hur en modern [digital personalliggare](/digital-personalliggare) förenklar vardagen på bygget.` }, { type: `h2`, text: `Kort svar` }, { type: `p`, text: `Ja – personalliggare är obligatorisk på byggarbetsplatser där kostnaden överstiger fyra prisbasbelopp. Vi förklarar exakt vad som gäller 2026.` }, { type: `h2`, text: `Vad säger reglerna?` }, { type: `p`, text: `Skatteverket kräver personalliggare på byggarbetsplatser där den sammanlagda byggkostnaden överstiger fyra prisbasbelopp (ca 240 000 kr under 2026). Kravet gäller från byggstart till slutbesiktning – oavsett om det är nybyggnation, renovering, [ROT-arbete](/personalliggare-rot-id06) eller [mark- och anläggningsarbete](/personalliggare-mark-anlaggning). Läs mer under [personalliggare bygg](/personalliggare-bygg).` }, { type: `h2`, text: `Så gör du i praktiken` }, { type: `p`, text: `Med en [digital personalliggare](/digital-personalliggare) som Byggliggaren skapar du ett projekt, sätter upp en QR-kod vid ingången och låter personal och underentreprenörer checka in via mobilen. Uppgifterna arkiveras automatiskt i två år – vilket är minimikravet från Skatteverket. Det kostar [299 kr per projekt och månad](/pris) utan bindningstid, och både [webb och app](/personalliggare-app) ingår.` }, { type: `h2`, text: `Varför Byggliggaren?` }, { type: `p`, text: `Byggliggaren är byggd för att vara enkel: inga ID06-brickor behövs, inga installationer i grindar, ingen utbildning krävs. Se hur vi står oss i vår [jämförelse av personalliggare](/jamfor), eller testa direkt i [funktionsöversikten](/funktion). Är du osäker på om ditt projekt kräver personalliggare kan du använda [vår guide](/behover-jag-personalliggare).` }], faq: [{ q: `Är personalliggare obligatoriskt för bygg?`, a: `Ja – personalliggare är obligatorisk på byggarbetsplatser där kostnaden överstiger fyra prisbasbelopp. Vi förklarar exakt vad som gäller 2026.` }, { q: `Vad kostar en digital personalliggare?`, a: `Byggliggaren kostar 299 kr/månad per projekt utan bindningstid. Både webbversion och mobilapp ingår, liksom automatisk arkivering i minst två år.` }, { q: `Behöver jag ID06 för att uppfylla Skatteverkets krav?`, a: `Nej. ID06 är en branschstandard, inte ett lagkrav. En digital personalliggare med namn, personnummer, arbetsgivare och tider räcker för att klara Skatteverkets kontroll.` }, { q: `Hur länge måste personalliggaren sparas?`, a: `Minst två år efter att byggprojektet är slutfört. Med en digital personalliggare sker arkiveringen automatiskt.` }] },
  { slug: `nar-maste-man-ha-personalliggare-byggarbetsplats`, title: `När måste man ha personalliggare på en byggarbetsplats?`, date: `2026-04-22`, updatedAt: `2026-04-22`, excerpt: `Personalliggare krävs så snart byggkostnaden överstiger fyra prisbasbelopp (ca 240 000 kr). Så räknar du – och så vet du när kravet slår in.`, keywords: [`när måste man ha personalliggare`, `personalliggare`, `personalliggare bygg`, `Byggliggaren`, `digital personalliggare`, `Skatteverket personalliggare`], content: [{ type: `p`, text: `Personalliggare krävs så snart byggkostnaden överstiger fyra prisbasbelopp (ca 240 000 kr). Så räknar du – och så vet du när kravet slår in. I den här artikeln går vi igenom svaret i detalj – och kopplar det till [Skatteverkets krav på personalliggare](/krav) och hur en modern [digital personalliggare](/digital-personalliggare) förenklar vardagen på bygget.` }, { type: `h2`, text: `Kort svar` }, { type: `p`, text: `Personalliggare krävs så snart byggkostnaden överstiger fyra prisbasbelopp (ca 240 000 kr). Så räknar du – och så vet du när kravet slår in.` }, { type: `h2`, text: `Vad säger reglerna?` }, { type: `p`, text: `Skatteverket kräver personalliggare på byggarbetsplatser där den sammanlagda byggkostnaden överstiger fyra prisbasbelopp (ca 240 000 kr under 2026). Kravet gäller från byggstart till slutbesiktning – oavsett om det är nybyggnation, renovering, [ROT-arbete](/personalliggare-rot-id06) eller [mark- och anläggningsarbete](/personalliggare-mark-anlaggning). Läs mer under [personalliggare bygg](/personalliggare-bygg).` }, { type: `h2`, text: `Så gör du i praktiken` }, { type: `p`, text: `Med en [digital personalliggare](/digital-personalliggare) som Byggliggaren skapar du ett projekt, sätter upp en QR-kod vid ingången och låter personal och underentreprenörer checka in via mobilen. Uppgifterna arkiveras automatiskt i två år – vilket är minimikravet från Skatteverket. Det kostar [299 kr per projekt och månad](/pris) utan bindningstid, och både [webb och app](/personalliggare-app) ingår.` }, { type: `h2`, text: `Varför Byggliggaren?` }, { type: `p`, text: `Byggliggaren är byggd för att vara enkel: inga ID06-brickor behövs, inga installationer i grindar, ingen utbildning krävs. Se hur vi står oss i vår [jämförelse av personalliggare](/jamfor), eller testa direkt i [funktionsöversikten](/funktion). Är du osäker på om ditt projekt kräver personalliggare kan du använda [vår guide](/behover-jag-personalliggare).` }], faq: [{ q: `När måste man ha personalliggare på en byggarbetsplats?`, a: `Personalliggare krävs så snart byggkostnaden överstiger fyra prisbasbelopp (ca 240 000 kr). Så räknar du – och så vet du när kravet slår in.` }, { q: `Vad kostar en digital personalliggare?`, a: `Byggliggaren kostar 299 kr/månad per projekt utan bindningstid. Både webbversion och mobilapp ingår, liksom automatisk arkivering i minst två år.` }, { q: `Behöver jag ID06 för att uppfylla Skatteverkets krav?`, a: `Nej. ID06 är en branschstandard, inte ett lagkrav. En digital personalliggare med namn, personnummer, arbetsgivare och tider räcker för att klara Skatteverkets kontroll.` }, { q: `Hur länge måste personalliggaren sparas?`, a: `Minst två år efter att byggprojektet är slutfört. Med en digital personalliggare sker arkiveringen automatiskt.` }] },
  { slug: `vilka-byggprojekt-omfattas-personalliggare`, title: `Vilka byggprojekt omfattas av kravet på personalliggare?`, date: `2026-04-24`, updatedAt: `2026-04-24`, excerpt: `Nybyggnation, renovering, ROT, mark- och anläggningsarbeten – vi går igenom exakt vilka projekt som omfattas av kravet på personalliggare.`, keywords: [`byggprojekt personalliggare krav`, `personalliggare`, `personalliggare bygg`, `Byggliggaren`, `digital personalliggare`, `Skatteverket personalliggare`], content: [{ type: `p`, text: `Nybyggnation, renovering, ROT, mark- och anläggningsarbeten – vi går igenom exakt vilka projekt som omfattas av kravet på personalliggare. I den här artikeln går vi igenom svaret i detalj – och kopplar det till [Skatteverkets krav på personalliggare](/krav) och hur en modern [digital personalliggare](/digital-personalliggare) förenklar vardagen på bygget.` }, { type: `h2`, text: `Kort svar` }, { type: `p`, text: `Nybyggnation, renovering, ROT, mark- och anläggningsarbeten – vi går igenom exakt vilka projekt som omfattas av kravet på personalliggare.` }, { type: `h2`, text: `Vad säger reglerna?` }, { type: `p`, text: `Skatteverket kräver personalliggare på byggarbetsplatser där den sammanlagda byggkostnaden överstiger fyra prisbasbelopp (ca 240 000 kr under 2026). Kravet gäller från byggstart till slutbesiktning – oavsett om det är nybyggnation, renovering, [ROT-arbete](/personalliggare-rot-id06) eller [mark- och anläggningsarbete](/personalliggare-mark-anlaggning). Läs mer under [personalliggare bygg](/personalliggare-bygg).` }, { type: `h2`, text: `Så gör du i praktiken` }, { type: `p`, text: `Med en [digital personalliggare](/digital-personalliggare) som Byggliggaren skapar du ett projekt, sätter upp en QR-kod vid ingången och låter personal och underentreprenörer checka in via mobilen. Uppgifterna arkiveras automatiskt i två år – vilket är minimikravet från Skatteverket. Det kostar [299 kr per projekt och månad](/pris) utan bindningstid, och både [webb och app](/personalliggare-app) ingår.` }, { type: `h2`, text: `Varför Byggliggaren?` }, { type: `p`, text: `Byggliggaren är byggd för att vara enkel: inga ID06-brickor behövs, inga installationer i grindar, ingen utbildning krävs. Se hur vi står oss i vår [jämförelse av personalliggare](/jamfor), eller testa direkt i [funktionsöversikten](/funktion). Är du osäker på om ditt projekt kräver personalliggare kan du använda [vår guide](/behover-jag-personalliggare).` }], faq: [{ q: `Vilka byggprojekt omfattas av kravet på personalliggare?`, a: `Nybyggnation, renovering, ROT, mark- och anläggningsarbeten – vi går igenom exakt vilka projekt som omfattas av kravet på personalliggare.` }, { q: `Vad kostar en digital personalliggare?`, a: `Byggliggaren kostar 299 kr/månad per projekt utan bindningstid. Både webbversion och mobilapp ingår, liksom automatisk arkivering i minst två år.` }, { q: `Behöver jag ID06 för att uppfylla Skatteverkets krav?`, a: `Nej. ID06 är en branschstandard, inte ett lagkrav. En digital personalliggare med namn, personnummer, arbetsgivare och tider räcker för att klara Skatteverkets kontroll.` }, { q: `Hur länge måste personalliggaren sparas?`, a: `Minst två år efter att byggprojektet är slutfört. Med en digital personalliggare sker arkiveringen automatiskt.` }] },
  { slug: `vad-hander-om-man-inte-har-personalliggare`, title: `Vad händer om man inte har en personalliggare?`, date: `2026-04-25`, updatedAt: `2026-04-25`, excerpt: `Saknar du personalliggare vid en Skatteverkskontroll väntar 25 000 kr i kontrollavgift plus 2 500 kr per oregistrerad person. Så undviker du det.`, keywords: [`böter personalliggare`, `personalliggare`, `personalliggare bygg`, `Byggliggaren`, `digital personalliggare`, `Skatteverket personalliggare`], content: [{ type: `p`, text: `Saknar du personalliggare vid en Skatteverkskontroll väntar 25 000 kr i kontrollavgift plus 2 500 kr per oregistrerad person. Så undviker du det. I den här artikeln går vi igenom svaret i detalj – och kopplar det till [Skatteverkets krav på personalliggare](/krav) och hur en modern [digital personalliggare](/digital-personalliggare) förenklar vardagen på bygget.` }, { type: `h2`, text: `Kort svar` }, { type: `p`, text: `Saknar du personalliggare vid en Skatteverkskontroll väntar 25 000 kr i kontrollavgift plus 2 500 kr per oregistrerad person. Så undviker du det.` }, { type: `h2`, text: `Vad säger reglerna?` }, { type: `p`, text: `Skatteverket kräver personalliggare på byggarbetsplatser där den sammanlagda byggkostnaden överstiger fyra prisbasbelopp (ca 240 000 kr under 2026). Kravet gäller från byggstart till slutbesiktning – oavsett om det är nybyggnation, renovering, [ROT-arbete](/personalliggare-rot-id06) eller [mark- och anläggningsarbete](/personalliggare-mark-anlaggning). Läs mer under [personalliggare bygg](/personalliggare-bygg).` }, { type: `h2`, text: `Så gör du i praktiken` }, { type: `p`, text: `Med en [digital personalliggare](/digital-personalliggare) som Byggliggaren skapar du ett projekt, sätter upp en QR-kod vid ingången och låter personal och underentreprenörer checka in via mobilen. Uppgifterna arkiveras automatiskt i två år – vilket är minimikravet från Skatteverket. Det kostar [299 kr per projekt och månad](/pris) utan bindningstid, och både [webb och app](/personalliggare-app) ingår.` }, { type: `h2`, text: `Varför Byggliggaren?` }, { type: `p`, text: `Byggliggaren är byggd för att vara enkel: inga ID06-brickor behövs, inga installationer i grindar, ingen utbildning krävs. Se hur vi står oss i vår [jämförelse av personalliggare](/jamfor), eller testa direkt i [funktionsöversikten](/funktion). Är du osäker på om ditt projekt kräver personalliggare kan du använda [vår guide](/behover-jag-personalliggare).` }], faq: [{ q: `Vad händer om man inte har en personalliggare?`, a: `Saknar du personalliggare vid en Skatteverkskontroll väntar 25 000 kr i kontrollavgift plus 2 500 kr per oregistrerad person. Så undviker du det.` }, { q: `Vad kostar en digital personalliggare?`, a: `Byggliggaren kostar 299 kr/månad per projekt utan bindningstid. Både webbversion och mobilapp ingår, liksom automatisk arkivering i minst två år.` }, { q: `Behöver jag ID06 för att uppfylla Skatteverkets krav?`, a: `Nej. ID06 är en branschstandard, inte ett lagkrav. En digital personalliggare med namn, personnummer, arbetsgivare och tider räcker för att klara Skatteverkets kontroll.` }, { q: `Hur länge måste personalliggaren sparas?`, a: `Minst två år efter att byggprojektet är slutfört. Med en digital personalliggare sker arkiveringen automatiskt.` }] },
  { slug: `hur-fungerar-personalliggare-byggforetag`, title: `Hur fungerar personalliggare för byggföretag?`, date: `2026-04-27`, updatedAt: `2026-04-27`, excerpt: `Så fungerar en personalliggare för byggföretag i praktiken – från registrering och incheckning till arkivering och kontroll.`, keywords: [`personalliggare byggföretag`, `personalliggare`, `personalliggare bygg`, `Byggliggaren`, `digital personalliggare`, `Skatteverket personalliggare`], content: [{ type: `p`, text: `Så fungerar en personalliggare för byggföretag i praktiken – från registrering och incheckning till arkivering och kontroll. I den här artikeln går vi igenom svaret i detalj – och kopplar det till [Skatteverkets krav på personalliggare](/krav) och hur en modern [digital personalliggare](/digital-personalliggare) förenklar vardagen på bygget.` }, { type: `h2`, text: `Kort svar` }, { type: `p`, text: `Så fungerar en personalliggare för byggföretag i praktiken – från registrering och incheckning till arkivering och kontroll.` }, { type: `h2`, text: `Vad säger reglerna?` }, { type: `p`, text: `Skatteverket kräver personalliggare på byggarbetsplatser där den sammanlagda byggkostnaden överstiger fyra prisbasbelopp (ca 240 000 kr under 2026). Kravet gäller från byggstart till slutbesiktning – oavsett om det är nybyggnation, renovering, [ROT-arbete](/personalliggare-rot-id06) eller [mark- och anläggningsarbete](/personalliggare-mark-anlaggning). Läs mer under [personalliggare bygg](/personalliggare-bygg).` }, { type: `h2`, text: `Så gör du i praktiken` }, { type: `p`, text: `Med en [digital personalliggare](/digital-personalliggare) som Byggliggaren skapar du ett projekt, sätter upp en QR-kod vid ingången och låter personal och underentreprenörer checka in via mobilen. Uppgifterna arkiveras automatiskt i två år – vilket är minimikravet från Skatteverket. Det kostar [299 kr per projekt och månad](/pris) utan bindningstid, och både [webb och app](/personalliggare-app) ingår.` }, { type: `h2`, text: `Varför Byggliggaren?` }, { type: `p`, text: `Byggliggaren är byggd för att vara enkel: inga ID06-brickor behövs, inga installationer i grindar, ingen utbildning krävs. Se hur vi står oss i vår [jämförelse av personalliggare](/jamfor), eller testa direkt i [funktionsöversikten](/funktion). Är du osäker på om ditt projekt kräver personalliggare kan du använda [vår guide](/behover-jag-personalliggare).` }], faq: [{ q: `Hur fungerar personalliggare för byggföretag?`, a: `Så fungerar en personalliggare för byggföretag i praktiken – från registrering och incheckning till arkivering och kontroll.` }, { q: `Vad kostar en digital personalliggare?`, a: `Byggliggaren kostar 299 kr/månad per projekt utan bindningstid. Både webbversion och mobilapp ingår, liksom automatisk arkivering i minst två år.` }, { q: `Behöver jag ID06 för att uppfylla Skatteverkets krav?`, a: `Nej. ID06 är en branschstandard, inte ett lagkrav. En digital personalliggare med namn, personnummer, arbetsgivare och tider räcker för att klara Skatteverkets kontroll.` }, { q: `Hur länge måste personalliggaren sparas?`, a: `Minst två år efter att byggprojektet är slutfört. Med en digital personalliggare sker arkiveringen automatiskt.` }] },
  { slug: `vem-ansvarar-personalliggare-byggarbetsplats`, title: `Vem ansvarar för personalliggaren på en byggarbetsplats?`, date: `2026-04-29`, updatedAt: `2026-04-29`, excerpt: `Byggherren är ytterst ansvarig för personalliggaren, men ansvaret kan delegeras till huvudentreprenören. Så fungerar ansvarsfördelningen.`, keywords: [`ansvar personalliggare`, `personalliggare`, `personalliggare bygg`, `Byggliggaren`, `digital personalliggare`, `Skatteverket personalliggare`], content: [{ type: `p`, text: `Byggherren är ytterst ansvarig för personalliggaren, men ansvaret kan delegeras till huvudentreprenören. Så fungerar ansvarsfördelningen. I den här artikeln går vi igenom svaret i detalj – och kopplar det till [Skatteverkets krav på personalliggare](/krav) och hur en modern [digital personalliggare](/digital-personalliggare) förenklar vardagen på bygget.` }, { type: `h2`, text: `Kort svar` }, { type: `p`, text: `Byggherren är ytterst ansvarig för personalliggaren, men ansvaret kan delegeras till huvudentreprenören. Så fungerar ansvarsfördelningen.` }, { type: `h2`, text: `Vad säger reglerna?` }, { type: `p`, text: `Skatteverket kräver personalliggare på byggarbetsplatser där den sammanlagda byggkostnaden överstiger fyra prisbasbelopp (ca 240 000 kr under 2026). Kravet gäller från byggstart till slutbesiktning – oavsett om det är nybyggnation, renovering, [ROT-arbete](/personalliggare-rot-id06) eller [mark- och anläggningsarbete](/personalliggare-mark-anlaggning). Läs mer under [personalliggare bygg](/personalliggare-bygg).` }, { type: `h2`, text: `Så gör du i praktiken` }, { type: `p`, text: `Med en [digital personalliggare](/digital-personalliggare) som Byggliggaren skapar du ett projekt, sätter upp en QR-kod vid ingången och låter personal och underentreprenörer checka in via mobilen. Uppgifterna arkiveras automatiskt i två år – vilket är minimikravet från Skatteverket. Det kostar [299 kr per projekt och månad](/pris) utan bindningstid, och både [webb och app](/personalliggare-app) ingår.` }, { type: `h2`, text: `Varför Byggliggaren?` }, { type: `p`, text: `Byggliggaren är byggd för att vara enkel: inga ID06-brickor behövs, inga installationer i grindar, ingen utbildning krävs. Se hur vi står oss i vår [jämförelse av personalliggare](/jamfor), eller testa direkt i [funktionsöversikten](/funktion). Är du osäker på om ditt projekt kräver personalliggare kan du använda [vår guide](/behover-jag-personalliggare).` }], faq: [{ q: `Vem ansvarar för personalliggaren på en byggarbetsplats?`, a: `Byggherren är ytterst ansvarig för personalliggaren, men ansvaret kan delegeras till huvudentreprenören. Så fungerar ansvarsfördelningen.` }, { q: `Vad kostar en digital personalliggare?`, a: `Byggliggaren kostar 299 kr/månad per projekt utan bindningstid. Både webbversion och mobilapp ingår, liksom automatisk arkivering i minst två år.` }, { q: `Behöver jag ID06 för att uppfylla Skatteverkets krav?`, a: `Nej. ID06 är en branschstandard, inte ett lagkrav. En digital personalliggare med namn, personnummer, arbetsgivare och tider räcker för att klara Skatteverkets kontroll.` }, { q: `Hur länge måste personalliggaren sparas?`, a: `Minst två år efter att byggprojektet är slutfört. Med en digital personalliggare sker arkiveringen automatiskt.` }] },
  { slug: `byggherre-eller-entreprenor-ansvarar-personalliggare`, title: `Är det byggherren eller entreprenören som ansvarar för personalliggaren?`, date: `2026-04-30`, updatedAt: `2026-04-30`, excerpt: `Byggherren har huvudansvaret enligt lag. Men i praktiken sköter entreprenören ofta liggaren – och du kan skriva över ansvaret. Så gör du.`, keywords: [`byggherre entreprenör personalliggare`, `personalliggare`, `personalliggare bygg`, `Byggliggaren`, `digital personalliggare`, `Skatteverket personalliggare`], content: [{ type: `p`, text: `Byggherren har huvudansvaret enligt lag. Men i praktiken sköter entreprenören ofta liggaren – och du kan skriva över ansvaret. Så gör du. I den här artikeln går vi igenom svaret i detalj – och kopplar det till [Skatteverkets krav på personalliggare](/krav) och hur en modern [digital personalliggare](/digital-personalliggare) förenklar vardagen på bygget.` }, { type: `h2`, text: `Kort svar` }, { type: `p`, text: `Byggherren har huvudansvaret enligt lag. Men i praktiken sköter entreprenören ofta liggaren – och du kan skriva över ansvaret. Så gör du.` }, { type: `h2`, text: `Vad säger reglerna?` }, { type: `p`, text: `Skatteverket kräver personalliggare på byggarbetsplatser där den sammanlagda byggkostnaden överstiger fyra prisbasbelopp (ca 240 000 kr under 2026). Kravet gäller från byggstart till slutbesiktning – oavsett om det är nybyggnation, renovering, [ROT-arbete](/personalliggare-rot-id06) eller [mark- och anläggningsarbete](/personalliggare-mark-anlaggning). Läs mer under [personalliggare bygg](/personalliggare-bygg).` }, { type: `h2`, text: `Så gör du i praktiken` }, { type: `p`, text: `Med en [digital personalliggare](/digital-personalliggare) som Byggliggaren skapar du ett projekt, sätter upp en QR-kod vid ingången och låter personal och underentreprenörer checka in via mobilen. Uppgifterna arkiveras automatiskt i två år – vilket är minimikravet från Skatteverket. Det kostar [299 kr per projekt och månad](/pris) utan bindningstid, och både [webb och app](/personalliggare-app) ingår.` }, { type: `h2`, text: `Varför Byggliggaren?` }, { type: `p`, text: `Byggliggaren är byggd för att vara enkel: inga ID06-brickor behövs, inga installationer i grindar, ingen utbildning krävs. Se hur vi står oss i vår [jämförelse av personalliggare](/jamfor), eller testa direkt i [funktionsöversikten](/funktion). Är du osäker på om ditt projekt kräver personalliggare kan du använda [vår guide](/behover-jag-personalliggare).` }], faq: [{ q: `Är det byggherren eller entreprenören som ansvarar för personalliggaren?`, a: `Byggherren har huvudansvaret enligt lag. Men i praktiken sköter entreprenören ofta liggaren – och du kan skriva över ansvaret. Så gör du.` }, { q: `Vad kostar en digital personalliggare?`, a: `Byggliggaren kostar 299 kr/månad per projekt utan bindningstid. Både webbversion och mobilapp ingår, liksom automatisk arkivering i minst två år.` }, { q: `Behöver jag ID06 för att uppfylla Skatteverkets krav?`, a: `Nej. ID06 är en branschstandard, inte ett lagkrav. En digital personalliggare med namn, personnummer, arbetsgivare och tider räcker för att klara Skatteverkets kontroll.` }, { q: `Hur länge måste personalliggaren sparas?`, a: `Minst två år efter att byggprojektet är slutfört. Med en digital personalliggare sker arkiveringen automatiskt.` }] },
  { slug: `vem-ska-registreras-personalliggaren`, title: `Vem ska registreras i personalliggaren?`, date: `2026-05-02`, updatedAt: `2026-05-02`, excerpt: `Alla som utför byggverksamhet på arbetsplatsen ska registreras i personalliggaren. Så gäller det för anställda, UE, konsulter och egenföretagare.`, keywords: [`vem registreras personalliggare`, `personalliggare`, `personalliggare bygg`, `Byggliggaren`, `digital personalliggare`, `Skatteverket personalliggare`], content: [{ type: `p`, text: `Alla som utför byggverksamhet på arbetsplatsen ska registreras i personalliggaren. Så gäller det för anställda, UE, konsulter och egenföretagare. I den här artikeln går vi igenom svaret i detalj – och kopplar det till [Skatteverkets krav på personalliggare](/krav) och hur en modern [digital personalliggare](/digital-personalliggare) förenklar vardagen på bygget.` }, { type: `h2`, text: `Kort svar` }, { type: `p`, text: `Alla som utför byggverksamhet på arbetsplatsen ska registreras i personalliggaren. Så gäller det för anställda, UE, konsulter och egenföretagare.` }, { type: `h2`, text: `Vad säger reglerna?` }, { type: `p`, text: `Skatteverket kräver personalliggare på byggarbetsplatser där den sammanlagda byggkostnaden överstiger fyra prisbasbelopp (ca 240 000 kr under 2026). Kravet gäller från byggstart till slutbesiktning – oavsett om det är nybyggnation, renovering, [ROT-arbete](/personalliggare-rot-id06) eller [mark- och anläggningsarbete](/personalliggare-mark-anlaggning). Läs mer under [personalliggare bygg](/personalliggare-bygg).` }, { type: `h2`, text: `Så gör du i praktiken` }, { type: `p`, text: `Med en [digital personalliggare](/digital-personalliggare) som Byggliggaren skapar du ett projekt, sätter upp en QR-kod vid ingången och låter personal och underentreprenörer checka in via mobilen. Uppgifterna arkiveras automatiskt i två år – vilket är minimikravet från Skatteverket. Det kostar [299 kr per projekt och månad](/pris) utan bindningstid, och både [webb och app](/personalliggare-app) ingår.` }, { type: `h2`, text: `Varför Byggliggaren?` }, { type: `p`, text: `Byggliggaren är byggd för att vara enkel: inga ID06-brickor behövs, inga installationer i grindar, ingen utbildning krävs. Se hur vi står oss i vår [jämförelse av personalliggare](/jamfor), eller testa direkt i [funktionsöversikten](/funktion). Är du osäker på om ditt projekt kräver personalliggare kan du använda [vår guide](/behover-jag-personalliggare).` }], faq: [{ q: `Vem ska registreras i personalliggaren?`, a: `Alla som utför byggverksamhet på arbetsplatsen ska registreras i personalliggaren. Så gäller det för anställda, UE, konsulter och egenföretagare.` }, { q: `Vad kostar en digital personalliggare?`, a: `Byggliggaren kostar 299 kr/månad per projekt utan bindningstid. Både webbversion och mobilapp ingår, liksom automatisk arkivering i minst två år.` }, { q: `Behöver jag ID06 för att uppfylla Skatteverkets krav?`, a: `Nej. ID06 är en branschstandard, inte ett lagkrav. En digital personalliggare med namn, personnummer, arbetsgivare och tider räcker för att klara Skatteverkets kontroll.` }, { q: `Hur länge måste personalliggaren sparas?`, a: `Minst två år efter att byggprojektet är slutfört. Med en digital personalliggare sker arkiveringen automatiskt.` }] },
  { slug: `maste-underentreprenorer-registrera-personalliggaren`, title: `Måste underentreprenörer registrera sig i personalliggaren?`, date: `2026-05-04`, updatedAt: `2026-05-04`, excerpt: `Ja, underentreprenörer omfattas av personalliggarkravet. Så säkerställer du att UE checkar in och ut korrekt varje dag.`, keywords: [`underentreprenörer personalliggare`, `personalliggare`, `personalliggare bygg`, `Byggliggaren`, `digital personalliggare`, `Skatteverket personalliggare`], content: [{ type: `p`, text: `Ja, underentreprenörer omfattas av personalliggarkravet. Så säkerställer du att UE checkar in och ut korrekt varje dag. I den här artikeln går vi igenom svaret i detalj – och kopplar det till [Skatteverkets krav på personalliggare](/krav) och hur en modern [digital personalliggare](/digital-personalliggare) förenklar vardagen på bygget.` }, { type: `h2`, text: `Kort svar` }, { type: `p`, text: `Ja, underentreprenörer omfattas av personalliggarkravet. Så säkerställer du att UE checkar in och ut korrekt varje dag.` }, { type: `h2`, text: `Vad säger reglerna?` }, { type: `p`, text: `Skatteverket kräver personalliggare på byggarbetsplatser där den sammanlagda byggkostnaden överstiger fyra prisbasbelopp (ca 240 000 kr under 2026). Kravet gäller från byggstart till slutbesiktning – oavsett om det är nybyggnation, renovering, [ROT-arbete](/personalliggare-rot-id06) eller [mark- och anläggningsarbete](/personalliggare-mark-anlaggning). Läs mer under [personalliggare bygg](/personalliggare-bygg).` }, { type: `h2`, text: `Så gör du i praktiken` }, { type: `p`, text: `Med en [digital personalliggare](/digital-personalliggare) som Byggliggaren skapar du ett projekt, sätter upp en QR-kod vid ingången och låter personal och underentreprenörer checka in via mobilen. Uppgifterna arkiveras automatiskt i två år – vilket är minimikravet från Skatteverket. Det kostar [299 kr per projekt och månad](/pris) utan bindningstid, och både [webb och app](/personalliggare-app) ingår.` }, { type: `h2`, text: `Varför Byggliggaren?` }, { type: `p`, text: `Byggliggaren är byggd för att vara enkel: inga ID06-brickor behövs, inga installationer i grindar, ingen utbildning krävs. Se hur vi står oss i vår [jämförelse av personalliggare](/jamfor), eller testa direkt i [funktionsöversikten](/funktion). Är du osäker på om ditt projekt kräver personalliggare kan du använda [vår guide](/behover-jag-personalliggare).` }], faq: [{ q: `Måste underentreprenörer registrera sig i personalliggaren?`, a: `Ja, underentreprenörer omfattas av personalliggarkravet. Så säkerställer du att UE checkar in och ut korrekt varje dag.` }, { q: `Vad kostar en digital personalliggare?`, a: `Byggliggaren kostar 299 kr/månad per projekt utan bindningstid. Både webbversion och mobilapp ingår, liksom automatisk arkivering i minst två år.` }, { q: `Behöver jag ID06 för att uppfylla Skatteverkets krav?`, a: `Nej. ID06 är en branschstandard, inte ett lagkrav. En digital personalliggare med namn, personnummer, arbetsgivare och tider räcker för att klara Skatteverkets kontroll.` }, { q: `Hur länge måste personalliggaren sparas?`, a: `Minst två år efter att byggprojektet är slutfört. Med en digital personalliggare sker arkiveringen automatiskt.` }] },
  { slug: `maste-konsulter-projektledare-personalliggaren`, title: `Måste konsulter och projektledare vara med i personalliggaren?`, date: `2026-05-05`, updatedAt: `2026-05-05`, excerpt: `Konsulter och projektledare som utför arbete på byggarbetsplatsen ska normalt registreras. Så drar du gränsen mot rent tillfälliga besök.`, keywords: [`konsulter projektledare personalliggare`, `personalliggare`, `personalliggare bygg`, `Byggliggaren`, `digital personalliggare`, `Skatteverket personalliggare`], content: [{ type: `p`, text: `Konsulter och projektledare som utför arbete på byggarbetsplatsen ska normalt registreras. Så drar du gränsen mot rent tillfälliga besök. I den här artikeln går vi igenom svaret i detalj – och kopplar det till [Skatteverkets krav på personalliggare](/krav) och hur en modern [digital personalliggare](/digital-personalliggare) förenklar vardagen på bygget.` }, { type: `h2`, text: `Kort svar` }, { type: `p`, text: `Konsulter och projektledare som utför arbete på byggarbetsplatsen ska normalt registreras. Så drar du gränsen mot rent tillfälliga besök.` }, { type: `h2`, text: `Vad säger reglerna?` }, { type: `p`, text: `Skatteverket kräver personalliggare på byggarbetsplatser där den sammanlagda byggkostnaden överstiger fyra prisbasbelopp (ca 240 000 kr under 2026). Kravet gäller från byggstart till slutbesiktning – oavsett om det är nybyggnation, renovering, [ROT-arbete](/personalliggare-rot-id06) eller [mark- och anläggningsarbete](/personalliggare-mark-anlaggning). Läs mer under [personalliggare bygg](/personalliggare-bygg).` }, { type: `h2`, text: `Så gör du i praktiken` }, { type: `p`, text: `Med en [digital personalliggare](/digital-personalliggare) som Byggliggaren skapar du ett projekt, sätter upp en QR-kod vid ingången och låter personal och underentreprenörer checka in via mobilen. Uppgifterna arkiveras automatiskt i två år – vilket är minimikravet från Skatteverket. Det kostar [299 kr per projekt och månad](/pris) utan bindningstid, och både [webb och app](/personalliggare-app) ingår.` }, { type: `h2`, text: `Varför Byggliggaren?` }, { type: `p`, text: `Byggliggaren är byggd för att vara enkel: inga ID06-brickor behövs, inga installationer i grindar, ingen utbildning krävs. Se hur vi står oss i vår [jämförelse av personalliggare](/jamfor), eller testa direkt i [funktionsöversikten](/funktion). Är du osäker på om ditt projekt kräver personalliggare kan du använda [vår guide](/behover-jag-personalliggare).` }], faq: [{ q: `Måste konsulter och projektledare vara med i personalliggaren?`, a: `Konsulter och projektledare som utför arbete på byggarbetsplatsen ska normalt registreras. Så drar du gränsen mot rent tillfälliga besök.` }, { q: `Vad kostar en digital personalliggare?`, a: `Byggliggaren kostar 299 kr/månad per projekt utan bindningstid. Både webbversion och mobilapp ingår, liksom automatisk arkivering i minst två år.` }, { q: `Behöver jag ID06 för att uppfylla Skatteverkets krav?`, a: `Nej. ID06 är en branschstandard, inte ett lagkrav. En digital personalliggare med namn, personnummer, arbetsgivare och tider räcker för att klara Skatteverkets kontroll.` }, { q: `Hur länge måste personalliggaren sparas?`, a: `Minst två år efter att byggprojektet är slutfört. Med en digital personalliggare sker arkiveringen automatiskt.` }] },
  { slug: `galler-personalliggare-enmansforetag`, title: `Gäller personalliggare även enmansföretag?`, date: `2026-05-07`, updatedAt: `2026-05-07`, excerpt: `Ja – kravet på personalliggare gäller även om du är enmansföretag. Så registrerar du dig själv utan att krångla till det.`, keywords: [`enmansföretag personalliggare`, `personalliggare`, `personalliggare bygg`, `Byggliggaren`, `digital personalliggare`, `Skatteverket personalliggare`], content: [{ type: `p`, text: `Ja – kravet på personalliggare gäller även om du är enmansföretag. Så registrerar du dig själv utan att krångla till det. I den här artikeln går vi igenom svaret i detalj – och kopplar det till [Skatteverkets krav på personalliggare](/krav) och hur en modern [digital personalliggare](/digital-personalliggare) förenklar vardagen på bygget.` }, { type: `h2`, text: `Kort svar` }, { type: `p`, text: `Ja – kravet på personalliggare gäller även om du är enmansföretag. Så registrerar du dig själv utan att krångla till det.` }, { type: `h2`, text: `Vad säger reglerna?` }, { type: `p`, text: `Skatteverket kräver personalliggare på byggarbetsplatser där den sammanlagda byggkostnaden överstiger fyra prisbasbelopp (ca 240 000 kr under 2026). Kravet gäller från byggstart till slutbesiktning – oavsett om det är nybyggnation, renovering, [ROT-arbete](/personalliggare-rot-id06) eller [mark- och anläggningsarbete](/personalliggare-mark-anlaggning). Läs mer under [personalliggare bygg](/personalliggare-bygg).` }, { type: `h2`, text: `Så gör du i praktiken` }, { type: `p`, text: `Med en [digital personalliggare](/digital-personalliggare) som Byggliggaren skapar du ett projekt, sätter upp en QR-kod vid ingången och låter personal och underentreprenörer checka in via mobilen. Uppgifterna arkiveras automatiskt i två år – vilket är minimikravet från Skatteverket. Det kostar [299 kr per projekt och månad](/pris) utan bindningstid, och både [webb och app](/personalliggare-app) ingår.` }, { type: `h2`, text: `Varför Byggliggaren?` }, { type: `p`, text: `Byggliggaren är byggd för att vara enkel: inga ID06-brickor behövs, inga installationer i grindar, ingen utbildning krävs. Se hur vi står oss i vår [jämförelse av personalliggare](/jamfor), eller testa direkt i [funktionsöversikten](/funktion). Är du osäker på om ditt projekt kräver personalliggare kan du använda [vår guide](/behover-jag-personalliggare).` }], faq: [{ q: `Gäller personalliggare även enmansföretag?`, a: `Ja – kravet på personalliggare gäller även om du är enmansföretag. Så registrerar du dig själv utan att krångla till det.` }, { q: `Vad kostar en digital personalliggare?`, a: `Byggliggaren kostar 299 kr/månad per projekt utan bindningstid. Både webbversion och mobilapp ingår, liksom automatisk arkivering i minst två år.` }, { q: `Behöver jag ID06 för att uppfylla Skatteverkets krav?`, a: `Nej. ID06 är en branschstandard, inte ett lagkrav. En digital personalliggare med namn, personnummer, arbetsgivare och tider räcker för att klara Skatteverkets kontroll.` }, { q: `Hur länge måste personalliggaren sparas?`, a: `Minst två år efter att byggprojektet är slutfört. Med en digital personalliggare sker arkiveringen automatiskt.` }] },
  { slug: `hur-lange-maste-personalliggaren-sparas`, title: `Hur länge måste personalliggaren sparas?`, date: `2026-05-08`, updatedAt: `2026-05-08`, excerpt: `Personalliggaren ska sparas i minst två år efter att byggprojektet är avslutat. Så arkiverar du automatiskt med en digital lösning.`, keywords: [`spara personalliggare`, `personalliggare`, `personalliggare bygg`, `Byggliggaren`, `digital personalliggare`, `Skatteverket personalliggare`], content: [{ type: `p`, text: `Personalliggaren ska sparas i minst två år efter att byggprojektet är avslutat. Så arkiverar du automatiskt med en digital lösning. I den här artikeln går vi igenom svaret i detalj – och kopplar det till [Skatteverkets krav på personalliggare](/krav) och hur en modern [digital personalliggare](/digital-personalliggare) förenklar vardagen på bygget.` }, { type: `h2`, text: `Kort svar` }, { type: `p`, text: `Personalliggaren ska sparas i minst två år efter att byggprojektet är avslutat. Så arkiverar du automatiskt med en digital lösning.` }, { type: `h2`, text: `Vad säger reglerna?` }, { type: `p`, text: `Skatteverket kräver personalliggare på byggarbetsplatser där den sammanlagda byggkostnaden överstiger fyra prisbasbelopp (ca 240 000 kr under 2026). Kravet gäller från byggstart till slutbesiktning – oavsett om det är nybyggnation, renovering, [ROT-arbete](/personalliggare-rot-id06) eller [mark- och anläggningsarbete](/personalliggare-mark-anlaggning). Läs mer under [personalliggare bygg](/personalliggare-bygg).` }, { type: `h2`, text: `Så gör du i praktiken` }, { type: `p`, text: `Med en [digital personalliggare](/digital-personalliggare) som Byggliggaren skapar du ett projekt, sätter upp en QR-kod vid ingången och låter personal och underentreprenörer checka in via mobilen. Uppgifterna arkiveras automatiskt i två år – vilket är minimikravet från Skatteverket. Det kostar [299 kr per projekt och månad](/pris) utan bindningstid, och både [webb och app](/personalliggare-app) ingår.` }, { type: `h2`, text: `Varför Byggliggaren?` }, { type: `p`, text: `Byggliggaren är byggd för att vara enkel: inga ID06-brickor behövs, inga installationer i grindar, ingen utbildning krävs. Se hur vi står oss i vår [jämförelse av personalliggare](/jamfor), eller testa direkt i [funktionsöversikten](/funktion). Är du osäker på om ditt projekt kräver personalliggare kan du använda [vår guide](/behover-jag-personalliggare).` }], faq: [{ q: `Hur länge måste personalliggaren sparas?`, a: `Personalliggaren ska sparas i minst två år efter att byggprojektet är avslutat. Så arkiverar du automatiskt med en digital lösning.` }, { q: `Vad kostar en digital personalliggare?`, a: `Byggliggaren kostar 299 kr/månad per projekt utan bindningstid. Både webbversion och mobilapp ingår, liksom automatisk arkivering i minst två år.` }, { q: `Behöver jag ID06 för att uppfylla Skatteverkets krav?`, a: `Nej. ID06 är en branschstandard, inte ett lagkrav. En digital personalliggare med namn, personnummer, arbetsgivare och tider räcker för att klara Skatteverkets kontroll.` }, { q: `Hur länge måste personalliggaren sparas?`, a: `Minst två år efter att byggprojektet är slutfört. Med en digital personalliggare sker arkiveringen automatiskt.` }] },
  { slug: `hur-registrerar-man-personal-digital-personalliggare`, title: `Hur registrerar man personal i en digital personalliggare?`, date: `2026-05-10`, updatedAt: `2026-05-10`, excerpt: `Så registrerar personalen sig i en digital personalliggare – via QR-kod, mobil eller BankID. Klart på under en minut per person.`, keywords: [`registrera personal digital personalliggare`, `personalliggare`, `personalliggare bygg`, `Byggliggaren`, `digital personalliggare`, `Skatteverket personalliggare`], content: [{ type: `p`, text: `Så registrerar personalen sig i en digital personalliggare – via QR-kod, mobil eller BankID. Klart på under en minut per person. I den här artikeln går vi igenom svaret i detalj – och kopplar det till [Skatteverkets krav på personalliggare](/krav) och hur en modern [digital personalliggare](/digital-personalliggare) förenklar vardagen på bygget.` }, { type: `h2`, text: `Kort svar` }, { type: `p`, text: `Så registrerar personalen sig i en digital personalliggare – via QR-kod, mobil eller BankID. Klart på under en minut per person.` }, { type: `h2`, text: `Vad säger reglerna?` }, { type: `p`, text: `Skatteverket kräver personalliggare på byggarbetsplatser där den sammanlagda byggkostnaden överstiger fyra prisbasbelopp (ca 240 000 kr under 2026). Kravet gäller från byggstart till slutbesiktning – oavsett om det är nybyggnation, renovering, [ROT-arbete](/personalliggare-rot-id06) eller [mark- och anläggningsarbete](/personalliggare-mark-anlaggning). Läs mer under [personalliggare bygg](/personalliggare-bygg).` }, { type: `h2`, text: `Så gör du i praktiken` }, { type: `p`, text: `Med en [digital personalliggare](/digital-personalliggare) som Byggliggaren skapar du ett projekt, sätter upp en QR-kod vid ingången och låter personal och underentreprenörer checka in via mobilen. Uppgifterna arkiveras automatiskt i två år – vilket är minimikravet från Skatteverket. Det kostar [299 kr per projekt och månad](/pris) utan bindningstid, och både [webb och app](/personalliggare-app) ingår.` }, { type: `h2`, text: `Varför Byggliggaren?` }, { type: `p`, text: `Byggliggaren är byggd för att vara enkel: inga ID06-brickor behövs, inga installationer i grindar, ingen utbildning krävs. Se hur vi står oss i vår [jämförelse av personalliggare](/jamfor), eller testa direkt i [funktionsöversikten](/funktion). Är du osäker på om ditt projekt kräver personalliggare kan du använda [vår guide](/behover-jag-personalliggare).` }], faq: [{ q: `Hur registrerar man personal i en digital personalliggare?`, a: `Så registrerar personalen sig i en digital personalliggare – via QR-kod, mobil eller BankID. Klart på under en minut per person.` }, { q: `Vad kostar en digital personalliggare?`, a: `Byggliggaren kostar 299 kr/månad per projekt utan bindningstid. Både webbversion och mobilapp ingår, liksom automatisk arkivering i minst två år.` }, { q: `Behöver jag ID06 för att uppfylla Skatteverkets krav?`, a: `Nej. ID06 är en branschstandard, inte ett lagkrav. En digital personalliggare med namn, personnummer, arbetsgivare och tider räcker för att klara Skatteverkets kontroll.` }, { q: `Hur länge måste personalliggaren sparas?`, a: `Minst två år efter att byggprojektet är slutfört. Med en digital personalliggare sker arkiveringen automatiskt.` }] },
  { slug: `finns-app-personalliggare-bygg`, title: `Finns det en app för personalliggare bygg?`, date: `2026-05-12`, updatedAt: `2026-05-12`, excerpt: `Ja – med en app för personalliggare bygg checkar personalen in via mobilen. Så väljer du rätt app 2026 (och sparar 30 min per dag).`, keywords: [`app personalliggare bygg`, `personalliggare`, `personalliggare bygg`, `Byggliggaren`, `digital personalliggare`, `Skatteverket personalliggare`], content: [{ type: `p`, text: `Ja – med en app för personalliggare bygg checkar personalen in via mobilen. Så väljer du rätt app 2026 (och sparar 30 min per dag). I den här artikeln går vi igenom svaret i detalj – och kopplar det till [Skatteverkets krav på personalliggare](/krav) och hur en modern [digital personalliggare](/digital-personalliggare) förenklar vardagen på bygget.` }, { type: `h2`, text: `Kort svar` }, { type: `p`, text: `Ja – med en app för personalliggare bygg checkar personalen in via mobilen. Så väljer du rätt app 2026 (och sparar 30 min per dag).` }, { type: `h2`, text: `Vad säger reglerna?` }, { type: `p`, text: `Skatteverket kräver personalliggare på byggarbetsplatser där den sammanlagda byggkostnaden överstiger fyra prisbasbelopp (ca 240 000 kr under 2026). Kravet gäller från byggstart till slutbesiktning – oavsett om det är nybyggnation, renovering, [ROT-arbete](/personalliggare-rot-id06) eller [mark- och anläggningsarbete](/personalliggare-mark-anlaggning). Läs mer under [personalliggare bygg](/personalliggare-bygg).` }, { type: `h2`, text: `Så gör du i praktiken` }, { type: `p`, text: `Med en [digital personalliggare](/digital-personalliggare) som Byggliggaren skapar du ett projekt, sätter upp en QR-kod vid ingången och låter personal och underentreprenörer checka in via mobilen. Uppgifterna arkiveras automatiskt i två år – vilket är minimikravet från Skatteverket. Det kostar [299 kr per projekt och månad](/pris) utan bindningstid, och både [webb och app](/personalliggare-app) ingår.` }, { type: `h2`, text: `Varför Byggliggaren?` }, { type: `p`, text: `Byggliggaren är byggd för att vara enkel: inga ID06-brickor behövs, inga installationer i grindar, ingen utbildning krävs. Se hur vi står oss i vår [jämförelse av personalliggare](/jamfor), eller testa direkt i [funktionsöversikten](/funktion). Är du osäker på om ditt projekt kräver personalliggare kan du använda [vår guide](/behover-jag-personalliggare).` }], faq: [{ q: `Finns det en app för personalliggare bygg?`, a: `Ja – med en app för personalliggare bygg checkar personalen in via mobilen. Så väljer du rätt app 2026 (och sparar 30 min per dag).` }, { q: `Vad kostar en digital personalliggare?`, a: `Byggliggaren kostar 299 kr/månad per projekt utan bindningstid. Både webbversion och mobilapp ingår, liksom automatisk arkivering i minst två år.` }, { q: `Behöver jag ID06 för att uppfylla Skatteverkets krav?`, a: `Nej. ID06 är en branschstandard, inte ett lagkrav. En digital personalliggare med namn, personnummer, arbetsgivare och tider räcker för att klara Skatteverkets kontroll.` }, { q: `Hur länge måste personalliggaren sparas?`, a: `Minst två år efter att byggprojektet är slutfört. Med en digital personalliggare sker arkiveringen automatiskt.` }] },
  { slug: `vilken-personalliggare-ar-bast-byggbranschen`, title: `Vilken personalliggare är bäst för byggbranschen?`, date: `2026-05-13`, updatedAt: `2026-05-13`, excerpt: `Vi jämför de främsta systemen för personalliggare i byggbranschen 2026 – pris, funktion och användarvänlighet. Så väljer du rätt.`, keywords: [`bästa personalliggare byggbranschen`, `personalliggare`, `personalliggare bygg`, `Byggliggaren`, `digital personalliggare`, `Skatteverket personalliggare`], content: [{ type: `p`, text: `Vi jämför de främsta systemen för personalliggare i byggbranschen 2026 – pris, funktion och användarvänlighet. Så väljer du rätt. I den här artikeln går vi igenom svaret i detalj – och kopplar det till [Skatteverkets krav på personalliggare](/krav) och hur en modern [digital personalliggare](/digital-personalliggare) förenklar vardagen på bygget.` }, { type: `h2`, text: `Kort svar` }, { type: `p`, text: `Vi jämför de främsta systemen för personalliggare i byggbranschen 2026 – pris, funktion och användarvänlighet. Så väljer du rätt.` }, { type: `h2`, text: `Vad säger reglerna?` }, { type: `p`, text: `Skatteverket kräver personalliggare på byggarbetsplatser där den sammanlagda byggkostnaden överstiger fyra prisbasbelopp (ca 240 000 kr under 2026). Kravet gäller från byggstart till slutbesiktning – oavsett om det är nybyggnation, renovering, [ROT-arbete](/personalliggare-rot-id06) eller [mark- och anläggningsarbete](/personalliggare-mark-anlaggning). Läs mer under [personalliggare bygg](/personalliggare-bygg).` }, { type: `h2`, text: `Så gör du i praktiken` }, { type: `p`, text: `Med en [digital personalliggare](/digital-personalliggare) som Byggliggaren skapar du ett projekt, sätter upp en QR-kod vid ingången och låter personal och underentreprenörer checka in via mobilen. Uppgifterna arkiveras automatiskt i två år – vilket är minimikravet från Skatteverket. Det kostar [299 kr per projekt och månad](/pris) utan bindningstid, och både [webb och app](/personalliggare-app) ingår.` }, { type: `h2`, text: `Varför Byggliggaren?` }, { type: `p`, text: `Byggliggaren är byggd för att vara enkel: inga ID06-brickor behövs, inga installationer i grindar, ingen utbildning krävs. Se hur vi står oss i vår [jämförelse av personalliggare](/jamfor), eller testa direkt i [funktionsöversikten](/funktion). Är du osäker på om ditt projekt kräver personalliggare kan du använda [vår guide](/behover-jag-personalliggare).` }], faq: [{ q: `Vilken personalliggare är bäst för byggbranschen?`, a: `Vi jämför de främsta systemen för personalliggare i byggbranschen 2026 – pris, funktion och användarvänlighet. Så väljer du rätt.` }, { q: `Vad kostar en digital personalliggare?`, a: `Byggliggaren kostar 299 kr/månad per projekt utan bindningstid. Både webbversion och mobilapp ingår, liksom automatisk arkivering i minst två år.` }, { q: `Behöver jag ID06 för att uppfylla Skatteverkets krav?`, a: `Nej. ID06 är en branschstandard, inte ett lagkrav. En digital personalliggare med namn, personnummer, arbetsgivare och tider räcker för att klara Skatteverkets kontroll.` }, { q: `Hur länge måste personalliggaren sparas?`, a: `Minst två år efter att byggprojektet är slutfört. Med en digital personalliggare sker arkiveringen automatiskt.` }] },
  { slug: `hur-fungerar-elektronisk-personalliggare`, title: `Hur fungerar en elektronisk personalliggare?`, date: `2026-05-15`, updatedAt: `2026-05-15`, excerpt: `En elektronisk personalliggare registrerar in- och utcheckningar automatiskt via QR-kod eller ID06. Så fungerar det – och därför är det tryggare än papper.`, keywords: [`elektronisk personalliggare`, `personalliggare`, `personalliggare bygg`, `Byggliggaren`, `digital personalliggare`, `Skatteverket personalliggare`], content: [{ type: `p`, text: `En elektronisk personalliggare registrerar in- och utcheckningar automatiskt via QR-kod eller ID06. Så fungerar det – och därför är det tryggare än papper. I den här artikeln går vi igenom svaret i detalj – och kopplar det till [Skatteverkets krav på personalliggare](/krav) och hur en modern [digital personalliggare](/digital-personalliggare) förenklar vardagen på bygget.` }, { type: `h2`, text: `Kort svar` }, { type: `p`, text: `En elektronisk personalliggare registrerar in- och utcheckningar automatiskt via QR-kod eller ID06. Så fungerar det – och därför är det tryggare än papper.` }, { type: `h2`, text: `Vad säger reglerna?` }, { type: `p`, text: `Skatteverket kräver personalliggare på byggarbetsplatser där den sammanlagda byggkostnaden överstiger fyra prisbasbelopp (ca 240 000 kr under 2026). Kravet gäller från byggstart till slutbesiktning – oavsett om det är nybyggnation, renovering, [ROT-arbete](/personalliggare-rot-id06) eller [mark- och anläggningsarbete](/personalliggare-mark-anlaggning). Läs mer under [personalliggare bygg](/personalliggare-bygg).` }, { type: `h2`, text: `Så gör du i praktiken` }, { type: `p`, text: `Med en [digital personalliggare](/digital-personalliggare) som Byggliggaren skapar du ett projekt, sätter upp en QR-kod vid ingången och låter personal och underentreprenörer checka in via mobilen. Uppgifterna arkiveras automatiskt i två år – vilket är minimikravet från Skatteverket. Det kostar [299 kr per projekt och månad](/pris) utan bindningstid, och både [webb och app](/personalliggare-app) ingår.` }, { type: `h2`, text: `Varför Byggliggaren?` }, { type: `p`, text: `Byggliggaren är byggd för att vara enkel: inga ID06-brickor behövs, inga installationer i grindar, ingen utbildning krävs. Se hur vi står oss i vår [jämförelse av personalliggare](/jamfor), eller testa direkt i [funktionsöversikten](/funktion). Är du osäker på om ditt projekt kräver personalliggare kan du använda [vår guide](/behover-jag-personalliggare).` }], faq: [{ q: `Hur fungerar en elektronisk personalliggare?`, a: `En elektronisk personalliggare registrerar in- och utcheckningar automatiskt via QR-kod eller ID06. Så fungerar det – och därför är det tryggare än papper.` }, { q: `Vad kostar en digital personalliggare?`, a: `Byggliggaren kostar 299 kr/månad per projekt utan bindningstid. Både webbversion och mobilapp ingår, liksom automatisk arkivering i minst två år.` }, { q: `Behöver jag ID06 för att uppfylla Skatteverkets krav?`, a: `Nej. ID06 är en branschstandard, inte ett lagkrav. En digital personalliggare med namn, personnummer, arbetsgivare och tider räcker för att klara Skatteverkets kontroll.` }, { q: `Hur länge måste personalliggaren sparas?`, a: `Minst två år efter att byggprojektet är slutfört. Med en digital personalliggare sker arkiveringen automatiskt.` }] },
  { slug: `kan-personal-registrera-bankid`, title: `Kan personal registrera sig med BankID?`, date: `2026-05-16`, updatedAt: `2026-05-16`, excerpt: `Ja – med BankID kan personalen legitimera sig direkt i personalliggaren. Så fungerar inloggning med BankID på byggarbetsplatsen.`, keywords: [`personalliggare BankID`, `personalliggare`, `personalliggare bygg`, `Byggliggaren`, `digital personalliggare`, `Skatteverket personalliggare`], content: [{ type: `p`, text: `Ja – med BankID kan personalen legitimera sig direkt i personalliggaren. Så fungerar inloggning med BankID på byggarbetsplatsen. I den här artikeln går vi igenom svaret i detalj – och kopplar det till [Skatteverkets krav på personalliggare](/krav) och hur en modern [digital personalliggare](/digital-personalliggare) förenklar vardagen på bygget.` }, { type: `h2`, text: `Kort svar` }, { type: `p`, text: `Ja – med BankID kan personalen legitimera sig direkt i personalliggaren. Så fungerar inloggning med BankID på byggarbetsplatsen.` }, { type: `h2`, text: `Vad säger reglerna?` }, { type: `p`, text: `Skatteverket kräver personalliggare på byggarbetsplatser där den sammanlagda byggkostnaden överstiger fyra prisbasbelopp (ca 240 000 kr under 2026). Kravet gäller från byggstart till slutbesiktning – oavsett om det är nybyggnation, renovering, [ROT-arbete](/personalliggare-rot-id06) eller [mark- och anläggningsarbete](/personalliggare-mark-anlaggning). Läs mer under [personalliggare bygg](/personalliggare-bygg).` }, { type: `h2`, text: `Så gör du i praktiken` }, { type: `p`, text: `Med en [digital personalliggare](/digital-personalliggare) som Byggliggaren skapar du ett projekt, sätter upp en QR-kod vid ingången och låter personal och underentreprenörer checka in via mobilen. Uppgifterna arkiveras automatiskt i två år – vilket är minimikravet från Skatteverket. Det kostar [299 kr per projekt och månad](/pris) utan bindningstid, och både [webb och app](/personalliggare-app) ingår.` }, { type: `h2`, text: `Varför Byggliggaren?` }, { type: `p`, text: `Byggliggaren är byggd för att vara enkel: inga ID06-brickor behövs, inga installationer i grindar, ingen utbildning krävs. Se hur vi står oss i vår [jämförelse av personalliggare](/jamfor), eller testa direkt i [funktionsöversikten](/funktion). Är du osäker på om ditt projekt kräver personalliggare kan du använda [vår guide](/behover-jag-personalliggare).` }], faq: [{ q: `Kan personal registrera sig med BankID?`, a: `Ja – med BankID kan personalen legitimera sig direkt i personalliggaren. Så fungerar inloggning med BankID på byggarbetsplatsen.` }, { q: `Vad kostar en digital personalliggare?`, a: `Byggliggaren kostar 299 kr/månad per projekt utan bindningstid. Både webbversion och mobilapp ingår, liksom automatisk arkivering i minst två år.` }, { q: `Behöver jag ID06 för att uppfylla Skatteverkets krav?`, a: `Nej. ID06 är en branschstandard, inte ett lagkrav. En digital personalliggare med namn, personnummer, arbetsgivare och tider räcker för att klara Skatteverkets kontroll.` }, { q: `Hur länge måste personalliggaren sparas?`, a: `Minst två år efter att byggprojektet är slutfört. Med en digital personalliggare sker arkiveringen automatiskt.` }] },
  { slug: `personalliggare-flera-arbetsplatser`, title: `Hur fungerar personalliggare vid flera arbetsplatser?`, date: `2026-05-18`, updatedAt: `2026-05-18`, excerpt: `Har du flera byggprojekt samtidigt? Så administrerar du personalliggare för flera arbetsplatser – utan att blanda ihop dem.`, keywords: [`personalliggare flera arbetsplatser`, `personalliggare`, `personalliggare bygg`, `Byggliggaren`, `digital personalliggare`, `Skatteverket personalliggare`], content: [{ type: `p`, text: `Har du flera byggprojekt samtidigt? Så administrerar du personalliggare för flera arbetsplatser – utan att blanda ihop dem. I den här artikeln går vi igenom svaret i detalj – och kopplar det till [Skatteverkets krav på personalliggare](/krav) och hur en modern [digital personalliggare](/digital-personalliggare) förenklar vardagen på bygget.` }, { type: `h2`, text: `Kort svar` }, { type: `p`, text: `Har du flera byggprojekt samtidigt? Så administrerar du personalliggare för flera arbetsplatser – utan att blanda ihop dem.` }, { type: `h2`, text: `Vad säger reglerna?` }, { type: `p`, text: `Skatteverket kräver personalliggare på byggarbetsplatser där den sammanlagda byggkostnaden överstiger fyra prisbasbelopp (ca 240 000 kr under 2026). Kravet gäller från byggstart till slutbesiktning – oavsett om det är nybyggnation, renovering, [ROT-arbete](/personalliggare-rot-id06) eller [mark- och anläggningsarbete](/personalliggare-mark-anlaggning). Läs mer under [personalliggare bygg](/personalliggare-bygg).` }, { type: `h2`, text: `Så gör du i praktiken` }, { type: `p`, text: `Med en [digital personalliggare](/digital-personalliggare) som Byggliggaren skapar du ett projekt, sätter upp en QR-kod vid ingången och låter personal och underentreprenörer checka in via mobilen. Uppgifterna arkiveras automatiskt i två år – vilket är minimikravet från Skatteverket. Det kostar [299 kr per projekt och månad](/pris) utan bindningstid, och både [webb och app](/personalliggare-app) ingår.` }, { type: `h2`, text: `Varför Byggliggaren?` }, { type: `p`, text: `Byggliggaren är byggd för att vara enkel: inga ID06-brickor behövs, inga installationer i grindar, ingen utbildning krävs. Se hur vi står oss i vår [jämförelse av personalliggare](/jamfor), eller testa direkt i [funktionsöversikten](/funktion). Är du osäker på om ditt projekt kräver personalliggare kan du använda [vår guide](/behover-jag-personalliggare).` }], faq: [{ q: `Hur fungerar personalliggare vid flera arbetsplatser?`, a: `Har du flera byggprojekt samtidigt? Så administrerar du personalliggare för flera arbetsplatser – utan att blanda ihop dem.` }, { q: `Vad kostar en digital personalliggare?`, a: `Byggliggaren kostar 299 kr/månad per projekt utan bindningstid. Både webbversion och mobilapp ingår, liksom automatisk arkivering i minst två år.` }, { q: `Behöver jag ID06 för att uppfylla Skatteverkets krav?`, a: `Nej. ID06 är en branschstandard, inte ett lagkrav. En digital personalliggare med namn, personnummer, arbetsgivare och tider räcker för att klara Skatteverkets kontroll.` }, { q: `Hur länge måste personalliggaren sparas?`, a: `Minst två år efter att byggprojektet är slutfört. Med en digital personalliggare sker arkiveringen automatiskt.` }] },
  { slug: `hantera-andringar-personalstyrkan`, title: `Hur hanterar man ändringar i personalstyrkan?`, date: `2026-05-20`, updatedAt: `2026-05-20`, excerpt: `När personal kommer och går ska personalliggaren uppdateras samma dag. Så hanterar du snabbt nya UE, sjukskrivningar och avslutade anställningar.`, keywords: [`ändringar personalstyrka personalliggare`, `personalliggare`, `personalliggare bygg`, `Byggliggaren`, `digital personalliggare`, `Skatteverket personalliggare`], content: [{ type: `p`, text: `När personal kommer och går ska personalliggaren uppdateras samma dag. Så hanterar du snabbt nya UE, sjukskrivningar och avslutade anställningar. I den här artikeln går vi igenom svaret i detalj – och kopplar det till [Skatteverkets krav på personalliggare](/krav) och hur en modern [digital personalliggare](/digital-personalliggare) förenklar vardagen på bygget.` }, { type: `h2`, text: `Kort svar` }, { type: `p`, text: `När personal kommer och går ska personalliggaren uppdateras samma dag. Så hanterar du snabbt nya UE, sjukskrivningar och avslutade anställningar.` }, { type: `h2`, text: `Vad säger reglerna?` }, { type: `p`, text: `Skatteverket kräver personalliggare på byggarbetsplatser där den sammanlagda byggkostnaden överstiger fyra prisbasbelopp (ca 240 000 kr under 2026). Kravet gäller från byggstart till slutbesiktning – oavsett om det är nybyggnation, renovering, [ROT-arbete](/personalliggare-rot-id06) eller [mark- och anläggningsarbete](/personalliggare-mark-anlaggning). Läs mer under [personalliggare bygg](/personalliggare-bygg).` }, { type: `h2`, text: `Så gör du i praktiken` }, { type: `p`, text: `Med en [digital personalliggare](/digital-personalliggare) som Byggliggaren skapar du ett projekt, sätter upp en QR-kod vid ingången och låter personal och underentreprenörer checka in via mobilen. Uppgifterna arkiveras automatiskt i två år – vilket är minimikravet från Skatteverket. Det kostar [299 kr per projekt och månad](/pris) utan bindningstid, och både [webb och app](/personalliggare-app) ingår.` }, { type: `h2`, text: `Varför Byggliggaren?` }, { type: `p`, text: `Byggliggaren är byggd för att vara enkel: inga ID06-brickor behövs, inga installationer i grindar, ingen utbildning krävs. Se hur vi står oss i vår [jämförelse av personalliggare](/jamfor), eller testa direkt i [funktionsöversikten](/funktion). Är du osäker på om ditt projekt kräver personalliggare kan du använda [vår guide](/behover-jag-personalliggare).` }], faq: [{ q: `Hur hanterar man ändringar i personalstyrkan?`, a: `När personal kommer och går ska personalliggaren uppdateras samma dag. Så hanterar du snabbt nya UE, sjukskrivningar och avslutade anställningar.` }, { q: `Vad kostar en digital personalliggare?`, a: `Byggliggaren kostar 299 kr/månad per projekt utan bindningstid. Både webbversion och mobilapp ingår, liksom automatisk arkivering i minst två år.` }, { q: `Behöver jag ID06 för att uppfylla Skatteverkets krav?`, a: `Nej. ID06 är en branschstandard, inte ett lagkrav. En digital personalliggare med namn, personnummer, arbetsgivare och tider räcker för att klara Skatteverkets kontroll.` }, { q: `Hur länge måste personalliggaren sparas?`, a: `Minst två år efter att byggprojektet är slutfört. Med en digital personalliggare sker arkiveringen automatiskt.` }] },
  { slug: `hur-kontrollerar-skatteverket-personalliggare`, title: `Hur kontrollerar Skatteverket personalliggare på byggarbetsplatser?`, date: `2026-05-21`, updatedAt: `2026-05-21`, excerpt: `Så går en Skatteverkskontroll till på byggarbetsplatsen – från oanmält besök till avstämning mot varje person på plats.`, keywords: [`Skatteverket kontroll personalliggare`, `personalliggare`, `personalliggare bygg`, `Byggliggaren`, `digital personalliggare`, `Skatteverket personalliggare`], content: [{ type: `p`, text: `Så går en Skatteverkskontroll till på byggarbetsplatsen – från oanmält besök till avstämning mot varje person på plats. I den här artikeln går vi igenom svaret i detalj – och kopplar det till [Skatteverkets krav på personalliggare](/krav) och hur en modern [digital personalliggare](/digital-personalliggare) förenklar vardagen på bygget.` }, { type: `h2`, text: `Kort svar` }, { type: `p`, text: `Så går en Skatteverkskontroll till på byggarbetsplatsen – från oanmält besök till avstämning mot varje person på plats.` }, { type: `h2`, text: `Vad säger reglerna?` }, { type: `p`, text: `Skatteverket kräver personalliggare på byggarbetsplatser där den sammanlagda byggkostnaden överstiger fyra prisbasbelopp (ca 240 000 kr under 2026). Kravet gäller från byggstart till slutbesiktning – oavsett om det är nybyggnation, renovering, [ROT-arbete](/personalliggare-rot-id06) eller [mark- och anläggningsarbete](/personalliggare-mark-anlaggning). Läs mer under [personalliggare bygg](/personalliggare-bygg).` }, { type: `h2`, text: `Så gör du i praktiken` }, { type: `p`, text: `Med en [digital personalliggare](/digital-personalliggare) som Byggliggaren skapar du ett projekt, sätter upp en QR-kod vid ingången och låter personal och underentreprenörer checka in via mobilen. Uppgifterna arkiveras automatiskt i två år – vilket är minimikravet från Skatteverket. Det kostar [299 kr per projekt och månad](/pris) utan bindningstid, och både [webb och app](/personalliggare-app) ingår.` }, { type: `h2`, text: `Varför Byggliggaren?` }, { type: `p`, text: `Byggliggaren är byggd för att vara enkel: inga ID06-brickor behövs, inga installationer i grindar, ingen utbildning krävs. Se hur vi står oss i vår [jämförelse av personalliggare](/jamfor), eller testa direkt i [funktionsöversikten](/funktion). Är du osäker på om ditt projekt kräver personalliggare kan du använda [vår guide](/behover-jag-personalliggare).` }], faq: [{ q: `Hur kontrollerar Skatteverket personalliggare på byggarbetsplatser?`, a: `Så går en Skatteverkskontroll till på byggarbetsplatsen – från oanmält besök till avstämning mot varje person på plats.` }, { q: `Vad kostar en digital personalliggare?`, a: `Byggliggaren kostar 299 kr/månad per projekt utan bindningstid. Både webbversion och mobilapp ingår, liksom automatisk arkivering i minst två år.` }, { q: `Behöver jag ID06 för att uppfylla Skatteverkets krav?`, a: `Nej. ID06 är en branschstandard, inte ett lagkrav. En digital personalliggare med namn, personnummer, arbetsgivare och tider räcker för att klara Skatteverkets kontroll.` }, { q: `Hur länge måste personalliggaren sparas?`, a: `Minst två år efter att byggprojektet är slutfört. Med en digital personalliggare sker arkiveringen automatiskt.` }] },
  { slug: `vad-tittar-skatteverket-efter-kontroll`, title: `Vad tittar Skatteverket efter vid en kontroll?`, date: `2026-05-23`, updatedAt: `2026-05-23`, excerpt: `Det här kontrollerar Skatteverkets inspektörer när de kommer på oanmält besök – och de vanligaste felen som ger kontrollavgift.`, keywords: [`Skatteverket kontroll bygg`, `personalliggare`, `personalliggare bygg`, `Byggliggaren`, `digital personalliggare`, `Skatteverket personalliggare`], content: [{ type: `p`, text: `Det här kontrollerar Skatteverkets inspektörer när de kommer på oanmält besök – och de vanligaste felen som ger kontrollavgift. I den här artikeln går vi igenom svaret i detalj – och kopplar det till [Skatteverkets krav på personalliggare](/krav) och hur en modern [digital personalliggare](/digital-personalliggare) förenklar vardagen på bygget.` }, { type: `h2`, text: `Kort svar` }, { type: `p`, text: `Det här kontrollerar Skatteverkets inspektörer när de kommer på oanmält besök – och de vanligaste felen som ger kontrollavgift.` }, { type: `h2`, text: `Vad säger reglerna?` }, { type: `p`, text: `Skatteverket kräver personalliggare på byggarbetsplatser där den sammanlagda byggkostnaden överstiger fyra prisbasbelopp (ca 240 000 kr under 2026). Kravet gäller från byggstart till slutbesiktning – oavsett om det är nybyggnation, renovering, [ROT-arbete](/personalliggare-rot-id06) eller [mark- och anläggningsarbete](/personalliggare-mark-anlaggning). Läs mer under [personalliggare bygg](/personalliggare-bygg).` }, { type: `h2`, text: `Så gör du i praktiken` }, { type: `p`, text: `Med en [digital personalliggare](/digital-personalliggare) som Byggliggaren skapar du ett projekt, sätter upp en QR-kod vid ingången och låter personal och underentreprenörer checka in via mobilen. Uppgifterna arkiveras automatiskt i två år – vilket är minimikravet från Skatteverket. Det kostar [299 kr per projekt och månad](/pris) utan bindningstid, och både [webb och app](/personalliggare-app) ingår.` }, { type: `h2`, text: `Varför Byggliggaren?` }, { type: `p`, text: `Byggliggaren är byggd för att vara enkel: inga ID06-brickor behövs, inga installationer i grindar, ingen utbildning krävs. Se hur vi står oss i vår [jämförelse av personalliggare](/jamfor), eller testa direkt i [funktionsöversikten](/funktion). Är du osäker på om ditt projekt kräver personalliggare kan du använda [vår guide](/behover-jag-personalliggare).` }], faq: [{ q: `Vad tittar Skatteverket efter vid en kontroll?`, a: `Det här kontrollerar Skatteverkets inspektörer när de kommer på oanmält besök – och de vanligaste felen som ger kontrollavgift.` }, { q: `Vad kostar en digital personalliggare?`, a: `Byggliggaren kostar 299 kr/månad per projekt utan bindningstid. Både webbversion och mobilapp ingår, liksom automatisk arkivering i minst två år.` }, { q: `Behöver jag ID06 för att uppfylla Skatteverkets krav?`, a: `Nej. ID06 är en branschstandard, inte ett lagkrav. En digital personalliggare med namn, personnummer, arbetsgivare och tider räcker för att klara Skatteverkets kontroll.` }, { q: `Hur länge måste personalliggaren sparas?`, a: `Minst två år efter att byggprojektet är slutfört. Med en digital personalliggare sker arkiveringen automatiskt.` }] },
  { slug: `vilka-boter-fel-personalliggaren`, title: `Vilka böter får man om personalliggaren är fel?`, date: `2026-05-24`, updatedAt: `2026-05-24`, excerpt: `Fel eller saknad personalliggare kan kosta 25 000 kr per kontroll, plus 2 500 kr per oregistrerad person. Här är hela avgiftstrappan.`, keywords: [`böter personalliggare fel`, `personalliggare`, `personalliggare bygg`, `Byggliggaren`, `digital personalliggare`, `Skatteverket personalliggare`], content: [{ type: `p`, text: `Fel eller saknad personalliggare kan kosta 25 000 kr per kontroll, plus 2 500 kr per oregistrerad person. Här är hela avgiftstrappan. I den här artikeln går vi igenom svaret i detalj – och kopplar det till [Skatteverkets krav på personalliggare](/krav) och hur en modern [digital personalliggare](/digital-personalliggare) förenklar vardagen på bygget.` }, { type: `h2`, text: `Kort svar` }, { type: `p`, text: `Fel eller saknad personalliggare kan kosta 25 000 kr per kontroll, plus 2 500 kr per oregistrerad person. Här är hela avgiftstrappan.` }, { type: `h2`, text: `Vad säger reglerna?` }, { type: `p`, text: `Skatteverket kräver personalliggare på byggarbetsplatser där den sammanlagda byggkostnaden överstiger fyra prisbasbelopp (ca 240 000 kr under 2026). Kravet gäller från byggstart till slutbesiktning – oavsett om det är nybyggnation, renovering, [ROT-arbete](/personalliggare-rot-id06) eller [mark- och anläggningsarbete](/personalliggare-mark-anlaggning). Läs mer under [personalliggare bygg](/personalliggare-bygg).` }, { type: `h2`, text: `Så gör du i praktiken` }, { type: `p`, text: `Med en [digital personalliggare](/digital-personalliggare) som Byggliggaren skapar du ett projekt, sätter upp en QR-kod vid ingången och låter personal och underentreprenörer checka in via mobilen. Uppgifterna arkiveras automatiskt i två år – vilket är minimikravet från Skatteverket. Det kostar [299 kr per projekt och månad](/pris) utan bindningstid, och både [webb och app](/personalliggare-app) ingår.` }, { type: `h2`, text: `Varför Byggliggaren?` }, { type: `p`, text: `Byggliggaren är byggd för att vara enkel: inga ID06-brickor behövs, inga installationer i grindar, ingen utbildning krävs. Se hur vi står oss i vår [jämförelse av personalliggare](/jamfor), eller testa direkt i [funktionsöversikten](/funktion). Är du osäker på om ditt projekt kräver personalliggare kan du använda [vår guide](/behover-jag-personalliggare).` }], faq: [{ q: `Vilka böter får man om personalliggaren är fel?`, a: `Fel eller saknad personalliggare kan kosta 25 000 kr per kontroll, plus 2 500 kr per oregistrerad person. Här är hela avgiftstrappan.` }, { q: `Vad kostar en digital personalliggare?`, a: `Byggliggaren kostar 299 kr/månad per projekt utan bindningstid. Både webbversion och mobilapp ingår, liksom automatisk arkivering i minst två år.` }, { q: `Behöver jag ID06 för att uppfylla Skatteverkets krav?`, a: `Nej. ID06 är en branschstandard, inte ett lagkrav. En digital personalliggare med namn, personnummer, arbetsgivare och tider räcker för att klara Skatteverkets kontroll.` }, { q: `Hur länge måste personalliggaren sparas?`, a: `Minst två år efter att byggprojektet är slutfört. Med en digital personalliggare sker arkiveringen automatiskt.` }] },
  { slug: `hur-hog-kontrollavgift-personalliggare`, title: `Hur hög är kontrollavgiften för fel i personalliggaren?`, date: `2026-05-26`, updatedAt: `2026-05-26`, excerpt: `Kontrollavgiften för fel personalliggare är 25 000 kr grundavgift + 2 500 kr per oregistrerad person – och avgiften kan upprepas.`, keywords: [`kontrollavgift personalliggare`, `personalliggare`, `personalliggare bygg`, `Byggliggaren`, `digital personalliggare`, `Skatteverket personalliggare`], content: [{ type: `p`, text: `Kontrollavgiften för fel personalliggare är 25 000 kr grundavgift + 2 500 kr per oregistrerad person – och avgiften kan upprepas. I den här artikeln går vi igenom svaret i detalj – och kopplar det till [Skatteverkets krav på personalliggare](/krav) och hur en modern [digital personalliggare](/digital-personalliggare) förenklar vardagen på bygget.` }, { type: `h2`, text: `Kort svar` }, { type: `p`, text: `Kontrollavgiften för fel personalliggare är 25 000 kr grundavgift + 2 500 kr per oregistrerad person – och avgiften kan upprepas.` }, { type: `h2`, text: `Vad säger reglerna?` }, { type: `p`, text: `Skatteverket kräver personalliggare på byggarbetsplatser där den sammanlagda byggkostnaden överstiger fyra prisbasbelopp (ca 240 000 kr under 2026). Kravet gäller från byggstart till slutbesiktning – oavsett om det är nybyggnation, renovering, [ROT-arbete](/personalliggare-rot-id06) eller [mark- och anläggningsarbete](/personalliggare-mark-anlaggning). Läs mer under [personalliggare bygg](/personalliggare-bygg).` }, { type: `h2`, text: `Så gör du i praktiken` }, { type: `p`, text: `Med en [digital personalliggare](/digital-personalliggare) som Byggliggaren skapar du ett projekt, sätter upp en QR-kod vid ingången och låter personal och underentreprenörer checka in via mobilen. Uppgifterna arkiveras automatiskt i två år – vilket är minimikravet från Skatteverket. Det kostar [299 kr per projekt och månad](/pris) utan bindningstid, och både [webb och app](/personalliggare-app) ingår.` }, { type: `h2`, text: `Varför Byggliggaren?` }, { type: `p`, text: `Byggliggaren är byggd för att vara enkel: inga ID06-brickor behövs, inga installationer i grindar, ingen utbildning krävs. Se hur vi står oss i vår [jämförelse av personalliggare](/jamfor), eller testa direkt i [funktionsöversikten](/funktion). Är du osäker på om ditt projekt kräver personalliggare kan du använda [vår guide](/behover-jag-personalliggare).` }], faq: [{ q: `Hur hög är kontrollavgiften för fel i personalliggaren?`, a: `Kontrollavgiften för fel personalliggare är 25 000 kr grundavgift + 2 500 kr per oregistrerad person – och avgiften kan upprepas.` }, { q: `Vad kostar en digital personalliggare?`, a: `Byggliggaren kostar 299 kr/månad per projekt utan bindningstid. Både webbversion och mobilapp ingår, liksom automatisk arkivering i minst två år.` }, { q: `Behöver jag ID06 för att uppfylla Skatteverkets krav?`, a: `Nej. ID06 är en branschstandard, inte ett lagkrav. En digital personalliggare med namn, personnummer, arbetsgivare och tider räcker för att klara Skatteverkets kontroll.` }, { q: `Hur länge måste personalliggaren sparas?`, a: `Minst två år efter att byggprojektet är slutfört. Med en digital personalliggare sker arkiveringen automatiskt.` }] },
  { slug: `kan-skatteverket-oanmalda-besok`, title: `Kan Skatteverket göra oanmälda besök?`, date: `2026-05-28`, updatedAt: `2026-05-28`, excerpt: `Ja – Skatteverket har rätt att göra oanmälda kontroller på byggarbetsplatser. Så förbereder du dig så att kontrollen alltid går smidigt.`, keywords: [`Skatteverket oanmält besök`, `personalliggare`, `personalliggare bygg`, `Byggliggaren`, `digital personalliggare`, `Skatteverket personalliggare`], content: [{ type: `p`, text: `Ja – Skatteverket har rätt att göra oanmälda kontroller på byggarbetsplatser. Så förbereder du dig så att kontrollen alltid går smidigt. I den här artikeln går vi igenom svaret i detalj – och kopplar det till [Skatteverkets krav på personalliggare](/krav) och hur en modern [digital personalliggare](/digital-personalliggare) förenklar vardagen på bygget.` }, { type: `h2`, text: `Kort svar` }, { type: `p`, text: `Ja – Skatteverket har rätt att göra oanmälda kontroller på byggarbetsplatser. Så förbereder du dig så att kontrollen alltid går smidigt.` }, { type: `h2`, text: `Vad säger reglerna?` }, { type: `p`, text: `Skatteverket kräver personalliggare på byggarbetsplatser där den sammanlagda byggkostnaden överstiger fyra prisbasbelopp (ca 240 000 kr under 2026). Kravet gäller från byggstart till slutbesiktning – oavsett om det är nybyggnation, renovering, [ROT-arbete](/personalliggare-rot-id06) eller [mark- och anläggningsarbete](/personalliggare-mark-anlaggning). Läs mer under [personalliggare bygg](/personalliggare-bygg).` }, { type: `h2`, text: `Så gör du i praktiken` }, { type: `p`, text: `Med en [digital personalliggare](/digital-personalliggare) som Byggliggaren skapar du ett projekt, sätter upp en QR-kod vid ingången och låter personal och underentreprenörer checka in via mobilen. Uppgifterna arkiveras automatiskt i två år – vilket är minimikravet från Skatteverket. Det kostar [299 kr per projekt och månad](/pris) utan bindningstid, och både [webb och app](/personalliggare-app) ingår.` }, { type: `h2`, text: `Varför Byggliggaren?` }, { type: `p`, text: `Byggliggaren är byggd för att vara enkel: inga ID06-brickor behövs, inga installationer i grindar, ingen utbildning krävs. Se hur vi står oss i vår [jämförelse av personalliggare](/jamfor), eller testa direkt i [funktionsöversikten](/funktion). Är du osäker på om ditt projekt kräver personalliggare kan du använda [vår guide](/behover-jag-personalliggare).` }], faq: [{ q: `Kan Skatteverket göra oanmälda besök?`, a: `Ja – Skatteverket har rätt att göra oanmälda kontroller på byggarbetsplatser. Så förbereder du dig så att kontrollen alltid går smidigt.` }, { q: `Vad kostar en digital personalliggare?`, a: `Byggliggaren kostar 299 kr/månad per projekt utan bindningstid. Både webbversion och mobilapp ingår, liksom automatisk arkivering i minst två år.` }, { q: `Behöver jag ID06 för att uppfylla Skatteverkets krav?`, a: `Nej. ID06 är en branschstandard, inte ett lagkrav. En digital personalliggare med namn, personnummer, arbetsgivare och tider räcker för att klara Skatteverkets kontroll.` }, { q: `Hur länge måste personalliggaren sparas?`, a: `Minst två år efter att byggprojektet är slutfört. Med en digital personalliggare sker arkiveringen automatiskt.` }] },
  { slug: `undvik-problem-skatteverkskontroll`, title: `Hur undviker man problem vid en Skatteverkskontroll?`, date: `2026-05-29`, updatedAt: `2026-05-29`, excerpt: `Fem konkreta rutiner som gör att du klarar Skatteverkets oanmälda kontroll av personalliggare utan anmärkning.`, keywords: [`Skatteverkskontroll bygg`, `personalliggare`, `personalliggare bygg`, `Byggliggaren`, `digital personalliggare`, `Skatteverket personalliggare`], content: [{ type: `p`, text: `Fem konkreta rutiner som gör att du klarar Skatteverkets oanmälda kontroll av personalliggare utan anmärkning. I den här artikeln går vi igenom svaret i detalj – och kopplar det till [Skatteverkets krav på personalliggare](/krav) och hur en modern [digital personalliggare](/digital-personalliggare) förenklar vardagen på bygget.` }, { type: `h2`, text: `Kort svar` }, { type: `p`, text: `Fem konkreta rutiner som gör att du klarar Skatteverkets oanmälda kontroll av personalliggare utan anmärkning.` }, { type: `h2`, text: `Vad säger reglerna?` }, { type: `p`, text: `Skatteverket kräver personalliggare på byggarbetsplatser där den sammanlagda byggkostnaden överstiger fyra prisbasbelopp (ca 240 000 kr under 2026). Kravet gäller från byggstart till slutbesiktning – oavsett om det är nybyggnation, renovering, [ROT-arbete](/personalliggare-rot-id06) eller [mark- och anläggningsarbete](/personalliggare-mark-anlaggning). Läs mer under [personalliggare bygg](/personalliggare-bygg).` }, { type: `h2`, text: `Så gör du i praktiken` }, { type: `p`, text: `Med en [digital personalliggare](/digital-personalliggare) som Byggliggaren skapar du ett projekt, sätter upp en QR-kod vid ingången och låter personal och underentreprenörer checka in via mobilen. Uppgifterna arkiveras automatiskt i två år – vilket är minimikravet från Skatteverket. Det kostar [299 kr per projekt och månad](/pris) utan bindningstid, och både [webb och app](/personalliggare-app) ingår.` }, { type: `h2`, text: `Varför Byggliggaren?` }, { type: `p`, text: `Byggliggaren är byggd för att vara enkel: inga ID06-brickor behövs, inga installationer i grindar, ingen utbildning krävs. Se hur vi står oss i vår [jämförelse av personalliggare](/jamfor), eller testa direkt i [funktionsöversikten](/funktion). Är du osäker på om ditt projekt kräver personalliggare kan du använda [vår guide](/behover-jag-personalliggare).` }], faq: [{ q: `Hur undviker man problem vid en Skatteverkskontroll?`, a: `Fem konkreta rutiner som gör att du klarar Skatteverkets oanmälda kontroll av personalliggare utan anmärkning.` }, { q: `Vad kostar en digital personalliggare?`, a: `Byggliggaren kostar 299 kr/månad per projekt utan bindningstid. Både webbversion och mobilapp ingår, liksom automatisk arkivering i minst två år.` }, { q: `Behöver jag ID06 för att uppfylla Skatteverkets krav?`, a: `Nej. ID06 är en branschstandard, inte ett lagkrav. En digital personalliggare med namn, personnummer, arbetsgivare och tider räcker för att klara Skatteverkets kontroll.` }, { q: `Hur länge måste personalliggaren sparas?`, a: `Minst två år efter att byggprojektet är slutfört. Med en digital personalliggare sker arkiveringen automatiskt.` }] },
  { slug: `vilken-digital-personalliggare-bast-byggforetag`, title: `Vilken digital personalliggare är bäst för byggföretag?`, date: `2026-05-31`, updatedAt: `2026-05-31`, excerpt: `Vi rangordnar digitala personalliggare för byggföretag 2026 utifrån pris, funktion och användarvänlighet. Så väljer du rätt.`, keywords: [`digital personalliggare byggföretag`, `personalliggare`, `personalliggare bygg`, `Byggliggaren`, `digital personalliggare`, `Skatteverket personalliggare`], content: [{ type: `p`, text: `Vi rangordnar digitala personalliggare för byggföretag 2026 utifrån pris, funktion och användarvänlighet. Så väljer du rätt. I den här artikeln går vi igenom svaret i detalj – och kopplar det till [Skatteverkets krav på personalliggare](/krav) och hur en modern [digital personalliggare](/digital-personalliggare) förenklar vardagen på bygget.` }, { type: `h2`, text: `Kort svar` }, { type: `p`, text: `Vi rangordnar digitala personalliggare för byggföretag 2026 utifrån pris, funktion och användarvänlighet. Så väljer du rätt.` }, { type: `h2`, text: `Vad säger reglerna?` }, { type: `p`, text: `Skatteverket kräver personalliggare på byggarbetsplatser där den sammanlagda byggkostnaden överstiger fyra prisbasbelopp (ca 240 000 kr under 2026). Kravet gäller från byggstart till slutbesiktning – oavsett om det är nybyggnation, renovering, [ROT-arbete](/personalliggare-rot-id06) eller [mark- och anläggningsarbete](/personalliggare-mark-anlaggning). Läs mer under [personalliggare bygg](/personalliggare-bygg).` }, { type: `h2`, text: `Så gör du i praktiken` }, { type: `p`, text: `Med en [digital personalliggare](/digital-personalliggare) som Byggliggaren skapar du ett projekt, sätter upp en QR-kod vid ingången och låter personal och underentreprenörer checka in via mobilen. Uppgifterna arkiveras automatiskt i två år – vilket är minimikravet från Skatteverket. Det kostar [299 kr per projekt och månad](/pris) utan bindningstid, och både [webb och app](/personalliggare-app) ingår.` }, { type: `h2`, text: `Varför Byggliggaren?` }, { type: `p`, text: `Byggliggaren är byggd för att vara enkel: inga ID06-brickor behövs, inga installationer i grindar, ingen utbildning krävs. Se hur vi står oss i vår [jämförelse av personalliggare](/jamfor), eller testa direkt i [funktionsöversikten](/funktion). Är du osäker på om ditt projekt kräver personalliggare kan du använda [vår guide](/behover-jag-personalliggare).` }], faq: [{ q: `Vilken digital personalliggare är bäst för byggföretag?`, a: `Vi rangordnar digitala personalliggare för byggföretag 2026 utifrån pris, funktion och användarvänlighet. Så väljer du rätt.` }, { q: `Vad kostar en digital personalliggare?`, a: `Byggliggaren kostar 299 kr/månad per projekt utan bindningstid. Både webbversion och mobilapp ingår, liksom automatisk arkivering i minst två år.` }, { q: `Behöver jag ID06 för att uppfylla Skatteverkets krav?`, a: `Nej. ID06 är en branschstandard, inte ett lagkrav. En digital personalliggare med namn, personnummer, arbetsgivare och tider räcker för att klara Skatteverkets kontroll.` }, { q: `Hur länge måste personalliggaren sparas?`, a: `Minst två år efter att byggprojektet är slutfört. Med en digital personalliggare sker arkiveringen automatiskt.` }] },
  { slug: `vad-kostar-personalliggare-bygg`, title: `Vad kostar en personalliggare för bygg?`, date: `2026-06-02`, updatedAt: `2026-06-02`, excerpt: `En digital personalliggare för bygg kostar från 299 kr/månad per projekt. Så mycket kostar de olika alternativen 2026.`, keywords: [`personalliggare pris`, `personalliggare`, `personalliggare bygg`, `Byggliggaren`, `digital personalliggare`, `Skatteverket personalliggare`], content: [{ type: `p`, text: `En digital personalliggare för bygg kostar från [299 kr per projekt och månad](/pris). Så mycket kostar de olika alternativen 2026. I den här artikeln går vi igenom svaret i detalj – och kopplar det till [Skatteverkets krav på personalliggare](/krav) och hur en modern [digital personalliggare](/digital-personalliggare) förenklar vardagen på bygget.` }, { type: `h2`, text: `Kort svar` }, { type: `p`, text: `En digital personalliggare för bygg kostar från 299 kr/månad per projekt. Så mycket kostar de olika alternativen 2026.` }, { type: `h2`, text: `Vad säger reglerna?` }, { type: `p`, text: `Skatteverket kräver personalliggare på byggarbetsplatser där den sammanlagda byggkostnaden överstiger fyra prisbasbelopp (ca 240 000 kr under 2026). Kravet gäller från byggstart till slutbesiktning – oavsett om det är nybyggnation, renovering, [ROT-arbete](/personalliggare-rot-id06) eller [mark- och anläggningsarbete](/personalliggare-mark-anlaggning). Läs mer under [personalliggare bygg](/personalliggare-bygg).` }, { type: `h2`, text: `Så gör du i praktiken` }, { type: `p`, text: `Med en [digital personalliggare](/digital-personalliggare) som Byggliggaren skapar du ett projekt, sätter upp en QR-kod vid ingången och låter personal och underentreprenörer checka in via mobilen. Uppgifterna arkiveras automatiskt i två år – vilket är minimikravet från Skatteverket. Det kostar 299 kr/månad per projekt utan bindningstid, och både [webb och app](/personalliggare-app) ingår.` }, { type: `h2`, text: `Varför Byggliggaren?` }, { type: `p`, text: `Byggliggaren är byggd för att vara enkel: inga ID06-brickor behövs, inga installationer i grindar, ingen utbildning krävs. Se hur vi står oss i vår [jämförelse av personalliggare](/jamfor), eller testa direkt i [funktionsöversikten](/funktion). Är du osäker på om ditt projekt kräver personalliggare kan du använda [vår guide](/behover-jag-personalliggare).` }], faq: [{ q: `Vad kostar en personalliggare för bygg?`, a: `En digital personalliggare för bygg kostar från 299 kr/månad per projekt. Så mycket kostar de olika alternativen 2026.` }, { q: `Vad kostar en digital personalliggare?`, a: `Byggliggaren kostar 299 kr/månad per projekt utan bindningstid. Både webbversion och mobilapp ingår, liksom automatisk arkivering i minst två år.` }, { q: `Behöver jag ID06 för att uppfylla Skatteverkets krav?`, a: `Nej. ID06 är en branschstandard, inte ett lagkrav. En digital personalliggare med namn, personnummer, arbetsgivare och tider räcker för att klara Skatteverkets kontroll.` }, { q: `Hur länge måste personalliggaren sparas?`, a: `Minst två år efter att byggprojektet är slutfört. Med en digital personalliggare sker arkiveringen automatiskt.` }] },
  { slug: `gratis-personalliggare-bygg`, title: `Finns det gratis personalliggare för bygg?`, date: `2026-06-03`, updatedAt: `2026-06-03`, excerpt: `Gratis personalliggare finns i pappersform, men digitala lösningar från 299 kr/månad sparar snabbt in kostnaden. Så resonerar du.`, keywords: [`gratis personalliggare bygg`, `personalliggare`, `personalliggare bygg`, `Byggliggaren`, `digital personalliggare`, `Skatteverket personalliggare`], content: [{ type: `p`, text: `Gratis personalliggare finns i pappersform, men digitala lösningar från 299 kr/månad sparar snabbt in kostnaden. Så resonerar du. I den här artikeln går vi igenom svaret i detalj – och kopplar det till [Skatteverkets krav på personalliggare](/krav) och hur en modern [digital personalliggare](/digital-personalliggare) förenklar vardagen på bygget.` }, { type: `h2`, text: `Kort svar` }, { type: `p`, text: `Gratis personalliggare finns i pappersform, men digitala lösningar från 299 kr/månad sparar snabbt in kostnaden. Så resonerar du.` }, { type: `h2`, text: `Vad säger reglerna?` }, { type: `p`, text: `Skatteverket kräver personalliggare på byggarbetsplatser där den sammanlagda byggkostnaden överstiger fyra prisbasbelopp (ca 240 000 kr under 2026). Kravet gäller från byggstart till slutbesiktning – oavsett om det är nybyggnation, renovering, [ROT-arbete](/personalliggare-rot-id06) eller [mark- och anläggningsarbete](/personalliggare-mark-anlaggning). Läs mer under [personalliggare bygg](/personalliggare-bygg).` }, { type: `h2`, text: `Så gör du i praktiken` }, { type: `p`, text: `Med en [digital personalliggare](/digital-personalliggare) som Byggliggaren skapar du ett projekt, sätter upp en QR-kod vid ingången och låter personal och underentreprenörer checka in via mobilen. Uppgifterna arkiveras automatiskt i två år – vilket är minimikravet från Skatteverket. Det kostar [299 kr per projekt och månad](/pris) utan bindningstid, och både [webb och app](/personalliggare-app) ingår.` }, { type: `h2`, text: `Varför Byggliggaren?` }, { type: `p`, text: `Byggliggaren är byggd för att vara enkel: inga ID06-brickor behövs, inga installationer i grindar, ingen utbildning krävs. Se hur vi står oss i vår [jämförelse av personalliggare](/jamfor), eller testa direkt i [funktionsöversikten](/funktion). Är du osäker på om ditt projekt kräver personalliggare kan du använda [vår guide](/behover-jag-personalliggare).` }], faq: [{ q: `Finns det gratis personalliggare för bygg?`, a: `Gratis personalliggare finns i pappersform, men digitala lösningar från 299 kr/månad sparar snabbt in kostnaden. Så resonerar du.` }, { q: `Vad kostar en digital personalliggare?`, a: `Byggliggaren kostar 299 kr/månad per projekt utan bindningstid. Både webbversion och mobilapp ingår, liksom automatisk arkivering i minst två år.` }, { q: `Behöver jag ID06 för att uppfylla Skatteverkets krav?`, a: `Nej. ID06 är en branschstandard, inte ett lagkrav. En digital personalliggare med namn, personnummer, arbetsgivare och tider räcker för att klara Skatteverkets kontroll.` }, { q: `Hur länge måste personalliggaren sparas?`, a: `Minst två år efter att byggprojektet är slutfört. Med en digital personalliggare sker arkiveringen automatiskt.` }] },
  { slug: `byta-system-personalliggare`, title: `Hur byter man system för personalliggare?`, date: `2026-06-05`, updatedAt: `2026-06-05`, excerpt: `Så byter du från papper eller Infobric till en modernare personalliggare – utan att förlora historik eller bryta mot kraven.`, keywords: [`byta personalliggare system`, `personalliggare`, `personalliggare bygg`, `Byggliggaren`, `digital personalliggare`, `Skatteverket personalliggare`], content: [{ type: `p`, text: `Så byter du från papper eller Infobric till en modernare personalliggare – utan att förlora historik eller bryta mot kraven. I den här artikeln går vi igenom svaret i detalj – och kopplar det till [Skatteverkets krav på personalliggare](/krav) och hur en modern [digital personalliggare](/digital-personalliggare) förenklar vardagen på bygget.` }, { type: `h2`, text: `Kort svar` }, { type: `p`, text: `Så byter du från papper eller Infobric till en modernare personalliggare – utan att förlora historik eller bryta mot kraven.` }, { type: `h2`, text: `Vad säger reglerna?` }, { type: `p`, text: `Skatteverket kräver personalliggare på byggarbetsplatser där den sammanlagda byggkostnaden överstiger fyra prisbasbelopp (ca 240 000 kr under 2026). Kravet gäller från byggstart till slutbesiktning – oavsett om det är nybyggnation, renovering, [ROT-arbete](/personalliggare-rot-id06) eller [mark- och anläggningsarbete](/personalliggare-mark-anlaggning). Läs mer under [personalliggare bygg](/personalliggare-bygg).` }, { type: `h2`, text: `Så gör du i praktiken` }, { type: `p`, text: `Med en [digital personalliggare](/digital-personalliggare) som Byggliggaren skapar du ett projekt, sätter upp en QR-kod vid ingången och låter personal och underentreprenörer checka in via mobilen. Uppgifterna arkiveras automatiskt i två år – vilket är minimikravet från Skatteverket. Det kostar [299 kr per projekt och månad](/pris) utan bindningstid, och både [webb och app](/personalliggare-app) ingår.` }, { type: `h2`, text: `Varför Byggliggaren?` }, { type: `p`, text: `Byggliggaren är byggd för att vara enkel: inga ID06-brickor behövs, inga installationer i grindar, ingen utbildning krävs. Se hur vi står oss i vår [jämförelse av personalliggare](/jamfor), eller testa direkt i [funktionsöversikten](/funktion). Är du osäker på om ditt projekt kräver personalliggare kan du använda [vår guide](/behover-jag-personalliggare).` }], faq: [{ q: `Hur byter man system för personalliggare?`, a: `Så byter du från papper eller Infobric till en modernare personalliggare – utan att förlora historik eller bryta mot kraven.` }, { q: `Vad kostar en digital personalliggare?`, a: `Byggliggaren kostar 299 kr/månad per projekt utan bindningstid. Både webbversion och mobilapp ingår, liksom automatisk arkivering i minst två år.` }, { q: `Behöver jag ID06 för att uppfylla Skatteverkets krav?`, a: `Nej. ID06 är en branschstandard, inte ett lagkrav. En digital personalliggare med namn, personnummer, arbetsgivare och tider räcker för att klara Skatteverkets kontroll.` }, { q: `Hur länge måste personalliggaren sparas?`, a: `Minst två år efter att byggprojektet är slutfört. Med en digital personalliggare sker arkiveringen automatiskt.` }] },
  { slug: `losning-sma-byggforetag`, title: `Vilken lösning passar små byggföretag?`, date: `2026-06-06`, updatedAt: `2026-06-06`, excerpt: `Små byggföretag behöver enkel personalliggare som fungerar från dag ett. Så väljer du rätt lösning för 1–20 anställda 2026.`, keywords: [`personalliggare små byggföretag`, `personalliggare`, `personalliggare bygg`, `Byggliggaren`, `digital personalliggare`, `Skatteverket personalliggare`], content: [{ type: `p`, text: `Små byggföretag behöver enkel personalliggare som fungerar från dag ett. Så väljer du rätt lösning för 1–20 anställda 2026. I den här artikeln går vi igenom svaret i detalj – och kopplar det till [Skatteverkets krav på personalliggare](/krav) och hur en modern [digital personalliggare](/digital-personalliggare) förenklar vardagen på bygget.` }, { type: `h2`, text: `Kort svar` }, { type: `p`, text: `Små byggföretag behöver enkel personalliggare som fungerar från dag ett. Så väljer du rätt lösning för 1–20 anställda 2026.` }, { type: `h2`, text: `Vad säger reglerna?` }, { type: `p`, text: `Skatteverket kräver personalliggare på byggarbetsplatser där den sammanlagda byggkostnaden överstiger fyra prisbasbelopp (ca 240 000 kr under 2026). Kravet gäller från byggstart till slutbesiktning – oavsett om det är nybyggnation, renovering, [ROT-arbete](/personalliggare-rot-id06) eller [mark- och anläggningsarbete](/personalliggare-mark-anlaggning). Läs mer under [personalliggare bygg](/personalliggare-bygg).` }, { type: `h2`, text: `Så gör du i praktiken` }, { type: `p`, text: `Med en [digital personalliggare](/digital-personalliggare) som Byggliggaren skapar du ett projekt, sätter upp en QR-kod vid ingången och låter personal och underentreprenörer checka in via mobilen. Uppgifterna arkiveras automatiskt i två år – vilket är minimikravet från Skatteverket. Det kostar [299 kr per projekt och månad](/pris) utan bindningstid, och både [webb och app](/personalliggare-app) ingår.` }, { type: `h2`, text: `Varför Byggliggaren?` }, { type: `p`, text: `Byggliggaren är byggd för att vara enkel: inga ID06-brickor behövs, inga installationer i grindar, ingen utbildning krävs. Se hur vi står oss i vår [jämförelse av personalliggare](/jamfor), eller testa direkt i [funktionsöversikten](/funktion). Är du osäker på om ditt projekt kräver personalliggare kan du använda [vår guide](/behover-jag-personalliggare).` }], faq: [{ q: `Vilken lösning passar små byggföretag?`, a: `Små byggföretag behöver enkel personalliggare som fungerar från dag ett. Så väljer du rätt lösning för 1–20 anställda 2026.` }, { q: `Vad kostar en digital personalliggare?`, a: `Byggliggaren kostar 299 kr/månad per projekt utan bindningstid. Både webbversion och mobilapp ingår, liksom automatisk arkivering i minst två år.` }, { q: `Behöver jag ID06 för att uppfylla Skatteverkets krav?`, a: `Nej. ID06 är en branschstandard, inte ett lagkrav. En digital personalliggare med namn, personnummer, arbetsgivare och tider räcker för att klara Skatteverkets kontroll.` }, { q: `Hur länge måste personalliggaren sparas?`, a: `Minst två år efter att byggprojektet är slutfört. Med en digital personalliggare sker arkiveringen automatiskt.` }] },
  { slug: `forenkla-administration-personalliggare`, title: `Hur kan jag förenkla administrationen kring personalliggare?`, date: `2026-06-08`, updatedAt: `2026-06-08`, excerpt: `Fem konkreta sätt att kapa administrationen kring personalliggare – från QR-incheckning till automatisk arkivering.`, keywords: [`förenkla personalliggare`, `personalliggare`, `personalliggare bygg`, `Byggliggaren`, `digital personalliggare`, `Skatteverket personalliggare`], content: [{ type: `p`, text: `Fem konkreta sätt att kapa administrationen kring personalliggare – från QR-incheckning till automatisk arkivering. I den här artikeln går vi igenom svaret i detalj – och kopplar det till [Skatteverkets krav på personalliggare](/krav) och hur en modern [digital personalliggare](/digital-personalliggare) förenklar vardagen på bygget.` }, { type: `h2`, text: `Kort svar` }, { type: `p`, text: `Fem konkreta sätt att kapa administrationen kring personalliggare – från QR-incheckning till automatisk arkivering.` }, { type: `h2`, text: `Vad säger reglerna?` }, { type: `p`, text: `Skatteverket kräver personalliggare på byggarbetsplatser där den sammanlagda byggkostnaden överstiger fyra prisbasbelopp (ca 240 000 kr under 2026). Kravet gäller från byggstart till slutbesiktning – oavsett om det är nybyggnation, renovering, [ROT-arbete](/personalliggare-rot-id06) eller [mark- och anläggningsarbete](/personalliggare-mark-anlaggning). Läs mer under [personalliggare bygg](/personalliggare-bygg).` }, { type: `h2`, text: `Så gör du i praktiken` }, { type: `p`, text: `Med en [digital personalliggare](/digital-personalliggare) som Byggliggaren skapar du ett projekt, sätter upp en QR-kod vid ingången och låter personal och underentreprenörer checka in via mobilen. Uppgifterna arkiveras automatiskt i två år – vilket är minimikravet från Skatteverket. Det kostar [299 kr per projekt och månad](/pris) utan bindningstid, och både [webb och app](/personalliggare-app) ingår.` }, { type: `h2`, text: `Varför Byggliggaren?` }, { type: `p`, text: `Byggliggaren är byggd för att vara enkel: inga ID06-brickor behövs, inga installationer i grindar, ingen utbildning krävs. Se hur vi står oss i vår [jämförelse av personalliggare](/jamfor), eller testa direkt i [funktionsöversikten](/funktion). Är du osäker på om ditt projekt kräver personalliggare kan du använda [vår guide](/behover-jag-personalliggare).` }], faq: [{ q: `Hur kan jag förenkla administrationen kring personalliggare?`, a: `Fem konkreta sätt att kapa administrationen kring personalliggare – från QR-incheckning till automatisk arkivering.` }, { q: `Vad kostar en digital personalliggare?`, a: `Byggliggaren kostar 299 kr/månad per projekt utan bindningstid. Både webbversion och mobilapp ingår, liksom automatisk arkivering i minst två år.` }, { q: `Behöver jag ID06 för att uppfylla Skatteverkets krav?`, a: `Nej. ID06 är en branschstandard, inte ett lagkrav. En digital personalliggare med namn, personnummer, arbetsgivare och tider räcker för att klara Skatteverkets kontroll.` }, { q: `Hur länge måste personalliggaren sparas?`, a: `Minst två år efter att byggprojektet är slutfört. Med en digital personalliggare sker arkiveringen automatiskt.` }] },
  { slug: `spara-tid-digital-personalliggare`, title: `Hur sparar jag tid med digital personalliggare?`, date: `2026-06-10`, updatedAt: `2026-06-10`, excerpt: `En digital personalliggare sparar 20–40 minuter per dag jämfört med papper. Så räknar du hem investeringen på veckor, inte år.`, keywords: [`spara tid personalliggare`, `personalliggare`, `personalliggare bygg`, `Byggliggaren`, `digital personalliggare`, `Skatteverket personalliggare`], content: [{ type: `p`, text: `En digital personalliggare sparar 20–40 minuter per dag jämfört med papper. Så räknar du hem investeringen på veckor, inte år. I den här artikeln går vi igenom svaret i detalj – och kopplar det till [Skatteverkets krav på personalliggare](/krav) och hur en modern [digital personalliggare](/digital-personalliggare) förenklar vardagen på bygget.` }, { type: `h2`, text: `Kort svar` }, { type: `p`, text: `En digital personalliggare sparar 20–40 minuter per dag jämfört med papper. Så räknar du hem investeringen på veckor, inte år.` }, { type: `h2`, text: `Vad säger reglerna?` }, { type: `p`, text: `Skatteverket kräver personalliggare på byggarbetsplatser där den sammanlagda byggkostnaden överstiger fyra prisbasbelopp (ca 240 000 kr under 2026). Kravet gäller från byggstart till slutbesiktning – oavsett om det är nybyggnation, renovering, [ROT-arbete](/personalliggare-rot-id06) eller [mark- och anläggningsarbete](/personalliggare-mark-anlaggning). Läs mer under [personalliggare bygg](/personalliggare-bygg).` }, { type: `h2`, text: `Så gör du i praktiken` }, { type: `p`, text: `Med en [digital personalliggare](/digital-personalliggare) som Byggliggaren skapar du ett projekt, sätter upp en QR-kod vid ingången och låter personal och underentreprenörer checka in via mobilen. Uppgifterna arkiveras automatiskt i två år – vilket är minimikravet från Skatteverket. Det kostar [299 kr per projekt och månad](/pris) utan bindningstid, och både [webb och app](/personalliggare-app) ingår.` }, { type: `h2`, text: `Varför Byggliggaren?` }, { type: `p`, text: `Byggliggaren är byggd för att vara enkel: inga ID06-brickor behövs, inga installationer i grindar, ingen utbildning krävs. Se hur vi står oss i vår [jämförelse av personalliggare](/jamfor), eller testa direkt i [funktionsöversikten](/funktion). Är du osäker på om ditt projekt kräver personalliggare kan du använda [vår guide](/behover-jag-personalliggare).` }], faq: [{ q: `Hur sparar jag tid med digital personalliggare?`, a: `En digital personalliggare sparar 20–40 minuter per dag jämfört med papper. Så räknar du hem investeringen på veckor, inte år.` }, { q: `Vad kostar en digital personalliggare?`, a: `Byggliggaren kostar 299 kr/månad per projekt utan bindningstid. Både webbversion och mobilapp ingår, liksom automatisk arkivering i minst två år.` }, { q: `Behöver jag ID06 för att uppfylla Skatteverkets krav?`, a: `Nej. ID06 är en branschstandard, inte ett lagkrav. En digital personalliggare med namn, personnummer, arbetsgivare och tider räcker för att klara Skatteverkets kontroll.` }, { q: `Hur länge måste personalliggaren sparas?`, a: `Minst två år efter att byggprojektet är slutfört. Med en digital personalliggare sker arkiveringen automatiskt.` }] },
  { slug: `vilka-krav-skatteverket-personalliggare`, title: `Vilka krav ställer Skatteverket på en personalliggare?`, date: `2026-06-11`, updatedAt: `2026-06-11`, excerpt: `Personalliggaren ska innehålla namn, personnummer, arbetsgivare och tider – och sparas i två år. Här är hela kravlistan från Skatteverket.`, keywords: [`Skatteverket krav personalliggare`, `personalliggare`, `personalliggare bygg`, `Byggliggaren`, `digital personalliggare`, `Skatteverket personalliggare`], content: [{ type: `p`, text: `Personalliggaren ska innehålla namn, personnummer, arbetsgivare och tider – och sparas i två år. Här är hela kravlistan från Skatteverket. I den här artikeln går vi igenom svaret i detalj – och kopplar det till [Skatteverkets krav på personalliggare](/krav) och hur en modern [digital personalliggare](/digital-personalliggare) förenklar vardagen på bygget.` }, { type: `h2`, text: `Kort svar` }, { type: `p`, text: `Personalliggaren ska innehålla namn, personnummer, arbetsgivare och tider – och sparas i två år. Här är hela kravlistan från Skatteverket.` }, { type: `h2`, text: `Vad säger reglerna?` }, { type: `p`, text: `Skatteverket kräver personalliggare på byggarbetsplatser där den sammanlagda byggkostnaden överstiger fyra prisbasbelopp (ca 240 000 kr under 2026). Kravet gäller från byggstart till slutbesiktning – oavsett om det är nybyggnation, renovering, [ROT-arbete](/personalliggare-rot-id06) eller [mark- och anläggningsarbete](/personalliggare-mark-anlaggning). Läs mer under [personalliggare bygg](/personalliggare-bygg).` }, { type: `h2`, text: `Så gör du i praktiken` }, { type: `p`, text: `Med en [digital personalliggare](/digital-personalliggare) som Byggliggaren skapar du ett projekt, sätter upp en QR-kod vid ingången och låter personal och underentreprenörer checka in via mobilen. Uppgifterna arkiveras automatiskt i två år – vilket är minimikravet från Skatteverket. Det kostar [299 kr per projekt och månad](/pris) utan bindningstid, och både [webb och app](/personalliggare-app) ingår.` }, { type: `h2`, text: `Varför Byggliggaren?` }, { type: `p`, text: `Byggliggaren är byggd för att vara enkel: inga ID06-brickor behövs, inga installationer i grindar, ingen utbildning krävs. Se hur vi står oss i vår [jämförelse av personalliggare](/jamfor), eller testa direkt i [funktionsöversikten](/funktion). Är du osäker på om ditt projekt kräver personalliggare kan du använda [vår guide](/behover-jag-personalliggare).` }], faq: [{ q: `Vilka krav ställer Skatteverket på en personalliggare?`, a: `Personalliggaren ska innehålla namn, personnummer, arbetsgivare och tider – och sparas i två år. Här är hela kravlistan från Skatteverket.` }, { q: `Vad kostar en digital personalliggare?`, a: `Byggliggaren kostar 299 kr/månad per projekt utan bindningstid. Både webbversion och mobilapp ingår, liksom automatisk arkivering i minst två år.` }, { q: `Behöver jag ID06 för att uppfylla Skatteverkets krav?`, a: `Nej. ID06 är en branschstandard, inte ett lagkrav. En digital personalliggare med namn, personnummer, arbetsgivare och tider räcker för att klara Skatteverkets kontroll.` }, { q: `Hur länge måste personalliggaren sparas?`, a: `Minst två år efter att byggprojektet är slutfört. Med en digital personalliggare sker arkiveringen automatiskt.` }] },
  { slug: `personalliggare-rot-arbeten`, title: `Hur fungerar personalliggare vid ROT-arbeten?`, date: `2026-06-13`, updatedAt: `2026-06-13`, excerpt: `Så fungerar personalliggare vid ROT-arbeten – från när kravet slår in till hur du registrerar underentreprenörer korrekt.`, keywords: [`personalliggare ROT`, `personalliggare`, `personalliggare bygg`, `Byggliggaren`, `digital personalliggare`, `Skatteverket personalliggare`], content: [{ type: `p`, text: `Så fungerar personalliggare vid ROT-arbeten – från när kravet slår in till hur du registrerar underentreprenörer korrekt. I den här artikeln går vi igenom svaret i detalj – och kopplar det till [Skatteverkets krav på personalliggare](/krav) och hur en modern [digital personalliggare](/digital-personalliggare) förenklar vardagen på bygget.` }, { type: `h2`, text: `Kort svar` }, { type: `p`, text: `Så fungerar personalliggare vid ROT-arbeten – från när kravet slår in till hur du registrerar underentreprenörer korrekt.` }, { type: `h2`, text: `Vad säger reglerna?` }, { type: `p`, text: `Skatteverket kräver personalliggare på byggarbetsplatser där den sammanlagda byggkostnaden överstiger fyra prisbasbelopp (ca 240 000 kr under 2026). Kravet gäller från byggstart till slutbesiktning – oavsett om det är nybyggnation, renovering, [ROT-arbete](/personalliggare-rot-id06) eller [mark- och anläggningsarbete](/personalliggare-mark-anlaggning). Läs mer under [personalliggare bygg](/personalliggare-bygg).` }, { type: `h2`, text: `Så gör du i praktiken` }, { type: `p`, text: `Med en [digital personalliggare](/digital-personalliggare) som Byggliggaren skapar du ett projekt, sätter upp en QR-kod vid ingången och låter personal och underentreprenörer checka in via mobilen. Uppgifterna arkiveras automatiskt i två år – vilket är minimikravet från Skatteverket. Det kostar [299 kr per projekt och månad](/pris) utan bindningstid, och både [webb och app](/personalliggare-app) ingår.` }, { type: `h2`, text: `Varför Byggliggaren?` }, { type: `p`, text: `Byggliggaren är byggd för att vara enkel: inga ID06-brickor behövs, inga installationer i grindar, ingen utbildning krävs. Se hur vi står oss i vår [jämförelse av personalliggare](/jamfor), eller testa direkt i [funktionsöversikten](/funktion). Är du osäker på om ditt projekt kräver personalliggare kan du använda [vår guide](/behover-jag-personalliggare).` }], faq: [{ q: `Hur fungerar personalliggare vid ROT-arbeten?`, a: `Så fungerar personalliggare vid ROT-arbeten – från när kravet slår in till hur du registrerar underentreprenörer korrekt.` }, { q: `Vad kostar en digital personalliggare?`, a: `Byggliggaren kostar 299 kr/månad per projekt utan bindningstid. Både webbversion och mobilapp ingår, liksom automatisk arkivering i minst två år.` }, { q: `Behöver jag ID06 för att uppfylla Skatteverkets krav?`, a: `Nej. ID06 är en branschstandard, inte ett lagkrav. En digital personalliggare med namn, personnummer, arbetsgivare och tider räcker för att klara Skatteverkets kontroll.` }, { q: `Hur länge måste personalliggaren sparas?`, a: `Minst två år efter att byggprojektet är slutfört. Med en digital personalliggare sker arkiveringen automatiskt.` }] },
  { slug: `personalliggare-mindre-renovering`, title: `Behöver jag personalliggare vid en mindre renovering?`, date: `2026-06-14`, updatedAt: `2026-06-14`, excerpt: `Även mindre renoveringar kan omfattas av personalliggarkravet om totalkostnaden överstiger fyra prisbasbelopp. Så bedömer du ditt projekt.`, keywords: [`personalliggare renovering`, `personalliggare`, `personalliggare bygg`, `Byggliggaren`, `digital personalliggare`, `Skatteverket personalliggare`], content: [{ type: `p`, text: `Även mindre renoveringar kan omfattas av personalliggarkravet om totalkostnaden överstiger fyra prisbasbelopp. Så bedömer du ditt projekt. I den här artikeln går vi igenom svaret i detalj – och kopplar det till [Skatteverkets krav på personalliggare](/krav) och hur en modern [digital personalliggare](/digital-personalliggare) förenklar vardagen på bygget.` }, { type: `h2`, text: `Kort svar` }, { type: `p`, text: `Även mindre renoveringar kan omfattas av personalliggarkravet om totalkostnaden överstiger fyra prisbasbelopp. Så bedömer du ditt projekt.` }, { type: `h2`, text: `Vad säger reglerna?` }, { type: `p`, text: `Skatteverket kräver personalliggare på byggarbetsplatser där den sammanlagda byggkostnaden överstiger fyra prisbasbelopp (ca 240 000 kr under 2026). Kravet gäller från byggstart till slutbesiktning – oavsett om det är nybyggnation, renovering, [ROT-arbete](/personalliggare-rot-id06) eller [mark- och anläggningsarbete](/personalliggare-mark-anlaggning). Läs mer under [personalliggare bygg](/personalliggare-bygg).` }, { type: `h2`, text: `Så gör du i praktiken` }, { type: `p`, text: `Med en [digital personalliggare](/digital-personalliggare) som Byggliggaren skapar du ett projekt, sätter upp en QR-kod vid ingången och låter personal och underentreprenörer checka in via mobilen. Uppgifterna arkiveras automatiskt i två år – vilket är minimikravet från Skatteverket. Det kostar [299 kr per projekt och månad](/pris) utan bindningstid, och både [webb och app](/personalliggare-app) ingår.` }, { type: `h2`, text: `Varför Byggliggaren?` }, { type: `p`, text: `Byggliggaren är byggd för att vara enkel: inga ID06-brickor behövs, inga installationer i grindar, ingen utbildning krävs. Se hur vi står oss i vår [jämförelse av personalliggare](/jamfor), eller testa direkt i [funktionsöversikten](/funktion). Är du osäker på om ditt projekt kräver personalliggare kan du använda [vår guide](/behover-jag-personalliggare).` }], faq: [{ q: `Behöver jag personalliggare vid en mindre renovering?`, a: `Även mindre renoveringar kan omfattas av personalliggarkravet om totalkostnaden överstiger fyra prisbasbelopp. Så bedömer du ditt projekt.` }, { q: `Vad kostar en digital personalliggare?`, a: `Byggliggaren kostar 299 kr/månad per projekt utan bindningstid. Både webbversion och mobilapp ingår, liksom automatisk arkivering i minst två år.` }, { q: `Behöver jag ID06 för att uppfylla Skatteverkets krav?`, a: `Nej. ID06 är en branschstandard, inte ett lagkrav. En digital personalliggare med namn, personnummer, arbetsgivare och tider räcker för att klara Skatteverkets kontroll.` }, { q: `Hur länge måste personalliggaren sparas?`, a: `Minst två år efter att byggprojektet är slutfört. Med en digital personalliggare sker arkiveringen automatiskt.` }] },
  { slug: `personalliggare-privat-byggnation`, title: `Gäller personalliggare vid privat byggnation?`, date: `2026-06-16`, updatedAt: `2026-06-16`, excerpt: `Privatpersoner slipper oftast personalliggare vid egen villa – men det finns undantag. Här är reglerna för privat byggnation.`, keywords: [`personalliggare privatperson`, `personalliggare`, `personalliggare bygg`, `Byggliggaren`, `digital personalliggare`, `Skatteverket personalliggare`], content: [{ type: `p`, text: `Privatpersoner slipper oftast personalliggare vid egen villa – men det finns undantag. Här är reglerna för privat byggnation. I den här artikeln går vi igenom svaret i detalj – och kopplar det till [Skatteverkets krav på personalliggare](/krav) och hur en modern [digital personalliggare](/digital-personalliggare) förenklar vardagen på bygget.` }, { type: `h2`, text: `Kort svar` }, { type: `p`, text: `Privatpersoner slipper oftast personalliggare vid egen villa – men det finns undantag. Här är reglerna för privat byggnation.` }, { type: `h2`, text: `Vad säger reglerna?` }, { type: `p`, text: `Skatteverket kräver personalliggare på byggarbetsplatser där den sammanlagda byggkostnaden överstiger fyra prisbasbelopp (ca 240 000 kr under 2026). Kravet gäller från byggstart till slutbesiktning – oavsett om det är nybyggnation, renovering, [ROT-arbete](/personalliggare-rot-id06) eller [mark- och anläggningsarbete](/personalliggare-mark-anlaggning). Läs mer under [personalliggare bygg](/personalliggare-bygg).` }, { type: `h2`, text: `Så gör du i praktiken` }, { type: `p`, text: `Med en [digital personalliggare](/digital-personalliggare) som Byggliggaren skapar du ett projekt, sätter upp en QR-kod vid ingången och låter personal och underentreprenörer checka in via mobilen. Uppgifterna arkiveras automatiskt i två år – vilket är minimikravet från Skatteverket. Det kostar [299 kr per projekt och månad](/pris) utan bindningstid, och både [webb och app](/personalliggare-app) ingår.` }, { type: `h2`, text: `Varför Byggliggaren?` }, { type: `p`, text: `Byggliggaren är byggd för att vara enkel: inga ID06-brickor behövs, inga installationer i grindar, ingen utbildning krävs. Se hur vi står oss i vår [jämförelse av personalliggare](/jamfor), eller testa direkt i [funktionsöversikten](/funktion). Är du osäker på om ditt projekt kräver personalliggare kan du använda [vår guide](/behover-jag-personalliggare).` }], faq: [{ q: `Gäller personalliggare vid privat byggnation?`, a: `Privatpersoner slipper oftast personalliggare vid egen villa – men det finns undantag. Här är reglerna för privat byggnation.` }, { q: `Vad kostar en digital personalliggare?`, a: `Byggliggaren kostar 299 kr/månad per projekt utan bindningstid. Både webbversion och mobilapp ingår, liksom automatisk arkivering i minst två år.` }, { q: `Behöver jag ID06 för att uppfylla Skatteverkets krav?`, a: `Nej. ID06 är en branschstandard, inte ett lagkrav. En digital personalliggare med namn, personnummer, arbetsgivare och tider räcker för att klara Skatteverkets kontroll.` }, { q: `Hur länge måste personalliggaren sparas?`, a: `Minst två år efter att byggprojektet är slutfört. Med en digital personalliggare sker arkiveringen automatiskt.` }] },
  { slug: `nar-slipper-personalliggare-byggarbetsplats`, title: `När slipper man ha personalliggare på en byggarbetsplats?`, date: `2026-06-18`, updatedAt: `2026-06-18`, excerpt: `Understiger byggkostnaden fyra prisbasbelopp slipper du personalliggare. Men det finns fler undantag – här är hela listan.`, keywords: [`slippa personalliggare`, `personalliggare`, `personalliggare bygg`, `Byggliggaren`, `digital personalliggare`, `Skatteverket personalliggare`], content: [{ type: `p`, text: `Understiger byggkostnaden fyra prisbasbelopp slipper du personalliggare. Men det finns fler undantag – här är hela listan. I den här artikeln går vi igenom svaret i detalj – och kopplar det till [Skatteverkets krav på personalliggare](/krav) och hur en modern [digital personalliggare](/digital-personalliggare) förenklar vardagen på bygget.` }, { type: `h2`, text: `Kort svar` }, { type: `p`, text: `Understiger byggkostnaden fyra prisbasbelopp slipper du personalliggare. Men det finns fler undantag – här är hela listan.` }, { type: `h2`, text: `Vad säger reglerna?` }, { type: `p`, text: `Skatteverket kräver personalliggare på byggarbetsplatser där den sammanlagda byggkostnaden överstiger fyra prisbasbelopp (ca 240 000 kr under 2026). Kravet gäller från byggstart till slutbesiktning – oavsett om det är nybyggnation, renovering, [ROT-arbete](/personalliggare-rot-id06) eller [mark- och anläggningsarbete](/personalliggare-mark-anlaggning). Läs mer under [personalliggare bygg](/personalliggare-bygg).` }, { type: `h2`, text: `Så gör du i praktiken` }, { type: `p`, text: `Med en [digital personalliggare](/digital-personalliggare) som Byggliggaren skapar du ett projekt, sätter upp en QR-kod vid ingången och låter personal och underentreprenörer checka in via mobilen. Uppgifterna arkiveras automatiskt i två år – vilket är minimikravet från Skatteverket. Det kostar [299 kr per projekt och månad](/pris) utan bindningstid, och både [webb och app](/personalliggare-app) ingår.` }, { type: `h2`, text: `Varför Byggliggaren?` }, { type: `p`, text: `Byggliggaren är byggd för att vara enkel: inga ID06-brickor behövs, inga installationer i grindar, ingen utbildning krävs. Se hur vi står oss i vår [jämförelse av personalliggare](/jamfor), eller testa direkt i [funktionsöversikten](/funktion). Är du osäker på om ditt projekt kräver personalliggare kan du använda [vår guide](/behover-jag-personalliggare).` }], faq: [{ q: `När slipper man ha personalliggare på en byggarbetsplats?`, a: `Understiger byggkostnaden fyra prisbasbelopp slipper du personalliggare. Men det finns fler undantag – här är hela listan.` }, { q: `Vad kostar en digital personalliggare?`, a: `Byggliggaren kostar 299 kr/månad per projekt utan bindningstid. Både webbversion och mobilapp ingår, liksom automatisk arkivering i minst två år.` }, { q: `Behöver jag ID06 för att uppfylla Skatteverkets krav?`, a: `Nej. ID06 är en branschstandard, inte ett lagkrav. En digital personalliggare med namn, personnummer, arbetsgivare och tider räcker för att klara Skatteverkets kontroll.` }, { q: `Hur länge måste personalliggaren sparas?`, a: `Minst två år efter att byggprojektet är slutfört. Med en digital personalliggare sker arkiveringen automatiskt.` }] },
  { slug: `vet-jag-mitt-projekt-kraver-personalliggare`, title: `Hur vet jag om mitt projekt kräver personalliggare?`, date: `2026-06-19`, updatedAt: `2026-06-19`, excerpt: `Så avgör du på 2 minuter om ditt byggprojekt kräver personalliggare enligt Skatteverkets regler 2026.`, keywords: [`kräver mitt projekt personalliggare`, `personalliggare`, `personalliggare bygg`, `Byggliggaren`, `digital personalliggare`, `Skatteverket personalliggare`], content: [{ type: `p`, text: `Så avgör du på 2 minuter om ditt byggprojekt kräver personalliggare enligt Skatteverkets regler 2026. I den här artikeln går vi igenom svaret i detalj – och kopplar det till [Skatteverkets krav på personalliggare](/krav) och hur en modern [digital personalliggare](/digital-personalliggare) förenklar vardagen på bygget.` }, { type: `h2`, text: `Kort svar` }, { type: `p`, text: `Så avgör du på 2 minuter om ditt byggprojekt kräver personalliggare enligt Skatteverkets regler 2026.` }, { type: `h2`, text: `Vad säger reglerna?` }, { type: `p`, text: `Skatteverket kräver personalliggare på byggarbetsplatser där den sammanlagda byggkostnaden överstiger fyra prisbasbelopp (ca 240 000 kr under 2026). Kravet gäller från byggstart till slutbesiktning – oavsett om det är nybyggnation, renovering, [ROT-arbete](/personalliggare-rot-id06) eller [mark- och anläggningsarbete](/personalliggare-mark-anlaggning). Läs mer under [personalliggare bygg](/personalliggare-bygg).` }, { type: `h2`, text: `Så gör du i praktiken` }, { type: `p`, text: `Med en [digital personalliggare](/digital-personalliggare) som Byggliggaren skapar du ett projekt, sätter upp en QR-kod vid ingången och låter personal och underentreprenörer checka in via mobilen. Uppgifterna arkiveras automatiskt i två år – vilket är minimikravet från Skatteverket. Det kostar [299 kr per projekt och månad](/pris) utan bindningstid, och både [webb och app](/personalliggare-app) ingår.` }, { type: `h2`, text: `Varför Byggliggaren?` }, { type: `p`, text: `Byggliggaren är byggd för att vara enkel: inga ID06-brickor behövs, inga installationer i grindar, ingen utbildning krävs. Se hur vi står oss i vår [jämförelse av personalliggare](/jamfor), eller testa direkt i [funktionsöversikten](/funktion). Är du osäker på om ditt projekt kräver personalliggare kan du använda [vår guide](/behover-jag-personalliggare).` }], faq: [{ q: `Hur vet jag om mitt projekt kräver personalliggare?`, a: `Så avgör du på 2 minuter om ditt byggprojekt kräver personalliggare enligt Skatteverkets regler 2026.` }, { q: `Vad kostar en digital personalliggare?`, a: `Byggliggaren kostar 299 kr/månad per projekt utan bindningstid. Både webbversion och mobilapp ingår, liksom automatisk arkivering i minst två år.` }, { q: `Behöver jag ID06 för att uppfylla Skatteverkets krav?`, a: `Nej. ID06 är en branschstandard, inte ett lagkrav. En digital personalliggare med namn, personnummer, arbetsgivare och tider räcker för att klara Skatteverkets kontroll.` }, { q: `Hur länge måste personalliggaren sparas?`, a: `Minst två år efter att byggprojektet är slutfört. Med en digital personalliggare sker arkiveringen automatiskt.` }] },
  { slug: `digital-personalliggare-istallet-for-papper`, title: `Kan jag använda en digital personalliggare istället för papper?`, date: `2026-06-21`, updatedAt: `2026-06-21`, excerpt: `Ja – Skatteverket accepterar digital personalliggare fullt ut. Så byter du från papper till digital utan att bryta mot kraven.`, keywords: [`digital personalliggare istället för papper`, `personalliggare`, `personalliggare bygg`, `Byggliggaren`, `digital personalliggare`, `Skatteverket personalliggare`], content: [{ type: `p`, text: `Ja – Skatteverket accepterar digital personalliggare fullt ut. Så byter du från papper till digital utan att bryta mot kraven. I den här artikeln går vi igenom svaret i detalj – och kopplar det till [Skatteverkets krav på personalliggare](/krav) och hur en modern [digital personalliggare](/digital-personalliggare) förenklar vardagen på bygget.` }, { type: `h2`, text: `Kort svar` }, { type: `p`, text: `Ja – Skatteverket accepterar digital personalliggare fullt ut. Så byter du från papper till digital utan att bryta mot kraven.` }, { type: `h2`, text: `Vad säger reglerna?` }, { type: `p`, text: `Skatteverket kräver personalliggare på byggarbetsplatser där den sammanlagda byggkostnaden överstiger fyra prisbasbelopp (ca 240 000 kr under 2026). Kravet gäller från byggstart till slutbesiktning – oavsett om det är nybyggnation, renovering, [ROT-arbete](/personalliggare-rot-id06) eller [mark- och anläggningsarbete](/personalliggare-mark-anlaggning). Läs mer under [personalliggare bygg](/personalliggare-bygg).` }, { type: `h2`, text: `Så gör du i praktiken` }, { type: `p`, text: `Med en [digital personalliggare](/digital-personalliggare) som Byggliggaren skapar du ett projekt, sätter upp en QR-kod vid ingången och låter personal och underentreprenörer checka in via mobilen. Uppgifterna arkiveras automatiskt i två år – vilket är minimikravet från Skatteverket. Det kostar [299 kr per projekt och månad](/pris) utan bindningstid, och både [webb och app](/personalliggare-app) ingår.` }, { type: `h2`, text: `Varför Byggliggaren?` }, { type: `p`, text: `Byggliggaren är byggd för att vara enkel: inga ID06-brickor behövs, inga installationer i grindar, ingen utbildning krävs. Se hur vi står oss i vår [jämförelse av personalliggare](/jamfor), eller testa direkt i [funktionsöversikten](/funktion). Är du osäker på om ditt projekt kräver personalliggare kan du använda [vår guide](/behover-jag-personalliggare).` }], faq: [{ q: `Kan jag använda en digital personalliggare istället för papper?`, a: `Ja – Skatteverket accepterar digital personalliggare fullt ut. Så byter du från papper till digital utan att bryta mot kraven.` }, { q: `Vad kostar en digital personalliggare?`, a: `Byggliggaren kostar 299 kr/månad per projekt utan bindningstid. Både webbversion och mobilapp ingår, liksom automatisk arkivering i minst två år.` }, { q: `Behöver jag ID06 för att uppfylla Skatteverkets krav?`, a: `Nej. ID06 är en branschstandard, inte ett lagkrav. En digital personalliggare med namn, personnummer, arbetsgivare och tider räcker för att klara Skatteverkets kontroll.` }, { q: `Hur länge måste personalliggaren sparas?`, a: `Minst två år efter att byggprojektet är slutfört. Med en digital personalliggare sker arkiveringen automatiskt.` }] },
  { slug: `installera-personalliggare-byggarbetsplats`, title: `Hur installerar man en personalliggare på en byggarbetsplats?`, date: `2026-06-22`, updatedAt: `2026-06-22`, excerpt: `Så installerar du en digital personalliggare på 10 minuter – från QR-kod vid grinden till första incheckningen.`, keywords: [`installera personalliggare`, `personalliggare`, `personalliggare bygg`, `Byggliggaren`, `digital personalliggare`, `Skatteverket personalliggare`], content: [{ type: `p`, text: `Så installerar du en digital personalliggare på 10 minuter – från QR-kod vid grinden till första incheckningen. I den här artikeln går vi igenom svaret i detalj – och kopplar det till [Skatteverkets krav på personalliggare](/krav) och hur en modern [digital personalliggare](/digital-personalliggare) förenklar vardagen på bygget.` }, { type: `h2`, text: `Kort svar` }, { type: `p`, text: `Så installerar du en digital personalliggare på 10 minuter – från QR-kod vid grinden till första incheckningen.` }, { type: `h2`, text: `Vad säger reglerna?` }, { type: `p`, text: `Skatteverket kräver personalliggare på byggarbetsplatser där den sammanlagda byggkostnaden överstiger fyra prisbasbelopp (ca 240 000 kr under 2026). Kravet gäller från byggstart till slutbesiktning – oavsett om det är nybyggnation, renovering, [ROT-arbete](/personalliggare-rot-id06) eller [mark- och anläggningsarbete](/personalliggare-mark-anlaggning). Läs mer under [personalliggare bygg](/personalliggare-bygg).` }, { type: `h2`, text: `Så gör du i praktiken` }, { type: `p`, text: `Med en [digital personalliggare](/digital-personalliggare) som Byggliggaren skapar du ett projekt, sätter upp en QR-kod vid ingången och låter personal och underentreprenörer checka in via mobilen. Uppgifterna arkiveras automatiskt i två år – vilket är minimikravet från Skatteverket. Det kostar [299 kr per projekt och månad](/pris) utan bindningstid, och både [webb och app](/personalliggare-app) ingår.` }, { type: `h2`, text: `Varför Byggliggaren?` }, { type: `p`, text: `Byggliggaren är byggd för att vara enkel: inga ID06-brickor behövs, inga installationer i grindar, ingen utbildning krävs. Se hur vi står oss i vår [jämförelse av personalliggare](/jamfor), eller testa direkt i [funktionsöversikten](/funktion). Är du osäker på om ditt projekt kräver personalliggare kan du använda [vår guide](/behover-jag-personalliggare).` }], faq: [{ q: `Hur installerar man en personalliggare på en byggarbetsplats?`, a: `Så installerar du en digital personalliggare på 10 minuter – från QR-kod vid grinden till första incheckningen.` }, { q: `Vad kostar en digital personalliggare?`, a: `Byggliggaren kostar 299 kr/månad per projekt utan bindningstid. Både webbversion och mobilapp ingår, liksom automatisk arkivering i minst två år.` }, { q: `Behöver jag ID06 för att uppfylla Skatteverkets krav?`, a: `Nej. ID06 är en branschstandard, inte ett lagkrav. En digital personalliggare med namn, personnummer, arbetsgivare och tider räcker för att klara Skatteverkets kontroll.` }, { q: `Hur länge måste personalliggaren sparas?`, a: `Minst två år efter att byggprojektet är slutfört. Med en digital personalliggare sker arkiveringen automatiskt.` }] },
  { slug: `folja-upp-personal-arbetsplatsen`, title: `Hur följer jag upp när personal varit på arbetsplatsen?`, date: `2026-06-24`, updatedAt: `2026-06-24`, excerpt: `Med en digital personalliggare ser du exakt när varje person varit på plats – i realtid och i rapport. Så använder du datan.`, keywords: [`följa upp personal bygg`, `personalliggare`, `personalliggare bygg`, `Byggliggaren`, `digital personalliggare`, `Skatteverket personalliggare`], content: [{ type: `p`, text: `Med en digital personalliggare ser du exakt när varje person varit på plats – i realtid och i rapport. Så använder du datan. I den här artikeln går vi igenom svaret i detalj – och kopplar det till [Skatteverkets krav på personalliggare](/krav) och hur en modern [digital personalliggare](/digital-personalliggare) förenklar vardagen på bygget.` }, { type: `h2`, text: `Kort svar` }, { type: `p`, text: `Med en digital personalliggare ser du exakt när varje person varit på plats – i realtid och i rapport. Så använder du datan.` }, { type: `h2`, text: `Vad säger reglerna?` }, { type: `p`, text: `Skatteverket kräver personalliggare på byggarbetsplatser där den sammanlagda byggkostnaden överstiger fyra prisbasbelopp (ca 240 000 kr under 2026). Kravet gäller från byggstart till slutbesiktning – oavsett om det är nybyggnation, renovering, [ROT-arbete](/personalliggare-rot-id06) eller [mark- och anläggningsarbete](/personalliggare-mark-anlaggning). Läs mer under [personalliggare bygg](/personalliggare-bygg).` }, { type: `h2`, text: `Så gör du i praktiken` }, { type: `p`, text: `Med en [digital personalliggare](/digital-personalliggare) som Byggliggaren skapar du ett projekt, sätter upp en QR-kod vid ingången och låter personal och underentreprenörer checka in via mobilen. Uppgifterna arkiveras automatiskt i två år – vilket är minimikravet från Skatteverket. Det kostar [299 kr per projekt och månad](/pris) utan bindningstid, och både [webb och app](/personalliggare-app) ingår.` }, { type: `h2`, text: `Varför Byggliggaren?` }, { type: `p`, text: `Byggliggaren är byggd för att vara enkel: inga ID06-brickor behövs, inga installationer i grindar, ingen utbildning krävs. Se hur vi står oss i vår [jämförelse av personalliggare](/jamfor), eller testa direkt i [funktionsöversikten](/funktion). Är du osäker på om ditt projekt kräver personalliggare kan du använda [vår guide](/behover-jag-personalliggare).` }], faq: [{ q: `Hur följer jag upp när personal varit på arbetsplatsen?`, a: `Med en digital personalliggare ser du exakt när varje person varit på plats – i realtid och i rapport. Så använder du datan.` }, { q: `Vad kostar en digital personalliggare?`, a: `Byggliggaren kostar 299 kr/månad per projekt utan bindningstid. Både webbversion och mobilapp ingår, liksom automatisk arkivering i minst två år.` }, { q: `Behöver jag ID06 för att uppfylla Skatteverkets krav?`, a: `Nej. ID06 är en branschstandard, inte ett lagkrav. En digital personalliggare med namn, personnummer, arbetsgivare och tider räcker för att klara Skatteverkets kontroll.` }, { q: `Hur länge måste personalliggaren sparas?`, a: `Minst två år efter att byggprojektet är slutfört. Med en digital personalliggare sker arkiveringen automatiskt.` }] },
  { slug: `kontroll-underentreprenorer-personalliggare`, title: `Hur får jag kontroll på underentreprenörer med personalliggare?`, date: `2026-06-26`, updatedAt: `2026-06-26`, excerpt: `Underentreprenörer är största riskkällan vid Skatteverkskontroll. Så får du full koll på UE med digital personalliggare.`, keywords: [`underentreprenörer kontroll`, `personalliggare`, `personalliggare bygg`, `Byggliggaren`, `digital personalliggare`, `Skatteverket personalliggare`], content: [{ type: `p`, text: `Underentreprenörer är största riskkällan vid Skatteverkskontroll. Så får du full koll på UE med digital personalliggare. I den här artikeln går vi igenom svaret i detalj – och kopplar det till [Skatteverkets krav på personalliggare](/krav) och hur en modern [digital personalliggare](/digital-personalliggare) förenklar vardagen på bygget.` }, { type: `h2`, text: `Kort svar` }, { type: `p`, text: `Underentreprenörer är största riskkällan vid Skatteverkskontroll. Så får du full koll på UE med digital personalliggare.` }, { type: `h2`, text: `Vad säger reglerna?` }, { type: `p`, text: `Skatteverket kräver personalliggare på byggarbetsplatser där den sammanlagda byggkostnaden överstiger fyra prisbasbelopp (ca 240 000 kr under 2026). Kravet gäller från byggstart till slutbesiktning – oavsett om det är nybyggnation, renovering, [ROT-arbete](/personalliggare-rot-id06) eller [mark- och anläggningsarbete](/personalliggare-mark-anlaggning). Läs mer under [personalliggare bygg](/personalliggare-bygg).` }, { type: `h2`, text: `Så gör du i praktiken` }, { type: `p`, text: `Med en [digital personalliggare](/digital-personalliggare) som Byggliggaren skapar du ett projekt, sätter upp en QR-kod vid ingången och låter personal och underentreprenörer checka in via mobilen. Uppgifterna arkiveras automatiskt i två år – vilket är minimikravet från Skatteverket. Det kostar [299 kr per projekt och månad](/pris) utan bindningstid, och både [webb och app](/personalliggare-app) ingår.` }, { type: `h2`, text: `Varför Byggliggaren?` }, { type: `p`, text: `Byggliggaren är byggd för att vara enkel: inga ID06-brickor behövs, inga installationer i grindar, ingen utbildning krävs. Se hur vi står oss i vår [jämförelse av personalliggare](/jamfor), eller testa direkt i [funktionsöversikten](/funktion). Är du osäker på om ditt projekt kräver personalliggare kan du använda [vår guide](/behover-jag-personalliggare).` }], faq: [{ q: `Hur får jag kontroll på underentreprenörer med personalliggare?`, a: `Underentreprenörer är största riskkällan vid Skatteverkskontroll. Så får du full koll på UE med digital personalliggare.` }, { q: `Vad kostar en digital personalliggare?`, a: `Byggliggaren kostar 299 kr/månad per projekt utan bindningstid. Både webbversion och mobilapp ingår, liksom automatisk arkivering i minst två år.` }, { q: `Behöver jag ID06 för att uppfylla Skatteverkets krav?`, a: `Nej. ID06 är en branschstandard, inte ett lagkrav. En digital personalliggare med namn, personnummer, arbetsgivare och tider räcker för att klara Skatteverkets kontroll.` }, { q: `Hur länge måste personalliggaren sparas?`, a: `Minst två år efter att byggprojektet är slutfört. Med en digital personalliggare sker arkiveringen automatiskt.` }] },
  { slug: `minska-risk-fel-personalliggaren`, title: `Hur minskar jag risken för fel i personalliggaren?`, date: `2026-06-27`, updatedAt: `2026-06-27`, excerpt: `Fem konkreta åtgärder som minskar risken för fel i personalliggaren – och undviker kontrollavgift från Skatteverket.`, keywords: [`fel personalliggare risk`, `personalliggare`, `personalliggare bygg`, `Byggliggaren`, `digital personalliggare`, `Skatteverket personalliggare`], content: [{ type: `p`, text: `Fem konkreta åtgärder som minskar risken för fel i personalliggaren – och undviker kontrollavgift från Skatteverket. I den här artikeln går vi igenom svaret i detalj – och kopplar det till [Skatteverkets krav på personalliggare](/krav) och hur en modern [digital personalliggare](/digital-personalliggare) förenklar vardagen på bygget.` }, { type: `h2`, text: `Kort svar` }, { type: `p`, text: `Fem konkreta åtgärder som minskar risken för fel i personalliggaren – och undviker kontrollavgift från Skatteverket.` }, { type: `h2`, text: `Vad säger reglerna?` }, { type: `p`, text: `Skatteverket kräver personalliggare på byggarbetsplatser där den sammanlagda byggkostnaden överstiger fyra prisbasbelopp (ca 240 000 kr under 2026). Kravet gäller från byggstart till slutbesiktning – oavsett om det är nybyggnation, renovering, [ROT-arbete](/personalliggare-rot-id06) eller [mark- och anläggningsarbete](/personalliggare-mark-anlaggning). Läs mer under [personalliggare bygg](/personalliggare-bygg).` }, { type: `h2`, text: `Så gör du i praktiken` }, { type: `p`, text: `Med en [digital personalliggare](/digital-personalliggare) som Byggliggaren skapar du ett projekt, sätter upp en QR-kod vid ingången och låter personal och underentreprenörer checka in via mobilen. Uppgifterna arkiveras automatiskt i två år – vilket är minimikravet från Skatteverket. Det kostar [299 kr per projekt och månad](/pris) utan bindningstid, och både [webb och app](/personalliggare-app) ingår.` }, { type: `h2`, text: `Varför Byggliggaren?` }, { type: `p`, text: `Byggliggaren är byggd för att vara enkel: inga ID06-brickor behövs, inga installationer i grindar, ingen utbildning krävs. Se hur vi står oss i vår [jämförelse av personalliggare](/jamfor), eller testa direkt i [funktionsöversikten](/funktion). Är du osäker på om ditt projekt kräver personalliggare kan du använda [vår guide](/behover-jag-personalliggare).` }], faq: [{ q: `Hur minskar jag risken för fel i personalliggaren?`, a: `Fem konkreta åtgärder som minskar risken för fel i personalliggaren – och undviker kontrollavgift från Skatteverket.` }, { q: `Vad kostar en digital personalliggare?`, a: `Byggliggaren kostar 299 kr/månad per projekt utan bindningstid. Både webbversion och mobilapp ingår, liksom automatisk arkivering i minst två år.` }, { q: `Behöver jag ID06 för att uppfylla Skatteverkets krav?`, a: `Nej. ID06 är en branschstandard, inte ett lagkrav. En digital personalliggare med namn, personnummer, arbetsgivare och tider räcker för att klara Skatteverkets kontroll.` }, { q: `Hur länge måste personalliggaren sparas?`, a: `Minst två år efter att byggprojektet är slutfört. Med en digital personalliggare sker arkiveringen automatiskt.` }] },
  { slug: `personalliggare-lonesystem`, title: `Kan personalliggaren kopplas till lönesystem?`, date: `2026-06-29`, updatedAt: `2026-06-29`, excerpt: `Ja – en modern personalliggare kan exportera arbetade timmar till lönesystemet. Så sparar du timmar per lönekörning.`, keywords: [`personalliggare lönesystem`, `personalliggare`, `personalliggare bygg`, `Byggliggaren`, `digital personalliggare`, `Skatteverket personalliggare`], content: [{ type: `p`, text: `Ja – en modern personalliggare kan exportera arbetade timmar till lönesystemet. Så sparar du timmar per lönekörning. I den här artikeln går vi igenom svaret i detalj – och kopplar det till [Skatteverkets krav på personalliggare](/krav) och hur en modern [digital personalliggare](/digital-personalliggare) förenklar vardagen på bygget.` }, { type: `h2`, text: `Kort svar` }, { type: `p`, text: `Ja – en modern personalliggare kan exportera arbetade timmar till lönesystemet. Så sparar du timmar per lönekörning.` }, { type: `h2`, text: `Vad säger reglerna?` }, { type: `p`, text: `Skatteverket kräver personalliggare på byggarbetsplatser där den sammanlagda byggkostnaden överstiger fyra prisbasbelopp (ca 240 000 kr under 2026). Kravet gäller från byggstart till slutbesiktning – oavsett om det är nybyggnation, renovering, [ROT-arbete](/personalliggare-rot-id06) eller [mark- och anläggningsarbete](/personalliggare-mark-anlaggning). Läs mer under [personalliggare bygg](/personalliggare-bygg).` }, { type: `h2`, text: `Så gör du i praktiken` }, { type: `p`, text: `Med en [digital personalliggare](/digital-personalliggare) som Byggliggaren skapar du ett projekt, sätter upp en QR-kod vid ingången och låter personal och underentreprenörer checka in via mobilen. Uppgifterna arkiveras automatiskt i två år – vilket är minimikravet från Skatteverket. Det kostar [299 kr per projekt och månad](/pris) utan bindningstid, och både [webb och app](/personalliggare-app) ingår.` }, { type: `h2`, text: `Varför Byggliggaren?` }, { type: `p`, text: `Byggliggaren är byggd för att vara enkel: inga ID06-brickor behövs, inga installationer i grindar, ingen utbildning krävs. Se hur vi står oss i vår [jämförelse av personalliggare](/jamfor), eller testa direkt i [funktionsöversikten](/funktion). Är du osäker på om ditt projekt kräver personalliggare kan du använda [vår guide](/behover-jag-personalliggare).` }], faq: [{ q: `Kan personalliggaren kopplas till lönesystem?`, a: `Ja – en modern personalliggare kan exportera arbetade timmar till lönesystemet. Så sparar du timmar per lönekörning.` }, { q: `Vad kostar en digital personalliggare?`, a: `Byggliggaren kostar 299 kr/månad per projekt utan bindningstid. Både webbversion och mobilapp ingår, liksom automatisk arkivering i minst två år.` }, { q: `Behöver jag ID06 för att uppfylla Skatteverkets krav?`, a: `Nej. ID06 är en branschstandard, inte ett lagkrav. En digital personalliggare med namn, personnummer, arbetsgivare och tider räcker för att klara Skatteverkets kontroll.` }, { q: `Hur länge måste personalliggaren sparas?`, a: `Minst två år efter att byggprojektet är slutfört. Med en digital personalliggare sker arkiveringen automatiskt.` }] },
  { slug: `personalliggare-id06`, title: `Kan personalliggaren kopplas till ID06?`, date: `2026-07-01`, updatedAt: `2026-07-01`, excerpt: `Många personalliggare stödjer ID06-integration. Så fungerar det – och när det är värt kostnaden för ditt byggprojekt.`, keywords: [`personalliggare ID06`, `personalliggare`, `personalliggare bygg`, `Byggliggaren`, `digital personalliggare`, `Skatteverket personalliggare`], content: [{ type: `p`, text: `Många personalliggare stödjer ID06-integration. Så fungerar det – och när det är värt kostnaden för ditt byggprojekt. I den här artikeln går vi igenom svaret i detalj – och kopplar det till [Skatteverkets krav på personalliggare](/krav) och hur en modern [digital personalliggare](/digital-personalliggare) förenklar vardagen på bygget.` }, { type: `h2`, text: `Kort svar` }, { type: `p`, text: `Många personalliggare stödjer ID06-integration. Så fungerar det – och när det är värt kostnaden för ditt byggprojekt.` }, { type: `h2`, text: `Vad säger reglerna?` }, { type: `p`, text: `Skatteverket kräver personalliggare på byggarbetsplatser där den sammanlagda byggkostnaden överstiger fyra prisbasbelopp (ca 240 000 kr under 2026). Kravet gäller från byggstart till slutbesiktning – oavsett om det är nybyggnation, renovering, [ROT-arbete](/personalliggare-rot-id06) eller [mark- och anläggningsarbete](/personalliggare-mark-anlaggning). Läs mer under [personalliggare bygg](/personalliggare-bygg).` }, { type: `h2`, text: `Så gör du i praktiken` }, { type: `p`, text: `Med en [digital personalliggare](/digital-personalliggare) som Byggliggaren skapar du ett projekt, sätter upp en QR-kod vid ingången och låter personal och underentreprenörer checka in via mobilen. Uppgifterna arkiveras automatiskt i två år – vilket är minimikravet från Skatteverket. Det kostar [299 kr per projekt och månad](/pris) utan bindningstid, och både [webb och app](/personalliggare-app) ingår.` }, { type: `h2`, text: `Varför Byggliggaren?` }, { type: `p`, text: `Byggliggaren är byggd för att vara enkel: inga ID06-brickor behövs, inga installationer i grindar, ingen utbildning krävs. Se hur vi står oss i vår [jämförelse av personalliggare](/jamfor), eller testa direkt i [funktionsöversikten](/funktion). Är du osäker på om ditt projekt kräver personalliggare kan du använda [vår guide](/behover-jag-personalliggare).` }], faq: [{ q: `Kan personalliggaren kopplas till ID06?`, a: `Många personalliggare stödjer ID06-integration. Så fungerar det – och när det är värt kostnaden för ditt byggprojekt.` }, { q: `Vad kostar en digital personalliggare?`, a: `Byggliggaren kostar 299 kr/månad per projekt utan bindningstid. Både webbversion och mobilapp ingår, liksom automatisk arkivering i minst två år.` }, { q: `Behöver jag ID06 för att uppfylla Skatteverkets krav?`, a: `Nej. ID06 är en branschstandard, inte ett lagkrav. En digital personalliggare med namn, personnummer, arbetsgivare och tider räcker för att klara Skatteverkets kontroll.` }, { q: `Hur länge måste personalliggaren sparas?`, a: `Minst två år efter att byggprojektet är slutfört. Med en digital personalliggare sker arkiveringen automatiskt.` }] },
  { slug: `vilken-personalliggare-fungerar-med-id06`, title: `Vilken personalliggare fungerar med ID06?`, date: `2026-07-02`, updatedAt: `2026-07-02`, excerpt: `De flesta stora system stödjer ID06 – men även Byggliggaren kan användas parallellt. Så väljer du rätt lösning.`, keywords: [`personalliggare fungerar ID06`, `personalliggare`, `personalliggare bygg`, `Byggliggaren`, `digital personalliggare`, `Skatteverket personalliggare`], content: [{ type: `p`, text: `De flesta stora system stödjer ID06 – men även Byggliggaren kan användas parallellt. Så väljer du rätt lösning. I den här artikeln går vi igenom svaret i detalj – och kopplar det till [Skatteverkets krav på personalliggare](/krav) och hur en modern [digital personalliggare](/digital-personalliggare) förenklar vardagen på bygget.` }, { type: `h2`, text: `Kort svar` }, { type: `p`, text: `De flesta stora system stödjer ID06 – men även Byggliggaren kan användas parallellt. Så väljer du rätt lösning.` }, { type: `h2`, text: `Vad säger reglerna?` }, { type: `p`, text: `Skatteverket kräver personalliggare på byggarbetsplatser där den sammanlagda byggkostnaden överstiger fyra prisbasbelopp (ca 240 000 kr under 2026). Kravet gäller från byggstart till slutbesiktning – oavsett om det är nybyggnation, renovering, [ROT-arbete](/personalliggare-rot-id06) eller [mark- och anläggningsarbete](/personalliggare-mark-anlaggning). Läs mer under [personalliggare bygg](/personalliggare-bygg).` }, { type: `h2`, text: `Så gör du i praktiken` }, { type: `p`, text: `Med en [digital personalliggare](/digital-personalliggare) som Byggliggaren skapar du ett projekt, sätter upp en QR-kod vid ingången och låter personal och underentreprenörer checka in via mobilen. Uppgifterna arkiveras automatiskt i två år – vilket är minimikravet från Skatteverket. Det kostar [299 kr per projekt och månad](/pris) utan bindningstid, och både [webb och app](/personalliggare-app) ingår.` }, { type: `h2`, text: `Varför Byggliggaren?` }, { type: `p`, text: `Byggliggaren är byggd för att vara enkel: inga ID06-brickor behövs, inga installationer i grindar, ingen utbildning krävs. Se hur vi står oss i vår [jämförelse av personalliggare](/jamfor), eller testa direkt i [funktionsöversikten](/funktion). Är du osäker på om ditt projekt kräver personalliggare kan du använda [vår guide](/behover-jag-personalliggare).` }], faq: [{ q: `Vilken personalliggare fungerar med ID06?`, a: `De flesta stora system stödjer ID06 – men även Byggliggaren kan användas parallellt. Så väljer du rätt lösning.` }, { q: `Vad kostar en digital personalliggare?`, a: `Byggliggaren kostar 299 kr/månad per projekt utan bindningstid. Både webbversion och mobilapp ingår, liksom automatisk arkivering i minst två år.` }, { q: `Behöver jag ID06 för att uppfylla Skatteverkets krav?`, a: `Nej. ID06 är en branschstandard, inte ett lagkrav. En digital personalliggare med namn, personnummer, arbetsgivare och tider räcker för att klara Skatteverkets kontroll.` }, { q: `Hur länge måste personalliggaren sparas?`, a: `Minst två år efter att byggprojektet är slutfört. Med en digital personalliggare sker arkiveringen automatiskt.` }] },
  { slug: `hur-fungerar-id06-personalliggare-tillsammans`, title: `Hur fungerar ID06 och personalliggare tillsammans?`, date: `2026-07-04`, updatedAt: `2026-07-04`, excerpt: `ID06 identifierar personen, personalliggaren loggar tid. Så samspelar systemen på byggarbetsplatsen.`, keywords: [`ID06 personalliggare tillsammans`, `personalliggare`, `personalliggare bygg`, `Byggliggaren`, `digital personalliggare`, `Skatteverket personalliggare`], content: [{ type: `p`, text: `ID06 identifierar personen, personalliggaren loggar tid. Så samspelar systemen på byggarbetsplatsen. I den här artikeln går vi igenom svaret i detalj – och kopplar det till [Skatteverkets krav på personalliggare](/krav) och hur en modern [digital personalliggare](/digital-personalliggare) förenklar vardagen på bygget.` }, { type: `h2`, text: `Kort svar` }, { type: `p`, text: `ID06 identifierar personen, personalliggaren loggar tid. Så samspelar systemen på byggarbetsplatsen.` }, { type: `h2`, text: `Vad säger reglerna?` }, { type: `p`, text: `Skatteverket kräver personalliggare på byggarbetsplatser där den sammanlagda byggkostnaden överstiger fyra prisbasbelopp (ca 240 000 kr under 2026). Kravet gäller från byggstart till slutbesiktning – oavsett om det är nybyggnation, renovering, [ROT-arbete](/personalliggare-rot-id06) eller [mark- och anläggningsarbete](/personalliggare-mark-anlaggning). Läs mer under [personalliggare bygg](/personalliggare-bygg).` }, { type: `h2`, text: `Så gör du i praktiken` }, { type: `p`, text: `Med en [digital personalliggare](/digital-personalliggare) som Byggliggaren skapar du ett projekt, sätter upp en QR-kod vid ingången och låter personal och underentreprenörer checka in via mobilen. Uppgifterna arkiveras automatiskt i två år – vilket är minimikravet från Skatteverket. Det kostar [299 kr per projekt och månad](/pris) utan bindningstid, och både [webb och app](/personalliggare-app) ingår.` }, { type: `h2`, text: `Varför Byggliggaren?` }, { type: `p`, text: `Byggliggaren är byggd för att vara enkel: inga ID06-brickor behövs, inga installationer i grindar, ingen utbildning krävs. Se hur vi står oss i vår [jämförelse av personalliggare](/jamfor), eller testa direkt i [funktionsöversikten](/funktion). Är du osäker på om ditt projekt kräver personalliggare kan du använda [vår guide](/behover-jag-personalliggare).` }], faq: [{ q: `Hur fungerar ID06 och personalliggare tillsammans?`, a: `ID06 identifierar personen, personalliggaren loggar tid. Så samspelar systemen på byggarbetsplatsen.` }, { q: `Vad kostar en digital personalliggare?`, a: `Byggliggaren kostar 299 kr/månad per projekt utan bindningstid. Både webbversion och mobilapp ingår, liksom automatisk arkivering i minst två år.` }, { q: `Behöver jag ID06 för att uppfylla Skatteverkets krav?`, a: `Nej. ID06 är en branschstandard, inte ett lagkrav. En digital personalliggare med namn, personnummer, arbetsgivare och tider räcker för att klara Skatteverkets kontroll.` }, { q: `Hur länge måste personalliggaren sparas?`, a: `Minst två år efter att byggprojektet är slutfört. Med en digital personalliggare sker arkiveringen automatiskt.` }] },
  { slug: `hur-snabbt-komma-igang-digital-personalliggare`, title: `Hur snabbt kan man komma igång med en digital personalliggare?`, date: `2026-07-05`, updatedAt: `2026-07-05`, excerpt: `På 10 minuter är du igång med digital personalliggare. Så ser steg-för-steg-processen ut från registrering till första incheckningen.`, keywords: [`komma igång personalliggare`, `personalliggare`, `personalliggare bygg`, `Byggliggaren`, `digital personalliggare`, `Skatteverket personalliggare`], content: [{ type: `p`, text: `På 10 minuter är du igång med digital personalliggare. Så ser steg-för-steg-processen ut från registrering till första incheckningen. I den här artikeln går vi igenom svaret i detalj – och kopplar det till [Skatteverkets krav på personalliggare](/krav) och hur en modern [digital personalliggare](/digital-personalliggare) förenklar vardagen på bygget.` }, { type: `h2`, text: `Kort svar` }, { type: `p`, text: `På 10 minuter är du igång med digital personalliggare. Så ser steg-för-steg-processen ut från registrering till första incheckningen.` }, { type: `h2`, text: `Vad säger reglerna?` }, { type: `p`, text: `Skatteverket kräver personalliggare på byggarbetsplatser där den sammanlagda byggkostnaden överstiger fyra prisbasbelopp (ca 240 000 kr under 2026). Kravet gäller från byggstart till slutbesiktning – oavsett om det är nybyggnation, renovering, [ROT-arbete](/personalliggare-rot-id06) eller [mark- och anläggningsarbete](/personalliggare-mark-anlaggning). Läs mer under [personalliggare bygg](/personalliggare-bygg).` }, { type: `h2`, text: `Så gör du i praktiken` }, { type: `p`, text: `Med en [digital personalliggare](/digital-personalliggare) som Byggliggaren skapar du ett projekt, sätter upp en QR-kod vid ingången och låter personal och underentreprenörer checka in via mobilen. Uppgifterna arkiveras automatiskt i två år – vilket är minimikravet från Skatteverket. Det kostar [299 kr per projekt och månad](/pris) utan bindningstid, och både [webb och app](/personalliggare-app) ingår.` }, { type: `h2`, text: `Varför Byggliggaren?` }, { type: `p`, text: `Byggliggaren är byggd för att vara enkel: inga ID06-brickor behövs, inga installationer i grindar, ingen utbildning krävs. Se hur vi står oss i vår [jämförelse av personalliggare](/jamfor), eller testa direkt i [funktionsöversikten](/funktion). Är du osäker på om ditt projekt kräver personalliggare kan du använda [vår guide](/behover-jag-personalliggare).` }], faq: [{ q: `Hur snabbt kan man komma igång med en digital personalliggare?`, a: `På 10 minuter är du igång med digital personalliggare. Så ser steg-för-steg-processen ut från registrering till första incheckningen.` }, { q: `Vad kostar en digital personalliggare?`, a: `Byggliggaren kostar 299 kr/månad per projekt utan bindningstid. Både webbversion och mobilapp ingår, liksom automatisk arkivering i minst två år.` }, { q: `Behöver jag ID06 för att uppfylla Skatteverkets krav?`, a: `Nej. ID06 är en branschstandard, inte ett lagkrav. En digital personalliggare med namn, personnummer, arbetsgivare och tider räcker för att klara Skatteverkets kontroll.` }, { q: `Hur länge måste personalliggaren sparas?`, a: `Minst två år efter att byggprojektet är slutfört. Med en digital personalliggare sker arkiveringen automatiskt.` }] },
  { slug: `hur-manga-anvandare-personalliggaren`, title: `Hur många användare kan ha tillgång till personalliggaren?`, date: `2026-07-07`, updatedAt: `2026-07-07`, excerpt: `Obegränsat antal användare i Byggliggaren – arbetsledare, byggherre och UE kan alla få rätt behörighet. Så fördelar du åtkomst.`, keywords: [`användare personalliggare`, `personalliggare`, `personalliggare bygg`, `Byggliggaren`, `digital personalliggare`, `Skatteverket personalliggare`], content: [{ type: `p`, text: `Obegränsat antal användare i Byggliggaren – arbetsledare, byggherre och UE kan alla få rätt behörighet. Så fördelar du åtkomst. I den här artikeln går vi igenom svaret i detalj – och kopplar det till [Skatteverkets krav på personalliggare](/krav) och hur en modern [digital personalliggare](/digital-personalliggare) förenklar vardagen på bygget.` }, { type: `h2`, text: `Kort svar` }, { type: `p`, text: `Obegränsat antal användare i Byggliggaren – arbetsledare, byggherre och UE kan alla få rätt behörighet. Så fördelar du åtkomst.` }, { type: `h2`, text: `Vad säger reglerna?` }, { type: `p`, text: `Skatteverket kräver personalliggare på byggarbetsplatser där den sammanlagda byggkostnaden överstiger fyra prisbasbelopp (ca 240 000 kr under 2026). Kravet gäller från byggstart till slutbesiktning – oavsett om det är nybyggnation, renovering, [ROT-arbete](/personalliggare-rot-id06) eller [mark- och anläggningsarbete](/personalliggare-mark-anlaggning). Läs mer under [personalliggare bygg](/personalliggare-bygg).` }, { type: `h2`, text: `Så gör du i praktiken` }, { type: `p`, text: `Med en [digital personalliggare](/digital-personalliggare) som Byggliggaren skapar du ett projekt, sätter upp en QR-kod vid ingången och låter personal och underentreprenörer checka in via mobilen. Uppgifterna arkiveras automatiskt i två år – vilket är minimikravet från Skatteverket. Det kostar [299 kr per projekt och månad](/pris) utan bindningstid, och både [webb och app](/personalliggare-app) ingår.` }, { type: `h2`, text: `Varför Byggliggaren?` }, { type: `p`, text: `Byggliggaren är byggd för att vara enkel: inga ID06-brickor behövs, inga installationer i grindar, ingen utbildning krävs. Se hur vi står oss i vår [jämförelse av personalliggare](/jamfor), eller testa direkt i [funktionsöversikten](/funktion). Är du osäker på om ditt projekt kräver personalliggare kan du använda [vår guide](/behover-jag-personalliggare).` }], faq: [{ q: `Hur många användare kan ha tillgång till personalliggaren?`, a: `Obegränsat antal användare i Byggliggaren – arbetsledare, byggherre och UE kan alla få rätt behörighet. Så fördelar du åtkomst.` }, { q: `Vad kostar en digital personalliggare?`, a: `Byggliggaren kostar 299 kr/månad per projekt utan bindningstid. Både webbversion och mobilapp ingår, liksom automatisk arkivering i minst två år.` }, { q: `Behöver jag ID06 för att uppfylla Skatteverkets krav?`, a: `Nej. ID06 är en branschstandard, inte ett lagkrav. En digital personalliggare med namn, personnummer, arbetsgivare och tider räcker för att klara Skatteverkets kontroll.` }, { q: `Hur länge måste personalliggaren sparas?`, a: `Minst två år efter att byggprojektet är slutfört. Med en digital personalliggare sker arkiveringen automatiskt.` }] },
  { slug: `arbetsledare-flera-byggarbetsplatser`, title: `Kan arbetsledare administrera flera byggarbetsplatser?`, date: `2026-07-09`, updatedAt: `2026-07-09`, excerpt: `Ja – en arbetsledare kan administrera flera byggprojekt samtidigt i samma digitala personalliggare. Så gör du.`, keywords: [`arbetsledare flera projekt`, `personalliggare`, `personalliggare bygg`, `Byggliggaren`, `digital personalliggare`, `Skatteverket personalliggare`], content: [{ type: `p`, text: `Ja – en arbetsledare kan administrera flera byggprojekt samtidigt i samma digitala personalliggare. Så gör du. I den här artikeln går vi igenom svaret i detalj – och kopplar det till [Skatteverkets krav på personalliggare](/krav) och hur en modern [digital personalliggare](/digital-personalliggare) förenklar vardagen på bygget.` }, { type: `h2`, text: `Kort svar` }, { type: `p`, text: `Ja – en arbetsledare kan administrera flera byggprojekt samtidigt i samma digitala personalliggare. Så gör du.` }, { type: `h2`, text: `Vad säger reglerna?` }, { type: `p`, text: `Skatteverket kräver personalliggare på byggarbetsplatser där den sammanlagda byggkostnaden överstiger fyra prisbasbelopp (ca 240 000 kr under 2026). Kravet gäller från byggstart till slutbesiktning – oavsett om det är nybyggnation, renovering, [ROT-arbete](/personalliggare-rot-id06) eller [mark- och anläggningsarbete](/personalliggare-mark-anlaggning). Läs mer under [personalliggare bygg](/personalliggare-bygg).` }, { type: `h2`, text: `Så gör du i praktiken` }, { type: `p`, text: `Med en [digital personalliggare](/digital-personalliggare) som Byggliggaren skapar du ett projekt, sätter upp en QR-kod vid ingången och låter personal och underentreprenörer checka in via mobilen. Uppgifterna arkiveras automatiskt i två år – vilket är minimikravet från Skatteverket. Det kostar [299 kr per projekt och månad](/pris) utan bindningstid, och både [webb och app](/personalliggare-app) ingår.` }, { type: `h2`, text: `Varför Byggliggaren?` }, { type: `p`, text: `Byggliggaren är byggd för att vara enkel: inga ID06-brickor behövs, inga installationer i grindar, ingen utbildning krävs. Se hur vi står oss i vår [jämförelse av personalliggare](/jamfor), eller testa direkt i [funktionsöversikten](/funktion). Är du osäker på om ditt projekt kräver personalliggare kan du använda [vår guide](/behover-jag-personalliggare).` }], faq: [{ q: `Kan arbetsledare administrera flera byggarbetsplatser?`, a: `Ja – en arbetsledare kan administrera flera byggprojekt samtidigt i samma digitala personalliggare. Så gör du.` }, { q: `Vad kostar en digital personalliggare?`, a: `Byggliggaren kostar 299 kr/månad per projekt utan bindningstid. Både webbversion och mobilapp ingår, liksom automatisk arkivering i minst två år.` }, { q: `Behöver jag ID06 för att uppfylla Skatteverkets krav?`, a: `Nej. ID06 är en branschstandard, inte ett lagkrav. En digital personalliggare med namn, personnummer, arbetsgivare och tider räcker för att klara Skatteverkets kontroll.` }, { q: `Hur länge måste personalliggaren sparas?`, a: `Minst två år efter att byggprojektet är slutfört. Med en digital personalliggare sker arkiveringen automatiskt.` }] },
  { slug: `personalliggare-byggforetag-flera-projekt`, title: `Hur fungerar personalliggare för byggföretag med flera projekt?`, date: `2026-07-10`, updatedAt: `2026-07-10`, excerpt: `Så administrerar byggföretag flera projekt parallellt i en digital personalliggare – med en samlad översikt över alla arbetsplatser.`, keywords: [`personalliggare flera projekt`, `personalliggare`, `personalliggare bygg`, `Byggliggaren`, `digital personalliggare`, `Skatteverket personalliggare`], content: [{ type: `p`, text: `Så administrerar byggföretag flera projekt parallellt i en digital personalliggare – med en samlad översikt över alla arbetsplatser. I den här artikeln går vi igenom svaret i detalj – och kopplar det till [Skatteverkets krav på personalliggare](/krav) och hur en modern [digital personalliggare](/digital-personalliggare) förenklar vardagen på bygget.` }, { type: `h2`, text: `Kort svar` }, { type: `p`, text: `Så administrerar byggföretag flera projekt parallellt i en digital personalliggare – med en samlad översikt över alla arbetsplatser.` }, { type: `h2`, text: `Vad säger reglerna?` }, { type: `p`, text: `Skatteverket kräver personalliggare på byggarbetsplatser där den sammanlagda byggkostnaden överstiger fyra prisbasbelopp (ca 240 000 kr under 2026). Kravet gäller från byggstart till slutbesiktning – oavsett om det är nybyggnation, renovering, [ROT-arbete](/personalliggare-rot-id06) eller [mark- och anläggningsarbete](/personalliggare-mark-anlaggning). Läs mer under [personalliggare bygg](/personalliggare-bygg).` }, { type: `h2`, text: `Så gör du i praktiken` }, { type: `p`, text: `Med en [digital personalliggare](/digital-personalliggare) som Byggliggaren skapar du ett projekt, sätter upp en QR-kod vid ingången och låter personal och underentreprenörer checka in via mobilen. Uppgifterna arkiveras automatiskt i två år – vilket är minimikravet från Skatteverket. Det kostar [299 kr per projekt och månad](/pris) utan bindningstid, och både [webb och app](/personalliggare-app) ingår.` }, { type: `h2`, text: `Varför Byggliggaren?` }, { type: `p`, text: `Byggliggaren är byggd för att vara enkel: inga ID06-brickor behövs, inga installationer i grindar, ingen utbildning krävs. Se hur vi står oss i vår [jämförelse av personalliggare](/jamfor), eller testa direkt i [funktionsöversikten](/funktion). Är du osäker på om ditt projekt kräver personalliggare kan du använda [vår guide](/behover-jag-personalliggare).` }], faq: [{ q: `Hur fungerar personalliggare för byggföretag med flera projekt?`, a: `Så administrerar byggföretag flera projekt parallellt i en digital personalliggare – med en samlad översikt över alla arbetsplatser.` }, { q: `Vad kostar en digital personalliggare?`, a: `Byggliggaren kostar 299 kr/månad per projekt utan bindningstid. Både webbversion och mobilapp ingår, liksom automatisk arkivering i minst två år.` }, { q: `Behöver jag ID06 för att uppfylla Skatteverkets krav?`, a: `Nej. ID06 är en branschstandard, inte ett lagkrav. En digital personalliggare med namn, personnummer, arbetsgivare och tider räcker för att klara Skatteverkets kontroll.` }, { q: `Hur länge måste personalliggaren sparas?`, a: `Minst två år efter att byggprojektet är slutfört. Med en digital personalliggare sker arkiveringen automatiskt.` }] },
  { slug: `vad-valja-personalliggare-byggforetag`, title: `Vad ska jag välja för personalliggare till mitt byggföretag?`, date: `2026-07-12`, updatedAt: `2026-07-12`, excerpt: `Fem frågor du ska ställa dig innan du väljer personalliggare till ditt byggföretag – så väljer du rätt från start.`, keywords: [`välja personalliggare byggföretag`, `personalliggare`, `personalliggare bygg`, `Byggliggaren`, `digital personalliggare`, `Skatteverket personalliggare`], content: [{ type: `p`, text: `Fem frågor du ska ställa dig innan du väljer personalliggare till ditt byggföretag – så väljer du rätt från start. I den här artikeln går vi igenom svaret i detalj – och kopplar det till [Skatteverkets krav på personalliggare](/krav) och hur en modern [digital personalliggare](/digital-personalliggare) förenklar vardagen på bygget.` }, { type: `h2`, text: `Kort svar` }, { type: `p`, text: `Fem frågor du ska ställa dig innan du väljer personalliggare till ditt byggföretag – så väljer du rätt från start.` }, { type: `h2`, text: `Vad säger reglerna?` }, { type: `p`, text: `Skatteverket kräver personalliggare på byggarbetsplatser där den sammanlagda byggkostnaden överstiger fyra prisbasbelopp (ca 240 000 kr under 2026). Kravet gäller från byggstart till slutbesiktning – oavsett om det är nybyggnation, renovering, [ROT-arbete](/personalliggare-rot-id06) eller [mark- och anläggningsarbete](/personalliggare-mark-anlaggning). Läs mer under [personalliggare bygg](/personalliggare-bygg).` }, { type: `h2`, text: `Så gör du i praktiken` }, { type: `p`, text: `Med en [digital personalliggare](/digital-personalliggare) som Byggliggaren skapar du ett projekt, sätter upp en QR-kod vid ingången och låter personal och underentreprenörer checka in via mobilen. Uppgifterna arkiveras automatiskt i två år – vilket är minimikravet från Skatteverket. Det kostar [299 kr per projekt och månad](/pris) utan bindningstid, och både [webb och app](/personalliggare-app) ingår.` }, { type: `h2`, text: `Varför Byggliggaren?` }, { type: `p`, text: `Byggliggaren är byggd för att vara enkel: inga ID06-brickor behövs, inga installationer i grindar, ingen utbildning krävs. Se hur vi står oss i vår [jämförelse av personalliggare](/jamfor), eller testa direkt i [funktionsöversikten](/funktion). Är du osäker på om ditt projekt kräver personalliggare kan du använda [vår guide](/behover-jag-personalliggare).` }], faq: [{ q: `Vad ska jag välja för personalliggare till mitt byggföretag?`, a: `Fem frågor du ska ställa dig innan du väljer personalliggare till ditt byggföretag – så väljer du rätt från start.` }, { q: `Vad kostar en digital personalliggare?`, a: `Byggliggaren kostar 299 kr/månad per projekt utan bindningstid. Både webbversion och mobilapp ingår, liksom automatisk arkivering i minst två år.` }, { q: `Behöver jag ID06 för att uppfylla Skatteverkets krav?`, a: `Nej. ID06 är en branschstandard, inte ett lagkrav. En digital personalliggare med namn, personnummer, arbetsgivare och tider räcker för att klara Skatteverkets kontroll.` }, { q: `Hur länge måste personalliggaren sparas?`, a: `Minst två år efter att byggprojektet är slutfört. Med en digital personalliggare sker arkiveringen automatiskt.` }] },
  { slug: `jamfor-olika-system-personalliggare-bygg`, title: `Hur jämför man olika system för personalliggare bygg?`, date: `2026-07-13`, updatedAt: `2026-07-13`, excerpt: `Så jämför du personalliggare för bygg på pris, funktion och användarvänlighet – checklistan som avgör valet.`, keywords: [`jämför personalliggare`, `personalliggare`, `personalliggare bygg`, `Byggliggaren`, `digital personalliggare`, `Skatteverket personalliggare`], content: [{ type: `p`, text: `Så jämför du personalliggare för bygg på pris, funktion och användarvänlighet – checklistan som avgör valet. I den här artikeln går vi igenom svaret i detalj – och kopplar det till [Skatteverkets krav på personalliggare](/krav) och hur en modern [digital personalliggare](/digital-personalliggare) förenklar vardagen på bygget.` }, { type: `h2`, text: `Kort svar` }, { type: `p`, text: `Så jämför du personalliggare för bygg på pris, funktion och användarvänlighet – checklistan som avgör valet.` }, { type: `h2`, text: `Vad säger reglerna?` }, { type: `p`, text: `Skatteverket kräver personalliggare på byggarbetsplatser där den sammanlagda byggkostnaden överstiger fyra prisbasbelopp (ca 240 000 kr under 2026). Kravet gäller från byggstart till slutbesiktning – oavsett om det är nybyggnation, renovering, [ROT-arbete](/personalliggare-rot-id06) eller [mark- och anläggningsarbete](/personalliggare-mark-anlaggning). Läs mer under [personalliggare bygg](/personalliggare-bygg).` }, { type: `h2`, text: `Så gör du i praktiken` }, { type: `p`, text: `Med en [digital personalliggare](/digital-personalliggare) som Byggliggaren skapar du ett projekt, sätter upp en QR-kod vid ingången och låter personal och underentreprenörer checka in via mobilen. Uppgifterna arkiveras automatiskt i två år – vilket är minimikravet från Skatteverket. Det kostar [299 kr per projekt och månad](/pris) utan bindningstid, och både [webb och app](/personalliggare-app) ingår.` }, { type: `h2`, text: `Varför Byggliggaren?` }, { type: `p`, text: `Byggliggaren är byggd för att vara enkel: inga ID06-brickor behövs, inga installationer i grindar, ingen utbildning krävs. Se hur vi står oss i vår [jämförelse av personalliggare](/jamfor), eller testa direkt i [funktionsöversikten](/funktion). Är du osäker på om ditt projekt kräver personalliggare kan du använda [vår guide](/behover-jag-personalliggare).` }], faq: [{ q: `Hur jämför man olika system för personalliggare bygg?`, a: `Så jämför du personalliggare för bygg på pris, funktion och användarvänlighet – checklistan som avgör valet.` }, { q: `Vad kostar en digital personalliggare?`, a: `Byggliggaren kostar 299 kr/månad per projekt utan bindningstid. Både webbversion och mobilapp ingår, liksom automatisk arkivering i minst två år.` }, { q: `Behöver jag ID06 för att uppfylla Skatteverkets krav?`, a: `Nej. ID06 är en branschstandard, inte ett lagkrav. En digital personalliggare med namn, personnummer, arbetsgivare och tider räcker för att klara Skatteverkets kontroll.` }, { q: `Hur länge måste personalliggaren sparas?`, a: `Minst två år efter att byggprojektet är slutfört. Med en digital personalliggare sker arkiveringen automatiskt.` }] },
  { slug: `digital-personalliggare-krav-rekommendation`, title: `Är digital personalliggare ett krav eller bara en rekommendation?`, date: `2026-07-15`, updatedAt: `2026-07-15`, excerpt: `Digital personalliggare är ingen skyldighet – men i praktiken oundvikligt om du vill klara Skatteverkets krav utan stress. Så resonerar du.`, keywords: [`digital personalliggare krav`, `personalliggare`, `personalliggare bygg`, `Byggliggaren`, `digital personalliggare`, `Skatteverket personalliggare`], content: [{ type: `p`, text: `Digital personalliggare är ingen skyldighet – men i praktiken oundvikligt om du vill klara Skatteverkets krav utan stress. Så resonerar du. I den här artikeln går vi igenom svaret i detalj – och kopplar det till [Skatteverkets krav på personalliggare](/krav) och hur en modern [digital personalliggare](/digital-personalliggare) förenklar vardagen på bygget.` }, { type: `h2`, text: `Kort svar` }, { type: `p`, text: `Digital personalliggare är ingen skyldighet – men i praktiken oundvikligt om du vill klara Skatteverkets krav utan stress. Så resonerar du.` }, { type: `h2`, text: `Vad säger reglerna?` }, { type: `p`, text: `Skatteverket kräver personalliggare på byggarbetsplatser där den sammanlagda byggkostnaden överstiger fyra prisbasbelopp (ca 240 000 kr under 2026). Kravet gäller från byggstart till slutbesiktning – oavsett om det är nybyggnation, renovering, [ROT-arbete](/personalliggare-rot-id06) eller [mark- och anläggningsarbete](/personalliggare-mark-anlaggning). Läs mer under [personalliggare bygg](/personalliggare-bygg).` }, { type: `h2`, text: `Så gör du i praktiken` }, { type: `p`, text: `Med en [digital personalliggare](/digital-personalliggare) som Byggliggaren skapar du ett projekt, sätter upp en QR-kod vid ingången och låter personal och underentreprenörer checka in via mobilen. Uppgifterna arkiveras automatiskt i två år – vilket är minimikravet från Skatteverket. Det kostar [299 kr per projekt och månad](/pris) utan bindningstid, och både [webb och app](/personalliggare-app) ingår.` }, { type: `h2`, text: `Varför Byggliggaren?` }, { type: `p`, text: `Byggliggaren är byggd för att vara enkel: inga ID06-brickor behövs, inga installationer i grindar, ingen utbildning krävs. Se hur vi står oss i vår [jämförelse av personalliggare](/jamfor), eller testa direkt i [funktionsöversikten](/funktion). Är du osäker på om ditt projekt kräver personalliggare kan du använda [vår guide](/behover-jag-personalliggare).` }], faq: [{ q: `Är digital personalliggare ett krav eller bara en rekommendation?`, a: `Digital personalliggare är ingen skyldighet – men i praktiken oundvikligt om du vill klara Skatteverkets krav utan stress. Så resonerar du.` }, { q: `Vad kostar en digital personalliggare?`, a: `Byggliggaren kostar 299 kr/månad per projekt utan bindningstid. Både webbversion och mobilapp ingår, liksom automatisk arkivering i minst två år.` }, { q: `Behöver jag ID06 för att uppfylla Skatteverkets krav?`, a: `Nej. ID06 är en branschstandard, inte ett lagkrav. En digital personalliggare med namn, personnummer, arbetsgivare och tider räcker för att klara Skatteverkets kontroll.` }, { q: `Hur länge måste personalliggaren sparas?`, a: `Minst två år efter att byggprojektet är slutfört. Med en digital personalliggare sker arkiveringen automatiskt.` }] },
];

export function getPost(slug: string) {
  return BLOG_POSTS.find((p) => p.slug === slug);
}

const SV_MONTHS = [
  "januari", "februari", "mars", "april", "maj", "juni",
  "juli", "augusti", "september", "oktober", "november", "december",
];

export function formatDate(iso: string) {
  // Deterministic Swedish date formatting. Avoid toLocaleDateString, which
  // produces different output on the Worker SSR runtime (no full ICU) vs the
  // browser and triggers React hydration error #418.
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!m) return iso;
  const year = m[1];
  const month = SV_MONTHS[parseInt(m[2], 10) - 1] ?? m[2];
  const day = parseInt(m[3], 10);
  return `${day} ${month} ${year}`;
}
