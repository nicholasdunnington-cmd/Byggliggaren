import { createFileRoute } from "@tanstack/react-router";
import { TradePage, tradeHead, type TradePageData } from "@/components/TradePage";

const D: TradePageData = {
  slug: "personalliggare-plattsattare",
  crumb: "Plattsättare",
  badge: "För plattsättare och våtrumsfirmor",
  h1: "Personalliggare för plattsättare",
  title: "Personalliggare plattsättare – utan kortläsare | Byggliggaren",
  description:
    "Elektronisk personalliggare för plattsättare och våtrumsföretag. QR-incheckning i mobilen, inget ID06-kort. 299 kr/mån per projekt exkl. moms.",
  ogTitle: "Personalliggare för plattsättare och våtrumsfirmor",
  lead:
    "Plattsättare jobbar ofta som underentreprenör i badrum efter badrum – vid stambyten, i nyproduktion och vid lägenhetsrenoveringar. Byggliggaren gör personalliggaren smidig: skanna QR-koden, checka in och fortsätt jobba. Inga kort, ingen kortläsare och ingen app att ladda ner.",
  sections: [
    {
      heading: "När krävs personalliggare för plattsättning?",
      paragraphs: [
        "Plattsättning är byggverksamhet och omfattas när byggkostnaden för hela projektet överstiger fyra prisbasbelopp – 236 800 kr exklusive moms år 2026. Vid ett stambyte i en bostadsrättsförening passeras gränsen nästan alltid, och då ska varje plattsättare, lärling och inhyrd person checka in varje dag de är på plats.",
        "Byggherren ansvarar för att liggaren finns, men varje arbetsgivare ansvarar för att de egna anställda registreras. En saknad eller bristfällig liggare kan ge kontrollavgift på 12 500 kr plus 2 500 kr per person som inte är registrerad.",
      ],
      bullets: [
        "Badrumsrenoveringar vid stambyten i flerbostadshus",
        "Plattsättning i nyproduktion av bostäder och lokaler",
        "Våtrumsarbeten i storköks- och restaurangombyggnader",
        "Uppdrag som underentreprenör åt VVS- eller byggfirma",
      ],
    },
    {
      heading: "Ett projekt per trapphus eller adress",
      paragraphs: [
        "Varje arbetsplats får sin egen QR-kod och liggare. Vid stambyten med flera etapper kan du skapa ett projekt per adress och ha full koll på vilka som är inne var. Första incheckningen tar under en minut – namn, personnummer och arbetsgivare – och därefter räcker en skanning. Incheckningen finns på över 25 språk.",
        "Du betalar 299 kr per månad och aktivt projekt exklusive moms, med obegränsat antal personer och företag. Ingen bindningstid, ingen startavgift och ingen hårdvara. Timmar per person kan exporteras till lön och fakturering, och det finns integrationer mot Fortnox och Bokio.",
      ],
    },
    {
      heading: "Redo för Skatteverkets kontroll",
      paragraphs: [
        "Vid ett oanmält kontrollbesök öppnar du kontrolläget och visar vilka som är incheckade just nu. Liggaren kan exporteras i Skatteverkets XML-format, som CSV eller PDF. Byggliggaren hjälper dig att möta Skatteverkets krav på elektronisk personalliggare.",
      ],
    },
  ],
  faqHeading: "Vanliga frågor från plattsättare",
  faq: [
    { q: "Ska jag checka in om jag bara är på plats några timmar?", a: "Ja. Alla som är verksamma på en byggarbetsplats med personalliggare ska registreras, oavsett hur kort tid de är där." },
    { q: "Vem ansvarar för liggaren vid ett stambyte?", a: "Byggherren – ofta bostadsrättsföreningen – ansvarar för att det finns en personalliggare, men kan skriftligt överlåta ansvaret till huvudentreprenören. Du som plattsättare ansvarar för att du och dina anställda checkar in." },
    { q: "Behöver vi ID06-kort?", a: "Nej, lagen kräver inte ID06. Byggliggaren använder QR-kod i mobilen." },
    { q: "Kan lärlingar och inhyrd personal checka in?", a: "Ja. Alla registrerar sig med namn, personnummer och arbetsgivare, även inhyrda och lärlingar." },
  ],
  closingHeading: "Kom igång som plattsättare",
  closingText: "Skapa projektet, sätt upp QR-koden och låt alla checka in. Klart på några minuter och utan bindningstid.",
};

export const Route = createFileRoute("/personalliggare-plattsattare")({
  head: () => tradeHead(D),
  component: () => <TradePage d={D} />,
});
