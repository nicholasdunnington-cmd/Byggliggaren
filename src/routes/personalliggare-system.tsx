import { createFileRoute, Link } from "@tanstack/react-router";
import { ShoppingCart, Wallet, Server, ArrowRight } from "lucide-react";
import { SkatteverketSource } from "@/components/SkatteverketSource";
import { MarketingHeader } from "@/components/MarketingHeader";
import { MarketingCheck } from "@/components/MarketingCheck";
import { MarketingFooter } from "@/components/MarketingFooter";
import { CtaPill } from "@/components/CtaPill";
import { ProjectCounter } from "@/components/ProjectCounter";
import { BlogPriceCompare, BlogTrustRow } from "@/components/blog/BlogConversion";

const URL = "https://byggliggaren.com/personalliggare-system";

const FAQ = [
  {
    q: "Vad kostar ett personalliggare system?",
    a: "Byggliggaren kostar 299 kr exkl. moms per aktivt projekt och månad, med obegränsat antal personer och ingen bindningstid. Inga startavgifter, ingen hårdvara och inga ID06-läsare behövs.",
  },
  {
    q: "Hur köper jag en personalliggare?",
    a: "Du skapar ett konto på byggliggaren.com, lägger upp ditt projekt eller din verksamhet och betalar med kort. Hela köpet tar ungefär fem minuter och liggaren kan användas direkt.",
  },
  {
    q: "Finns det en billig personalliggare app som ändå uppfyller kraven?",
    a: "Ja. Byggliggaren är en av de billigaste personalliggare-apparna på marknaden och uppfyller Skatteverkets krav: in- och utcheckning med tidpunkt, personnummer, arkivering i två år och export i Skatteverkets XML-format.",
  },
  {
    q: "Behöver jag installera ett system eller köpa hårdvara?",
    a: "Nej. Systemet körs i molnet. Arbetarna checkar in med mobilen via en QR-kod, och administrationen sköts i webbläsaren eller i den installerbara appen.",
  },
];

export const Route = createFileRoute("/personalliggare-system")({
  head: () => ({
    meta: [
      { title: "Personalliggare system – köp billig app | Byggliggaren" },
      {
        name: "description",
        content:
          "Köpa personalliggare? Byggliggaren är ett billigt personalliggare system och app: QR-incheckning, Skatteverkets krav, 299 kr/mån utan bindningstid.",
      },
      { property: "og:title", content: "Personalliggare system – köp en billig personalliggare app" },
      {
        property: "og:description",
        content:
          "Ett komplett personalliggare system i mobilen. Köp på fem minuter, 299 kr/mån per projekt, ingen hårdvara eller bindningstid.",
      },
      { property: "og:url", content: URL },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: URL }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Byggliggaren", item: "https://byggliggaren.com/" },
            { "@type": "ListItem", position: 2, name: "Personalliggare system", item: URL },
          ],
        }),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "SoftwareApplication",
          name: "Byggliggaren – personalliggare system och app",
          applicationCategory: "BusinessApplication",
          operatingSystem: "Web, iOS, Android",
          url: URL,
          offers: { "@type": "Offer", price: "299", priceCurrency: "SEK", description: "Per aktivt projekt och månad, exkl. moms" },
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
  component: Page,
});

