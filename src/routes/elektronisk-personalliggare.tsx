import { createFileRoute, Link } from "@tanstack/react-router";
import { ShieldCheck, Zap, Wallet, ArrowRight } from "lucide-react";
import { SkatteverketSource } from "@/components/SkatteverketSource";
import { MarketingHeader } from "@/components/MarketingHeader";
import { MarketingCheck } from "@/components/MarketingCheck";
import { MarketingFooter } from "@/components/MarketingFooter";
import { CtaPill } from "@/components/CtaPill";
import { ProjectCounter } from "@/components/ProjectCounter";
import { GoogleReviewCard } from "@/components/GoogleReviewCard";
import { aggregateRatingJsonLd, reviewsJsonLd } from "@/data/google-reviews";

const SITE_ORIGIN = "https://byggliggaren.com";

const URL = "https://byggliggaren.com/elektronisk-personalliggare";
const TITLE = "Elektronisk personalliggare för bygg | Byggliggaren";
const DESC =
  "Elektronisk personalliggare för byggarbetsplatser. Enkel registrering via mobilen och QR-kod. Läs om funktioner, regler, krav och pris.";

export const Route = createFileRoute("/elektronisk-personalliggare")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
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
          "@type": "WebPage",
          name: TITLE,
          url: URL,
          description: DESC,
          inLanguage: "sv-SE",
          isPartOf: {
            "@type": "WebSite",
            name: "Byggliggaren",
            url: "https://byggliggaren.com",
          },
        }),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Byggliggaren", item: "https://byggliggaren.com/" },
            { "@type": "ListItem", position: 2, name: "Elektronisk personalliggare", item: URL },
          ],
        }),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Product",
          name: "Byggliggaren – elektronisk personalliggare",
          image: [`${SITE_ORIGIN}/produkt-personalliggare.webp`],
          description:
            "Elektronisk personalliggare för byggarbetsplatser med QR-incheckning i mobilen, export till Skatteverkets XML och app och webb i priset.",
          brand: { "@type": "Brand", name: "Byggliggaren" },
          aggregateRating: aggregateRatingJsonLd(),
          review: reviewsJsonLd(),
          offers: {
            "@type": "Offer",
            price: "299",
            priceCurrency: "SEK",
            availability: "https://schema.org/InStock",
            url: URL,
          },
        }),
      },
    ],
  }),
  component: ElektroniskPersonalliggarePage,
});

