import { createFileRoute, Link } from "@tanstack/react-router";
import { HardHat, ArrowLeft, ExternalLink } from "lucide-react";

export const Route = createFileRoute("/krav")({
  head: () => ({
    meta: [
      { title: "Skatteverkets krav på personalliggare i byggbranschen" },
      { name: "description", content: "Sammanfattning av kraven på elektronisk personalliggare på byggarbetsplatser enligt Skatteverket." },
      { property: "og:title", content: "Lagkrav på personalliggare i byggbranschen" },
      { property: "og:description", content: "Vad lagen kräver av byggprojekt: elektronisk närvaroregistrering, daglig uppdatering, och fysisk tillgång vid kontroll." },
    ],
  }),
  component: KravPage,
});

function KravPage() {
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
        <h1 className="text-3xl font-semibold tracking-tight">Skatteverkets krav på personalliggare</h1>
        <p className="mt-3 text-muted-foreground">Kort sammanfattning av vad lagen kräver på en byggarbetsplats.</p>

        <section className="mt-8 space-y-6 text-[15px] leading-relaxed">
          <Item title="När krävs personalliggare?">
            På alla byggarbetsplatser där byggherrens sammanlagda kostnad förväntas överstiga fyra prisbasbelopp exklusive moms.
          </Item>
          <Item title="Vad ska registreras?">
            Namn och personnummer (eller samordningsnummer) på alla som är verksamma på arbetsplatsen, samt företagets namn och organisationsnummer. Tidpunkt för in- och utcheckning ska registreras.
          </Item>
          <Item title="Vem är ansvarig?">
            Byggherren ansvarar för att personalliggare finns och hålls tillgänglig. Varje entreprenör ansvarar för sina egna anställda i liggaren.
          </Item>
          <Item title="Tillgänglighet vid kontroll">
            Liggaren ska hållas tillgänglig på byggarbetsplatsen så att Skatteverket kan göra oannonserade kontrollbesök.
          </Item>
          <Item title="Sparas i två år">
            Uppgifterna ska sparas i två år efter att byggprojektet har avslutats.
          </Item>
          <Item title="Kontrollavgift">
            Vid bristfällig eller saknad personalliggare kan Skatteverket ta ut kontrollavgift, både för byggherren och berörda entreprenörer.
          </Item>
        </section>

        <div className="mt-10 border-t border-border pt-6">
          <a
            href="https://www.skatteverket.se/foretag/skatterochavdrag/personalliggare/byggbranschen.4.361dc8c15312eff6fd1f7cd.html"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
          >
            Läs hela regelverket på skatteverket.se
            <ExternalLink className="h-4 w-4" />
          </a>
        </div>
      </main>
    </div>
  );
}

function Item({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="font-semibold">{title}</h2>
      <p className="text-muted-foreground mt-1">{children}</p>
    </div>
  );
}
