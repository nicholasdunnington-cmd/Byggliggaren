import { createFileRoute } from "@tanstack/react-router";
import { TradePage, tradeHead, type TradePageData } from "@/components/TradePage";

const D: TradePageData = {
  slug: "personalliggare-taklaggare",
  crumb: "Takläggare",
  badge: "För takläggare och plåtslagare",
  h1: "Personalliggare för takläggare",
  title: "Personalliggare för takläggare – QR i mobilen | Byggliggaren",
  description:
    "Elektronisk personalliggare för takläggare och takfirmor. Checka in med QR-kod i mobilen, även utan bod. 299 kr/mån per projekt exkl. moms.",
  ogTitle: "Personalliggare för takläggare och takfirmor",
  lead:
    "Ett takbyte på ett flerbostadshus går fort, och laget flyttar ofta vidare till nästa tak efter några veckor. Med Byggliggaren behövs ingen kortläsare i en bod: sätt upp QR-koden vid ställningen och låt takläggarna checka in med mobilen på några sekunder.",
  sections: [
    {
      heading: "När omfattas takarbeten?",
      paragraphs: [
        "Takläggning, takomläggning och plåtarbeten är byggverksamhet. Kravet på elektronisk personalliggare gäller när den totala byggkostnaden överstiger fyra prisbasbelopp – 236 800 kr exklusive moms år 2026. Ett takbyte på en bostadsrättsförening eller ett industritak passerar nästan alltid gränsen, och då ska alla som arbetar på taket och ställningen registreras.",
        "Byggherren ansvarar för att det finns en liggare och kan överlåta ansvaret skriftligt till takentreprenören. En saknad liggare kan ge kontrollavgift på 12 500 kr, plus 2 500 kr för varje person som inte är registrerad.",
      ],
      bullets: [
        "Takomläggning åt bostadsrättsföreningar och fastighetsägare",
        "Nya tak i nyproduktion och vid tillbyggnader",
        "Plåt- och tätskiktsarbeten på industri- och lagerbyggnader",
        "Solcellsmontage som del av ett större takprojekt",
      ],
    },
    {
      heading: "Fungerar där det inte finns någon bod",
      paragraphs: [
        "Takarbeten har sällan en bod med el och kortläsare. QR-koden kan sitta laminerad på ställningen eller byggstängslet, och varje takläggare checkar in med sin egen mobil. Är mobiltäckningen dålig sparas incheckningen och skickas så fort telefonen får kontakt igen. Du ser i realtid vilka som är på plats och kan ställa in automatisk utcheckning i slutet av dagen.",
        "Priset är 299 kr per månad och aktivt projekt exklusive moms, med obegränsat antal personer. Ingen bindningstid och ingen hårdvara – perfekt för korta projekt där laget byter adress ofta.",
      ],
    },
    {
      heading: "Vid kontroll från Skatteverket",
      paragraphs: [
        "Vid ett oanmält kontrollbesök visar du kontrolläget i mobilen med alla som är incheckade just nu. Liggaren kan exporteras i Skatteverkets XML-format, CSV eller PDF, och sparas i två år. Byggliggaren hjälper dig att möta Skatteverkets krav.",
      ],
    },
  ],
  faqHeading: "Vanliga frågor från takläggare",
  faq: [
    { q: "Behövs personalliggare vid takbyte på en villa?", a: "Om en privatperson byter tak på sin egen villa krävs normalt ingen personalliggare. Är beställaren ett företag eller en förening och byggkostnaden överstiger fyra prisbasbelopp gäller kravet." },
    { q: "Hur fungerar incheckning på taket utan täckning?", a: "Incheckningen sparas i telefonen och skickas automatiskt när täckningen är tillbaka, med den faktiska tiden för incheckningen." },
    { q: "Måste vi ha ID06-kort?", a: "Nej. Lagen kräver en elektronisk personalliggare, inte ID06. Byggliggaren använder QR-kod i mobilen." },
    { q: "Kan underentreprenörer som plåtslagare checka in i samma liggare?", a: "Ja. Alla företag på arbetsplatsen checkar in i samma projekt och registreras med sin egen arbetsgivare." },
  ],
  closingHeading: "Kom igång som takfirma",
  closingText: "Skapa projektet, sätt upp QR-koden vid ställningen och låt laget checka in. Klart på några minuter, utan bindningstid.",
};

export const Route = createFileRoute("/personalliggare-taklaggare")({
  head: () => tradeHead(D),
  component: () => <TradePage d={D} />,
});
