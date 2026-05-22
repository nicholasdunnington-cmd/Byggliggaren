import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Mail } from "lucide-react";
import { MarketingHeader } from "@/components/MarketingHeader";
import { MarketingFooter } from "@/components/MarketingFooter";

export const Route = createFileRoute("/om-oss")({
  head: () => ({
    meta: [
      { title: "Om Byggliggaren – digital personalliggare" },
      { name: "description", content: "Byggliggaren är en svensk molnbaserad personalliggare byggd för små och medelstora byggprojekt. Enkel, billig och uppfyller Skatteverkets krav." },
      { name: "keywords", content: "byggliggaren, digital personalliggare, personalliggare för små byggföretag, svensk personalliggare, molnbaserad personalliggare" },
      { property: "og:title", content: "Om Byggliggaren – digital personalliggare för byggbranschen" },
      { property: "og:description", content: "Personalliggare byggd för verkligheten på små byggprojekt. Enkel, snabb och prisvärd." },
      { property: "og:url", content: "https://byggliggaren.com/om-oss" },
    ],
    links: [{ rel: "canonical", href: "https://byggliggaren.com/om-oss" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Organization",
          name: "Valverick AB",
          alternateName: "Byggliggaren",
          url: "https://byggliggaren.com",
          email: "info@byggliggaren.com",
          description: "Svensk molnbaserad personalliggare för små och medelstora byggprojekt.",
        }),
      },
    ],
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

        <div className="mt-10 pt-8 border-t border-border">
          <h2 className="text-sm font-medium text-foreground mb-3">Kontakt</h2>
          <div className="space-y-1.5 text-[15px] text-muted-foreground">
            <p className="font-medium text-foreground">Valverick AB</p>
            <p>Org.nr 556123-4567</p>
            <a href="mailto:info@byggliggaren.com" className="inline-flex items-center gap-1.5 hover:text-foreground transition-colors">
              <Mail className="h-4 w-4" />
              info@byggliggaren.com
            </a>
          </div>
        </div>
      </main>
      <MarketingFooter />
    </div>
  );
}
