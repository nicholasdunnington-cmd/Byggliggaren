import { createFileRoute } from "@tanstack/react-router";
import { TradePage, tradeHead, type TradePageData } from "@/components/TradePage";

const D: TradePageData = {
  slug: "personalliggare-rivning",
  crumb: "Rivning",
  badge: "För rivnings- och saneringsföretag",
  h1: "Personalliggare för rivning och sanering",
  title: "Personalliggare för rivning och sanering | Byggliggaren",
  description:
    "Elektronisk personalliggare för rivnings- och saneringsföretag. QR-incheckning i mobilen, inget ID06-krav. 299 kr/mån per projekt exkl. moms.",
  ogTitle: "Personalliggare för rivningsföretag – QR-incheckning",
  lead:
    "Rivning är ofta det första som händer på en byggarbetsplats – och personalliggaren ska vara på plats från första dagen. Med Byggliggaren kommer ni igång på några minuter: skapa projektet, sätt upp QR-koden och låt rivarna checka in med mobilen.",
  sections: [
    {
      heading: "Omfattas rivningsarbeten av personalliggare?",
      paragraphs: [
        "Ja. Rivning, håltagning, sanering och demontering räknas som byggverksamhet. Kravet gäller när den totala byggkostnaden för projektet överstiger fyra prisbasbelopp – 236 800 kr exklusive moms år 2026. Vid stambyten, totalrenoveringar och större ombyggnader passeras gränsen nästan alltid, och liggaren ska finnas redan när rivningen startar.",
        "Byggherren ansvarar för att liggaren finns, och rivningsföretaget ansvarar för att de egna anställda och inhyrda registreras. Kontrollavgiften är 12 500 kr för en saknad liggare, plus 2 500 kr per oregistrerad person.",
      ],
      bullets: [
        "Invändig rivning inför stambyte och badrumsrenovering",
        "Totalrivning av byggnader inför nyproduktion",
        "Asbest- och PCB-sanering",
        "Håltagning, betongsågning och demontering",
      ],
    },
    {
      heading: "Byggt för tuffa arbetsplatser",
      paragraphs: [
        "Rivningsplatser är dammiga, bullriga och ofta utan fungerande el. Därför bygger Byggliggaren på QR-kod och personalens egna mobiler – ingen kortläsare som ska skyddas eller laddas. Ett rivningslag med inhyrd personal kan checka in på över 25 språk, och varje person registreras med namn, personnummer och arbetsgivare.",
        "Du betalar 299 kr per månad och aktivt projekt exklusive moms, med obegränsat antal personer och företag. Ingen bindningstid, vilket passar korta rivningsuppdrag. När ert skede är klart avslutar du projektet och historiken sparas i två år.",
      ],
    },
    {
      heading: "Klara för Skatteverkets kontroll",
      paragraphs: [
        "Vid ett oanmält kontrollbesök visar du kontrolläget i mobilen med alla som är på plats just nu. Liggaren kan exporteras i Skatteverkets XML-format, som CSV eller PDF. Byggliggaren hjälper dig att möta Skatteverkets krav på elektronisk personalliggare.",
      ],
    },
  ],
  faqHeading: "Vanliga frågor från rivningsföretag",
  faq: [
    { q: "Räknas rivningskostnaden in i beloppsgränsen?", a: "Ja. Det är hela byggprojektets kostnad som räknas, inklusive rivning, material och arbete." },
    { q: "Vi rivs in innan huvudentreprenören är på plats – vem ansvarar?", a: "Byggherren ansvarar för att det finns en liggare från start. Har ni fått ansvaret överlåtet skriftligt är det ert ansvar att tillhandahålla liggaren." },
    { q: "Behöver vår inhyrda personal ID06?", a: "Nej, lagen kräver inte ID06. Alla checkar in med QR-kod i mobilen och registreras med sin arbetsgivare." },
    { q: "Kan vi ha en gemensam surfplatta för incheckning?", a: "Ja. Incheckningssidan kan vara öppen på en surfplatta eller dator på plats för den som saknar mobil." },
  ],
  closingHeading: "Kom igång som rivningsföretag",
  closingText: "Skapa projektet, sätt upp QR-koden och låt laget checka in från första rivningsdagen. Utan bindningstid.",
};

export const Route = createFileRoute("/personalliggare-rivning")({
  head: () => tradeHead(D),
  component: () => <TradePage d={D} />,
});
