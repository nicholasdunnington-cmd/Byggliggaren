import { createFileRoute, Link } from "@tanstack/react-router";
import { Building2, ShieldCheck } from "lucide-react";
import { SkatteverketSource } from "@/components/SkatteverketSource";
import { MarketingHeader } from "@/components/MarketingHeader";
import { MarketingCheck } from "@/components/MarketingCheck";
import { MarketingFooter } from "@/components/MarketingFooter";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { CtaPill } from "@/components/CtaPill";
import { ProjectCounter } from "@/components/ProjectCounter";

const FAQ = [
  {
    q: "Måste en bostadsrättsförening ha personalliggare?",
    a: "Ja. En bostadsrättsförening är en juridisk person och räknas som byggherre när föreningen låter utföra bygg-, rivnings- eller markarbeten. Överstiger den totala byggkostnaden på fastigheten fyra prisbasbelopp – 236 800 kr år 2026 – ska det finnas en elektronisk personalliggare på arbetsplatsen. Undantaget för privatpersoner som bygger om sin egen bostad gäller inte föreningen.",
  },
  {
    q: "Vem i föreningen ansvarar för liggaren?",
    a: "Ansvaret ligger på föreningen som byggherre, i praktiken hos styrelsen. Styrelsen ska anmäla byggarbetsplatsen till Skatteverket, se till att liggaren finns tillgänglig på plats och att den kan visas vid kontroll. Det praktiska arbetet kan delegeras till en projektledare, förvaltare eller huvudentreprenör – men det juridiska ansvaret stannar hos föreningen.",
  },
  {
    q: "Gäller kravet vid stambyte och fasadrenovering?",
    a: "Ja, i praktiken alltid. Stambyte, fasad- och balkongrenovering, takomläggning, fönsterbyte och relining ligger nästan undantagslöst långt över fyra prisbasbelopp, och då gäller kravet på elektronisk personalliggare under hela entreprenaden.",
  },
  {
    q: "Vad händer om liggaren saknas vid en kontroll?",
    a: "Skatteverket kan göra oanmälda kontrollbesök på byggarbetsplatsen. Saknas personalliggare, eller är den inte uppdaterad, tas en kontrollavgift ut – 12 500 kr per kontroll, plus 2 500 kr per person som inte är registrerad. Avgiften belastar föreningen, inte entreprenören.",
  },
  {
    q: "Måste föreningen registrera hantverkarna själv?",
    a: "Nej. Varje företag på plats ansvarar för att registrera sin egen personal. Föreningen ska tillhandahålla liggaren – i Byggliggaren räcker det att styrelsen skapar projektet och sätter upp den utskrivna QR-koden i porten eller vid boden. Hantverkarna skannar med mobilen och är inne på några sekunder.",
  },
  {
    q: "Vad kostar det för en förening med ett enda projekt?",
    a: "299 kr per månad och aktivt projekt, exkl. moms, utan bindningstid. Föreningen betalar bara under de månader entreprenaden pågår och stänger av när projektet är klart. Uppgifterna sparas i två år efter avslutat projekt, som lagen kräver.",
  },
];

export const Route = createFileRoute("/personalliggare-brf")({
  head: () => ({
    meta: [
      { title: "Personalliggare för BRF – krav och lösning" },
      {
        name: "description",
        content:
          "Personalliggare för bostadsrättsförening vid stambyte, fasad- och takrenovering. Så uppfyller styrelsen Skatteverkets krav. 299 kr/mån per projekt exkl. moms.",
      },
      { property: "og:title", content: "Personalliggare för bostadsrättsförening – enkelt för styrelsen" },
      {
        property: "og:description",
        content:
          "BRF räknas som byggherre och ansvarar för elektronisk personalliggare vid stambyte och renovering. QR-incheckning i mobilen, utan bindningstid.",
      },
      { property: "og:url", content: "https://byggliggaren.com/personalliggare-brf" },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://byggliggaren.com/personalliggare-brf" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Hem", item: "https://byggliggaren.com/" },
            { "@type": "ListItem", position: 2, name: "Personalliggare bygg", item: "https://byggliggaren.com/personalliggare-bygg" },
            { "@type": "ListItem", position: 3, name: "Bostadsrättsförening", item: "https://byggliggaren.com/personalliggare-brf" },
          ],
        }),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: FAQ.map((f) => ({
            "@type": "Question",
            name: f.q,
            acceptedAnswer: { "@type": "Answer", text: f.a },
          })),
        }),
      },
    ],
  }),
  component: BrfPage,
});

function BrfPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <MarketingHeader />
      <main className="flex-1">
        <article className="mx-auto max-w-3xl px-4 py-10 md:py-14">
          <Breadcrumbs
            items={[
              { label: "Hem", to: "/" },
              { label: "Personalliggare bygg", to: "/personalliggare-bygg" },
              { label: "Bostadsrättsförening" },
            ]}
          />

          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-surface border border-border text-xs font-medium text-muted-foreground mb-4">
            <Building2 className="h-3.5 w-3.5" />
            För bostadsrättsföreningar och styrelser
          </div>

          <h1 className="text-3xl md:text-5xl font-semibold tracking-tight leading-tight">
            Personalliggare för bostadsrättsförening
          </h1>
          <p className="mt-4 text-lg text-muted-foreground">
            När föreningen beställer stambyte, fasadrenovering eller takomläggning är BRF:en byggherre – och
            då är det styrelsen som ansvarar för att det finns en elektronisk personalliggare på plats.
            Byggliggaren gör det till en femminutersuppgift: skapa projektet, skriv ut QR-koden och sätt upp
            den i porten. Hantverkarna checkar in med mobilen, utan app och utan ID06-kort.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <CtaPill to="/login">Skapa projekt – 299 kr/mån exkl. moms</CtaPill>
            <Link to="/personalliggare-bygg" className="text-sm font-medium text-primary hover:underline">
              Läs hela guiden om personalliggare för bygg →
            </Link>
          </div>
          <div className="mt-4">
            <ProjectCounter />
          </div>

          <h2 className="text-2xl font-semibold mt-12">Föreningen är byggherre – vad innebär det?</h2>
          <p className="mt-3 text-muted-foreground">
            Undantaget som gör att en privatperson slipper personalliggare vid renovering av sin egen bostad
            omfattar inte en bostadsrättsförening. Föreningen är en juridisk person, och när den upphandlar
            en entreprenad på fastigheten tar den byggherrerollen med allt vad det innebär: anmäla
            byggarbetsplatsen till Skatteverket, hålla en elektronisk personalliggare tillgänglig och kunna
            visa den vid ett oanmält kontrollbesök.
          </p>
          <ul className="mt-3 space-y-2">
            <Row text="Kravet gäller när byggkostnaden överstiger fyra prisbasbelopp – 236 800 kr år 2026" />
            <Row text="Styrelsen ansvarar även när en projektledare eller förvaltare sköter bygget" />
            <Row text="Kontrollavgiften på 12 500 kr belastar föreningen, inte entreprenören" />
            <Row text="Uppgifterna ska sparas i två år efter att projektet avslutats" />
          </ul>
          <p className="mt-3 text-muted-foreground">
            Osäker på om ert projekt omfattas? Se{" "}
            <Link to="/krav" className="text-primary underline underline-offset-2 hover:opacity-80">
              Skatteverkets krav
            </Link>{" "}
            eller gör{" "}
            <Link to="/behover-jag-personalliggare" className="text-primary underline underline-offset-2 hover:opacity-80">
              testet på en minut
            </Link>.
          </p>

          <SkatteverketSource topic="developer" />

          <h2 className="text-2xl font-semibold mt-10">Vanliga BRF-projekt som kräver personalliggare</h2>
          <ul className="mt-3 space-y-2">
            <Row text="Stambyte och relining av avloppsstammar" />
            <Row text="Fasad-, balkong- och fönsterrenovering" />
            <Row text="Takomläggning och nya takfönster" />
            <Row text="Byte av ventilation, hiss eller undercentral" />
            <Row text="Gårds- och markarbeten, dränering och nya garageplatser" />
            <Row text="Ombyggnad av gemensamma lokaler och lägenhetssammanslagningar" />
          </ul>

          <h2 className="text-2xl font-semibold mt-10">Många entreprenörer, en gemensam liggare</h2>
          <p className="mt-3 text-muted-foreground">
            Ett stambyte i ett flerbostadshus betyder rörmokare, elektriker, plattsättare, snickare och
            inhyrd personal i samma trapphus – ofta från fem eller sex olika bolag. I Byggliggaren är
            fastigheten ett projekt med en liggare, men varje företag registrerar sin egen personal. Styrelsen
            ser i realtid vilka som är inne i huset just nu, vilket är värdefullt både vid kontroll och när
            medlemmar har frågor om vem som varit i deras lägenhet.
          </p>
          <p className="mt-3 text-muted-foreground">
            Vid en inspektion exporterar du hela liggaren till PDF, Excel, CSV eller Skatteverkets XML-format
            direkt i webbläsaren. Läs mer om vår{" "}
            <Link to="/elektronisk-personalliggare" className="text-primary underline underline-offset-2 hover:opacity-80">
              elektroniska personalliggare
            </Link>{" "}
            och hur{" "}
            <Link to="/digital-personalliggare" className="text-primary underline underline-offset-2 hover:opacity-80">
              den digitala incheckningen
            </Link>{" "}
            fungerar.
          </p>

          <h2 className="text-2xl font-semibold mt-10">Enkelt nog för en styrelse som jobbar ideellt</h2>
          <p className="mt-3 text-muted-foreground">
            En styrelse har inte tid med implementeringsprojekt, kortleverantörer och årsabonnemang.
            Byggliggaren kräver ingen utrustning i boden och ingen utbildning: du betalar 299 kr per månad
            och aktivt projekt exkl. moms, utan bindningstid, och stänger av när entreprenaden är klar.
            Föreningen kan bjuda in projektledare eller förvaltare med visningsbehörighet så att de ser
            liggaren utan att kunna ändra något.
          </p>
          <p className="mt-3 text-muted-foreground">
            Jämför alternativen på{" "}
            <Link to="/jamfor" className="text-primary underline underline-offset-2 hover:opacity-80">
              jämförelsesidan
            </Link>{" "}
            eller se hela prisbilden på{" "}
            <Link to="/pris" className="text-primary underline underline-offset-2 hover:opacity-80">
              prissidan
            </Link>.
          </p>

          <h2 className="text-2xl font-semibold mt-10">Vanliga frågor från bostadsrättsföreningar</h2>
          <div className="mt-4 space-y-4">
            {FAQ.map((f) => (
              <div key={f.q} className="border border-border rounded-lg bg-card p-4">
                <h3 className="font-semibold text-base">{f.q}</h3>
                <p className="mt-2 text-base text-muted-foreground leading-relaxed">{f.a}</p>
              </div>
            ))}
          </div>

          <div className="mt-12 p-6 rounded-lg border border-border bg-card">
            <h2 className="text-xl font-semibold flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-primary" />
              Kom igång inför föreningens entreprenad
            </h2>
            <p className="mt-2 text-muted-foreground">
              Skapa projektet, skriv ut QR-koden och sätt upp den i porten. Uppfyller Skatteverkets krav på
              elektronisk personalliggare – utan bindningstid.
            </p>
            <div className="mt-4">
              <CtaPill to="/login">Skapa projekt – 299 kr/mån exkl. moms</CtaPill>
            </div>
          </div>

          <div className="mt-10 text-sm text-muted-foreground">
            Andra branscher:{" "}
            <Link to="/personalliggare-elektriker" className="text-primary hover:underline">Elektriker</Link>{" · "}
            <Link to="/personalliggare-vvs" className="text-primary hover:underline">VVS</Link>{" · "}
            <Link to="/personalliggare-anlaggning" className="text-primary hover:underline">Anläggning</Link>{" · "}
            <Link to="/personalliggare-rot-id06" className="text-primary hover:underline">ROT och underentreprenörer</Link>
          </div>
        </article>
      </main>
      <MarketingFooter />
    </div>
  );
}

function Row({ text }: { text: string }) {
  return (
    <li className="flex items-start gap-2 text-base">
      <MarketingCheck />
      <span>{text}</span>
    </li>
  );
}
