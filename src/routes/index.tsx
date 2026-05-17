import { createFileRoute, Link } from "@tanstack/react-router";
import { HardHat, Check, ArrowRight, ShieldCheck, Zap, Wallet } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Personalliggare för mindre byggprojekt – 199 kr/mån" },
      { name: "description", content: "Sveriges smidigaste och mest prisvärda personalliggare. Skapa projekt, generera QR-kod och uppfyll Skatteverkets krav på under fem minuter." },
      { property: "og:title", content: "Personalliggare – enkel, snabb, 199 kr/mån" },
      { property: "og:description", content: "Digital personalliggare för mindre byggprojekt. Uppfyller Skatteverkets krav. 199 kr/mån per projekt." },
    ],
  }),
  component: Landing,
});

function Landing() {
  return (
    <div className="h-screen flex flex-col bg-background">
      <header className="border-b border-border bg-card">
        <div className="mx-auto max-w-6xl px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <HardHat className="h-5 w-5 text-primary" strokeWidth={2} />
            <span className="font-semibold tracking-tight">Personalliggare</span>
          </div>
          <nav className="flex items-center gap-4 text-sm">
            <Link to="/krav" className="text-muted-foreground hover:text-foreground">Lagkrav</Link>
            <Link to="/om-oss" className="text-muted-foreground hover:text-foreground">Om oss</Link>
            <Link
              to="/projekt"
              className="inline-flex items-center gap-1.5 bg-primary text-primary-foreground px-3 py-1.5 rounded-md font-medium hover:bg-primary/90"
            >
              Logga in
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1 flex items-center">
        <div className="mx-auto max-w-6xl w-full px-4 grid md:grid-cols-2 gap-10 items-center">
          <div>
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-surface border border-border text-xs font-medium text-muted-foreground mb-5">
              <ShieldCheck className="h-3.5 w-3.5" />
              Uppfyller Skatteverkets krav
            </div>
            <h1 className="text-4xl md:text-5xl font-semibold tracking-tight leading-[1.05]">
              Sveriges smidigaste personalliggare för mindre byggprojekt.
            </h1>
            <p className="mt-5 text-lg text-muted-foreground leading-relaxed">
              Skapa ett projekt, sätt upp QR-koden på arbetsplatsen och låt arbetarna checka in på under fem sekunder med mobilen. Inga appar att installera. Ingen krånglig konfiguration.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                to="/projekt"
                className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-5 py-3 rounded-md font-semibold hover:bg-primary/90"
              >
                Starta ett projekt
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/krav" className="text-sm font-medium text-primary hover:underline">
                Se Skatteverkets krav →
              </Link>
            </div>

            <p className="mt-5 text-sm text-muted-foreground">
              <span className="font-semibold text-foreground">199 kr/månad per projekt.</span> Inga uppstartsavgifter. Säg upp när du vill.
            </p>
          </div>

          <div className="border border-border rounded-lg bg-card p-7">
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Varför viktigt?</h2>
            <ul className="mt-4 space-y-3.5">
              <Feature icon={<ShieldCheck className="h-5 w-5" />} title="Lagkrav från Skatteverket">
                Krav på alla byggarbetsplatser där byggkostnaden överstiger fyra prisbasbelopp. Vite vid kontroll utan elektronisk liggare.
              </Feature>
              <Feature icon={<Zap className="h-5 w-5" />} title="Igång på fem minuter">
                Skapa projektet, lägg till företag och personer, skriv ut QR-koden. Klart.
              </Feature>
              <Feature icon={<Wallet className="h-5 w-5" />} title="199 kr per projekt och månad">
                Endast aktiva projekt kostar. Du betalar bara för det som faktiskt pågår.
              </Feature>
            </ul>
            <div className="mt-5 pt-5 border-t border-border space-y-2">
              <Row text="Obegränsat antal personer och företag" />
              <Row text="Live-vy över vilka som är på plats" />
              <Row text="Export till CSV och PDF vid inspektion" />
            </div>
          </div>
        </div>
      </main>

      <footer className="border-t border-border py-3 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} Personalliggare ·{" "}
        <Link to="/krav" className="hover:text-foreground">Lagkrav</Link> ·{" "}
        <Link to="/om-oss" className="hover:text-foreground">Om oss</Link>
      </footer>
    </div>
  );
}

function Feature({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <li className="flex gap-3">
      <div className="text-primary mt-0.5 shrink-0">{icon}</div>
      <div>
        <div className="font-medium text-sm">{title}</div>
        <div className="text-sm text-muted-foreground leading-snug">{children}</div>
      </div>
    </li>
  );
}

function Row({ text }: { text: string }) {
  return (
    <div className="flex items-center gap-2 text-sm">
      <Check className="h-4 w-4 text-success shrink-0" />
      <span>{text}</span>
    </div>
  );
}
