// Statiskt SEO-innehåll för Pizzaregistret (endast pizzadomänerna).
// Fakta begränsas till det som redan står på pizzaregistret.se: 299 kr/mån exkl. moms,
// första månaden gratis, QR-incheckning, 22 språk, export, kontrollavgift 12 500 kr + 2 500 kr/person.

export type PizzaSection = { id: string; heading: string; paras: string[] };
export type PizzaArticle = {
  path: string;
  kind: "topic" | "guide" | "jamforelse";
  title: string;
  description: string;
  h1: string;
  intro: string;
  sections: PizzaSection[];
  table?: { caption: string; head: string[]; rows: string[][] };
  faq: { q: string; a: string }[];
  related: string[];
};

export const PIZZA_SITE = "https://pizzaregistret.se";

const TOPIC: PizzaArticle = {
  path: "/personalliggare-pizzeria",
  kind: "topic",
  title: "Personalliggare för pizzeria | Pizzaregistret",
  description: "Elektronisk personalliggare för pizzerior med QR-incheckning, app och iPad. Första månaden gratis, sedan 299 kr/mån exkl. moms.",
  h1: "Elektronisk personalliggare för pizzeria",
  intro: "Pizzaregistret är en personalliggare byggd för pizzerior, pizzabagerier och pizza take away. Personalen checkar in när passet börjar och ut när det slutar – på datorn eller iPaden i restaurangen, eller med egen mobil via QR-koden. Du ser direkt vem som är på plats och kan exportera liggaren när Skatteverket kommer.",
  sections: [
    { id: "varfor", heading: "Varför pizzerian behöver en personalliggare", paras: [
      "Restauranger och pizzerior omfattas av kravet på personalliggare enligt skatteförfarandelagen. Alla som arbetar i verksamheten – ägare, anställda, extrapersonal och familjemedlemmar – ska registreras när de börjar och slutar sitt arbetspass. För en pizzeria där bemanningen skiftar mellan lunch, kväll och helg är det lätt att en registrering glöms bort om rutinen bygger på papper och penna.",
      "Skatteverket kan komma utan förvarning och jämföra personalliggaren med vilka som faktiskt är på plats. Saknas en korrekt personalliggare kan pizzerian få en kontrollavgift på 12 500 kr plus 2 500 kr per person som inte är registrerad. En elektronisk lösning gör det enklare att ha ordning varje dag, inte bara den dag kontrollen kommer.",
    ] },
    { id: "sa-fungerar-det", heading: "Så fungerar Pizzaregistret i pizzerian", paras: [
      "Du skapar verksamheten med pizzerians namn, adress och organisationsnummer. Sedan skriver du ut QR-skylten och sätter den vid personalingången eller disken. Personalen checkar in på datorn eller iPaden i restaurangen, eller skannar koden med sin egen mobil. Ingen app krävs och incheckningen finns på 22 språk, vilket underlättar när personalgruppen talar olika språk.",
      "In- och utcheckningarna ger en tidrapport per anställd som du kan exportera och använda som underlag för lönen. Allt sparas i molnet, så du slipper papperslistor, ID06-brickor och extra hårdvara.",
    ] },
    { id: "pris", heading: "Ett fast pris per pizzeria", paras: [
      "Pizzaregistret kostar 299 kr/mån per verksamhet exkl. moms, med obegränsat antal personer, app och webb, 22 språk och ingen bindningstid. Första månaden är gratis – månadspriset debiteras först efter 30 dagar. Har du flera pizzerior hanterar du alla från samma inloggning.",
    ] },
  ],
  faq: [
    { q: "Måste en pizzeria ha personalliggare?", a: "Ja. Restauranger och pizzerior omfattas av kravet på personalliggare enligt skatteförfarandelagen. Alla som arbetar i verksamheten – ägare, anställda, extrapersonal och familjemedlemmar – ska registreras när de börjar och slutar sitt arbetspass." },
    { q: "Behöver jag köpa någon hårdvara?", a: "Nej. Det räcker med personalens mobiler eller en befintlig iPad, surfplatta eller dator. Inga ID06-brickor eller speciella terminaler behövs." },
  ],
  related: ["/guider/personalliggare-pizzeria", "/guider/kontrollavgift-personalliggare", "/guider/vem-ska-registreras", "/guider/oanmald-kontroll"],
};

