import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ExternalLink, AlertTriangle, ShieldCheck, Clock, FileWarning } from "lucide-react";
import { MarketingHeader } from "@/components/MarketingHeader";
import { MarketingFooter } from "@/components/MarketingFooter";

export const Route = createFileRoute("/krav")({
  head: () => ({
    meta: [
      { title: "Lagkrav på elektronisk personalliggare bygg | Skatteverket | Byggliggaren" },
      {
        name: "description",
        content:
          "Elektronisk personalliggare är ett krav på byggarbetsplatser över fyra prisbasbelopp. Skatteverket tar ut 12 500 kr i kontrollavgift vid brist — så uppfyller du kraven.",
      },
      {
        name: "keywords",
        content:
          "personalliggare skatteverket, krav på personalliggare bygg, elektronisk personalliggare, byggpersonalliggare, personalliggare byggarbetsplats, skatteverket personalliggare bygg, vad säger skatteverket om personalliggare, kontrollavgift personalliggare",
      },
      { property: "og:title", content: "Lagkrav på elektronisk personalliggare – undvik vite" },
      { property: "og:description", content: "Skatteverkets krav på elektronisk personalliggare i byggbranschen — vad gäller och vad kostar det om liggaren saknas." },
      { property: "og:url", content: "https://byggliggaren.com/krav" },
      { property: "og:type", content: "article" },
    ],
    links: [{ rel: "canonical", href: "https://byggliggaren.com/krav" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: [
            {
              "@type": "Question",
              name: "När krävs elektronisk personalliggare?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "På byggarbetsplatser där den totala byggkostnaden överstiger fyra prisbasbelopp (cirka 234 000 kr 2025).",
              },
            },
            {
              "@type": "Question",
              name: "Vad kostar det om personalliggaren saknas?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Skatteverket tar ut 12 500 kr per kontroll om liggare saknas, plus 2 500 kr per oregistrerad person på plats.",
              },
            },
            {
              "@type": "Question",
              name: "Vem ansvarar för personalliggaren?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Byggherren ansvarar för att liggaren finns på arbetsplatsen. Varje entreprenör ansvarar för att registrera sina egna anställda.",
              },
            },
          ],
        }),
      },
    ],
  }),
  component: KravPage,
});

function KravPage() {
  return (
    <div className="min-h-screen bg-background">
      <MarketingHeader maxWidth="max-w-3xl" />

      <main className="mx-auto max-w-3xl px-4 py-8">
        <Link to="/" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-5">
          <ArrowLeft className="h-4 w-4" /> Tillbaka
        </Link>

        <h1 className="text-3xl font-semibold tracking-tight">Elektronisk personalliggare är lag</h1>
        <p className="mt-2 text-muted-foreground">
          Skatteverket gör oannonserade kontroller på byggarbetsplatser. Saknas en korrekt förd elektronisk liggare utgår vite — direkt på plats.
        </p>

        <div className="mt-6 rounded-lg border border-destructive/30 bg-destructive/5 p-4 flex gap-3">
          <AlertTriangle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
          <div className="text-sm">
            <div className="font-semibold text-foreground">Kontrollavgift vid brist</div>
            <p className="text-muted-foreground mt-1">
              <span className="font-medium text-foreground">12 500 kr</span> per kontroll om liggare saknas, plus <span className="font-medium text-foreground">2 500 kr</span> per oregistrerad person. Avgiften kan tas ut för både byggherre och entreprenör vid samma kontroll.
            </p>
          </div>
        </div>

        <section className="mt-8 grid sm:grid-cols-2 gap-4">
          <Card icon={<ShieldCheck className="h-5 w-5" />} title="När krävs det?">
            På byggarbetsplatser där den totala byggkostnaden överstiger fyra prisbasbelopp (cirka 234 000 kr 2025).
          </Card>
          <Card icon={<Clock className="h-5 w-5" />} title="Vad ska registreras?">
            Namn, personnummer och företag för alla på plats — med tidpunkt för in- och utcheckning, dagligen.
          </Card>
          <Card icon={<FileWarning className="h-5 w-5" />} title="Ansvar">
            Byggherren ansvarar för att liggaren finns. Varje entreprenör ansvarar för sina egna anställda.
          </Card>
          <Card icon={<ShieldCheck className="h-5 w-5" />} title="Tillgänglig & sparad">
            Liggaren ska finnas tillgänglig på arbetsplatsen vid kontroll och sparas i två år efter projektets slut.
          </Card>
        </section>

        <div className="mt-8 flex flex-wrap items-center gap-4 border-t border-border pt-6">
          <Link
            to="/login"
            className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-5 py-2.5 rounded-md font-semibold hover:bg-primary/90"
          >
            Starta ett projekt — 199 kr/mån
          </Link>
          <a
            href="https://www.skatteverket.se/foretag/skatterochavdrag/personalliggare/byggbranschen.4.361dc8c15312eff6fd1f7cd.html"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
          >
            Läs regelverket på skatteverket.se
            <ExternalLink className="h-4 w-4" />
          </a>
        </div>
      </main>
      <MarketingFooter />
    </div>
  );
}

function Card({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <div className="border border-border rounded-lg bg-card p-4">
      <div className="flex items-center gap-2 text-primary">{icon}<span className="font-semibold text-foreground text-sm">{title}</span></div>
      <p className="mt-2 text-sm text-muted-foreground leading-snug">{children}</p>
    </div>
  );
}
