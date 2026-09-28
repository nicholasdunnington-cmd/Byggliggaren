import { createFileRoute, Link } from "@tanstack/react-router";
import { Zap, ShieldCheck } from "lucide-react";
import { MarketingHeader } from "@/components/MarketingHeader";
import { MarketingCheck } from "@/components/MarketingCheck";
import { MarketingFooter } from "@/components/MarketingFooter";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { CtaPill } from "@/components/CtaPill";
import { ProjectCounter } from "@/components/ProjectCounter";

const FAQ = [
  {
    q: "Behöver jag personalliggare vid elinstallation i villa?",
    a: "Om byggherren är en privatperson som bygger om sin egen bostad krävs normalt ingen personalliggare. Men är fastigheten en näringsfastighet, eller ingår elinstallationen i ett större byggprojekt där den totala byggkostnaden överstiger fyra prisbasbelopp (236 800 kr år 2026), gäller kravet – och då ska även du som elektriker finnas i liggaren.",
  },
  {
    q: "Gäller kravet vid service- och jourarbete?",
    a: "Rena service- och felsökningsuppdrag som inte är del av en byggverksamhet på en byggarbetsplats omfattas normalt inte. Men om du gör jourinsatser inne på ett pågående byggprojekt med personalliggare ska du checka in precis som alla andra som vistas på arbetsplatsen, även om besöket bara tar en halvtimme.",
  },
  {
    q: "Måste jag ha ID06-kort för att checka in?",
    a: "Nej. Skatteverket kräver att liggaren är elektronisk och innehåller namn, personnummer och arbetsgivare – inte att den bygger på ID06-kort. I Byggliggaren checkar du in genom att skanna QR-koden med mobilen, helt utan kort eller kortläsare.",
  },
  {
    q: "Jag är underentreprenör på flera byggen samtidigt – hur fungerar det?",
    a: "Varje byggarbetsplats har sin egen liggare och sin egen QR-kod. Du kan vara incheckad på flera projekt under en och samma vecka och byta genom att skanna respektive projekts QR-kod. Har du egna anställda ser du deras tider per projekt.",
  },
  {
    q: "Vem ansvarar för liggaren – byggherren eller elfirman?",
    a: "Byggherren ansvarar för att det finns en personalliggare på byggarbetsplatsen. Varje arbetsgivare, inklusive elfirman, ansvarar för att de egna anställda registreras korrekt. Saknas registrering kan Skatteverket ta ut kontrollavgift.",
  },
];