const GUIDES: PizzaArticle[] = [
  {
    path: "/guider/personalliggare-pizzeria",
    kind: "guide",
    title: "Personalliggare för pizzeria – när gäller kravet?",
    description: "Vad är en personalliggare och när gäller kravet för pizzerior? En översikt för pizzeria, pizzabageri och pizza take away – och hur du kommer igång.",
    h1: "Vad är en personalliggare och när gäller kravet för pizzerior?",
    intro: "En personalliggare är en löpande förteckning över vilka som arbetar i verksamheten och när deras arbetspass börjar och slutar. För pizzerior är den inte ett frivilligt verktyg utan ett krav. Den här guiden går igenom vad liggaren ska innehålla i praktiken, varför kravet finns och hur du får en rutin som håller även en stressig fredagskväll.",
    sections: [
      { id: "vad-ar", heading: "Vad är en personalliggare?", paras: [
        "En personalliggare dokumenterar vem som är på jobbet och när. Varje gång någon börjar ett pass ska det registreras, och likadant när passet slutar. Liggaren ska spegla verkligheten just nu – inte ett schema som gjordes i förväg och inte en sammanställning som fylls i i efterhand när kvällen är slut.",
        "Tanken är att den som kontrollerar ska kunna se vilka som arbetar i lokalen och jämföra det med vilka som faktiskt står vid ugnen, i kassan eller kör ut beställningar. Därför spelar det roll att registreringen sker direkt, när arbetet börjar. En liggare som ligger i en pärm på kontoret och fylls i på måndagar fyller inte den funktionen.",
        "Personalliggaren är också något annat än ett schema. Schemat visar vad som var planerat. Personalliggaren visar vad som faktiskt hände. Om någon ringer in sig sjuk och en kollega hoppar in ska det synas i liggaren, oavsett vad som stod på schemat.",
      ] },
      { id: "nar-galler", heading: "När gäller kravet för en pizzeria?", paras: [
        "Restauranger och pizzerior omfattas av kravet på personalliggare enligt skatteförfarandelagen. Det gäller oavsett om du driver en klassisk kvarterspizzeria med sittplatser, ett pizzabageri eller en ren pizza take away. Det avgörande är verksamheten, inte hur lokalen ser ut eller om gästerna äter på plats.",
        "Kravet gäller alla som arbetar i verksamheten. Det innebär ägare, anställda, extrapersonal och familjemedlemmar. Många pizzerior drivs av en familj där flera hjälper till under rusningstid, och det är just i de lägena det är lätt att missa en registrering. Läs mer i vår guide om vem som ska registreras.",
        "Är du osäker på hur reglerna gäller för just ditt upplägg är det Skatteverket som ger besked. Pizzaregistret hjälper dig med registreringen och uppföljningen, men ansvaret för att uppgifterna är kompletta ligger kvar hos den som driver verksamheten.",
      ] },
      { id: "varfor-kravet", heading: "Varför finns kravet?", paras: [
        "Syftet med personalliggare är att göra det möjligt att kontrollera vilka som arbetar i branscher där det har varit vanligt med svartarbete. För dig som sköter dig innebär en korrekt liggare framför allt trygghet: när Skatteverket kommer kan du visa att allt stämmer.",
        "Skatteverket kan komma utan förvarning och jämföra personalliggaren med vilka som faktiskt är på plats. Saknas en korrekt personalliggare kan pizzerian få en kontrollavgift på 12 500 kr plus 2 500 kr per person som inte är registrerad. Hur en kontroll går till beskriver vi i guiden om oanmäld kontroll.",
      ] },
      { id: "papper-eller-elektroniskt", heading: "Papper eller elektronisk personalliggare?", paras: [
        "Personalliggaren kan föras på papper eller elektroniskt. Papperet har fördelen att det inte kräver någon teknik, men det har tydliga nackdelar i en pizzeria: pennan försvinner, mjöl och sås hamnar på bladen, och det är svårt att i efterhand se om något har ändrats. Dessutom måste någon hålla ordning på pärmarna.",
        "Med en elektronisk personalliggare som Pizzaregistret checkar personalen in på datorn eller iPaden i restaurangen, eller med egen mobil via QR-koden. Ingen app behöver laddas ner. Du ser direkt vem som är incheckad och kan exportera liggaren när den behövs. Vi har jämfört alternativen mer i detalj på sidan om pappersliggare och elektronisk personalliggare.",
      ] },
      { id: "kom-igang", heading: "Så kommer du igång", paras: [
        "Börja med att skapa verksamheten med pizzerians namn, adress och organisationsnummer. Lägg sedan upp QR-skylten vid personalingången eller vid disken, där alla passerar innan de börjar jobba. Gå igenom rutinen med personalen vid ett lugnt tillfälle, så att alla har provat att checka in och ut innan det blir skarpt läge.",
        "Bestäm också vem som har ansvar för att följa upp. En bra vana är att den som öppnar kontrollerar att alla som är på plats är incheckade, och att den som stänger ser till att alla har checkat ut. Incheckningen finns på 22 språk, vilket gör det enklare för personal som inte har svenska som förstaspråk.",
        "Pizzaregistret kostar 299 kr/mån per verksamhet exkl. moms, med obegränsat antal personer och ingen bindningstid. Första månaden är gratis – månadspriset debiteras först efter 30 dagar.",
      ] },
      { id: "vanliga-misstag", heading: "Vanliga misstag att undvika", paras: [
        "Det vanligaste misstaget är att registreringen skjuts upp. Någon kommer in under rusningen, börjar direkt vid ugnen och tänker checka in senare. När kvällen är slut är det glömt. Gör därför incheckningen till det första som händer när någon kommer in, före förklädet och före första degen.",
        "Ett annat misstag är att bara tänka på de fast anställda. Ägaren, familjemedlemmen som tar telefonen och kompisen som hjälper till en fredag arbetar också i verksamheten. Om de inte finns med i liggaren stämmer den inte med verkligheten.",
        "Ett tredje misstag är att bara en person vet hur liggaren fungerar. Om den personen är ledig när kontrollen kommer blir det onödigt stressigt. Se till att alla som öppnar och stänger kan visa vem som är incheckad.",
      ] },
    ],
    faq: [
      { q: "Gäller kravet även för pizza take away?", a: "Ja. Kravet gäller pizzerior och restaurangverksamhet, även om gästerna hämtar maten och inte äter på plats." },
      { q: "Räcker det med ett schema?", a: "Nej. Schemat visar vad som var planerat. Personalliggaren ska visa när varje person faktiskt började och slutade sitt pass." },
      { q: "Behöver personalen ladda ner en app?", a: "Nej. Personalen checkar in på datorn eller iPaden i restaurangen, eller med egen mobil via QR-koden i webbläsaren." },
    ],
    related: ["/guider/vem-ska-registreras", "/guider/oanmald-kontroll", "/jamforelse/personalliggare-pizzeria"],
  },
  {
    path: "/guider/kontrollavgift-personalliggare",
    kind: "guide",
    title: "Kontrollavgift personalliggare – pizzeria",
    description: "Vad händer vid en kontroll av personalliggaren och vad kostar det? 12 500 kr plus 2 500 kr per person som inte är registrerad. Så undviker pizzerian avgiften.",
    h1: "Kontrollavgift för personalliggare: vad händer och vad kostar det?",
    intro: "Den som driver en pizzeria får förr eller senare frågan: vad händer om Skatteverket kommer och personalliggaren inte stämmer? Den här guiden förklarar hur en kontroll går till i stora drag, vilka belopp det handlar om och hur du bygger en rutin som gör att du kan ta emot ett besök utan oro.",
    sections: [
      { id: "kontrollen", heading: "Så går en kontroll till", paras: [
        "Skatteverket kan komma utan förvarning och jämföra personalliggaren med vilka som faktiskt är på plats. Kontrollanterna vill se vilka som arbetar just nu och om de finns registrerade i liggaren. Besöket sker ofta under öppettid, när det är som mest att göra.",
        "För dig som driver pizzerian handlar det om att snabbt kunna visa liggaren. Står någon vid ugnen som inte har checkat in, eller har någon gått hem utan att checka ut, syns det direkt. Därför är den dagliga rutinen viktigare än vad som händer under själva besöket.",
        "Kontrollen gäller inte bara anställda. Ägare, extrapersonal och familjemedlemmar som arbetar ska också finnas med. I många pizzerior är det just en extra hand under fredagsrushen som saknas i liggaren.",
      ] },
      { id: "belopp", heading: "Vad kostar det om liggaren inte stämmer?", paras: [
        "Saknas en korrekt personalliggare kan pizzerian få en kontrollavgift på 12 500 kr plus 2 500 kr per person som inte är registrerad. Beloppet växer alltså med antalet personer som saknas. En kväll med tre oregistrerade personer blir snabbt betydligt dyrare än grundbeloppet.",
        "Jämför det med kostnaden för att ha ordning: Pizzaregistret kostar 299 kr/mån per verksamhet exkl. moms. Avgiften vid en enda kontroll motsvarar alltså många års abonnemang. Men det viktigaste är inte räknestycket – det är att du kan visa att verksamheten sköts korrekt.",
      ] },
      { id: "vanliga-brister", heading: "Vanliga brister i pizzerior", paras: [
        "Den vanligaste bristen är att registreringen inte sker i direkt anslutning till att passet börjar. Någon kommer in, knådar deg och tänker fylla i liggaren senare. Ett annat vanligt problem är att familjemedlemmar som hjälper till ett par timmar inte registreras alls, eftersom de inte ses som personal.",
        "Pappersliggare har dessutom egna risker: bladen försvinner, blir oläsliga eller fylls i i efterhand. Med en elektronisk personalliggare finns registreringen kvar och du kan exportera liggaren direkt.",
      ] },
      { id: "forebygg", heading: "Så förebygger du kontrollavgift", paras: [
        "Gör incheckningen till första steget i varje pass. Sätt QR-skylten vid personalingången eller disken, så att alla passerar den innan de börjar. Personalen checkar in på datorn eller iPaden i restaurangen, eller med egen mobil. Ingen app krävs.",
        "Utse en ansvarig per pass. Den som öppnar ser att alla på plats är incheckade, och den som stänger ser till att alla har checkat ut. Gå igenom rutinen med nyanställda innan första passet. Incheckningen finns på 22 språk, vilket gör det lättare för alla att förstå.",
        "Se till att fler än du kan visa liggaren. Om kontrollen kommer en kväll när du inte är på plats ska den som står i kassan veta var liggaren finns. I Pizzaregistret visar du direkt vem som är incheckad.",
      ] },
      { id: "efter-kontrollen", heading: "Efter kontrollen", paras: [
        "Har kontrollen visat brister är det ett tydligt tecken på att rutinen behöver ses över. Gå igenom vad som gick fel: var det en ny person som inte visste hur man checkar in, eller en familjemedlem som inte registrerades? Justera rutinen och följ upp de närmaste veckorna.",
        "Har du frågor om ett beslut eller hur reglerna ska tolkas i just ditt fall är det Skatteverket som kan ge besked. Läs också vår guide om hur du förbereder dig för ett oanmält besök.",
      ] },
      { id: "raknexempel", heading: "Ett räkneexempel", paras: [
        "Tänk dig en fredagskväll med fem personer i tjänst: ägaren, två anställda, en extraanställd och en familjemedlem som hjälper till med telefonbeställningar. Ägaren och de två anställda har checkat in, men den extraanställda och familjemedlemmen saknas i liggaren.",
        "Om Skatteverket kommer just då och liggaren inte är korrekt kan pizzerian få en kontrollavgift på 12 500 kr plus 2 500 kr per person som inte är registrerad. I exemplet saknas två personer. Det visar hur snabbt beloppet växer när fler personer saknas, och varför det lönar sig att alla checkar in direkt.",
        "Exemplet visar också var bristerna brukar uppstå: hos dem som inte jobbar varje dag. Lägg därför extra fokus på extrapersonal och familj i rutinen.",
      ] },
      { id: "ansvar", heading: "Vem har ansvaret?", paras: [
        "Ansvaret för personalliggaren ligger hos den som driver verksamheten. Ett digitalt verktyg gör det enklare att ha ordning, men det ersätter inte att någon faktiskt följer upp. Bestäm därför tydligt vem som har koll på varje pass och vad som ska göras om någon har glömt att checka in.",
      ] },
      { id: "checklista", heading: "Snabb checklista", paras: [
        "Alla som arbetar checkar in innan de börjar: ägare, anställda, extrapersonal och familjemedlemmar.",
        "QR-skylten sitter där alla passerar, och datorn eller iPaden i restaurangen fungerar.",
        "Den som öppnar och den som stänger kontrollerar att liggaren stämmer.",
        "Fler än en person kan visa liggaren om Skatteverket kommer.",
      ] },
    ],
    faq: [
      { q: "Hur mycket är kontrollavgiften?", a: "Saknas en korrekt personalliggare kan pizzerian få en kontrollavgift på 12 500 kr plus 2 500 kr per person som inte är registrerad." },
      { q: "Kommer Skatteverket med förvarning?", a: "Nej, Skatteverket kan komma utan förvarning och jämföra personalliggaren med vilka som faktiskt är på plats." },
      { q: "Hur visar jag liggaren vid en kontroll?", a: "I Pizzaregistret visar du direkt vem som är incheckad och kan exportera liggaren." },
    ],
    related: ["/guider/oanmald-kontroll", "/guider/vem-ska-registreras", "/jamforelse/personalliggare-pizzeria"],
  },
  {
    path: "/guider/vem-ska-registreras",
    kind: "guide",
    title: "Vem ska registreras i personalliggaren? | Pizzeria",
    description: "Ägare, anställda, extrapersonal och familjemedlemmar – vem ska registreras i pizzerians personalliggare? En tydlig genomgång med praktiska exempel.",
    h1: "Vem ska registreras i pizzerians personalliggare?",
    intro: "En av de vanligaste frågorna från pizzeriaägare är vem som egentligen ska stå i personalliggaren. Svaret är bredare än många tror. Den här guiden går igenom grupperna en i taget och ger exempel på situationer där det ofta blir fel.",
    sections: [
      { id: "alla-som-arbetar", heading: "Grundregeln: alla som arbetar", paras: [
        "Restauranger och pizzerior omfattas av kravet på personalliggare enligt skatteförfarandelagen. Alla som arbetar i verksamheten – ägare, anställda, extrapersonal och familjemedlemmar – ska registreras när de börjar och slutar sitt arbetspass.",
        "Det avgörande är alltså att personen arbetar i verksamheten, inte vilken typ av anställning den har eller om den får lön. Den som bakar, tar beställningar, diskar eller kör ut pizzor arbetar i verksamheten. Tänk på liggaren som en bild av vilka som är i tjänst just nu.",
      ] },
      { id: "agare", heading: "Ägare", paras: [
        "Många ägare tror att de själva inte behöver registreras. Men ägaren som står vid ugnen eller i kassan arbetar i verksamheten och ska registreras som alla andra. I en mindre pizzeria är ägaren ofta den som arbetar flest timmar – och därmed den person som oftast borde synas i liggaren.",
        "Gör det till en vana att checka in själv först. Det är också det bästa sättet att visa personalen att rutinen gäller alla.",
      ] },
      { id: "anstallda", heading: "Anställda", paras: [
        "Fast anställda och visstidsanställda registreras när de börjar och slutar sitt pass. Det gäller även om personen bara jobbar ett kort pass, till exempel några timmar över lunchen. Varje pass är en egen registrering.",
        "Om någon tar en paus och lämnar lokalen är det klokt att ha en tydlig rutin för hur det hanteras, så att liggaren alltid stämmer med vilka som faktiskt är på plats.",
      ] },
      { id: "extrapersonal", heading: "Extrapersonal", paras: [
        "Extrapersonal som kallas in vid behov är en klassisk lucka. Det kan vara en kompis som hjälper till en fredag, en student som jobbar helger eller någon som hoppar in när en ordinarie är sjuk. De arbetar i verksamheten och ska registreras.",
        "Med Pizzaregistret checkar extrapersonal in med egen mobil via QR-koden. Ingen app krävs, och incheckningen finns på 22 språk. Det gör det enkelt även för den som bara jobbar ett enstaka pass. Lägg gärna upp personen innan första passet så att det går smidigt.",
      ] },
      { id: "familjemedlemmar", heading: "Familjemedlemmar", paras: [
        "I många pizzerior hjälper familjen till. En förälder viker kartonger, ett syskon tar telefonbeställningar eller en tonåring diskar under rusningen. Även familjemedlemmar som arbetar ska registreras när de börjar och slutar sitt arbetspass.",
        "Det är just här det oftast blir fel, eftersom det inte känns som ett riktigt jobb. Men vid en kontroll jämför Skatteverket liggaren med vilka som faktiskt är på plats. Saknas en korrekt personalliggare kan pizzerian få en kontrollavgift på 12 500 kr plus 2 500 kr per person som inte är registrerad.",
      ] },
      { id: "osaker", heading: "När du är osäker", paras: [
        "Det finns situationer som kan vara svåra att bedöma, till exempel personer som bara besöker lokalen i ett annat ärende. Utgå från frågan: arbetar personen i verksamheten just nu? Om svaret är ja bör personen registreras.",
        "Är du fortfarande osäker är det Skatteverket som ger besked om hur reglerna gäller i ditt fall. Pizzaregistret hjälper dig med själva registreringen, men ansvaret för att uppgifterna är kompletta ligger hos den som driver verksamheten.",
      ] },
      { id: "exempel", heading: "Exempel från vardagen i en pizzeria", paras: [
        "En lördag öppnar ägaren klockan elva och checkar in. Vid tolv kommer en anställd för lunchpasset. Vid sex hoppar en extraanställd in för kvällen, och en kusin hjälper till att vika kartonger i en timme. Alla fyra arbetar i verksamheten och ska därför registreras när de börjar och slutar.",
        "Samma dag kommer en leverantör med mjöl och en tekniker som lagar diskmaskinen. De är på plats en stund men arbetar inte i pizzerians verksamhet på samma sätt. Det är just sådana gränsfall du kan behöva bedöma – och vid osäkerhet ger Skatteverket besked.",
        "Poängen med exemplet är att liggaren ska spegla vilka som jobbar i pizzerian, inte bara vilka som står på lönelistan.",
      ] },
      { id: "rutin", heading: "Gör det enkelt för alla att registrera sig", paras: [
        "Ju enklare rutinen är, desto större chans att den följs. Placera QR-skylten där alla passerar, ha en dator eller iPad tillgänglig för den som saknar mobil och visa nya personer hur det går till innan deras första pass. Med obegränsat antal personer i Pizzaregistret kostar det inget extra att lägga till fler.",
      ] },
      { id: "sammanfattning", heading: "Sammanfattning", paras: [
        "Kom ihåg grundregeln: alla som arbetar i verksamheten ska registreras när de börjar och slutar sitt arbetspass. Det gäller ägare, anställda, extrapersonal och familjemedlemmar. Typ av anställning eller om personen får lön avgör inte. Är du osäker i ett enskilt fall ger Skatteverket besked, och med en enkel rutin för incheckning blir det lätt för alla att göra rätt varje dag.",
      ] },
    ],
    faq: [
      { q: "Måste ägaren registreras?", a: "Ja. Alla som arbetar i verksamheten – ägare, anställda, extrapersonal och familjemedlemmar – ska registreras när de börjar och slutar sitt arbetspass." },
      { q: "Gäller det familjemedlemmar som hjälper till utan lön?", a: "Ja. Familjemedlemmar som arbetar i verksamheten ska registreras, oavsett om de får lön." },
      { q: "Hur registrerar extrapersonal sig?", a: "De checkar in med egen mobil via QR-koden, eller på datorn eller iPaden i restaurangen. Ingen app krävs." },
    ],
    related: ["/guider/personalliggare-pizzeria", "/guider/kontrollavgift-personalliggare", "/guider/personalliggare-och-lon"],
  },
  {
    path: "/guider/personalliggare-utan-id06",
    kind: "guide",
    title: "Personalliggare utan ID06 för pizzeria",
    description: "Vad är ID06-brickor och varför behövs de inte med Pizzaregistret? Så checkar pizzeriapersonalen in med QR-kod, iPad eller mobil – utan extra hårdvara.",
    h1: "Personalliggare utan ID06: därför behöver pizzerian inga brickor",
    intro: "Den som letar efter en personalliggare stöter snabbt på begreppet ID06. Det kan få det att låta som att du behöver köpa brickor, läsare och terminaler. För en pizzeria är det inte så. Här förklarar vi vad ID06 är och hur Pizzaregistret fungerar i stället.",
    sections: [
      { id: "vad-ar-id06", heading: "Vad är ID06?", paras: [
        "ID06 är ett system med personliga ID-kort som är vanligt i byggbranschen. Korten används för att identifiera personer på byggarbetsplatser och läses ofta in med särskilda läsare eller appar. Det är därför ID06 dyker upp så ofta när man söker på personalliggare – många lösningar är byggda för bygg.",
        "En pizzeria är inte en byggarbetsplats. Personalen arbetar i samma lokal varje dag, och det som behövs är en enkel och pålitlig rutin för att registrera när passen börjar och slutar.",
      ] },
      { id: "qr-i-stallet", heading: "QR-incheckning i stället för brickor", paras: [
        "Med Pizzaregistret skriver du ut en QR-skylt och sätter den vid personalingången eller disken. Personalen checkar in med egen mobil genom att skanna koden, eller på datorn eller iPaden i restaurangen. Ingen app krävs – incheckningen öppnas i webbläsaren.",
        "Det betyder att inga ID06-brickor eller speciella terminaler behövs. Det räcker med personalens mobiler eller en befintlig iPad, surfplatta eller dator. Du slipper beställa kort till nyanställda, ersätta kort som tappats bort och hålla ordning på vem som har vilket kort.",
      ] },
      { id: "fordelar", heading: "Fördelar för en pizzeria", paras: [
        "Bemanningen i en pizzeria skiftar ofta. Extrapersonal hoppar in, familjen hjälper till och nyanställda börjar med kort varsel. Med brickor måste varje ny person först få ett kort. Med QR-incheckning kan personen checka in från första passet.",
        "Incheckningen finns på 22 språk, vilket gör det enklare när personalen talar olika språk. Allt sparas i molnet, så det finns inga lokala filer eller pärmar att hålla reda på.",
        "Kostnaden blir också enklare att överblicka. Pizzaregistret kostar 299 kr/mån per verksamhet exkl. moms med obegränsat antal personer. Första månaden är gratis och det finns ingen bindningstid. Ingen hårdvara behöver köpas.",
      ] },
      { id: "rutinen", heading: "Så ser rutinen ut i praktiken", paras: [
        "När passet börjar skannar den anställde QR-koden eller trycker på sitt namn på iPaden och checkar in. När passet slutar checkar personen ut på samma sätt. Ansvarig ser direkt vem som är på plats och kan exportera personalliggaren när Skatteverket kommer.",
        "Placera QR-koden där alla passerar innan de börjar arbeta och se till att internetanslutningen fungerar där. Gå igenom rutinen med personalen en gång, så att alla har provat innan det blir skarpt läge.",
      ] },
      { id: "kontroll", heading: "Fungerar det vid en kontroll?", paras: [
        "Skatteverket kan komma utan förvarning och jämföra personalliggaren med vilka som faktiskt är på plats. Det som spelar roll är att registreringarna är gjorda och att liggaren kan visas – inte vilken typ av kort personalen bär. I Pizzaregistret visar du direkt vem som är incheckad och kan exportera liggaren.",
        "Läs mer om hur du förbereder dig i guiden om oanmäld kontroll, eller se jämförelsen mellan ID06 och QR-incheckning.",
      ] },
      { id: "byte", heading: "Så byter du till QR-incheckning", paras: [
        "Om pizzerian i dag använder papper eller ett annat system är bytet enkelt. Skapa verksamheten med pizzerians namn, adress och organisationsnummer, skriv ut QR-skylten och sätt upp den. Lägg till personalen och låt alla prova att checka in och ut vid ett lugnt tillfälle.",
        "Bestäm ett startdatum och informera alla om att den nya rutinen gäller från och med då. De första dagarna är det bra att den som öppnar och stänger dubbelkollar att alla har kommit ihåg. Efter någon vecka brukar rutinen sitta.",
        "Första månaden är gratis, så du kan prova i lugn och ro. Månadspriset debiteras först efter 30 dagar och det finns ingen bindningstid.",
      ] },
      { id: "utrustning", heading: "Vilken utrustning räcker?", paras: [
        "Det räcker med personalens mobiler eller en befintlig iPad, surfplatta eller dator. Har någon i personalen ingen smartphone kan den personen checka in på den gemensamma enheten i restaurangen. Se bara till att internetanslutningen fungerar där incheckningen sker.",
        "Eftersom allt sparas i molnet förloras inga registreringar om en surfplatta går sönder. Du kan logga in från en annan enhet och se samma liggare.",
      ] },
      { id: "vanliga-fragor-id06", heading: "Vanliga funderingar inför bytet", paras: [
        "Många undrar om en QR-kod verkligen räcker. Det som spelar roll är att registreringen görs när passet börjar och slutar och att liggaren kan visas. Det gör den i Pizzaregistret, där du direkt ser vem som är incheckad och kan exportera liggaren.",
        "Andra undrar om personalen klarar det. Incheckningen öppnas i webbläsaren, kräver ingen nedladdning och finns på 22 språk. De flesta har provat en gång och kan sedan rutinen.",
        "En tredje fråga gäller kostnaden när personalgruppen växer. Priset är 299 kr/mån per verksamhet exkl. moms med obegränsat antal personer, så det blir inte dyrare när fler jobbar.",
      ] },
    ],
    faq: [
      { q: "Behöver pizzerian ID06-brickor?", a: "Nej. Med Pizzaregistret behövs inga ID06-brickor eller speciella terminaler. Det räcker med mobiler, en iPad, surfplatta eller dator." },
      { q: "Måste personalen ladda ner en app?", a: "Nej. QR-incheckningen öppnas direkt i mobilens webbläsare." },
      { q: "Vad kostar det?", a: "299 kr/mån per verksamhet exkl. moms, med obegränsat antal personer. Första månaden är gratis." },
    ],
    related: ["/jamforelse/alternativ-till-id06", "/guider/personalliggare-pizzeria", "/guider/oanmald-kontroll"],
  },
  {
    path: "/guider/personalliggare-och-lon",
    kind: "guide",
    title: "Personalliggare och lön – tidrapport för pizzeria",
    description: "Så kan pizzerians personalliggare användas som underlag för lön. In- och utcheckningar ger en tidrapport per anställd som du kan exportera.",
    h1: "Personalliggare och lön: tidrapporten som underlag",
    intro: "Personalliggaren finns för att Skatteverket ska kunna se vilka som arbetar. Men samma registreringar kan också spara tid när lönen ska räknas. Den här guiden visar hur pizzerian kan använda tidrapporten från Pizzaregistret som underlag för lön – och vad du fortfarande behöver göra själv.",
    sections: [
      { id: "samma-data", heading: "Samma registreringar, två användningsområden", paras: [
        "När personalen checkar in och ut registreras när varje pass börjar och slutar. Det är exakt den information som behövs i personalliggaren. Men det är också grunden för att räkna ut hur många timmar varje person har arbetat.",
        "I Pizzaregistret ger in- och utcheckningarna en tidrapport per anställd som du kan exportera och använda som underlag för lönen. Du slipper alltså föra en separat tidlista vid sidan av personalliggaren.",
      ] },
      { id: "fran-papper", heading: "Från lappar till exporterad tidrapport", paras: [
        "I många pizzerior samlas arbetstiderna på lappar, i en anteckningsbok eller i meddelanden mellan ägare och personal. I slutet av månaden ska allt summeras, och då är det lätt att missa ett pass eller räkna fel på en kväll som drog ut på tiden.",
        "När tiderna i stället registreras direkt vid incheckning finns de samlade på ett ställe. Du exporterar tidrapporten och har ett underlag att utgå från. Det minskar risken för diskussioner om hur många timmar någon har jobbat.",
      ] },
      { id: "granska", heading: "Granska innan lönen betalas ut", paras: [
        "En tidrapport är ett underlag, inte en färdig lönespecifikation. Gå igenom den innan lönen räknas. Har någon glömt att checka ut? Började någon tidigare än vanligt? Sådant behöver stämmas av med personalen.",
        "Ändra inte registreringar enbart för att de inte stämmer med schemat. Personalliggaren ska visa vad som faktiskt hände. Om något verkligen blev fel, rätta det på ett sätt som går att följa upp.",
        "Löneberäkning, ersättningar och tillämpning av avtal hanteras fortfarande i din ordinarie löneprocess eller av din redovisningsbyrå.",
      ] },
      { id: "rutin", heading: "En månadsrutin som fungerar", paras: [
        "Bestäm en fast dag i slutet av perioden när du exporterar tidrapporten. Gå igenom avvikelser med respektive anställd och skicka sedan underlaget vidare till den som sköter lönen. Om du gör det på samma sätt varje månad blir det snabbt en vana.",
        "Har du flera pizzerior hanteras alla från samma inloggning, och varje verksamhet har sin egen tidrapport. Det gör det enkelt att hålla isär personal och timmar mellan olika ställen.",
      ] },
      { id: "fordelar", heading: "Vad du vinner", paras: [
        "Den största vinsten är att du bara behöver göra en sak – se till att personalen checkar in och ut – för att få både en korrekt personalliggare och ett underlag för lönen. Mindre dubbelarbete betyder också färre fel.",
        "Pizzaregistret kostar 299 kr/mån per verksamhet exkl. moms med obegränsat antal personer och ingen bindningstid. Första månaden är gratis – månadspriset debiteras först efter 30 dagar.",
      ] },
      { id: "exempel", heading: "Ett exempel på en månad", paras: [
        "En pizzeria har tre fast anställda och två extraanställda som jobbar helger. Under månaden checkar alla in och ut via QR-koden eller iPaden. När månaden är slut exporterar ägaren tidrapporten och ser antalet timmar per person.",
        "Vid genomgången upptäcks att en av de extraanställda glömde att checka ut en söndag. Ägaren stämmer av med personen när passet faktiskt slutade och hanterar avvikelsen. Därefter skickas underlaget vidare till redovisningsbyrån.",
        "Tidigare tog samma arbete flera timmar med lappar och meddelanden. Nu handlar det om att granska och stämma av.",
      ] },
      { id: "tips", heading: "Tips för färre avvikelser", paras: [
        "Påminn personalen om att checka ut när passet slutar, inte när de kommer hem. Sätt gärna QR-skylten så att den syns även när man går. Den som stänger kan avsluta kvällen med att kontrollera att alla har checkat ut.",
        "Ju färre avvikelser, desto snabbare går lönegenomgången – och desto mer korrekt blir personalliggaren.",
      ] },
      { id: "flera-stallen", heading: "Personal som jobbar på flera pizzerior", paras: [
        "Har du flera pizzerior kan samma person jobba på olika ställen olika dagar. Då är det viktigt att personalen checkar in på rätt verksamhet, så att både liggaren och tidrapporten blir rätt per ställe. Använd rätt QR-skylt i varje lokal.",
        "Alla verksamheter hanteras från samma inloggning, och varje verksamhet kostar 299 kr/mån exkl. moms. När du exporterar tidrapporterna ser du timmarna per ställe, vilket gör det enklare att fördela lönekostnaden rätt.",
        "Gå igenom rutinen med de som rör sig mellan pizzeriorna, så att de vet vilken kod som gäller var.",
        "Ett tydligt underlag per verksamhet gör det också enklare för den som sköter lönen att förstå var timmarna har arbetats.",
      ] },
    ],
    faq: [
      { q: "Kan jag använda personalliggaren som underlag för lön?", a: "Ja. In- och utcheckningarna ger en tidrapport per anställd som du kan exportera och använda som underlag för lönen." },
      { q: "Räknar Pizzaregistret ut lönen?", a: "Nej. Tidrapporten är ett underlag. Löneberäkningen görs i din ordinarie löneprocess." },
      { q: "Fungerar det med flera pizzerior?", a: "Ja. Varje verksamhet har sin egen tidrapport och allt hanteras från samma inloggning." },
    ],
    related: ["/guider/vem-ska-registreras", "/guider/personalliggare-pizzeria", "/jamforelse/personalliggare-pizzeria"],
  },
  {
    path: "/guider/oanmald-kontroll",
    kind: "guide",
    title: "Oanmäld kontroll av personalliggare – pizzeria",
    description: "Så förbereder du pizzerian för ett oanmält besök från Skatteverket. Checklista för personalliggaren, ansvar per pass och vad du visar vid kontrollen.",
    h1: "Så förbereder du pizzerian för en oanmäld kontroll",
    intro: "Skatteverket kan komma utan förvarning och jämföra personalliggaren med vilka som faktiskt är på plats. Det kan kännas stressande, men med rätt rutin är ett besök inget att oroa sig för. Här är en praktisk genomgång av hur du förbereder dig.",
    sections: [
      { id: "vad-hander", heading: "Vad händer vid ett oanmält besök?", paras: [
        "Vid ett oanmält besök vill kontrollanterna se vilka som arbetar i pizzerian just nu och jämföra det med personalliggaren. Det sker ofta under öppettid. Du behöver inte stänga, men du behöver kunna visa liggaren.",
        "Saknas en korrekt personalliggare kan pizzerian få en kontrollavgift på 12 500 kr plus 2 500 kr per person som inte är registrerad. Därför är det den dagliga rutinen som avgör hur besöket går.",
      ] },
      { id: "checklista", heading: "Checklista inför ett besök", paras: [
        "Kontrollera att alla som arbetar finns med: ägare, anställda, extrapersonal och familjemedlemmar. Se till att QR-skylten sitter där alla passerar innan de börjar jobba, till exempel vid personalingången eller disken.",
        "Prova att datorn eller iPaden i restaurangen fungerar och att internetanslutningen är stabil där personalen checkar in. Gå igenom rutinen med nya medarbetare innan deras första pass. Incheckningen finns på 22 språk om någon behöver det.",
        "Bestäm vem som visar liggaren om du själv inte är på plats. Den personen ska veta hur man öppnar den och visar vem som är incheckad.",
      ] },
      { id: "ansvar-per-pass", heading: "Ansvar per pass", paras: [
        "Den enklaste rutinen är att den som öppnar har ansvar för att alla som börjar är incheckade, och att den som stänger ser till att alla har checkat ut. På så sätt finns det alltid någon som har koll, även när det är fullt i restaurangen.",
        "Under rusningstid är det lätt att en extra hand kommer in bakvägen och börjar jobba direkt. Gör det till en regel att ingen börjar innan incheckningen är gjord, oavsett hur mycket som pågår vid ugnen.",
      ] },
      { id: "under-besoket", heading: "Under besöket", paras: [
        "Var lugn och samarbeta. Öppna liggaren och visa vilka som är incheckade. I Pizzaregistret visar du direkt vem som är på plats och kan exportera liggaren om kontrollanterna vill se historik.",
        "Om något inte stämmer, till exempel att någon har glömt att checka in, är det bättre att vara öppen med det än att försöka rätta i efterhand. Ändringar i en elektronisk liggare ska kunna följas.",
      ] },
      { id: "efter-besoket", heading: "Efter besöket", paras: [
        "Gå igenom hur det gick tillsammans med personalen. Fungerade rutinen? Visste den som var ansvarig vad som skulle göras? Om något var oklart, justera rutinen direkt.",
        "Har du frågor om utfallet eller hur reglerna gäller just din pizzeria är det Skatteverket som ger besked. Läs gärna också vår guide om kontrollavgift för personalliggare.",
      ] },
      { id: "scenario", heading: "Ett tänkt besök en fredagskväll", paras: [
        "Klockan är sju en fredag och pizzerian är full. Två personer från Skatteverket kommer in och vill se personalliggaren. Ägaren är inte på plats, men den anställda i kassan vet var liggaren finns och öppnar den på iPaden.",
        "Kontrollanterna jämför vilka som är incheckade med vilka som arbetar. Alla som står vid ugnen, i kassan och vid disken finns med. Besöket tar en kort stund och verksamheten kan fortsätta som vanligt.",
        "Det som gjorde besöket enkelt var inte vad som hände den kvällen, utan rutinen som funnits på plats varje dag innan.",
      ] },
      { id: "utbilda", heading: "Utbilda personalen", paras: [
        "Alla som kan vara ensamma ansvariga under ett pass bör veta tre saker: hur man checkar in och ut, hur man visar vem som är incheckad och vem man ringer om något är oklart. Gå igenom detta med nya medarbetare innan första passet.",
        "Gör gärna en övning där någon låtsas vara kontrollant. Det tar bara några minuter och gör att personalen känner sig trygg om ett riktigt besök kommer.",
        "Incheckningen finns på 22 språk, vilket gör det lättare att förklara rutinen för alla i personalgruppen.",
      ] },
      { id: "dagliga-vanor", heading: "Dagliga vanor som gör skillnad", paras: [
        "Det viktigaste för en lyckad kontroll är vad som händer varje dag, inte den dag Skatteverket kommer. Gör incheckningen till första steget i varje pass och utcheckningen till det sista. Låt den som öppnar och den som stänger ha ansvar för att kontrollera liggaren.",
        "Se över rutinen när ni anställer någon ny eller när bemanningen förändras inför en högsäsong. Kontrollera att nya personer finns upplagda innan första passet, och påminn familjemedlemmar som hjälper till ibland om att även de ska checka in.",
        "Med en elektronisk liggare finns historiken kvar, och du kan exportera den om den behövs.",
      ] },
    ],
    faq: [
      { q: "Kommer Skatteverket med förvarning?", a: "Nej. Skatteverket kan komma utan förvarning och jämföra personalliggaren med vilka som faktiskt är på plats." },
      { q: "Vad måste jag kunna visa?", a: "Vilka som är registrerade i personalliggaren just nu. I Pizzaregistret visar du direkt vem som är incheckad och kan exportera liggaren." },
      { q: "Vad händer om någon saknas i liggaren?", a: "Saknas en korrekt personalliggare kan pizzerian få en kontrollavgift på 12 500 kr plus 2 500 kr per person som inte är registrerad." },
    ],
    related: ["/guider/kontrollavgift-personalliggare", "/guider/vem-ska-registreras", "/guider/personalliggare-utan-id06"],
  },
];