function ElektroniskPersonalliggarePage() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <MarketingHeader />
      <main className="flex-1">
        <article className="mx-auto max-w-3xl px-4 py-10 md:py-14">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-surface border border-border text-xs font-medium text-muted-foreground mb-4">
            <ShieldCheck className="h-3.5 w-3.5" />
            Uppfyller Skatteverkets krav på elektronisk personalliggare
          </div>
          <h1 className="text-3xl md:text-5xl font-semibold tracking-tight leading-tight">
            Elektronisk personalliggare – lagkravet och de tekniska kraven
          </h1>
          <p className="mt-4 text-lg text-muted-foreground">
            Byggliggaren är en elektronisk personalliggare för byggarbetsplatser. Personalen
            registrerar sig med mobilen genom att skanna en QR-kod vid entrén — utan ID06-bricka,
            kortläsare eller installation. Igång på fem minuter, 299 kr per månad och aktivt
            projekt (exkl. moms).
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-4">
            <CtaPill to="/login" className="activate-pulse">Starta ett projekt</CtaPill>
            <Link to="/krav" className="text-sm font-medium text-primary hover:underline">
              Se Skatteverkets krav →
            </Link>
          </div>
          <div className="mt-4">
            <ProjectCounter />
          </div>

          <section className="mt-10 grid sm:grid-cols-3 gap-4">
            <Card icon={<Zap className="h-5 w-5" />} title="Registrering på sekunder">
              Skanna QR-koden, välj språk, checka in. Fungerar direkt i mobilens webbläsare.
            </Card>
            <Card icon={<ShieldCheck className="h-5 w-5" />} title="Möter Skatteverkets krav">
              Namn, personnummer, arbetsgivare och tider loggas — med XML-export vid kontroll.
            </Card>
            <Card icon={<Wallet className="h-5 w-5" />} title="299 kr/mån per projekt">
              Obegränsat antal personer och företag. Ingen bindningstid.
            </Card>
          </section>

          <h2 className="text-2xl font-semibold mt-12">Vad innebär elektronisk personalliggare?</h2>
          <p className="mt-3 text-muted-foreground">
            En elektronisk personalliggare är den närvaroregistrering som ska finnas på svenska
            byggarbetsplatser sedan 1 januari 2016. Den ersätter pappersliggaren och innebär att
            varje person som utför arbete registreras elektroniskt med namn, personnummer och
            arbetsgivare, samt tid för när arbetet börjar och slutar. Uppgifterna ska kunna visas
            för Skatteverket direkt på arbetsplatsen och sparas i minst två år efter att projektet
            är avslutat.
          </p>

          <h2 className="text-2xl font-semibold mt-10">När krävs elektronisk personalliggare?</h2>
          <p className="mt-3 text-muted-foreground">
            Kravet gäller byggverksamhet där den sammanlagda kostnaden överstiger fyra
            prisbasbelopp. Byggherren ansvarar för att liggaren finns på plats och att
            byggarbetsplatsen är anmäld till Skatteverket, medan varje företag ansvarar för att
            registrera sin egen personal. Är du osäker på om ditt projekt omfattas kan du använda{" "}
            <Link to="/behover-jag-personalliggare" className="text-primary hover:underline">
              guiden Behöver jag personalliggare
            </Link>{" "}
            eller läsa mer om{" "}
            <Link to="/krav" className="text-primary hover:underline">
              Skatteverkets krav
            </Link>
            .
          </p>

          <SkatteverketSource topic="construction" />

          <h2 className="text-2xl font-semibold mt-10">Så fungerar registreringen i mobilen</h2>
          <ol className="mt-3 space-y-3 list-decimal list-inside text-muted-foreground">
            <li><span className="text-foreground font-medium">Skapa projektet</span> — adress, byggherre och företag läggs in i webben.</li>
            <li><span className="text-foreground font-medium">Skriv ut QR-koden</span> i A4 och sätt upp den vid entrén.</li>
            <li><span className="text-foreground font-medium">Personalen skannar</span> med mobilkameran och checkar in på egna språket.</li>
            <li><span className="text-foreground font-medium">Kontroll när som helst</span> — se vilka som är inne live och exportera XML, Excel eller PDF.</li>
          </ol>

          <h2 className="text-2xl font-semibold mt-10">Elektronisk personalliggare utan kortläsare</h2>
          <p className="mt-3 text-muted-foreground">
            ID06 är en branschstandard för identifiering, inte ett lagkrav för personalliggaren.
            Byggliggaren fungerar därför helt utan brickor och kortläsare, vilket gör den enkel att
            använda på mindre projekt och när underentreprenörer kommer och går. Läs mer om{" "}
            <Link to="/personalliggare-rot-id06" className="text-primary hover:underline">
              ROT, ID06 och underentreprenörer
            </Link>
            .
          </p>

          <h2 className="text-2xl font-semibold mt-10">Vad kostar en elektronisk personalliggare?</h2>
          <ul className="mt-3 space-y-2">
            <Row text="299 kr per månad och aktivt projekt (exkl. moms) — du betalar bara när projektet pågår" />
            <Row text="Obegränsat antal personer, företag och underentreprenörer ingår" />
            <Row text="Webb och app ingår i priset — inga extra licenser" />
            <Row text="Integration mot Fortnox för bokföring, fakturering och lön ingår" />
            <Row text="Ingen bindningstid och inga uppstartsavgifter" />
          </ul>
          <p className="mt-3 text-muted-foreground">
            Se hela prisbilden på{" "}
            <Link to="/pris" className="text-primary hover:underline">
              prissidan
            </Link>{" "}
            eller jämför med andra leverantörer i vår{" "}
            <Link to="/jamfor" className="text-primary hover:underline">
              jämförelse av personalliggare
            </Link>
            .
          </p>

          <h2 className="text-2xl font-semibold mt-10">Elektronisk eller digital personalliggare?</h2>
          <p className="mt-3 text-muted-foreground">
            Begreppen används om samma sak: Skatteverket skriver "elektronisk personalliggare" i
            lagtexten, medan branschen ofta säger{" "}
            <Link to="/digital-personalliggare" className="text-primary hover:underline">
              digital personalliggare
            </Link>
            . Behöver du en översikt över regelverket i stort finns den under{" "}
            <Link to="/personalliggare" className="text-primary hover:underline">
              personalliggare
            </Link>
            , och specifikt för byggarbetsplatser under{" "}
            <Link to="/personalliggare-bygg" className="text-primary hover:underline">
              personalliggare bygg
            </Link>
            .
          </p>

          <GoogleReviewCard className="mt-12" />

          <div className="mt-12 p-6 rounded-lg border border-border bg-card">
            <h2 className="text-xl font-semibold">Kom igång med elektronisk personalliggare</h2>
            <p className="mt-2 text-muted-foreground">
              Skapa ditt första projekt på under fem minuter. Du betalar bara för aktiva projekt.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-4">
              <Link to="/login" className="activate-pulse-self inline-flex items-center gap-2 bg-primary text-primary-foreground px-5 py-3 rounded-md font-semibold hover:bg-primary/90">
                Starta ett projekt
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/funktion" className="text-sm font-medium text-primary hover:underline">
                Så fungerar det →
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
