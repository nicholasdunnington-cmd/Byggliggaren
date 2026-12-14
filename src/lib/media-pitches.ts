import { outreachMediaLines } from "./outreach-media";
/**
 * Färdiga mejl till branschmedia (länk- och PR-arbete), öppnas i adminens egen e-postapp.
 * Sakliga uppgifter enbart: beloppsgränsen och byggherrens skyldigheter enligt Skatteverket.
 * Inga påståenden om nya regler, inga andra aktörer och inga erbjudanden.
 */
export type MediaPitch = {
  id: string;
  outlet: string;
  angle: string;
  /** Redaktionsadress enligt tidningens egen kontaktsida; går att ändra före utskick. */
  to: string;
  /** Sidan där adressen står, så den kan kontrolleras före utskick. */
  contactPage: string;
  link: string;
  subject: string;
  body: string;
};

const SIGNATURE = `${outreachMediaLines("byggliggaren").join("\n")}
Vänliga hälsningar
Nicholas
Byggliggaren – byggliggaren.com`;

const BUILD_PAGE = "https://byggliggaren.com/personalliggare-bygg";
const PROPERTY_PAGE = "https://byggliggaren.com/fastighetsbolag";

export const MEDIA_PITCHES: MediaPitch[] = [
  {
    id: "husbyggaren",
    outlet: "Husbyggaren",
    angle: "Uppdaterad text till deras artikel från 2017",
    to: "redaktionen@husbyggaren.se",
    contactPage: "https://www.husbyggaren.se/kontakta-oss/",
    link: BUILD_PAGE,
    subject: "Uppdatering av er artikel om elektroniska personalliggare?",
    body: `Hej,

Er artikel ”Elektroniska personalliggare” från februari 2017 ligger fortfarande på Googles första sida när man söker på personalliggare i byggbranschen. Den läses alltså än i dag, men en del uppgifter har hunnit bli gamla.

Jag heter Nicholas och driver Byggliggaren, en elektronisk personalliggare för byggarbetsplatser. Jag skriver gärna en uppdaterad genomgång åt er, utan kostnad. Den kan till exempel ta upp:

- Beloppsgränsen: fyra prisbasbelopp är 236 800 kr år 2026, mot 177 200 kr i artikeln.
- Vad byggherren själv ska göra och vad som kan överlåtas genom avtal.
- Hur liggaren förs i praktiken i dag, med mobil och QR-kod på arbetsplatsen.
- De frågor som oftast kommer upp inför en byggstart.

Texten blir saklig, med hänvisning till Skatteverket och utan reklam. Det enda jag önskar är en källhänvisning med länk till vår genomgång:
${BUILD_PAGE}

Vill ni hellre bara uppdatera den befintliga artikeln skickar jag de aktuella uppgifterna i ett kort mejl.

${SIGNATURE}`,
  },
  {
    id: "byggvarlden",
    outlet: "Byggvärlden",
    angle: "Debattartikel: tio år med personalliggare",
    to: "henrik.ekberg@byggvarlden.se",
    contactPage: "https://www.byggvarlden.se/kontakt/",
    link: BUILD_PAGE,
    subject: "Debattförslag: Tio år med personalliggare – de små byggena har inte hängt med",
    body: `Hej Henrik,

Den 1 januari 2026 var det tio år sedan elektronisk personalliggare blev krav på byggarbetsplatser. Jag vill föreslå en debattartikel till Byggvärlden med anledning av det.

Jag heter Nicholas och driver Byggliggaren, en elektronisk personalliggare för byggarbetsplatser. Min tes är att reglerna har satt sig på de stora byggena, men att mindre byggherrar och hantverkare fortfarande är osäkra på när kravet gäller och vem som ansvarar:

- Gränsen på fyra prisbasbelopp (236 800 kr år 2026) nås redan vid ett stambyte eller en större renovering.
- Många som beställer arbetet vet inte att de räknas som byggherre.
- Tydligare information till de små aktörerna gör mer för sund konkurrens än fler kontroller.

Jag kan skicka en färdig text på cirka 4 000 tecken inom en vecka. Passar ämnet bättre som nyhet ställer jag gärna upp som källa.

Bakgrund om reglerna finns här:
${BUILD_PAGE}

${SIGNATURE}`,
  },
  {
    id: "byggindustrin",
    outlet: "Byggindustrin",
    angle: "Debatt eller nyhet: vem ansvarar på de mindre byggena",
    to: "red@byggindustrin.se",
    contactPage: "https://www.byggindustrin.se/kontakt/",
    link: BUILD_PAGE,
    subject: "Debattförslag: Personalliggaren fyller tio år – ansvaret är fortfarande otydligt på små byggen",
    body: `Hej,

I år är det tio år sedan elektronisk personalliggare infördes i byggbranschen. Jag vill föreslå en debattartikel, eller ett nyhetsuppslag, om hur kravet fungerar på de mindre byggena.

Jag heter Nicholas och driver Byggliggaren, en elektronisk personalliggare för byggarbetsplatser. I de mindre projekten ser vi att samma frågor återkommer:

- Vem är byggherre, och vad måste byggherren göra själv?
- Vad händer med ansvaret när flera underentreprenörer arbetar på samma plats?
- När passeras gränsen på fyra prisbasbelopp (236 800 kr år 2026)?

Min poäng är att syftet, sund konkurrens, bara nås om även små aktörer förstår och klarar reglerna.

Jag kan leverera en färdig debattext på den längd ni önskar, eller ställa upp som källa om ni hellre gör en egen artikel.

Bakgrund om reglerna finns här:
${BUILD_PAGE}

${SIGNATURE}`,
  },
  {
    id: "fastighetstidningen",
    outlet: "Fastighetstidningen",
    angle: "Byggherrens ansvar hos fastighetsägare och bostadsrättsföreningar",
    to: "redaktionen@fastighetstidningen.se",
    contactPage: "https://fastighetstidningen.se/om-oss/",
    link: PROPERTY_PAGE,
    subject: "Artikelförslag: Fastighetsägaren är byggherre – det här gäller för personalliggaren",
    body: `Hej,

När en fastighetsägare eller bostadsrättsförening beställer ett stambyte, en fasadrenovering eller en lokalanpassning är det beställaren som är byggherre. Med det följer ett eget ansvar för personalliggaren som många inte känner till. Jag vill föreslå en artikel om det till Fastighetstidningen.

Jag heter Nicholas och driver Byggliggaren, en elektronisk personalliggare för byggarbetsplatser. En genomgång för era läsare kan ta upp:

- När kravet gäller: byggkostnaden överstiger fyra prisbasbelopp, 236 800 kr år 2026, arbete och material exklusive moms.
- Vad byggherren ska göra: anmäla byggarbetsplatsen till Skatteverket innan arbetet startar och se till att det finns utrustning för en elektronisk personalliggare.
- Hur ansvaret kan överlåtas genom avtal till en entreprenör, och vad som då bör stå i avtalet.

Jag skriver gärna texten, sakligt och med hänvisning till Skatteverket, eller svarar på frågor om ni hellre gör en egen artikel.

Mer om hur fastighetsägare arbetar med detta finns här:
${PROPERTY_PAGE}

${SIGNATURE}`,
  },
  {
    id: "forvaltarforum",
    outlet: "Förvaltarforum",
    angle: "Expertartikel: byggherreansvar vid renovering och lokalanpassning",
    to: "redaktionen@forvaltarforum.se",
    contactPage: "https://forvaltarforum.se/kontakt/",
    link: PROPERTY_PAGE,
    subject: "Artikelförslag: Personalliggaren vid renovering – fastighetsägarens ansvar",
    body: `Hej,

Jag vill föreslå en praktisk artikel för era läsare om personalliggare vid stambyten, lokalanpassningar och större renoveringar. Vinkeln är vad fastighetsägaren som byggherre behöver reda ut före byggstart och hur förvaltaren kan hjälpa till med förberedelserna.

Jag heter Nicholas och driver Byggliggaren, en elektronisk personalliggare för byggarbetsplatser. Jag erbjuder gärna en saklig genomgång med hänvisningar till Skatteverket:

- När ett arbete omfattas av kravet på personalliggare och vilka undantag som finns.
- Byggherrens ansvar för anmälan av byggarbetsplatsen och utrustning för att föra liggaren.
- Vad som krävs för att överlåta byggherrens skyldigheter genom skriftligt avtal.
- En kort checklista inför start när flera entreprenörer ska arbeta på samma plats.

Jag skriver gärna ett textförslag, eller svarar på frågor om ni hellre gör en egen artikel. Texten blir informativ, inte en produktannons. Om vår genomgång används som underlag får ni gärna länka till den som bakgrund:
${PROPERTY_PAGE}

Är detta ett ämne som passar Förvaltarforum?

${SIGNATURE}`,
  },
  {
    id: "vvsforum",
    outlet: "VVS-Forum",
    angle: "Praktisk guide: montörer på flera byggarbetsplatser",
    to: "redaktion@vvsforum.se",
    contactPage: "https://www.vvsforum.se/kontakt/",
    link: "https://byggliggaren.com/personalliggare-vvs",
    subject: "Artikelförslag: Personalliggare för VVS-montörer på flera byggen",
    body: `Hej,

En VVS-montör kan arbeta på flera byggarbetsplatser under samma vecka. Jag vill föreslå en praktisk guide om hur personalliggaren hanteras när montörer växlar mellan stambyten, installationer och andra byggprojekt som omfattas av kravet.

Jag heter Nicholas och driver Byggliggaren, en elektronisk personalliggare för byggarbetsplatser. En artikel för era läsare kan ta upp:

- Hur VVS-företaget tar reda på vilken personalliggare som används på varje arbetsplats.
- Skillnaden mellan byggherrens skyldigheter och företagets ansvar att dokumentera de verksamma.
- Rutiner för att registrera när arbetet börjar och slutar, även vid korta besök.
- Hur registrering med mobil och QR-kod fungerar i praktiken.

Jag bidrar gärna med ett sakligt textförslag med hänvisningar till Skatteverket, eller svarar på frågor om ni hellre skriver själva. Syftet är en användbar guide, inte en produktannons. Om ni använder vår genomgång som underlag får ni gärna länka till den:
https://byggliggaren.com/personalliggare-vvs

Skulle detta passa som en guide eller ett nyhetsuppslag hos er?

${SIGNATURE}`,
  },
  {
    id: "elinstallatoren",
    outlet: "Elinstallatören",
    angle: "Praktisk guide: personalliggare för elektriker som växlar projekt",
    to: "redaktionen@elinstallatoren.se",
    contactPage: "https://www.elinstallatoren.se/kontakt/",
    link: "https://byggliggaren.com/personalliggare-elektriker",
    subject: "Artikelförslag: Elektriker på flera projekt – rutiner för personalliggaren",
    body: `Hej,

Jag vill föreslå en praktisk artikel om personalliggare för elektriker som växlar mellan flera byggarbetsplatser. Vinkeln är hur elinstallationsföretaget skapar tydliga rutiner för närvaroregistrering i projekt som omfattas av kravet, från första installation till återbesök.

Jag heter Nicholas och driver Byggliggaren, en elektronisk personalliggare för byggarbetsplatser. En genomgång för era läsare kan besvara:

- Vad elinstallationsföretaget behöver kontrollera med byggherren innan arbetet börjar.
- Vem som ansvarar för att de verksamma registreras på arbetsplatsen.
- Hur start och slut dokumenteras när montörer arbetar på flera projekt under dagen.
- Hur en mobil och arbetsplatsens QR-kod kan användas för registreringen.

Jag skriver gärna ett sakligt textförslag med hänvisningar till Skatteverket eller medverkar som källa i en artikel ni gör själva. Det blir en praktisk genomgång, inte en produktannons. Om vår guide används som underlag får ni gärna länka till den som bakgrund:
https://byggliggaren.com/personalliggare-elektriker

Är detta intressant för Elinstallatörens läsare?

${SIGNATURE}`,
  },
];