const COMPARISONS: PizzaArticle[] = [
  {
    path: "/jamforelse/personalliggare-pizzeria",
    kind: "jamforelse",
    title: "Pappersliggare eller elektronisk – pizzeria",
    description: "Pappersliggare eller elektronisk personalliggare för pizzerior? Jämförelse av tid, kontrollberedskap och kostnad – så väljer du rätt för din pizzeria.",
    h1: "Pappersliggare vs elektronisk personalliggare för pizzerior",
    intro: "Personalliggaren kan föras på papper eller elektroniskt. Båda kan fungera, men de skiljer sig mycket åt i vardagen i en pizzeria. Här jämför vi alternativen på tre punkter: tid, kontrollberedskap och kostnad.",
    sections: [
      { id: "tid", heading: "Tid", paras: [
        "En pappersliggare kräver att någon har pennan, hittar pärmen och skriver läsligt – varje gång ett pass börjar och slutar. Det tar inte lång tid per gång, men under en stressig kväll är det lätt att det skjuts upp. I slutet av månaden måste dessutom någon räkna ihop timmarna för lönen.",
        "Med en elektronisk personalliggare checkar personalen in på datorn eller iPaden i restaurangen, eller med egen mobil via QR-koden. In- och utcheckningarna ger en tidrapport per anställd som du kan exportera och använda som underlag för lönen.",
      ] },
      { id: "kontrollberedskap", heading: "Kontrollberedskap", paras: [
        "Skatteverket kan komma utan förvarning och jämföra personalliggaren med vilka som faktiskt är på plats. Med papper måste liggaren finnas på plats, vara ifylld och gå att läsa. Blad kan försvinna eller bli oläsliga.",
        "Med Pizzaregistret visar du direkt vem som är incheckad och kan exportera liggaren. Allt sparas i molnet, så historiken finns kvar även om en surfplatta går sönder.",
      ] },
      { id: "kostnad", heading: "Kostnad", paras: [
        "Papper är billigt att köpa, men kostnaden ligger i tiden och risken. Saknas en korrekt personalliggare kan pizzerian få en kontrollavgift på 12 500 kr plus 2 500 kr per person som inte är registrerad.",
        "Pizzaregistret kostar 299 kr/mån per verksamhet exkl. moms, med obegränsat antal personer och ingen bindningstid. Första månaden är gratis. Ingen hårdvara behöver köpas – det räcker med mobiler, en iPad eller en dator ni redan har.",
      ] },
    ],
    table: {
      caption: "Pappersliggare jämfört med Pizzaregistret",
      head: ["", "Pappersliggare", "Pizzaregistret"],
      rows: [
        ["Registrering", "För hand i pärm", "QR-kod, iPad, dator eller mobil"],
        ["Underlag för lön", "Räknas ihop manuellt", "Tidrapport per anställd att exportera"],
        ["Vid kontroll", "Pärmen måste finnas och vara läslig", "Visa direkt vem som är incheckad"],
        ["Språk", "Det språk som står på blanketten", "22 språk"],
        ["Kostnad", "Papper och egen tid", "299 kr/mån exkl. moms, första månaden gratis"],
      ],
    },
    faq: [
      { q: "Får man ha personalliggare på papper?", a: "Ja, personalliggaren kan föras på papper eller elektroniskt. Det viktiga är att den är korrekt och förs i direkt anslutning till arbetet." },
      { q: "Behövs ny hårdvara för en elektronisk liggare?", a: "Nej. Det räcker med personalens mobiler eller en befintlig iPad, surfplatta eller dator." },
    ],
    related: ["/guider/personalliggare-pizzeria", "/guider/kontrollavgift-personalliggare", "/guider/personalliggare-och-lon"],
  },
  {
    path: "/jamforelse/alternativ-till-id06",
    kind: "jamforelse",
    title: "Alternativ till ID06 – QR-incheckning för pizzeria",
    description: "ID06 eller QR-incheckning för pizzerians personalliggare? Jämförelse av hårdvara, kostnad och rutin. Med Pizzaregistret krävs ingen hårdvara.",
    h1: "Alternativ till ID06: QR-incheckning för pizzerior",
    intro: "ID06 är ett ID-kortsystem som är vanligt i byggbranschen. För en pizzeria är det oftast onödigt krångligt. Här jämför vi ID06-baserad registrering med QR-incheckning i Pizzaregistret.",
    sections: [
      { id: "hardvara", heading: "Hårdvara", paras: [
        "Med ID06 behöver varje person ett kort, och korten läses ofta in med särskilda läsare eller appar. Nya medarbetare måste få ett kort innan de kan registreras.",
        "Med Pizzaregistret behövs ingen hårdvara. Du skriver ut en QR-skylt, och personalen checkar in med egen mobil eller på datorn eller iPaden i restaurangen. Inga ID06-brickor eller speciella terminaler behövs.",
      ] },
      { id: "rutin", heading: "Rutin i vardagen", paras: [
        "I en pizzeria skiftar bemanningen ofta. Extrapersonal hoppar in och familjen hjälper till. Med QR-incheckning kan en ny person checka in från första passet utan att vänta på ett kort. Ingen app krävs och incheckningen finns på 22 språk.",
      ] },
      { id: "kostnad", heading: "Kostnad", paras: [
        "Pizzaregistret kostar 299 kr/mån per verksamhet exkl. moms, med obegränsat antal personer och ingen bindningstid. Första månaden är gratis. Det finns inga kort eller terminaler att köpa eller ersätta.",
      ] },
      { id: "nar-id06", heading: "När är ID06 relevant?", paras: [
        "ID06 är vanligt i byggbranschen, där personer rör sig mellan olika arbetsplatser och arbetar för olika företag. Där fyller korten en funktion. En pizzeria har en fast lokal och en personalgrupp som arbetar på samma ställe, och då behövs inte samma typ av identifiering för att föra personalliggare.",
        "Det som avgör om liggaren fungerar är att alla som arbetar registreras när de börjar och slutar sitt pass, och att liggaren kan visas vid en kontroll. Skatteverket kan komma utan förvarning och jämföra personalliggaren med vilka som faktiskt är på plats.",
      ] },
      { id: "kom-igang", heading: "Kom igång utan hårdvara", paras: [
        "Skapa verksamheten, skriv ut QR-skylten och sätt den vid personalingången eller disken. Personalen kan börja checka in samma dag. Första månaden är gratis, så du kan prova rutinen innan månadspriset debiteras.",
      ] },
      { id: "sammanfattning", heading: "Sammanfattning", paras: [
        "För en pizzeria är QR-incheckning ett enklare alternativ än ID06. Du slipper kort och terminaler, nya medarbetare kan registreras direkt och kostnaden är fast per verksamhet. Läs mer i guiden om personalliggare utan ID06.",
      ] },
    ],
    table: {
      caption: "ID06 jämfört med QR-incheckning i Pizzaregistret",
      head: ["", "ID06-baserad registrering", "QR-incheckning (Pizzaregistret)"],
      rows: [
        ["Kräver kort", "Ja, ett per person", "Nej"],
        ["Kräver läsare/terminal", "Ofta", "Nej – mobil, iPad eller dator räcker"],
        ["Ny medarbetare", "Måste först få ett kort", "Kan checka in från första passet"],
        ["Byggt för", "Byggarbetsplatser", "Pizzerior"],
      ],
    },
    faq: [
      { q: "Behöver pizzerian ID06?", a: "Nej. Med Pizzaregistret behövs inga ID06-brickor eller speciella terminaler." },
      { q: "Hur checkar personalen in utan kort?", a: "De skannar QR-koden med egen mobil eller checkar in på datorn eller iPaden i restaurangen. Ingen app krävs." },
    ],
    related: ["/guider/personalliggare-utan-id06", "/guider/personalliggare-pizzeria", "/guider/oanmald-kontroll"],
  },
];

export const PIZZA_ARTICLES: PizzaArticle[] = [TOPIC, ...GUIDES, ...COMPARISONS];
export const PIZZA_GUIDES = GUIDES;
export const PIZZA_COMPARISONS = COMPARISONS;
export const pizzaArticle = (path: string) => PIZZA_ARTICLES.find((a) => a.path === path);

export function pizzaPathAvailable(brand: string, host: string): boolean {
  return brand === "pizza" || host === "localhost" || /^id-preview--[\w-]+\.lovable\.app$/.test(host);
}
