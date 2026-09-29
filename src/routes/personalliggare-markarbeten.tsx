import { createFileRoute } from "@tanstack/react-router";
import { TradePage, tradeHead, type TradePageData } from "@/components/TradePage";

const D: TradePageData = {
  slug: "personalliggare-markarbeten",
  crumb: "Markarbeten",
  badge: "För markentreprenörer och grävfirmor",
  h1: "Personalliggare för markarbeten",
  title: "Personalliggare för markarbeten och grävning | Byggliggaren",
  description:
    "Elektronisk personalliggare för mark- och grävfirmor. QR-incheckning i mobilen, fungerar utan bod och täckning. 299 kr/mån per projekt exkl. moms.",
  ogTitle: "Personalliggare för markarbeten – QR-incheckning i fält",
  lead:
    "Markarbeten sker ofta långt från närmaste bod – i schakter, på grusplaner och längs ledningsdragningar. Byggliggaren fungerar där ni är: sätt upp QR-koden vid infarten eller på maskinen och låt förare och markarbetare checka in med mobilen.",
  sections: [
    {
      heading: "När krävs personalliggare vid markarbeten?",
      paragraphs: [
        "Schaktning, grundläggning, dränering, VA-arbeten, plattsättning av mark och asfaltering räknas som byggverksamhet. Kravet på elektronisk personalliggare gäller när projektets totala byggkostnad överstiger fyra prisbasbelopp – 236 800 kr exklusive moms år 2026. Grundläggning inför ett nytt hus eller en markentreprenad åt en kommun eller fastighetsägare passerar i regel gränsen.",
        "Byggherren ansvarar för att det finns en liggare, och varje arbetsgivare ansvarar för att de egna förarna och markarbetarna checkar in. En saknad liggare kan ge kontrollavgift på 12 500 kr plus 2 500 kr per person som inte är registrerad.",
      ],
      bullets: [
        "Schakt och grundläggning inför nyproduktion",
        "VA-, fiber- och ledningsarbeten",
        "Dränering, stödmurar och markplanering",
        "Asfaltering och markbeläggning inom byggprojekt",
      ],
    },
    {
      heading: "Fungerar i fält – även utan täckning",
      paragraphs: [
        "Det behövs ingen el eller kortläsare. QR-koden kan sitta laminerad vid infarten, på en container eller i maskinhytten. Saknas täckning sparas incheckningen i mobilen och skickas automatiskt när kontakten är tillbaka. Varje arbetsplats får sitt eget projekt, så en grävfirma med maskiner på flera platser ser direkt vem som är var.",
        "Priset är 299 kr per månad och aktivt projekt exklusive moms, med obegränsat antal personer och företag. Ingen bindningstid och ingen hårdvara. Läs även vår guide om personalliggare för mark och anläggning.",
      ],
    },
    {
      heading: "Visa liggaren vid kontroll",
      paragraphs: [
        "När Skatteverket kommer på oanmält besök visar du kontrolläget i mobilen med alla som är incheckade just nu. Liggaren kan exporteras i Skatteverkets XML-format, CSV eller PDF och sparas i två år. Byggliggaren hjälper dig att möta Skatteverkets krav.",
      ],
    },
  ],
  faqHeading: "Vanliga frågor om markarbeten",
  faq: [
    { q: "Omfattas ren anläggning som vägbyggen?", a: "Byggverksamhet enligt reglerna om personalliggare omfattar även anläggningsarbeten som schakt och markarbeten när de utförs på en byggarbetsplats över beloppsgränsen. Är du osäker, gör vårt test eller läs Skatteverkets vägledning." },
    { q: "Ska maskinförare som bara levererar massor checka in?", a: "Personer som enbart levererar material och inte utför byggarbete på platsen behöver normalt inte registreras. Förare som gräver, schaktar eller planerar på platsen ska checka in." },
    { q: "Fungerar det utan mobiltäckning?", a: "Ja. Incheckningen sparas i telefonen och skickas med rätt tid när täckningen kommer tillbaka." },
    { q: "Behövs ID06-kort?", a: "Nej. Lagen kräver en elektronisk personalliggare, inte ID06. Byggliggaren använder QR-kod i mobilen." },
  ],
  closingHeading: "Kom igång som markentreprenör",
  closingText: "Skapa projektet, sätt upp QR-koden vid infarten och låt laget checka in. Klart på några minuter, utan bindningstid.",
};

export const Route = createFileRoute("/personalliggare-markarbeten")({
  head: () => tradeHead(D),
  component: () => <TradePage d={D} />,
});
