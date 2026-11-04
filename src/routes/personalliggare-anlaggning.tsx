import { createFileRoute, Link } from "@tanstack/react-router";
import { MapPin, ShieldCheck } from "lucide-react";
import { SkatteverketSource } from "@/components/SkatteverketSource";
import { MarketingHeader } from "@/components/MarketingHeader";
import { MarketingCheck } from "@/components/MarketingCheck";
import { MarketingFooter } from "@/components/MarketingFooter";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { CtaPill } from "@/components/CtaPill";
import { ProjectCounter } from "@/components/ProjectCounter";

const FAQ = [
  {
    q: "Hur fungerar personalliggare på ett utspritt vägbygge?",
    a: "Det finns ingen entré att sätta skylten vid, så incheckningen måste följa med personalen. I Byggliggaren checkar man in i mobilen – antingen genom att skanna QR-koden som sitter i etableringsboden eller i maskinen, eller via en länk med GPS-kontroll som bekräftar att personen faktiskt är inom arbetsområdet.",
  },
  {
    q: "Krävs personalliggare för markarbeten under fyra prisbasbelopp?",
    a: "Nej. Understiger den totala byggkostnaden fyra prisbasbelopp (236 800 kr år 2026) krävs normalt ingen personalliggare. Räkna dock på hela projektet, inte bara din del: schakt, ledningsarbete, återställning och asfaltering tillsammans passerar gränsen snabbt.",
  },
  {
    q: "Räknas anläggning och markentreprenad som byggverksamhet?",
    a: "Ja. Skatteverkets regler om personalliggare i byggbranschen omfattar byggverksamhet i vid mening – väg- och markarbeten, ledningsdragning, VA, grundläggning och rivning, inte bara husbyggnation.",
  },
  {
    q: "Hur hanterar vi maskinförare som bara är på plats en dag?",
    a: "Maskinföraren skannar QR-koden eller öppnar incheckningslänken, anger namn, personnummer och arbetsgivare och är registrerad i liggaren. Ingen förberedelse, inga kort och ingen app. Är hen kvar över natten kan automatisk utcheckning vid en bestämd tid slå av registreringen.",
  },
  {
    q: "Kan flera underentreprenörer använda samma liggare?",
    a: "Ja, och det är precis vad lagen förutsätter: en gemensam liggare per byggarbetsplats där varje arbetsgivare registrerar sin egen personal. Obegränsat antal företag och personer ingår i priset på 299 kr/mån exkl. moms per aktivt projekt.",
  },
  {
    q: "Vad gör vi om arbetsområdet flyttar sig längs sträckan?",
    a: "Så länge det är samma byggprojekt och samma byggarbetsplats behåller du samma liggare även när etableringen flyttas. QR-koden kan skrivas ut i flera exemplar och sättas upp där personalen faktiskt passerar – i bod, grind eller maskin.",
  },
];

