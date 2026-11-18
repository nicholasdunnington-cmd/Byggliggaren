import { createFileRoute } from "@tanstack/react-router";
import { TradePage, tradeHead, type TradePageData } from "@/components/TradePage";

const D: TradePageData = {
  slug: "personalliggare-fasad",
  crumb: "Fasad",
  badge: "För fasad-, puts- och ställningsföretag",
  h1: "Personalliggare för fasadarbeten",
  title: "Personalliggare fasad – QR-kod på ställningen | Byggliggaren",
  description:
    "Elektronisk personalliggare för fasad, puts, mur och ställning. Underentreprenörer checkar in med mobilen. 299 kr/mån per projekt exkl. moms.",
  ogTitle: "Personalliggare för fasad- och ställningsföretag",
  lead:
    "En fasadrenovering samlar ofta flera företag på samma ställning: ställningsbyggare, murare, putsare, plåtslagare och målare. Med Byggliggaren sätter du upp en QR-kod vid ställningen eller byggstängslet, och alla checkar in med sin egen mobil – utan kortläsare, utan bod med el.",
  sections: [
    {
      heading: "När omfattas fasadarbeten?",
      paragraphs: [
        "Fasadrenovering, omputsning, tilläggsisolering, fönsterbyten och balkongrenoveringar är byggverksamhet. Kravet på elektronisk personalliggare gäller när den totala byggkostnaden överstiger fyra prisbasbelopp – 236 800 kr exklusive moms år 2026. En fasad på ett flerbostadshus eller en kommersiell fastighet passerar nästan alltid gränsen.",
        "Byggherren – ofta en bostadsrättsförening eller ett fastighetsbolag – ansvarar för att det finns en liggare, men kan skriftligen överlåta ansvaret till fasadentreprenören. Då är det du som ser till att alla på ställningen registreras, även underentreprenörerna.",
      ],
      bullets: [
        "Fasadrenovering och omputsning åt bostadsrättsföreningar",
        "Tilläggsisolering och ny fasadbeklädnad",
        "Fönster- och balkongbyten på flerbostadshus",
        "Ställningsbyggnad som del av ett större projekt",
      ],
    },
    {
      heading: "Flera underentreprenörer – en QR-kod",
      paragraphs: [
        "På ett typiskt fasadjobb arbetar två till fem företag parallellt eller i etapper. Varje person checkar in och ut med mobilen, och du ser i realtid vilka som är på plats och för vilket företag. Nya personer fyller i sina uppgifter själva genom att hålla ID-kort eller pass framför kameran – du behöver inte samla in listor i förväg.",
        "Priset är 299 kr per månad och aktivt projekt exklusive moms, med obegränsat antal personer och företag. Ingen bindningstid och ingen hårdvara att hyra eller skicka tillbaka när ställningen monteras ned.",
      ],
    },
    {
      heading: "Utomhus, i väder och vind",
      paragraphs: [
        "QR-koden kan sitta laminerad på ställningen, en grind eller byggstängslet. Är täckningen dålig sparas incheckningen i telefonen och skickas med rätt tid när kontakten kommer tillbaka. Du kan även ställa in automatisk utcheckning i slutet av dagen om någon glömmer.",
      ],
    },
    {
      heading: "Vid kontroll från Skatteverket",
      paragraphs: [
        "Vid ett oanmält kontrollbesök visar du kontrolläget i mobilen med alla som är incheckade just nu. Liggaren kan exporteras i Skatteverkets XML-format, CSV eller PDF, och sparas i två år. Byggliggaren hjälper dig att möta Skatteverkets krav.",
      ],
    },
  ],
  faqHeading: "Vanliga frågor om fasadarbeten",
  faq: [
    { q: "Vem ansvarar för liggaren vid en BRF-fasad?", a: "Föreningen är byggherre och ansvarar från början, men kan skriftligen överlåta ansvaret till den entreprenör som utför arbetet. Då ska entreprenören tillhandahålla liggaren och se till att alla registreras." },
    { q: "Ska ställningsbyggarna checka in?", a: "Ja. Den som monterar ställning på byggarbetsplatsen utför arbete där och ska registreras i liggaren under de dagar de är på plats." },
    { q: "Vi har flera fasader igång samtidigt – hur fungerar det?", a: "Varje adress blir ett eget projekt med egen QR-kod. Du betalar bara för de projekt som är aktiva och kan avsluta projektet när ställningen tas ned." },
    { q: "Behöver underentreprenörerna ett eget konto?", a: "Nej. De skannar QR-koden och checkar in med mobilen. Du lägger till deras företag i projektet, eller låter dem fylla i uppgifterna själva vid första incheckningen." },
    { q: "Vad gäller vid mindre jobb, som en enskild balkong?", a: "Kravet gäller när den totala byggkostnaden för arbetsplatsen överstiger fyra prisbasbelopp. Mindre jobb under gränsen kräver normalt ingen personalliggare. Är du osäker, gör vårt test." },
  ],
  closingHeading: "Kom igång med fasadprojektet",
  closingText: "Skapa projektet, skriv ut QR-koden och sätt upp den på ställningen. Klart på några minuter, utan bindningstid.",
};

export const Route = createFileRoute("/personalliggare-fasad")({
  head: () => tradeHead(D),
  component: () => <TradePage d={D} />,
});
