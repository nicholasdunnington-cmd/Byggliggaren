import { createFileRoute } from "@tanstack/react-router";
import { MarketingHeader } from "@/components/MarketingHeader";
import { MarketingFooter } from "@/components/MarketingFooter";

export const Route = createFileRoute("/gdpr")({
  head: () => ({
    meta: [
      { title: "GDPR & Integritetspolicy | Byggliggaren" },
      { name: "description", content: "Så hanterar Byggliggaren personuppgifter i enlighet med GDPR." },
    ],
    links: [{ rel: "canonical", href: "https://byggliggaren.lovable.app/gdpr" }],
  }),
  component: GdprPage,
});

function GdprPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <MarketingHeader />
      <main className="flex-1 mx-auto max-w-3xl w-full px-4 py-12 prose prose-sm">
        <h1 className="text-3xl md:text-4xl font-semibold tracking-tight">Integritetspolicy (GDPR)</h1>
        <p className="mt-4 text-muted-foreground">
          Byggliggaren tillhandahålls av Valverick AB (org.nr 559573-1869). Vi behandlar personuppgifter i enlighet med
          dataskyddsförordningen (GDPR).
        </p>
        <h2 className="mt-8 text-xl font-semibold">Personuppgiftsansvarig</h2>
        <p className="mt-2 text-muted-foreground">
          Valverick AB är personuppgiftsansvarig för de uppgifter som behandlas i samband med ditt konto. Vid varje
          byggprojekt är beställaren av personalliggaren personuppgiftsansvarig för registrerade in- och utcheckningar;
          Byggliggaren är personuppgiftsbiträde.
        </p>
        <h2 className="mt-8 text-xl font-semibold">Vilka uppgifter behandlas</h2>
        <p className="mt-2 text-muted-foreground">
          Kontouppgifter (namn, e-post), företagsuppgifter, samt incheckningsdata (namn, personnummer eller ID06-nummer,
          tidpunkt, projekt). Uppgifterna sparas så länge det krävs av Skatteverket (minst 2 år).
        </p>
        <h2 className="mt-8 text-xl font-semibold">Dina rättigheter</h2>
        <p className="mt-2 text-muted-foreground">
          Du har rätt till registerutdrag, rättelse, radering och dataportabilitet. Kontakta oss på
          info@byggliggaren.com.
        </p>
      </main>
      <MarketingFooter />
    </div>
  );
}
