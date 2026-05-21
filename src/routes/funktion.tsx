import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, ClipboardList, QrCode, ScanLine, Users, FileOutput } from "lucide-react";
import { MarketingHeader } from "@/components/MarketingHeader";
import { MarketingFooter } from "@/components/MarketingFooter";

export const Route = createFileRoute("/funktion")({
  head: () => ({
    meta: [
      { title: "Så fungerar Byggliggaren – 4 enkla steg | Personalliggare" },
      {
        name: "description",
        content:
          "Så här enkelt fungerar Byggliggaren. Skapa projekt, skriv ut QR-kod, checka in med mobilen och följ närvaro live. Uppfyll Skatteverkets krav på fem minuter.",
      },
      { property: "og:title", content: "Så fungerar Byggliggaren – 4 enkla steg" },
      {
        property: "og:description",
        content:
          "Skapa projekt, skriv ut QR-kod, checka in med mobilen och följ närvaro live. Så enkelt fungerar Byggliggaren.",
      },
      { property: "og:url", content: "https://byggliggaren.com/funktion" },
    ],
    links: [{ rel: "canonical", href: "https://byggliggaren.com/funktion" }],
  }),
  component: FunktionPage,
});

const STEPS = [
  {
    num: "1",
    icon: <ClipboardList className="h-8 w-8" />,
    title: "Skapa projektet",
    desc: "Registrera byggprojektet på under en minut. Fyll i adress, byggherre och startdatum. Allt sparas i molnet.",
  },
  {
    num: "2",
    icon: <QrCode className="h-8 w-8" />,
    title: "Skriv ut QR-koden",
    desc: "Generera och skriv ut en QR-kod direkt från tjänsten. Sätt upp den på byggarbetsplatsen så den syns tydligt.",
  },
  {
    num: "3",
    icon: <ScanLine className="h-8 w-8" />,
    title: "Checka in med mobilen",
    desc: "Arbetarna skannar QR-koden med kameran på mobilen. Ingen app krävs — incheckning på under fem sekunder.",
  },
  {
    num: "4",
    icon: <FileOutput className="h-8 w-8" />,
    title: "Följ närvaro & exportera",
    desc: "Se live vem som är på plats. Vid Skatteverkets kontroll exporterar du enkelt till PDF eller CSV.",
  },
];

function FunktionPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <MarketingHeader />
      <main className="flex-1 mx-auto max-w-5xl w-full px-4 py-10 md:py-14">
        <h1 className="text-3xl md:text-4xl font-semibold tracking-tight text-center">
          Så fungerar Byggliggaren
        </h1>
        <p className="mt-3 text-muted-foreground text-center max-w-xl mx-auto">
          Fyra enkla steg. Ingen installation, ingen krånglig onboarding — du är igång på fem minuter.
        </p>

        <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {STEPS.map((step) => (
            <div
              key={step.num}
              className="border border-border rounded-xl bg-card p-6 text-center hover:shadow-sm transition-shadow"
            >
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary">
                {step.icon}
              </div>
              <div className="mt-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Steg {step.num}
              </div>
              <h2 className="mt-2 text-lg font-semibold text-foreground">
                {step.title}
              </h2>
              <p className="mt-2 text-sm text-muted-foreground leading-snug">
                {step.desc}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-14 flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link
            to="/login"
            className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-6 py-3 rounded-md font-semibold hover:bg-primary/90"
          >
            Prova gratis
            <ArrowRight className="h-4 w-4" />
          </Link>
          <span className="text-sm text-muted-foreground">
            199 kr/månad per projekt · säg upp när du vill
          </span>
        </div>
      </main>
      <MarketingFooter />
    </div>
  );
}