export const Route = createFileRoute("/personalliggare-anlaggning")({
  head: () => ({
    meta: [
      { title: "Personalliggare anläggning – utan kortläsare | Byggliggaren" },
      {
        name: "description",
        content:
          "Personalliggare för anläggning, väg- och markarbete. Flexibel incheckning med QR eller GPS på utspridda arbetsplatser. 299 kr/mån per projekt exkl. moms.",
      },
      { property: "og:title", content: "Personalliggare för anläggningsarbete – flexibel incheckning" },
      {
        property: "og:description",
        content:
          "Elektronisk personalliggare för väg, mark och ledningsarbete. QR- eller GPS-incheckning där personalen är, flera underentreprenörer i samma liggare, inget ID06-kort.",
      },
      { property: "og:url", content: "https://byggliggaren.com/personalliggare-anlaggning" },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://byggliggaren.com/personalliggare-anlaggning" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Hem", item: "https://byggliggaren.com/" },
            { "@type": "ListItem", position: 2, name: "Personalliggare bygg", item: "https://byggliggaren.com/personalliggare-bygg" },
            { "@type": "ListItem", position: 3, name: "Anläggning", item: "https://byggliggaren.com/personalliggare-anlaggning" },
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
  component: AnlaggningPage,
});

function AnlaggningPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <MarketingHeader />
      <main className="flex-1">
        <article className="mx-auto max-w-3xl px-4 py-10 md:py-14">
          <Breadcrumbs
            items={[
              { label: "Hem", to: "/" },
              { label: "Personalliggare bygg", to: "/personalliggare-bygg" },
              { label: "Anläggning" },
            ]}
          />

          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-surface border border-border text-xs font-medium text-muted-foreground mb-4">
            <MapPin className="h-3.5 w-3.5" />
            För väg, mark och ledningsarbete
          </div>

          <h1 className="text-3xl md:text-5xl font-semibold tracking-tight leading-tight">
            Personalliggare för anläggningsarbete
          </h1>
          <p className="mt-4 text-lg text-muted-foreground">
            Anläggningsprojekt har sällan en grind att gå igenom. Arbetsplatsen är en sträcka, ett schakt
            eller ett område som flyttar sig i takt med arbetet. Byggliggaren löser incheckningen där
            personalen faktiskt är – QR-kod i boden eller i maskinen, eller incheckningslänk med GPS-kontroll
            som bekräftar att personen är inom arbetsområdet.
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

          <h2 className="text-2xl font-semibold mt-12">Geografiskt utspridda arbetsplatser</h2>
          <p className="mt-3 text-muted-foreground">
            Ett ledningsarbete kan sträcka sig flera kilometer och personalen börjar där dagens etapp ligger.
            En fast kortläsare vid en entré fungerar inte. Därför är Byggliggaren mobil hela vägen: koden kan
            skrivas ut i flera exemplar och sitta i bod, grind, container eller hytt, och samma projekt håller
            ihop liggaren även när etableringen flyttas längs sträckan.
          </p>
          <ul className="mt-3 space-y-2">
            <Row text="Väg-, mark- och VA-arbeten där arbetsplatsen förflyttas" />
            <Row text="GPS-kontroll så incheckning bara går igenom inom arbetsområdet" />
            <Row text="Automatisk utcheckning vid vald tid – ingen glöms kvar inne över natten" />
            <Row text="Fungerar offline-tåligt i mobilen och synkar när täckningen kommer tillbaka" />
          </ul>

          <h2 className="text-2xl font-semibold mt-10">Maskinförare och inhyrd personal</h2>
          <p className="mt-3 text-muted-foreground">
            Grävmaskinister, lastbilschaufförer och asfaltlag kommer och går över dagarna. Alla som är
            verksamma på byggarbetsplatsen ska stå i liggaren, även den som är där en enda dag. I Byggliggaren
            registrerar personen sig själv vid första incheckningen och behöver därefter bara skanna. Flödet
            finns på 25+ språk, vilket underlättar med inhyrda lag.
          </p>

          <h2 className="text-2xl font-semibold mt-10">Flera underentreprenörer i samma liggare</h2>
          <p className="mt-3 text-muted-foreground">
            Byggherren ansvarar för att liggaren finns; varje arbetsgivare ansvarar för sin egen personal. I
            Byggliggaren delar alla företag samma projektliggare men syns separat per arbetsgivare, så
            underlaget kan visas upp direkt vid en kontroll och exporteras som XML, Excel eller PDF.
          </p>
          <p className="mt-3 text-muted-foreground">
            Läs mer i{" "}
            <Link to="/krav" className="text-primary underline underline-offset-2 hover:opacity-80">
              Skatteverkets krav
            </Link>
            , se{" "}
            <Link to="/pris" className="text-primary underline underline-offset-2 hover:opacity-80">
              priset
            </Link>{" "}
            eller{" "}
            <Link to="/jamfor" className="text-primary underline underline-offset-2 hover:opacity-80">
              jämför med andra system
            </Link>. Arbetar du med mark, rivning eller snickeri specifikt? Se{" "}
            <Link to="/personalliggare-mark-anlaggning" className="text-primary underline underline-offset-2 hover:opacity-80">
              personalliggare för mark, anläggning och rivning
            </Link>.
          </p>

          <SkatteverketSource topic="construction" />

          <h2 className="text-2xl font-semibold mt-10">Vanliga frågor om anläggning</h2>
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
              Starta liggaren för nästa etapp
            </h2>
            <p className="mt-2 text-muted-foreground">
              Skapa projektet, skriv ut QR-koden i flera exemplar och låt alla checka in där de är. Ingen
              hårdvara, ingen bindningstid.
            </p>
            <div className="mt-4">
              <CtaPill to="/login">Skapa projekt – 299 kr/mån exkl. moms</CtaPill>
            </div>
          </div>

          <div className="mt-10 text-sm text-muted-foreground">
            Andra branscher:{" "}
            <Link to="/personalliggare-elektriker" className="text-primary hover:underline">Elektriker</Link>{" · "}
            <Link to="/personalliggare-vvs" className="text-primary hover:underline">VVS</Link>{" · "}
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
