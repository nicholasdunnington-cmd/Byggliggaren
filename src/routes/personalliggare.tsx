import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, ShieldCheck, Check } from "lucide-react";
import { MarketingHeader } from "@/components/MarketingHeader";

export const Route = createFileRoute("/personalliggare")({
  head: () => ({
    meta: [
      { title: "Personalliggare – digital personalliggare som uppfyller Skatteverkets krav" },
      {
        name: "description",
        content:
          "Personalliggare online för byggbranschen. Digital personalliggare med QR-incheckning i mobilen — uppfyller Skatteverkets krav. 199 kr/mån per projekt.",
      },
      { property: "og:title", content: "Personalliggare – digital personalliggare för byggbranschen" },
      {
        property: "og:description",
        content:
          "Digital personalliggare som uppfyller Skatteverkets krav. Ingen app, ingen installation — bara skanna QR-koden.",
      },
      { property: "og:url", content: "https://byggliggaren.com/personalliggare" },
      { property: "og:type", content: "article" },
    ],
    links: [{ rel: "canonical", href: "https://byggliggaren.com/personalliggare" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: [
            {
              "@type": "Question",
              name: "Vad är personalliggare?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "En personalliggare är en närvarolista där alla som arbetar på en byggarbetsplats registreras med namn, personnummer och arbetsgivare. Sedan 2016 ska den vara elektronisk i byggbranschen så att Skatteverket kan göra kontroller direkt på plats.",
              },
            },
            {
              "@type": "Question",
              name: "När behövs personalliggare?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Personalliggare krävs på alla byggarbetsplatser där den totala byggkostnaden överstiger fyra prisbasbelopp (cirka 234 000 kr 2025). Både byggherren och varje företag på plats har ansvar.",
              },
            },
            {
              "@type": "Question",
              name: "Hur länge ska en personalliggare sparas?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Personalliggaren ska sparas i två år efter att byggprojektet avslutats. Byggliggaren sparar allt automatiskt i molnet — du behöver inte tänka på det.",
              },
            },
          ],
        }),
      },
    ],
  }),
  component: PersonalliggarePage,
});

function PersonalliggarePage() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <MarketingHeader />
      <main className="flex-1">
        <article className="mx-auto max-w-3xl px-4 py-10 md:py-14">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-surface border border-border text-xs font-medium text-muted-foreground mb-4">
            <ShieldCheck className="h-3.5 w-3.5" />
            Uppfyller Skatteverkets krav
          </div>
          <h1 className="text-3xl md:text-5xl font-semibold tracking-tight leading-tight">
            Personalliggare – digital personalliggare för byggbranschen
          </h1>
          <p className="mt-4 text-lg text-muted-foreground">
            Byggliggaren är en digital personalliggare som uppfyller Skatteverkets krav på elektronisk
            personalliggare. Ingen app, ingen installation — arbetarna checkar in via QR-kod direkt i mobilen.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link to="/login" className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-5 py-3 rounded-md font-semibold hover:bg-primary/90">
              Starta ett projekt
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/krav" className="text-sm font-medium text-primary hover:underline">
              Se Skatteverkets krav →
            </Link>
          </div>

          <h2 className="text-2xl font-semibold mt-12">Vad är en personalliggare?</h2>
          <p className="mt-3 text-muted-foreground">
            En personalliggare är en närvarolista över alla som arbetar på en byggarbetsplats. Den ska
            innehålla namn, personnummer och vilket företag personen tillhör, samt tid för in- och utcheckning.
            Sedan 1 januari 2016 ska liggaren vara elektronisk i byggbranschen — pappersliggare är inte
            tillåten.
          </p>

          <h2 className="text-2xl font-semibold mt-10">När behövs personalliggare?</h2>
          <p className="mt-3 text-muted-foreground">
            Personalliggare krävs när den totala byggkostnaden på arbetsplatsen överstiger fyra prisbasbelopp
            (cirka 234 000 kr år 2025). Ansvaret är delat: byggherren ska tillhandahålla utrustning för
            liggaren, och varje företag på plats ska registrera sin personal.
          </p>

          <h2 className="text-2xl font-semibold mt-10">Krav på elektronisk personalliggare</h2>
          <ul className="mt-3 space-y-2">
            <Row text="Alla på plats ska registreras med namn, personnummer och arbetsgivare" />
            <Row text="In- och utcheckning ska ske i realtid" />
            <Row text="Skatteverket ska kunna kontrollera liggaren direkt på plats" />
            <Row text="Uppgifterna ska sparas i två år efter projektets slut" />
            <Row text="Saknas liggaren tas kontrollavgift ut – 12 500 kr per kontroll" />
          </ul>

          <h2 className="text-2xl font-semibold mt-10">Varför Byggliggaren?</h2>
          <p className="mt-3 text-muted-foreground">
            Byggliggaren är gjord för mindre byggprojekt där andra system är onödigt dyra och komplicerade.
            Du skapar ett projekt, lägger till företag och personer, skriver ut QR-koden — klart på fem minuter.
          </p>
          <ul className="mt-3 space-y-2">
            <Row text="199 kr per månad och aktivt projekt" />
            <Row text="Obegränsat antal personer och företag" />
            <Row text="QR-incheckning utan app — fungerar på alla mobiler" />
            <Row text="Live-vy över vilka som är på plats just nu" />
            <Row text="Export till CSV och PDF vid Skatteverkets inspektion" />
          </ul>

          <div className="mt-12 p-6 rounded-lg border border-border bg-card">
            <h2 className="text-xl font-semibold">Kom igång med digital personalliggare</h2>
            <p className="mt-2 text-muted-foreground">
              Skapa ditt första projekt på under fem minuter. Du betalar bara för aktiva projekt.
            </p>
            <Link to="/login" className="mt-4 inline-flex items-center gap-2 bg-primary text-primary-foreground px-5 py-3 rounded-md font-semibold hover:bg-primary/90">
              Starta ett projekt
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </article>
      </main>
      <footer className="border-t border-border py-4 text-center text-xs text-muted-foreground">
        Valverick AB · 559573-1869 · Stockholm, Sverige
      </footer>
    </div>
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
