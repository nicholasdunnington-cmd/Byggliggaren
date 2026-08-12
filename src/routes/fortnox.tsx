import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, Clock, FileText, Link2, ArrowRight, ShieldCheck } from "lucide-react";
import { MarketingHeader } from "@/components/MarketingHeader";
import { MarketingFooter } from "@/components/MarketingFooter";
import { ProjectCounter } from "@/components/ProjectCounter";
import { Button } from "@/components/ui/button";
import fortnoxLogo from "@/assets/fortnox-logo.jpg.asset.json";
import byggliggarenLogo from "@/assets/logo.jpeg";

export const Route = createFileRoute("/fortnox")({
  head: () => ({
    meta: [
      { title: "Fortnox-integration för personalliggare – skicka timmar direkt | Byggliggaren" },
      {
        name: "description",
        content:
          "Koppla personalliggaren till Fortnox och skicka arbetade timmar per person och företag som tidrapportering eller fakturaunderlag. Timmarna räknas automatiskt från in- och utcheckningar. 249 kr/mån per projekt, exkl. moms.",
      },
      {
        name: "keywords",
        content:
          "fortnox personalliggare, fortnox integration bygg, tidrapportering fortnox, fakturaunderlag fortnox, arbetade timmar fortnox, personalliggare tidrapportering",
      },
      { property: "og:title", content: "Fortnox-integration – skicka arbetade timmar från personalliggaren" },
      {
        property: "og:description",
        content:
          "Byggliggaren kopplas till ditt eget Fortnox-konto. Skicka timmar som löneunderlag eller skapa fakturaunderlag per företag – automatiskt räknat från in- och utcheckningar.",
      },
      { property: "og:url", content: "https://byggliggaren.com/fortnox" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "https://byggliggaren.com/fortnox" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: [
            {
              "@type": "Question",
              name: "Vad gör Fortnox-integrationen i Byggliggaren?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Den skickar arbetade timmar från personalliggaren till ditt eget Fortnox-konto – antingen som tidrapportering (löneunderlag) per person eller som fakturaunderlag per företag.",
              },
            },
            {
              "@type": "Question",
              name: "Hur räknas timmarna?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Timmarna räknas automatiskt från in- och utcheckningar i personalliggaren. Endast avslutade pass (in + ut) räknas, per person, dag och företag.",
              },
            },
            {
              "@type": "Question",
              name: "Kostar Fortnox-integrationen extra?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Nej. Integrationen ingår i priset 249 kr per månad och aktivt projekt, exkl. moms. Du behöver ett eget Fortnox-konto.",
              },
            },
          ],
        }),
      },
    ],
  }),
  component: FortnoxLandingPage,
});

function FortnoxLandingPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <MarketingHeader />
      <main className="flex-1">
        <div className="mx-auto max-w-6xl px-4 py-10 md:py-14">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:items-center">
            <div className="min-w-0">
              <div className="mb-3 inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-highlight text-highlight-foreground text-xs font-semibold">
                <Link2 className="h-3.5 w-3.5" />
                Fortnox-integration
              </div>

              <div className="flex flex-wrap items-center gap-3 mb-4">
                <img
                  src={fortnoxLogo.url}
                  alt="Fortnox logotyp"
                  className="h-8 md:h-10 w-auto rounded-sm"
                  width={220}
                  height={40}
                />
                <span className="text-sm text-muted-foreground">+</span>
                <img
                  src={byggliggarenLogo}
                  alt="Byggliggaren logotyp"
                  className="h-7 md:h-9 w-auto rounded-sm"
                />
              </div>

              <h1 className="text-[1.3rem] md:text-5xl font-bold tracking-tight leading-[1.15]">
                Skicka arbetade timmar till{" "}
                <span className="inline-block bg-highlight text-highlight-foreground px-2 md:px-3 py-0.5 rounded-md">Fortnox</span>{" "}
                – automatiskt
              </h1>

              <p className="mt-4 text-base md:text-lg text-muted-foreground">
                Byggliggaren kopplas till ditt eget Fortnox-konto. Timmarna räknas automatiskt från
                in- och utcheckningarna i personalliggaren och skickas antingen som tidrapportering
                (löneunderlag) per person eller som fakturaunderlag per företag. Ingen manuell
                inmatning, inga Excel-listor.
              </p>

              <div className="mt-4 md:mt-5 rounded-xl border border-border bg-card px-4 py-3 shadow-sm">
                <p className="flex flex-wrap items-baseline gap-x-1.5">
                  <span className="text-2xl md:text-3xl font-bold text-brand-accent">249 kr</span>
                  <span className="text-sm md:text-base font-semibold text-foreground">/mån per projekt</span>
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Exkl. moms <span className="text-muted-foreground/50">·</span> Ingen bindningstid{" "}
                  <span className="text-muted-foreground/50">·</span> Integrationen ingår
                </p>
              </div>

              <ul className="mt-4 md:mt-5 space-y-3 text-base md:text-lg text-muted-foreground leading-snug">
                <Bullet>
                  <strong className="font-semibold text-foreground">Tidrapportering</strong> – timmar per person skickas som löneunderlag till Fortnox tidredovisning.
                </Bullet>
                <Bullet>
                  <strong className="font-semibold text-foreground">Fakturaunderlag</strong> – fakturautkast per företag med ditt eget timpris och valfritt artikelnummer.
                </Bullet>
                <Bullet>
                  <strong className="font-semibold text-foreground">Ditt eget konto</strong> – du kopplar ditt eget Fortnox-konto. Vi rör aldrig andras bokföring.
                </Bullet>
              </ul>

              <div className="mt-6 md:mt-8 flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4">
                <CtaPill
                  to="/login"
                  search={{ next: "fortnox" as const }}
                  className="activate-pulse-self"
                >
                  Skapa konto & koppla Fortnox
                </CtaPill>
                <Link to="/funktion" className="text-sm font-medium text-primary hover:underline">
                  Se alla funktioner →
                </Link>
              </div>

              <div className="mt-4">
                <ProjectCounter />
              </div>
            </div>

            <div className="hidden lg:block border border-border rounded-lg bg-card p-6 md:p-7">
              <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Vad du kan göra</h2>
              <ul className="mt-4 space-y-3.5">
                <Feature icon={<Clock className="h-5 w-5" />} title="Tidrapportering">
                  Timmar per person och dag skickas som löneunderlag till Fortnox tidredovisning.
                </Feature>
                <Feature icon={<FileText className="h-5 w-5" />} title="Fakturaunderlag">
                  Fakturautkast per företag med ditt eget timpris och valfritt artikelnummer.
                </Feature>
                <Feature icon={<ShieldCheck className="h-5 w-5" />} title="Ditt eget konto">
                  Du kopplar ditt eget Fortnox-konto. Vi rör aldrig andras bokföring.
                </Feature>
              </ul>
              <div className="mt-5 pt-5 border-t border-border space-y-2">
                <Row text="Automatisk matchning mot anställda och kunder i Fortnox" />
                <Row text="Endast avslutade pass räknas, så underlaget blir aldrig uppblåst" />
                <Row text="Välj själv mellan löneunderlag och fakturaunderlag" />
              </div>
            </div>
          </div>
        </div>

        <article className="mx-auto max-w-3xl px-4 pb-16 md:pb-20">
          <section className="lg:hidden mt-4 grid sm:grid-cols-3 gap-4">
            <Card icon={<Clock className="h-5 w-5" />} title="Tidrapportering">
              Timmar per person och dag skickas som löneunderlag till Fortnox tidredovisning.
            </Card>
            <Card icon={<FileText className="h-5 w-5" />} title="Fakturaunderlag">
              Fakturautkast per företag med ditt eget timpris och valfritt artikelnummer.
            </Card>
            <Card icon={<ShieldCheck className="h-5 w-5" />} title="Ditt eget konto">
              Du kopplar ditt eget Fortnox-konto. Vi rör aldrig andras bokföring.
            </Card>
          </section>

          <h2 className="text-2xl font-semibold mt-12">Så gör du – fyra steg</h2>
          <ol className="mt-3 space-y-3 list-decimal list-inside text-muted-foreground">
            <li>
              <span className="text-foreground font-medium">Öppna fliken Integrationspartners</span> i
              projektet och klicka på Koppla Fortnox. Du loggar in hos Fortnox och godkänner.
            </li>
            <li>
              <span className="text-foreground font-medium">Välj period</span> – t.ex. föregående
              månad – och om du vill skicka tider eller skapa fakturaunderlag.
            </li>
            <li>
              <span className="text-foreground font-medium">Kontrollera matchningen</span> – personer
              matchas automatiskt mot personnummer och företag mot organisationsnummer.
            </li>
            <li>
              <span className="text-foreground font-medium">Klicka på skicka.</span> Underlaget
              hamnar direkt i Fortnox, klart att godkänna eller fakturera.
            </li>
          </ol>

          <h2 className="text-2xl font-semibold mt-10">Vad du får</h2>
          <ul className="mt-3 space-y-2">
            <Row text="Arbetade timmar per person, dag och företag – räknat från riktiga in- och utcheckningar" />
            <Row text="Endast avslutade pass räknas, så underlaget blir aldrig uppblåst" />
            <Row text="Automatisk matchning mot anställda och kunder i Fortnox" />
            <Row text="Välj själv mellan löneunderlag och fakturaunderlag – eller använd båda" />
            <Row text="Ingen extra kostnad: integrationen ingår i 249 kr/mån per projekt, exkl. moms" />
          </ul>

          <h2 className="text-2xl font-semibold mt-10">Vanliga frågor</h2>
          <div className="mt-3 space-y-4 text-muted-foreground">
            <div>
              <h3 className="font-medium text-foreground">Behöver jag ett eget Fortnox-konto?</h3>
              <p className="mt-1">
                Ja. Du kopplar ditt eget konto med Fortnox egen inloggning – vi ser aldrig ditt
                lösenord och du kan koppla bort kopplingen när du vill.
              </p>
            </div>
            <div>
              <h3 className="font-medium text-foreground">Vad händer om en person saknas i Fortnox?</h3>
              <p className="mt-1">
                Raden hoppas över och du får en tydlig notis om vilka som saknar matchning. Lägg
                till personen i Fortnox och skicka om perioden.
              </p>
            </div>
            <div>
              <h3 className="font-medium text-foreground">Kan jag skicka samma period igen?</h3>
              <p className="mt-1">
                Ja. Du väljer period fritt och ser alltid summan timmar innan du skickar.
              </p>
            </div>
          </div>

          <div className="mt-12 p-6 rounded-lg border border-border bg-card">
            <h2 className="text-xl font-semibold">Koppla Fortnox till din personalliggare</h2>
            <p className="mt-2 text-muted-foreground">
              Skapa ett projekt, aktivera det och koppla Fortnox på under fem minuter. 249 kr/mån
              per aktivt projekt, exkl. moms – ingen bindningstid.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-4">
              <CtaPill
                to="/login"
                search={{ next: "fortnox" as const }}
                className="activate-pulse-self"
              >
                Skapa konto & koppla Fortnox
              </CtaPill>
              <Link to="/digital-personalliggare" className="text-sm font-medium text-primary hover:underline">
                Mer om digital personalliggare →
              </Link>
            </div>
            <p className="mt-4 text-xs text-muted-foreground">
              Fortnox är ett varumärke som tillhör Fortnox AB. Byggliggaren är inte utvecklat av
              Fortnox och samarbetet innebär ingen godkännandeprövning av tjänsten.
            </p>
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
      <div className="flex items-center gap-2 text-primary">
        {icon}
        <span className="font-semibold text-foreground text-sm">{title}</span>
      </div>
      <p className="mt-2 text-sm text-muted-foreground leading-snug">{children}</p>
    </div>
  );
}

function Feature({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <li className="flex gap-3">
      <div className="text-primary mt-0.5 shrink-0">{icon}</div>
      <div>
        <h3 className="font-medium text-sm">{title}</h3>
        <div className="text-sm text-muted-foreground leading-snug">{children}</div>
      </div>
    </li>
  );
}

function Bullet({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-3">
      <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-accent text-brand-accent-foreground">
        <Check className="h-4 w-4" strokeWidth={3} />
      </span>
      <span>{children}</span>
    </li>
  );
}

function Row({ text }: { text: string }) {
  return (
    <li className="flex items-start gap-2 text-sm">
      <Check className="h-4 w-4 text-success shrink-0 mt-0.5" />
      <span>{text}</span>
    </li>
  );
}
