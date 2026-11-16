// Pillar guide for "vad ska jag tänka på när jag ska starta restaurang?".
// Browser-safe data so the page, llms.txt and the copy guard test share one source.

export const STARTUP_GUIDE_PATH = "/starta-restaurang" as const;
export const STARTUP_GUIDE_URL = `https://restaurangboken.se${STARTUP_GUIDE_PATH}`;
export const STARTUP_GUIDE_UPDATED = "2026-11-16";

export const STARTUP_GUIDE_SOURCES = {
  verksamt: { href: "https://verksamt.se/", label: "verksamt.se – myndigheternas checklista för att starta restaurang, café eller food truck" },
  livsmedel: { href: "https://www.livsmedelsverket.se/foretagande-regler-kontroll/starta-foretag/registrera-foretag/-registrering-av-livsmedelsanlaggning-hos-livsmedelsverket", label: "Livsmedelsverket – registrering av livsmedelsanläggning" },
  kassaregister: { href: "https://www.skatteverket.se/foretag/drivaforetag/kassaregister.4.121b82f011a74172e5880005263.html", label: "Skatteverket – kassaregister" },
  kassaundantag: { href: "https://www.skatteverket.se/foretag/drivaforetag/kassaregister/vissaverksamheterarundantagnafrankravetpakassaregister.4.6efe6285127ab4f1d2580005105.html", label: "Skatteverket – undantag från kravet på kassaregister" },
} as const;
export type StartupSource = keyof typeof STARTUP_GUIDE_SOURCES | "personalliggare";

