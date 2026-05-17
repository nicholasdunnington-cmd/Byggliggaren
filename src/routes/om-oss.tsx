import { createFileRoute, Link } from "@tanstack/react-router";
import { HardHat, ArrowLeft } from "lucide-react";

export const Route = createFileRoute("/om-oss")({
  head: () => ({
    meta: [
      { title: "Om oss – Personalliggare" },
      { name: "description", content: "Vi bygger en personalliggare som är gjord för verkligheten på små och medelstora byggprojekt." },
      { property: "og:title", content: "Om oss – Personalliggare" },
      { property: "og:description", content: "Personalliggare byggd för verkligheten på små byggprojekt. Enkel, snabb och prisvärd." },
    ],
  }),
  component: OmOssPage,
});

function OmOssPage() {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="mx-auto max-w-3xl px-4 h-14 flex items-center gap-3">
          <Link to="/" className="flex items-center gap-2 text-foreground">
            <HardHat className="h-5 w-5 text-primary" strokeWidth={2} />
            <span className="font-semibold tracking-tight">Personalliggare</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-10">
        <Link to="/" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-6">
          <ArrowLeft className="h-4 w-4" /> Tillbaka
        </Link>
        <h1 className="text-3xl font-semibold tracking-tight">Om oss</h1>
        <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
          <p>
            Vi bygger personalliggare för dem som faktiskt arbetar på byggarbetsplatsen. Inte konsulter. Inte storbyggare med IT-avdelningar. För småhusbyggare, snickerifirmor, plåtslagare och alla andra som behöver uppfylla Skatteverkets krav utan att lägga tid på krångel.
          </p>
          <p>
            Verktyget är medvetet enkelt. En arbetare ska kunna checka in på under fem sekunder utan att tänka. En platschef ska kunna sätta upp projektet på lunchen. En inspektör ska kunna granska liggaren utan inloggning.
          </p>
          <p>
            Vi tar 199 kr per månad och aktivt projekt. Inget mer. Pausa när projektet avslutas, starta igen när nästa drar igång.
          </p>
        </div>
      </main>
    </div>
  );
}