export const Route = createFileRoute("/personalliggare-elektriker")({
  head: () => ({
    meta: [
      { title: "Personalliggare för elektriker – uppfyller Skatteverkets krav | Byggliggaren" },
      {
        name: "description",
        content:
          "Personalliggare för elektriker och elfirmor. QR-incheckning i mobilen, inget ID06-krav och flera projekt samtidigt. 299 kr/mån per projekt exkl. moms.",
      },
      { property: "og:title", content: "Personalliggare för elektriker – QR-incheckning utan ID06" },
      {
        property: "og:description",
        content:
          "Elektronisk personalliggare för elfirmor och elektriker som jobbar som underentreprenör på flera byggen. QR-incheckning, inget ID06-kort. 299 kr/mån per projekt.",
      },
      { property: "og:url", content: "https://byggliggaren.com/personalliggare-elektriker" },
      { property: "og:type", content: "article" },
    ],
    links: [{ rel: "canonical", href: "https://byggliggaren.com/personalliggare-elektriker" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Hem", item: "https://byggliggaren.com/" },
            { "@type": "ListItem", position: 2, name: "Personalliggare bygg", item: "https://byggliggaren.com/personalliggare-bygg" },
            { "@type": "ListItem", position: 3, name: "Elektriker", item: "https://byggliggaren.com/personalliggare-elektriker" },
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
  component: ElektrikerPage,
});

function ElektrikerPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <MarketingHeader />
      <main className="flex-1">
        <article className="mx-auto max-w-3xl px-4 py-10 md:py-14">
          <Breadcrumbs
            items={[
              { label: "Hem", to: "/" },
              { label: "Personalliggare bygg", to: "/personalliggare-bygg" },
              { label: "Elektriker" },
            ]}
          />

          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-surface border border-border text-xs font-medium text-muted-foreground mb-4">
            <Zap className="h-3.5 w-3.5" />
            För elfirmor och elektriker
          </div>

          <h1 className="text-3xl md:text-5xl font-semibold tracking-tight leading-tight">
            Personalliggare för elektriker
          </h1>
          <p className="mt-4 text-lg text-muted-foreground">
            Som elektriker är du sällan den som äger bygget – du kommer in som underentreprenör, ofta på
            flera byggarbetsplatser samma vecka. Byggliggaren är gjord för just det: skanna projektets
            QR-kod, checka in på sekunder och gå vidare till nästa jobb. Inget ID06-kort, ingen
            kortläsare, ingen app att installera.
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

          <h2 className="text-2xl font-semibold mt-12">När krävs personalliggare på ett elinstallationsjobb?</h2>
          <p className="mt-3 text-muted-foreground">
            Kravet hänger inte på hur stor din elinstallation är, utan på byggprojektet som helhet. När den
            totala byggkostnaden på arbetsplatsen överstiger fyra prisbasbelopp – 236 800 kr år 2026 – ska
            det finnas en elektronisk personalliggare, och alla som är verksamma där ska registreras. Ett
            elarbete för 40 000 kr i ett stambyte på 900 000 kr omfattas därför fullt ut.
          </p>
          <ul className="mt-3 space-y-2">
            <Row text="Nybyggnation och tillbyggnad – i princip alltid över gränsen" />
            <Row text="Totalrenovering av lägenhet eller villa där el ingår i entreprenaden" />
            <Row text="Elarbete som del av stambyte, fasadprojekt eller kommersiell lokalanpassning" />
            <Row text="Egen entreprenad där du är byggherre och anlitar underentreprenörer" />
          </ul>
          <p className="mt-3 text-muted-foreground">
            Är du osäker på var ditt jobb landar? Se{" "}
            <Link to="/krav" className="text-primary underline underline-offset-2 hover:opacity-80">
              Skatteverkets krav
            </Link>{" "}
            eller gör{" "}
            <Link to="/behover-jag-personalliggare" className="text-primary underline underline-offset-2 hover:opacity-80">
              testet på en minut
            </Link>.
          </p>

          <h2 className="text-2xl font-semibold mt-10">Flera byggen samtidigt – ett projekt per liggare</h2>
          <p className="mt-3 text-muted-foreground">
            En elfirma med fyra montörer kan ha folk på sex adresser en vanlig tisdag. I Byggliggaren är
            varje byggarbetsplats ett eget projekt med egen QR-kod och egen liggare, precis som Skatteverket
            kräver. Montören skannar koden på plats och är inne – ingen inloggning, inget lösenord att
            komma ihåg mellan jobben. Du som administratör ser i realtid vilka som är inne på vilket bygge
            och kan checka ut alla automatiskt vid en bestämd tid på dygnet.
          </p>

          <h2 className="text-2xl font-semibold mt-10">Snabb incheckning utan ID06-kort</h2>
          <p className="mt-3 text-muted-foreground">
            Kortbaserade system förutsätter att varje person har ett giltigt kort och att det finns en läsare
            i boden. För en elektriker som är inne två dagar blir det administration utan nytta. Byggliggaren
            löser lagkravet med QR-kod och mobil: namn, personnummer och arbetsgivare registreras vid första
            incheckningen, sedan räcker det med en skanning. Incheckningsflödet finns på 25+ språk, vilket
            hjälper när du har inhyrd personal på plats.
          </p>
          <p className="mt-3 text-muted-foreground">
            Jämför alternativen på{" "}
            <Link to="/jamfor" className="text-primary underline underline-offset-2 hover:opacity-80">
              jämförelsesidan
            </Link>{" "}
            eller se vad det kostar på{" "}
            <Link to="/pris" className="text-primary underline underline-offset-2 hover:opacity-80">
              prissidan
            </Link>.
          </p>

          <h2 className="text-2xl font-semibold mt-10">Vanliga frågor från elbranschen</h2>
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
              Kom igång som elfirma
            </h2>
            <p className="mt-2 text-muted-foreground">
              Skapa projektet, skriv ut QR-koden och låt montörerna checka in. Uppfyller Skatteverkets krav
              på elektronisk personalliggare – utan bindningstid.
            </p>
            <div className="mt-4">
              <CtaPill to="/login">Skapa projekt – 299 kr/mån exkl. moms</CtaPill>
            </div>
          </div>

          <div className="mt-10 text-sm text-muted-foreground">
            Andra branscher:{" "}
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