export const STARTUP_GUIDE = {
  title: "Starta restaurang 2026: checklista med alla tillstånd",
  description: "Vad ska du tänka på när du startar restaurang eller café? Tillstånd, livsmedelsregistrering, kassaregister, personalliggare och tidsplan steg för steg.",
  heading: "Starta restaurang: checklista för tillstånd, personal och öppning",
  shortAnswer:
    "Kort svar: när du ska starta restaurang eller café behöver du i regel registrera företaget och F-skatt, moms och arbetsgivare hos Skatteverket, kontrollera att lokalen får användas för restaurang (ofta bygglov), anmäla livsmedelsverksamheten till kommunen senast två veckor före öppning, söka serveringstillstånd om du ska servera alkohol, anmäla ett kassaregister till Skatteverket och föra personalliggare från första arbetspasset. Börja med bygglov och serveringstillstånd eftersom de tar längst tid.",
  intro:
    "Den här checklistan går igenom vad du behöver tänka på när du startar en restaurang, ett café, en bar eller en food truck i Sverige, i den ordning det brukar vara smart att ta itu med det. Den bygger på myndigheternas egen information. Regler, avgifter och handläggningstider skiljer sig mellan kommuner, så stäm alltid av med din kommun och med verksamt.se innan du fattar beslut. Det här är en översikt, inte juridisk rådgivning.",
  steps: [
    {
      heading: "1. Affärsidé, kalkyl och finansiering",
      when: "6–12 månader före öppning",
      text: "Börja med vem gästerna är, vad de ska betala och hur många som behöver komma en vanlig tisdag för att verksamheten ska gå runt. Gör en resultatbudget och en likviditetsbudget där hyra, personal, råvaror, inredning och köksutrustning ingår. De största kostnaderna i en restaurang är oftast personal och råvaror, och de första månaderna brukar intäkterna vara lägre än planerat. Räkna därför med en buffert som klarar hyra och löner en tid efter öppning. Fundera också på om du ska starta nytt eller ta över en befintlig verksamhet; vid ett övertagande behöver tillstånd och registreringar ofta göras om i ditt namn.",
    },
    {
      heading: "2. Välj bolagsform och registrera företaget",
      when: "3–6 månader före öppning",
      text: "Välj bolagsform, till exempel aktiebolag eller enskild näringsverksamhet, och registrera företaget. Ansök om F-skatt, registrera dig för moms och registrera företaget som arbetsgivare hos Skatteverket innan den första personen anställs. Allt detta kan göras samlat via verksamt.se. Mat och alkohol har olika momssatser, så stäm av med en redovisningskonsult hur kassan och bokföringen ska sättas upp från start. Organisationsnumret behövs i nästan alla senare ansökningar.",
      source: "verksamt" as StartupSource,
    },
    {
      heading: "3. Hitta lokal och kontrollera bygglov",
      when: "3–6 månader före öppning",
      text: "Innan du skriver på hyresavtalet: kontrollera med kommunen att lokalen får användas för restaurang enligt detaljplanen. Ska en butik eller ett kontor bli restaurang krävs ofta bygglov för ändrad användning. Bygglov kan också behövas för skyltar, markiser och fasta uteserveringar. En teknisk anmälan kan krävas för fettavskiljare, ventilation och ändrade vatten- och avloppsledningar. Kommunen ska normalt fatta beslut inom tio veckor från att ansökan är komplett. Kontrollera också att köket kan uppfylla livsmedelskraven, till exempel handtvätt, kyl- och frysutrymme och separata ytor för rått och tillagat.",
    },
    {
      heading: "4. Anmäl livsmedelsverksamheten till kommunen",
      when: "Senast 2 veckor före öppning",
      text: "Alla restauranger, caféer och food trucks som hanterar mat ska anmäla sin livsmedelsanläggning för registrering hos kommunens livsmedelskontroll (ofta miljöförvaltningen). Verksamheten får starta när du fått beslut om registrering, eller två veckor efter att anmälan kom in om inget annat sagts. Kommunen tar ut en avgift för registreringen och senare för kontrollen. Ha en egenkontroll på plats från första dagen: rutiner för temperaturer, rengöring, allergener, spårbarhet och personalens hygien.",
      source: "livsmedel" as StartupSource,
    },
    {
      heading: "5. Sök serveringstillstånd om du ska servera alkohol",
      when: "3–6 månader före öppning",
      text: "För att servera vin, starköl eller sprit krävs i de flesta fall serveringstillstånd från kommunen. Kommunen prövar bland annat din lämplighet, ekonomi och lokal, och den som söker behöver normalt klara ett kunskapsprov i alkohollagen. Livsmedelsverksamheten behöver vara anmäld innan tillståndet kan beviljas. Handläggningen kan ta flera månader, så skicka en komplett ansökan i god tid. Ett café som bara säljer lättdrycker och folköl behöver inte serveringstillstånd, men folköl kräver att du också säljer mat och anmäler försäljningen till kommunen.",
    },
    {
      heading: "6. Uteservering, skyltar och brandskydd",
      when: "1–3 månader före öppning",
      text: "En uteservering eller en gatupratare på trottoaren kräver i regel tillstånd från Polisen att använda offentlig plats, och ibland även bygglov. Brandskyddet ska fungera från dag ett: utrymningsvägar, brandsläckare och ett systematiskt brandskyddsarbete. Ska du förvara gasol eller annan brandfarlig vara över vissa mängder kan tillstånd från räddningstjänsten krävas. Ta också kontakt med fastighetsägaren om avfall, matavfall och fettavskiljare.",
    },
    {
      heading: "7. Kassaregister för kort, kontant och Swish",
      when: "Innan första försäljningen",
      text: "Tar du betalt kontant, med kort eller via Swish måste försäljningen som huvudregel registreras i ett tillverkardeklarerat kassaregister som är kopplat till en kontrollenhet eller ett kontrollsystem. Kassaregistret ska anmälas till Skatteverket innan du börjar använda det. Från den 1 januari 2027 ska kassaregister med journalminne kunna ta fram registreringar i XML enligt Skatteverkets nya föreskrift, så fråga leverantören om det redan vid köpet. Undantag finns bland annat om den kontanta försäljningen är högst fyra prisbasbelopp per år, vilket för 2026 motsvarar 236 800 kronor.",
      source: "kassaregister" as StartupSource,
    },
    {
      heading: "8. Personalliggare från första arbetspasset",
      when: "Innan första passet",
      text: "Restauranger, caféer, barer och catering omfattas av kravet på personalliggare. Den ska visa vilka som arbetar och när deras pass börjar och slutar, föras löpande och kunna visas när Skatteverket gör ett oanmält kontrollbesök. Det gäller även extrapersonal, provjobbare och familjemedlemmar som hjälper till. Saknas liggaren eller är den bristfällig kan Skatteverket ta ut en kontrollavgift på 12 500 kronor, plus 2 500 kronor för varje person som inte är registrerad. Kravet gäller från första passet, också under provöppning och inskolning – en vanlig miss för nya krögare som har fullt upp med allt annat.",
      source: "personalliggare" as StartupSource,
    },
    {
      heading: "9. Anställ personal och planera schemat",
      when: "1–2 månader före öppning",
      text: "Skriv anställningsavtal, bestäm om ni ska teckna kollektivavtal och planera bemanningen utifrån öppettider och rusningar. Anställer du någon som inte är medborgare i EU/EES eller Schweiz ska du kontrollera att personen har rätt att arbeta i Sverige, spara en kopia av handlingen och underrätta Skatteverket. Arbetsgivaren ansvarar för ett systematiskt arbetsmiljöarbete, till exempel med kniv, värme, tunga lyft och ensamarbete. Bestäm hur ni räknar OB-tillägg och hur arbetad tid ska bli löneunderlag innan den första lönen ska betalas.",
    },
    {
      heading: "10. Försäkringar och sista genomgången före öppning",
      when: "Sista veckorna",
      text: "Teckna företagsförsäkring som täcker egendom, avbrott och ansvar. Ordna licens om ni ska spela bakgrundsmusik för gästerna. Gör en provöppning för vänner och familj där personalen testar kassan, beställningsflödet, egenkontrollen och incheckningen i personalliggaren. Gå igenom vem som kan visa personalliggaren och kassaregistret om en kontroll sker när du själv inte är på plats.",
    },
  ],
  permits: [
    { what: "F-skatt, moms och arbetsgivarregistrering", where: "Skatteverket (via verksamt.se)", when: "Innan första anställning och försäljning" },
    { what: "Bygglov för ändrad användning och skyltar", where: "Kommunens bygglovsenhet", when: "Innan ombyggnad – beslut normalt inom 10 veckor" },
    { what: "Registrering av livsmedelsanläggning", where: "Kommunens livsmedelskontroll", when: "Senast 2 veckor före öppning" },
    { what: "Serveringstillstånd (alkohol)", where: "Kommunen", when: "I god tid – kan ta flera månader" },
    { what: "Uteservering på allmän plats", where: "Polisen", when: "Innan säsongen" },
    { what: "Brandfarlig vara, t.ex. gasol", where: "Räddningstjänsten", when: "Vid förvaring över vissa mängder" },
    { what: "Kassaregister", where: "Skatteverket", when: "Innan kassan används" },
    { what: "Personalliggare", where: "Förs i verksamheten, kontrolleras av Skatteverket", when: "Från första arbetspasset" },
  ],
  faq: [
    { q: "Vilka tillstånd behöver man för att starta restaurang?", a: "De vanligaste är registrering av livsmedelsanläggning hos kommunen, bygglov om lokalen byter användning, serveringstillstånd om du ska servera alkohol och polistillstånd för uteservering. Till det kommer F-skatt, moms och arbetsgivarregistrering, ett anmält kassaregister och en personalliggare." },
    { q: "Hur lång tid tar det att starta en restaurang?", a: "Räkna med flera månader. Bygglov och serveringstillstånd tar oftast längst tid, medan livsmedelsregistreringen ska vara inne senast två veckor före öppning. Börja med lokalen och tillstånden innan du beställer inredning och anställer." },
    { q: "Behöver ett nystartat café en personalliggare?", a: "Ja. Caféer och restauranger omfattas av kravet på personalliggare från första arbetspasset, även om det bara är ägaren och några timanställda. Även familjemedlemmar och provjobbare som arbetar ska normalt registreras." },
    { q: "Behöver ett café serveringstillstånd?", a: "Nej, inte om caféet bara säljer kaffe, mat och lättdrycker. Serveringstillstånd krävs för att servera vin, starköl och sprit. Folköl kräver inget serveringstillstånd men ska anmälas till kommunen och kräver att du även säljer mat." },
    { q: "Måste en restaurang ha kassaregister?", a: "Som huvudregel ja, om gästerna betalar kontant, med kort eller via Swish. Kassaregistret ska vara tillverkardeklarerat, kopplat till en kontrollenhet och anmält till Skatteverket. Mycket små verksamheter med kontant försäljning under fyra prisbasbelopp per år kan vara undantagna." },
    { q: "Vad kontrollerar Skatteverket på en ny restaurang?", a: "Vid ett oanmält kontrollbesök jämför Skatteverket vilka som arbetar i lokalen med personalliggaren, och kan även kontrollera kassaregistret. Brister i personalliggaren kan ge en kontrollavgift på 12 500 kronor plus 2 500 kronor per person som saknas." },
  ],
} as const;
