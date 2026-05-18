import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ExternalLink, AlertTriangle, ShieldCheck, Clock, FileWarning } from "lucide-react";
import logo from "@/assets/logo.jpeg";

export const Route = createFileRoute("/krav")({
  head: () => ({
    meta: [
      { title: "Lagkrav på elektronisk personalliggare – undvik vite" },
      { name: "description", content: "Elektronisk personalliggare är lag på byggarbetsplatser över fyra prisbasbelopp. Skatteverket gör oannonserade kontroller och tar ut vite vid brister." },
      { property: "og:title", content: "Lagkrav på elektronisk personalliggare" },
      { property: "og:description", content: "Sammanfattning av Skatteverkets krav och vitesbelopp vid bristande personalliggare." },
    ],
  }),
  component: KravPage,
});

function KravPage() {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="mx-auto max-w-3xl px-4 h-14 flex items-center justify-between">
          <Link to="/" className="flex items-center">
            <img src={logo} alt="Byggliggaren" className="h-8 w-auto" />
          </Link>
          <Link to="/login" className="text-sm font-medium text-primary hover:underline">Logga in</Link>
        </div>
      </header>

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
