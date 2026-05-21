import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { MarketingHeader } from "@/components/MarketingHeader";
import { MarketingFooter } from "@/components/MarketingFooter";
import funktionSteps from "@/assets/funktion-steps.png";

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

function FunktionPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <MarketingHeader />
      <main className="flex-1 mx-auto max-w-6xl w-full px-4 py-10 md:py-14">
        <h1 className="text-3xl md:text-4xl font-semibold tracking-tight text-center">
          Så fungerar Byggliggaren
        </h1>
        <p className="mt-3 text-muted-foreground text-center max-w-xl mx-auto">
          Fyra enkla steg. Ingen installation, ingen krånglig onboarding — du är igång på fem minuter.
        </p>

        <div className="mt-10">
          <img
            src={funktionSteps}
            alt="Så fungerar Byggliggaren i fyra steg: skapa projektet, skriv ut QR-koden, checka in med mobilen, följ närvaro och exportera."
            className="w-full h-auto rounded-xl"
            loading="lazy"
          />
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
