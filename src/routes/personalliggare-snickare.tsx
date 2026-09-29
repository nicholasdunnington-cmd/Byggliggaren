import { createFileRoute } from "@tanstack/react-router";
import { TradePage, tradeHead, type TradePageData } from "@/components/TradePage";

const D: TradePageData = {
  slug: "personalliggare-snickare",
  crumb: "Snickare",
  badge: "För snickerier och byggfirmor",
  h1: "Personalliggare för snickare",
  title: "Personalliggare för snickare – QR utan ID06 | Byggliggaren",
  description:
    "Elektronisk personalliggare för snickare och snickerifirmor. Checka in med QR-kod i mobilen, inget ID06-kort. 299 kr/mån per projekt exkl. moms.",
  ogTitle: "Personalliggare för snickare – incheckning med QR-kod",
  lead:
    "Som snickare är du ofta först på plats och sist att lämna bygget – ibland som huvudentreprenör, ibland som underentreprenör åt en större byggfirma. Byggliggaren gör personalliggaren enkel: skanna projektets QR-kod med mobilen och du är incheckad. Inga kort, ingen kortläsare och ingen app att installera.",
  sections: [
    {
      heading: "När behöver en snickare personalliggare?",
      paragraphs: [
        "Kravet på elektronisk personalliggare styrs av byggprojektet som helhet, inte av hur stor din egen del är. När den totala byggkostnaden på arbetsplatsen överstiger fyra prisbasbelopp – 236 800 kr exklusive moms år 2026 – ska byggherren se till att det finns en personalliggare, och alla som är verksamma på platsen ska registreras. Det gäller även snickare som bara är inne några dagar för att sätta innerväggar, lägga golv eller montera kök.",
        "Är du själv huvudentreprenör och byggherren har överlåtit ansvaret, eller bygger du i egen regi, är det du som ska tillhandahålla liggaren. Skatteverket kan göra oanmälda kontrollbesök och en saknad liggare ger kontrollavgift på 12 500 kr, plus 2 500 kr för varje person som inte är registrerad.",
      ],
      bullets: [
        "Tillbyggnader, nybyggnation och större renoveringar över beloppsgränsen",
        "Köks- och badrumsrenoveringar som ingår i ett större projekt",
        "Snickeriarbeten vid stambyten och lokalanpassningar",
        "Uppdrag där du anlitar egna underentreprenörer",
      ],
    },
    {
      heading: "Byggt för snickerifirmans vardag",
      paragraphs: [
        "En snickerifirma har ofta folk på flera adresser samtidigt. I Byggliggaren är varje arbetsplats ett eget projekt med egen QR-kod och egen liggare. Hantverkaren skannar koden när hen kommer och går – namn, personnummer och arbetsgivare fylls i första gången, sedan räcker en skanning. Du som ansvarig ser i realtid vilka som är på plats och kan ställa in automatisk utcheckning om någon glömmer.",
        "Du betalar 299 kr per månad och aktivt projekt exklusive moms, med obegränsat antal personer och företag. Ingen bindningstid, ingen startavgift och ingen hårdvara. När projektet är klart pausar du det – historiken sparas i två år så som lagen kräver.",
      ],
    },
    {
      heading: "Vid Skatteverkets kontroll",
      paragraphs: [
        "När Skatteverket kommer på oanmält besök öppnar du kontrolläget och visar vilka som är incheckade just nu. Liggaren kan även exporteras i Skatteverkets XML-format, som Excel/CSV eller PDF. Byggliggaren hjälper dig att möta Skatteverkets krav – men kom ihåg att ansvaret för att alla registreras ligger kvar hos byggherren och varje arbetsgivare.",
      ],
    },
  ],
  faqHeading: "Vanliga frågor från snickare",
  faq: [
    { q: "Behöver jag personalliggare när jag renoverar åt en privatperson?", a: "Om en privatperson renoverar sin egen bostad krävs normalt ingen personalliggare, eftersom privatpersoner inte omfattas av kravet som byggherre. Är beställaren ett företag eller en bostadsrättsförening och byggkostnaden överstiger fyra prisbasbelopp gäller kravet." },
    { q: "Måste jag ha ID06-kort?", a: "Nej. Lagen kräver en elektronisk personalliggare med namn, personnummer och arbetsgivare – inte ID06. I Byggliggaren checkar du in med QR-kod i mobilen." },
    { q: "Jag är enmansföretagare – ska jag också checka in?", a: "Ja. Alla som är verksamma på byggarbetsplatsen ska registreras, även ägare och enskilda näringsidkare som arbetar på plats." },
    { q: "Kan vi ha liggaren på en gemensam surfplatta i bodan?", a: "Ja. Incheckningssidan kan vara öppen på en surfplatta eller dator på plats, så den som saknar mobil kan checka in där." },
  ],
  closingHeading: "Kom igång som snickerifirma",
  closingText: "Skapa projektet, skriv ut QR-koden och låt snickarna checka in. Klart på några minuter och utan bindningstid.",
};

export const Route = createFileRoute("/personalliggare-snickare")({
  head: () => tradeHead(D),
  component: () => <TradePage d={D} />,
});
