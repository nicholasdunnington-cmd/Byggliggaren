import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { MarketingHeader } from "@/components/MarketingHeader";

export const Route = createFileRoute("/om-oss")({
  head: () => ({
    meta: [
      { title: "Om Byggliggaren – digital personalliggare för byggbranschen" },
      { name: "description", content: "Byggliggaren är en svensk molnbaserad personalliggare byggd för små och medelstora byggprojekt. Enkel, billig och uppfyller Skatteverkets krav." },
      { name: "keywords", content: "byggliggaren, digital personalliggare, personalliggare för små byggföretag, svensk personalliggare, molnbaserad personalliggare" },
      { property: "og:title", content: "Om Byggliggaren – digital personalliggare för byggbranschen" },
      { property: "og:description", content: "Personalliggare byggd för verkligheten på små byggprojekt. Enkel, snabb och prisvärd." },
      { property: "og:url", content: "https://byggliggaren.lovable.app/om-oss" },
    ],
    links: [{ rel: "canonical", href: "https://byggliggaren.lovable.app/om-oss" }],
  }),
  component: OmOssPage,
});

function OmOssPage() {
  return (
    <div className="min-h-screen bg-background">
      <MarketingHeader maxWidth="max-w-3xl" />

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