function Page() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <MarketingHeader />
      <main className="flex-1">
        <article className="mx-auto max-w-3xl px-4 py-10 md:py-14">
          <h1 className="text-3xl md:text-5xl font-semibold tracking-tight leading-tight">
            Personalliggare system – köp en billig personalliggare app
          </h1>
          <p className="mt-4 text-lg text-muted-foreground">
            Letar du efter ett personalliggare system som är enkelt att köpa, billigt att använda
            och som uppfyller Skatteverkets krav? Byggliggaren är en personalliggare app i mobilen
            och ett komplett system i webbläsaren – utan hårdvara, installationer eller bindningstid.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-4">
            <CtaPill to="/login" className="activate-pulse">Köp personalliggare</CtaPill>
            <Link to="/pris" className="text-sm font-medium text-primary hover:underline">Se priset →</Link>
          </div>
          <div className="mt-4"><ProjectCounter /></div>

          <section className="mt-10 grid sm:grid-cols-3 gap-4">
            <Card icon={<Server className="h-5 w-5" />} title="Komplett system">
              Incheckning, närvarolista, historik och XML-export till Skatteverket.
            </Card>
            <Card icon={<Wallet className="h-5 w-5" />} title="Billig app">
              299 kr/mån per aktivt projekt – obegränsat antal personer.
            </Card>
            <Card icon={<ShoppingCart className="h-5 w-5" />} title="Köp på 5 minuter">
              Skapa konto, lägg upp projektet och betala med kort. Klart.
            </Card>
          </section>

          <h2 className="text-2xl font-semibold mt-12">Vad ska ett personalliggare system klara?</h2>
          <p className="mt-3 text-muted-foreground">
            Ett personalliggare system ska registrera vem som arbetar, när arbetspasset börjar och
            slutar, och kunna visas direkt för Skatteverket vid ett oanmält kontrollbesök.
            Uppgifterna ska sparas i två år och inte gå att ändra i efterhand utan spårbarhet.
            Byggliggaren gör allt detta automatiskt – arbetaren skannar en QR-kod med mobilen och
            är incheckad på några sekunder.
          </p>
          <ul className="mt-4 space-y-2">
            <Row text="In- och utcheckning med QR-kod i mobilen – ingen app behöver laddas ner" />
            <Row text="Närvarolista i realtid för platschef eller ägare" />
            <Row text="Arkivering i två år och export i Skatteverkets XML-format" />
            <Row text="Fungerar för bygg, restaurang, frisör, fordonsservice, tvätteri och grossist" />
          </ul>

          <SkatteverketSource topic="construction" />

          <h2 className="text-2xl font-semibold mt-10">Köpa personalliggare – så går det till</h2>
          <ol className="mt-3 space-y-3 list-decimal list-inside text-muted-foreground">
            <li><span className="text-foreground font-medium">Skapa konto</span> med Google eller e-post.</li>
            <li><span className="text-foreground font-medium">Lägg upp projektet</span> eller verksamheten med adress.</li>
            <li><span className="text-foreground font-medium">Betala med kort</span> – ingen bindningstid, avsluta när projektet är klart.</li>
            <li><span className="text-foreground font-medium">Skriv ut QR-koden</span> och sätt upp den vid entrén.</li>
          </ol>
          <p className="mt-3 text-muted-foreground">
            När du köper personalliggare hos oss betalar du bara för aktiva projekt. Inga
            startavgifter, inga licenser per användare och inga ID06-läsare att hyra.
          </p>

          <div className="mt-10"><BlogPriceCompare /></div>

          <h2 className="text-2xl font-semibold mt-10">Billig personalliggare app – utan att tumma på kraven</h2>
          <p className="mt-3 text-muted-foreground">
            Många system tar betalt per användare eller kräver dyr hårdvara. En billig
            personalliggare app behöver inte betyda sämre kvalitet: Byggliggaren har ett fast pris
            per projekt oavsett hur många som checkar in. För ett mindre byggföretag, en pizzeria
            eller en frisörsalong blir det ofta en bråkdel av kostnaden för traditionella lösningar.
            Läs mer om <Link to="/personalliggare-app" className="text-primary underline underline-offset-2">personalliggare-appen</Link>{" "}
            eller <Link to="/jamfor" className="text-primary underline underline-offset-2">jämför med andra system</Link>.
          </p>

          <h2 className="text-2xl font-semibold mt-10">Vanliga frågor</h2>
          <div className="mt-4 space-y-5">
            {FAQ.map((f) => (
              <div key={f.q}>
                <h3 className="font-semibold">{f.q}</h3>
                <p className="mt-1 text-muted-foreground">{f.a}</p>
              </div>
            ))}
          </div>

          <div className="mt-10"><BlogTrustRow /></div>

          <div className="mt-12 p-6 rounded-lg border border-border bg-card">
            <h2 className="text-xl font-semibold">Kom igång med ditt personalliggare system</h2>
            <p className="mt-2 text-muted-foreground">Testa gratis i 14 dagar – inget dras under testperioden.</p>
            <div className="mt-4">
              <Link to="/login" className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-5 py-3 rounded-md font-semibold hover:bg-primary/90">
                Starta ett projekt <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </article>
      </main>
      <MarketingFooter />
    </div>
  );
}

function Card({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <div className="border border-border rounded-lg bg-card p-4">
      <div className="flex items-center gap-2 text-primary">{icon}<span className="font-semibold text-foreground text-sm">{title}</span></div>
      <p className="mt-2 text-base text-muted-foreground leading-snug">{children}</p>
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
