import { createFileRoute } from "@tanstack/react-router";
import { MarketingHeader } from "@/components/MarketingHeader";
import { MarketingFooter } from "@/components/MarketingFooter";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: "Användarvillkor | Byggliggaren" },
      { name: "description", content: "Villkor för att använda Byggliggaren." },
    ],
    links: [{ rel: "canonical", href: "https://byggliggaren.lovable.app/terms" }],
  }),
  component: TermsPage,
});

function TermsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <MarketingHeader />
      <main className="flex-1 mx-auto max-w-3xl w-full px-4 py-12">
        <h1 className="text-3xl md:text-4xl font-semibold tracking-tight">Användarvillkor</h1>
        <p className="mt-4 text-muted-foreground">
          Byggliggaren tillhandahålls av Valverick AB (org.nr 559573-1869). Genom att skapa ett konto godkänner du
          dessa villkor.
        </p>
        <h2 className="mt-8 text-xl font-semibold">Tjänsten</h2>
        <p className="mt-2 text-muted-foreground">
          Byggliggaren är en webbaserad digital personalliggare. Vi strävar efter hög tillgänglighet men garanterar
          inte avbrottsfri drift.
        </p>
        <h2 className="mt-8 text-xl font-semibold">Pris och betalning</h2>
        <p className="mt-2 text-muted-foreground">
          199 kr per månad och aktivt projekt. Du kan när som helst pausa eller avsluta ett projekt. Inga bindningstider.
        </p>
        <h2 className="mt-8 text-xl font-semibold">Ansvar</h2>
        <p className="mt-2 text-muted-foreground">
          Du som beställare ansvarar för att korrekt information registreras i personalliggaren och att Skatteverkets
          krav följs på arbetsplatsen.
        </p>
        <h2 className="mt-8 text-xl font-semibold">Kontakt</h2>
        <p className="mt-2 text-muted-foreground">info@byggliggaren.com</p>
      </main>
      <MarketingFooter />
    </div>
  );
}
